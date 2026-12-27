import { describe, it, expect } from 'vitest';
import { FILTER_COUNTRIES, FILTER_REGIONS, jobCountries, jobRegions } from './filterLocations';
import { filterJobs, hasFilters, matchesSearch, NO_FILTERS, type FilterableJob, type JobListFilters } from './jobFilters';
import { LIVE_JOBS } from './liveJobs.fixture';

const job = (o: Partial<FilterableJob> = {}): FilterableJob => ({
  title: 'Postdoc in Network Science', institution: 'Example Institute', location: 'Not specified',
  description: 'Study how people behave online.', job_type: 'Postdoc', job_tags: [], ...o,
});
const at = (location: string, institution = 'Example Institute') => jobCountries({ location, institution });
const run = (jobs: FilterableJob[], f: Partial<JobListFilters>, sort?: 'newest' | 'deadline') =>
  filterJobs(jobs, { ...NO_FILTERS, ...f }, sort).map((j) => j.title);

describe('country filter', () => {
  it('does not find the United States inside Austria, Australia or anything else', () => {
    expect(at('Vienna, Austria')).toEqual(['at']);
    expect(at('Melbourne, Australia')).toEqual(['au']);
    expect(at('Graz, Austria')).not.toContain('us');
    expect(at('Brussels, Belgium')).toEqual(['be']);
    expect(at('Main Campus', 'Somewhere')).toEqual([]);
  });

  it.each([
    ['Bloomington, Indiana', 'us'], ['Milwaukee, WI', 'us'], ['Albuquerque, New Mexico', 'us'],
    ['Ithaca, NY', 'us'], ['Notre Dame, IN, United States', 'us'], ['Philadelphia, PA 19104', 'us'],
    ['Washington, DC', 'us'], ['Norway, ME', 'us'], ['Newark, DE', 'us'], ['Berlin, DE', 'de'],
    ['Stanford, CA', 'us'], ['Toronto, ON, CA', 'ca'], ['London, ON', 'ca'], ['Montréal, Québec', 'ca'],
    ['Sydney, New South Wales', 'au'], ['Parkville VIC, Australia', 'au'], ['Sydney, NSW', 'au'],
    ['Belfast, Northern Ireland', 'uk'], ['Dublin, Ireland', 'ie'], ['Leeds, UK', 'uk'],
    ['Zürich, Schweiz', 'ch'], ['Wien, Österreich', 'at'], ['Zurich, CH', 'ch'], ['Kgs. Lyngby, Denmark', 'dk'],
    ['Johannesburg, South Africa', 'za'], ['Seoul, South Korea', 'kr'], ['Bangalore, India', 'in'],
  ])('reads %s', (location, country) => {
    expect(at(location)).toEqual([country]);
  });

  it('finds a job in every country it names', () => {
    expect(at('Berlin, Germany or Paris, France').sort()).toEqual(['de', 'fr']);
  });

  it('uses the institution only when the location names no country', () => {
    expect(at('Parkville', 'University of Melbourne')).toEqual(['au']);
    expect(at('Not specified', 'University of Maine')).toEqual(['us']);
    expect(at('Berlin, Germany', 'Stanford University')).toEqual(['de']);
  });

  it('recognises every country it offers', () => {
    for (const { value, label } of FILTER_COUNTRIES) expect(at(`City, ${label}`)).toEqual([value]);
  });

  it('places all 46 live jobs where a person would', () => {
    const wrong = LIVE_JOBS.filter(([, institution, location, country]) =>
      jobCountries({ location, institution }).join() !== (country ?? ''));
    expect(wrong).toEqual([]);
  });
});

describe('region filter', () => {
  it('follows the country, and gives every country a real region', () => {
    expect(jobRegions({ location: 'Vienna, Austria' })).toEqual(['europe']);
    expect(jobRegions({ location: 'Portland, ME' })).toEqual(['north-america']);
    const regions = FILTER_REGIONS.map((r) => r.value);
    for (const c of FILTER_COUNTRIES) expect(regions).toContain(c.region);
  });

  it('accepts a region named by the posting', () => {
    expect(jobRegions({ location: 'Anywhere in Europe' })).toEqual(['europe']);
    expect(jobRegions({ location: 'Cape Town, South Africa' })).toEqual(['africa']);
  });
});

