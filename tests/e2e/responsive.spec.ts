import { test, expect } from '@playwright/test';

// 1044px sits just past the 1040px a post's quotes and photos can grow to.
// 320 is the narrowest phone still around; 430 is the large iPhone.
const widths = [320, 360, 430, 768, 1044, 1280];
const paths = [
  '/', '/about/', '/work/', '/contact/',
  '/writing/identity-week-america-2026/',
  '/projects/ai-detection-engineering-platform/',
  '/projects/strongdm-argus-integration/',
  '/no-such-page/',
];

for (const width of widths) {
  for (const path of paths) {
    test(`no horizontal scroll at ${width}px on ${path}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      // the header's intro slides its parts sideways; measure once it has come to rest
      await expect(page.locator('html')).not.toHaveClass(/(^|\s)intro(\s|$)/, { timeout: 6000 });
      const overflow = await page.evaluate(() =>
        document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
      );
      expect(overflow).toBe(false);
    });
  }
}
