import { test, expect } from '@playwright/test';
import { navLabels } from './cases-content';

test('the old footer links to every page', async ({ page }) => {
  await page.goto('/no-such-page/');
  const footerNav = page.getByRole('navigation', { name: 'Footer' });
  await expect(footerNav.getByRole('link')).toHaveText(['Home', ...navLabels]);
  await expect(footerNav.getByRole('link', { name: 'Home', exact: true })).toHaveAttribute('href', '/');
});

test('footer has no copyright line; page links sit at its left edge', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/no-such-page/');
  const footer = page.locator('.site-footer');
  await expect(footer).not.toContainText('©');
  const box = await footer.boundingBox();
  const first = await page.getByRole('navigation', { name: 'Footer' }).getByRole('link').first().boundingBox();
  const pad = await footer.evaluate((el) => parseFloat(getComputedStyle(el).paddingLeft));
  expect(Math.abs(first!.x - (box!.x + pad))).toBeLessThanOrEqual(1);
});
