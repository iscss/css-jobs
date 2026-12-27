-- Northwestern: read postings from any year, not only 2026.
--
-- The link pattern set in 20260828000000 had "/2026/" written into it, so postings published
-- from 1 January 2027 (.../positions-at-northwestern/2027/...) would never have been imported.
-- The page lists every posting on one page, newest first (checked 2026-12-27: 2026, then 2025),
-- so accepting any year still opens only the newest 15 (max_jobs).
--
-- Only link_pattern and note change; the other settings on the row are kept.
-- Safe to run twice. No function deploy needed: the importer reads this row on its next run.

UPDATE public.job_sources
   SET config = config || '{"link_pattern": "/positions-at-northwestern/20\\d{2}/[^/]+\\.html$", "note": "Partial: the Office of Postdoctoral Affairs announcements page (newest 15 postings, any year). Faculty and staff jobs are on a PeopleSoft site that needs a session and is not read."}'::jsonb
 WHERE slug = 'own-northwestern';

-- Expect one row, active, with 20\d{2} in the pattern:
--   SELECT slug, is_active, config->>'link_pattern' FROM public.job_sources WHERE slug = 'own-northwestern';
