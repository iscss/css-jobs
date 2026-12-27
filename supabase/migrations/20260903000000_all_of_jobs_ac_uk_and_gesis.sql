-- jobs.ac.uk for every employer, and GESIS.
--
-- jobs.ac.uk moved its sitemap (sitemap.xml answers 404), so the source that read six universities from
-- it found nothing. It now reads the board's own search pages (its robots.txt allows them) for searches
-- about our subject, and credits each job to the employer named in the posting.
--
-- GESIS blocks automated readers on its main site, but its recruiting system (Personio) offers a public
-- XML feed with the full text of every job.
--
-- Safe to run twice. Deploy the importer first, or both sources fail:
--   npx supabase functions deploy ingest-jobs check-listings --no-verify-jwt --remote=ukkqeczgommifgecyrez

UPDATE public.job_sources
   SET name = 'jobs.ac.uk (universities in the UK and beyond)',
       adapter = 'html-jobs',
       feed_url = 'https://www.jobs.ac.uk/search/?keywords=%22computational+social+science%22&sortOrder=1&pageSize=25&startIndex=1',
       config = '{"institution": "jobs.ac.uk", "institution_from": "posting", "status": "active", "link_pattern": "jobs\\.ac\\.uk/job/[A-Z0-9]+/", "extra_list_urls": ["https://www.jobs.ac.uk/search/?keywords=computational+social+science&sortOrder=1&pageSize=25&startIndex=1", "https://www.jobs.ac.uk/search/?keywords=social+data+science&sortOrder=1&pageSize=25&startIndex=1", "https://www.jobs.ac.uk/search/?keywords=social+network+analysis&sortOrder=1&pageSize=25&startIndex=1", "https://www.jobs.ac.uk/search/?keywords=quantitative+social+science&sortOrder=1&pageSize=25&startIndex=1", "https://www.jobs.ac.uk/search/?keywords=political+science+quantitative&sortOrder=1&pageSize=25&startIndex=1", "https://www.jobs.ac.uk/search/?keywords=digital+society+data&sortOrder=1&pageSize=25&startIndex=1", "https://www.jobs.ac.uk/search/?keywords=human+computer+interaction+social&sortOrder=1&pageSize=25&startIndex=1", "https://www.jobs.ac.uk/search/?keywords=causal+inference+policy&sortOrder=1&pageSize=25&startIndex=1", "https://www.jobs.ac.uk/search/?keywords=econometrics+policy&sortOrder=1&pageSize=25&startIndex=1", "https://www.jobs.ac.uk/search/?keywords=computational+linguistics+social&sortOrder=1&pageSize=25&startIndex=1", "https://www.jobs.ac.uk/search/?keywords=misinformation&sortOrder=1&pageSize=25&startIndex=1", "https://www.jobs.ac.uk/search/?keywords=demography+population+data&sortOrder=1&pageSize=25&startIndex=1"], "max_pages": 130, "max_jobs": 110, "location": "United Kingdom", "delay_ms": 200}'::jsonb,
       is_active = true
 WHERE slug = 'jobsacuk';

UPDATE public.job_sources
   SET name = 'GESIS – Leibniz Institute for the Social Sciences',
       adapter = 'personio',
       feed_url = 'https://gesis.jobs.personio.de/xml?language=en',
       config = '{"institution": "GESIS – Leibniz Institute for the Social Sciences", "country": "Germany", "status": "active"}'::jsonb,
       max_age_days = 365,
       is_active = true
 WHERE slug = 'gesis';

-- Shows the two rows: both should say is_active = true.
SELECT slug, name, adapter, is_active FROM public.job_sources WHERE slug IN ('jobsacuk', 'gesis') ORDER BY slug;
