import { Scene, FULL, clamp, smooth, openGL, program, loadRelief, ready } from './scene.js';
// The About story, told in sand: a desert that runs under the whole page, and the big things that stand in it.
// The same grains make every picture and blow over the dunes from one to the next as you scroll.
const NIGHT = `precision highp float;
uniform vec2 uRes; uniform float uPx,uTime,uGrain,uSeed,uPaper,uY; out vec4 o;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}
void main(){
  vec2 P=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uPx, p=(gl_FragCoord.xy-.5*uRes)/uRes.y;
  float weave=vn(P*vec2(.9,.22))*.5+vn(P*vec2(.22,.9))*.5, cl=fbm(p*1.7+vec2(uTime*.012,uY*.25));
  float glow=exp(-dot(p*vec2(.62,1.)-vec2(.0,-.30),p*vec2(.62,1.)-vec2(.0,-.30))*2.4);
  vec3 night=mix(vec3(.052,.034,.026),vec3(.155,.088,.052),clamp(cl*1.1-.28+.42*glow,0.,1.))*(.86+.28*weave);
  vec3 day=mix(vec3(.880,.835,.765),vec3(.955,.928,.880),clamp(cl*1.2-.05+.25*glow,0.,1.))*(.975+.05*weave);
  vec3 c=mix(night,day,uPaper); vec2 gp=floor(gl_FragCoord.xy)+uSeed*vec2(37.,91.);
  float gn=(h1(gp)+h1(gp*1.7+5.)+h1(gp+91.7)-1.5)*.62+(vn(gp*.5)-.5)*.55; o=vec4(c+gn*uGrain*mix(.055,.060,uPaper),1.);
}`;
// Both kinds of grain use these. Sand thins out behind the words, so they stay easy to read.
const SHARED = `float line(float x){return .030*sin(x*4.3+1.)+.016*sin(x*17.);} // the uneven line a picture is buried along
uniform vec4 uWords[2]; uniform float uHush;
float clearing(vec2 at){float c=1.; for(int i=0;i<2;i++){vec2 e=max(abs(at-uWords[i].xy)-uWords[i].zw,0.); c*=mix(uHush,1.,smoothstep(0.,.42,length(e)));} return c;}`;
const GRAINS = `precision highp float;
layout(location=0) in vec4 aA; layout(location=1) in vec4 aB; layout(location=2) in vec4 aR;
uniform vec3 uA,uB; uniform vec2 uTurn,uView; uniform float uMix,uStir,uSweep,uTime,uSize,uThin,uLow; uniform vec2 uFeet; out float vL; out float vA;
${SHARED}
// a brightness above 2 marks a falling grain, whose z is how far it falls
vec3 place(vec4 a,vec3 at,float turn){float falls=step(1.5,a.w); a.y-=falls*a.z*pow(fract(uTime*.38+aR.x),1.5); a.z*=1.-falls; float c=cos(turn),s=sin(turn); vec3 q=vec3(a.x*c+a.z*s,a.y,-a.x*s+a.z*c); float k=1./(1.-clamp(q.z*at.z,-1.6,1.6)*.24); return vec3(q.xy*at.z*k+at.xy,q.z*at.z);}
void main(){
  float wait=mix(aR.x,clamp(aA.x*.5+.5,0.,1.),uSweep); float m=smoothstep(0.,1.,clamp(uMix*1.75-wait*.75,0.,1.));
  vec3 a=place(aA,uA,uTurn.x),b=place(aB,uB,uTurn.y),p=mix(a,b,m); float arc=sin(3.14159*m)*uStir;
  vec2 k=p.xy*1.5+aR.xy*.7; vec2 swirl=vec2(sin(k.y*2.1+uTime*.35+aR.z*2.)+.5*sin(k.y*4.3-k.x*2.),cos(k.x*1.9-uTime*.28+aR.y*2.)+.5*cos(k.x*3.7+k.y*2.6));
  // they are blown low over the dunes: broad swirls first, then their own small paths
  p.xy+=arc*(swirl*(.16+.22*aR.y)+vec2(.34*aR.z,.16+.22*aR.w)); p.y=mix(p.y,uLow+.30*aR.y*aR.y+.10*swirl.y,arc*.80); p.z+=arc*(aR.z-.5)*1.4;
  // at rest, a slow breath
  p.xy+=.0035*vec2(sin(uTime*.9+aR.x*40.),cos(uTime*.8+aR.y*40.)); float drift=step(.965,aR.w); float d=fract(uTime*.035+aR.x); p.xy+=drift*vec2(d*.75,.10*sin(d*6.+aR.y*6.)+d*.16)*(1.-arc);
  float la=aA.w>1.5?aA.w-2.:aA.w,lb=aB.w>1.5?aB.w-2.:aB.w; vL=mix(la,lb,m);
  float w=1./(1.-clamp(p.z,-1.6,1.6)*.24); gl_Position=vec4(p.x/uView.x,p.y,0.,1.);
  // what is below its foot is buried, along an uneven line
  float rough=line(p.x)+.022*aR.w-.011; float bare=mix(mix(smoothstep(-.02,.02,a.y-uFeet.x-rough),1.,smoothstep(0.,.3,m)),mix(1.,smoothstep(-.02,.02,b.y-uFeet.y-rough),smoothstep(.7,1.,m)),step(.5,m));
  gl_PointSize=max(1.,uSize*(.62+.85*aR.y*aR.y)*w);
  vA=mix(1.,.75*sin(3.14159*d),drift)*uView.y*(1.-uThin*arc)*bare*clearing(p.xy);
}`;
// The desert. Where a picture stands, the dunes behind it are hidden, and its shadow falls over them, to the right and away.
const LAND = `precision highp float;
layout(location=0) in vec3 aA; layout(location=2) in vec4 aR;
uniform vec3 uAt,uA,uB; uniform vec2 uView,uFeet,uThere; uniform float uTime,uSize,uEnd,uPaper; uniform sampler2D uShapeA,uShapeB; out float vL; out float vA;
${SHARED}
vec2 shape(sampler2D s,vec3 at,float foot,vec2 p){float up=(p.y-foot)/.30; float solid=smoothstep(-.012,.012,p.y-foot-line(p.x))*smoothstep(.30,.62,textureLod(s,(p-at.xy)/at.z*.4+.5,0.).r); float dark=up>0.?textureLod(s,(vec2(p.x-up*1.7,foot+up)-at.xy)/at.z*.4+.5,1.).r*(1.-.6*smoothstep(.1,1.2,up)):0.; return vec2(solid,dark);}
void main(){
  float drift=step(.975,aR.w),d=fract(uTime*.03+aR.x); vec2 p=aA.xy*uAt.z+uAt.xy; p+=drift*vec2(d*.5,.05*sin(d*6.+aR.y*6.)+d*.07);
  vec2 a=shape(uShapeA,uA,uFeet.x,p)*uThere.x,b=shape(uShapeB,uB,uFeet.y,p)*uThere.y; float solid=max(a.x,b.x),dark=max(a.y,b.y);
  vL=aA.z*(1.-.80*dark); vL=mix(vL,.30+.70*vL,uPaper); gl_Position=vec4(p/uView.x*vec2(1.,uView.x),0.,1.); gl_PointSize=max(1.,uSize*(.70+.72*aR.y*aR.y));
  vA=mix(1.,.75*sin(3.14159*d),drift)*uView.y*(1.-solid)*(1.-.45*dark)*mix(1.,smoothstep(-1.,-.72,aA.y),uEnd)*clearing(p);
}`;
const GRAIN = `precision highp float; in float vL; in float vA; uniform float uPaper; out vec4 o;
void main(){vec2 q=gl_PointCoord-.5; float a=smoothstep(.5,.30,length(q))*vA; float l=clamp(vL,0.,1.);
  vec3 n=l<.5?mix(vec3(.215,.120,.070),vec3(.700,.430,.225),l*2.):mix(vec3(.700,.430,.225),vec3(1.,.870,.650),l*2.-1.);
  vec3 d=l<.5?mix(vec3(.165,.085,.045),vec3(.560,.315,.150),l*2.):mix(vec3(.560,.315,.150),vec3(.800,.560,.315),l*2.-1.);
  o=vec4(mix(n,d,uPaper),a);}`;
