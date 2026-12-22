import { Scene, FULL, openGL, program } from './scene.js';
// Water with the email lying on its surface. The ripples run by themselves; the pointer does nothing here, on purpose.
const FRAG = `precision highp float;
uniform vec2 uRes; uniform sampler2D uText; uniform float uTime,uGrain,uSeed,uPaper;
out vec4 o;
#define TAU 6.28318530
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 aces(vec3 c){c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
// Contact: rings on still water. New ones start under the pointer.
vec2 plane(vec2 p){vec3 ro=vec3(0.,1.32,-1.15),f=normalize(vec3(0.,-.86,.92)),r=vec3(1,0,0),u=cross(f,r);vec3 rd=normalize(f*1.35+r*p.x+u*p.y);float t=-ro.y/rd.y;return (ro+rd*t).xz;}
float wave(vec2 p,vec2 c,float t0,float per){float t=mod(uTime+t0,per);float r=length(p-c);float fr=t*.36;
  float e=smoothstep(fr+.02,fr-.10,r)*exp(-r*1.0)*exp(-t*.15)*smoothstep(0.,.35,t)*smoothstep(per,per-2.5,t);return sin((r-fr)*40.)*e;}
float hw(vec2 p){
  float s=1.05*wave(p,vec2(0.,-.66),7.,11.)+.45*wave(p,vec2(.12,-.68),1.5,11.)+.75*wave(p,vec2(-.98,-.60),3.,12.)+.75*wave(p,vec2(1.02,-.58),9.,13.)+.6*wave(p,vec2(-1.75,.02),6.,14.)+.6*wave(p,vec2(1.80,-.05),12.,15.);
  return s*.0088+.018*fbm(p*1.6+uTime*.03);}
vec3 water(vec2 p){
  float asp=uRes.x/uRes.y;
  vec3 ro=vec3(0.,1.32,-1.15),f=normalize(vec3(0.,-.86,.92)),r=vec3(1,0,0),u=cross(f,r); vec3 rd=normalize(f*1.35+r*p.x+u*p.y);
  vec2 q=plane(p); float e=.0035,h0=hw(q); float cam=length(vec3(q.x,0.,q.y)-ro); float calm=smoothstep(3.6,1.5,cam);
  vec3 n=normalize(vec3((h0-hw(q+vec2(e,0)))*calm,e*1.15,(h0-hw(q+vec2(0,e)))*calm)); vec3 R=reflect(rd,n);
  vec3 fl=reflect(rd,vec3(0,1,0)); float bx=(R.z-fl.z)+(R.x-fl.x)*.16; float box=smoothstep(.075,.17,bx)*smoothstep(.62,.40,bx);
  float bk=smoothstep(.06,.18,-bx);
  float fr=.05+.95*pow(1.-max(dot(n,-rd),0.),4.);
  float cl=fbm(q*1.3+3.);
  // the words lie on the water: read them through the same ripples that bend the light
  vec2 uv=gl_FragCoord.xy/uRes; vec2 bend=vec2(n.x,n.z)*vec2(1./asp,1.)*.016; float word=texture(uText,uv+bend).r;
  float halo=clamp(textureLod(uText,uv,3.5).g*2.4+textureLod(uText,uv,5.3).g*1.6,0.,1.); box*=1.-.95*halo; bk*=1.-.65*halo; float low=mix(.20,1.,smoothstep(.12,-.20,p.y)); box*=low*.50; bk*=mix(.45,1.,low);
  vec3 deep=mix(vec3(.003,.024,.021),vec3(.012,.098,.074),clamp(cl*1.2-.05,0.,1.))*(1.-.45*bk);
  vec3 c=deep+vec3(.66,.93,.79)*box*(.42+fr*1.1)*calm;
  c*=.45+.75*smoothstep(1.35,.1,length(p*vec2(.7,1.)-vec2(0.,-.18)));
  vec3 lt=mix(vec3(.45,.58,.52),vec3(.68,.80,.74),clamp(cl*1.2,0.,1.)); lt=mix(lt,vec3(.02,.16,.12),bk*.88*calm); lt=mix(lt,vec3(.98,1.,.97),box*.85*calm);
  vec3 col=aces(mix(c*1.15,lt*1.12,uPaper)); float gleam=clamp((n.z)*1.2,-.07,.05);
  return mix(col,mix(vec3(.985+min(gleam,0.)),vec3(.012,.03,.025),uPaper),word);
}
void main(){
  vec2 px=gl_FragCoord.xy,p=(px-.5*uRes)/uRes.y; vec3 c=water(p);
  float gsz=max(uRes.y/900.,1.); vec2 gp=floor(px/gsz)+uSeed*vec2(37.,91.);
  float gn=(h1(gp)+h1(gp*1.7+5.)+h1(gp+91.7)-1.5)*.62+(vn(gp*.5)-.5)*.55; float l=dot(c,vec3(.3,.6,.1));
  o=vec4(c+gn*uGrain*(.045+.12*sqrt(max(l,0.))*(1.-l*.62)),1.);
}
`;
const EMAIL = 'simonkuester@gmail.com';

