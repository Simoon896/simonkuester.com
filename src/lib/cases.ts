// Cases: each one takes a real incident and works through it from the defender's
// side, told in parts (what happened, would my tenant have the same weak spots,
// the fix, how you'd notice). A case file holds the overview and
// the planned parts. A part file is the write-up of one part. Every page that
// shows either goes through these helpers, so a draft can't leak onto one of
// them: pass withDrafts = false and drafts are gone (the live site), true and
// they show (the local preview).
// The one thing a draft case can show on the live site is a coming-soon row on
// the Cases page (title and summary only), and only if it says announce: true.
import { partSlug } from './story';

export interface CaseLike {
  id: string;
  data: { number: number; draft: boolean; announce?: boolean; colours: string[]; parts: { title: string; summary: string }[] };
}

export interface PartLike {
  id: string;
  data: { case: number; part: number; draft: boolean; title: string; summary: string };
}

/** Cases that may be shown, in order. */
export function visibleCases<T extends CaseLike>(cases: T[], withDrafts: boolean): T[] {
  return cases.filter((c) => withDrafts || !c.data.draft).sort((a, b) => a.data.number - b.data.number);
}

/**
 * Draft cases that are announced: the live site lists them on the Cases page as
 * coming soon, with no link and no pages of their own. The local preview shows
 * every draft in full instead, so it has none of these.
 */
export function announcedCases<T extends CaseLike>(cases: T[], withDrafts: boolean): T[] {
  if (withDrafts) return [];
  return cases.filter((c) => c.data.draft && c.data.announce).sort((a, b) => a.data.number - b.data.number);
}

/** Parts that may be shown, in order. A part never shows without its case. */
export function visibleParts<T extends PartLike>(parts: T[], cases: CaseLike[], withDrafts: boolean): T[] {
  const shown = new Set(visibleCases(cases, withDrafts).map((c) => c.data.number));
  return parts
    .filter((p) => shown.has(p.data.case) && (withDrafts || !p.data.draft))
    .sort((a, b) => a.data.case - b.data.case || a.data.part - b.data.part);
}

/** A part's colour: each part of a case has its own, cycling if there are more parts than colours. */
export function partColour(c: CaseLike, n: number): string {
  const { colours } = c.data;
  return colours[(n - 1) % colours.length];
}

// written and published / written but still a draft (local preview only) /
// the one being worked on / further out
export type PartState = 'published' | 'draft' | 'next' | 'planned';

export const STATE_LABEL: Record<PartState, string> = {
  published: 'Published',
  draft: 'Draft',
  next: 'Up next',
  planned: 'Planned',
};

export interface PlannedPart<T> {
  n: number;
  title: string;
  summary: string;
  colour: string;
  state: PartState;
  /** The write-up, once there is one to show. */
  entry?: T;
}

/**
 * A case's parts from first to last: the plan from the case file, with each
 * written part laid over its place in it. Pass only parts that may be shown.
 */
export function casePlan<T extends PartLike>(c: CaseLike, parts: T[]): PlannedPart<T>[] {
  const written = new Map(parts.filter((p) => p.data.case === c.data.number).map((p) => [p.data.part, p]));
  const count = Math.max(c.data.parts.length, ...written.keys(), 0);
  let nextGiven = false;
  return Array.from({ length: count }, (_, i) => {
    const n = i + 1;
    const entry = written.get(n);
    const planned = c.data.parts[i];
    let state: PartState;
    if (entry) state = entry.data.draft ? 'draft' : 'published';
    else if (!nextGiven) { state = 'next'; nextGiven = true; }
    else state = 'planned';
    return {
      n,
      title: entry?.data.title ?? planned?.title ?? `Part ${n}`,
      summary: entry?.data.summary ?? planned?.summary ?? '',
      colour: partColour(c, n),
      state,
      entry,
    };
  });
}

/** The colour a case wears on the outside: the part it is on now. */
export function caseColour<T extends PartLike>(c: CaseLike, parts: T[]): string {
  const plan = casePlan(c, parts);
  const current = plan.find((p) => p.state === 'next') ?? plan[plan.length - 1];
  return current?.colour ?? partColour(c, 1);
}

/** How many parts have a write-up to show. */
export function partsOut<T extends PartLike>(c: CaseLike, parts: T[]): number {
  return casePlan(c, parts).filter((p) => p.entry).length;
}

export const caseHref = (c: CaseLike): string => `/cases/${c.id}/`;
export const partHref = (c: CaseLike, part: PartLike): string => `/cases/${c.id}/${partSlug(c, part)}/`;
