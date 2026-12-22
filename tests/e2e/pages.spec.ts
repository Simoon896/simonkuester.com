import { test, expect } from '@playwright/test';
import { navLabels } from './cases-content';

test('no link to the GitHub profile anywhere', async ({ page }) => {
  for (const path of ['/', '/about/', '/work/', '/contact/', '/projects/ai-detection-engineering-platform/']) {
    await page.goto(path);
    await expect(page.locator('a[href="https://github.com/Simoon896"]'), path).toHaveCount(0);
  }
  for (const [path, links] of [['/work/', 'footer a'], ['/no-such-page/', '.site-footer .social a']]) {
    await page.goto(path);
    await expect(page.locator(links), path).toHaveText(['LinkedIn', 'Email', 'Resume', 'RSS']);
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

test('404 offers a way to every page', async ({ page }) => {
  await page.goto('/no-such-page/');
  await expect(page.locator('.statement')).toHaveText("That page doesn't exist.");
  await expect(page.getByRole('navigation', { name: 'Footer' }).getByRole('link')).toHaveText(['Home', ...navLabels]);
});

test(`header wordmark lines up with the page's first line on the 404`, async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/no-such-page/');
  // wait for the header intro to finish: the name starts in the middle and slides left
  await expect(page.locator('html')).not.toHaveClass(/(^|\s)intro(\s|$)/, { timeout: 6000 });
  const mark = await page.locator('.wordmark').boundingBox();
  const first = await page.locator('main .statement').first().boundingBox();
  expect(Math.abs(mark!.x - first!.x)).toBeLessThanOrEqual(1);
});
