#version 300 es
precision highp float; uniform vec2 uRes; uniform int uKind; uniform vec2 uJit; uniform sampler2D uRelief; out vec4 o;
#define K uKind
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}
float n3(vec3 p){return (vn(p.xy*1.1+p.z*.7)+vn(p.yz*1.3+p.x*.6)+vn(p.zx*1.2-p.y*.8))/3.;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float disc(vec3 p,float r,float h,float e){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r-e,h-e);return min(max(d.x,d.y),0.)+length(max(d,0.))-e;}
float rod(vec3 p,float h,float r){p.y-=clamp(p.y,-h,h);return length(p)-r;}
float bx(vec3 p,vec3 b,float e){vec3 d=abs(p)-b+e;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.)-e;}
// ---- hourglass
float R(float y){float h=abs(y);return .034+.335*pow(smoothstep(0.,.44,h),.9)-.05*smoothstep(.46,.68,h);}
float hourFrame(vec3 p){vec3 q=p;q.y=abs(q.y);float d=disc(q-vec3(0,.775,0),.50,.050,.022);d=min(d,disc(q-vec3(0,.705,0),.415,.028,.014));
  for(int i=0;i<3;i++){float a=.36+float(i)*2.0944;vec3 s=p-vec3(cos(a)*.425,0.,sin(a)*.425);float t=.021+.010*exp(-pow(abs(s.y)/.075,2.))+.012*exp(-pow((abs(s.y)-.52)/.05,2.))+.010*exp(-pow((abs(s.y)-.62)/.03,2.));d=min(d,rod(s,.70,t));}
  return d;}
float hourSand(vec3 p){float r=length(p.xz),w=r-(R(p.y)-.018);float up=max(max(w,p.y-(.135+.42*r+.012*fbm(p.xz*7.))),.012-p.y);float dn=max(max(w,p.y+.300+.62*r+.012*fbm(p.xz*9.)),-p.y-.68);return min(up,dn)*.62;}
float hourGlass(vec3 p){return max(length(p.xz)-R(p.y),abs(p.y)-.68)*.62;}
// ---- sieve
const vec3 ST[11]=vec3[](vec3(-.30,.16,.115),vec3(.10,.27,.15),vec3(.36,-.05,.10),vec3(-.06,-.16,.13),vec3(-.44,-.18,.075),vec3(.24,-.32,.085),vec3(-.24,-.42,.07),vec3(.47,.24,.065),vec3(-.12,.45,.06),vec3(.02,.05,.055),vec3(-.52,.08,.05));
float stones(vec3 p){float d=9.;for(int i=0;i<11;i++){vec3 s=ST[i];vec3 q=p-vec3(s.x,-.075+s.z*.62,s.y);float a=float(i)*1.7;q.xz=rot(a)*q.xz;q.xy=rot(.3*sin(a*3.))*q.xy;vec3 e=vec3(1.18,.78,.95)*s.z;float k=length(q/e);d=min(d,(k-1.)*s.z*.72+.022*s.z/.1*(n3(q*16.+a*5.)-.5));}return d*.8;}
float sieve(vec3 p){float r=length(p.xz);vec2 d=abs(vec2(r-.80,p.y-.015))-vec2(.022,.135)+.012;float w=min(max(d.x,d.y),0.)+length(max(d,0.))-.012;w=min(w,length(vec2(r-.825,p.y-.150))-.024);w=min(w,length(vec2(r-.822,p.y+.105))-.020);return w;}
float pile(vec3 p){float r=length(p.xz*vec2(1.,1.15));float h=.30*exp(-r*r*5.2)+.055*exp(-r*r*1.3)+.018*fbm(p.xz*8.);return (p.y+1.12-h)*.7;}
// ---- a fishing hook, baited with a block
float cone(vec3 p,vec3 a,vec3 b,float r0,float r1){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return (length(q-d*h)-mix(r0,r1,h))*.9;}
float hook(vec3 p){vec2 c=p.xy-vec2(-.10,-.36);float d=cone(p,vec3(.26,.62,0.),vec3(.26,-.36,0.),.046,.052);
  float arc=c.y<0.?length(vec2(length(c)-.36,p.z))-.052:9.;d=min(d,arc);d=min(d,cone(p,vec3(-.46,-.36,0.),vec3(-.43,.44,0.),.052,.004));
  d=min(d,cone(p,vec3(-.435,.27,0.),vec3(-.31,.11,0.),.030,.004)); // the barb
  vec3 e=p-vec3(.26,.725,0.);d=min(d,length(vec2(length(e.xy)-.085,e.z))-.032);
  float x=.26+.10*sin((p.y-.80)*2.2);d=min(d,max(length(vec2(p.x-x,p.z-.02))-.011,.80-p.y)*.9); // the line
  d=min(d,rod((p-vec3(.265,.835,.01))*1.,.030,.026));return d;}
