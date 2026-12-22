// The small interactive pictures inside project pages, and the contents list on posts.
// Each looks for its own [data-figure] and does nothing if it isn't there. Their words live in the HTML.
const FIGURES = { loop, alerts, contain, trace, contents };

export function figures(scene) {
  const offs = [], kit = {
    still: () => scene.mq.matches,
    on: (el, type, fn) => scene.on(el, type, fn),
    later: (fn, ms) => { const id = setTimeout(fn, ms); offs.push(() => clearTimeout(id)); },
    every: (fn, ms) => { const id = setInterval(fn, ms); offs.push(() => clearInterval(id)); },
    seen: (el, fn) => { const o = new IntersectionObserver((es) => fn(es[es.length - 1].isIntersecting), { threshold: 0.45 }); o.observe(el); offs.push(() => o.disconnect()); },
  };
  for (const el of scene.root.querySelectorAll('[data-figure]')) FIGURES[el.dataset.figure]?.(el, kit);
  return () => offs.forEach((f) => f());
}

// The agent goes round the loop and always stops at the gate until you approve.
function loop(el, { still, on, later, seen }) {
  const beads = [...el.querySelectorAll('.bead')], steps = [...el.querySelectorAll('.steps li')], button = el.querySelector('button'), GATE = 3, LAST = steps.length - 1, per = beads.length / steps.length;
  let at;
  const show = (n) => {
    at = n; el.dataset.gate = n > GATE ? 'open' : 'shut'; button.disabled = n !== GATE && n !== LAST; button.textContent = n === GATE ? 'Approve' : n === LAST ? 'Run it again' : 'Working';
    beads.forEach((b, i) => { const s = Math.floor(i / per); b.classList.toggle('now', s === n); b.classList.toggle('past', s < n); });
    steps.forEach((s, i) => { s.classList.toggle('now', i === n); s.classList.toggle('past', i < n); });
  };
  const run = (n) => { show(n); if (n !== GATE && n < LAST) later(() => run(n + 1), 1150); };
  show(GATE);
  on(button, 'click', () => { if (still()) show(at === GATE ? LAST : GATE); else run(at === GATE ? GATE + 1 : 0); });
  let played; seen(el, (yes) => { if (yes && !played && !still()) { played = true; run(0); } });
}

// A hundred false alarms and twenty real ones. Tuning clears ninety of the hundred.
function alerts(el, { still, on, later, seen }) {
  const button = el.querySelector('button'), set = (yes) => { el.dataset.tuned = yes ? 'yes' : 'no'; button.textContent = yes ? 'Bring the noise back' : 'Tune it'; };
  let touched, played; on(button, 'click', () => { touched = true; set(el.dataset.tuned !== 'yes'); });
  seen(el, (yes) => { if (yes && !played && !touched && !still()) { played = true; set(false); later(() => { if (!touched) set(true); }, 1500); } });
}

// Three ways Argus can step in. Cycles by itself until someone picks one.
function contain(el, { still, on, every, seen }) {
  const buttons = [...el.querySelectorAll('[data-act]')], told = el.querySelector('[data-told]'), svg = el.querySelector('svg'), normal = told.textContent; let at = -1, touched, visible;
  const show = (n) => { at = n; const b = buttons[n]; el.dataset.now = b?.dataset.act ?? ''; told.textContent = b?.dataset.says ?? normal; svg.setAttribute('aria-label', told.textContent); buttons.forEach((x, i) => x.setAttribute('aria-pressed', String(i === n))); };
  buttons.forEach((b, i) => on(b, 'click', () => { const first = !touched; touched = true; told.setAttribute('aria-live', 'polite'); show(!first && at === i ? -1 : i); }));
  seen(el, (yes) => { visible = yes; }); every(() => { if (visible && !touched && !still()) show(at === buttons.length - 1 ? -1 : at + 1); }, 2700);
}

// Five people share one account; each action on the right belongs to one of them.
function trace(el, { still, on, every, seen }) {
  const OWNER = [3, 0, 4, 1, 2], all = (s) => [...el.querySelectorAll(s)], acts = all('[data-pick]'), people = all('[data-person]'), boxes = all('[data-box]'), ins = all('[data-in]'), outs = all('[data-out]'), [r1, r2] = all('.flow'); let at = 0, touched, visible;
  const show = (n) => {
    at = n; const who = OWNER[n]; people.forEach((e, i) => e.classList.toggle('lit', i === who)); boxes.forEach((e, i) => e.classList.toggle('lit', i === n)); acts.forEach((e, i) => e.setAttribute('aria-pressed', String(i === n)));
    r1.setAttribute('d', ins[who].getAttribute('d')); r2.setAttribute('d', outs[n].getAttribute('d'));
  };
  show(0); acts.forEach((b, i) => ['click', 'pointerenter', 'focus'].forEach((type) => on(b, type, () => { touched = true; show(i); })));
  seen(el, (yes) => { visible = yes; }); every(() => { if (visible && !touched && !still()) show((at + 1) % acts.length); }, 2400);
}

// The contents list on a post: the dot beside the part you are reading swells.
function contents(el, { on }) {
  const links = [...el.querySelectorAll('a')], heads = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))));
  const follow = () => { let now = -1; heads.forEach((h, i) => { if (h && h.getBoundingClientRect().top < window.innerHeight * 0.45) now = i; }); links.forEach((a, i) => (i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); };
  on(window, 'scroll', follow); follow();
}
