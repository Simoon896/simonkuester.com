import { Scene, FULL, clamp, smooth, program, loadPhoto, ready } from './scene.js';
import { figures } from './figures.js';
// Pictures printed in ink dots: a tuning fork, two chain links, two targets, or any photo.
// The canvas only carries ink; the paper is the page's own background showing through.
const FRAG = `precision highp float;
uniform vec2 uRes,uLamp; uniform float uPx,uTime,uPaper,uGrain,uSeed,uFlip,uAspect; uniform int uKind; uniform vec3 uPos; uniform vec4 uRect,uTurn,uCalm,uEdge; uniform sampler2D uPhoto;
out vec4 o;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
#define K uKind
#define T uTurn // pose: yaw, pitch, roll, and one value each picture uses its own way
float link(vec3 p){p.y-=clamp(p.y,-.30,.30);return length(vec2(length(p.xy)-.30,p.z))-.108;}
float bar(vec2 q,float r,float c){q=abs(q)-r+c;return length(max(q,0.))+min(max(q.x,q.y),0.)-c;}
// a tuning fork: two prongs, the bend, a stem and its ball
float fork(vec3 p){
  float up=max(p.y+.10,0.); float sway=.030*sin(uTime*5.2)*exp(-uTime*.16)*up*up/1.1; vec3 q=vec3(abs(p.x)+sway*1.,p.y,p.z);
  float a=bar(vec2(q.x-.185,q.z),.062,.020); a=max(a,max(q.y-.92,-.12-q.y));
  vec2 b=vec2(q.x,q.y+.12); float r=length(b); float d=max(bar(vec2(r-.185,q.z),.062,.020),b.y); a=min(a,d);
  float s=length(vec3(p.x,p.y+.62-clamp(p.y+.62,-.30,.30),p.z))-.052; s=min(s,length(p-vec3(0.,-.98,0.))-.092);
  float k=.05,h=clamp(.5+.5*(s-a)/k,0.,1.); return mix(s,a,h)-k*h*(1.-h);
}
float slab(vec3 p,float r,float h){vec2 d=abs(vec2(length(p.xy),p.z))-vec2(r-.03,h-.03);return min(max(d.x,d.y),0.)+length(max(d,0.))-.03;}
float dart(vec3 p){float s=length(vec2(length(p.xy),max(-p.z,0.)+max(p.z-.62,0.)))-.016; s=min(s,length(vec2(length(p.xy),max(.16-p.z,0.)+max(p.z-.36,0.)))-.036); float f=max(min(abs(p.x),abs(p.y))-.006,max(length(p.xy)-.105,max(.48-p.z,p.z-.64))); return min(s,f);}
vec3 pose(vec3 p){p.xy=rot(-T.z)*p.xy;p.yz=rot(T.y)*p.yz;p.xz=rot(T.x)*p.xz;return p;}
float map(vec3 p){
  p=pose(p);
  if(K==1)return fork(p);
  if(K==2){float g=.03*sin(uTime*.5); vec3 a=p-vec3(0.,.41+g*.4,0.),b=p+vec3(0.,.41+g*.4,0.); a.xz=rot(.785+g*2.)*a.xz; b.xz=rot(-.785+g*1.4)*b.xz; a.xy=rot(.10)*a.xy; b.xy=rot(-.06)*b.xy; if(T.w<.5)return min(link(a),link(b));
    // the broken link: the two pulled apart, the lower one snapped open where it held the other
    a=p-vec3(-.10,.80+g*.6,0.);b=p+vec3(-.06,.74+g*.6,0.); a.xz=rot(.785+g*2.)*a.xz; b.xz=rot(-.62+g*1.4)*b.xz; a.xy=rot(.16)*a.xy; b.xy=rot(-.12)*b.xy;
    vec3 c=b-vec3(.10,.60,0.); c.xy=rot(.25)*c.xy; float gap=length(max(abs(c)-vec3(.13,.26,.3),0.))-.015; return min(link(a),max(link(b),-gap));}
  // the small target stands in front of the big one
  vec3 f=p-vec3(-.46+T.w*.10,-.16,.44); f.xz=rot(.10)*f.xz; vec3 b=p-vec3(.16,.04,-.10); return min(min(slab(f,.27,.05),slab(b,.80,.07)),dart(b-vec3(.02,.03,.06)));
}
float skin(vec3 p){ if(K!=3)return 1.; p=pose(p); vec3 f=p-vec3(-.46+T.w*.10,-.16,.44); f.xz=rot(.10)*f.xz; vec3 b=p-vec3(.16,.04,-.10); if(dart(b-vec3(.02,.03,.06))<.02)return 1.15; bool near=slab(f,.27,.05)<.02; float r=near?length(f.xy)/.27:length(b.xy)/.80; float n=near?3.:5.; return mod(floor(r*n+.0001),2.)<.5?1.:.20; }
// x: light on the object, y: is it the object, z: shadow or sound around it
vec3 thing(vec2 w){
  if(length(w)>1.75&&K!=1)return vec3(0.); vec3 ro=vec3(w,1.25); float t=0.,d=1.,m=9.;
  for(int i=0;i<52;i++){d=map(ro-vec3(0.,0.,t));m=min(m,d);if(d<.002||t>2.5)break;t+=d*.86;}
  float fall=9.; if(K!=1){vec3 s=vec3(w+vec2(-.10,.16),1.25);float u=0.;for(int i=0;i<16;i++){float e=map(s-vec3(0.,0.,u));fall=min(fall,e);if(e<.004||u>2.5)break;u+=max(e,.02);}}
  float amb=smoothstep(.12,-.02,fall)*.9;
  if(K==1){ // sound leaves the prongs: a jumble at first, then one clean note
    vec2 c=rot(-T.z)*w-vec2(0.,.62); float s=length(c*vec2(1.,.92)); float clean=.5+.5*cos(s*25.-uTime*2.6); float mess=vn(c*11.+vec2(0.,uTime*.9))*.62+vn(c*25.-vec2(uTime*1.3,0.))*.5;
    amb=mix(pow(clean,1.6),pow(mess,1.7)*1.25,T.w)*.52*exp(-s*.42)*smoothstep(.0,.30,s);}
  if(d>.012)return vec3(0.,0.,amb);
  vec3 q=ro-vec3(0.,0.,t); vec2 e=vec2(.003,0.); vec3 n=normalize(vec3(map(q+e.xyy)-map(q-e.xyy),map(q+e.yxy)-map(q-e.yxy),map(q+e.yyx)-map(q-e.yyx)));
  vec3 L=normalize(vec3(-.55+uLamp.x*.9,.85+uLamp.y*.3,.78)); float sh=1.,st=.05; for(int i=0;i<14;i++){float k=map(q+n*.014+L*st);sh=min(sh,9.*k/st);st+=clamp(k,.03,.14);if(sh<.02)break;} sh=clamp(sh,0.,1.);
  float lit=max(dot(n,L),0.)*.88*sh+.05; if(K==1)lit*=.78+.42*smoothstep(-.9,.9,pose(q).y);lit*=skin(q); lit+=pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),K==3?60.:26.)*(K==3?.25:.9)*sh+pow(1.-max(n.z,0.),2.5)*.16;
  return vec3(lit,1.,0.);
}
float dots(vec2 l,float an,float tone,float top){float r=top*sqrt(clamp(tone,0.,1.));return smoothstep(.10,-.06,length(l)-r+an*.6)*step(.11,r);}
void main(){
  vec2 px=gl_FragCoord.xy, S=vec2(px.x,uRes.y-px.y)/uPx, q=S-uRect.xy; if(q.x<0.||q.y<0.||q.x>=uRect.z||q.y>=uRect.w)discard;
  float day=mix(uPaper,1.-uPaper,uFlip); bool photo=uKind==4;
  float cell=4.9; mat2 m=rot(.46); vec2 g=m*S/cell,id=floor(g)+.5,jit=(vec2(h1(id),h1(id+7.))-.5)*.34,l=g-id-jit; float an=vn(id*3.+normalize(l+1e-3)*1.2)*.14;
  // what is here: x light, y whether it is the subject, z shadow or sound around it
  vec3 r; float warm=0.;
  if(!photo)r=thing((q-uRect.zw*vec2(.5+uPos.x,.5-uPos.y))*vec2(1.,-1.)/(uRect.w*uPos.z));
  else{ // a photo is read once per dot, so every dot is one tone
    vec2 c=(transpose(m)*((id+jit)*cell)-uRect.xy)/uRect.zw; float ra=uRect.z/uRect.w; vec2 uv=ra>uAspect?vec2(c.x,.5+(c.y-.5)*uAspect/ra):vec2(.5+(c.x-.5)*ra/uAspect,c.y); uv=(uv-.5)/uPos.z+.5+vec2(uPos.x,-uPos.y);
    vec3 p=textureLod(uPhoto,uv,1.).rgb; r=vec3(smoothstep(.06,.80,dot(p,vec3(.3,.59,.11))),1.,0.); warm=smoothstep(.10,.66,p.r-p.b);}
  bool fork=uKind==1; float tDay=r.y>.5?(photo?pow(1.-r.x,1.25)*.94:clamp(1.0-r.x*1.28,0.,1.)):.32*r.z*(fork?2.3:1.), tNight=r.y>.5?(photo?r.x*r.x*.80:clamp(r.x*1.02+.035,0.,1.)):(fork?r.z*.62:0.), hit=r.y*(photo?.55:1.), amb=fork?0.:r.z;
  // sound keeps clear of the title, and near a soft edge the dots shrink away to nothing
  float hush=1.; if(uCalm.z>0.){vec2 d=max(max(uCalm.xy-S,S-uCalm.xy-uCalm.zw),0.); hush=mix(smoothstep(0.,130.,length(d)),1.,step(.5,hit));}
  vec4 eF=mix(vec4(1.),smoothstep(vec4(0.,uEdge.y*.38,0.,0.),max(uEdge,vec4(1.)),vec4(q,uRect.zw-q)),step(.5,uEdge)); float edge=eF.x*eF.y*eF.z*eF.w; hush*=edge; hit*=edge; amb*=edge; warm*=edge;
  tDay*=hush; tNight*=hush; float ns=(h1(id+3.)-.5)*.08*step(.01,tDay+tNight); tDay+=ns; tNight+=ns*step(.02,tNight);
  float pap=vn(S*vec2(.35,.9))*.5+vn(S*.13)*.5; vec3 paper=vec3(.925,.918,.885)*(.958+.064*pap);
  vec3 inkc=mix(vec3(.075,.115,.46),vec3(.16,.23,.66),vn(S*.28)*.8+(h1(px)-.5)*.32), orange=vec3(.96,.43,.13)*(.93+.12*pap);
  // the second ink sits on its own screen, turned a little, the way a two-colour print does
  mat2 m2=rot(1.05); vec2 g2=m2*S/cell,i2=floor(g2)+.5,l2=g2-i2-(vec2(h1(i2+5.),h1(i2+2.))-.5)*.3; float w2=dots(l2,an,warm*.80,.78)*step(.02,warm);
  // day: ink on paper. night: paper-white on blue. Alpha lets the page's own paper show between the dots.
  float iD=dots(l,an,tDay,.74),iN=dots(l,an,tNight,.76);
  vec4 D=vec4(0.); D=mix(D,vec4(orange,1.),w2*.92); D=mix(D,vec4(mix(paper*inkc*1.06,inkc*orange*.6,w2*.5),1.),iD*(.90+.10*pap));
  vec4 N=vec4(vec3(.012,.020,.10),1.)*clamp(max(hit*.62,amb*.42),0.,1.); N=mix(N,vec4(paper*.98,1.),iN*(.90+.10*pap)); N=mix(N,vec4(orange,1.),w2*(.55+.45*iN));
  vec4 c=mix(N,D,day);
  vec2 gp=floor(px)+uSeed*vec2(37.,91.); float gn=(h1(gp)+h1(gp*1.7+5.)+h1(gp+91.7)-1.5)*.62; c.rgb+=gn*uGrain*.040*c.a; o=vec4(clamp(c.rgb,0.,c.a),c.a);
}`;

