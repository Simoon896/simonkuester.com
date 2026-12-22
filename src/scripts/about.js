import { Scene, FULL, clamp, smooth, openGL, program, loadRelief, ready } from './scene.js';
// The About page's desert: one place, made of grains of sand, that stays put the whole way down the page.
// Scrolling moves the sun across it, from low on the left, round behind the dunes, to low on the right.
const NIGHT = `precision highp float;
uniform vec2 uRes; uniform float uPx,uTime,uGrain,uSeed,uPaper,uSun; out vec4 o;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}
void main(){
  vec2 P=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uPx, p=(gl_FragCoord.xy-.5*uRes)/uRes.y;
  float weave=vn(P*vec2(.9,.22))*.5+vn(P*vec2(.22,.9))*.5, cl=fbm(p*1.7+vec2(uTime*.012,0.));
  vec2 at=vec2(-cos(uSun)*.52,-.22); float glow=exp(-dot(p*vec2(.62,1.)-at,p*vec2(.62,1.)-at)*2.4);
  vec3 night=mix(vec3(.052,.034,.026),vec3(.155,.088,.052),clamp(cl*1.1-.28+.42*glow,0.,1.))*(.86+.28*weave);
  vec3 day=mix(vec3(.880,.835,.765),vec3(.955,.928,.880),clamp(cl*1.2-.05+.25*glow,0.,1.))*(.975+.05*weave);
  vec3 c=mix(night,day,uPaper); vec2 gp=floor(gl_FragCoord.xy)+uSeed*vec2(37.,91.);
  float gn=(h1(gp)+h1(gp*1.7+5.)+h1(gp+91.7)-1.5)*.62+(vn(gp*.5)-.5)*.55; o=vec4(c+gn*uGrain*mix(.055,.060,uPaper),1.);
}`;
// Every grain knows which way its bit of ground faces and how high the land stands around it, so the sun can come from anywhere.
// Sand thins out behind the words, so they stay easy to read.
const LAND = `precision highp float;
layout(location=0) in vec2 aP; layout(location=1) in vec4 aFace; layout(location=2) in vec4 aR; layout(location=3) in vec4 aLeft; layout(location=4) in vec4 aRight; layout(location=5) in vec4 aFrom;
uniform vec4 uWords[2]; uniform vec3 uAt,uHome; uniform vec2 uView; uniform float uTime,uSize,uPaper,uSun,uHush,uCome; out float vL; out float vA;
float clearing(vec2 at){float c=1.; for(int i=0;i<2;i++){vec2 e=max(abs(at-uWords[i].xy)-uWords[i].zw,0.); c*=mix(uHush,1.,smoothstep(0.,.42,length(e)));} return c;}
void main(){
  vec2 p=aP*uAt.z+uAt.xy; float far=aFace.z,air=1.;
  // light: how squarely the sun meets the ground here, unless the land in between is higher than the sun
  float high=.23+.21*sin(uSun); vec3 sun=vec3(-cos(uSun)*cos(high),sin(high),sin(uSun)*cos(high)); vec2 n=aFace.xy*2.-1.; float up=sqrt(max(0.,1.-dot(n,n)));
  float at=clamp(uSun/3.14159*6.,0.,5.999); int k=int(at); float tops[7]=float[7](aLeft.x,aLeft.y,aLeft.z,aLeft.w,aRight.x,aRight.y,aRight.z);
  float lit=smoothstep(-.035,.035,high-1.2*mix(tops[k],tops[k+1],fract(at))),l=.05+.09*up+1.02*lit*max(0.,dot(vec3(n.x,up,n.y),sun));
  l=mix(l,.30+.28*l,smoothstep(.30,.95,far)); vL=l+(aR.z-.5)*.17; air*=mix(mix(.62,.92,uPaper),1.,smoothstep(.10,.34,l)); vL=mix(vL,.12+.88*vL,uPaper);
  // a little sand is always blowing off the crests
  if(aFace.w>.5){float d=fract(uTime*(.045+.03*aR.y)+aR.x); p+=vec2(d*(.10+.34*aR.y),d*(.02+.09*aR.w*aR.w)+.012*sin(d*9.+aR.z*6.))*uAt.z; air=.62*sin(3.14159*d)*(1.-.5*d); vL=max(vL,.55);}
  // arriving from Home, each grain starts on its fingerprint and falls into place here
  if(uCome<1.){float m=smoothstep(0.,1.,clamp(uCome*1.6-aR.x*.6,0.,1.)),arc=sin(3.14159*m); vec2 k=p*1.5+aR.xy*.7,swirl=vec2(sin(k.y*2.1+aR.z*2.)+.5*sin(k.y*4.3-k.x*2.),cos(k.x*1.9+aR.y*2.)); p=mix(aFrom.xy*uHome.z+uHome.xy,p,m)+arc*swirl*(.07+.10*aR.y); vL=mix(aFrom.w,vL,m);}
  gl_Position=vec4(p.x/uView.x,p.y,0.,1.); gl_PointSize=max(1.,uSize*(.66+.66*aR.y*aR.y)*(1.12-.42*smoothstep(.06,.6,far))); vA=air*uView.y*clearing(p);
}`;
const GRAIN = `precision highp float; in float vL; in float vA; uniform float uPaper; out vec4 o;
void main(){vec2 q=gl_PointCoord-.5; float a=smoothstep(.5,.30,length(q))*vA; float l=clamp(vL,0.,1.);
  vec3 n=l<.5?mix(vec3(.215,.120,.070),vec3(.700,.430,.225),l*2.):mix(vec3(.700,.430,.225),vec3(1.,.870,.650),l*2.-1.);
  vec3 d=l<.5?mix(vec3(.385,.190,.085),vec3(.655,.385,.190),l*2.):mix(vec3(.655,.385,.190),vec3(.850,.630,.385),l*2.-1.);
  o=vec4(mix(n,d,uPaper),a);}`;
