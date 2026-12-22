import { test, expect } from '@playwright/test';

// The Work page: the print wall. Projects on the left, writing on the right, each with a
// picture printed in ink dots.

const tiles = 'main .wall section';

test('projects and writing come from the content, each linking to its page', async ({ page }) => {
  await page.goto('/work/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Work');
  await expect(page.locator('main h2')).toHaveText(['Projects', 'Writing']);
  const [projects, writing] = [page.locator(tiles).first(), page.locator(tiles).last()];
  await expect(projects.locator('a[href="/projects/ai-detection-engineering-platform/"]')).toContainText('AI-Driven Detection Engineering Platform');
  await expect(projects.locator('a[href="/projects/strongdm-argus-integration/"]')).toContainText('StrongDM + Argus XDR Integration');
  await expect(writing.locator('a[href="/writing/identity-week-america-2026/"]')).toContainText('Demoing Argus at Identity Week America');
  const dates = await writing.locator('time').evaluateAll((els) => els.map((el) => el.getAttribute('datetime')!));
  expect(dates).toEqual([...dates].sort().reverse()); // newest first
});

test('each entry has the picture chosen for it', async ({ page }) => {
  await page.goto('/work/');
  const picture = (href: string) => page.locator(`a[href="${href}"] [data-print]`);
  await expect(picture('/projects/ai-detection-engineering-platform/')).toHaveAttribute('data-print', 'fork');
  await expect(picture('/projects/strongdm-argus-integration/')).toHaveAttribute('data-print', 'links');
  await expect(picture('/writing/building-this-site/')).toHaveAttribute('data-print', 'targets');
  await expect(picture('/writing/identity-week-america-2026/')).toHaveAttribute('data-photo', '/uploads/identity-week-2026/dc-sunset.jpg');
  await expect(page.locator('canvas')).toHaveCount(1); // one for the whole wall
});

test('the papers alternate, and each picture knows which paper it is on', async ({ page }) => {
  await page.goto('/work/');
  const wall = await page.locator(tiles).evaluateAll((cols) => cols.map((c) => [...c.querySelectorAll('.tile')].map((t) => {
    const other = t.classList.contains('other'), print = t.querySelector('[data-print]');
    return { other, agrees: !print || (print.getAttribute('data-ground') === 'other') === other };
  })));
  wall.forEach((col, c) => col.forEach((t, i) => expect(t, `column ${c + 1}, tile ${i + 1}`).toEqual({ other: (i + c) % 2 === 1, agrees: true })));
});

test('on a phone it is one column, projects first', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/work/');
  const boxes = await page.locator('.tile').evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return { x: r.x, w: r.width, y: r.y }; }));
  for (const [i, b] of boxes.entries()) {
    expect(b.x).toBe(0);
    expect(b.w).toBe(390);
    if (i) expect(b.y).toBeGreaterThan(boxes[i - 1].y);
  }
  await expect(page.locator('.tile').first()).toHaveAttribute('href', /^\/projects\//);
});

test('without WebGL every tile shows a ready-made picture on the right paper', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto('/work/');
  const still = (kind: string) => page.locator(`[data-print="${kind}"]`).evaluate((el) => getComputedStyle(el).backgroundImage);
  await expect(page.locator('[data-print="photo"] .still')).toBeVisible();
  // a tile on the other paper shows the other theme's still
  const check = async (own: string, other: string) => {
    for (const kind of ['fork', 'links', 'targets']) {
      const ground = await page.locator(`[data-print="${kind}"]`).getAttribute('data-ground');
      expect(await still(kind)).toContain(`${kind}-${ground === 'other' ? other : own}`);
    }
  };
  await check('night', 'day');
  await page.getByRole('button', { name: 'Toggle theme' }).click();
  await check('day', 'night');
});

test('tiles can say in one line what they are', async ({ page }) => {
  await page.goto('/work/');
  await expect(page.locator('.tile .line')).not.toHaveCount(0);
});
