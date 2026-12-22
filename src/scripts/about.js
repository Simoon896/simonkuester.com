import { Scene, FULL, clamp, smooth, openGL, program, loadRelief, ready } from './scene.js';
// The About story, told in sand. The same 90,000 grains make every picture and blow from one to the next as you scroll.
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
const GRAINS = `precision highp float;
layout(location=0) in vec4 aA; layout(location=1) in vec4 aB; layout(location=2) in vec4 aR;
uniform vec3 uA,uB; uniform vec2 uTurn,uView; uniform float uMix,uStir,uSweep,uTime,uSize,uThin; out float vL; out float vA;
vec3 place(vec4 a,vec3 at,float turn){float beam=step(1.5,a.w); float t=turn+beam*uTime*.42; float c=cos(t),s=sin(t); vec3 q=vec3(a.x*c+a.z*s,a.y,-a.x*s+a.z*c); return vec3(q.xy*at.z+at.xy,q.z*at.z);}
void main(){
  float wait=mix(aR.x,clamp(aA.x*.5+.5,0.,1.),uSweep); float m=smoothstep(0.,1.,clamp(uMix*1.75-wait*.75,0.,1.));
  vec3 a=place(aA,uA,uTurn.x),b=place(aB,uB,uTurn.y),p=mix(a,b,m); float arc=sin(3.14159*m)*uStir;
  // in between, the grains are carried by wind: broad swirls first, then their own small paths
  vec2 k=p.xy*1.5+aR.xy*.7; vec2 swirl=vec2(sin(k.y*2.1+uTime*.35+aR.z*2.)+.5*sin(k.y*4.3-k.x*2.),cos(k.x*1.9-uTime*.28+aR.y*2.)+.5*cos(k.x*3.7+k.y*2.6));
  p.xy+=arc*(swirl*(.16+.22*aR.y)+vec2(.34*aR.z,.16+.22*aR.w)); p.z+=arc*(aR.z-.5)*1.4;
  // at rest, a slow breath
  p.xy+=.0035*vec2(sin(uTime*.9+aR.x*40.),cos(uTime*.8+aR.y*40.)); float drift=step(.965,aR.w); float d=fract(uTime*.035+aR.x); p.xy+=drift*vec2(d*.75,.10*sin(d*6.+aR.y*6.)+d*.16)*(1.-arc);
  float beam=mix(step(1.5,aA.w),step(1.5,aB.w),m); float la=aA.w>1.5?aA.w-2.:aA.w,lb=aB.w>1.5?aB.w-2.:aB.w; vL=mix(la,lb,m);
  float w=1./(1.-clamp(p.z,-1.6,1.6)*.24); gl_Position=vec4(p.x*w/uView.x,p.y*w,0.,1.);
  gl_PointSize=max(1.,uSize*(.62+.85*aR.y*aR.y)*w*(1.+.5*beam));
  vA=mix(1.,.30+.40*vL,beam)*mix(1.,.75*sin(3.14159*d),drift)*uView.y*(1.-uThin*arc);
}`;
const GRAIN = `precision highp float; in float vL; in float vA; uniform float uPaper; out vec4 o;
void main(){vec2 q=gl_PointCoord-.5; float a=smoothstep(.5,.30,length(q))*vA; float l=clamp(vL,0.,1.);
  vec3 n=l<.5?mix(vec3(.215,.120,.070),vec3(.700,.430,.225),l*2.):mix(vec3(.700,.430,.225),vec3(1.,.870,.650),l*2.-1.);
  vec3 d=l<.5?mix(vec3(.165,.085,.045),vec3(.560,.315,.150),l*2.):mix(vec3(.560,.315,.150),vec3(.800,.560,.315),l*2.-1.);
  o=vec4(mix(n,d,uPaper),a);}`;
