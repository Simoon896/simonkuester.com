// Draws the site's icon: a fingerprint whose middle ridge is an S. Run from the repo root: node tools/icons.mjs
// Browser tabs get one ridge round the S, bigger places get two.
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';

const DARK = '#1c0709', WARM = '#f0a468', n = (v) => +v.toFixed(2);
// The S is two bowls of radius r. Every ridge round it is a capsule d further out, broken where `gaps` says (parts of its length).
function print({ r, d, w, gaps, scale }) {
  const at = (cy, t) => `${n(r * Math.cos(t))} ${n(cy + r * Math.sin(t))}`, tail = 0.25, bow = `A${r} ${r} 0 0`;
  const s = `<path d="M${at(-r, -tail)}${bow} 0 ${at(-r, -Math.PI / 2)}${bow} 0 0 0${bow} 1 ${at(r, Math.PI / 2)}${bow} 1 ${at(r, Math.PI - tail)}"/>`;
  const ridges = gaps.map((g, i) => { const R = r + (i + 1) * d, long = 2 * Math.PI * R + 4 * r; return `<rect x="${n(-R)}" y="${n(-r - R)}" width="${n(2 * R)}" height="${n(2 * (r + R))}" rx="${n(R)}" stroke-dasharray="${g.map((p) => n(p * long)).join(' ')}"/>`; });
  return `<g transform="translate(16 16) rotate(12) scale(${scale})" fill="none" stroke="${WARM}" stroke-width="${w}" stroke-linecap="round">${s}${ridges.join('')}</g>`;
}
const icon = (mark, round) => `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><rect width="32" height="32" rx="${round}" fill="${DARK}"/>${mark}</svg>`;
const small = print({ r: 3.1, d: 4, w: 2.35, scale: 1.2, gaps: [[0.36, 0.13, 0.38, 0.13]] });
const full = print({ r: 2.75, d: 3.35, w: 1.9, scale: 0.96, gaps: [[0.40, 0.10, 0.42, 0.08], [0.30, 0.07, 0.56, 0.07]] });

writeFileSync('public/favicon.svg', icon(small, 7) + '\n');
const browser = await chromium.launch(), page = await browser.newPage();
const png = async (svg, size) => { await page.setViewportSize({ width: size, height: size }); await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`); return page.screenshot({ omitBackground: true }); };
writeFileSync('public/apple-touch-icon.png', await png(icon(full, 0), 180)); // phones round the corners themselves
// an .ico is a small table of PNGs
const sizes = [16, 32, 48], pics = []; for (const s of sizes) pics.push(await png(icon(small, 7), s));
const head = Buffer.alloc(6 + 16 * sizes.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4); let from = head.length;
sizes.forEach((s, i) => { const o = 6 + 16 * i; head[o] = head[o + 1] = s; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(pics[i].length, o + 8); head.writeUInt32LE(from, o + 12); from += pics[i].length; });
writeFileSync('public/favicon.ico', Buffer.concat([head, ...pics]));
await browser.close();
