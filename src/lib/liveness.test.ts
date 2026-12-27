import { describe, it, expect, vi } from 'vitest';
import {
  checkListing,
  classifyPage,
  classifyWorkday,
  workdayJsonUrl,
  workdaySearchTarget,
  linkCheckAction,
  oracleDetailUrl,
  classifyOracle,
  tugrazApiUrl,
  classifyTugraz,
} from '../../supabase/functions/_shared/liveness';

const now = new Date('2026-10-26T00:00:00Z');
const base = {
  requestedUrl: 'https://jobrxiv.org/job/some-role/',
  finalUrl: 'https://jobrxiv.org/job/some-role/',
  status: 200,
  now,
};
const page = (body: string, over = {}) => classifyPage({ ...base, body, ...over });
const ld = (extra: string) =>
  `<script type="application/ld+json">{"@type":"JobPosting"${extra}}</script>`;

describe('classifyPage', () => {
  it('calls an ordinary page live', () => {
    expect(page('<h1>Postdoc</h1><p>Apply now</p>').status).toBe('live');
  });

  it('does not treat the word "expired" in CSS or scripts as closed', () => {
    const body = `<style>/* do not allow relisting expired listings */</style>
      <script>var msg = "session expired";</script><p>Open role</p>`;
    expect(page(body).status).toBe('live');
  });

  it.each([404, 410])('flags HTTP %i as dead', (status) => {
    expect(page('', { status }).status).toBe('dead');
  });

  it.each([403, 429, 500, 503])('never acts on HTTP %i (unknown)', (status) => {
    expect(page('', { status }).status).toBe('unknown');
  });

  it('flags a redirect to the homepage as dead', () => {
    expect(page('<p>Welcome</p>', { finalUrl: 'https://jobrxiv.org/' }).status)
      .toBe('dead');
  });

  it('does not flag a redirect to another job page', () => {
    expect(
      page('<p>ok</p>', { finalUrl: 'https://jobrxiv.org/job/renamed/' }).status,
    ).toBe('live');
  });

  it('flags a past validThrough as closed', () => {
    const r = page(ld(',"validThrough":"2026-09-01T00:00:00Z"'));
    expect(r.status).toBe('closed');
    expect(r.reason).toContain('2026-09-01');
  });

  it('keeps a future validThrough live', () => {
    expect(page(ld(',"validThrough":"2026-12-01"')).status).toBe('live');
  });

  it('flags explicit closed notices in visible text', () => {
    expect(page('<div>This position has been filled.</div>').status).toBe('closed');
    expect(page('<p>No longer accepting applications</p>').status).toBe('closed');
  });
});

describe('soft 404 pages', () => {
  it.each([
    'This job was removed by the employer.',
    'The position is no longer open.',
    'Sorry, the job could not be found.',
    'The page you are looking for does not exist.',
  ])('flags "%s" as closed', (text) => {
    expect(page(`<h1>Careers</h1><p>${text}</p>`).status).toBe('closed');
  });

  it('does not flag ordinary posting text that mentions availability', () => {
    const text = 'Visa sponsorship is not available for this position. Relocation benefits are not available.';
    expect(page(`<h1>Lecturer</h1><p>${text}</p>`).status).toBe('live');
  });

  it('does not call a blank JavaScript shell live', () => {
    const shell = '<html><head><script src="app.js"></script></head><body><div id="root"></div></body></html>';
    expect(page(shell).status).toBe('unknown');
  });
});

