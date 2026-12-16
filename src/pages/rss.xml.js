import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { stepHref, visibleSeasons, visibleSteps } from '../lib/lab';

// Posts and Lab steps in one feed, newest first. Drafts of either stay out, in the
// local preview too.
export async function GET(context) {
  const posts = (await getCollection('posts', ({ data }) => !data.draft))
    .map((p) => ({ data: p.data, link: `/writing/${p.id}/` }));

  const allSeasons = await getCollection('seasons');
  const seasons = visibleSeasons(allSeasons, false);
  const steps = visibleSteps(await getCollection('lab'), allSeasons, false)
    .map((e) => ({ data: e.data, link: stepHref(seasons.find((s) => s.data.number === e.data.season), e) }));

  const items = [...posts, ...steps]
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf())
    .map(({ data, link }) => ({ title: data.title, description: data.summary, pubDate: data.date, link }));

  return rss({
    title: 'Simon Kuester: writing and lab notes',
    description: 'Writing and hands-on lab notes on cybersecurity by Simon Kuester.',
    site: context.site,
    items,
  });
}
