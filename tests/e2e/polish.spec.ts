import { test, expect, type Page } from '@playwright/test';
import { labLive, navLabels } from './lab-content';

// Small things that keep the site steady: the header fits on phones, tabs don't shift,
// pages line up with each other, and moving around never replays for no reason.

const introDone = (page: Page) =>
  expect(page.locator('html')).not.toHaveClass(/(^|\s)intro(\s|$)/, { timeout: 6000 });

for (const width of [320, 360, 390, 430, 480, 560]) {
  test(`header fits on a ${width}px screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/work/');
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

test('tabs keep their places when the current tab changes', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const places = async (path: string) => {
    await page.goto(path);
    await introDone(page);
    return page.evaluate(() => {
      const nav = document.querySelector('.site-header nav')!.getBoundingClientRect().left;
      return [...document.querySelectorAll('.site-header nav a')].map((a) => a.getBoundingClientRect().left - nav);
    });
  };
  const onAbout = await places('/about/');
  const onWork = await places('/work/');
  expect(onAbout.length).toBe(navLabels.length);
  // the current tab is a little bolder, so allow for that and nothing more
  onAbout.forEach((x, i) => expect(Math.abs(x - onWork[i])).toBeLessThan(2));
});

test('the dot takes no room beside its tab', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/work/');
  await introDone(page);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.site-header .nav-dot')!).position)).toBe('absolute');
});

test('inner pages keep room for the scrollbar, the home cover does not', async ({ page }) => {
  await page.goto('/contact/');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollbarGutter)).toBe('stable');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe('dark');
  await page.goto('/');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollbarGutter)).toBe('auto');
});

test('clicking the link to the page you are on goes to the top without a page change', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.goto('/about/');
  await introDone(page);
  await page.evaluate(() => {
    (window as any).__swapped = false;
    document.addEventListener('astro:before-swap', () => { (window as any).__swapped = true; });
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
  });
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
  await page.locator('.site-footer a[href="/about/"]').click();
  await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 4000 }).toBe(0);
  expect(await page.evaluate(() => (window as any).__swapped)).toBe(false);
  await expect(page).toHaveURL(/\/about\/$/);
});

test('leaving from far down a page, nothing travels', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/about/');
  await introDone(page);
  await page.evaluate(() => {
    window.scrollTo({ top: 600, behavior: 'instant' });
    document.addEventListener('astro:before-swap', () => {
      (window as any).__far = document.documentElement.classList.contains('vt-far')
        && getComputedStyle(document.querySelector('main')!).viewTransitionName;
    }, { once: true });
  });
  await page.locator('.site-footer a[href="/work/"]').click();
  await expect(page).toHaveURL(/\/work\/$/);
  expect(await page.evaluate(() => (window as any).__far)).toBe('none');
  // and the next page is back to normal
  await expect(page.locator('html')).not.toHaveClass(/vt-far/);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('main')!).viewTransitionName)).toBe('page');
});

test('short pages put the footer at the bottom of the screen', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/no-such-page/');
  await introDone(page);
  const bottom = await page.evaluate(() => document.querySelector('.site-footer')!.getBoundingClientRect().bottom);
  expect(Math.abs(bottom - 900)).toBeLessThan(2);
});

test('browser tab titles use a bar, never a long dash', async ({ page }) => {
  for (const [path, title] of [['/about/', 'About | Simon Kuester'], ['/work/', 'Work | Simon Kuester'], ['/contact/', 'Contact | Simon Kuester']]) {
    await page.goto(path);
    await expect(page).toHaveTitle(title);
  }
  const head = await page.evaluate(() => document.head.innerHTML);
  expect(head).not.toContain('—');
});

test('the Lab list keeps its dots and status on one line', async ({ page }) => {
  test.skip(!labLive, 'no season is published');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/lab/');
  const far = page.locator('.season .far').first();
  await expect(far).toBeVisible();
  const tops = await far.evaluate((el) => [...el.children].map((c) => {
    const r = c.getBoundingClientRect();
    return r.top + r.height / 2;
  }));
  if (tops.length > 1) expect(Math.abs(tops[0] - tops[1])).toBeLessThan(4);
});