// ---- Sand: every picture on this page is the same grains, moved. ----
const N = 140000, DUNES = 210000;
const rnd = (() => { let s = 20261221; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
// Turn a drawing into grains. Grey level = how brightly a grain is lit, alpha = how thickly they lie.
function pour(draw, depth = 0.22) {
  const S = 520, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); draw(x, S);
  return settle(x.getImageData(0, 0, S, S).data, S, depth);
}
// A carved picture was modelled and lit beforehand: red is the light on it, green how near it is, blue how thickly the grains lie.
const carved = (im) => {
  const S = 560, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, S, S);
  const d = x.getImageData(0, 0, S, S).data, near = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) { near[i] = d[i * 4 + 1] / 255 - 0.5; d[i * 4 + 3] = d[i * 4 + 2] < 10 ? 0 : d[i * 4 + 2]; }
  return settle(d, S, 0.02, near);
};
function settle(d, S, depth, near) {
  const w = new Float32Array(S * S + 1), out = new Float32Array(N * 4); let sum = 0;
  for (let i = 0; i < S * S; i++) { sum += (d[i * 4 + 3] / 255) * (0.35 + (0.65 * d[i * 4]) / 255); w[i + 1] = sum; }
  for (let n = 0; n < N; n++) {
    const r = ((n + rnd()) / N) * sum; let a = 0, b = S * S; while (a < b - 1) { const m = (a + b) >> 1; if (w[m] <= r) a = m; else b = m; }
    const px = a % S, py = Math.floor(a / S), l = d[a * 4] / 255;
    const loose = rnd() < 0.09 ? Math.pow(rnd(), 2) * 0.16 : 0.004, th = rnd() * 6.283; // a few grains never quite settle
    out[n * 4] = ((px + rnd()) / S) * 2 - 1 + Math.cos(th) * loose; out[n * 4 + 1] = 1 - ((py + rnd()) / S) * 2 + Math.sin(th) * loose; out[n * 4 + 2] = (rnd() - 0.5) * depth * 0.35 + (near ? near[a] * 0.9 : (l - 0.5) * depth); out[n * 4 + 3] = Math.min(1, Math.max(0, l + (rnd() - 0.5) * 0.16));
  }
  return shuffle(out);
}
function shuffle(a) { for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); for (let k = 0; k < 4; k++) { const t = a[i * 4 + k]; a[i * 4 + k] = a[j * 4 + k]; a[j * 4 + k] = t; } } return a; }
const lerp = (a, b, m) => a + (b - a) * m;
const grey = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
const fade = (x, x0, y0, x1, y1, ...st) => { const g = x.createLinearGradient(x0, y0, x1, y1); st.forEach(([p, v, a]) => g.addColorStop(p, grey(v, a))); return g; };
const poly = (x, pts, fill) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fillStyle = fill; x.fill(); };
const disc = (x, a, b, rx, ry, fill) => { x.beginPath(); x.ellipse(a, b, rx, ry, 0, 0, 7); x.fillStyle = fill; x.fill(); };

