// Lab notes: every check reads the episode files on disk, so the tests hold
// whether there are no episodes yet, only drafts, or a whole season.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect } from '@playwright/test';

const DIR = join(process.cwd(), 'src', 'content', 'lab');

interface Episode { slug: string; title: string; season: number; episode: number; draft: boolean }

function field(front: string, name: string): string | undefined {
  const m = front.match(new RegExp(`^${name}:\\s*(.+)$`, 'm'));
  return m?.[1].trim().replace(/^["']|["']$/g, '');
}

function episodes(): Episode[] {
  if (!existsSync(DIR)) return [];
  return readdirSync(DIR).filter((f) => /\.mdx?$/.test(f)).map((f) => {
    const front = readFileSync(join(DIR, f), 'utf8').split(/^---\s*$/m)[1] ?? '';
    return {
      slug: f.replace(/\.mdx?$/, ''),
      title: field(front, 'title') ?? '',
      season: Number(field(front, 'season')),
      episode: Number(field(front, 'episode')),
      draft: field(front, 'draft') === 'true',
    };
  });
}

const drafts = episodes().filter((e) => e.draft);
const published = episodes().filter((e) => !e.draft);

test('lab drafts appear nowhere: no page, not on Work, not in the feed', async ({ page, request }) => {
  const work = await (await request.get('/work/')).text();
  const rss = await (await request.get('/rss.xml')).text();
  for (const d of drafts) {
    expect((await request.get(`/lab/${d.slug}/`)).status(), d.slug).toBe(404);
    expect(work, d.slug).not.toContain(d.title);
    expect(rss, d.slug).not.toContain(d.title);
  }
  await page.goto('/work/');
  for (const d of drafts) await expect(page.locator(`a[href="/lab/${d.slug}/"]`)).toHaveCount(0);
});

test('Work shows a Lab notes group only once an episode is published', async ({ page }) => {
  await page.goto('/work/');
  const headings = await page.locator('main h2').allTextContents();
  expect(headings).toEqual(published.length ? ['Projects', 'Lab notes', 'Writing'] : ['Projects', 'Writing']);
});

for (const e of published) {
  test(`episode page ${e.slug} has its title and a rail of facts`, async ({ page }) => {
    await page.goto(`/lab/${e.slug}/`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(e.title);
    const rail = page.locator('.rail');
    await expect(rail).toContainText(`S${e.season} · E${e.episode}`);
    await expect(rail).toContainText('Ships');
    await expect(rail.getByRole('link', { name: 'All work' })).toHaveAttribute('href', '/work/');
    await expect(page.locator('body')).toHaveAttribute('data-section', 'work');
  });

  test(`episode page ${e.slug} fits a phone: long code lines scroll inside their block`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(`/lab/${e.slug}/`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test('/lab/ lands on /work/', async ({ page }) => {
  await page.goto('/lab/');
  await page.waitForURL('**/work/');
});
