// Makes the carved About pictures (public/pictures/sand-*.webp) from the shapes in shader.glsl.
// Red is the light, green how near, blue how thickly the grains lie. Run from the repo root:
//   node tools/sculpt/render.mjs [hourglass] [sieve] [prints] [hook] [cup]
import { readFileSync, writeFileSync } from 'node:fs'; import { chromium } from '@playwright/test';
const KINDS = { hourglass: 1, sieve: 2, prints: 3, hook: 4, cup: 5 }, S = 560, want = process.argv.slice(2);
const src = readFileSync('tools/sculpt/shader.glsl', 'utf8').trim(), relief = readFileSync('public/pictures/fingerprint-relief.webp').toString('base64');
const b = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('console', (m) => console.log(m.text()));
for (const [name, kind] of Object.entries(KINDS)) { if (want.length && !want.includes(name)) continue;
  const d = await p.evaluate(async ([src, relief, kind, S]) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false }); const pr = g.createProgram();
    for (const [t, s] of [[g.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}'], [g.FRAGMENT_SHADER, src]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) { console.log(g.getShaderInfoLog(x)); return ''; } g.attachShader(pr, x); }
    g.linkProgram(pr); g.useProgram(pr); const U = (n) => g.getUniformLocation(pr, n);
    const im = await createImageBitmap(await (await fetch('data:image/webp;base64,' + relief)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    g.uniform2f(U('uRes'), S, S); g.uniform1i(U('uKind'), kind); const sum = new Float32Array(S * S * 4), px = new Uint8Array(S * S * 4), mid = new Uint8Array(S * S * 4), A = 3;
    for (let i = 0; i < A * A; i++) { g.uniform2f(U('uJit'), ((i % A) - 1) / A, (Math.floor(i / A) - 1) / A); g.drawArrays(g.TRIANGLES, 0, 3); g.readPixels(0, 0, S, S, g.RGBA, g.UNSIGNED_BYTE, px); if (i === 4) mid.set(px); for (let k = 0; k < S * S; k++) { const w = px[k * 4 + 2]; sum[k * 4] += px[k * 4] * w; sum[k * 4 + 1] += px[k * 4 + 1] * w; sum[k * 4 + 2] += w; } }
    const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), id = x.createImageData(S, S);
    for (let y = 0; y < S; y++) for (let q = 0; q < S; q++) { const k = y * S + q, t = ((S - 1 - y) * S + q) * 4, w = sum[k * 4 + 2]; id.data[t] = w ? sum[k * 4] / w : 0; id.data[t + 1] = w ? sum[k * 4 + 1] / w : 128; id.data[t + 2] = w / (A * A); id.data[t + 3] = 255; }
    x.putImageData(id, 0, 0); return c.toDataURL('image/webp', 0.86); }, [src, relief, kind, S]);
  if (d) writeFileSync(`public/pictures/sand-${name}.webp`, Buffer.from(d.split(',')[1], 'base64')); }
await b.close();
