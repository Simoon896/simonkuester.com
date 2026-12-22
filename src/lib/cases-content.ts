// Loads the cases and their parts for a page. Drafts show only in the local dev
// server (npm run dev), so a case can be looked at in full before it goes live;
// the built site never contains them, apart from a coming-soon row for a draft
// case that is announced.
import { getCollection } from 'astro:content';
import { announcedCases, visibleCases, visibleParts } from './cases';

export const WITH_DRAFTS = import.meta.env.DEV;

export async function loadCases() {
  const all = await getCollection('cases');
  const cases = visibleCases(all, WITH_DRAFTS);
  const parts = visibleParts(await getCollection('case-parts'), all, WITH_DRAFTS);
  // announced drafts: a coming-soon row on the Cases page, nothing else
  const soon = announcedCases(all, WITH_DRAFTS);
  return { cases, parts, soon };
}

/** Cases gets its tab in the menus once a case is published or announced. Drafts don't
 * count, in the local preview too, so the menu there is the one visitors see. */
export async function casesAreLive(): Promise<boolean> {
  const all = await getCollection('cases');
  return visibleCases(all, false).length + announcedCases(all, false).length > 0;
}
