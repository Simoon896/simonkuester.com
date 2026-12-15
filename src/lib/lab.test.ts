import { describe, expect, it } from 'vitest';
import { episodeLabel, publishedEpisodes } from './lab';

const ep = (season: number, episode: number, draft = false) => ({ id: `s${season}e${episode}`, data: { season, episode, draft } });

describe('episodeLabel', () => {
  it('reads as season and episode', () => {
    expect(episodeLabel(1, 1)).toBe('S1 · E1');
    expect(episodeLabel(2, 10)).toBe('S2 · E10');
  });
});

describe('publishedEpisodes', () => {
  it('leaves drafts out', () => {
    expect(publishedEpisodes([ep(1, 1), ep(1, 2, true)]).map((e) => e.id)).toEqual(['s1e1']);
  });

  it('puts the newest episode first, by season then episode', () => {
    const out = publishedEpisodes([ep(1, 2), ep(2, 1), ep(1, 3)]);
    expect(out.map((e) => e.id)).toEqual(['s2e1', 's1e3', 's1e2']);
  });

  it('does not reorder the list it was given', () => {
    const input = [ep(1, 1), ep(1, 2)];
    publishedEpisodes(input);
    expect(input.map((e) => e.id)).toEqual(['s1e1', 's1e2']);
  });
});
