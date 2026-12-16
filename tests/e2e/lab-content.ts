// What the Lab holds, read straight from the content files on disk, so the tests
// hold whether nothing is published yet, only drafts exist, or a season is live.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

function entries(folder: string): { slug: string; front: string }[] {
  const dir = join(process.cwd(), 'src', 'content', folder);
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => /\.mdx?$/.test(f)).map((f) => ({
    slug: f.replace(/\.mdx?$/, ''),
    front: readFileSync(join(dir, f), 'utf8').split(/^---\s*$/m)[1] ?? '',
  }));
}

// top-level fields only: nested ones (a planned step's title) are indented
function field(front: string, name: string): string | undefined {
  const m = front.match(new RegExp(`^${name}:\\s*(.+)$`, 'm'));
  return m?.[1].trim().replace(/^["']|["']$/g, '');
}

export interface Season { slug: string; number: number; title: string; draft: boolean; announce: boolean; planned: number }
export interface Step { slug: string; title: string; season: number; episode: number; draft: boolean }

export const seasons: Season[] = entries('seasons').map(({ slug, front }) => ({
  slug,
  number: Number(field(front, 'number')),
  title: field(front, 'title') ?? '',
  draft: field(front, 'draft') === 'true',
  announce: field(front, 'announce') === 'true',
  planned: (front.match(/^\s+-\s+title:/gm) ?? []).length,
}));

export const steps: Step[] = entries('lab').map(({ slug, front }) => ({
  slug,
  title: field(front, 'title') ?? '',
  season: Number(field(front, 'season')),
  episode: Number(field(front, 'episode')),
  draft: field(front, 'draft') === 'true',
}));

export const liveSeasons = seasons.filter((s) => !s.draft).sort((a, b) => a.number - b.number);
export const seasonOf = (step: Step) => seasons.find((s) => s.number === step.season);
/** A step is live only if it and its season are both published. */
export const liveSteps = steps.filter((e) => !e.draft && liveSeasons.some((s) => s.number === e.season));
export const hiddenSteps = steps.filter((e) => !liveSteps.includes(e));

/** Draft seasons listed on the Lab page as coming soon: a row with no link, and no pages. */
export const soonSeasons = seasons.filter((s) => s.draft && s.announce).sort((a, b) => a.number - b.number);
/** Every season the Lab page lists, in order. */
export const listedSeasons = [...liveSeasons, ...soonSeasons].sort((a, b) => a.number - b.number);

/** Lab gets a tab in the header and footer once a season is published or announced. */
export const labLive = listedSeasons.length > 0;
export const navLabels = labLive ? ['About', 'Work', 'Lab', 'Contact'] : ['About', 'Work', 'Contact'];
