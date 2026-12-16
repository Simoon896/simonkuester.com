import { describe, expect, it } from 'vitest';
import { announcedSeasons, seasonColour, seasonHref, seasonPlan, stepColour, stepHref, stepsOut, visibleSeasons, visibleSteps } from './lab';

const season = (number: number, draft = false, steps = 3) => ({
  id: `season-${number}`,
  data: {
    number,
    draft,
    colours: ['#111111', '#222222', '#333333'],
    steps: Array.from({ length: steps }, (_, i) => ({ title: `Planned ${i + 1}`, summary: `Plan for ${i + 1}` })),
  },
});
const step = (s: number, episode: number, draft = false) => ({
  id: `s${s}e${episode}`,
  data: { season: s, episode, draft, title: `Written ${episode}`, summary: `Write-up of ${episode}` },
});

describe('visibleSeasons', () => {
  it('leaves drafts out on the live site and keeps them in the local preview', () => {
    const all = [season(1), season(2, true)];
    expect(visibleSeasons(all, false).map((s) => s.id)).toEqual(['season-1']);
    expect(visibleSeasons(all, true).map((s) => s.id)).toEqual(['season-1', 'season-2']);
  });

  it('puts seasons in order without reordering the list it was given', () => {
    const input = [season(2), season(1)];
    expect(visibleSeasons(input, false).map((s) => s.id)).toEqual(['season-1', 'season-2']);
    expect(input.map((s) => s.id)).toEqual(['season-2', 'season-1']);
  });
});

describe('announcedSeasons', () => {
  const announced = (n: number, draft: boolean) => {
    const s = season(n, draft);
    return { ...s, data: { ...s.data, announce: true } };
  };

  it('are the announced drafts on the live site, in order', () => {
    const all = [announced(3, true), season(2, true), announced(1, true)];
    expect(announcedSeasons(all, false).map((s) => s.id)).toEqual(['season-1', 'season-3']);
  });

  it('leave out a published season, which shows in full instead', () => {
    expect(announcedSeasons([announced(1, false)], false)).toEqual([]);
  });

  it('are empty in the local preview, where every draft shows in full', () => {
    expect(announcedSeasons([announced(1, true)], true)).toEqual([]);
  });

  it('never take a draft season out of hiding by themselves', () => {
    const all = [announced(1, true)];
    expect(visibleSeasons(all, false)).toEqual([]);
    expect(visibleSteps([step(1, 1)], all, false)).toEqual([]);
  });
});

describe('visibleSteps', () => {
  it('leaves draft steps out on the live site', () => {
    const out = visibleSteps([step(1, 1), step(1, 2, true)], [season(1)], false);
    expect(out.map((e) => e.id)).toEqual(['s1e1']);
  });

  it('never shows a step whose season is hidden', () => {
    const steps = [step(1, 1), step(2, 1)];
    expect(visibleSteps(steps, [season(1), season(2, true)], false).map((e) => e.id)).toEqual(['s1e1']);
    expect(visibleSteps(steps, [season(1)], true).map((e) => e.id)).toEqual(['s1e1']);
  });

  it('orders by season, then step', () => {
    const out = visibleSteps([step(2, 1), step(1, 2), step(1, 1)], [season(1), season(2)], true);
    expect(out.map((e) => e.id)).toEqual(['s1e1', 's1e2', 's2e1']);
  });
});

describe('stepColour', () => {
  it('gives each step its own colour and cycles past the end', () => {
    expect(stepColour(season(1), 1)).toBe('#111111');
    expect(stepColour(season(1), 3)).toBe('#333333');
    expect(stepColour(season(1), 4)).toBe('#111111');
  });
});

describe('seasonPlan', () => {
  it('lays written steps over the plan and marks the first unwritten one as next', () => {
    const plan = seasonPlan(season(1), [step(1, 1)]);
    expect(plan.map((p) => p.state)).toEqual(['published', 'next', 'planned']);
    expect(plan.map((p) => p.title)).toEqual(['Written 1', 'Planned 2', 'Planned 3']);
    expect(plan[0].entry?.id).toBe('s1e1');
    expect(plan[1].entry).toBeUndefined();
    expect(plan.map((p) => p.colour)).toEqual(['#111111', '#222222', '#333333']);
  });

  it('marks a draft write-up as a draft', () => {
    expect(seasonPlan(season(1), [step(1, 1, true)]).map((p) => p.state)).toEqual(['draft', 'next', 'planned']);
  });

  it('ignores steps from other seasons', () => {
    expect(seasonPlan(season(1), [step(2, 1)]).map((p) => p.state)).toEqual(['next', 'planned', 'planned']);
  });

  it('keeps a written step that runs past the plan', () => {
    const plan = seasonPlan(season(1, false, 1), [step(1, 2)]);
    expect(plan.map((p) => [p.n, p.state])).toEqual([[1, 'next'], [2, 'published']]);
  });

  it('is empty for a season with no steps yet', () => {
    expect(seasonPlan(season(1, false, 0), [])).toEqual([]);
  });
});

describe('seasonColour and stepsOut', () => {
  it("wears the colour of the step it's on", () => {
    expect(seasonColour(season(1), [])).toBe('#111111');
    expect(seasonColour(season(1), [step(1, 1)])).toBe('#222222');
  });

  it('settles on the last colour once every step is out', () => {
    expect(seasonColour(season(1), [step(1, 1), step(1, 2), step(1, 3)])).toBe('#333333');
  });

  it('counts the steps that have a write-up', () => {
    expect(stepsOut(season(1), [step(1, 1), step(1, 2)])).toBe(2);
  });
});

describe('links', () => {
  it('puts a step under its season', () => {
    expect(seasonHref(season(1))).toBe('/lab/season-1/');
    expect(stepHref(season(1), step(1, 2))).toBe('/lab/season-1/s1e2/');
  });
});