// Each subject: which picture, and how it stands (yaw, pitch, roll).
const SUBJECTS = { fork: [1, 0.55, 0.20, -0.42], links: [2, 0.05, 0.35, -0.85], broken: [2, 0.05, 0.30, -0.85], targets: [3, 0.35, 0.12, 0], photo: [4, 0, 0, 0] };
const list = (s) => (s ?? '').split(',').map(Number);

// Draws every [data-print] element on the page with one canvas (data-ref="cv") laid over them.
//   data-print   fork, links, targets, broken (links that came apart, for the 404) or photo
//   data-photo   the photo to print, for data-print="photo"
//   data-at      x, y, size. x and y shift it by a share of the box; size is the picture's scale against the box height
//   data-edges   left, top, right, bottom: how many pixels the dots take to shrink away at each side
//   data-ground  "other" when the box has the opposite paper colour
//   -narrow      data-at-narrow and data-edges-narrow replace those two on screens up to 860px wide
export class Print extends Scene {
  static programs = [[FULL, FRAG]];
  mount() {
    const { stage, cv } = this.el; this.at = null; this.lamp = [0, 0];
    this.on(stage, 'pointermove', (e) => { this.at = [e.clientX, e.clientY]; this.kick(); });
    this.on(stage, 'pointerleave', () => { this.at = null; this.kick(); });
    this.offs.push(figures(this));
    this.bands = [...stage.querySelectorAll('.band.other')]; this.on(window, 'scroll', () => this.dock(), { passive: true }); this.dock();
    if (!cv) return;
    const narrow = window.matchMedia('(max-width: 860px)'), size = () => { for (const p of this.panels) { const d = p.el.dataset, n = narrow.matches; p.at = list((n && d.atNarrow) || d.at); p.edges = list((n && d.edgesNarrow) || d.edges || '0,0,0,0'); } this.kick(); };
    this.panels = [...stage.querySelectorAll('[data-print]')].map((el) => ({ el, kind: el.dataset.print, flip: el.dataset.ground === 'other' })); size(); this.on(narrow, 'change', size);
    try { this.start(cv); } catch (e) { this.fail(e); }
  }
  // The menu never moves. Once you scroll, the page blurs softly behind it, and its ink follows the band underneath.
  dock() {
    const d = this.el.menu.dataset; d.docked = this.el.stage.getBoundingClientRect().top < -60 ? 'yes' : 'no';
    d.flip = this.bands.some((b) => { const r = b.getBoundingClientRect(); return r.top < 42 && r.bottom > 42; }) ? 'yes' : 'no';
  }
  start(cv) {
    const g = (this.gl = cv.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' })); if (!g) throw new Error('no webgl2');
    const { p, u } = program(g, FULL, FRAG); g.useProgram(p); g.enable(g.SCISSOR_TEST); this.g = g; this.u = u;
    for (const q of this.panels) if (q.kind === 'photo') this.photo(q).catch((e) => console.warn('photo not printed', e));
    this.watch(new ResizeObserver(() => this.kick()), cv);
    this.watch(new IntersectionObserver((es) => { this.seen = es[es.length - 1].isIntersecting; this.kick(); }), cv);
    this.kick();
  }
  // Lifts one picture off the canvas as a small canvas of its own, so it can travel to the next page (moves.js).
  lift(el) {
    const cv = this.el.cv, q = this.panels?.find((p) => p.el === el); if (!this.g || !q) return null;
    const b = cv.getBoundingClientRect(), r = el.getBoundingClientRect(), k = cv.width / b.width, copy = document.createElement('canvas');
    copy.width = Math.round(r.width * k); copy.height = Math.round(r.height * k);
    copy.getContext('2d').drawImage(cv, (r.left - b.left) * k, (r.top - b.top) * k, copy.width, copy.height, 0, 0, copy.width, copy.height);
    copy.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; q.away = true; this.paint(); el.append(copy);
    return () => { copy.remove(); q.away = false; this.kick(); };
  }
  async photo(q) {
    const src = q.el.dataset.photo, im = ready(src) ?? await loadPhoto(src); if (this.dead) return; const g = this.g;
    q.tex = g.createTexture(); g.bindTexture(g.TEXTURE_2D, q.tex); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    q.aspect = im.naturalWidth / im.naturalHeight; this.kick();
  }

  frame(now) {
    if (this.seen === false) return;
    const { g, u, lamp } = this, cv = this.el.cv, still = this.mq.matches, box = cv.getBoundingClientRect(); if (!box.width) return;
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000); this.last = now; this.t0 ??= now; const age = still ? 0 : (now - this.t0) / 1000, t = still ? 9 : age + 0.4, ease = (r) => (still ? 1 : 1 - Math.exp(-dt * r));
    this.paper += ((this.isLight() ? 1 : 0) - this.paper) * ease(5);
    // Light and pose lean toward the pointer.
    const a = still ? null : this.at, lx = a ? ((a[0] - box.left) / box.width) * 2 - 1 : 0, ly = a ? clamp(1 - ((a[1] - box.top) / box.height) * 2, -1.5, 1.5) : 0;
    lamp[0] += (lx - lamp[0]) * ease(3); lamp[1] += (ly - lamp[1]) * ease(3);
    this.pace(dt, !still && age > 1.5, 0.85, 0.6);
    const px = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(5e6 / (box.width * box.height))) * this.scale, w = Math.round(box.width * px), h = Math.round(box.height * px);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    g.viewport(0, 0, w, h); g.scissor(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
    g.uniform2f(u('uRes'), w, h); g.uniform1f(u('uPx'), px); g.uniform1f(u('uTime'), t); g.uniform1f(u('uPaper'), this.paper); g.uniform2f(u('uLamp'), lamp[0], lamp[1]);
    g.uniform1f(u('uGrain'), this.grain); g.uniform1f(u('uSeed'), still ? 3 : Math.floor(now / 70) % 97);
    const calm = this.el.calm?.getBoundingClientRect(); g.uniform4f(u('uCalm'), ...(calm ? [calm.left - box.left, calm.top - box.top, calm.width, calm.height] : [0, 0, 0, 0]));
    for (const q of this.panels) {
      const r = q.el.getBoundingClientRect(); if (!r.width || (!still && (r.bottom < 0 || r.top > window.innerHeight)) || (q.kind === 'photo' && !q.tex) || q.away) continue;
      // With several pictures on a page, the one you point at moves and the rest barely do.
      const on = a && a[0] > r.left && a[0] < r.right && a[1] > r.top && a[1] < r.bottom; q.near = (q.near ?? 1) + ((this.panels.length < 2 ? 1 : on ? 1.4 : 0.35) - (q.near ?? 1)) * ease(4);
      const [kind, yaw, pitch, roll] = SUBJECTS[q.kind], x = r.left - box.left, y = r.top - box.top;
      // The fork's sound starts as a jumble and settles; the small target slides aside.
      const own = q.kind === 'fork' ? 1 - smooth((t - 1.2) / 3.2) : q.kind === 'targets' ? lamp[0] * q.near : q.kind === 'broken' ? 1 : 0;
      if (q.tex) { g.bindTexture(g.TEXTURE_2D, q.tex); g.uniform1f(u('uAspect'), q.aspect); }
      g.uniform1i(u('uKind'), kind); g.uniform1f(u('uFlip'), q.flip ? 1 : 0); g.uniform4f(u('uRect'), x, y, r.width, r.height); g.uniform3f(u('uPos'), ...q.at); g.uniform4f(u('uEdge'), ...q.edges);
      g.uniform4f(u('uTurn'), yaw + lamp[0] * 0.22 * q.near + Math.sin(age * 0.35) * 0.07, pitch - lamp[1] * 0.12 * q.near + Math.sin(age * 0.27) * 0.04, roll + Math.sin(age * 0.21) * 0.02, own);
      g.scissor(Math.floor(x * px), Math.floor(h - (y + r.height) * px), Math.ceil(r.width * px) + 1, Math.ceil(r.height * px) + 1);
      g.drawArrays(g.TRIANGLES, 0, 3);
    }
    if (!still) this.kick();
  }
}
