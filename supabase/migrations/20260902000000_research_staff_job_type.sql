-- A "Research Staff" job type: research work that is not a faculty, postdoc or student post
-- (scientists, analysts, research associates, coordinators, managers, directors).
-- Run it before the site or the importer that uses it goes live. Safe to run twice.
-- A new value cannot be used in the same transaction, so relabel existing jobs in a separate run.
ALTER TYPE public.job_type ADD VALUE IF NOT EXISTS 'Research Staff' AFTER 'Faculty';
