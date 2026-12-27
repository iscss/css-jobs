// The regions and countries offered in the job list's filters, with the names people see.
// Shared by the filter sidebar and the summary above the list.

export const FILTER_REGIONS = [
  { value: "north-america", label: "North America" },
  { value: "europe", label: "Europe" },
  { value: "asia", label: "Asia" },
  { value: "oceania", label: "Oceania" },
  { value: "south-america", label: "South America" },
  { value: "africa", label: "Africa" }
];

export const FILTER_COUNTRIES = [
  { value: "us", label: "United States", region: "north-america" },
  { value: "ca", label: "Canada", region: "north-america" },
  { value: "uk", label: "United Kingdom", region: "europe" },
  { value: "de", label: "Germany", region: "europe" },
  { value: "fr", label: "France", region: "europe" },
  { value: "nl", label: "Netherlands", region: "europe" },
  { value: "ch", label: "Switzerland", region: "europe" },
  { value: "se", label: "Sweden", region: "europe" },
  { value: "dk", label: "Denmark", region: "europe" },
  { value: "no", label: "Norway", region: "europe" },
  { value: "fi", label: "Finland", region: "europe" },
  { value: "it", label: "Italy", region: "europe" },
  { value: "es", label: "Spain", region: "europe" },
  { value: "au", label: "Australia", region: "oceania" },
  { value: "nz", label: "New Zealand", region: "oceania" },
  { value: "jp", label: "Japan", region: "asia" },
  { value: "sg", label: "Singapore", region: "asia" },
  { value: "kr", label: "South Korea", region: "asia" },
  { value: "cn", label: "China", region: "asia" },
  { value: "in", label: "India", region: "asia" }
];
