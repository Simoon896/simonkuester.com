#version 300 es
// The desert under the About story: dunes seen from low down, lit from the left like the carved pictures.
// uTall draws the tall dune with the footprints instead. Out: light, nearness, how thickly the grains lie.
precision highp float; uniform vec2 uRes,uJit; uniform vec4 uSpan; uniform float uTall; out vec4 o;
const float HOR=-.50,F=2.2,EYE=1.25; const vec3 L=normalize(vec3(-.80,.36,.10));
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
// one train of dunes: a long climb on the windward (left) side, a sharp crest, a short steep fall
float dune(float u){float k=fract(u);return k<.68?pow(smoothstep(0.,1.,k/.68)*.45+.55*k/.68,1.25):pow(1.-(k-.68)/.32,1.18);}
float land(vec2 p){
  float x=p.x,z=p.y;
  float a=dune(x/7.2+.62*sin(z*.16+.6)+.16*sin(z*.47+x*.13)+.10)*(.35+.95*vn(p*.085+3.));
  float b=dune(x/3.1-z*.10+.45*sin(z*.33+1.7)+.4)*.26*(.2+vn(p*.21+9.))*(1.-smoothstep(9.,20.,z));
  float far=dune(x/19.+.35*sin(z*.09)+.30)*3.1*smoothstep(17.,34.,z)*(.45+.75*vn(vec2(x*.045+5.,z*.05)));
  return a*.92+b+far;}
// ---- one tall dune with a winding crest, and the footprints of whoever climbed it
float crest(float z){return -.02+.36*sin(z*2.7+.5)*(1.-.35*z);}
float sole(vec2 q){float w=.30+.10*smoothstep(-.1,.5,q.y)-.09*exp(-pow((q.y+.18)/.25,2.));vec2 d=vec2(abs(q.x)-w+.24,abs(q.y)-1.+.24);return length(max(d,0.))+min(max(d.x,d.y),0.)-.24;}
vec2 step_(float t){float z=-1.15+t*2.05;return vec2(-.36+.25*sin(z*1.6+.2),z);}
float walk(vec2 p){float h=0.;for(int i=0;i<10;i++){float t=float(i)/10.6,s=i%2==0?1.:-1.;vec2 c=step_(t),d=normalize(step_(t+.02)-step_(t-.02));c+=vec2(d.y,-d.x)*.085*s;vec2 q=(p-c)/mix(.170,.125,t);if(dot(q,q)>3.)continue;
    q=vec2(dot(q,vec2(d.y,-d.x)),dot(q,d));q=rot(.12*s)*q;float e=sole(q);float in_=smoothstep(.06,-.14,e);h-=in_*(.085-.017*smoothstep(-.2,.6,sin(q.y*17.)));h+=.020*exp(-pow((e-.10)/.13,2.));}return h;}
float hill(vec2 p){float z=p.y,g=.10+1.40*smoothstep(-1.65,.85,z)*(1.-.6*smoothstep(.85,2.2,z)),d=p.x-crest(z);
  float h=g*(d>0.?exp(-d*1.05):exp(d*.80));return h+.0042*sin(d*52.+3.*vn(p*5.)+p.y*9.)*smoothstep(-.18,-.42,d);}
float H(vec2 p){return uTall>.5?hill(p)+walk(p):land(p);}
void main(){
  vec2 s=mix(uSpan.xy,uSpan.zw,(gl_FragCoord.xy+uJit)/uRes); bool tall=uTall>.5; float pitch=.50;
  vec3 ro=vec3(0.,EYE+land(vec2(0.,2.))*.4,0.),rd=vec3(s.x/F,(s.y-HOR)/F,1.);
  if(tall){rd=vec3(0.,-sin(pitch),cos(pitch));ro=vec3(s.x*2.0+.06,.62,0.)+s.y*2.0*vec3(0.,cos(pitch),sin(pitch))-rd*4.;}
  float z=tall?0.:2.6,pz=z;bool hit=false;for(int i=0;i<900;i++){vec3 q=ro+rd*z;if(q.y<H(q.xz)){hit=true;break;}pz=z;z=tall?z+.010:z*1.0036;if(z>60.)break;}
  if(!hit){o=vec4(0.,.5,0.,1.);return;}
  for(int i=0;i<9;i++){float m=.5*(z+pz);vec3 q=ro+rd*m;if(q.y<H(q.xz))z=m;else pz=m;}
  vec3 q=ro+rd*z;float e=tall?.006:.012+.0018*z;vec3 n=normalize(vec3(H(q.xz-vec2(e,0))-H(q.xz+vec2(e,0)),2.*e,H(q.xz-vec2(0,e))-H(q.xz+vec2(0,e))));
  // wind ripples, close by
  if(!tall){float near=1.-smoothstep(6.,15.,z);float ph=q.x*21.+3.2*vn(q.xz*1.5)+5.*vn(q.xz*.6)+q.z*3.;n=normalize(n+vec3(-cos(ph)*.10*near*smoothstep(.55,.85,n.y),0.,0.));}
  vec3 l=tall?normalize(vec3(-.80,.48,-.12)):L;
  float sh=1.;for(float t=tall?.012:.06;t<(tall?2.5:16.);t*=1.10){vec3 r=vec3(q.x,H(q.xz)+(tall?.003:.012),q.z)+l*t;sh=min(sh,.5+16.*(r.y-H(r.xz))/t);if(sh<0.)break;}sh=clamp(sh,0.,1.);
  float d=max(dot(n,l),0.);float li=.05+.10*n.y+d*sh*1.05;
  if(tall){float edge=smoothstep(2.4,1.8,q.z)*smoothstep(-.40,-.27,s.y)*smoothstep(1.,.80,abs(s.x)+.10*(vn(q.xz*5.)-.5));li=.09+li*.68-.10*smoothstep(.0,.9,abs(q.x-crest(q.z)));o=vec4(clamp(li,0.,1.),clamp(.5-q.z*.12,0.,1.),edge,1.);return;}
  li=mix(li,.34+.25*(li-.3),smoothstep(12.,52.,z)*.75);o=vec4(clamp(li,0.,1.),.5,1.,1.);
}
