import { test, expect, type Page } from '@playwright/test';
import { casesLive } from './cases-content';

// Small things that keep the site steady: the header fits on phones, tabs don't shift,
// pages line up with each other, and moving around never replays for no reason.

const OLD = '/cases/'; // the only page still on the old design
const NO_CASES = 'no case is published or announced';

const introDone = (page: Page) =>
  expect(page.locator('html')).not.toHaveClass(/(^|\s)intro(\s|$)/, { timeout: 6000 });

for (const width of [320, 360, 390, 430, 480, 560]) {
  test(`header fits on a ${width}px screen`, async ({ page }) => {
    test.skip(!casesLive, NO_CASES);
    await page.setViewportSize({ width, height: 800 });
    await page.goto(OLD);
    await introDone(page);
    const box = await page.evaluate(() => {
      const toggle = document.querySelector('.site-header #theme-toggle')!.getBoundingClientRect();
      const labels = [...document.querySelectorAll('.site-header nav a')].map((a) => a.getBoundingClientRect());
      return {
        toggleRight: toggle.right,
        overlaps: labels.some((r, i) => i > 0 && r.left < labels[i - 1].right + 4),
        wide: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      };
    });
    expect(box.toggleRight).toBeLessThanOrEqual(width - 8);
    expect(box.overlaps).toBe(false);
    expect(box.wide).toBe(false);
  });
}

test('the dot takes no room beside its tab', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  test.skip(!casesLive, 'only Cases still has the dot');
  await page.goto('/cases/');
  await introDone(page);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.site-header .nav-dot')!).position)).toBe('absolute');
});

test('pages on the old design keep room for the scrollbar, the home page does not', async ({ page }) => {
  test.skip(!casesLive, NO_CASES);
  await page.goto(OLD);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollbarGutter)).toBe('stable');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe('dark');
  await page.goto('/');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollbarGutter)).toBe('auto');
});

test('clicking the link to the page you are on goes to the top without a page change', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.goto('/about/');
  await page.evaluate(() => {
    (window as any).__swapped = false;
    document.addEventListener('astro:before-swap', () => { (window as any).__swapped = true; });
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
  });
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
  await page.locator('.menu a[href="/about/"]').click();
  await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 4000 }).toBe(0);
  expect(await page.evaluate(() => (window as any).__swapped)).toBe(false);
  await expect(page).toHaveURL(/\/about\/$/);
});

test('leaving from far down a page is marked, and only for that one change', async ({ page }) => {
  await page.goto('/projects/ai-detection-engineering-platform/');
  await page.evaluate(() => {
    window.scrollTo({ top: 600, behavior: 'instant' });
    document.addEventListener('astro:before-swap', () => { (window as any).__far = document.documentElement.classList.contains('vt-far'); }, { once: true });
  });
  await page.locator('.menu a[href="/contact/"]').click();
  await expect(page.locator('[data-scene="contact"]')).toHaveCount(1);
  expect(await page.evaluate(() => (window as any).__far)).toBe(true);
  await expect(page.locator('html')).not.toHaveClass(/vt-far/);
});

test('browser tab titles use a bar, never a long dash', async ({ page }) => {
  for (const [path, title] of [['/about/', 'About | Simon Kuester'], ['/work/', 'Work | Simon Kuester'], ['/contact/', 'Contact | Simon Kuester']]) {
    await page.goto(path);
    await expect(page).toHaveTitle(title);
  }
  const head = await page.evaluate(() => document.head.innerHTML);
  expect(head).not.toContain('—');
});

test('the Cases list keeps its dots and status on one line', async ({ page }) => {
  test.skip(!casesLive, 'no case is published');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/cases/');
  const far = page.locator('.case .far').first();
  await expect(far).toBeVisible();
  const tops = await far.evaluate((el) => [...el.children].map((c) => {
    const r = c.getBoundingClientRect();
    return r.top + r.height / 2;
  }));
  if (tops.length > 1) expect(Math.abs(tops[0] - tops[1])).toBeLessThan(4);
});