describe('workday', () => {
  const url =
    'https://cornell.wd1.myworkdayjobs.com/CornellCareerPage/job/Ithaca-Main-Campus/PSiX-Program-Aide_WDR-1';

  it('builds the JSON endpoint from a page URL', () => {
    expect(workdayJsonUrl(url)).toBe(
      'https://cornell.wd1.myworkdayjobs.com/wday/cxs/cornell/CornellCareerPage/job/Ithaca-Main-Campus/PSiX-Program-Aide_WDR-1',
    );
  });

  it('handles a locale segment and ignores non-Workday URLs', () => {
    expect(
      workdayJsonUrl('https://x.wd5.myworkdayjobs.com/en-US/site/job/a/b'),
    ).toBe('https://x.wd5.myworkdayjobs.com/wday/cxs/x/site/job/a/b');
    expect(workdayJsonUrl('https://example.com/job/1')).toBeNull();
  });

  it('builds the JSON endpoint for myworkdaysite.com links (tenant in the path)', () => {
    expect(
      workdayJsonUrl('https://wd5.myworkdaysite.com/recruiting/uw/UWHires/job/Seattle-WA/Manager_REQ-0000133338'),
    ).toBe('https://wd5.myworkdaysite.com/wday/cxs/uw/UWHires/job/Seattle-WA/Manager_REQ-0000133338');
  });

  it('finds the search endpoint and requisition for a job JSON url', () => {
    expect(
      workdaySearchTarget('https://osu.wd1.myworkdayjobs.com/wday/cxs/osu/OSUCareers/job/Loc/Role-Name_R157181-1'),
    ).toEqual({
      searchUrl: 'https://osu.wd1.myworkdayjobs.com/wday/cxs/osu/OSUCareers/jobs',
      requisition: 'R157181-1',
    });
    expect(workdaySearchTarget('https://example.com/x')).toBeNull();
  });

  it('classifies by status and canApply', () => {
    expect(classifyWorkday(404, null).status).toBe('dead');
    expect(classifyWorkday(403, null).status).toBe('unknown');
    expect(classifyWorkday(200, { jobPostingInfo: { canApply: true } }).status).toBe('live');
    expect(classifyWorkday(200, { jobPostingInfo: { canApply: false } }).status).toBe('closed');
    expect(classifyWorkday(200, {}).status).toBe('unknown');
  });
});

describe('checkListing', () => {
  const fakeFetch = (status: number, finalUrl: string, body = '') =>
    () => Promise.resolve({
      status,
      url: finalUrl,
      text: () => Promise.resolve(body),
      json: () => Promise.resolve({}),
    });

  it('returns unknown, not dead, when the request throws', async () => {
    const r = await checkListing(
      'https://jobrxiv.org/job/x/',
      () => Promise.reject(new Error('boom')),
    );
    expect(r.status).toBe('unknown');
  });

  it('classifies a fetched page', async () => {
    const r = await checkListing(
      'https://jobrxiv.org/job/x/',
      fakeFetch(200, 'https://jobrxiv.org/'),
      now,
    );
    expect(r.status).toBe('dead');
  });
});

describe('checkListing: Workday 403 and rate limits', () => {
  const wdUrl = 'https://osu.wd1.myworkdayjobs.com/OSUCareers/job/Loc/Role-Name_R157181-1';
  const res = (status: number, json: unknown = {}, text = '') => ({
    status,
    url: wdUrl,
    text: () => Promise.resolve(text),
    json: () => Promise.resolve(json),
  });

  it('calls a 403 dead when the tenant search no longer lists the job', async () => {
    const fetchFn = vi.fn()
      .mockResolvedValueOnce(res(403))
      .mockResolvedValueOnce(res(200, { total: 0, jobPostings: [] }));
    const r = await checkListing(wdUrl, fetchFn, now);
    expect(r.status).toBe('dead');
    expect(fetchFn.mock.calls[1][1].method).toBe('POST');
  });

  it('leaves a 403 unknown when the job is still listed (we may be blocked)', async () => {
    const fetchFn = vi.fn()
      .mockResolvedValueOnce(res(403))
      .mockResolvedValueOnce(
        res(200, { total: 1, jobPostings: [{ externalPath: '/job/Loc/Role-Name_R157181-1' }] }),
      );
    expect((await checkListing(wdUrl, fetchFn, now)).status).toBe('unknown');
  });

  it('leaves a 403 unknown when the search itself fails', async () => {
    const fetchFn = vi.fn()
      .mockResolvedValueOnce(res(403))
      .mockResolvedValueOnce(res(500));
    expect((await checkListing(wdUrl, fetchFn, now)).status).toBe('unknown');
  });

  it('retries once after a 429 and then reads the page', async () => {
    vi.useFakeTimers();
    const fetchFn = vi.fn()
      .mockResolvedValueOnce(res(429))
      .mockResolvedValueOnce(res(200, {}, '<h1>Postdoc</h1><p>This listing has expired.</p>'));
    const pending = checkListing('https://jobrxiv.org/job/x/', fetchFn, now);
    await vi.advanceTimersByTimeAsync(5000);
    const r = await pending;
    vi.useRealTimers();
    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(r.status).toBe('closed');
  });

  it('stays unknown if the site is still rate limiting after the retry', async () => {
    vi.useFakeTimers();
    const fetchFn = vi.fn().mockResolvedValue(res(429));
    const pending = checkListing('https://jobrxiv.org/job/x/', fetchFn, now);
    await vi.advanceTimersByTimeAsync(5000);
    const r = await pending;
    vi.useRealTimers();
    expect(r.status).toBe('unknown');
  });
});

