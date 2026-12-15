// Lab notes: a weekly series in seasons, where every episode ships something that
// was built and tested. Every page that lists episodes (Work, the episode pages,
// RSS) goes through publishedEpisodes, so a draft can't leak onto one of them.

interface EpisodeLike {
  data: { draft: boolean; season: number; episode: number };
}

export function episodeLabel(season: number, episode: number): string {
  return `S${season} · E${episode}`;
}

/** Published episodes, newest first: by season, then by episode. */
export function publishedEpisodes<T extends EpisodeLike>(entries: T[]): T[] {
  return entries
    .filter((e) => !e.data.draft)
    .sort((a, b) => b.data.season - a.data.season || b.data.episode - a.data.episode);
}
