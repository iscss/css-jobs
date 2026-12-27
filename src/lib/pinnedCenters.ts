/**
 * Centers whose jobs come first in the list, in this order. Everything else follows, newest first.
 *
 * A job belongs to a center when its institution matches and the posting names the center, so a job
 * elsewhere that only mentions one of them in passing is not moved up. To add or reorder centers,
 * change this list.
 */
export interface PinnableJob {
  title: string;
  institution: string;
  description: string;
  department?: string | null;
}

const PINNED_CENTERS: { name: string; institution: RegExp; mention: RegExp }[] = [
  {
    name: "Penn MEDIATED",
    institution: /university of pennsylvania|\bupenn\b/i,
    mention: /penn mediated|penn center (?:for|on) media,? technology,? (?:and|&) democracy/i,
  },
  {
    name: "UW Center for an Informed Public",
    institution: /university of washington/i,
    mention: /center for an informed public/i,
  },
];

/** 0 for the first center, 1 for the next, and one past the last for every other job. */
export function pinnedRank(job: PinnableJob): number {
  const text = [job.title, job.department, job.description].filter(Boolean).join("\n");
  const rank = PINNED_CENTERS.findIndex((c) => c.institution.test(job.institution) && c.mention.test(text));
  return rank === -1 ? PINNED_CENTERS.length : rank;
}