const GRAINS = 420000, SPRAY = 7000; // grains lying on the ground, and grains blowing off the crests
const rnd = (() => { let s = 20261221; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();

const picture = '/pictures/sand-desert.webp', SPAN = { x: 5.4, top: 0.5, y: 1.5 };
let seeds, desert, print;
// Laying this much sand takes over a tenth of a second, so it's done in short turns and nothing on the page stutters meanwhile.
let since = 0; const turn = async () => { if (performance.now() - since > 6) { await new Promise((r) => setTimeout(r)); since = performance.now(); } };
const random = () => { if (!seeds) { seeds = new Uint8Array((GRAINS + SPRAY) * 4); for (let i = 0; i < seeds.length; i++) seeds[i] = rnd() * 256; } return seeds; };
// The desert was modelled beforehand (tools/sculpt/desert.mjs): ten grey panels, two across. Which way the ground faces (x, z),
// how far off it is (0 is sky), then how high the land stands towards seven suns. The grains lie evenly over it.
async function lay(im) {
  const W = im.width / 2, H = im.height / 5, c = document.createElement('canvas'), rows = []; c.width = im.width; c.height = H; const x = c.getContext('2d', { willReadFrequently: true });
  for (let n = 0; n < 5; n++) { await turn(); x.drawImage(im, 0, -n * H); rows.push(x.getImageData(0, 0, im.width, H).data); }
  const v = (n, i, j) => rows[n >> 1][(j * W * 2 + (n & 1) * W + i) * 4];
  const at = new Float32Array((GRAINS + SPRAY) * 2), ground = new Uint8Array((GRAINS + SPRAY) * 12), crests = [];
  for (let i = 0; i < W; i++) { if (i % 32 === 0) await turn(); for (let j = 3; j < H - 40; j++) { const f = v(2, i, j), over = v(2, i, j - 2); if (f > 12 && f < 105 && (over < 6 || over > f * 1.25)) crests.push(i, j); } }
  for (let g = 0; g < GRAINS + SPRAY; ) {
    if (g % 2048 === 0) await turn();
    let px = rnd() * W, py = rnd() * H; const blown = g >= GRAINS; if (blown) { const k = (rnd() * crests.length / 2 | 0) * 2; px = crests[k] + rnd(); py = crests[k + 1] + rnd(); }
    const i = px | 0, j = py | 0; if (v(2, i, j) < 6) continue;
    at[g * 2] = (px / W - 0.5) * SPAN.x; at[g * 2 + 1] = SPAN.top - (py / H) * SPAN.y; const o = g * 12;
    ground[o] = v(0, i, j); ground[o + 1] = v(1, i, j); ground[o + 2] = v(2, i, j); ground[o + 3] = blown ? 255 : 0; for (let n = 0; n < 7; n++) ground[o + 4 + n] = v(3 + n, i, j);
    g++;
  }
  return { at, ground };
}
// The homepage fingerprint, read from the same relief: grains lie along its ridges.
async function trace(im) {
  const S = 520, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true });
  x.translate(S / 2, S / 2); x.rotate(-0.16); x.drawImage(im, im.width * 0.22, im.height * 0.16, im.width * 0.56, im.height * 0.68, -S * 0.40, -S * 0.49, S * 0.80, S * 0.98);
  const d = x.getImageData(0, 0, S, S).data, sum = new Float32Array(S * S + 1), light = new Float32Array(S * S), out = new Float32Array(GRAINS * 4);
  for (let i = 0; i < S * S; i++) { if (i % 16384 === 0) await turn(); const u = (i % S - S / 2) / (S * 0.385), w = (Math.floor(i / S) - S / 2) / (S * 0.485), r = Math.pow(Math.abs(u), 2.3) + Math.pow(Math.abs(w), 2.3), h = d[i * 4 + 2] / 255; light[i] = clamp(0.57 - (d[i * 4] / 255 - 0.5) - (d[i * 4 + 1] / 255 - 0.5) * 0.83 - u * 0.15 - w * 0.13); sum[i + 1] = sum[i] + (d[i * 4 + 3] && h > 0.40 && r < 1 ? Math.min(1, (h - 0.40) * 5) * Math.min(1, (1 - r) * 5) * (0.35 + 0.65 * light[i]) : 0); }
  for (let n = 0; n < GRAINS; n++) { if (n % 4096 === 0) await turn(); const r = rnd() * sum[S * S]; let a = 0, b = S * S; while (a < b - 1) { const m = (a + b) >> 1; if (sum[m] <= r) a = m; else b = m; } out[n * 4] = ((a % S + rnd()) / S) * 2 - 1; out[n * 4 + 1] = 1 - ((Math.floor(a / S) + rnd()) / S) * 2; out[n * 4 + 3] = light[a]; }
  return out;
}
/** Loads and lays the sand once, then keeps it, so coming to this page starts at once. `from` is Home's fingerprint relief, when coming from there. */
export async function sand(from) {
  random(); if (from) await (print ??= trace(from));
  return (desert ??= (async () => lay(ready(picture) ?? await loadRelief(picture)))().catch((e) => { desert = undefined; throw e; }));
}