const falling = (a, every, grain) => { for (let i = 0; i < N; i += every) { const [x, y, far, light] = grain(); a.set([x, y, far, 2 + light], i * 4); } return a; };
const CARVED = ['hook', 'hourglass', 'sieve', 'prints', 'steps', 'cup'], picture = (form) => `/pictures/sand-${form}.webp`;
const FORMS = {
  ...Object.fromEntries(CARVED.map((form) => [form, carved])),
  // a thin stream runs through the hourglass, and what passes the sieve rains down on the heap
  hourglass: (im) => falling(carved(im), 90, () => [(rnd() - 0.5) * 0.016, 0.02, 0.27, 0.95]),
  sieve: (im) => falling(carved(im), 34, () => { const x = (rnd() + rnd() + rnd() - 1.5) * 0.36; return [x, -0.13 + 0.26 * x * x, 0.30 + rnd() * 0.24, 0.62 + rnd() * 0.3]; }),
  cap: () => pour((x) => {
    x.beginPath(); x.moveTo(140, 262); x.lineTo(140, 352); x.bezierCurveTo(170, 412, 350, 412, 380, 352); x.lineTo(380, 262); x.closePath(); x.fillStyle = fade(x, 140, 0, 380, 0, [0, 150], [0.35, 95], [1, 25]); x.fill();
    poly(x, [[260, 122], [492, 222], [260, 322], [28, 222]], fade(x, 60, 150, 440, 300, [0, 255], [0.55, 175], [1, 95]));
    poly(x, [[28, 222], [260, 322], [260, 338], [28, 238]], grey(120)); poly(x, [[492, 222], [260, 322], [260, 338], [492, 238]], grey(40));
    disc(x, 260, 222, 13, 7, grey(255)); x.lineWidth = 7; x.strokeStyle = grey(255); x.beginPath(); x.moveTo(260, 222); x.quadraticCurveTo(360, 240, 424, 268); x.lineTo(424, 356); x.stroke();
    poly(x, [[412, 352], [436, 352], [446, 432], [402, 432]], fade(x, 402, 0, 446, 0, [0, 255], [1, 130]));
  }, 0.30),
  dunes: () => {
    const a = new Float32Array(N * 4), crest = (x, z) => { const u = x * 1.15 + Math.sin(z * 1.9) * 0.7 + z * 0.8, k = u - Math.floor(u), r = k < 0.68 ? k / 0.68 : (1 - k) / 0.32; return [Math.pow(r, 1.25) * (0.20 + 0.10 * Math.sin(z * 2.3 + x)), k < 0.68 ? 1 : 0]; };
    for (let i = 0; i < N; i++) { const z = Math.pow(rnd(), 1.25) * 3.4, x = (rnd() * 2 - 1) * (2.3 + z * 0.9), [h, lit] = crest(x * 0.8, z), e = 1 / (1 + z * 0.62); a[i * 4] = x * e * 1.15; a[i * 4 + 1] = (-1.12 + h * 1.5) * e + 0.10; a[i * 4 + 2] = -0.1; a[i * 4 + 3] = Math.min(1, Math.max(0, (lit ? 0.46 + h * 2.0 : 0.09 + h * 0.3) + 0.10 * Math.sin(x * 46 + z * 60 + h * 40) * lit - z * 0.05 + (rnd() - 0.5) * 0.12)); }
    return shuffle(a);
  },
  // The homepage fingerprint, read from the same relief: grains lie along the ridges.
  print: (im) => pour((x, S) => {
    x.save(); x.translate(S / 2, S / 2); x.rotate(-0.16); x.drawImage(im, im.width * 0.22, im.height * 0.16, im.width * 0.56, im.height * 0.68, -S * 0.40, -S * 0.49, S * 0.80, S * 0.98); x.restore();
    const m = x.getImageData(0, 0, S, S), d = m.data;
    for (let i = 0; i < S * S; i++) { const a = i % S, b = Math.floor(i / S), u = (a - S / 2) / (S * 0.385), v = (b - S / 2) / (S * 0.485), r = Math.pow(Math.abs(u), 2.3) + Math.pow(Math.abs(v), 2.3), h = d[i * 4 + 2] / 255, lit = 0.62 - (d[i * 4] / 255 - 0.5) * 1.1 - (d[i * 4 + 1] / 255 - 0.5) * 0.9 - (u * 0.16 + v * 0.14); d[i * 4] = Math.max(0, Math.min(255, lit * 235)); d[i * 4 + 3] = d[i * 4 + 3] && h > 0.40 && r < 1 ? 255 * Math.min(1, (h - 0.40) * 5) * Math.min(1, (1 - r) * 5) : 0; }
    x.putImageData(m, 0, 0);
  }, 0.20),
};

