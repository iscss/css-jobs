// The rules behind the job list's filters, search and sort, kept apart from the page so they can
// be tested. Different kinds of filter narrow the list together; several job types widen it.
import { FILTER_COUNTRIES, jobCountries, jobRegions, plain } from "./filterLocations";
import { pinnedRank } from "./pinnedCenters";

export interface JobListFilters {
  search: string;
  types: string[];
  remote: boolean;
  featured: boolean;
  region: string;
  country: string;
}

export const NO_FILTERS: JobListFilters = {
  search: "",
  types: [],
  remote: false,
  featured: false,
  region: "all",
  country: "all",
};

export type JobSort = "newest" | "deadline";

export interface FilterableJob {
  title: string;
  institution: string;
  location: string;
  description: string;
  job_type: string;
  department?: string | null;
  requirements?: string | null;
  pi_name?: string | null;
  funding_source?: string | null;
  contact_email?: string | null;
  duration?: string | null;
  application_deadline?: string | null;
  is_remote?: boolean | null;
  is_featured?: boolean | null;
  job_tags?: { tag: string }[] | null;
}

export function hasFilters(filters: JobListFilters): boolean {
  return Boolean(
    filters.search.trim() || filters.types.length || filters.remote || filters.featured ||
      filters.region !== "all" || filters.country !== "all",
  );
}

/** Marked remote by the poster, or a location that says so ("Remote, US"). */
export function isRemoteJob(job: FilterableJob): boolean {
  return Boolean(job.is_remote) || /\bremote\b/i.test(job.location);
}

function searchText(job: FilterableJob): string {
  const countries = jobCountries(job).map(
    (value) => FILTER_COUNTRIES.find((c) => c.value === value)?.label ?? "",
  );
  return plain([
    job.title, job.institution, job.department, job.location, job.description, job.requirements,
    job.pi_name, job.job_type, job.funding_source, job.contact_email, job.duration,
    job.application_deadline, isRemoteJob(job) ? "remote" : "",
    ...countries, ...(job.job_tags ?? []).map((tag) => tag.tag),
  ].filter(Boolean).join("\n"));
}

/**
 * Every word must appear, in any order. A word of up to three letters must be a whole word
 * (or its plural): otherwise "AI" would match "available" and "maintain".
 */
export function matchesSearch(job: FilterableJob, search: string): boolean {
  const words = plain(search).split(/[\s,"“”]+/).filter(Boolean);
  if (!words.length) return true;
  const text = searchText(job);
  return words.every((word) => {
    if (word.length > 3) return text.includes(word);
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?<![a-z0-9])${escaped}s?(?![a-z0-9])`).test(text);
  });
}

/**
 * `jobs` must already be newest first, as the query returns them. "newest" puts the pinned centers
 * on top (see pinnedCenters.ts); "deadline" is by date only.
 */
export function filterJobs<T extends FilterableJob>(
  jobs: T[],
  filters: JobListFilters,
  sort: JobSort = "newest",
): T[] {
  const kept = jobs.filter((job) =>
    (!filters.types.length || filters.types.includes(job.job_type)) &&
    (!filters.remote || isRemoteJob(job)) &&
    (!filters.featured || Boolean(job.is_featured)) &&
    (filters.region === "all" || jobRegions(job).includes(filters.region)) &&
    (filters.country === "all" || jobCountries(job).includes(filters.country)) &&
    matchesSearch(job, filters.search)
  );
  if (sort !== "deadline") {
    return kept
      .map((job) => ({ job, rank: pinnedRank(job) }))
      .sort((a, b) => a.rank - b.rank)
      .map(({ job }) => job);
  }
  // Jobs without a deadline go last, still newest first among themselves.
  return kept.sort((a, b) => {
    const [x, y] = [a.application_deadline, b.application_deadline];
    if (!x || !y) return x ? -1 : y ? 1 : 0;
    return x.localeCompare(y);
  });
}
