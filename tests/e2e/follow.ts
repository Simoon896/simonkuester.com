import type { Page } from '@playwright/test';

/** Goes to a page the current one doesn't link to, the way a link would (so through the router). */
export const follow = (page: Page, href: string) => page.evaluate((to) => {
  const a = Object.assign(document.createElement('a'), { href: to, textContent: 'next' });
  document.querySelector('main')!.append(a);
  a.click();
}, href);
