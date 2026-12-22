import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { partHref, visibleCases, visibleParts } from '../lib/cases';

// Posts and case parts in one feed, newest first. Drafts of either stay out, in the
// local preview too.
export async function GET(context) {
  const posts = (await getCollection('posts', ({ data }) => !data.draft))
    .map((p) => ({ data: p.data, link: `/writing/${p.id}/` }));

  const allCases = await getCollection('cases');
  const cases = visibleCases(allCases, false);
  const parts = visibleParts(await getCollection('case-parts'), allCases, false)
    .map((e) => ({ data: e.data, link: partHref(cases.find((c) => c.data.number === e.data.case), e) }));

  const items = [...posts, ...parts]
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf())
    .map(({ data, link }) => ({ title: data.title, description: data.summary, pubDate: data.date, link }));

  return rss({
    title: 'Simon Kuester: writing and cases',
    description: 'Writing and security incident cases by Simon Kuester.',
    site: context.site,
    items,
  });
}
