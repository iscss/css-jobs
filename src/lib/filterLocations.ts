// Regions and countries: the names shown in the filters, and how a job's free-text location is
// read as a country. Shared by the filter sidebar, the summary above the list, and the filtering.

export const FILTER_REGIONS = [
  { value: "north-america", label: "North America" },
  { value: "europe", label: "Europe" },
  { value: "asia", label: "Asia" },
  { value: "oceania", label: "Oceania" },
  { value: "south-america", label: "South America" },
  { value: "africa", label: "Africa" }
];

interface Country {
  value: string;
  label: string;
  region: string;
  /** Other names a posting may use, in plain letters ("Zürich" is read as "zurich"). */
  names?: string[];
}

// In alphabetical order, as the filter lists them.
export const FILTER_COUNTRIES: Country[] = [
  { value: "ar", label: "Argentina", region: "south-america" },
  { value: "au", label: "Australia", region: "oceania", names: ["new south wales", "queensland", "tasmania"] },
  { value: "at", label: "Austria", region: "europe", names: ["osterreich", "oesterreich"] },
  { value: "be", label: "Belgium", region: "europe", names: ["belgie", "belgique"] },
  { value: "br", label: "Brazil", region: "south-america", names: ["brasil"] },
  { value: "ca", label: "Canada", region: "north-america" },
  { value: "cl", label: "Chile", region: "south-america" },
  { value: "cn", label: "China", region: "asia" },
  { value: "co", label: "Colombia", region: "south-america" },
  { value: "cz", label: "Czechia", region: "europe", names: ["czech republic"] },
  { value: "dk", label: "Denmark", region: "europe", names: ["danmark"] },
  { value: "eg", label: "Egypt", region: "africa" },
  { value: "ee", label: "Estonia", region: "europe" },
  { value: "et", label: "Ethiopia", region: "africa" },
  { value: "fi", label: "Finland", region: "europe", names: ["suomi"] },
  { value: "fr", label: "France", region: "europe" },
  { value: "de", label: "Germany", region: "europe", names: ["deutschland"] },
  { value: "gh", label: "Ghana", region: "africa" },
  { value: "gr", label: "Greece", region: "europe" },
  { value: "hk", label: "Hong Kong", region: "asia" },
  { value: "hu", label: "Hungary", region: "europe" },
  { value: "is", label: "Iceland", region: "europe" },
  { value: "in", label: "India", region: "asia" },
  { value: "ie", label: "Ireland", region: "europe" },
  { value: "il", label: "Israel", region: "asia" },
  { value: "it", label: "Italy", region: "europe", names: ["italia"] },
  { value: "jp", label: "Japan", region: "asia" },
  { value: "ke", label: "Kenya", region: "africa" },
  { value: "lu", label: "Luxembourg", region: "europe" },
  { value: "my", label: "Malaysia", region: "asia" },
  { value: "mx", label: "Mexico", region: "north-america" },
  { value: "ma", label: "Morocco", region: "africa" },
  { value: "nl", label: "Netherlands", region: "europe", names: ["nederland", "holland"] },
  { value: "nz", label: "New Zealand", region: "oceania" },
  { value: "ng", label: "Nigeria", region: "africa" },
  { value: "no", label: "Norway", region: "europe", names: ["norge"] },
  { value: "pe", label: "Peru", region: "south-america" },
  { value: "pl", label: "Poland", region: "europe", names: ["polska"] },
  { value: "pt", label: "Portugal", region: "europe" },
  { value: "sg", label: "Singapore", region: "asia" },
  { value: "si", label: "Slovenia", region: "europe" },
  { value: "za", label: "South Africa", region: "africa" },
  { value: "kr", label: "South Korea", region: "asia", names: ["republic of korea"] },
  { value: "es", label: "Spain", region: "europe", names: ["espana"] },
  { value: "se", label: "Sweden", region: "europe", names: ["sverige"] },
  { value: "ch", label: "Switzerland", region: "europe", names: ["schweiz", "suisse", "svizzera"] },
  { value: "tw", label: "Taiwan", region: "asia" },
  { value: "th", label: "Thailand", region: "asia" },
  { value: "tn", label: "Tunisia", region: "africa" },
  { value: "tr", label: "Turkey", region: "asia", names: ["turkiye"] },
  { value: "ae", label: "United Arab Emirates", region: "asia" },
  {
    value: "uk", label: "United Kingdom", region: "europe",
    names: ["great britain", "england", "scotland", "wales", "northern ireland"]
  },
  { value: "us", label: "United States", region: "north-america" },
];