// ---- Sand: every picture on this page is the same grains, moved. ----
const N = 90000;
const rnd = (() => { let s = 20261221; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
// Turn a drawing into grains. Grey level = how brightly a grain is lit, alpha = how thickly they lie.
function pour(draw, depth = 0.22) {
  const S = 520, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); draw(x, S);
  const d = x.getImageData(0, 0, S, S).data, w = new Float32Array(S * S + 1), out = new Float32Array(N * 4); let sum = 0;
  for (let i = 0; i < S * S; i++) { sum += (d[i * 4 + 3] / 255) * (0.35 + (0.65 * d[i * 4]) / 255); w[i + 1] = sum; }
  for (let n = 0; n < N; n++) {
    const r = ((n + rnd()) / N) * sum; let a = 0, b = S * S; while (a < b - 1) { const m = (a + b) >> 1; if (w[m] <= r) a = m; else b = m; }
    const px = a % S, py = Math.floor(a / S), l = d[a * 4] / 255;
    const loose = rnd() < 0.09 ? Math.pow(rnd(), 2) * 0.16 : 0.004, th = rnd() * 6.283; // a few grains never quite settle
    out[n * 4] = ((px + rnd()) / S) * 2 - 1 + Math.cos(th) * loose; out[n * 4 + 1] = 1 - ((py + rnd()) / S) * 2 + Math.sin(th) * loose; out[n * 4 + 2] = (rnd() - 0.5) * depth * 0.35 + (l - 0.5) * depth; out[n * 4 + 3] = Math.min(1, Math.max(0, l + (rnd() - 0.5) * 0.16));
  }
  return shuffle(out);
}
function shuffle(a) { for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); for (let k = 0; k < 4; k++) { const t = a[i * 4 + k]; a[i * 4 + k] = a[j * 4 + k]; a[j * 4 + k] = t; } } return a; }
const grey = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
const fade = (x, x0, y0, x1, y1, ...st) => { const g = x.createLinearGradient(x0, y0, x1, y1); st.forEach(([p, v, a]) => g.addColorStop(p, grey(v, a))); return g; };
const poly = (x, pts, fill) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fillStyle = fill; x.fill(); };
const box = (x, a, b, w, h, r, fill) => { x.beginPath(); x.roundRect(a, b, w, h, r); x.fillStyle = fill; x.fill(); };
const disc = (x, a, b, rx, ry, fill) => { x.beginPath(); x.ellipse(a, b, rx, ry, 0, 0, 7); x.fillStyle = fill; x.fill(); };
const wear = (x, S, f) => { const im = x.getImageData(0, 0, S, S), d = im.data; for (let i = 0; i < S * S; i++) d[i * 4 + 3] *= f(i % S, Math.floor(i / S)); x.putImageData(im, 0, 0); };

