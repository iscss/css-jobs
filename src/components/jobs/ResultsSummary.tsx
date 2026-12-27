import { X } from "lucide-react";
import { FILTER_COUNTRIES, FILTER_REGIONS } from "@/lib/filterLocations";

export interface ActiveFilters {
  search: string;
  types: string[];
  remote: boolean;
  featured: boolean;
  region: string;
  country: string;
}

interface ResultsSummaryProps {
  shown: number;
  total: number;
  filters: ActiveFilters;
  onChange: (patch: Partial<ActiveFilters>) => void;
  onClearSearch: () => void;
  onClearAll: () => void;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// The line above the job list. With no filter it is a plain count. With one, it says that the
// list is filtered, names every filter (each can be removed), and gives the whole board's total.
const ResultsSummary = ({ shown, total, filters, onChange, onClearSearch, onClearAll }: ResultsSummaryProps) => {
  const chips: { key: string; label: string; remove: () => void }[] = [];
  if (filters.search) {
    chips.push({ key: "search", label: `Search: “${filters.search}”`, remove: onClearSearch });
  }
  filters.types.forEach((type) =>
    chips.push({
      key: `type-${type}`,
      label: type,
      remove: () => onChange({ types: filters.types.filter((t) => t !== type) }),
    }),
  );
  if (filters.remote) {
    chips.push({ key: "remote", label: "Remote", remove: () => onChange({ remote: false }) });
  }
  if (filters.region && filters.region !== "all") {
    const name = FILTER_REGIONS.find((r) => r.value === filters.region)?.label ?? filters.region;
    // The country list depends on the region, so removing the region removes both.
    chips.push({ key: "region", label: name, remove: () => onChange({ region: "all", country: "all" }) });
  }
  if (filters.country && filters.country !== "all") {
    const name = FILTER_COUNTRIES.find((c) => c.value === filters.country)?.label ?? filters.country;
    chips.push({ key: "country", label: name, remove: () => onChange({ country: "all" }) });
  }
  if (filters.featured) {
    chips.push({ key: "featured", label: "Featured", remove: () => onChange({ featured: false }) });
  }

  if (chips.length === 0) {
    return (
      <p aria-live="polite" className="text-[15px] font-bold text-brand-navy">
        {plural(total, "open position")}
      </p>
    );
  }

  return (
    <div>
      <p aria-live="polite" className="text-[15px] font-bold text-brand-navy">
        {plural(shown, "matching position")}
      </p>
      <div className="flex flex-wrap items-center gap-2 mt-2">
        <span className="text-xs text-[#555]">Filtered by:</span>
        {chips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            onClick={chip.remove}
            aria-label={`Remove filter: ${chip.label}`}
            className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-brand-navy py-1 pl-3 pr-2 text-xs font-medium text-white hover:bg-brand-navy/90 transition-colors"
          >
            <span className="truncate">{chip.label}</span>
            <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-[#555]">
        The full board has {plural(total, "job")}.{" "}
        <button
          type="button"
          onClick={onClearAll}
          className="font-semibold text-brand-navy underline underline-offset-2 hover:no-underline"
        >
          Clear filters and show all
        </button>
      </p>
    </div>
  );
};

export default ResultsSummary;
