import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

// The About page: a story in chapters, each with a picture made of sand.

test('the story runs from the introduction to the ways to get in touch', async ({ page }) => {
  await page.goto('/about/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('About');
  await expect(page.locator('main h2')).toHaveText(['2025', 'January 2026', 'March 2026', 'September 2026', 'December 2026', 'Want to talk identity?']);
  const ways = page.locator('.last a');
  await expect(ways).toHaveText(['Get in touch', 'Download resume (PDF)', 'LinkedIn']);
  expect(await ways.evaluateAll((els) => els.map((el) => el.getAttribute('href')))).toEqual(['/contact/', '/resume.pdf', 'https://www.linkedin.com/in/simonkuester/']);
});

test('every chapter has its picture', async ({ page }) => {
  const script = readFileSync('src/scripts/about.js', 'utf8');
  const story = script.slice(script.indexOf('const STORY = ['), script.indexOf('export class About'));
  await page.goto('/about/');
  await expect(page.locator('[data-part]')).toHaveCount(story.match(/form: '/g)!.length);
});

for (const [width, height] of [[1440, 900], [390, 844]]) {
  test(`each chapter can be read when it is in the middle of a ${width}x${height} screen`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/about/');
    const words = page.locator('[data-words]');
    for (let i = 0; i < await words.count(); i++) {
      await words.nth(i).evaluate((el) => {
        const r = el.closest('[data-part]')!.getBoundingClientRect();
        scrollTo(0, r.top + scrollY + r.height / 2 - innerHeight / 2);
      });
      await expect(words.nth(i), `chapter ${i + 1}`).toHaveCSS('opacity', '1');
      await expect(words.nth(i), `chapter ${i + 1}`).toBeInViewport();
    }
  });
}

test('without WebGL the whole story is still there to read', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto('/about/');
  await expect(page.locator('[data-scene="about"]')).toHaveAttribute('data-nogl', '');
  await page.getByRole('heading', { name: 'March 2026' }).scrollIntoViewIfNeeded();
  await expect(page.getByRole('heading', { name: 'March 2026' })).toBeInViewport();
});