describe('linkCheckAction', () => {
  const imported = { is_auto_imported: true };
  const byPerson = { is_auto_imported: false };

  it.each(['dead', 'closed'] as const)('deletes an imported pending or rejected job that is %s', (status) => {
    expect(linkCheckAction({ approval_status: 'pending', ...imported }, status)).toBe('delete');
    expect(linkCheckAction({ approval_status: 'rejected', ...imported }, status)).toBe('delete');
  });

  it.each(['dead', 'closed'] as const)('keeps a person\'s own pending or rejected submission that is %s', (status) => {
    expect(linkCheckAction({ approval_status: 'pending', ...byPerson }, status)).toBe('record');
    expect(linkCheckAction({ approval_status: 'rejected', ...byPerson }, status)).toBe('record');
    expect(linkCheckAction({ approval_status: 'draft', ...byPerson }, status)).toBe('record');
  });

  it.each(['dead', 'closed'] as const)('hides a published job that is %s, whoever posted it', (status) => {
    expect(linkCheckAction({ approval_status: 'approved', ...imported }, status)).toBe('hide');
    expect(linkCheckAction({ approval_status: 'approved', ...byPerson }, status)).toBe('hide');
  });

  it.each(['live', 'unknown'] as const)('only records a %s result', (status) => {
    expect(linkCheckAction({ approval_status: 'pending', ...imported }, status)).toBe('record');
    expect(linkCheckAction({ approval_status: 'approved', ...imported }, status)).toBe('record');
  });

  it('treats a missing flag as not imported', () => {
    expect(linkCheckAction({ approval_status: 'pending', is_auto_imported: null }, 'dead')).toBe('record');
  });
});

describe('Oracle Recruiting links', () => {
  const page = 'https://careersearch.stanford.edu/hcmUI/CandidateExperience/en/sites/stanford/job/200340';
  const res = (status: number, json: unknown = {}) => ({
    status,
    url: page,
    text: () => Promise.resolve(''),
    json: () => Promise.resolve(json),
  });

  it('maps a careers page address to the REST detail address', () => {
    expect(oracleDetailUrl(page)).toBe(
      'https://careersearch.stanford.edu/hcmRestApi/resources/latest/recruitingCEJobRequisitionDetails' +
        '?expand=all&onlyData=true&finder=ById;Id=%22200340%22,siteNumber=stanford',
    );
  });

  it('handles a language segment like en-GB and ignores other addresses', () => {
    expect(oracleDetailUrl('https://x.example/hcmUI/CandidateExperience/en-GB/sites/CX_1/job/55'))
      .toContain('siteNumber=CX_1');
    expect(oracleDetailUrl('https://example.com/jobs/1')).toBeNull();
  });

  it('calls a requisition the service no longer lists dead', () => {
    expect(classifyOracle(200, { items: [] }).status).toBe('dead');
    expect(classifyOracle(404, null).status).toBe('dead');
  });

  it('calls a listed requisition live, and one past its posting end date closed', () => {
    const now = new Date('2026-11-07T00:00:00Z');
    expect(classifyOracle(200, { items: [{ ExternalPostedEndDate: '2026-12-31T08:00:00+00:00' }] }, now).status).toBe('live');
    expect(classifyOracle(200, { items: [{ ExternalPostedEndDate: '2026-10-01T08:00:00+00:00' }] }, now).status).toBe('closed');
    expect(classifyOracle(200, { items: [{}] }, now).status).toBe('live');
  });

  it('never acts on a failed or odd response', () => {
    expect(classifyOracle(503, null).status).toBe('unknown');
    expect(classifyOracle(403, null).status).toBe('unknown');
    expect(classifyOracle(200, {}).status).toBe('unknown');
  });

  it('checkListing uses the REST service, so a made-up job is not called live', async () => {
    const fetchFn = vi.fn().mockResolvedValue(res(200, { items: [] }));
    const r = await checkListing(page, fetchFn, now);
    expect(r.status).toBe('dead');
    expect(String(fetchFn.mock.calls[0][0])).toContain('/hcmRestApi/');
  });
});

