// Makes the desert behind the About page (public/pictures/sand-desert.webp) from desert.glsl.
// Run from the repo root: node tools/sculpt/desert.mjs [preview.png]  (a preview shows it under five suns)
// It covers x from -2.7 to 2.7 and y from -1 to 0.5, in units of half a screen's height, as ten grey panels, two across:
// which way the ground faces (x, z), how far off it is (0 is sky), then how high the land stands towards seven suns,
// from the left round the back to the right. See desert() in src/scripts/about.js.
import { readFileSync, writeFileSync } from 'node:fs'; import { chromium } from '@playwright/test';
const src = readFileSync('tools/sculpt/desert.glsl', 'utf8').trim(), W = 1440, H = 400, SPAN = [-2.7, -1, 2.7, 0.5], look = process.argv[2];
const b = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('console', (m) => console.log(m.text()));
const [bake, seen] = await p.evaluate(async ([src, W, H, SPAN, look]) => {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('webgl2', { antialias: false }), pr = g.createProgram(); g.getExtension('EXT_color_buffer_float'); g.getExtension('OES_texture_float_linear');
  for (const [t, s] of [[g.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}'], [g.FRAGMENT_SHADER, src]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) { console.log(g.getShaderInfoLog(x)); return []; } g.attachShader(pr, x); }
  g.linkProgram(pr); g.useProgram(pr); const U = (n) => g.getUniformLocation(pr, n); g.uniform4fv(U('uSpan'), SPAN); g.enable(g.SCISSOR_TEST);
  const sheet = (w, h) => { const t = g.createTexture(), f = g.createFramebuffer(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, w, h, 0, g.RGBA, g.FLOAT, null); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.LINEAR); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); return [t, f]; };
  // in strips, so no single draw is long enough for the driver to give up on
  const draw = (w, h) => { g.viewport(0, 0, w, h); g.uniform2f(U('uRes'), w, h); for (let x = 0; x < w; x += 80) { g.scissor(x, 0, 80, h); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); } };
  const [out, outF] = sheet(W, H), [land, landF] = sheet(4096, 4096); g.bindTexture(g.TEXTURE_2D, null); g.uniform1i(U('uPass'), 0); draw(4096, 4096);
  g.bindFramebuffer(g.FRAMEBUFFER, outF); g.bindTexture(g.TEXTURE_2D, land); g.uniform2f(U('uJit'), 0, 0);
  const read = () => { const a = new Float32Array(W * H * 4); g.readPixels(0, 0, W, H, g.RGBA, g.FLOAT, a); return a; }, panels = [];
  g.uniform1i(U('uPass'), 1); draw(W, H); const face = read(); for (const c of [0, 1, 2]) panels.push(Float32Array.from({ length: W * H }, (_, i) => face[i * 4 + c]));
  g.uniform1i(U('uPass'), 2); for (let k = 0; k < 7; k++) { g.uniform1f(U('uSun'), (k / 6) * Math.PI); draw(W, H); const a = read(); panels.push(Float32Array.from({ length: W * H }, (_, i) => a[i * 4] / 1.2)); }
  const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 5; const x = c.getContext('2d'), id = x.createImageData(W * 2, H * 5);
  panels.forEach((a, n) => { for (let y = 0; y < H; y++) for (let q = 0; q < W; q++) { const t = (((n >> 1) * H + y) * W * 2 + (n & 1) * W + q) * 4; id.data[t] = id.data[t + 1] = id.data[t + 2] = Math.max(0, Math.min(255, Math.round(a[(H - 1 - y) * W + q] * 255))); id.data[t + 3] = 255; } });
  x.putImageData(id, 0, 0); const file = c.toDataURL('image/webp', 0.9); if (!look) return [file];
  c.width = W; c.height = H * 5; const v = x.createImageData(W, H * 5);
  for (let n = 0; n < 5; n++) { const az = (n / 4) * Math.PI * 0.94 + 0.09, el = 0.24 + 0.20 * Math.sin(az), l = [-Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)], k = Math.min(5.999, (az / Math.PI) * 6), i0 = Math.floor(k);
    for (let y = 0; y < H; y++) for (let q = 0; q < W; q++) { const i = (H - 1 - y) * W + q, t = ((n * H + y) * W + q) * 4, far = panels[2][i]; let o = 0; if (far > 0) { const X = panels[0][i] * 2 - 1, Z = panels[1][i] * 2 - 1, Y = Math.sqrt(Math.max(0, 1 - X * X - Z * Z)), h = (panels[3 + i0][i] * (1 - k + i0) + panels[4 + i0][i] * (k - i0)) * 1.2, s = Math.max(0, Math.min(1, (el - h) / 0.06 + 0.5)); o = 26 + 225 * Math.min(1, 0.06 + 0.1 * Y + 1.05 * s * Math.max(0, X * l[0] + Y * l[1] + Z * l[2])); } v.data[t] = v.data[t + 1] = v.data[t + 2] = o; v.data[t + 3] = 255; } }
  x.putImageData(v, 0, 0); return [file, c.toDataURL('image/png')]; }, [src, W, H, SPAN, look]);
if (bake) writeFileSync('public/pictures/sand-desert.webp', Buffer.from(bake.split(',')[1], 'base64')); if (seen) writeFileSync(look, Buffer.from(seen.split(',')[1], 'base64'));
await b.close();