const US_STATES: Record<string, string> = {
  AL: "alabama", AK: "alaska", AZ: "arizona", AR: "arkansas", CA: "california", CO: "colorado",
  CT: "connecticut", DE: "delaware", DC: "district of columbia", FL: "florida", GA: "georgia",
  HI: "hawaii", ID: "idaho", IL: "illinois", IN: "indiana", IA: "iowa", KS: "kansas",
  KY: "kentucky", LA: "louisiana", ME: "maine", MD: "maryland", MA: "massachusetts",
  MI: "michigan", MN: "minnesota", MS: "mississippi", MO: "missouri", MT: "montana",
  NE: "nebraska", NV: "nevada", NH: "new hampshire", NJ: "new jersey", NM: "new mexico",
  NY: "new york", NC: "north carolina", ND: "north dakota", OH: "ohio", OK: "oklahoma",
  OR: "oregon", PA: "pennsylvania", RI: "rhode island", SC: "south carolina",
  SD: "south dakota", TN: "tennessee", TX: "texas", UT: "utah", VT: "vermont", VA: "virginia",
  WA: "washington", WV: "west virginia", WI: "wisconsin", WY: "wyoming",
};

// NL and PE are left out: on this board they are the Netherlands and Peru.
const CANADIAN_PROVINCES: Record<string, string> = {
  AB: "alberta", BC: "british columbia", MB: "manitoba", NB: "new brunswick",
  NS: "nova scotia", ON: "ontario", QC: "quebec", SK: "saskatchewan",
};

const AUSTRALIAN_STATES = ["NSW", "VIC", "QLD", "TAS", "ACT"];

// Universities the importer reads whose postings often give only a campus or a street address
// ("Parkville", "164 Angell Street"), and whose own name does not say where they are.
const INSTITUTION_COUNTRY: [RegExp, string][] = [
  [/\b(american university|boston university|brigham young|brown university|carnegie mellon|clemson|columbia university|cornell|dartmouth|duke university|george washington|georgetown|harvard|johns hopkins|massachusetts institute|northeastern university|northwestern university|princeton|purdue|rice university|rutgers|stanford|syracuse university|temple university|tufts|vanderbilt|william & mary|yale)\b/, "us"],
  [/\b(uc (berkeley|davis|irvine|los angeles|merced|riverside|san diego|santa barbara|santa cruz)|ucla|mit|university of (chicago|houston|notre dame|rochester))\b/, "us"],
  [/\b(mcgill|university of toronto)\b/, "ca"],
  [/\b(university of (melbourne|sydney)|monash)\b/, "au"],
];

