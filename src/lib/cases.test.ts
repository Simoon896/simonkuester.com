import { describe, expect, it } from 'vitest';
import { announcedCases, caseColour, caseHref, casePlan, partColour, partHref, partsOut, visibleCases, visibleParts } from './cases';

const kase = (number: number, draft = false, parts = 3) => ({
  id: `case-${number}`,
  data: {
    number,
    draft,
    colours: ['#111111', '#222222', '#333333'],
    parts: Array.from({ length: parts }, (_, i) => ({ title: `Planned ${i + 1}`, summary: `Plan for ${i + 1}` })),
  },
});
const part = (c: number, n: number, draft = false) => ({
  id: `c${c}p${n}`,
  data: { case: c, part: n, draft, title: `Written ${n}`, summary: `Write-up of ${n}` },
});

describe('visibleCases', () => {
  it('leaves drafts out on the live site and keeps them in the local preview', () => {
    const all = [kase(1), kase(2, true)];
    expect(visibleCases(all, false).map((c) => c.id)).toEqual(['case-1']);
    expect(visibleCases(all, true).map((c) => c.id)).toEqual(['case-1', 'case-2']);
  });

  it('puts cases in order without reordering the list it was given', () => {
    const input = [kase(2), kase(1)];
    expect(visibleCases(input, false).map((c) => c.id)).toEqual(['case-1', 'case-2']);
    expect(input.map((c) => c.id)).toEqual(['case-2', 'case-1']);
  });
});

describe('announcedCases', () => {
  const announced = (n: number, draft: boolean) => {
    const c = kase(n, draft);
    return { ...c, data: { ...c.data, announce: true } };
  };

  it('are the announced drafts on the live site, in order', () => {
    const all = [announced(3, true), kase(2, true), announced(1, true)];
    expect(announcedCases(all, false).map((c) => c.id)).toEqual(['case-1', 'case-3']);
  });

  it('leave out a published case, which shows in full instead', () => {
    expect(announcedCases([announced(1, false)], false)).toEqual([]);
  });

  it('are empty in the local preview, where every draft shows in full', () => {
    expect(announcedCases([announced(1, true)], true)).toEqual([]);
  });

  it('never take a draft case out of hiding by themselves', () => {
    const all = [announced(1, true)];
    expect(visibleCases(all, false)).toEqual([]);
    expect(visibleParts([part(1, 1)], all, false)).toEqual([]);
  });
});

describe('visibleParts', () => {
  it('leaves draft parts out on the live site', () => {
    const out = visibleParts([part(1, 1), part(1, 2, true)], [kase(1)], false);
    expect(out.map((p) => p.id)).toEqual(['c1p1']);
  });

  it('never shows a part whose case is hidden', () => {
    const parts = [part(1, 1), part(2, 1)];
    expect(visibleParts(parts, [kase(1), kase(2, true)], false).map((p) => p.id)).toEqual(['c1p1']);
    expect(visibleParts(parts, [kase(1)], true).map((p) => p.id)).toEqual(['c1p1']);
  });

  it('orders by case, then part', () => {
    const out = visibleParts([part(2, 1), part(1, 2), part(1, 1)], [kase(1), kase(2)], true);
    expect(out.map((p) => p.id)).toEqual(['c1p1', 'c1p2', 'c2p1']);
  });
});

describe('partColour', () => {
  it('gives each part its own colour and cycles past the end', () => {
    expect(partColour(kase(1), 1)).toBe('#111111');
    expect(partColour(kase(1), 3)).toBe('#333333');
    expect(partColour(kase(1), 4)).toBe('#111111');
  });
});

describe('casePlan', () => {
  it('lays written parts over the plan and marks the first unwritten one as next', () => {
    const plan = casePlan(kase(1), [part(1, 1)]);
    expect(plan.map((p) => p.state)).toEqual(['published', 'next', 'planned']);
    expect(plan.map((p) => p.title)).toEqual(['Written 1', 'Planned 2', 'Planned 3']);
    expect(plan[0].entry?.id).toBe('c1p1');
    expect(plan[1].entry).toBeUndefined();
    expect(plan.map((p) => p.colour)).toEqual(['#111111', '#222222', '#333333']);
  });

  it('marks a draft write-up as a draft', () => {
    expect(casePlan(kase(1), [part(1, 1, true)]).map((p) => p.state)).toEqual(['draft', 'next', 'planned']);
  });

  it('ignores parts from other cases', () => {
    expect(casePlan(kase(1), [part(2, 1)]).map((p) => p.state)).toEqual(['next', 'planned', 'planned']);
  });

  it('keeps a written part that runs past the plan', () => {
    const plan = casePlan(kase(1, false, 1), [part(1, 2)]);
    expect(plan.map((p) => [p.n, p.state])).toEqual([[1, 'next'], [2, 'published']]);
  });

  it('is empty for a case with no parts yet', () => {
    expect(casePlan(kase(1, false, 0), [])).toEqual([]);
  });
});

describe('caseColour and partsOut', () => {
  it("wears the colour of the part it's on", () => {
    expect(caseColour(kase(1), [])).toBe('#111111');
    expect(caseColour(kase(1), [part(1, 1)])).toBe('#222222');
  });

  it('settles on the last colour once every part is out', () => {
    expect(caseColour(kase(1), [part(1, 1), part(1, 2), part(1, 3)])).toBe('#333333');
  });

  it('counts the parts that have a write-up', () => {
    expect(partsOut(kase(1), [part(1, 1), part(1, 2)])).toBe(2);
  });
});

describe('links', () => {
  it('puts a part under its case', () => {
    expect(caseHref(kase(1))).toBe('/cases/case-1/');
    expect(partHref(kase(1), part(1, 2))).toBe('/cases/case-1/c1p2/');
    expect(partHref(kase(1), { ...part(1, 2), id: 'case-1-what-happened' })).toBe('/cases/case-1/what-happened/');
  });
});
