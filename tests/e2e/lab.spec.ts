// Lab: seasons and their steps. The built site must never show a draft, apart from
// a coming-soon row (title and summary, no link) for a draft season that is announced.
// The Lab tab only appears once a season is published or announced. Every check reads the content
// files on disk (see lab-content.ts), so it adapts as seasons and steps are added.
import { test, expect } from '@playwright/test';
import { hiddenSteps, labLive, listedSeasons, liveSeasons, liveSteps, navLabels, seasonOf, seasons, soonSeasons } from './lab-content';

test('draft seasons and steps appear nowhere: no page, not on Lab or Work, not in the feed', async ({ request }) => {
  const rss = await (await request.get('/rss.xml')).text();
  const work = await (await request.get('/work/')).text();
  const lab = labLive ? await (await request.get('/lab/')).text() : '';
  for (const s of seasons.filter((x) => x.draft)) {
    expect((await request.get(`/lab/${s.slug}/`)).status(), s.slug).toBe(404);
    if (!s.announce) expect(lab, s.slug).not.toContain(s.title);
    expect(lab, s.slug).not.toContain(`/lab/${s.slug}/`);
    expect(work, s.slug).not.toContain(s.title);
  }
  for (const e of hiddenSteps) {
    const season = seasonOf(e);
    if (season) expect((await request.get(`/lab/${season.slug}/${e.slug}/`)).status(), e.slug).toBe(404);
    expect(rss, e.slug).not.toContain(e.title);
    expect(lab, e.slug).not.toContain(e.title);
  }
});

test('the Lab tab shows only once a season is published or announced', async ({ page }) => {
  await page.goto('/about/');
  const header = page.getByRole('navigation', { name: 'Primary' });
  await expect(header.getByRole('link')).toHaveText(navLabels);
  await expect(page.getByRole('navigation', { name: 'Footer' }).getByRole('link')).toHaveText(['Home', ...navLabels]);
  await page.goto('/');
  await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link')).toHaveText(navLabels);
});

test('Work lists projects and writing only', async ({ page }) => {
  await page.goto('/work/');
  expect(await page.locator('main h2').allTextContents()).toEqual(['Projects', 'Writing']);
});

if (!labLive) {
  test('/lab/ sends visitors to Work while nothing is published', async ({ page }) => {
    await page.goto('/lab/');
    await page.waitForURL('**/work/');
  });
} else {
  test('Lab lists every published and announced season, in order', async ({ page }) => {
    await page.goto('/lab/');
    await expect(page.locator('body')).toHaveAttribute('data-section', 'lab');
    await expect(page.locator('main h2')).toHaveText(listedSeasons.map((s) => s.title));
    const nav = page.getByRole('navigation', { name: 'Primary' });
    await expect(nav.getByRole('link', { name: 'Lab', exact: true })).toHaveAttribute('aria-current', 'page');
  });
}

if (soonSeasons.length > 0) {
  test('a coming-soon season is a plain row: no link, and it does not react to the pointer', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/lab/');
    for (const s of soonSeasons) {
      const row = page.locator('main .season', { hasText: s.title });
      await expect(row).toHaveCount(1);
      expect(await row.evaluate((el) => el.tagName)).toBe('DIV');
      await expect(row).not.toHaveClass(/(^|\s)moves(\s|$)/);
      await expect(row.locator('a')).toHaveCount(0);
    }
    await expect(page.locator('main .season .far').first()).toContainText(liveSeasons.length > 0 ? /./ : 'Coming soon');
    if (liveSeasons.length === 0) await expect(page.locator('main a')).toHaveCount(0);
  });
}

for (const s of liveSeasons.filter((x) => x.planned > 0)) {
  test(`season page ${s.slug} shows the problem and every planned step`, async ({ page }) => {
    await page.goto(`/lab/${s.slug}/`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(s.title);
    await expect(page.locator('body')).toHaveAttribute('data-section', 'lab');
    expect(await page.locator('.steps .ep').count()).toBeGreaterThanOrEqual(s.planned);
    for (const e of liveSteps.filter((x) => x.season === s.number)) {
      await expect(page.locator(`.steps a[href="/lab/${s.slug}/${e.slug}/"]`)).toContainText(e.title);
    }
  });

  test(`season page ${s.slug} fits a phone`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(`/lab/${s.slug}/`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

for (const e of liveSteps) {
  const season = seasonOf(e)!;
  const url = `/lab/${season.slug}/${e.slug}/`;

  test(`step page ${e.slug} has its title, its place in the season and no side column`, async ({ page }) => {
    await page.goto(url);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(e.title);
    await expect(page.locator('body')).toHaveAttribute('data-section', 'lab');
    await expect(page.locator('.path [aria-current="step"]')).toHaveText(String(e.episode));
    await expect(page.locator('.rail')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Back to the season' })).toHaveAttribute('href', `/lab/${season.slug}/`);
  });

  test(`step page ${e.slug} fits a phone: long code lines scroll inside their block`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(url);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}
