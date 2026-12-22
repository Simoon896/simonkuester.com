// Makes the desert under the About story and the dune with the footprints (public/pictures/sand-{desert,steps}.webp)
// from desert.glsl. Run from the repo root: node tools/sculpt/desert.mjs
// The desert is only its light (26 is unlit ground, 255 full light, black is sky); it covers x from -2.7 to 2.7 and
// y from -1 to 0, in units of half a screen's height (see desert() in about.js). The dune is made like the pictures in render.mjs.
import { readFileSync, writeFileSync } from 'node:fs'; import { chromium } from '@playwright/test';
const src = readFileSync('tools/sculpt/desert.glsl', 'utf8').trim(), JOBS = [['desert', 1800, 420, [-2.7, -1, 2.7, 0], 0], ['steps', 560, 560, [-1, -1, 1, 1], 1]];
const b = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('console', (m) => console.log(m.text()));
for (const [name, W, H, span, tall] of JOBS) {
  const d = await p.evaluate(async ([src, W, H, span, tall]) => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false }), pr = g.createProgram();
    for (const [t, s] of [[g.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}'], [g.FRAGMENT_SHADER, src]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) { console.log(g.getShaderInfoLog(x)); return ''; } g.attachShader(pr, x); }
    g.linkProgram(pr); g.useProgram(pr); const U = (n) => g.getUniformLocation(pr, n); g.uniform2f(U('uRes'), W, H); g.uniform4fv(U('uSpan'), span); g.uniform1f(U('uTall'), tall); g.enable(g.SCISSOR_TEST);
    const sum = new Float32Array(W * H * 3), px = new Uint8Array(W * H * 4), A = 2;
    for (let i = 0; i < A * A; i++) { g.uniform2f(U('uJit'), ((i % A) - 0.5) / A, (Math.floor(i / A) - 0.5) / A);
      for (let x = 0; x < W; x += 80) { g.scissor(x, 0, 80, H); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); } // in strips, so no single draw is long enough for the driver to give up on
      g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, px); for (let k = 0; k < W * H; k++) { const w = px[k * 4 + 2]; sum[k * 3] += px[k * 4] * w; sum[k * 3 + 1] += px[k * 4 + 1] * w; sum[k * 3 + 2] += w; } }
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), id = x.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let q = 0; q < W; q++) { const k = (y * W + q) * 3, t = ((H - 1 - y) * W + q) * 4, w = sum[k + 2], thick = w / (A * A), v = w ? sum[k] / w : 0;
      if (tall) { id.data[t] = v; id.data[t + 1] = w ? sum[k + 1] / w : 128; id.data[t + 2] = thick; } else id.data[t] = id.data[t + 1] = id.data[t + 2] = thick > 127 ? 26 + v * (229 / 255) : 0; id.data[t + 3] = 255; }
    x.putImageData(id, 0, 0); return c.toDataURL('image/webp', 0.86); }, [src, W, H, span, tall]);
  if (d) writeFileSync(`public/pictures/sand-${name}.webp`, Buffer.from(d.split(',')[1], 'base64')); }
await b.close();
