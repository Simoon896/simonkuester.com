import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { publishedEpisodes } from '../lib/lab';

// Posts and lab notes in one feed, newest first. Drafts of either stay out.
export async function GET(context) {
  const posts = (await getCollection('posts', ({ data }) => !data.draft))
    .map((p) => ({ data: p.data, link: `/writing/${p.id}/` }));
  const episodes = publishedEpisodes(await getCollection('lab'))
    .map((e) => ({ data: e.data, link: `/lab/${e.id}/` }));

  const items = [...posts, ...episodes]
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf())
    .map(({ data, link }) => ({ title: data.title, description: data.summary, pubDate: data.date, link }));

  return rss({
    title: 'Simon Kuester: writing and lab notes',
    description: 'Writing and hands-on lab notes on cybersecurity by Simon Kuester.',
    site: context.site,
    items,
  });
}
