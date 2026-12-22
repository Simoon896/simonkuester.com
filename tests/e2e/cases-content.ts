// What Cases holds, read straight from the content files on disk, so the tests
// hold whether nothing is published yet, only drafts exist, or a case is live.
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

// top-level fields only: nested ones (a planned part's title) are indented
function field(front: string, name: string): string | undefined {
  const m = front.match(new RegExp(`^${name}:\\s*(.+)$`, 'm'));
  return m?.[1].trim().replace(/^["']|["']$/g, '');
}

export interface Case { slug: string; number: number; title: string; draft: boolean; announce: boolean; planned: number }
/** `path` is the part's address within its case: the file name without the case's name in front.
 * `story` and `tenant` say whether it has a story picture or a test-tenant picture. */
export interface Part { slug: string; path: string; title: string; case: number; part: number; draft: boolean; story: boolean; tenant: boolean }

export const cases: Case[] = entries('cases').map(({ slug, front }) => ({
  slug,
  number: Number(field(front, 'number')),
  title: field(front, 'title') ?? '',
  draft: field(front, 'draft') === 'true',
  announce: field(front, 'announce') === 'true',
  planned: (front.match(/^\s+-\s+title:/gm) ?? []).length,
}));

export const parts: Part[] = entries('case-parts').map(({ slug, front }) => {
  const n = Number(field(front, 'case'));
  const owner = cases.find((c) => c.number === n)?.slug;
  return {
    slug,
    path: owner && slug.startsWith(`${owner}-`) ? slug.slice(owner.length + 1) : slug,
    title: field(front, 'title') ?? '',
    case: n,
    part: Number(field(front, 'part')),
    draft: field(front, 'draft') === 'true',
    story: /^moments:/m.test(front),
    tenant: /^tenant:/m.test(front),
  };
});

export const liveCases = cases.filter((c) => !c.draft).sort((a, b) => a.number - b.number);
export const caseOf = (part: Part) => cases.find((c) => c.number === part.case);
/** A part is live only if it and its case are both published. */
export const liveParts = parts.filter((p) => !p.draft && liveCases.some((c) => c.number === p.case));
export const hiddenParts = parts.filter((p) => !liveParts.includes(p));

/** Draft cases listed on the Cases page as coming soon: a row with no link, and no pages. */
export const soonCases = cases.filter((c) => c.draft && c.announce).sort((a, b) => a.number - b.number);
/** Every case the Cases page lists, in order. */
export const listedCases = [...liveCases, ...soonCases].sort((a, b) => a.number - b.number);

/** Cases gets a tab in the header and footer once a case is published or announced. */
export const casesLive = listedCases.length > 0;
export const navLabels = casesLive ? ['About', 'Work', 'Cases', 'Contact'] : ['About', 'Work', 'Contact'];
