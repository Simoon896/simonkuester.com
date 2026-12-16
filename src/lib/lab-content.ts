// Loads the Lab's seasons and steps for a page. Drafts show only in the local dev
// server (npm run dev), so a season can be looked at in full before it goes live;
// the built site never contains them, apart from a coming-soon row for a draft
// season that is announced.
import { getCollection } from 'astro:content';
import { announcedSeasons, visibleSeasons, visibleSteps } from './lab';

export const WITH_DRAFTS = import.meta.env.DEV;

export async function loadLab() {
  const all = await getCollection('seasons');
  const seasons = visibleSeasons(all, WITH_DRAFTS);
  const steps = visibleSteps(await getCollection('lab'), all, WITH_DRAFTS);
  // announced drafts: a coming-soon row on the Lab page, nothing else
  const soon = announcedSeasons(all, WITH_DRAFTS);
  return { seasons, steps, soon };
}

/** Lab gets its tab in the header and footer once there is a season to show or announce. */
export async function labIsLive(): Promise<boolean> {
  const { seasons, soon } = await loadLab();
  return seasons.length + soon.length > 0;
}