// The desert was modelled and lit beforehand too, from x -2.7 to 2.7 and y -1 to 0. Its grains lie evenly; only the light on them differs.
function desert(im) {
  const { width: W, height: H } = im, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, W, H).data, a = new Float32Array(DUNES * 3);
  for (let i = 0; i < DUNES; ) { const px = rnd() * W, py = rnd() * H, v = d[((py | 0) * W + (px | 0)) * 4]; if (v < 20) continue; a[i * 3] = (px / W) * 5.4 - 2.7; a[i * 3 + 1] = -py / H; a[i * 3 + 2] = clamp((v - 26) / 229 + (rnd() - 0.5) * 0.16); i++; }
  return a;
}
// The outline of a picture, for what it hides and the shadow it throws: 128 x 128, from its own grains.
function outline(a, turn, size) {
  const S = 128, n = new Float32Array(S * S), out = new Uint8Array(S * S);
  for (let i = 0; i < N; i++) { if (a[i * 4 + 3] > 1.5) continue; const [c, e, X, Z] = [Math.cos(turn), Math.sin(turn), a[i * 4], a[i * 4 + 2]], k = 1 / (1 - (Z * c - X * e) * size * 0.24), x = Math.round(((X * c + Z * e) * k * 0.4 + 0.5) * S - 0.5), y = Math.round((a[i * 4 + 1] * k * 0.4 + 0.5) * S - 0.5); if (x > 0 && y > 0 && x < S - 1 && y < S - 1) n[y * S + x]++; }
  const full = (N / (S * S)) * 3; for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) { let v = 0; for (let k = -1; k < 2; k++) for (let l = -1; l < 2; l++) v += n[(y + k) * S + x + l] * (k || l ? 0.6 : 1.4); out[y * S + x] = Math.min(255, (v / 6.2 / full) * 255); }
  return out;
}

