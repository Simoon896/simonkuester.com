// The first time a page's picture is drawn, the graphics card has to compile it, which can take
// over half a second. This does that ahead of time, in the background, on a tiny canvas nobody
// sees; the browser keeps the result. The canvas is given back as soon as it's done.
import { PAGES } from './pages.js';

const done = new Set(), queue = []; let busy = false;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Gets one page's picture ready ('home', 'about', 'print' or 'contact'). `first` puts it at the front. */
export function warm(kind, first) {
  if (!PAGES[kind] || done.has(kind)) return;
  const at = queue.indexOf(kind); if (at >= 0) { if (!first) return; queue.splice(at, 1); }
  queue[first ? 'unshift' : 'push'](kind); if (!busy) run();
}
async function run() {
  busy = true; const cv = document.createElement('canvas'); cv.width = cv.height = 4;
  const g = cv.getContext('webgl2', { antialias: false }), later = g?.getExtension('KHR_parallel_shader_compile');
  // without that extension the compiling would hold up the page, so leave it for when it's needed
  if (later) while (queue.length) {
    const kind = queue.shift(); done.add(kind);
    for (const [vert, frag] of PAGES[kind].programs) {
      const p = g.createProgram();
      for (const [type, src] of [[g.VERTEX_SHADER, vert], [g.FRAGMENT_SHADER, frag]]) { const s = g.createShader(type); g.shaderSource(s, '#version 300 es\n' + src); g.compileShader(s); g.attachShader(p, s); }
      g.linkProgram(p); while (!g.isContextLost() && !g.getProgramParameter(p, later.COMPLETION_STATUS_KHR)) await wait(30);
      g.deleteProgram(p);
    }
  }
  queue.length = 0; g?.getExtension('WEBGL_lose_context')?.loseContext(); busy = false;
}
