import { test, expect } from '@playwright/test';

// Project and post pages, and the interactive pictures inside projects.

const DETECTION = '/projects/ai-detection-engineering-platform/';
const STRONGDM = '/projects/strongdm-argus-integration/';
const BOOTH = '/writing/identity-week-america-2026/';
const FIRST = '/writing/building-this-site/';

test('a project opens on its picture and title, then its summary and facts', async ({ page }) => {
  await page.goto(DETECTION);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('AI-Driven Detection Engineering Platform');
  await expect(page.locator('.project-top [data-print]')).toHaveAttribute('data-print', 'fork');
  await expect(page.locator('.facts')).toContainText('Python, MCP / FastMCP, Wazuh, Atomic Red Team');
  await expect(page.locator('.facts').getByRole('link', { name: 'Code on GitHub' })).toHaveAttribute('href', 'https://github.com/Simoon896/ai-detection-engineering-platform');
  await expect(page.locator('.project > h2')).toHaveText(['Challenge', 'Contribution', 'Key decisions', 'Outcome']);
  await expect(page.locator('.next')).toHaveAttribute('href', STRONGDM);
});

test('the interactive pictures sit after the sections they belong to', async ({ page }) => {
  for (const [path, expected] of [[DETECTION, { Contribution: ['loop'], Outcome: ['alerts'] }], [STRONGDM, { Contribution: ['contain'], 'Key decisions': ['trace'] }]] as const) {
    await page.goto(path);
    const found = await page.locator('.project').evaluate((el) => {
      const out: Record<string, string[]> = {};
      let heading = '';
      for (const child of el.children) {
        if (child.tagName === 'H2') heading = child.textContent!;
        for (const f of [child, ...child.querySelectorAll('[data-figure]')]) if (f.matches('[data-figure]')) (out[heading] ??= []).push((f as HTMLElement).dataset.figure!);
      }
      return out;
    });
    expect(found, path).toEqual(expected);
  }
});

test('the agent waits at the gate until it is approved', async ({ page }) => {
  await page.goto(DETECTION);
  const figure = page.locator('[data-figure="loop"]');
  await figure.scrollIntoViewIfNeeded();
  await page.locator('.ring').evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const approve = figure.getByRole('button', { name: 'Approve' });
  await expect(approve).toBeEnabled({ timeout: 8000 }); // it goes round to the gate by itself
  await expect(figure.locator('.steps .now')).toHaveText('Waits for my yes');
  await expect(figure).toHaveAttribute('data-gate', 'shut');
  await approve.press('Enter');
  await expect(figure).toHaveAttribute('data-gate', 'open');
  await expect(figure.getByRole('button', { name: 'Run it again' })).toBeEnabled({ timeout: 8000 });
});

test('with reduced motion the buttons still work, straight to the end', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(DETECTION);
  await page.getByRole('button', { name: 'Approve' }).press('Enter');
  await expect(page.locator('.steps .now')).toContainText('Fires real attack techniques');
  const alerts = page.locator('[data-figure="alerts"]');
  await expect(alerts).toHaveAttribute('data-tuned', 'yes');
  await page.getByRole('button', { name: 'Bring the noise back' }).press('Enter');
  await expect(alerts).toHaveAttribute('data-tuned', 'no');
  await page.getByRole('button', { name: 'Tune it' }).press('Space');
  await expect(alerts).toHaveAttribute('data-tuned', 'yes');
});

test('each way Argus can step in says what it does, and lets go again', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(STRONGDM);
  const figure = page.locator('[data-figure="contain"]');
  for (const [name, act, says] of [['Cut the session', 'cut', 'cuts the session'], ['Disable the account', 'disable', 'disables the account'], ['Pull access', 'pull', 'pulls the access']]) {
    await figure.getByRole('button', { name }).press('Enter');
    await expect(figure).toHaveAttribute('data-now', act);
    await expect(figure.locator('[data-told]')).toContainText(says);
  }
  await figure.getByRole('button', { name: 'Pull access' }).press('Enter');
  await expect(figure).toHaveAttribute('data-now', '');
  await expect(figure.locator('[data-told]')).toContainText('A normal session');
});

