-- One source per request slot, three minutes apart, so each source gets its own worker.
--
-- Why: the edge function runtime gives requests that arrive together ONE worker and ONE
-- processor-time budget (2 seconds). On 2026-11-29 the log showed one worker taking four
-- or five requests at once, using 3,072 ms, and being killed: every request in it answered
-- HTTP 546 ("CPU Time exceeded") and left no scrape_runs row. Five sources were lost that
-- way (UCLA, UT Austin, William & Mary, Colorado Boulder, IT University of Copenhagen).
-- Workers shut down about two minutes after their last request, so requests three minutes
-- apart never share one.
--
-- Now: the job runs every 3 minutes from 03:00 to 08:57 UTC (120 slots). Each run sends the
-- active sources whose position (slug order) maps to that slot: with 71 sources that is one
-- source per slot and the night ends at about 06:30 UTC. Past 120 sources two share a slot.
-- The slot comes from the time the job fires: ((hour - 3) * 60 + minute) / 3.
--
-- Also adds run_job_ingestion_one(slug) to import a single source on demand.
--
-- Safe to run twice.

CREATE OR REPLACE FUNCTION public.run_job_ingestion_slice(
  p_slot INT DEFAULT NULL,
  p_slots INT DEFAULT 120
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
  utc TIMESTAMP := now() AT TIME ZONE 'UTC';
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

  -- Fired every 3 minutes from 03:00: minutes since 03:00 divided by 3 is 0 to 119.
  this_slot := COALESCE(
    p_slot,
    ((((EXTRACT(hour FROM utc)::INT - 3 + 24) % 24) * 60 + EXTRACT(minute FROM utc)::INT) / 3)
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

-- Import one source now: select public.run_job_ingestion_one('uc-ucla');
CREATE OR REPLACE FUNCTION public.run_job_ingestion_one(p_slug TEXT)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  fn_url TEXT;
  service_key TEXT;
BEGIN
  SELECT value INTO fn_url FROM public.ingestion_settings WHERE key = 'function_url';
  SELECT value INTO service_key FROM public.ingestion_settings WHERE key = 'service_role_key';

  IF fn_url IS NULL OR service_key IS NULL THEN
    RAISE NOTICE 'ingestion not configured; set function_url and service_role_key';
    RETURN NULL;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.job_sources WHERE slug = p_slug) THEN
    RAISE EXCEPTION 'no job source with slug %', p_slug;
  END IF;

  RETURN net.http_post(
    url     := fn_url,
    headers := jsonb_build_object(
                 'Content-Type', 'application/json',
                 'Authorization', 'Bearer ' || service_key
               ),
    body    := jsonb_build_object('source', p_slug),
    timeout_milliseconds := 600000
  );
END;
$$;

REVOKE ALL ON FUNCTION public.run_job_ingestion_one(TEXT) FROM PUBLIC;

SELECT cron.unschedule('ingest-jobs-daily')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'ingest-jobs-daily');

SELECT cron.schedule(
  'ingest-jobs-daily',
  '*/3 3-8 * * *',
  $$ SELECT public.run_job_ingestion_slice(); $$
);