// The story, in order: which picture, how big it may get, how wide it is, where it is buried up to (all in its own units, -1 to 1),
// how big it is on a phone, and how far it turns. Beside the words it takes the room there is. The ground is at GROUND, unless it has its own.
// On a phone: `low` is where it is buried instead, `up` how far its middle is above its own zero, `fine` makes the grains smaller.
const GROUND = -0.80, HUSH = 0.14; // HUSH: how much sand is left behind the words
const STORY = [
  { form: 'print', size: 1.20, half: 0.80, foot: -0.46, low: -0.36, tall: 0.62, up: 0.28, fine: 0.72, turn: -0.16 },
  { form: 'hook', size: 1.06, half: 0.66, foot: -0.80, tall: 0.46, turn: 0 },
  { form: 'cap', size: 1.32, half: 0.92, foot: -0.54, tall: 0.46, turn: -0.06 },
  { form: 'hourglass', size: 1.03, half: 0.56, foot: -0.74, tall: 0.44, turn: 0 },
  { form: 'sieve', size: 1.02, half: 0.86, foot: -0.86, tall: 0.44, turn: 0 },
  { form: 'prints', size: 1.36, half: 1.04, foot: -0.52, tall: 0.46, turn: 0 },
  { form: 'steps', size: 1.52, half: 0.84, foot: -0.22, tall: 0.62, up: 0.22, ground: -0.52, turn: 0 },
  { form: 'cup', size: 1.03, half: 0.60, foot: -0.78, tall: 0.44, turn: 0 },
  { form: 'dunes', size: 1, tall: 0.9, turn: 0 },
], LAST = STORY.length - 1;

// Poured once, then kept, so coming back to this page (or arriving from Home) starts at once.
const poured = new Map();
export const sand = (form, im) => { seeds(); if (!poured.has(form)) poured.set(form, FORMS[form](im)); return poured.get(form); };
let grains;
const seeds = () => { if (!grains) { grains = new Float32Array(Math.max(N, DUNES) * 4); for (let i = 0; i < grains.length; i++) grains[i] = rnd(); } return grains; };
// Arriving from Home, the grains start out lying where its fingerprint was (x, y, size) and gather into this page's own.
const HOME = [0, -2.55, 2.3], GATHER = 1900;

