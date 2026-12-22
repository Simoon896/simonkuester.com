import { describe, expect, it } from 'vitest';
import { codeSpans, elementState, missingSources, nextLabel, partSlug, stepAfter } from './story';
import { STEPS, TALL, WIDE, drawDiagram } from './diagrams/midnight-blizzard';

describe('elementState', () => {
  it('lights a thing from its moment on', () => {
    expect(elementState({ since: 3 }, 2).on).toBe(false);
    expect(elementState({ since: 3 }, 3)).toEqual({ on: true, now: true, unborn: false, found: false });
    expect(elementState({ since: 3 }, 5)).toMatchObject({ on: true, now: false });
  });
  it('turns a thing off again from its `until` moment', () => {
    expect(elementState({ since: 6, until: 7 }, 6).on).toBe(true);
    expect(elementState({ since: 6, until: 7 }, 7).on).toBe(false);
  });
  it('keeps a thing out of the picture until it exists', () => {
    expect(elementState({ since: 4, born: 4 }, 3).unborn).toBe(true);
    expect(elementState({ since: 4, born: 4 }, 4).unborn).toBe(false);
  });
  it('marks where it was found from that moment on', () => {
    expect(elementState({ found: 7 }, 6).found).toBe(false);
    expect(elementState({ found: 7 }, 7).found).toBe(true);
  });
  it('a thing with no moment is never lit', () => {
    expect(elementState({}, 7).on).toBe(false);
  });
});

describe('stepping', () => {
  it('moves forward, and from the last moment back to the start', () => {
    expect(stepAfter('next', 0, 7)).toBe(1);
    expect(stepAfter('next', 7, 7)).toBe(0);
  });
  it('never goes below the start or past the end', () => {
    expect(stepAfter('back', 0, 7)).toBe(0);
    expect(stepAfter('back', 4, 7)).toBe(3);
    expect(stepAfter(9, 2, 7)).toBe(7);
    expect(stepAfter(-1, 2, 7)).toBe(0);
  });
  it('names the main button for what it does', () => {
    expect(nextLabel(0, 7)).toBe('Start');
    expect(nextLabel(3, 7)).toBe('Next');
    expect(nextLabel(7, 7)).toBe('Start over');
  });
});

describe('codeSpans', () => {
  it('turns `backticks` into code and escapes everything else', () => {
    expect(codeSpans('The `full_access_as_app` role')).toBe('The <code>full_access_as_app</code> role');
    expect(codeSpans('<b>& `<i>`')).toBe('&lt;b&gt;&amp; <code>&lt;i&gt;</code>');
  });
});

describe('missingSources', () => {
  it('lists source keys a moment cites that the part never defines', () => {
    const sources = [{ key: 'S1' }, { key: 'S2' }];
    expect(missingSources([{ sources: ['S1'] }, { sources: ['S2', 'S1'] }], sources)).toEqual([]);
    expect(missingSources([{ sources: ['S1', 'S9'] }, { sources: ['S9'] }], sources)).toEqual(['S9']);
  });
  it('treats a moment with no source as missing one', () => {
    expect(missingSources([{ sources: [] }], [{ key: 'S1' }])).toEqual(['(moment 1 has no source)']);
  });
});

describe('partSlug', () => {
  it('drops the case name from the front of a part file name', () => {
    expect(partSlug({ id: 'midnight-blizzard' }, { id: 'midnight-blizzard-what-happened' })).toBe('what-happened');
    expect(partSlug({ id: 'midnight-blizzard' }, { id: 'zz-test' })).toBe('zz-test');
  });
});

describe('the Midnight Blizzard diagram', () => {
  for (const [name, layout] of [['wide', WIDE], ['tall', TALL]] as const) {
    const svg = drawDiagram(layout);
    it(`${name}: every moment changes something in the picture`, () => {
      for (let step = 1; step <= STEPS; step++) {
        expect(svg.includes(`data-since="${step}"`) || svg.includes(`data-found="${step}"`), `moment ${step}`).toBe(true);
      }
    });
    it(`${name}: nothing refers to a moment past the last one`, () => {
      const used = [...svg.matchAll(/data-(?:since|born|found)="(\d+)"/g)].map((m) => Number(m[1]));
      expect(Math.max(...used)).toBe(STEPS);
    });
  }
  it('the phone layout has a window for the start and every moment', () => {
    expect(TALL.windows).toHaveLength(STEPS + 1);
  });
});