const FORMS = {
  cap: () => pour((x) => {
    x.beginPath(); x.moveTo(140, 262); x.lineTo(140, 352); x.bezierCurveTo(170, 412, 350, 412, 380, 352); x.lineTo(380, 262); x.closePath(); x.fillStyle = fade(x, 140, 0, 380, 0, [0, 150], [0.35, 95], [1, 25]); x.fill();
    poly(x, [[260, 122], [492, 222], [260, 322], [28, 222]], fade(x, 60, 150, 440, 300, [0, 255], [0.55, 175], [1, 95]));
    poly(x, [[28, 222], [260, 322], [260, 338], [28, 238]], grey(120)); poly(x, [[492, 222], [260, 322], [260, 338], [492, 238]], grey(40));
    disc(x, 260, 222, 13, 7, grey(255)); x.lineWidth = 7; x.strokeStyle = grey(255); x.beginPath(); x.moveTo(260, 222); x.quadraticCurveTo(360, 240, 424, 268); x.lineTo(424, 356); x.stroke();
    poly(x, [[412, 352], [436, 352], [446, 432], [402, 432]], fade(x, 402, 0, 446, 0, [0, 255], [1, 130]));
  }, 0.30),
  file: () => pour((x, S) => {
    poly(x, [[120, 44], [322, 44], [404, 126], [404, 476], [120, 476]], fade(x, 120, 44, 404, 476, [0, 215], [0.6, 150], [1, 90]));
    poly(x, [[322, 44], [404, 126], [322, 126]], grey(255));
    x.globalCompositeOperation = 'destination-out'; [172, 206, 240].forEach((y, i) => box(x, 158, y, [208, 170, 208][i], 11, 5, '#000'));
    poly(x, [[262, 280], [338, 412], [186, 412]], '#000'); x.globalCompositeOperation = 'source-over'; poly(x, [[262, 304], [318, 401], [206, 401]], grey(255));
    x.globalCompositeOperation = 'destination-out'; box(x, 256, 332, 12, 36, 6, '#000'); disc(x, 262, 383, 7.5, 7.5, '#000'); x.globalCompositeOperation = 'source-over';
    // the right-hand side is already coming apart
    wear(x, S, (a, b) => { const e = (a - 250) / 170 + (b - 260) / 700; const n = Math.sin(a * 0.11 + Math.sin(b * 0.07) * 2) * Math.sin(b * 0.09 + a * 0.03) * 0.35 + (rnd() - 0.5) * 0.7; return e + n > 0.62 ? 0.04 : e + n > 0.30 ? 0.45 : 1; });
    for (let i = 0; i < 1500; i++) { const t = rnd() ** 1.7; x.fillStyle = grey(140 + rnd() * 115, 0.75 * (1 - t)); x.fillRect(372 + t * 146 + rnd() * 8, 110 + rnd() * 330 - t * 70, 2.3, 2.3); }
  }, 0.16),
  lighthouse: () => {
    const a = pour((x) => {
      x.beginPath(); x.moveTo(20, 500); x.quadraticCurveTo(70, 420, 160, 424); x.quadraticCurveTo(230, 392, 330, 420); x.quadraticCurveTo(450, 428, 504, 500); x.closePath(); x.fillStyle = fade(x, 60, 400, 420, 500, [0, 150], [0.5, 85], [1, 25]); x.fill();
      const w = (y) => 28 + (y - 168) * 0.135; for (let i = 0; i < 6; i++) { const y0 = 168 + i * 43, y1 = y0 + 43, l = i % 2 ? 0.42 : 1; poly(x, [[260 - w(y0), y0], [260 + w(y0), y0], [260 + w(y1), y1], [260 - w(y1), y1]], fade(x, 260 - w(y1), 0, 260 + w(y1), 0, [0, 190 * l], [0.3, 255 * l], [1, 45 * l])); }
      box(x, 220, 152, 80, 15, 4, fade(x, 220, 0, 300, 0, [0, 230], [1, 70])); box(x, 238, 104, 44, 48, 3, grey(255)); [246, 260, 274].forEach((k) => { x.fillStyle = grey(60); x.fillRect(k - 1.5, 104, 3, 48); });
      x.beginPath(); x.moveTo(228, 105); x.quadraticCurveTo(260, 52, 292, 105); x.closePath(); x.fillStyle = fade(x, 228, 0, 292, 0, [0, 220], [1, 60]); x.fill(); x.fillStyle = grey(230); x.fillRect(258, 54, 4, 26);
    }, 0.26);
    // One grain in seven is the beam. A brightness above 2 marks it, and the page turns it round the lamp.
    for (let i = 0; i < N; i += 7) { const t = Math.pow(rnd(), 0.72), s = rnd() < 0.5 ? -1 : 1, q = (rnd() + rnd() + rnd()) / 1.5 - 1; a[i * 4] = s * (0.08 + t * 2.1); a[i * 4 + 1] = 0.508 + q * (0.03 + t * 0.20); a[i * 4 + 2] = (rnd() - 0.5) * 0.1; a[i * 4 + 3] = 2 + 0.95 * (1 - t * 0.72); }
    return a;
  },
  pair: () => pour((x) => {
    // a person
    x.beginPath(); x.moveTo(14, 474); x.bezierCurveTo(16, 372, 62, 352, 98, 340); x.lineTo(98, 300); x.lineTo(158, 300); x.lineTo(158, 340); x.bezierCurveTo(194, 352, 240, 372, 242, 474); x.closePath(); x.fillStyle = fade(x, 14, 300, 242, 474, [0, 225], [0.5, 130], [1, 35]); x.fill();
    x.fillStyle = grey(40, 0.9); x.beginPath(); x.ellipse(130, 312, 32, 14, 0, 0, 7); x.fill();
    const g = x.createRadialGradient(106, 188, 8, 132, 226, 92); g.addColorStop(0, grey(255)); g.addColorStop(0.55, grey(170)); g.addColorStop(1, grey(38)); disc(x, 128, 226, 60, 78, g);
    // an agent
    box(x, 282, 366, 224, 110, 26, fade(x, 282, 366, 506, 476, [0, 215], [0.5, 120], [1, 35])); box(x, 372, 306, 44, 66, 4, fade(x, 372, 0, 416, 0, [0, 130], [1, 30]));
    box(x, 316, 160, 156, 148, 30, fade(x, 316, 160, 472, 308, [0, 255], [0.5, 165], [1, 55])); box(x, 301, 208, 16, 52, 6, grey(150)); box(x, 471, 208, 16, 52, 6, grey(45));
    x.fillStyle = grey(200); x.fillRect(391, 124, 6, 38); disc(x, 394, 116, 13, 13, grey(255));
    x.globalCompositeOperation = 'destination-out'; box(x, 338, 196, 112, 56, 20, '#000'); x.globalCompositeOperation = 'source-over'; disc(x, 370, 224, 11, 11, grey(255)); disc(x, 418, 224, 11, 11, grey(255));
    x.globalCompositeOperation = 'destination-out'; [356, 376, 396, 416].forEach((k) => box(x, k, 272, 12, 12, 3, '#000')); [[346, 404], [386, 404], [426, 404]].forEach(([a, b]) => disc(x, a + 8, b + 14, 8, 8, '#000')); x.globalCompositeOperation = 'source-over';
  }, 0.30),
  // Someone walked here: every step leads back to them.
  steps: () => pour((x, S) => {
    x.fillStyle = grey(104); x.fillRect(0, 0, S, S);
    for (let i = 0; i < 24; i++) { x.strokeStyle = grey(i % 2 ? 172 : 52, 0.42); x.lineWidth = 2.5 + i * 0.34; x.beginPath(); const y = 40 + Math.pow(i / 24, 1.3) * 470; x.moveTo(0, y + 12); x.bezierCurveTo(150, y - 18, 330, y + 26, 520, y - 8); x.stroke(); }
    const sole = (k) => { x.beginPath(); x.moveTo(-15 * k, -46 * k); x.bezierCurveTo(-24 * k, -78 * k, 20 * k, -84 * k, 23 * k, -48 * k); x.bezierCurveTo(26 * k, -22 * k, 13 * k, -6 * k, 13 * k, 14 * k); x.bezierCurveTo(16 * k, 46 * k, -15 * k, 48 * k, -14 * k, 16 * k); x.bezierCurveTo(-13 * k, -6 * k, -20 * k, -20 * k, -15 * k, -46 * k); x.closePath(); };
    const q = 0.74; for (let i = 0; i < 7; i++) { const t = i / 6, k = 1.62 * Math.pow(q, i), y = 412 - (1 - Math.pow(q, i)) * 415, side = i % 2 ? 1 : -1, cx = 232 + Math.sin(t * 2.0) * 58 + side * 50 * k;
      x.save(); x.translate(cx, y); x.rotate(0.10 * side + 0.16 * Math.cos(t * 2.4)); x.scale(side, 0.84); x.fillStyle = grey(255); x.save(); x.translate(5.5 * k * side, 7 * k); sole(k * 1.12); x.fill(); x.restore(); x.globalCompositeOperation = 'destination-out'; sole(k * 1.02); x.fill(); x.globalCompositeOperation = 'source-over'; x.fillStyle = grey(0, 0.30); x.fill();
      x.strokeStyle = grey(205, 0.95); x.lineWidth = 4.2 * k; sole(k * 0.86); x.clip(); for (let b = -72; b < 46; b += 14.5) { x.beginPath(); x.moveTo(-26 * k, b * k + 6 * k); x.lineTo(0, b * k); x.lineTo(26 * k, b * k + 6 * k); x.stroke(); } x.restore(); }
    x.globalCompositeOperation = 'destination-in'; x.save(); x.translate(260, 262); x.scale(1, 1.04); const g = x.createRadialGradient(0, 0, 110, 0, 0, 248); g.addColorStop(0, '#000'); g.addColorStop(0.45, 'rgba(0,0,0,.86)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(-300, -300, 600, 600); x.restore(); x.globalCompositeOperation = 'source-over';
  }, 0.12),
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

// The story, in order: which picture, where it stands on a wide screen, where on a phone (x, y, size), and how far it turns.
const STORY = [
  { form: 'print', wide: [0, -0.62, 1.02], tall: [0, -0.52, 0.62], turn: 0.10 },
  { form: 'print', wide: [0.74, -0.03, 0.82], tall: [0, 0.42, 0.46], turn: -0.22 },
  { form: 'cap', wide: [-0.70, 0.02, 0.78], tall: [0, 0.44, 0.44], turn: 0.24 },
  { form: 'file', wide: [0.70, -0.01, 0.80], tall: [0, 0.44, 0.44], turn: -0.20 },
  { form: 'lighthouse', wide: [-0.72, -0.03, 0.82], tall: [0, 0.50, 0.40], turn: 0.08 },
  { form: 'pair', wide: [0.72, -0.03, 0.80], tall: [0, 0.46, 0.44], turn: -0.16 },
  { form: 'steps', wide: [-0.70, 0.00, 0.84], tall: [0, 0.44, 0.46], turn: 0.10 },
  { form: 'dunes', wide: [0, -0.20, 1.0], tall: [0, -0.26, 0.9], turn: 0 },
];

// Poured once, then kept, so coming back to this page (or arriving from Home) starts at once.
const poured = new Map();
export const sand = (form, im) => { seeds(); if (!poured.has(form)) poured.set(form, FORMS[form](im)); return poured.get(form); };
let grains;
const seeds = () => { if (!grains) { grains = new Float32Array(N * 4); for (let i = 0; i < grains.length; i++) grains[i] = rnd(); } return grains; };
// Arriving from Home, the grains start out lying where its fingerprint was (x, y, size) and gather into this page's own.
const HOME = [0, -2.55, 2.3], GATHER = 1900;

export class About extends Scene {
  static programs = [[FULL, NIGHT], [GRAINS, GRAIN]];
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
    const { stage, cv } = this.el, top = stage.getBoundingClientRect().top; this.V = cv.clientHeight || window.innerHeight;
    this.parts = [...stage.querySelectorAll('[data-part]')].map((e) => { const r = e.getBoundingClientRect(); return { words: e.querySelector('[data-words]'), y: r.top - top, h: r.height }; });
  }
  // Where the story is. Each picture is whole when its chapter is in the middle of the screen; between two chapters its grains are in the air.
  // Nothing is held in place: words and pictures keep moving with the page the whole way down.
  follow() {
    const y = -this.el.stage.getBoundingClientRect().top, V = this.V, P = this.parts, eye = y + V / 2, mid = (p) => p.y + p.h / 2;
    let at = 0; for (let i = 0; i < P.length - 1; i++) if (eye > mid(P[i])) at = i + clamp((eye - mid(P[i])) / (mid(P[i + 1]) - mid(P[i])));
    this.goal = at; this.eye = eye;
    P.forEach((p) => { p.words.style.opacity = clamp((0.80 - Math.abs(mid(p) - eye) / V) * 4.5).toFixed(3); });
    this.el.menu.dataset.docked = y > 60 ? 'yes' : 'no';
  }

  async start() {
    try {
      const g = (this.g = this.gl = openGL(this.el.cv));
      this.night = program(g, FULL, NIGHT); this.sand = program(g, GRAINS, GRAIN); this.none = g.createVertexArray(); this.vao = g.createVertexArray();
            const load = (a) => { const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, a, g.STATIC_DRAW); return b; };
      g.bindVertexArray(this.vao); load(seeds()); g.enableVertexAttribArray(2); g.vertexAttribPointer(2, 4, g.FLOAT, false, 0, 0); g.enableVertexAttribArray(0); g.enableVertexAttribArray(1);
      this.kick();
      let im = null; try { im = ready(this.relief) ?? await loadRelief(this.relief); } catch (e) {}
      await Promise.resolve(); // arriveFromHome() is called right after mount, and has to come first
      if (this.dead) return; const made = {};
      for (const s of STORY) { const f = s.form === 'print' && !im ? 'cap' : s.form; if (!made[f]) { made[f] = load(sand(f, im)); if (this.arriving && !this.forms) { this.forms = [made[f], made[f]]; this.el.stage.dataset.from = f; this.born = document.timeline.currentTime ?? performance.now(); this.kick(); await this.wait(700); } await this.wait(this.arriving ? 50 : 0); if (this.dead) return; } }
      this.forms = STORY.map((s) => made[s.form === 'print' && !im ? 'cap' : s.form]); this.born ??= performance.now(); this.kick();
    } catch (e) { this.fail(e); }
  }
  draw(i, m, w, h, px, t, shown, from) {
    const { g, sand: { p, u } } = this, a = STORY[i], b = from ? a : STORY[Math.min(i + 1, STORY.length - 1)], tall = w < h * 1.02, pos = (s) => (tall ? s.tall : [s.wide[0] * Math.min(1.05, w / h / 1.6), s.wide[1], s.wide[2] * Math.min(1, w / h / 1.28)]);
    g.useProgram(p); g.bindVertexArray(this.vao);
    g.bindBuffer(g.ARRAY_BUFFER, this.forms[i]); g.vertexAttribPointer(0, 4, g.FLOAT, false, 0, 0); g.bindBuffer(g.ARRAY_BUFFER, this.forms[Math.min(i + 1, STORY.length - 1)]); g.vertexAttribPointer(1, 4, g.FLOAT, false, 0, 0);
    const sway = this.mq.matches ? 0 : Math.sin(t * 0.22) * 0.07;
    // pictures drift with the page: gently on a wide screen, locked to their words on a phone, where they share a column
    const P = this.parts, go = tall ? 1 : 0.42, slip = (n) => ((this.eye - P[n].y - P[n].h / 2) / (this.V / 2)) * go, A = from ?? pos(a), B = pos(b), n2 = from ? i : Math.min(i + 1, STORY.length - 1);
    g.uniform3f(u('uA'), A[0], A[1] + slip(i), A[2]); g.uniform3f(u('uB'), B[0], B[1] + slip(n2), B[2]); g.uniform2f(u('uTurn'), a.turn + sway * (a.form === 'dunes' ? 0 : 1), b.turn + sway * (b.form === 'dunes' ? 0 : 1));
    g.uniform1f(u('uMix'), m); g.uniform1f(u('uSweep'), from ? 0 : 0.62); // left to right, or (from Home) each grain in its own time
    g.uniform1f(u('uStir'), this.mq.matches ? 0 : from ? 0.45 : a.form === b.form ? 0.10 : 1); g.uniform1f(u('uTime'), t); g.uniform1f(u('uPaper'), this.paper); g.uniform1f(u('uThin'), tall ? 0.62 : 0.12);
    g.uniform1f(u('uSize'), clamp((h / px / 900) * 2.15, 1.5, 2.6) * px * (tall ? 0.86 : 1)); g.uniform2f(u('uView'), w / h, shown);
    g.enable(g.BLEND); g.blendFuncSeparate(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE); g.drawArrays(g.POINTS, 0, N); g.disable(g.BLEND);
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
