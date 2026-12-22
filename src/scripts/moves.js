// Moving from one page to the next. The look of it is in src/styles/moves.css; this file
// gets the pictures ready so nothing blinks:
//   1. before leaving, load what the next page's picture needs (the click waits a little for it)
//   2. as the new page goes in, start its picture and draw it once, still unseen
//   3. between the Work wall and a project or post, the picture grows out of its tile, and shrinks back into it
import { mountPage } from './pages.js';
import { loadPhoto, loadRelief } from './scene.js';
import { sand } from './about.js';
import { warm } from './warm.js';

const RELIEF = '/pictures/fingerprint-relief.webp', PATIENCE = 350;
const html = document.documentElement, isLight = () => html.dataset.theme === 'light';
let scene, tidy = [];
const calm = matchMedia('(prefers-reduced-motion: reduce)');

function start() {
  const root = document.querySelector('[data-scene]');
  if (scene && scene.root === root) return;
  scene?.destroy(); scene = mountPage({ isLight, relief: RELIEF });
  if (!root) scene = undefined;
}
const kindOf = (path) => (path === '/' ? 'home' : path.startsWith('/about/') ? 'about' : path.startsWith('/contact/') ? 'contact' : 'print');
const needsRelief = (path) => path === '/' || path === '/about/';
const settle = () => { tidy.forEach((f) => f()); tidy = []; delete html.dataset.moving; };

// The tile on the wall that leads to `path`, if it can be seen right now.
function tileFor(path) {
  const tile = document.querySelector(`.tile[href="${CSS.escape(path)}"]`), r = tile?.getBoundingClientRect();
  return r && r.bottom > 80 && r.top < innerHeight - 40 ? tile : null;
}
function name(el, as) { if (!el) return; el.style.viewTransitionName = as; el.dataset.going = as; tidy.push(() => { el.style.viewTransitionName = ''; delete el.dataset.going; }); }
function nameTile(tile) {
  const box = tile.querySelector('[data-print]'); if (!box) return;
  const back = scene?.lift?.(box); if (back) tidy.push(back); name(box, 'picture');
}
function nameDetail() { name(document.querySelector('.project-top > [data-print], .cover'), 'picture'); name(document.querySelector('h1.big'), 'headline'); }

// What the next page's picture needs. Each thing is loaded once and kept.
function gather(path, photos) {
  const wants = photos.map(loadPhoto);
  if (needsRelief(path)) wants.push(loadRelief(RELIEF).then((im) => { if (path === '/about/') return sand(location.pathname === '/' ? im : null); }));
  return Promise.allSettled(wants);
}
// Pointing at or tabbing to a link is enough of a hint to start.
const hinted = new Set();
for (const type of ['pointerover', 'focusin']) document.addEventListener(type, (e) => {
  const a = e.target instanceof Element ? e.target.closest('a[href]') : null, path = a?.pathname;
  if (!a || a.origin !== location.origin || !path.endsWith('/') || hinted.has(path) || navigator.connection?.saveData) return;
  hinted.add(path); warm(kindOf(path), true);
  fetch(path).then((r) => r.text()).then((t) => gather(path, [...t.matchAll(/ data-photo="([^"]+)"/g)].map((m) => m[1]))).catch(() => hinted.delete(path));
}, { passive: true });

document.addEventListener('astro:before-preparation', (e) => {
  const load = e.loader;
  e.loader = async () => {
    await load(); if (e.defaultPrevented || e.signal.aborted) return;
    const photos = [...(e.newDocument?.querySelectorAll('[data-photo]') ?? [])].map((el) => el.dataset.photo);
    await Promise.race([gather(e.to.pathname, photos), new Promise((r) => setTimeout(r, PATIENCE))]);
    if (e.signal.aborted || calm.matches || !document.startViewTransition) return;
    settle(); scene?.freeze(); html.dataset.moving = '';
    const tile = tileFor(e.to.pathname); // from the wall into a project or post
    if (tile) nameTile(tile);
    else if (e.to.pathname === '/work/' && scrollY < innerHeight / 2) nameDetail(); // and back out to it
  };
});
document.addEventListener('astro:before-swap', (e) => {
  const from = e.from.pathname, to = e.to.pathname, moving = 'moving' in html.dataset;
  tidy = []; scene?.destroy(); scene = undefined; // the old page has been captured by now
  document.addEventListener('astro:after-swap', () => {
    start(); if (from === '/' && to === '/about/') scene?.arriveFromHome?.();
    scene?.paint?.(); if (!moving) return;
    html.dataset.moving = '';
    const tile = to === '/work/' ? tileFor(from) : null;
    if (tile) nameTile(tile); else if (from === '/work/') nameDetail();
    e.viewTransition.finished.finally(settle);
  }, { once: true });
});
// The first page of a visit, and arriving from a page without a picture
document.addEventListener('astro:page-load', start);
// Once this page has settled, get the other pages' pictures ready.
const shown = () => document.querySelector('[data-scene]')?.dataset.scene;
setTimeout(() => { if (scene && !navigator.connection?.saveData) { if (shown() === 'home') gather('/about/', []).catch(() => {}); for (const kind of ['about', 'print', 'contact', 'home']) if (kind !== shown()) warm(kind); } }, 1200);
// The theme itself is switched in Head.astro. With reduced motion nothing redraws by
// itself, so ask for a frame.
document.addEventListener('click', (e) => { if (e.target instanceof Element && e.target.closest('#theme-toggle')) scene?.refresh(); });
