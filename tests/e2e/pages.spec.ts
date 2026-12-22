import { test, expect } from '@playwright/test';
import { navLabels } from './cases-content';

test('no link to the GitHub profile anywhere', async ({ page }) => {
  for (const path of ['/', '/about/', '/work/', '/contact/', '/projects/ai-detection-engineering-platform/']) {
    await page.goto(path);
    await expect(page.locator('a[href="https://github.com/Simoon896"]'), path).toHaveCount(0);
  }
  for (const path of ['/work/', '/no-such-page/']) {
    await page.goto(path);
    await expect(page.locator('footer a'), path).toHaveText(['LinkedIn', 'Email', 'Resume', 'RSS']);
  }
});

for (const old of ['/projects/', '/writing/']) {
  test(`${old} lands on /work/`, async ({ page }) => {
    await page.goto(old);
    await page.waitForURL('**/work/');
  });
}

test('existing detail URLs still resolve', async ({ request }) => {
  for (const p of [
    '/projects/ai-detection-engineering-platform/',
    '/projects/strongdm-argus-integration/',
    '/writing/building-this-site/',
    '/writing/identity-week-america-2026/',
  ]) {
    expect((await request.get(p)).status(), p).toBe(200);
  }
});

test('the 404 answers as one, says so, and leads on', async ({ page, request }) => {
  expect((await request.get('/no-such-page/')).status()).toBe(404);
  await page.goto('/no-such-page/');
  await expect(page).toHaveTitle('Not found | Simon Kuester');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('That page doesn’t exist.');
  await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link')).toHaveText(['Simon Kuester', ...navLabels]);
  await expect(page.locator('main a')).toHaveText(['home page', 'my work']);
  await page.getByRole('link', { name: 'my work' }).click();
  await expect(page.locator('.wall')).toHaveCount(1);
});

test('the 404 fills one screen, with the footer at the bottom', async ({ page }) => {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/no-such-page/');
    expect(await page.evaluate(() => document.documentElement.scrollHeight), `${width}px`).toBe(height);
  }
});
