// Measure the PROCESSOR time each active source needs, in Deno (the runtime the importer runs in).
//
// Why: an Edge Function worker is killed after about 2 seconds of processor time (HTTP 546,
// "CPU Time exceeded"). Waiting for a slow site costs nothing; parsing does. On 2026-11-29 one
// reader used 1.25 s just to read a list page and five sources lost their run. A source that
// is fast on a laptop can still be slow on the hosted runtime, so anything above about 0.7 s
// here is flagged.
//
//   python3 scripts/list-sources.py sources.json
//   deno run -A --node-modules-dir=none scripts/measure-source-cpu.ts sources.json
//   deno run -A --node-modules-dir=none scripts/measure-source-cpu.ts sources.json uc-ucla,wd-brown
//
// (Deno comes from `npm i deno` in a scratch folder if it is not installed: see INGESTION.md.)
// It runs the sources one at a time (concurrent runs would blur the numbers), takes about as long
// as the importer would in total, and does not call the AI review or write to any database.
import process from 'node:process';
import { ADAPTERS, setPdfTextReader } from '../supabase/functions/_shared/adapters.ts';
import { normalizeJob, SkippedJobError, StaleJobError } from '../supabase/functions/_shared/ingest.ts';
import { readPdfText } from '../supabase/functions/_shared/pdf.ts';

setPdfTextReader(readPdfText);

const FLAG_SECONDS = 0.7;
const file = Deno.args[0];
if (!file) throw new Error('usage: measure-source-cpu.ts sources.json [slug,slug]');
const only = Deno.args[1]?.split(',');
// deno-lint-ignore no-explicit-any
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sources = Object.values(JSON.parse(await Deno.readTextFile(file))) as any[];
const active = sources.filter((s) => s.is_active && (!only || only.includes(s.slug)));

const rows: { slug: string; cpu: number; wall: number; fetched: number; note: string }[] = [];
for (const s of active) {
  const cpuStart = process.cpuUsage();
  const wallStart = Date.now();
  let fetched = 0;
  let note = '';
  try {
    const adapter = ADAPTERS[s.adapter];
    if (!adapter) throw new Error('unknown adapter');
    const jobs = await adapter(s.feed_url, s.config ?? {});
    fetched = jobs.length;
    // The importer validates every job; that work counts too.
    for (const job of jobs) {
      try {
        await normalizeJob(job, s.slug, 'cpu-test', { maxAgeDays: s.max_age_days });
      } catch (e) {
        if (!(e instanceof StaleJobError) && !(e instanceof SkippedJobError)) note = `validation: ${String(e).slice(0, 60)}`;
      }
    }
  } catch (e) {
    note = `error: ${String(e).slice(0, 70)}`;
  }
  const used = process.cpuUsage(cpuStart);
  const row = { slug: s.slug, cpu: (used.user + used.system) / 1e6, wall: (Date.now() - wallStart) / 1000, fetched, note };
  rows.push(row);
  const flag = row.cpu > FLAG_SECONDS ? '  <-- HIGH' : '';
  console.log(`${s.slug.padEnd(38)} cpu ${row.cpu.toFixed(2)}s  wall ${row.wall.toFixed(0).padStart(3)}s  jobs ${String(fetched).padStart(3)}  ${note}${flag}`);
}

rows.sort((a, b) => b.cpu - a.cpu);
console.log('\nHighest processor time:');
for (const r of rows.slice(0, 8)) console.log(`  ${r.slug.padEnd(38)} ${r.cpu.toFixed(2)}s`);
const high = rows.filter((r) => r.cpu > FLAG_SECONDS);
console.log(`\n${rows.length} sources measured, ${high.length} above ${FLAG_SECONDS}s${high.length ? ': ' + high.map((r) => r.slug).join(', ') : ''}`);
