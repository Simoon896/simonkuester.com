import { test, expect, type Page } from '@playwright/test';

// Moving from page to page (src/scripts/moves.js, src/styles/moves.css).

const DETECTION = '/projects/ai-detection-engineering-platform/';

/** Notes the parts that move during each page change. */
const listen = (page: Page) => page.addInitScript(() => {
  const w = window as any; w.__parts = []; w.__times = [];
  if (!document.startViewTransition) return;
  const start = document.startViewTransition.bind(document);
  document.startViewTransition = ((cb: any) => {
    const v = start(cb);
    v.ready.then(() => {
      const moving = document.getAnimations().filter((a) => (a.effect as KeyframeEffect).pseudoElement?.startsWith('::view-transition'));
      w.__parts.push([...new Set(moving.map((a) => (a.effect as KeyframeEffect).pseudoElement!.replace(/.*\((.*)\)/, '$1')))].sort());
      w.__times.push(Math.max(0, ...moving.map((a) => Number(a.effect!.getComputedTiming().endTime))));
    }, () => {});
    return v;
  }) as any;
});
const parts = (page: Page) => page.evaluate(() => (window as any).__parts);
const settled = (page: Page) => expect(page.locator('html')).not.toHaveAttribute('data-moving', /.*/);

test('a tile grows into its page and shrinks back, and nothing is left behind', async ({ page }) => {
  await listen(page);
  await page.goto('/work/');
  await page.locator(`.tile[href="${DETECTION}"]`).click();
  await expect(page.locator('.project-top')).toHaveCount(1);
  await settled(page);
  expect((await parts(page)).at(-1)).toEqual(expect.arrayContaining(['picture', 'headline', 'name', 'here', 'root', 'tab-work', 'theme']));
  await page.goBack();
  await expect(page.locator('.wall')).toHaveCount(1);
  await settled(page);
  expect((await parts(page)).at(-1)).toContain('picture');
  await expect(page.locator('[data-going]')).toHaveCount(0);
  await expect(page.locator('.wall canvas')).toHaveCount(1); // the travelling copy is gone
  expect(Math.max(...(await page.evaluate(() => (window as any).__times)))).toBeLessThanOrEqual(700); // short
});

test('a tile that is out of sight does not fly in', async ({ page }) => {
  await listen(page);
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto('/writing/building-this-site/');
  await page.locator('.menu a[href="/work/"]').click();
  await expect(page.locator('.wall')).toHaveCount(1);
  await settled(page);
  expect((await parts(page)).at(-1)).toContain('root');
  await expect(page.locator('[data-going]')).toHaveCount(0);
});

test('from Home the name and the links travel to the menu', async ({ page }) => {
  await listen(page);
  await page.goto('/');
  await page.locator('.nav a[href="/about/"]').click();
  await expect(page.locator('[data-scene="about"]')).toHaveCount(1);
  await settled(page);
  expect((await parts(page)).at(-1)).toEqual(expect.arrayContaining(['name', 'tab-about', 'tab-work', 'tab-contact', 'theme']));
  // and the sand gathers out of the fingerprint, not out of a later picture in the story
  await expect(page.locator('[data-scene="about"]')).toHaveAttribute('data-from', 'print');
});

test('with reduced motion a page change is a clean cut', async ({ page }) => {
  await listen(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/work/');
  await page.locator(`.tile[href="${DETECTION}"]`).click();
  await expect(page.locator('.project-top')).toHaveCount(1);
  expect(await page.evaluate(() => (window as any).__times.every((t: number) => t === 0))).toBe(true);
  await expect(page.locator('html')).not.toHaveAttribute('data-moving', /.*/);
});

test('clicking on before a change has finished goes to the last link clicked', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/work/');
  for (const href of ['/about/', '/contact/', '/work/', '/about/']) {
    await page.locator(`.nav a[href="${href}"]`).click({ noWaitAfter: true });
    await page.waitForTimeout(60);
  }
  await expect(page).toHaveURL(/\/about\/$/);
  await expect(page.locator('[data-scene="about"]')).toHaveCount(1);
  await settled(page);
  expect(errors).toEqual([]);
});