export class Contact extends Scene {
  static programs = [[FULL, FRAG]];
  mount() {
    const { stage, cv, mail, copy } = this.el;
    this.on(copy, 'click', async () => {
      try { await navigator.clipboard.writeText(EMAIL); } catch (e) { return; }
      const label = copy.firstElementChild; label.textContent = 'Copied'; clearTimeout(this.ct); this.ct = setTimeout(() => { label.textContent = 'Copy email'; }, 2000);
    });
    this.offs.push(() => clearTimeout(this.ct));
    try {
      const g = (this.gl = openGL(cv)), { p, u } = program(g, FULL, FRAG); g.useProgram(p); this.g = g; this.u = u;
      g.bindTexture(g.TEXTURE_2D, g.createTexture());
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
      this.blank(); this.watch(new ResizeObserver(() => { this.dirty = true; this.kick(); }), stage, mail); this.kick();
    } catch (e) { this.fail(e); return; }
    this.settle();
  }
  // The email is real text. Once its font is ready it is also drawn onto the water, and the page copy turns clear.
  async settle() {
    try { await Promise.race([document.fonts.load("650 100px 'Source Serif 4'", EMAIL), new Promise((r) => setTimeout(r, 4000))]); await document.fonts.ready; } catch (e) {}
    if (this.dead) return; this.ready = true; this.dirty = true; this.float(true); this.kick();
  }
  float(yes) { this.onWater = yes; this.el.mail.classList.toggle('on-water', yes); }
  blank() { const g = this.g; g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); g.generateMipmap(g.TEXTURE_2D); }
  words(px, sharp) {
    const { stage, a, b } = this.el, box = stage.getBoundingClientRect(), c = (this.sheet ??= document.createElement('canvas'));
    c.width = Math.round(box.width * px); c.height = Math.round(box.height * px);
    const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); // green marks where any words sit, so the water stays dark behind them; red is the email itself
    x.fillStyle = '#0f0';
    for (const e of stage.querySelectorAll('[data-calm]')) { const r = e.getBoundingClientRect(); x.fillRect((r.left - box.left - 10) * px, (r.top - box.top - 2) * px, (r.width + 20) * px, (r.height + 4) * px); }
    x.fillStyle = sharp ? '#ff0' : '#0f0'; x.textBaseline = 'alphabetic';
    for (const s of [a, b]) {
      const cs = getComputedStyle(s), r = s.getBoundingClientRect(), z = parseFloat(cs.fontSize) * px;
      x.font = `${cs.fontWeight} ${z}px ${cs.fontFamily}`; if ('letterSpacing' in x) x.letterSpacing = `${parseFloat(cs.letterSpacing) * px || 0}px`;
      const m = x.measureText(s.textContent), up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent, mid = (r.top - box.top + r.height / 2) * px;
      x.fillText(s.textContent, (r.left - box.left) * px, mid + (up - down) / 2);
    }
    const g = this.g; g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, c); g.generateMipmap(g.TEXTURE_2D);
  }

  frame(now) {
    const { g, u } = this, cv = this.el.cv, still = this.mq.matches;
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000); this.last = now; this.t0 ??= now; const t = (now - this.t0) / 1000;
    const ease = (r) => (still ? 1 : 1 - Math.exp(-dt * r));
    this.paper += ((this.isLight() ? 1 : 0) - this.paper) * ease(5);
    this.pace(dt, !still && t > 1.5, 0.85, 0.6);
    const px = Math.min(window.devicePixelRatio || 1, cv.clientWidth < 700 ? 3 : 2) * this.scale, w = Math.max(2, Math.round(cv.clientWidth * px)), h = Math.max(2, Math.round(cv.clientHeight * px));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; this.dirty = true; }
    // If this device can't draw enough pixels for sharp letters, show the ordinary text instead of the one on the water.
    const sharp = px >= Math.min(window.devicePixelRatio || 1, 2) * 0.8; if (this.ready && sharp !== this.onWater) { this.float(sharp); this.dirty = true; }
    if (this.dirty && this.ready) { this.words(px, sharp); this.dirty = false; }
    g.viewport(0, 0, w, h);
    g.uniform2f(u('uRes'), w, h); g.uniform1f(u('uTime'), still ? 10.5 : t + 8);
    g.uniform1f(u('uPaper'), this.paper); g.uniform1f(u('uGrain'), this.grain); g.uniform1f(u('uSeed'), still ? 3 : Math.floor(now / 70) % 97);
    g.drawArrays(g.TRIANGLES, 0, 3);
    if (!still) this.kick();
  }
}
