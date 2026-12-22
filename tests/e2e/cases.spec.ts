// Cases and their parts. The built site must never show a draft, apart from a
// coming-soon row (title and summary, no link) for a draft case that is announced.
// The Cases tab only appears once a case is published or announced. Every check reads
// the content files on disk (see cases-content.ts), so it adapts as cases and parts are added.
import { test, expect } from '@playwright/test';
import { caseOf, cases, casesLive, hiddenParts, listedCases, liveCases, liveParts, navLabels, soonCases } from './cases-content';

test('draft cases and parts appear nowhere: no page, not on Cases or Work, not in the feed', async ({ request }) => {
  const rss = await (await request.get('/rss.xml')).text();
  const work = await (await request.get('/work/')).text();
  const list = casesLive ? await (await request.get('/cases/')).text() : '';
  for (const c of cases.filter((x) => x.draft)) {
    expect((await request.get(`/cases/${c.slug}/`)).status(), c.slug).toBe(404);
    if (!c.announce) expect(list, c.slug).not.toContain(c.title);
    expect(list, c.slug).not.toContain(`/cases/${c.slug}/`);
    expect(work, c.slug).not.toContain(c.title);
  }
  for (const p of hiddenParts) {
    const parent = caseOf(p);
    if (parent) expect((await request.get(`/cases/${parent.slug}/${p.path}/`)).status(), p.slug).toBe(404);
    expect(rss, p.slug).not.toContain(p.title);
    expect(list, p.slug).not.toContain(p.title);
  }
});

test('the Cases tab shows only once a case is published or announced', async ({ page }) => {
  await page.goto('/no-such-page/');
  const header = page.getByRole('navigation', { name: 'Primary' });
  await expect(header.getByRole('link')).toHaveText(navLabels);
  await expect(page.getByRole('navigation', { name: 'Footer' }).getByRole('link')).toHaveText(['Home', ...navLabels]);
  await page.goto('/');
  await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link')).toHaveText(navLabels);
  for (const path of ['/about/', '/work/', '/contact/']) {
    await page.goto(path);
    await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link'), path).toHaveText(['Simon Kuester', ...navLabels]);
  }
});

test('Work lists projects and writing only', async ({ page }) => {
  await page.goto('/work/');
  const headings = await page.locator('main h2').allTextContents();
  expect(headings.at(-1)).toBe('Writing');
  for (const c of cases) expect(headings).not.toContain(c.title);
});

test('the old Lab address sends visitors on to Cases', async ({ page }) => {
  await page.goto('/lab/');
  // Cases itself passes visitors to Work while it has nothing to list
  await page.waitForURL(casesLive ? '**/cases/' : '**/work/');
  const sitemap = await (await page.request.get('/sitemap-0.xml')).text();
  expect(sitemap).not.toContain('/lab/');
});

if (!casesLive) {
  test('/cases/ sends visitors to Work while nothing is published', async ({ page }) => {
    await page.goto('/cases/');
    await page.waitForURL('**/work/');
  });
} else {
  test('Cases lists every published and announced case, in order', async ({ page }) => {
    await page.goto('/cases/');
    await expect(page.locator('body')).toHaveAttribute('data-section', 'cases');
    await expect(page.locator('main h2')).toHaveText(listedCases.map((c) => c.title));
    await expect(page.locator('main .case .label')).toHaveText(listedCases.map((c) => `Case ${c.number}`));
    const nav = page.getByRole('navigation', { name: 'Primary' });
    await expect(nav.getByRole('link', { name: 'Cases', exact: true })).toHaveAttribute('aria-current', 'page');
  });
}

if (soonCases.length > 0) {
  test('a coming-soon case is a plain row: no link, and it does not react to the pointer', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/cases/');
    for (const c of soonCases) {
      const row = page.locator('main .case', { hasText: c.title });
      await expect(row).toHaveCount(1);
      expect(await row.evaluate((el) => el.tagName)).toBe('DIV');
      await expect(row).not.toHaveClass(/(^|\s)moves(\s|$)/);
      await expect(row.locator('a')).toHaveCount(0);
    }
    await expect(page.locator('main .case .far').first()).toContainText(liveCases.length > 0 ? /./ : 'Coming soon');
    if (liveCases.length === 0) await expect(page.locator('main a')).toHaveCount(0);
  });
}