/** Lower case, without accents, so "Zürich" and "zurich" are the same. */
export function plain(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

const wholeWords = (names: string[]) =>
  new RegExp(`(?<![a-z])(?:${names.join("|")})(?![a-z])`, "g");

const COUNTRY_NAMES = FILTER_COUNTRIES.map((country) => ({
  value: country.value,
  pattern: wholeWords([country.label.toLowerCase(), ...(country.names ?? [])]),
}));
const US_STATE_NAMES = wholeWords(Object.values(US_STATES));
const CANADIAN_PROVINCE_NAMES = wholeWords([
  ...Object.values(CANADIAN_PROVINCES), "newfoundland", "prince edward island",
]);

// Names that contain another country's or state's name. Each is read once, then blanked out.
const LOOKALIKES: [RegExp, string | null][] = [
  [/\bnew south wales\b/g, "au"],
  [/\bnorthern ireland\b/g, "uk"],
  [/\bnew mexico\b/g, "us"],
  [/\bnew england\b/g, null],
  [/\bwashington,? d\.?c\b/g, "us"],
];

/** Countries named in the text, in full ("Germany", "Schweiz", "Wisconsin", "US"). */
function namedCountries(original: string): Set<string> {
  const found = new Set<string>();
  // Two-letter names only count in capitals: "us" in a sentence is not a country.
  if (/(?<![A-Za-z])(?:USA|US|U\.S\.A?\.?)(?![A-Za-z])/.test(original)) found.add("us");
  if (/(?<![A-Za-z])(?:UK|U\.K\.?|GB)(?![A-Za-z])/.test(original)) found.add("uk");

  let text = plain(original);
  for (const [pattern, country] of LOOKALIKES) {
    const without = text.replace(pattern, " ");
    if (without !== text && country) found.add(country);
    text = without;
  }
  for (const { value, pattern } of COUNTRY_NAMES) {
    if (text.search(pattern) >= 0) found.add(value);
  }
  if (found.size === 0) {
    if (text.search(CANADIAN_PROVINCE_NAMES) >= 0) found.add("ca");
    else if (text.search(US_STATE_NAMES) >= 0) found.add("us");
  }
  return found;
}

/** A trailing code, as in "Portland, ME", "Toronto, ON, CA" or "Parkville VIC". */
function countryFromCode(location: string): string | null {
  const parts = location.split(/[,;/()|·]|\s[-–—]\s/).map((part) => part.trim()).filter(Boolean);
  for (let i = parts.length - 1; i > 0; i--) {
    const code = parts[i].match(/^([A-Z]{2,3})(?:\s+[A-Z0-9][A-Z0-9 -]*)?$/)?.[1];
    if (!code) continue;
    const before = parts[i - 1];
    // "City, REGION, CC": after a region code, the last code is a country ("ON, CA" is Canada).
    if (/^[A-Z]{2,3}$/.test(before)) {
      const country = FILTER_COUNTRIES.find((c) => c.value.toUpperCase() === code)?.value;
      if (country) return country;
    }
    if (CANADIAN_PROVINCES[code]) return "ca";
    // DE is Delaware as well as Germany. Its few university towns are the exception here.
    if (code === "DE" && !/\b(newark|wilmington|dover)\b/i.test(before)) return "de";
    if (US_STATES[code]) return "us";
    if (AUSTRALIAN_STATES.includes(code)) return "au";
    const country = FILTER_COUNTRIES.find((c) => c.value.toUpperCase() === code)?.value;
    if (country) return country;
  }
  return null;
}

/**
 * The countries a job is in: from its location, or, when that names none, from its institution.
 * Empty when neither says, so such a job shows under no region or country.
 */
export function jobCountries(job: { location: string; institution?: string | null }): string[] {
  const location = job.location ?? "";
  const code = countryFromCode(location);
  const named = namedCountries(location);
  // "Norway, ME" is a town in Maine: a state or country code at the end outranks a country name
  // before it, unless that country is also written out ("Stanford, CA, United States").
  if (named.size > 0) {
    if (code === "us" && named.size === 1 && !named.has("us") && /,\s*[A-Z]{2}\s*$/.test(location)) return ["us"];
    return [...named];
  }
  if (code) return [code];

  const institution = job.institution ?? "";
  const known = INSTITUTION_COUNTRY.find(([pattern]) => pattern.test(plain(institution)));
  if (known) return [known[1]];
  return [...namedCountries(institution)];
}

/** The regions a job is in: those of its countries, plus any it names itself ("Europe"). */
export function jobRegions(job: { location: string; institution?: string | null }): string[] {
  const regions = new Set(
    jobCountries(job).map((value) => FILTER_COUNTRIES.find((c) => c.value === value)?.region ?? ""),
  );
  const text = plain(job.location ?? "").replace(/\bsouth africa\b/g, " ");
  for (const { value, label } of FILTER_REGIONS) {
    if (text.search(wholeWords([label.toLowerCase()])) >= 0) regions.add(value);
  }
  regions.delete("");
  return [...regions];
}
