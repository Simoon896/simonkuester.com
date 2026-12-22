import { test, expect, type Page } from '@playwright/test';
import { follow } from './follow';

// What the redesigned pages share: a live picture that starts
// and stops cleanly, stands still for reduced motion, and is not needed to read the page.

/** Counts graphics contexts opened and released, and frames drawn, from before the page's own code runs. */
const watchGL = (page: Page) => page.addInitScript(() => {
  const w = window as any;
  w.__gl = { open: 0, draws: 0 };
  const get = HTMLCanvasElement.prototype.getContext;
  const known = new WeakSet();
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: any[]) {
    const g = (get as any).apply(this, args);
    if (g && String(args[0]).startsWith('webgl') && !known.has(g)) {
      known.add(g);
      w.__gl.open++;
      this.addEventListener('webglcontextlost', () => { w.__gl.open--; });
      const draw = g.drawArrays;
      g.drawArrays = (...a: any[]) => { w.__gl.draws++; return draw.apply(g, a); };
    }
    return g;
  } as any;
});
const gl = (page: Page, key: 'open' | 'draws') => () => page.evaluate((k) => (window as any).__gl[k] as number, key);

const PROJECT = '/projects/ai-detection-engineering-platform/';
const POST = '/writing/identity-week-america-2026/';

test('ten trips round the site leave no graphics context behind', async ({ page }) => {
  test.slow();
  const trouble: string[] = [];
  page.on('console', (m) => { if (/webgl/i.test(m.text())) trouble.push(m.text()); });
  page.on('pageerror', (e) => trouble.push(e.message));
  await watchGL(page);
  await page.goto('/');
  const steps = [
    ['.nav a[href="/work/"]', 'print'],
    [`.tile[href="${PROJECT}"]`, 'print'],
    ['.nav a[href="/about/"]', 'about'],
    ['.nav a[href="/contact/"]', 'contact'],
    ['.nav a[href="/"]', 'home'],
  ];
  for (let i = 0; i < 10; i++) {
    for (const [link, scene] of steps) {
      await expect.poll(gl(page, 'open')).toBe(1); // the last page's picture is gone, this one's is here
      const to = await page.locator(link).getAttribute('href');
      await page.locator(link).click();
      await page.waitForURL(`**${to}`);
      await expect(page.locator(`[data-scene="${scene}"]`)).toHaveCount(1);
    }
  }
  await expect.poll(gl(page, 'open')).toBe(1);
  // the 404 too
  await follow(page, '/no-such-page/');
  await expect(page.locator('.lost')).toHaveCount(1);
  await expect.poll(gl(page, 'open')).toBe(1);
  expect(trouble).toEqual([]);
});

for (const path of ['/', '/about/', '/work/', '/contact/', PROJECT, '/projects/strongdm-argus-integration/', POST, '/no-such-page/']) {
  test(`reduced motion on ${path}: nothing moves, and the theme still redraws the picture`, async ({ page }) => {
    await watchGL(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0);
    const draws = gl(page, 'draws');
    await expect.poll(draws).toBeGreaterThan(0);
    let last = -1;
    await expect.poll(async () => { const n = await draws(); const quiet = n === last; last = n; return quiet; }, { intervals: [400] }).toBe(true);
    await page.getByRole('button', { name: 'Toggle theme' }).click();
    await expect.poll(draws).toBeGreaterThan(last);
  });

  // About has no still: its pictures go with the words, which read fine on the plain page.
  // The ink pages have one per picture (see work.spec.ts and detail.spec.ts).
  if (path === '/' || path === '/contact/') test(`without WebGL ${path} shows the still for the current theme`, async ({ page }) => {
    await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
    await page.goto(path);
    await expect(page.locator('.still.dark')).toBeVisible();
    await expect(page.locator('.still.light')).toBeHidden();
    await page.getByRole('button', { name: 'Toggle theme' }).click();
    await expect(page.locator('.still.light')).toBeVisible();
    await expect(page.locator('.still.dark')).toBeHidden();
  });

  test(`every link and button on ${path} can be reached by keyboard, with a visible focus ring`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' }); // so nothing is busy and switched off
    await page.goto(path);
    const count = await page.locator('a[href], button').count();
    for (let i = 0; i < count; i++) {
      await page.keyboard.press('Tab');
      const at = await page.evaluate((i) => {
        const el = document.activeElement!;
        const s = getComputedStyle(el);
        return { inOrder: el === document.querySelectorAll('a[href], button')[i], ring: `${s.outlineStyle} ${s.outlineWidth}` };
      }, i);
      expect(at, `stop ${i + 1}`).toEqual({ inOrder: true, ring: 'solid 2px' });
    }
  });
}

test('the theme chosen on Home carries to Work and to a project', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Toggle theme' }).click();
  await page.locator('.home .nav a[href="/work/"]').click();
  await expect(page.locator('[data-scene="print"]')).toHaveCount(1);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(236, 234, 226)');
  await page.locator('.tile[href="/projects/strongdm-argus-integration/"]').click();
  await expect(page.locator('.project-top')).toHaveCount(1);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

for (const path of ['/', '/contact/']) {
  for (const [width, height] of [[1440, 900], [1366, 680], [390, 844], [320, 640]]) {
    test(`${path} is one screen with nothing to scroll at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
    });
  }
}

test('the carved About pictures load, and the page still works without them', async ({ page }) => {
  const seen: string[] = [], errors: string[] = [];
  page.on('response', (r) => { if (r.url().includes('/pictures/sand-') && r.ok()) seen.push(r.url().split('/sand-')[1]); });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/about/');
  await expect.poll(() => [...new Set(seen)].sort()).toEqual(['cup.webp', 'desert.webp', 'hook.webp', 'hourglass.webp', 'prints.webp', 'sieve.webp', 'steps.webp']);
  await page.route('**/pictures/sand-*', (r) => r.abort());
  await page.reload();
  await page.waitForTimeout(1500);
  await expect(page.locator('[data-nogl]')).toHaveCount(0);
  expect(errors).toEqual([]);
});