describe('removed postings on SuccessFactors and UC recruitment sites', () => {
  it('flags a SuccessFactors job that redirects to the error page', () => {
    const result = classifyPage({
      ...base,
      requestedUrl: 'https://careers.example.edu/job/Durham-Postdoc-NC/1000000001/',
      finalUrl: 'https://careers.example.edu/errorpage/?errortype=Exception',
      body: '<p>Careers</p>',
    });
    expect(result).toEqual({ status: 'dead', reason: 'redirected to an error page' });
  });

  it('keeps a SuccessFactors job that stays on its own address', () => {
    const url = 'https://careers.example.edu/job/Durham-Postdoc-NC/1000000001/';
    expect(classifyPage({ ...base, requestedUrl: url, finalUrl: url, body: '<p>Postdoc</p>' }).status).toBe('live');
  });

  it('flags a UC recruitment that redirects to the list of recruitments', () => {
    const result = classifyPage({
      ...base,
      requestedUrl: 'https://recruit.example.edu/JPF05571',
      finalUrl: 'https://recruit.example.edu/apply',
      body: '<p>Browse Open Recruitments</p>',
    });
    expect(result).toEqual({ status: 'dead', reason: 'redirected away from the recruitment' });
  });

  it('does not close a UC recruitment on its review date, only on its final date', () => {
    const body =
      ld(',"validThrough":"2026-10-20T23:59:59-08:00"') +
      '<p>Most recent review date: Sunday, Oct 18, 2026</p>' +
      '<p>Final date: Tuesday, Oct 12, 2027 at 11:59pm (Pacific Time)</p>';
    const url = 'https://recruit.example.edu/JPF05571';
    expect(classifyPage({ ...base, requestedUrl: url, finalUrl: url, body }).status).toBe('live');

    const passed = body.replace('Oct 12, 2027', 'Oct 12, 2026');
    expect(classifyPage({ ...base, requestedUrl: url, finalUrl: url, body: passed })).toEqual({
      status: 'closed',
      reason: 'closing date passed (2026-10-12)',
    });
  });
});