describe('search', () => {
  const zurich = job({ title: 'PhD in Social Networks', institution: 'ETH Zürich', job_type: 'PhD', location: 'Zürich, Schweiz' });

  it('matches all words in any order, ignoring case, accents and extra spaces', () => {
    for (const q of ['networks social', '  ZURICH ', 'phd zürich', 'Zurich, networks', 'switzerland']) {
      expect(matchesSearch(zurich, q), q).toBe(true);
    }
    expect(matchesSearch(zurich, 'networks biology')).toBe(false);
    expect(matchesSearch(zurich, '   ')).toBe(true);
  });

  it('reads short words whole, so AI does not match "available" or "maintain"', () => {
    const plainJob = job({ description: 'Funding is available. Maintain the website.' });
    expect(matchesSearch(plainJob, 'AI')).toBe(false);
    expect(matchesSearch(job({ description: 'Work on AI, and society.' }), 'ai')).toBe(true);
    expect(matchesSearch(job({ description: 'We study LLMs.' }), 'llm')).toBe(true);
  });

  it('treats symbols as text', () => {
    expect(matchesSearch(job({ description: 'Use C++ or R.' }), 'c++')).toBe(true);
    expect(matchesSearch(job(), '(')).toBe(false);
  });

  it('looks at tags', () => {
    expect(matchesSearch(job({ job_tags: [{ tag: 'polarization' }] }), 'polariz')).toBe(true);
  });
});

describe('the filters together', () => {
  const jobs = [
    job({ title: 'A', job_type: 'Faculty', location: 'Boston, MA', application_deadline: '2027-03-01' }),
    job({ title: 'B', job_type: 'PhD', location: 'Vienna, Austria', is_remote: true }),
    job({ title: 'C', job_type: 'Other', location: 'Remote, US', is_featured: true, application_deadline: '2027-01-05' }),
    job({ title: 'D', job_type: 'Faculty', location: 'Sydney, Australia' }),
  ];

  it('shows everything with no filter', () => {
    expect(run(jobs, {})).toEqual(['A', 'B', 'C', 'D']);
    expect(hasFilters(NO_FILTERS)).toBe(false);
    expect(hasFilters({ ...NO_FILTERS, search: '  ' })).toBe(false);
    expect(hasFilters({ ...NO_FILTERS, region: 'europe' })).toBe(true);
  });

  it('applies each filter alone', () => {
    expect(run(jobs, { types: ['Faculty'] })).toEqual(['A', 'D']);
    expect(run(jobs, { types: ['Faculty', 'PhD'] })).toEqual(['A', 'B', 'D']);
    expect(run(jobs, { types: ['Other'] })).toEqual(['C']);
    expect(run(jobs, { remote: true })).toEqual(['B', 'C']);
    expect(run(jobs, { featured: true })).toEqual(['C']);
    expect(run(jobs, { country: 'us' })).toEqual(['A', 'C']);
    expect(run(jobs, { region: 'oceania' })).toEqual(['D']);
  });

  it('narrows when filters are combined', () => {
    expect(run(jobs, { types: ['Faculty'], country: 'us' })).toEqual(['A']);
    expect(run(jobs, { types: ['PhD'], country: 'us' })).toEqual([]);
  });

  it('sorts by deadline, undated last in their original order, without changing the input', () => {
    expect(run(jobs, {}, 'deadline')).toEqual(['C', 'A', 'B', 'D']);
    expect(jobs.map((j) => j.title)).toEqual(['A', 'B', 'C', 'D']);
  });
});

describe('pinned centers', () => {
  const penn = 'University of Pennsylvania';
  const jobs = [
    job({ title: 'Newest' }),
    job({ title: 'CIP', institution: 'University of Washington', department: 'Information School, Center for an Informed Public', application_deadline: '2027-01-15' }),
    job({ title: 'Other Penn job', institution: penn }),
    job({ title: 'Research Director - Penn Center for Media, Technology, and Democracy', institution: penn, application_deadline: '2027-03-01' }),
    job({ title: 'Knight Fellow', institution: penn, description: 'With the Penn Center on Media, Technology, and Democracy (Penn MEDIATED).' }),
    job({ title: 'Mentions it', institution: 'Elsewhere College', description: 'We work with Penn MEDIATED and the Center for an Informed Public.' }),
  ];

  it('come first, in order, and the rest stay newest first', () => {
    expect(run(jobs, {})).toEqual([
      'Research Director - Penn Center for Media, Technology, and Democracy', 'Knight Fellow',
      'CIP',
      'Newest', 'Other Penn job', 'Mentions it',
    ]);
  });

  it('still obey the filters, and do not change the deadline sort', () => {
    expect(run(jobs, { search: 'informed public' })).toEqual(['CIP', 'Mentions it']);
    expect(run(jobs, {}, 'deadline').slice(0, 3)).toEqual([
      'CIP', 'Research Director - Penn Center for Media, Technology, and Democracy', 'Newest',
    ]);
  });
});