export class About extends Scene {
  static programs = [[FULL, NIGHT], [GRAINS, GRAIN], [LAND, GRAIN]];
  // The other pictures are poured once the page has finished moving in, so it never stutters.
  wait(ms) { return new Promise((r) => setTimeout(r, ms)); }
  arriveFromHome() { if (!this.mq.matches && window.scrollY < 10) this.arriving = true; }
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
    this.parts = [...stage.querySelectorAll('[data-part]')].map((e, i, all) => {
      const r = e.getBoundingClientRect(), words = e.querySelector('[data-words]'), t = words.getBoundingClientRect(), y = r.top - top, mid = y + r.height / 2;
      // on a phone the picture gets the room above the words (below the menu, in the first chapter)
      const above = this.tall && i < all.length - 1, from = i ? y : 104, room = t.top - top - from;
      return { words, mid, cx: t.left + t.width / 2, wide: t.width / 2, right: all.indexOf(e) % 2 === 0, reads: t.top - top + t.height / 2, half: t.height / 2, stands: above ? from + room / 2 : mid, room: above ? room / this.V : 9 };
    });
  }
  // Where the story is. Each picture is whole when its chapter is in the middle of the screen; between two chapters its grains are in the air.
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
      const g = (this.g = this.gl = openGL(this.el.cv));
      this.night = program(g, FULL, NIGHT); this.sand = program(g, GRAINS, GRAIN); this.none = g.createVertexArray(); this.vao = g.createVertexArray(); this.land = program(g, LAND, GRAIN); this.landVao = g.createVertexArray();
      const load = (a) => { const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, a, g.STATIC_DRAW); return b; };
      g.bindVertexArray(this.vao); load(seeds()); g.enableVertexAttribArray(2); g.vertexAttribPointer(2, 4, g.FLOAT, false, 0, 0); g.enableVertexAttribArray(0); g.enableVertexAttribArray(1); this.seeds = g.getParameter(g.ARRAY_BUFFER_BINDING);
      const trace = (a, s) => { const x = g.createTexture(); g.bindTexture(g.TEXTURE_2D, x); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texImage2D(g.TEXTURE_2D, 0, g.R8, 128, 128, 0, g.RED, g.UNSIGNED_BYTE, outline(a, s.turn, s.size)); g.generateMipmap(g.TEXTURE_2D); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE); return x; };
      this.kick();
      let im = null; try { im = ready(this.relief) ?? await loadRelief(this.relief); } catch (e) {}
      await Promise.resolve(); // arriveFromHome() is called right after mount, and has to come first
      if (this.dead) return; const made = {}, shapes = {}, pics = { print: im };
      const ground = ready(picture('desert')) ?? await loadRelief(picture('desert')).catch(() => null); if (this.dead) return;
      if (ground) { g.bindVertexArray(this.landVao); load(desert(ground)); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.FLOAT, false, 0, 0); g.bindBuffer(g.ARRAY_BUFFER, this.seeds); g.enableVertexAttribArray(2); g.vertexAttribPointer(2, 4, g.FLOAT, false, 0, 0); this.hasLand = true; }
      CARVED.forEach((f) => loadRelief(picture(f)).catch(() => {})); // all at once, so none waits for another
      for (const s of STORY) { let f = s.form; if (CARVED.includes(f)) pics[f] = await loadRelief(picture(f)).catch(() => null); if (this.dead) return; if (f in pics && !pics[f]) f = 'cap'; if (!made[f]) { made[f] = load(sand(f, pics[f])); shapes[f] = trace(sand(f, pics[f]), s); if (this.arriving && !this.forms) { this.forms = [made[f], made[f]]; this.shapes = [shapes[f], shapes[f]]; this.el.stage.dataset.from = f; this.born = document.timeline.currentTime ?? performance.now(); this.kick(); await this.wait(700); } await this.wait(this.arriving ? 50 : 0); if (this.dead) return; } }
      const got = (s) => (s.form in pics && !pics[s.form] ? 'cap' : s.form); this.shapes = STORY.map((s) => shapes[got(s)]); this.forms = STORY.map((s) => made[got(s)]); this.born ??= performance.now(); this.kick();
    } catch (e) { this.fail(e); }
  }
  // Where a picture is: middle (x, y), size, and the height it is buried up to. Beside the words it stands in the desert;
  // on a phone it has the room above them, and moves with them.
  place(n) {
    const s = STORY[n], p = this.parts[n], slip = (go) => ((this.eye - p.stands) / (this.V / 2)) * go;
    if (n === LAST) return [0, (this.tall ? -0.26 : -0.20) + slip(this.tall ? 1 : 0.8), this.tall ? s.tall : 1, -9];
    if (this.tall) { const k = Math.min(s.tall, p.room * (1 + (s.up ?? 0) * 1.2)), y = slip(1) - (s.up ?? 0) * k; return [0, y, k, y + (s.low ?? s.foot) * k]; }
    const half = this.W / this.V, edge = ((p.cx + (p.right ? p.wide : -p.wide)) / this.W * 2 - 1) * half, room = Math.abs((p.right ? half : -half) - edge), k = Math.min(s.size, (room + 0.10) / (2 * s.half));
    return [edge + (p.right ? 1 : -1) * Math.max(room / 2, room * 0.52), (s.ground ?? GROUND) - s.foot * k, k, s.ground ?? GROUND];
  }
  draw(i, m, w, h, px, t, shown, from) {
    const { g, tall } = this, n2 = from ? i : Math.min(i + 1, LAST), a = STORY[i], b = STORY[n2], A = from ?? this.place(i), B = this.place(n2), V = this.V / 2;
    const box = (n) => { const p = this.parts[n]; return [(p.cx - this.W / 2) / V, (this.eye - p.reads) / V, p.wide / V, p.half / V]; }, words = new Float32Array([...box(i), ...box(n2)]);
    const size = clamp((h / px / 900) * 2.15, 1.5, 4) * px * (tall ? 0.86 : 1);
    g.enable(g.BLEND); g.blendFuncSeparate(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE);
    if (this.hasLand) {
      const { p, u } = this.land, end = n2 === LAST ? smooth((this.now_ - LAST + 1) * 1.7 - 0.35) : 0; g.useProgram(p); g.bindVertexArray(this.landVao);
      [i, n2].forEach((n, k) => { g.activeTexture(g.TEXTURE0 + k); g.bindTexture(g.TEXTURE_2D, this.shapes[n]); }); g.uniform1i(u('uShapeA'), 0); g.uniform1i(u('uShapeB'), 1);
      g.uniform3f(u('uA'), A[0], A[1], A[2]); g.uniform3f(u('uB'), B[0], B[1], B[2]); g.uniform2f(u('uFeet'), A[3] ?? 9, n2 === LAST ? 9 : B[3]); g.uniform2f(u('uThere'), from ? 0 : 1 - smooth(m * 2.2), from ? smooth(m * 2 - 1) : smooth(m * 2.2 - 1.2));
      g.uniform4fv(u('uWords[0]'), words); g.uniform1f(u('uHush'), HUSH); g.uniform1f(u('uTime'), t); g.uniform1f(u('uPaper'), this.paper); g.uniform1f(u('uSize'), size); g.uniform1f(u('uEnd'), tall ? 1 : 0); g.uniform2f(u('uView'), w / h, shown * (1 - end));
      const count = Math.round(DUNES * this.scale * (tall ? 0.4 : 1));
      if (tall) for (const [n, P] of [[i, A], [n2, B]]) { if (n === LAST || (n === n2 && i === n2 && !from)) continue; g.uniform2f(u('uView'), w / h, shown); const k = Math.max(0.45, (w / h + 0.3) / 2.7); g.uniform3f(u('uAt'), n % 2 ? 0.3 : -0.3, P[3] - GROUND * k, k); g.drawArrays(g.POINTS, 0, count); }
      else { const k = Math.max(1, (w / h + 0.1) / 2.7); g.uniform3f(u('uAt'), 0, GROUND * (1 - k), k); g.drawArrays(g.POINTS, 0, count); }
    }
    const { p, u } = this.sand; g.useProgram(p); g.bindVertexArray(this.vao);
    g.bindBuffer(g.ARRAY_BUFFER, this.forms[i]); g.vertexAttribPointer(0, 4, g.FLOAT, false, 0, 0); g.bindBuffer(g.ARRAY_BUFFER, this.forms[n2]); g.vertexAttribPointer(1, 4, g.FLOAT, false, 0, 0);
    const sway = this.mq.matches ? 0 : Math.sin(t * 0.22) * 0.035;
    g.uniform3f(u('uA'), A[0], A[1], A[2]); g.uniform3f(u('uB'), B[0], B[1], B[2]); g.uniform2f(u('uFeet'), A[3] ?? -9, B[3]); g.uniform2f(u('uTurn'), a.turn + sway * (i === LAST ? 0 : 1), b.turn + sway * (n2 === LAST ? 0 : 1));
    g.uniform1f(u('uMix'), m); g.uniform1f(u('uSweep'), from ? 0 : 0.62); // left to right, or (from Home) each grain in its own time
    g.uniform1f(u('uStir'), this.mq.matches ? 0 : from ? 0.45 : 1); g.uniform1f(u('uLow'), from ? 0 : tall ? (A[1] + B[1]) / 2 : GROUND + 0.05); g.uniform1f(u('uTime'), t); g.uniform1f(u('uPaper'), this.paper); g.uniform1f(u('uThin'), tall ? 0.62 : 0.12);
    g.uniform4fv(u('uWords[0]'), words); g.uniform1f(u('uHush'), HUSH); g.uniform1f(u('uSize'), size * (tall ? lerp(a.fine ?? 1, b.fine ?? 1, m) : 1)); g.uniform2f(u('uView'), w / h, shown); g.drawArrays(g.POINTS, 0, tall && n2 < LAST ? N * 0.55 : N); g.disable(g.BLEND); // a phone's pictures are small enough to fill with fewer
  }
  frame(now) {
    const { g } = this, cv = this.el.cv, still = this.mq.matches, W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000); this.last = now; this.t0 ??= now; const t = still ? 4 : (now - this.t0) / 1000 + 3;
    this.paper += ((this.isLight() ? 1 : 0) - this.paper) * (still ? 1 : 1 - Math.exp(-dt * 5));
    this.now_ = this.now_ === null || still ? this.goal ?? 0 : this.now_ + ((this.goal ?? 0) - this.now_) * (1 - Math.exp(-dt * 7));
    this.pace(dt, !still && t > 5, 0.85, 0.6);
    const px = Math.min(window.devicePixelRatio || 1, 2) * this.scale, w = Math.round(W * px), h = Math.round(H * px); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    g.viewport(0, 0, w, h); { const { p, u } = this.night; g.useProgram(p); g.bindVertexArray(this.none); g.uniform2f(u('uRes'), w, h); g.uniform1f(u('uPx'), px); g.uniform1f(u('uTime'), t); g.uniform1f(u('uY'), this.now_); g.uniform1f(u('uPaper'), this.paper); g.uniform1f(u('uGrain'), this.grain); g.uniform1f(u('uSeed'), still ? 3 : Math.floor(now / 70) % 97); g.drawArrays(g.TRIANGLES, 0, 3); }
    if (this.forms && this.arriving) {
      const k = (now - this.born) / GATHER; this.now_ = 0; this.draw(0, 1 - (1 - clamp(k)) ** 1.6, w, h, px, t, smooth(k * 5), HOME); if (k >= 1 && this.forms.length > 2) this.arriving = false;
    } else if (this.forms) {
      const shown = still ? 1 : smooth((now - this.born) / 1400);
      const i = Math.min(STORY.length - 1, Math.floor(this.now_ + 1e-4)); this.draw(i, clamp((this.now_ - i - 0.20) / 0.60), w, h, px, t, shown);
    }
    if (!still) this.kick();
  }
}