describe('removed postings on PeopleAdmin, ETH Zurich and HR-Manager', () => {
  const dead = (requestedUrl: string, finalUrl: string, body = '<p>List</p>') =>
    classifyPage({ ...base, requestedUrl, finalUrl, body });

  it('flags a PeopleAdmin posting that redirects to the list of postings', () => {
    expect(dead('https://jobs.example.edu/postings/284842', 'https://jobs.example.edu/postings').status).toBe('dead');
    expect(dead('https://x.peopleadmin.com/postings/99999999/', 'https://x.peopleadmin.com/postings').status).toBe('dead');
  });

  it('keeps a PeopleAdmin posting that stays at its own address', () => {
    const url = 'https://jobs.example.edu/postings/284842';
    expect(dead(url, url, '<p>Posting Information</p>').status).toBe('live');
  });

  it('does not treat an ordinary move to a parent path as removal when there is no id', () => {
    expect(dead('https://example.edu/about/team', 'https://example.edu/about').status).toBe('live');
  });

  it('flags an ETH Zurich job that redirects to the portal front page', () => {
    expect(dead('https://jobs.ethz.ch/job/view/12279', 'https://jobs.ethz.ch/site/index').status).toBe('dead');
  });

  it('flags an HR-Manager page saying the project does not exist', () => {
    const result = dead(
      'https://candidate.hr-manager.net/ApplicationInit.aspx?cid=119&ProjectId=1',
      'https://candidate.hr-manager.net/ApplicationInit.aspx?cid=119&ProjectId=1',
      '<p>A project with ID 1 does not exist - please try again.</p>',
    );
    expect(result.status).toBe('closed');
  });
});

describe('a closing date without a time', () => {
  const run = (validThrough: string, at: string) =>
    classifyPage({ ...base, now: new Date(at), body: ld(`,"validThrough":"${validThrough}"`) }).status;

  it('keeps the job open all through the closing day', () => {
    expect(run('2026-11-27', '2026-11-27T15:00:00Z')).toBe('live');
    expect(run('2026-11-27T00:00:00+00:00', '2026-11-27T15:00:00Z')).toBe('live');
    expect(run('2026-11-27T00:00:00.000Z', '2026-11-27T23:00:00Z')).toBe('live');
  });

  it('closes it the next day, and still honours a real closing time', () => {
    expect(run('2026-11-27', '2026-11-28T00:30:00Z')).toBe('closed');
    expect(run('2026-11-27T12:00:00Z', '2026-11-27T13:00:00Z')).toBe('closed');
  });
});

describe('removed postings that still answer 200 on Taleo, Academic Jobs Online and Copenhagen', () => {
  const taleo = 'https://uni.taleo.net/careersection/ex_faculty/jobdetail.ftl?job=1&lang=en';
  const frame = '<input id="ftlpageid" value="requisitionDescriptionPage"><p>Careers at the university for everyone here.</p>';
  const check = (url: string, body: string) =>
    classifyPage({ requestedUrl: url, finalUrl: url, status: 200, body, now });

  it('calls a Taleo page with no JobPosting removed, and one with it live', () => {
    expect(check(taleo, frame)).toMatchObject({ status: 'dead' });
    expect(check(taleo, `${frame}${ld(',"title":"Lecturer"')}`)).toEqual({ status: 'live', reason: 'ok' });
  });

  it('does not call a Taleo "career section unavailable" page removed', () => {
    expect(check(taleo, '<title>Career Section Unavailable</title><p>Please try again later today.</p>').status)
      .toBe('live');
  });

  describe('Academic Jobs Online', () => {
    // The wording is the site's own, read on 2026-12-27. None of its pages has a JobPosting block.
    const url = 'https://academicjobsonline.org/ajo/jobs/33464';
    const job = (dates: string, notice = '') =>
      '<title>Cornell University, Center for Data Science for Enterprise and Society </title>' +
      `<p>Position ID: Cornell-CDSES-ARPF27 [#33464] Appl Deadline: ${dates}</p>${notice}<p>Position Description</p>`;

    it('keeps an open job, which has no JobPosting block', () => {
      expect(check(url, job('2027/01/19 23:59:59 (posted 2026/11/18)'))).toEqual({ status: 'live', reason: 'ok' });
    });

    it('calls an address that shows the list of all jobs removed, over http too', () => {
      const list = '<title>Job Listings</title><p>Find by ID# or keywords Job Listings [ by deadline ]</p>';
      expect(check(url, list)).toMatchObject({ status: 'dead' });
      expect(check(url.replace('https:', 'http:'), list)).toMatchObject({ status: 'dead' });
    });

    it('calls a job the site marks as closed closed', () => {
      const finished = '2025/06/30 23:59:59 finished (2025/05/06, finished 2026/01/03)';
      expect(check(url, job(finished, '<b>*** this position has been closed. ***</b>'))).toMatchObject({ status: 'closed' });
      expect(check(url, job(finished,
        '*** this position has been closed and new applications are no longer accepted. ***'))).toMatchObject({ status: 'closed' });
    });
  });

  it('calls a Copenhagen address that shows the "All vacancies" list removed', () => {
    const url = 'https://employment.ku.dk/all-vacancies/?show=1';
    expect(check(url, '<h1>\n  All vacancies\n</h1><p>Search all vacancies here</p>')).toMatchObject({ status: 'dead' });
    expect(check(url, '<h1>PhD position in Geoscience</h1><p>Apply to join our team now.</p>').status).toBe('live');
  });
});

