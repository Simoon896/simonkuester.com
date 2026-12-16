// Lab: seasons that each take one problem and build the fix a step at a time.
// A season file holds the problem, the goal and the planned steps. A step file is
// the write-up of one step. Every page that shows either goes through these
// helpers, so a draft can't leak onto one of them: pass withDrafts = false and
// drafts are gone (the live site), true and they show (the local preview).
// The one thing a draft season can show on the live site is a coming-soon row on
// the Lab page (title and summary only), and only if it says announce: true.

export interface SeasonLike {
  id: string;
  data: { number: number; draft: boolean; announce?: boolean; colours: string[]; steps: { title: string; summary: string }[] };
}

export interface StepLike {
  id: string;
  data: { season: number; episode: number; draft: boolean; title: string; summary: string };
}

/** Seasons that may be shown, in order. */
export function visibleSeasons<T extends SeasonLike>(seasons: T[], withDrafts: boolean): T[] {
  return seasons.filter((s) => withDrafts || !s.data.draft).sort((a, b) => a.data.number - b.data.number);
}

/**
 * Draft seasons that are announced: the live site lists them on the Lab page as
 * coming soon, with no link and no pages of their own. The local preview shows
 * every draft in full instead, so it has none of these.
 */
export function announcedSeasons<T extends SeasonLike>(seasons: T[], withDrafts: boolean): T[] {
  if (withDrafts) return [];
  return seasons.filter((s) => s.data.draft && s.data.announce).sort((a, b) => a.data.number - b.data.number);
}

/** Steps that may be shown, in order. A step never shows without its season. */
export function visibleSteps<T extends StepLike>(steps: T[], seasons: SeasonLike[], withDrafts: boolean): T[] {
  const shown = new Set(visibleSeasons(seasons, withDrafts).map((s) => s.data.number));
  return steps
    .filter((e) => shown.has(e.data.season) && (withDrafts || !e.data.draft))
    .sort((a, b) => a.data.season - b.data.season || a.data.episode - b.data.episode);
}

/** A step's colour: each step of a season has its own, cycling if there are more steps than colours. */
export function stepColour(season: SeasonLike, n: number): string {
  const { colours } = season.data;
  return colours[(n - 1) % colours.length];
}

// written and published / written but still a draft (local preview only) /
// the one being worked on / further out
export type StepState = 'published' | 'draft' | 'next' | 'planned';

export const STATE_LABEL: Record<StepState, string> = {
  published: 'Published',
  draft: 'Draft',
  next: 'Up next',
  planned: 'Planned',
};

export interface PlannedStep<T> {
  n: number;
  title: string;
  summary: string;
  colour: string;
  state: StepState;
  /** The write-up, once there is one to show. */
  entry?: T;
}

/**
 * A season's steps from first to last: the plan from the season file, with each
 * written step laid over its place in it. Pass only steps that may be shown.
 */
export function seasonPlan<T extends StepLike>(season: SeasonLike, steps: T[]): PlannedStep<T>[] {
  const written = new Map(steps.filter((e) => e.data.season === season.data.number).map((e) => [e.data.episode, e]));
  const count = Math.max(season.data.steps.length, ...written.keys(), 0);
  let nextGiven = false;
  return Array.from({ length: count }, (_, i) => {
    const n = i + 1;
    const entry = written.get(n);
    const planned = season.data.steps[i];
    let state: StepState;
    if (entry) state = entry.data.draft ? 'draft' : 'published';
    else if (!nextGiven) { state = 'next'; nextGiven = true; }
    else state = 'planned';
    return {
      n,
      title: entry?.data.title ?? planned?.title ?? `Step ${n}`,
      summary: entry?.data.summary ?? planned?.summary ?? '',
      colour: stepColour(season, n),
      state,
      entry,
    };
  });
}

/** The colour a season wears on the outside: the step it is on now. */
export function seasonColour<T extends StepLike>(season: SeasonLike, steps: T[]): string {
  const plan = seasonPlan(season, steps);
  const current = plan.find((p) => p.state === 'next') ?? plan[plan.length - 1];
  return current?.colour ?? stepColour(season, 1);
}

/** How many steps have a write-up to show. */
export function stepsOut<T extends StepLike>(season: SeasonLike, steps: T[]): number {
  return seasonPlan(season, steps).filter((p) => p.entry).length;
}

export const seasonHref = (season: SeasonLike): string => `/lab/${season.id}/`;
export const stepHref = (season: SeasonLike, step: StepLike): string => `/lab/${season.id}/${step.id}/`;
