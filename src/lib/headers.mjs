// Writes dist/_headers, the file Cloudflare reads response headers from. The pages carry one
// small inline script (it sets the theme before anything is drawn), and the policy allows that
// script by its hash, so the file is made from the built pages and can't go out of date.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** The hashes of every inline script in these pages. Data blocks don't run, so they don't count. */
export function inlineScripts(pages) {
  const found = new Set();
  for (const html of pages) for (const [, attrs, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/\ssrc=/.test(attrs) || /type="application\/(ld\+)?json"/.test(attrs) || !body) continue;
    found.add(`'sha256-${createHash('sha256').update(body).digest('base64')}'`);
  }
  return [...found].sort();
}

// Cloudflare adds its visitor counter (Web Analytics) to every page on the way out, so it isn't in
// the built site: only the live one shows whether the policy lets it run.
const COUNTER = 'https://static.cloudflareinsights.com/beacon.min.js/';

// Everything else comes from this site itself. Style attributes need 'unsafe-inline'; scripts don't.
export const policy = (hashes) => [
  "default-src 'none'", `script-src ${["'self'", COUNTER, ...hashes].join(' ')}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self'",
  "connect-src 'self'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'", 'upgrade-insecure-requests',
].join('; ');

// A header set by two matching rules is joined, not replaced, hence the "!" lines. /admin runs the CMS,
// which talks to GitHub and its own login worker, so it gets no policy; neither does the PDF.
export const headers = (hashes) => `/*
  Content-Security-Policy: ${policy(hashes)}
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()

/admin/*
  ! Content-Security-Policy

/resume.pdf
  ! Content-Security-Policy

/_astro/*
  ! Cache-Control
  Cache-Control: public, max-age=31536000, immutable

/fonts/*
  ! Cache-Control
  Cache-Control: public, max-age=2592000

/pictures/*
  ! Cache-Control
  Cache-Control: public, max-age=86400, stale-while-revalidate=604800
`;

/** The Astro integration. */
export const securityHeaders = () => ({
  name: 'security-headers',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const root = fileURLToPath(dir);
      const pages = readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.html') && !/^admin[\\/]/.test(f)).map((f) => readFileSync(root + f, 'utf8'));
      const text = headers(inlineScripts(pages)), long = text.split('\n').find((l) => l.length > 2000);
      if (long) throw new Error('A line in _headers is over the 2,000 characters Cloudflare accepts.');
      writeFileSync(root + '_headers', text);
    },
  },
});
