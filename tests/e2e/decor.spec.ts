import { test, expect } from '@playwright/test';
import { casesLive, navLabels } from './cases-content';

// The old footer: only the Cases pages still have it.
test.skip(!casesLive, 'no case is published or announced');

test('the old footer links to every page', async ({ page }) => {
  await page.goto('/cases/');
  const footerNav = page.getByRole('navigation', { name: 'Footer' });
  await expect(footerNav.getByRole('link')).toHaveText(['Home', ...navLabels]);
  await expect(footerNav.getByRole('link', { name: 'Home', exact: true })).toHaveAttribute('href', '/');
});

test('footer has no copyright line; page links sit at its left edge', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/cases/');
  const footer = page.locator('.site-footer');
  await expect(footer).not.toContainText('©');
  const box = await footer.boundingBox();
  const first = await page.getByRole('navigation', { name: 'Footer' }).getByRole('link').first().boundingBox();
  const pad = await footer.evaluate((el) => parseFloat(getComputedStyle(el).paddingLeft));
  expect(Math.abs(first!.x - (box!.x + pad))).toBeLessThanOrEqual(1);
});
