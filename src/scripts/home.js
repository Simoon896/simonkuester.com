import { Scene, FULL, openGL, program, loadRelief, ready } from './scene.js';
// A fingerprint, lit like a landscape. Its relief comes from a baked texture (slopes in red and green, height in blue).
const FRAG = `precision highp float;
uniform vec2 uRes; uniform float uTime,uGrow,uGrain,uSeed; uniform vec2 uLight; uniform sampler2D uTex; uniform float uNarrow,uPaper;
out vec4 o;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}
const float AMP=.0125;
vec3 R,C,ax,t1,t2;
vec2 uvOf(vec3 q){float d=1.+dot(q,ax);return vec2(.5,.5)+.46*vec2(dot(q,t1),-dot(q,t2))/d*1.18;}
float grown(vec2 uv){float d=length(uv-.5)*1.15+.10*vn(uv*7.);return smoothstep(0.,.16,uGrow*1.05-d);}
float hgt(vec3 q,float lod){vec2 uv=uvOf(q);return textureLod(uTex,uv,lod).b*grown(uv);}
void main(){
  vec2 px=gl_FragCoord.xy; vec2 p=(px-.5*uRes)/uRes.y; float asp=uRes.x/uRes.y;
  // camera
  vec3 ro=vec3(0.,0.,4.); vec3 rd=normalize(vec3(p,-2.15));
  float br=.012*sin(uTime*.35);
  if(uNarrow>.5){R=vec3(1.12,1.25,.85);C=vec3(0.,-1.56+br,-.1);}
  else{R=vec3(2.75,1.62,1.25);C=vec3(0.,-1.96+br,-.45);}
  float w=.05*sin(uTime*.16)+uLight.x*.035;
  ax=normalize(vec3(-.02+w,uNarrow>.5?.62:.74,uNarrow>.5?.78:.67)); t1=normalize(cross(vec3(.34,1.,0.),ax)); t2=cross(ax,t1);
  vec3 a=(ro-C)/R,b=rd/R; float bb=dot(b,b),ab=dot(a,b);
  float ro2=1.+AMP; float disc=ab*ab-bb*(dot(a,a)-ro2*ro2);
  // light in screen space, floating just in front of the surface
  vec3 L=vec3(uLight.x*asp*.5*1.75,uLight.y*.5*1.75,1.02);
  // backdrop: dyed cloth, dim, catching a little of the light
  vec2 bp=p*uRes.y/1.0;
  float weave=vn(vec2(px.x*.9,px.y*.22))*.5+vn(vec2(px.x*.22,px.y*.9))*.5;
  float cloud=fbm(p*2.2+vec2(uTime*.012,0.));
  float pool=exp(-dot(p-uLight*vec2(asp,1.)*.5,p-uLight*vec2(asp,1.)*.5)*2.4);
  vec3 bg=mix(vec3(.008,.0016,.004),vec3(.050,.0065,.012),clamp(cloud*1.25-.30+.42*pool,0.,1.));
  bg*=.766+.468*weave; bg+=vec3(.020,.003,.004)*pool*weave;
  vec3 pb=mix(vec3(.40,.345,.305),vec3(.78,.72,.66),clamp(cloud*1.2-.1+.35*pool,0.,1.))*(.873+.234*weave); bg=mix(bg,pb,uPaper);
  vec3 col=bg;
  if(disc>0.){
    float s=sqrt(disc),t0=(-ab-s)/bb,tO=(-ab+s)/bb;
    float di=ab*ab-bb*(dot(a,a)-1.); float tE=di>0.?(-ab-sqrt(di))/bb+.0005:tO;
    float foc=abs(t0-(uNarrow>.5?3.42:3.30)); float cosv=max(s/(sqrt(bb)*1.),.06);
    float lod=clamp(log2(2560.*.30*t0/2.15/uRes.y/ max(R.x*.9,.1)/sqrt(cosv))+foc*3.4,0.,6.);
    float dt=(tE-t0)/44.,t=t0,hit=-1.; float j=h1(px+uSeed)*.9; t+=dt*j*.0;
    float prev=t0;
    for(int i=0;i<46;i++){vec3 q=a+b*t;float r=length(q);if(r-1.<AMP*hgt(q/r,lod)){hit=t;break;}prev=t;t+=dt;}
    if(hit>0.){
      float lo=prev,hi=hit; for(int i=0;i<5;i++){float m=.5*(lo+hi);vec3 q=a+b*m;float r=length(q);if(r-1.<AMP*hgt(q/r,lod))hi=m;else lo=m;}
      t=hi; vec3 q=normalize(a+b*t); vec3 P=ro+rd*t; vec2 uv=uvOf(q); float g=grown(uv);
      vec3 T=textureLod(uTex,uv,lod).xyz; vec2 gr=(T.xy-.5)/.22*g; float H=T.z*g;
      vec3 n0=normalize(q/R); vec3 tu=normalize(t1-q*dot(q,t1)),tv=-normalize(t2-q*dot(q,t2));
      vec3 N=normalize(n0-.62*(gr.x*tu+gr.y*tv)); vec3 V=-rd;
      float ndv=max(dot(N,V),0.); float f0=pow(1.-max(dot(n0,V),0.),3.);
      // key light
      vec3 Ld=L-P; float d2=dot(Ld,Ld); Ld/=sqrt(d2); float att=1./(1.+d2*2.6+d2*d2*2.2); 
      vec3 Hh=normalize(Ld+V); float nl=max(dot(N,Ld),0.); float wrap=max((dot(N,Ld)+.35)/1.35,0.);
      float sp=pow(max(dot(N,Hh),0.),46.),sp2=pow(max(dot(N,Hh),0.),9.);
      // cool rim from behind left, warm kicker from right
      vec3 Lr=normalize(vec3(-.72,.62,-.55)); float rim=pow(max(dot(N,normalize(Lr+V*.45)),0.),6.)*smoothstep(.25,1.,1.-max(dot(n0,V),0.));
      vec3 Lk=normalize(vec3(.9,.25,.1)); float kick=max(dot(N,Lk),0.);
      float ao=mix(.16,1.,smoothstep(.08,.55,H/ max(g,.001)*g+ (1.-g)*.5));
      // mica-dust iridescence: hue turns with angle and ridge height
      float ph=dot(N,Hh)*1.9+ndv*.75+H*.35+fbm(uv*9.)*.5;
      vec3 iri=.5+.5*cos(6.2831*(ph*vec3(.86,1.,1.16)+vec3(.02,.30,.62)));
      vec3 base=mix(vec3(.30,.028,.030),vec3(.93,.36,.17),smoothstep(.15,.85,H));
      base=mix(base,base*(.55+1.1*iri),.55);
      float dust=vn(uv*900.)*.6+vn(uv*420.)*.4; base*=.72+.56*dust;
      vec3 k=vec3(1.,.83,.66);
      col=base*ao*(vec3(.026,.010,.014)+k*wrap*att*1.7);
      col+=k*att*ao*(sp*1.25+sp2*.30)*mix(vec3(1.,.72,.46),.35+1.0*iri,.55)*(.6+.8*dust);
      col+=vec3(.42,.62,1.)*rim*(.85+.5*dust)*ao*.95;
      col+=vec3(.75,.10,.12)*kick*ao*.10;
      col+=vec3(.55,.75,1.)*f0*f0*.10;
      // haze over the far, soft part
      col=mix(col,bg*1.1,smoothstep(.55,1.25,foc)*.45);
      col=mix(bg,col,smoothstep(0.,1.,disc/bb*uRes.y/900.*7.));
    }
  }
  // film
  col*=1.-.42*dot(p*vec2(.62,.9),p*vec2(.62,.9))*1.6;
  col=col*1.25; col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14); col=pow(clamp(col,0.,1.),vec3(1./2.2));
  float gsz=max(uRes.y/900.,1.);
  vec2 gp=floor(px/gsz*1.)+uSeed*vec2(37.,91.);
  float gn=(h1(gp)+h1(gp*1.7+5.)+h1(gp+91.7)-1.5)*.66+ (vn(gp*.55)-.5)*.5;
  col=mix(col,min(col*1.02,1.),uPaper);
  float lum=dot(col,vec3(.3,.6,.1)); col+=gn*uGrain*(.045+.11*sqrt(max(lum,0.))*(1.-lum*.6));
  o=vec4(col,1.);
}
`;

