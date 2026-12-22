// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { securityHeaders } from './src/lib/headers.mjs';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

// Until a case is published or announced, /cases/ only sends visitors to Work,
// so it stays out of the sitemap. A case is published when its file doesn't say
// draft: true, and announced (listed as coming soon) when it says announce: true.
const casesDir = new URL('./src/content/cases/', import.meta.url);
const casesLive = existsSync(casesDir) && readdirSync(casesDir).some((f) => {
  if (!/\.mdx?$/.test(f)) return false;
  const text = readFileSync(new URL(f, casesDir), 'utf8');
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
  // Lab became Cases (Dec 2026). public/_redirects also covers anything under /lab/.
  redirects: { '/projects': '/work/', '/writing': '/work/', '/lab': '/cases/' },
  integrations: [mdx(), sitemap({ filter: (page) => !page.endsWith('/lab/') && (casesLive || !page.endsWith('/cases/')) }), securityHeaders()],
});
