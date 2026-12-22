import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

// The local server doesn't read _headers the way Cloudflare does, so these tests add the policy themselves.
test('every page works under the content security policy, and other scripts are refused', async ({ page }) => {
  const csp = readFileSync('dist/_headers', 'utf8').match(/Content-Security-Policy: (.*)/)![1].replace('; upgrade-insecure-requests', ''); // that one needs https
  await page.route('**/*', async (route) => {
    if (route.request().resourceType() !== 'document' && !route.request().url().endsWith('/')) return route.continue();
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': csp } });
  });
  const refused: string[] = [];
  page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) refused.push(m.text()); });
  for (const path of ['/', '/about/', '/work/', '/contact/', '/projects/ai-detection-engineering-platform/', '/projects/strongdm-argus-integration/', '/writing/identity-week-america-2026/', '/writing/building-this-site/', '/no-such-page/']) {
    await page.goto(path);
    await expect(page.locator('h1')).toHaveCount(1);
    await page.waitForTimeout(500);
  }
  // moving between pages without a reload, and the theme button
  await page.goto('/');
  for (const name of ['About', 'Work', 'Contact']) { await page.locator('.nav').getByRole('link', { name, exact: true }).click(); await expect(page).toHaveURL(new RegExp(`/${name.toLowerCase()}/$`)); await page.waitForTimeout(700); }
  await page.locator('#theme-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(refused).toEqual([]);

  await page.evaluate(() => { const s = document.createElement('script'); s.textContent = 'window.broken = true'; document.body.append(s); });
  expect(await page.evaluate(() => 'broken' in window)).toBe(false);
  expect(refused).toHaveLength(1);
});