for (const c of liveCases.filter((x) => x.planned > 0)) {
  test(`case page ${c.slug} shows the overview and every planned part`, async ({ page }) => {
    await page.goto(`/cases/${c.slug}/`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(c.title);
    await expect(page.locator('body')).toHaveAttribute('data-section', 'cases');
    expect(await page.locator('.parts .ep').count()).toBeGreaterThanOrEqual(c.planned);
    for (const p of liveParts.filter((x) => x.case === c.number)) {
      await expect(page.locator(`.parts a[href="/cases/${c.slug}/${p.path}/"]`)).toContainText(p.title);
    }
  });

  test(`case page ${c.slug} fits a phone`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(`/cases/${c.slug}/`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

for (const p of liveParts) {
  const parent = caseOf(p)!;
  const url = `/cases/${parent.slug}/${p.path}/`;

  test(`part page ${p.slug} has its title, its place in the case and no side column`, async ({ page }) => {
    await page.goto(url);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(p.title);
    await expect(page.locator('body')).toHaveAttribute('data-section', 'cases');
    await expect(page.locator('.path [aria-current="step"]')).toHaveText(String(p.part));
    await expect(page.locator('.rail')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Back to the case' })).toHaveAttribute('href', `/cases/${parent.slug}/`);
  });

  test(`part page ${p.slug} fits a phone: long code lines scroll inside their block`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(url);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

// A part told on a picture: you step through it, every moment says where it comes from,
// it still reads without JavaScript, and a phone shows the picture a part at a time.
for (const p of liveParts.filter((x) => x.story)) {
  const url = `/cases/${caseOf(p)!.slug}/${p.path}/`;

  test(`part page ${p.slug} steps through its story`, async ({ page }) => {
    await page.goto(url);
    const story = page.locator('.story');
    await expect(story).toHaveClass(/ready/);
    const next = story.locator('[data-go="next"]');
    const current = story.locator('.steps button[aria-current="step"]');
    const shown = story.locator('.beats article:not([hidden])');
    const total = await story.locator('.steps button').count();
    await expect(next).toHaveText('Start');
    await expect(shown).toHaveCount(1);
    await expect(story.locator('[data-go="back"]')).toBeDisabled();

    await next.click();
    await expect(current).toHaveText('1');
    await expect(shown.locator('.count')).toContainText(`Moment 1 of ${total}`);
    expect(await story.locator('.pic-wide svg .on').count()).toBeGreaterThan(0);

    await page.keyboard.press('ArrowRight');
    await expect(current).toHaveText('2');
    await page.keyboard.press('ArrowLeft');
    await expect(current).toHaveText('1');

    await story.locator('.steps button').last().click();
    await expect(current).toHaveText(String(total));
    await expect(next).toHaveText('Start over');
    await next.click();
    await expect(current).toHaveCount(0);
    await expect(next).toHaveText('Start');
  });

  test(`every moment in ${p.slug} links to where it comes from`, async ({ page }) => {
    await page.goto(url);
    const missing = await page.locator('.story .beats article').evaluateAll((all) =>
      all.filter((a) => Number((a as HTMLElement).dataset.step) > 0 && a.querySelectorAll('.src a[href^="https://"]').length === 0)
        .map((a) => a.querySelector('h2')?.textContent));
    expect(missing).toEqual([]);
  });

  test(`without JavaScript, ${p.slug} lists every moment`, async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(url);
    const articles = page.locator('.story .beats article');
    for (let i = 0; i < await articles.count(); i++) await expect(articles.nth(i)).toBeVisible();
    await expect(page.locator('.story-ctl')).toBeHidden();
    await context.close();
  });

  test(`on a phone, ${p.slug} shows its picture a part at a time`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(url);
    const tall = page.locator('.story .pic-tall svg');
    await expect(tall).toBeVisible();
    await expect(page.locator('.story .pic-wide svg')).toBeHidden();
    await expect(tall).toHaveAttribute('viewBox', /^0 \d+ 400 450$/);
    await page.locator('.story .whole').click();
    await expect(tall).not.toHaveAttribute('viewBox', /^0 \d+ 400 450$/);
    await expect(page.locator('.story .whole')).toHaveText('Show one part at a time');
  });
}

// A part with my test tenant drawn: the switch turns what the checks found into the fix.
for (const p of liveParts.filter((x) => x.tenant)) {
  test(`part page ${p.slug}: the fix switch shows the checks coming back clean`, async ({ page }) => {
    await page.goto(`/cases/${caseOf(p)!.slug}/${p.path}/`);
    const tenant = page.locator('.tenant');
    const findings = tenant.locator('mark.was');
    expect(await findings.count()).toBeGreaterThan(0);
    await expect(findings.first()).toBeVisible();
    await tenant.getByRole('button', { name: 'With the fix' }).click();
    await expect(tenant.getByRole('button', { name: 'With the fix' })).toHaveAttribute('aria-pressed', 'true');
    await expect(findings.first()).toBeHidden();
    await expect(tenant.locator('.says[data-for="fixed"]')).toBeVisible();
  });
}
