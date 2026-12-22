// What every page's picture shares: finding its elements, theme, frame loop, clean teardown.
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
// One triangle that covers the canvas.
export const FULL = `void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;

export function openGL(cv) {
  const g = cv.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  if (!g) throw new Error('no webgl2');
  return g;
}
export function program(g, vert, frag) {
  const p = g.createProgram();
  for (const [k, src] of [[g.VERTEX_SHADER, vert], [g.FRAGMENT_SHADER, frag]]) {
    const s = g.createShader(k); g.shaderSource(s, '#version 300 es\n' + src); g.compileShader(s);
    if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s));
    g.attachShader(p, s);
  }
  g.linkProgram(p);
  if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p));
  const loc = {};
  return { p, u: (n) => (n in loc ? loc[n] : (loc[n] = g.getUniformLocation(p, n))) };
}
// The fingerprint surface is data, not a photo: decode it without any colour or alpha changes.
// Kept once loaded: ready(url) hands it over at once, so a page can draw its picture the moment it arrives.
const loading = new Map(), loaded = new Map();
export const ready = (url) => loaded.get(url);
function keep(url, get) {
  if (!loading.has(url)) loading.set(url, get().then((x) => { loaded.set(url, x); return x; }, (e) => { loading.delete(url); throw e; }));
  return loading.get(url);
}
export const loadRelief = (url) => keep(url, async () => createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
export const loadPhoto = (url) => keep(url, async () => { const im = new Image(); im.src = url; await im.decode(); return im; });

export class Scene {
  constructor(root, { isLight, relief, grain = 0.9 }) {
    this.root = root; this.isLight = isLight; this.relief = relief; this.grain = grain;
    this.el = { stage: root }; for (const e of root.querySelectorAll('[data-ref]')) this.el[e.dataset.ref] = e;
    this.offs = []; this.scale = 1; this.slow = 0; this.paper = isLight() ? 1 : 0;
    this.mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.on(this.mq, 'change', () => this.refresh());
  }
  on(target, type, fn, opts) { target.addEventListener(type, fn, opts); this.offs.push(() => target.removeEventListener(type, fn, opts)); }
  watch(observer, ...els) { els.forEach((e) => observer.observe(e)); this.offs.push(() => observer.disconnect()); }
  // Call after the theme changes. Needed under reduced motion, where nothing redraws by itself.
  refresh() { this.last = 0; this.kick(); }
  kick() { if (this.g && !this.raf && !this.dead && !this.frozen) this.raf = requestAnimationFrame((n) => { this.raf = 0; this.frame(n); }); }
  // Draw right now instead of on the next frame.
  paint() { if (!this.g || this.dead) return; cancelAnimationFrame(this.raf); this.raf = 0; this.frame(document.timeline.currentTime ?? performance.now()); }
  // Stop where it is, for the last look at a page before it leaves.
  freeze() { cancelAnimationFrame(this.raf); this.raf = 0; this.frozen = true; }
  // On a slow machine, draw fewer pixels rather than dropping frames.
  pace(dt, warm, step, floor) {
    if (warm && dt > 0.028) { if (++this.slow > 24 && this.scale > floor) { this.scale *= step; this.slow = 0; } } else this.slow = Math.max(0, this.slow - 0.5);
  }
  // No WebGL: the stylesheet hides the canvas and shows the still pictures instead.
  fail(e) { if (this.dead) return; console.warn(e); this.g = null; this.root.dataset.nogl = ''; }
  destroy() {
    this.dead = true; cancelAnimationFrame(this.raf); this.offs.forEach((f) => f());
    this.gl?.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