export class Home extends Scene {
  static programs = [[FULL, FRAG]];
  mount() {
    this.rest = [0, -0.24]; this.lamp = [-1.1, 0.4]; this.aim = null;
    const { stage, cv } = this.el;
    this.on(stage, 'pointermove', (e) => { const r = stage.getBoundingClientRect(); this.aim = [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2]; this.kick(); });
    this.on(stage, 'pointerleave', () => { this.aim = null; this.kick(); });
    this.start(cv).catch((e) => this.fail(e));
  }
  async start(cv) {
    const im = ready(this.relief) ?? await loadRelief(this.relief); if (this.dead) return;
    const g = (this.gl = openGL(cv)), { p, u } = program(g, FULL, FRAG); this.u = u; g.useProgram(p);
    g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    this.g = g;
    this.watch(new ResizeObserver(() => this.kick()), cv);
    this.watch(new IntersectionObserver((es) => { this.seen = es[es.length - 1].isIntersecting; this.kick(); }), cv);
    this.kick();
  }
  frame(now) {
    if (this.seen === false) return;
    const { g, u, aim } = this, cv = this.el.cv, still = this.mq.matches;
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000); this.last = now; this.t0 ??= now; const t = (now - this.t0) / 1000;
    const ease = (r) => (still ? 1 : 1 - Math.exp(-dt * r));
    // The light follows the pointer; left alone, it wanders.
    const to = aim ?? (still ? this.rest : [this.rest[0] + 0.42 * Math.sin(t * 0.31), this.rest[1] + 0.10 * Math.sin(t * 0.47)]);
    const k = ease(3.2) * (still || aim ? 1 : 0.45);
    this.lamp = [this.lamp[0] + (to[0] - this.lamp[0]) * k, this.lamp[1] + (to[1] - this.lamp[1]) * k];
    this.paper += ((this.isLight() ? 1 : 0) - this.paper) * ease(5);
    this.pace(dt, !still && t > 1.5, 0.8, 0.5);
    const s = Math.min(window.devicePixelRatio || 1, 1.5) * this.scale, w = Math.max(2, Math.round(cv.clientWidth * s)), h = Math.max(2, Math.round(cv.clientHeight * s));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    // the ridges grow outward over the first four seconds of a visit; coming back, they are already there
    const x = document.documentElement.classList.contains('arrived') ? 1 : Math.min(1, t / 4.2);
    g.viewport(0, 0, w, h);
    g.uniform2f(u('uRes'), w, h); g.uniform2f(u('uLight'), this.lamp[0], this.lamp[1]); g.uniform1f(u('uTime'), still ? 3 : t);
    g.uniform1f(u('uGrow'), still ? 1.3 : 0.04 + 0.66 * (1 - Math.pow(1 - x, 1.8)));
    g.uniform1f(u('uGrain'), this.grain); g.uniform1f(u('uSeed'), still ? 3 : Math.floor(now / 70) % 97); g.uniform1f(u('uPaper'), this.paper);
    g.uniform1f(u('uNarrow'), cv.clientWidth < cv.clientHeight * 0.8 ? 1 : 0);
    g.drawArrays(g.TRIANGLES, 0, 3);
    if (!still) this.kick();
  }
}