test('picking an action lights up the one person who took it', async ({ page }) => {
  await page.goto(STRONGDM);
  for (const [i, who] of [3, 0, 4, 1, 2].entries()) {
    const action = page.getByRole('button', { name: `Trace action ${i + 1}` });
    await action.focus();
    await expect(action).toHaveAttribute('aria-pressed', 'true');
    const lit = await page.locator('[data-person]').evaluateAll((els) => els.flatMap((el, n) => (el.classList.contains('lit') ? [n] : [])));
    expect(lit).toEqual([who]);
  }
});

test('the menu flips colour over the opposite paper and back again', async ({ page }) => {
  await page.goto(DETECTION);
  const menu = page.locator('.menu');
  await expect(menu).toHaveAttribute('data-flip', 'no');
  await page.locator('.band.other').evaluate((el) => scrollTo(0, el.getBoundingClientRect().top + scrollY));
  await expect(menu).toHaveAttribute('data-flip', 'yes');
  await expect(menu).toHaveAttribute('data-docked', 'yes');
  await page.locator('.next').evaluate((el) => scrollTo(0, el.getBoundingClientRect().top + scrollY - 60));
  await expect(menu).toHaveAttribute('data-flip', 'no');
});

test('a post opens on its title, date and cover, with its photos in the text', async ({ page }) => {
  await page.goto(BOOTH);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Demoing Argus at Identity Week America');
  await expect(page.locator('.post-top p')).toHaveText(/^Sep 6, 2026, \d+ min read$/);
  await expect(page.locator('.cover [data-print]')).toHaveAttribute('data-photo', '/uploads/identity-week-2026/dc-sunset.jpg');
  const booth = page.locator('.prose img[src$="argus-booth.jpg"]');
  await expect(booth).toHaveAttribute('alt', /booth/i);
  await expect(booth).toHaveAttribute('width', '1600'); // sized, so the text doesn't jump
  await expect(page.locator('.prose blockquote')).toHaveText('Having an identity and having access are two different things.');
  await expect(page.locator('.topics')).toHaveText('Topics: identity, nhi, argus, conferences');
  await expect(page.locator('.next')).toHaveAttribute('href', FIRST);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /argus-booth\.jpg$/);
});

test('the contents list leads to each part and follows along', async ({ page }) => {
  await page.goto(BOOTH);
  const links = page.locator('.contents a');
  await expect(links).toHaveText(await page.locator('.prose h2').allTextContents());
  await links.nth(2).click();
  await expect(page.locator('.prose h2').nth(2)).toBeInViewport();
  await expect(links.nth(2)).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('.contents [aria-current]')).toHaveCount(1);
  await page.setViewportSize({ width: 900, height: 800 });
  await expect(page.locator('.contents')).toBeHidden();
});

test('without WebGL projects and posts show ready-made pictures and plain photos', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto(BOOTH);
  await expect(page.locator('.cover .still')).toBeVisible();
  for (const [path, file] of [[FIRST, 'targets-night'], [DETECTION, 'fork-night'], [STRONGDM, 'links-night'], ['/no-such-page/', 'broken-night']]) {
    await page.goto(path);
    expect(await page.locator('[data-print]').evaluate((el) => getComputedStyle(el).backgroundImage), path).toContain(file);
  }
});

for (const width of [1110, 1280, 1920]) {
  test(`photos and quotes keep clear of the contents list at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of [BOOTH, FIRST]) {
      await page.goto(path);
      const gap = await page.evaluate(() => {
        const words = [...document.querySelectorAll('.contents a')].map((a) => { const r = document.createRange(); r.selectNodeContents(a); return r.getBoundingClientRect().right; });
        const text = [...document.querySelectorAll('.prose > *, .prose img')].map((e) => e.getBoundingClientRect().left);
        return Math.min(...text) - Math.max(...words);
      });
      expect(gap, path).toBeGreaterThan(20);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBe(true);
    }
  });
}