const float BS=.25;
vec3 onBlock(vec3 p){vec3 q=p-vec3(-.45,-.17,.0);q.xz=rot(1.02)*q.xz;q.xy=rot(.10)*q.xy;return q;}
float block(vec3 p){return bx(onBlock(p),vec3(BS),.010);}
float tone(vec3 p){ // big pixels: an uneven lighter layer on top, earth below
  vec3 q=onBlock(p),a=abs(q);bool top=a.y>a.x&&a.y>a.z;vec2 f=top?q.xz:a.x>a.z?vec2(q.z,q.y)+vec2(3.*BS,0.):q.xy+vec2(9.*BS,0.);vec2 c=floor(f/BS*4.+.001);float n=h1(c+5.);
  float grass=top?1.:step(3.-floor(h1(vec2(c.x,2.))*2.2),c.y);vec2 e=abs(fract(f/BS*4.)-.5);return mix(.42+.42*n,.95+.50*n,grass)*mix(1.,.55,smoothstep(.42,.48,max(e.x,e.y)));}
// ---- a cup
float cupR(float y){return .085+.345*pow(smoothstep(-.16,.62,y),.62)+.030*smoothstep(.56,.74,y);}
float cup(vec3 p){float r=length(p.xz),a=atan(p.z,p.x),lobes=.016*cos(a*14.)*smoothstep(-.10,.0,p.y)*smoothstep(.30,.16,p.y);
  float w=abs(r-cupR(p.y)-lobes)-.018;float d=max(w,max(p.y-.72,-.13-p.y))*.6;d=min(d,length(vec2(r-cupR(.72),p.y-.72))-.028);d=min(d,length(vec2(r-cupR(.34)-.004,p.y-.34))-.014);
  d=min(d,max(r-(.050+.050*smoothstep(-.32,-.12,p.y)+.10*smoothstep(-.34,-.52,p.y)),abs(p.y+.30)-.22)*.7);d=min(d,length(p-vec3(0,-.27,0))*1.-.092);
  d=min(d,disc(p-vec3(0,-.545,0),.215,.030,.014));d=min(d,disc(p-vec3(0,-.70,0),.275,.125,.016));d=min(d,disc(p-vec3(0,-.845,0),.335,.030,.012));
  vec3 q=vec3(abs(p.x),p.yz)-vec3(.435,.345,0.);q.xy=rot(-.25)*q.xy;float k=length(q.xy*vec2(1.12,.86));float hd=length(vec2(k-.205,q.z))-.028;d=min(d,max(hd,cupR(p.y)-r)*.8);return d;}
float scene(vec3 p,out float id){id=0.;float d;
  if(K==1){d=hourFrame(p);float s=hourSand(p);if(s<d){d=s;id=1.;}return d;}
  if(K==2){d=sieve(p);float s=stones(p);if(s<d){d=s;id=1.;}return d;}
  if(K==4){d=hook(p);float s=block(p);if(s<d){d=s;id=1.;}return d;}
  if(K==5)return cup(p);
  return 9.;}
