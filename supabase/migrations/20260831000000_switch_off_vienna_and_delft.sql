-- Switch off the University of Vienna and Delft University of Technology.
--
-- Both are SuccessFactors sites. Run from Supabase's servers (2026-11-28 and 2026-11-29), their
-- sitemap opens (HTTP 200) but every job page answers HTTP 403 ("none of 60 job pages could be
-- read" for Vienna, "none of 50" for Delft). From a laptop the same pages open normally, so the
-- sites refuse requests from the cloud servers the importer runs on. Like jobRxiv, this is a
-- block only the owner can lift, and it is not worked around.
--
-- Left on, each would fail every night and hide real failures in the checks. Switched off, with
-- the reason on the row. Switch them on again (is_active = true) once the university allows
-- CSSJobsBot, or gives another route.
--
-- Safe to run twice.

UPDATE public.job_sources
   SET is_active = false,
       config    = config || '{"status": "blocked", "note": "The sitemap opens, but every job page answers HTTP 403 when requested from Supabase servers (it opens fine from a laptop). Ask the University of Vienna to allow CSSJobsBot, then set is_active = true."}'::jsonb
 WHERE slug = 'sf-vienna';

UPDATE public.job_sources
   SET is_active = false,
       config    = config || '{"status": "blocked", "note": "The sitemap opens, but every job page answers HTTP 403 when requested from Supabase servers (it opens fine from a laptop). Ask TU Delft to allow CSSJobsBot, then set is_active = true."}'::jsonb
 WHERE slug = 'sf-delfttechnology';
