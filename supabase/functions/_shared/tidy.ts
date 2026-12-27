// Makes the plain text of a posting pleasant to read. Used twice: by the importer on new jobs,
// and by the site when it shows a job, so older jobs with untidy text look right too.
// It removes empty space and page furniture and never rewords anything.

// A whole line that is only one of these came from the website around the advert, not the advert.
const FURNITURE = new RegExp(
  '^(?:' + [
    'skip to (?:main )?content', 'toggle navigation', 'home', 'search jobs', 'log ?in ?/ ?create account',
    'help', 'bookmark this (?:posting|job)', 'print preview', 'apply for this job', 'solliciteer nu',
    'deel deze vacature', 'print', 'drucken', 'übersicht', 'chevron_(?:left|right)', '-{3,}',
  ].join('|') + ')\\s*\\|?$',
  'i',
);
const MENU_LINK = /^.{1,50}>>$/;
const BULLET = /^[•·▪◦‣●○*–-](?:\s+|$)/;

const ENTITIES: Record<string, string> = {
  euro: '€', pound: '£', nbsp: ' ', amp: '&', bull: '•', middot: '·', ndash: '–', mdash: '—',
  rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', quot: '"', hellip: '…',
};

/**
 * One blank line at most between paragraphs, none between list items, no lone bullets and no stray
 * spaces. Pass the job's title to drop the copies of it that some sites put above the advert.
 */
export function tidyText(text: string, title = ''): string {
  const heading = title.trim().toLowerCase();
  const lines = text
    .replace(/&([a-z]+);/g, (all, name) => ENTITIES[name] ?? all)
    .replace(/<!--|-->/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u200b\u200e\u200f\ufeff]/g, '')
    .split('\n')
    .map((line) => line.replace(/[ \t\u00a0\u2002-\u200a\u202f]+/g, ' ').replace(/ ([,.])(?=\s|$)/g, '$1').replace(/ -{3,} ?$/, '').trim());

  const out: string[] = [];
  let gap = false; // blank line(s) since the last kept line
  let bullet = false; // a bullet whose text is on a later line
  let started = false; // the advert's first real paragraph has been reached
  for (let line of lines) {
    if (!line) {
      gap = true;
      continue;
    }
    if (/^[•·▪◦‣●○*–-](?: \*)?$/.test(line)) {
      bullet = true;
      continue;
    }
    const plain = line.replace(BULLET, '');
    if (FURNITURE.test(plain) || MENU_LINK.test(plain) || (!started && heading && plain.toLowerCase() === heading)) {
      bullet = false;
      gap = true;
      continue;
    }
    if (bullet && !BULLET.test(line)) line = `• ${line}`;
    bullet = false;
    if (line.length > 80) started = true;

    const previous = out[out.length - 1];
    // A sentence the site's layout broke in two: "... of at least € 3,204" / "to at most € 4,051".
    if (
      previous && !BULLET.test(line) && /^\p{Ll}/u.test(line) && !/[.:;!?]$/.test(previous) &&
      (BULLET.test(previous) || previous.length > 60)
    ) {
      out[out.length - 1] = `${previous} ${line}`;
      gap = false;
      continue;
    }
    const bothItems = previous !== undefined && BULLET.test(previous) && BULLET.test(line);
    if (gap && previous !== undefined && !bothItems) out.push('');
    out.push(line);
    gap = false;
  }
  return out.join('\n');
}

export type TextBlock = { type: 'paragraph'; text: string } | { type: 'list'; items: string[] };

/** The tidied text as paragraphs and bulleted lists. */
export function textBlocks(text: string, title = ''): TextBlock[] {
  const blocks: TextBlock[] = [];
  let open: TextBlock | null = null;
  for (const line of tidyText(text, title).split('\n')) {
    if (!line) {
      open = null;
    } else if (/^[•·▪◦‣●○]\s/.test(line) || /^[*–-]\s+\S/.test(line)) {
      const item = line.replace(BULLET, '');
      if (open?.type === 'list') open.items.push(item);
      else blocks.push(open = { type: 'list', items: [item] });
    } else if (open?.type === 'paragraph') {
      open.text += `\n${line}`;
    } else {
      blocks.push(open = { type: 'paragraph', text: line });
    }
  }
  return blocks;
}

/** One line for a card: the first real paragraph, or the whole text when every line is short. */
export function summaryLine(text: string, title = ''): string {
  const lines = tidyText(text, title).split('\n')
    .filter((line) => line && !/^application deadline: \S+$/i.test(line));
  const first = lines.find((line) =>
    line.length > 80 && !BULLET.test(line) && !/equal opportunity|chancengleichheit/i.test(line));
  return first ?? lines.join(' ');
}
