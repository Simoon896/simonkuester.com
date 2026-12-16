// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

// Until a Lab season is published or announced, /lab/ only sends visitors to Work,
// so it stays out of the sitemap. A season is published when its file doesn't say
// draft: true, and announced (listed as coming soon) when it says announce: true.
const seasonsDir = new URL('./src/content/seasons/', import.meta.url);
const labLive = existsSync(seasonsDir) && readdirSync(seasonsDir).some((f) => {
  if (!/\.mdx?$/.test(f)) return false;
  const text = readFileSync(new URL(f, seasonsDir), 'utf8');
  return !/^draft:\s*true\s*$/m.test(text) || /^announce:\s*true\s*$/m.test(text);
});

export default defineConfig({
  site: 'https://simonkuester.com',
  output: 'static',
  // Prefetch in-viewport links so the transition's reveal overlay is warm and
  // appears instantly as the bar sweeps (no load delay).
  prefetch: { prefetchAll: true, defaultStrategy: 'viewport' },
  // Projects and Writing were merged into Work; the old list pages point there.
  // Project and post pages keep their /projects/<slug>/ and /writing/<slug>/ URLs.
  redirects: { '/projects': '/work/', '/writing': '/work/' },
  integrations: [mdx(), sitemap({ filter: (page) => labLive || !page.endsWith('/lab/') })],
});
