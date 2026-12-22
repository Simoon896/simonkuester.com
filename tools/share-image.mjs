// Takes the picture shown when someone shares the site (public/og.jpg) from the real home page.
// Needs the built site on http://localhost:4321. Run from the repo root: node tools/share-image.mjs
import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
await page.goto('http://localhost:4321/'); await page.waitForFunction(() => document.fonts.status === 'loaded');
await page.addStyleTag({ content: '#theme-toggle, .home .nav { visibility: hidden !important; } .home .title { font-size: 150px !important; } .home .role { font-size: 30px !important; margin-top: 26px !important; }' });
await page.waitForTimeout(1500);
await page.screenshot({ path: 'public/og.jpg', type: 'jpeg', quality: 84 });
await browser.close();