float map(vec3 p){float i;return scene(p,i);}
vec3 nrm(vec3 p){vec2 e=vec2(.0016,0.);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}
float shade(vec3 p,vec3 n,vec3 L,vec3 V){float sh=1.,t=.02;for(int i=0;i<48;i++){float h=map(p+n*.006+L*t);sh=min(sh,11.*h/t);t+=clamp(h,.008,.06);if(sh<.01||t>2.2)break;}sh=clamp(sh,0.,1.);
  float ao=0.,s=1.;for(int i=1;i<6;i++){float h=.035*float(i);ao+=(h-map(p+n*h))*s;s*=.72;}ao=clamp(1.-2.4*ao,0.,1.);
  float d=max(dot(n,L),0.);return d*sh*.86+.13*ao*(.5+.5*n.y)+.05*ao+pow(max(dot(n,normalize(L+V)),0.),22.)*.30*sh+pow(1.-max(dot(n,V),0.),3.)*.20*ao;}
// ---- the two prints: x light, y density
vec2 human(vec2 p){ // the opening print, seen closer, so each ridge is wide enough for a few grains
  p=rot(-.10)*p; vec2 c=p*vec2(.80,.98)*.27+vec2(.01,-.05); vec2 uv=vec2(.22+.56*(c.x/.80+.5),.16+.68*(.5-c.y/.98));
  vec3 d=textureLod(uRelief,uv,2.2).rgb;float u=p.x/.80,v=-p.y/.98,r=pow(abs(u),2.3)+pow(abs(v),2.3);float lit=.62-(d.r-.5)*1.2-(d.g-.5)*1.0-(u*.16+v*.14);return vec2(lit,smoothstep(.40,.52,d.b)*step(r,1.));}
float oct(vec2 p){p=abs(p);return max(max(p.x,p.y),(p.x+p.y)*.7071);}
float ridge(vec2 p){ // height of the machine's print
  vec2 c=(p-vec2(.02,.10))*vec2(1.,.80);float N=9.5;float f=oct(c)*N;float ring=floor(f);float w=abs(fract(f)-.5);float on=smoothstep(.36,.22,w);
  // breaks in the rings, on straight runs, each ending in a pad
  float side=abs(c.x)>abs(c.y)?step(0.,c.x):2.+step(0.,c.y);float along=abs(c.x)>abs(c.y)?c.y:c.x;float g=h1(vec2(ring,side)+3.);float at=(g-.5)*ring/N*.9;float gap=h1(vec2(ring,side)+11.)<.62&&ring>1.?1.:0.;
  float e=abs(along-at)*N;on*=1.-gap*smoothstep(1.25,1.05,e);
  vec2 q=vec2((e-1.55),(fract(f)-.5)*1.);float pad=gap*smoothstep(.62,.46,length(q));
  // some runs are bridged to the next ring
  float b=h1(vec2(ring,side)+23.);float bat=(b-.5)*ring/N*1.2;float br=b>.55&&ring>1.?smoothstep(.30,.20,abs(along-bat)*N):0.;
  return max(max(on,pad),br);}