const HUSH = 0.12, DAWN = 0.32, DUSK = 2.82; // how much sand is left behind the words; where the sun starts and ends (0 is due left, pi due right)
// Arriving from Home, the grains start out lying where its fingerprint was (x, y, size).
const HOME = [0, -2.55, 2.3], GATHER = 2200;

export class About extends Scene {
  static programs = [[FULL, NIGHT], [LAND, GRAIN]];
  arriveFromHome() { if (!this.mq.matches && window.scrollY < 10 && print) this.arriving = true; }
  mount() {
    this.now_ = null;
    this.on(window, 'scroll', () => { this.follow(); this.kick(); }, { passive: true });
    const size = () => { this.measure(); this.follow(); this.kick(); };
    this.watch(new ResizeObserver(size), this.el.stage); this.on(window, 'resize', size);
    size(); this.start();
  }
  measure() {
    const { stage, cv } = this.el, top = stage.getBoundingClientRect().top; this.V = cv.clientHeight || window.innerHeight; this.W = cv.clientWidth || window.innerWidth;
    this.tall = window.matchMedia('(max-width: 1000px), (max-aspect-ratio: 102/100)').matches; // as in scenes.css
    this.parts = [...stage.querySelectorAll('[data-part]')].map((e) => {
      const r = e.getBoundingClientRect(), words = e.querySelector('[data-words]'), t = words.getBoundingClientRect(), y = r.top - top, mid = y + r.height / 2;
      return { words, mid, cx: t.left + t.width / 2, wide: t.width / 2, reads: t.top - top + t.height / 2, half: t.height / 2 };
    });
  }
  // How far down the page this is, in chapters. The sun follows it.
  // The words keep moving with the page the whole way down.
  follow() {
    const y = -this.el.stage.getBoundingClientRect().top, V = this.V, P = this.parts, eye = y + V / 2;
    let at = 0; for (let i = 0; i < P.length - 1; i++) if (eye > P[i].mid) at = i + clamp((eye - P[i].mid) / (P[i + 1].mid - P[i].mid));
    this.goal = at; this.eye = eye;
    P.forEach((p) => { p.words.style.opacity = Math.min(clamp((0.55 - (p.reads - eye - p.half) / V) * 6), clamp((p.reads + p.half - y - 70) / 50)).toFixed(3); }); // words fade as they reach the bottom of the screen, or the menu
    this.el.menu.dataset.docked = y > 60 ? 'yes' : 'no';
  }

