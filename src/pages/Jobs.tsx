
import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import CompactJobCard from "@/components/jobs/CompactJobCard";
import JobDetailsModal from "@/components/jobs/JobDetailsModal";
import JobFilters from "@/components/jobs/JobFilters";
import ResultsSummary from "@/components/jobs/ResultsSummary";
import { useJobs } from "@/hooks/useJobs";
import { filterJobs, hasFilters, NO_FILTERS, type JobListFilters, type JobSort } from "@/lib/jobFilters";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Tables } from '@/integrations/supabase/types';

const SOURCE_LIST_URL = "https://github.com/iscss/css-jobs/blob/main/docs/SOURCE-LIST.md";
const CONTACT_EMAIL = "contact-us@mediated.upenn.edu";
const introLink = "font-medium text-brand-navy underline underline-offset-2 hover:no-underline";

type Job = Tables<'jobs'> & {
  job_tags: { id: string; tag: string; }[]
};

const Jobs = () => {
  const { data: jobs, isLoading, error } = useJobs();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [sort, setSort] = useState<JobSort>("newest");
  const [heroSearch, setHeroSearch] = useState(searchParams.get("search") || "");
  const [filters, setFilters] = useState<JobListFilters>({
    ...NO_FILTERS,
    search: searchParams.get("search") || "",
  });

  // Update filters when URL changes
  useEffect(() => {
    const searchTerm = searchParams.get("search");
    if (searchTerm) {
      setFilters(prev => ({ ...prev, search: searchTerm }));
    }
  }, [searchParams]);

  useEffect(() => {
    setHeroSearch(filters.search);
  }, [filters.search]);

  // The rules are in lib/jobFilters.ts, with their tests.
  const filteredJobs = useMemo(
    () => filterJobs((jobs ?? []) as Job[], filters, sort),
    [jobs, filters, sort],
  );

  const handleFiltersChange = (patch: Partial<JobListFilters>) => {
    setFilters(prev => ({ ...prev, ...patch }));
    // A search that came from the address (?search=...) must not come back on reload once changed.
    const inAddress = searchParams.get("search");
    if (patch.search !== undefined && inAddress && patch.search !== inAddress) {
      setSearchParams(prev => {
        const next = new URLSearchParams(prev);
        next.delete("search");
        return next;
      }, { replace: true });
    }
  };

  const clearSearch = () => handleFiltersChange({ search: "" });
  const clearAllFilters = () => handleFiltersChange(NO_FILTERS);

  const togglePill = (type: string) => {
    setFilters(prev => ({
      ...prev,
      types: prev.types.includes(type) ? prev.types.filter(t => t !== type) : [...prev.types, type],
    }));
  };

  const pillTypes = ["PhD", "Postdoc", "Faculty", "Research Staff", "Research Assistant"];
  const pillBase = "rounded-full border border-brand-navy px-4 py-1 text-xs font-medium transition-colors";
  const pillOn = "bg-brand-navy text-white";
  const pillOff = "bg-transparent text-brand-navy hover:bg-brand-surface-2";

  if (error) {
    return (
      <div className="page-wrapper">
        <Header />
        <main className="main-content container mx-auto px-4 py-8">
          <div className="text-center py-12">
            <div className="text-red-500 text-6xl mb-4">⚠️</div>
            <h3 className="text-lg font-semibold text-gray-700 mb-2">Error loading jobs</h3>
            <p className="text-gray-600">Please try again later.</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <>
      <div className="page-wrapper">
        <Header />

        <main className="main-content">
          {/* Hero band: headline, search and quick type filters */}
          <section className="bg-brand-surface border-b border-[#e8eaf0]">
            <div className="mx-auto max-w-[1440px] px-6 md:px-12 pt-9 pb-7">
              <h1 className="text-3xl md:text-[34px] font-extrabold leading-tight text-brand-navy">
                Find your next role in <span className="text-brand-teal">computational social science</span>
              </h1>
              <p className="mt-3 max-w-[860px] text-[13px] leading-relaxed text-[#545454]">
                ISCSS Jobs is a free board for academic and research openings in computational social science.
                You can post a job yourself, while others are collected automatically from{" "}
                <a href={SOURCE_LIST_URL} target="_blank" rel="noopener noreferrer" className={introLink}>
                  these sources
                </a>
                . To add your institution or report an issue, email{" "}
                <a href={`mailto:${CONTACT_EMAIL}`} className={`${introLink} whitespace-nowrap`}>
                  {CONTACT_EMAIL}
                </a>
                .
              </p>
              <form
                className="flex gap-2.5 mt-5 max-w-[760px]"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleFiltersChange({ search: heroSearch });
                }}
              >
                <input
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder="Search by title, institution or keyword…"
                  aria-label="Search jobs"
                  className="flex-1 min-w-0 bg-white border border-[#d9deea] rounded-md px-3.5 py-[11px] text-[13px] text-slate-800 placeholder:text-[#999] focus:outline-none focus:ring-2 focus:ring-brand-navy/30"
                />
                <button type="submit" className="px-[18px] py-[9px] rounded bg-brand-navy text-white text-[13px] font-semibold hover:bg-brand-navy/90 transition-colors">
                  Search
                </button>
              </form>
              <div className="flex flex-wrap gap-2 mt-4">
                <button
                  type="button"
                  className={`${pillBase} ${hasFilters(filters) ? pillOff : pillOn}`}
                  onClick={clearAllFilters}
                >
                  All
                </button>
                {pillTypes.map((type) => (
                  <button
                    key={type}
                    type="button"
                    className={`${pillBase} ${filters.types.includes(type) ? pillOn : pillOff}`}
                    onClick={() => togglePill(type)}
                  >
                    {type}
                  </button>
                ))}
                <button
                  type="button"
                  className={`${pillBase} ${filters.remote ? pillOn : pillOff}`}
                  onClick={() => setFilters(prev => ({ ...prev, remote: !prev.remote }))}
                >
                  Remote
                </button>
              </div>
            </div>
          </section>

          <div className="mx-auto max-w-[1440px] px-6 md:px-12 pt-[30px] pb-10">
            <div className="flex flex-col lg:flex-row gap-[30px]">
              {/* Sidebar with filters */}
              <aside className="lg:w-[250px] lg:shrink-0">
                <div className="lg:sticky lg:top-24">
                  <JobFilters onFiltersChange={handleFiltersChange} currentFilters={filters} />
                </div>
              </aside>

              {/* Main content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-4 text-xs text-[#555] mb-4">
                  <div className="min-w-0">
                    {isLoading ? (
                      <p>Loading positions…</p>
                    ) : (
                      <ResultsSummary
                        shown={filteredJobs.length}
                        total={jobs?.length || 0}
                        filters={filters}
                        onChange={handleFiltersChange}
                        onClearSearch={clearSearch}
                        onClearAll={clearAllFilters}
                      />
                    )}
                  </div>
                  <label className="flex shrink-0 items-center gap-1.5">
                    Sort:
                    <Select value={sort} onValueChange={(v) => setSort(v as JobSort)}>
                      <SelectTrigger className="h-7 w-auto gap-1 border-0 bg-transparent px-1 text-xs text-[#555] shadow-none focus:ring-0">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="newest">Newest</SelectItem>
                        <SelectItem value="deadline">Deadline soonest</SelectItem>
                      </SelectContent>
                    </Select>
                  </label>
                </div>

                {/* Jobs grid */}
                {isLoading ? (
                  <div className="grid gap-[18px] lg:grid-cols-2">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className="bg-white rounded-md p-6 border border-[#e3e7ea] border-l-4 border-l-[#e3e7ea] animate-pulse">
                        <div className="h-4 bg-gray-200 rounded w-16 mb-3"></div>
                        <div className="h-5 bg-gray-200 rounded w-3/4 mb-2"></div>
                        <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
                        <div className="h-8 bg-gray-200 rounded"></div>
                      </div>
                    ))}
                  </div>
                ) : filteredJobs.length > 0 ? (
                  <div className="grid gap-[18px] lg:grid-cols-2">
                    {filteredJobs.map((job) => (
                      <CompactJobCard
                        key={job.id}
                        job={job}
                        onViewDetails={setSelectedJob}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <h3 className="text-lg font-semibold text-gray-700 mb-2">No jobs found</h3>
                    <p className="text-sm text-gray-600">Try a different search, or check back soon for new opportunities.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>

        <Footer />
      </div>

      {/* Job Details Modal */}
      <JobDetailsModal
        job={selectedJob}
        isOpen={!!selectedJob}
        onClose={() => setSelectedJob(null)}
      />
    </>
  );
};

export default Jobs;