vec2 machine(vec2 p){p=rot(.10)*p;float u=p.x/.80,v=p.y/.98,r=pow(abs(u),2.3)+pow(abs(v),2.3);float e=.006;float h=ridge(p);vec2 g=vec2(ridge(p+vec2(e,0))-ridge(p-vec2(e,0)),ridge(p+vec2(0,e))-ridge(p-vec2(0,e)));vec3 n=normalize(vec3(-g*.75,1.));float lit=clamp(dot(n,normalize(vec3(-.55,.62,.62)))*.98,0.,1.)-(u*.14-v*.12);return vec2(lit,step(.45,h)*step(r,1.));}
void main(){
  vec2 p=(gl_FragCoord.xy+uJit)/uRes*2.-1.; vec3 res=vec3(0.,.5,0.); // light, depth, density
  vec3 L=normalize(vec3(-.58,.62,.56));
  if(K==1||K==2||K>3){
    float pitch=K==1?.24:K==2?.60:K==4?.16:.30,scale=1.10;vec2 c=p/ (1./scale);vec3 sh=K==2?vec3(0.,-.42,0.):K==4?vec3(-.14,.06,0.):vec3(0.);
    vec3 ro=vec3(c+sh.xy,3.),rd=vec3(0.,0.,-1.);
    mat2 T=rot(pitch);
    vec3 a=ro,b=rd,l=L,v=vec3(0,0,1);a.yz=T*a.yz;b.yz=T*b.yz;l.yz=T*l.yz;v.yz=T*v.yz;
    if(K>3){mat2 Y=rot(K==4?-.42:.30);a.xz=Y*a.xz;b.xz=Y*b.xz;l.xz=Y*l.xz;v.xz=Y*v.xz;}
    float t=0.,d,id;bool hit=false;for(int i=0;i<220;i++){d=scene(a+b*t,id);if(d<.0007){hit=true;break;}t+=d*.8;if(t>6.)break;}
    float zt=t;if(hit){vec3 q=a+b*t,n=nrm(q);float li=shade(q,n,l,v);if(K==1&&id>.5)li=li*1.02+.05;if(K==4&&id>.5)li=(li*1.05+.07)*tone(q);if(K==4&&id<.5)li=li*1.1+.04;if(K==1&&id<.5)li*=.80;if(K==2&&id>.5)li=li*1.22+.05;if(K==2&&id<.5)li*=.80;res=vec3(li,(3.-t)*.5+.5,1.);}
    if(K==2){ // the mesh, seen where nothing solid is in front of it
      float tm=(-.075-a.y)/b.y;vec3 q=a+b*tm;if(length(q.xz)<.79&&(!hit||tm<t)){vec2 g=abs(fract(q.xz*17.)-.5);float wire=smoothstep(.36,.44,max(g.x,g.y));float so=1.;float tt=.02;for(int i=0;i<30;i++){float h=map(q+vec3(0,.012,0)+l*tt);so=min(so,9.*h/tt);tt+=clamp(h,.01,.08);}so=clamp(so,0.,1.);res=vec3(.20+.42*so,(3.-tm)*.5+.5,wire*.80);zt=tm;}
      // the heap underneath
      if(res.z<.02){float s=0.,e;bool ok=false;for(int i=0;i<160;i++){e=pile(a+b*s);if(e<.001){ok=true;break;}s+=e;if(s>7.)break;}vec3 q=a+b*s;float r=length(q.xz);if(ok&&r<1.05){vec2 k=vec2(.004,0.);vec3 n=normalize(vec3(pile(q+k.xyy)-pile(q-k.xyy),pile(q+k.yxy)-pile(q-k.yxy),pile(q+k.yyx)-pile(q-k.yyx)));float li=max(dot(n,l),0.)*.75+.08;li*=mix(1.,.55,smoothstep(.9,.0,abs(r-.25)));res=vec3(li,.5,smoothstep(1.02,.30,r+.35*(fbm(q.xz*5.)-.5)));}}}
    if(K==1){float s=0.,e;bool ok=false;for(int i=0;i<200;i++){e=hourGlass(a+b*s);if(e<.0008){ok=true;break;}s+=e*.8;if(s>6.)break;}
      if(ok&&(!hit||s<t)){vec3 q=a+b*s;vec2 k=vec2(.002,0.);vec3 n=normalize(vec3(hourGlass(q+k.xyy)-hourGlass(q-k.xyy),hourGlass(q+k.yxy)-hourGlass(q-k.yxy),hourGlass(q+k.yyx)-hourGlass(q-k.yyx)));float f=pow(1.-abs(dot(n,v)),2.2);
        vec3 wn=n;wn.yz=transpose(T)*wn.yz;float st=smoothstep(.10,.0,abs(wn.x+.62))*smoothstep(-.35,.1,wn.y+.15)*.9+smoothstep(.05,.0,abs(wn.x-.70))*.35;float g=clamp(f*.95+st,0.,1.);if(!hit||hourFrame(a+b*t)>.004)res=mix(res,vec3(.62+.38*st+.15*f,(3.-s)*.5+.5,max(res.z,g)),clamp(g*1.1,0.,1.));}}
  }
  if(K==3){vec2 q=(p-vec2(-.47,.07))/vec2(.56),m=(p-vec2(.49,-.07))/vec2(.56);vec2 a=human(q),b=machine(m);res=a.y>.01&&abs(q.x)<1.&&abs(q.y)<1.?vec3(a.x,.5,a.y):vec3(b.x,.5,b.y*step(abs(m.y),1.));}
  o=vec4(clamp(res,0.,1.),1.);
}