describe('Bocconi job market links', () => {
  const url = 'https://jobmarket.unibocconi.eu/?id=1034';
  const check = (body: string) => classifyPage({ requestedUrl: url, finalUrl: url, status: 200, body, now });
  it('calls a page without the position row removed, and one with it live', () => {
    expect(check('<button>All positions</button><p>No session online.</p>')).toMatchObject({ status: 'dead' });
    expect(check('<button>All positions</button><table><tr id="1034"><td>ID 1034 Position text for the call</td></tr></table>').status)
      .toBe('live');
  });
  it('does not judge a page that is not the job market at all', () => {
    expect(check('<h1>Down for maintenance</h1><p>Please come back later this afternoon.</p>').status).toBe('live');
  });
});

describe('PDF notice links', () => {
  const url = 'https://www.eui.example/Documents/2026/V-1-2026.pdf';
  const reply = (status: number) => vi.fn().mockResolvedValue({ status, url, text: vi.fn().mockResolvedValue('') });
  it('asks for a PDF, and calls an answering one live without reading it', async () => {
    const fetchFn = reply(200);
    expect(await checkListing(url, fetchFn as never, now)).toEqual({ status: 'live', reason: 'ok' });
    expect(fetchFn.mock.calls[0][1].headers.Accept).toContain('application/pdf');
  });
  it('calls a missing one dead, and a refusal unknown', async () => {
    expect((await checkListing(url, reply(404) as never, now)).status).toBe('dead');
    expect((await checkListing(url, reply(406) as never, now)).status).toBe('unknown');
  });
});

describe('TU Graz links', () => {
  const id = '414e2d9b-318c-4c2a-b3e8-0d419a0e8831';
  it('maps a public page to its JSON address, and ignores other sites', () => {
    expect(tugrazApiUrl(`https://jobs.tugraz.at/en/jobs/${id}`))
      .toBe(`https://personal.tugraz.at/api/erec/public/job-postings/${id}`);
    expect(tugrazApiUrl('https://jobs.tugraz.at/en/')).toBeNull();
    expect(tugrazApiUrl('https://example.org/jobs/' + id)).toBeNull();
  });

  it('judges the JSON answer: gone, unpublished, closed, open', () => {
    expect(classifyTugraz(404, null)).toMatchObject({ status: 'dead' });
    expect(classifyTugraz(500, null).status).toBe('unknown');
    expect(classifyTugraz(200, { is_published: false })).toMatchObject({ status: 'dead' });
    expect(classifyTugraz(200, { application_deadline: '2026-10-25' }, now)).toMatchObject({ status: 'closed' });
    expect(classifyTugraz(200, { application_deadline: '2026-10-26' }, now)).toEqual({ status: 'live', reason: 'ok' });
    expect(classifyTugraz(200, {}, now).status).toBe('live');
    expect(classifyTugraz(200, null, now).status).toBe('unknown');
  });

  it('asks the JSON service, not the page, in checkListing', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ status: 404, url: '', json: async () => ({}), text: async () => '' });
    const result = await checkListing(`https://jobs.tugraz.at/en/jobs/${id}`, fetchFn as never, now);
    expect(result.status).toBe('dead');
    expect(fetchFn.mock.calls[0][0]).toContain('/api/erec/public/job-postings/');
  });
});
