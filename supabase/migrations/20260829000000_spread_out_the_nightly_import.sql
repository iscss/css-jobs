-- The nightly import now spreads its requests over an hour instead of sending them all at once.
--
-- Before: at 03:00 UTC run_job_ingestion() sent one request per active source, all in the
-- same second. With 29 sources that worked. With 71 active sources (2026-11-28) the edge
-- function answered HTTP 503 to 69 of 71 requests, so almost nothing was imported.
--
-- Now: the job runs every 3 minutes from 03:00 to 03:57 UTC (20 slots). Each run sends the
-- requests for one slot, which is every 20th active source in slug order, so about 4
-- requests at a time and every active source exactly once per night. The slot comes from the
-- minute the job fires (minute / 3), so a source added tomorrow is picked up automatically.
--
-- run_job_ingestion() (everything at once) stays for small manual tests; do not use it with
-- all sources active. To try one slot by hand: select public.run_job_ingestion_slice(0);
--
-- Safe to run twice.

CREATE OR REPLACE FUNCTION public.run_job_ingestion_slice(
  p_slot INT DEFAULT NULL,
  p_slots INT DEFAULT 20
)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  fn_url TEXT;
  service_key TEXT;
  this_slot INT;
  src RECORD;
  queued BIGINT := 0;
BEGIN
  IF p_slots IS NULL OR p_slots < 1 THEN
    RAISE EXCEPTION 'p_slots must be at least 1';
  END IF;

  SELECT value INTO fn_url FROM public.ingestion_settings WHERE key = 'function_url';
  SELECT value INTO service_key FROM public.ingestion_settings WHERE key = 'service_role_key';

  IF fn_url IS NULL OR service_key IS NULL THEN
    RAISE NOTICE 'ingestion not configured; set function_url and service_role_key';
    RETURN NULL;
  END IF;

  -- Fired every 3 minutes, the minutes are 0, 3, 6 ... 57, so minute / 3 is 0 to 19.
  this_slot := COALESCE(
    p_slot,
    (EXTRACT(minute FROM now() AT TIME ZONE 'UTC')::INT / 3)
  ) % p_slots;

  FOR src IN
    SELECT slug
    FROM (
      SELECT slug, (row_number() OVER (ORDER BY slug) - 1) AS n
      FROM public.job_sources
      WHERE is_active
    ) numbered
    WHERE n % p_slots = this_slot
    ORDER BY slug
  LOOP
    PERFORM net.http_post(
      url     := fn_url,
      headers := jsonb_build_object(
                   'Content-Type', 'application/json',
                   'Authorization', 'Bearer ' || service_key
                 ),
      body    := jsonb_build_object('source', src.slug),
      timeout_milliseconds := 600000
    );
    queued := queued + 1;
  END LOOP;

  RETURN queued;
END;
$$;

REVOKE ALL ON FUNCTION public.run_job_ingestion_slice(INT, INT) FROM PUBLIC;

-- Replace the nightly schedule (same name, so the rest of the documentation still applies).
SELECT cron.unschedule('ingest-jobs-daily')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'ingest-jobs-daily');

SELECT cron.schedule(
  'ingest-jobs-daily',
  '*/3 3 * * *',
  $$ SELECT public.run_job_ingestion_slice(); $$
);
