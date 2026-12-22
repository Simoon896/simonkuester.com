import { test, expect } from '@playwright/test';

// The Contact page: the email address lying on water. The letters you see are part of the
// picture; the real text sits exactly under them, see-through, so it still works as text.

const EMAIL = 'simonkuester@gmail.com';

test('the address opens an email, with the other ways to get in touch beside it', async ({ page }) => {
  await page.goto('/contact/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Get in touch.');
  await expect(page.getByRole('link', { name: EMAIL, exact: true })).toHaveAttribute('href', `mailto:${EMAIL}`);
  await expect(page.locator('main').getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', 'https://www.linkedin.com/in/simonkuester/');
  await expect(page.locator('main').getByRole('link', { name: 'Resume (one page, PDF)' })).toHaveAttribute('href', '/resume.pdf');
});

test('copy button works after arriving from another page', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/about/');
  await page.locator('.menu a[href="/contact/"]').click();
  await expect(page.locator('[data-scene="contact"]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Copy email' }).click();
  await expect(page.locator('.copy')).toHaveText('Copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(EMAIL);
  await expect(page.locator('.copy')).toHaveText('Copy email'); // and it's ready to use again
});

test('without WebGL the address is ordinary visible text', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto('/contact/');
  await expect(page.locator('[data-scene="contact"]')).toHaveAttribute('data-nogl', '');
  await expect(page.locator('.mail')).not.toHaveClass(/on-water/);
  expect(await page.locator('.mail').evaluate((el) => getComputedStyle(el).color)).not.toBe('rgba(0, 0, 0, 0)');
});

for (const width of [320, 390, 768, 1440]) {
  test(`the address fits on a ${width}px screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/contact/');
    for (const half of await page.locator('.mail span').all()) {
      const box = (await half.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
    }
  });
}