  async start() {
    try {
      const g = (this.g = this.gl = openGL(this.el.cv)); this.night = program(g, FULL, NIGHT); this.land = program(g, LAND, GRAIN); this.none = g.createVertexArray(); this.kick();
      let laid; try { laid = await sand(); } catch (e) { return; } // without its picture the page is a plain night sky
      await Promise.resolve(); // arriveFromHome() is called right after mount, and has to come first
      const start = this.arriving && await print; if (this.dead) return; this.vao = g.createVertexArray(); g.bindVertexArray(this.vao);
      const load = (a) => { g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, a, g.STATIC_DRAW); }, read = (at, n, type, stride, from) => { g.enableVertexAttribArray(at); g.vertexAttribPointer(at, n, type, type !== g.FLOAT, stride, from); };
      load(laid.at); read(0, 2, g.FLOAT, 0, 0); load(random()); read(2, 4, g.UNSIGNED_BYTE, 0, 0); load(laid.ground); read(1, 4, g.UNSIGNED_BYTE, 12, 0); read(3, 4, g.UNSIGNED_BYTE, 12, 4); read(4, 4, g.UNSIGNED_BYTE, 12, 8);
      if (this.arriving) { load(start); read(5, 4, g.FLOAT, 0, 0); this.el.stage.dataset.from = 'print'; }
      this.born = document.timeline.currentTime ?? performance.now(); this.kick();
    } catch (e) { this.fail(e); }
  }
  draw(w, h, px, t, shown, come) {
    const { g, tall } = this, { p, u } = this.land, V = this.V / 2, last = this.parts.length - 1, i = Math.min(last, Math.floor(this.now_ + 1e-4)), box = (q) => [(q.cx - this.W / 2) / V, (this.eye - q.reads) / V, q.wide / V, q.half / V];
    // it always reaches the bottom and both sides of the screen; on an upright phone it's the part around the great dune
    const close = w < h, k = close ? Math.max(0.78, (w / h) * 0.95) : Math.max(1, (w / h + 0.02) / 2.7);
    g.useProgram(p); g.bindVertexArray(this.vao); g.enable(g.BLEND); g.blendFuncSeparate(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE);
    g.uniform4fv(u('uWords[0]'), new Float32Array([...box(this.parts[i]), ...box(this.parts[Math.min(i + 1, last)])])); g.uniform3f(u('uAt'), close ? -0.22 * k : 0, k - 1, k); g.uniform3f(u('uHome'), ...HOME); g.uniform2f(u('uView'), w / h, shown);
    g.uniform1f(u('uTime'), t); g.uniform1f(u('uPaper'), this.paper); g.uniform1f(u('uSun'), this.sun()); g.uniform1f(u('uHush'), HUSH); g.uniform1f(u('uCome'), come); g.uniform1f(u('uSize'), clamp((h / px / 900) * 2.1, 1.5, 4) * px * (tall ? 0.86 : 1));
    const n = Math.round(GRAINS * this.scale); g.drawArrays(g.POINTS, 0, n); if (come >= 1) g.drawArrays(g.POINTS, GRAINS, SPRAY); g.disable(g.BLEND);
  }
  sun() { return DAWN + (DUSK - DAWN) * clamp(this.now_ / (this.parts.length - 1)); }
  frame(now) {
    const { g } = this, cv = this.el.cv, still = this.mq.matches, W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000); this.last = now; this.t0 ??= now; const t = still ? 4 : (now - this.t0) / 1000 + 3;
    this.paper += ((this.isLight() ? 1 : 0) - this.paper) * (still ? 1 : 1 - Math.exp(-dt * 5));
    this.now_ = this.now_ === null || still ? this.goal ?? 0 : this.now_ + ((this.goal ?? 0) - this.now_) * (1 - Math.exp(-dt * 7));
    this.pace(dt, !still && t > 5, 0.85, 0.6);
    const px = Math.min(window.devicePixelRatio || 1, 2) * this.scale, w = Math.round(W * px), h = Math.round(H * px); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    g.viewport(0, 0, w, h); { const { p, u } = this.night; g.useProgram(p); g.bindVertexArray(this.none); g.uniform2f(u('uRes'), w, h); g.uniform1f(u('uPx'), px); g.uniform1f(u('uTime'), t); g.uniform1f(u('uSun'), this.sun()); g.uniform1f(u('uPaper'), this.paper); g.uniform1f(u('uGrain'), this.grain); g.uniform1f(u('uSeed'), still ? 3 : Math.floor(now / 70) % 97); g.drawArrays(g.TRIANGLES, 0, 3); }
    if (this.vao) {
      const k = this.arriving ? clamp((now - this.born) / GATHER) : 1; this.draw(w, h, px, t, still ? 1 : smooth(this.arriving ? k * 5 : (now - this.born) / 1400), k); if (k >= 1) this.arriving = false;
    }
    if (!still) this.kick();
  }
}
