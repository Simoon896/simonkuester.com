#version 300 es
// The desert behind the About page: one great dune with three winding arms, smaller dunes around it and more far off.
// uPass 0 lays out the ground from above (its height, into a texture); the other passes look at it from low down and write
// what the page needs to light it from any side: which way each spot faces, how far off it is, and how high the land
// stands between it and the sun, for suns from the left (uSun 0) round the back to the right (uSun pi).
precision highp float; uniform vec2 uRes,uJit; uniform vec4 uSpan; uniform int uPass; uniform float uSun; uniform sampler2D uLand; out vec4 o;
const float HOR=-.30,F=1.75,EYE=1.75,SIZE=140.; const vec2 FROM=vec2(-70.,-4.);
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float smax(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return max(a,b)+h*h*k*.25;}
// one train of dunes: a long climb on the windward side, a sharp crest, a short steep fall
float dune(float u){float k=fract(u);return k<.68?pow(smoothstep(0.,1.,k/.68)*.45+.55*k/.68,1.25):pow(1.-(k-.68)/.32,1.18);}
// an arm of the great dune: a crest that winds from a to b (c bends it), hA high at a and hB at b, falling away at the angle sand rests at
float arm(vec2 p,vec2 a,vec2 c,vec2 b,float hA,float hB,float dip,float wind){
  float best=-9.;vec2 was=a;const int M=40;
  for(int i=1;i<=M;i++){float t=float(i)/float(M);vec2 q=mix(mix(a,c,t),mix(c,b,t),t);vec2 d=normalize(mix(c-a,b-c,t));q+=vec2(d.y,-d.x)*wind*sin(t*6.6)*sqrt(t*(1.-t))*2.;
    vec2 e=q-was,w=p-was;float k=clamp(dot(w,e)/dot(e,e),0.,1.),s=(float(i)-1.+k)/float(M),r=length(w-e*k),side=sign(e.x*w.y-e.y*w.x);
    float h=mix(hA,hB,s)-dip*sin(3.14159*s)*(1.+.25*sin(s*13.));
    float fall=(side>0.?.80:.62)*r/(1.+.030*r); best=max(best,h-fall);was=q;}
  return best;}
float land(vec2 p){
  float x=p.x,z=p.y,near=1.-smoothstep(16.,30.,z);
  float a=dune(x/8.5+.55*sin(z*.17+.9)+.14*sin(z*.45+x*.12)+.32)*(.25+.95*vn(p*.09+3.))*.95;
  float b=dune(x/3.3-z*.12+.45*sin(z*.33+1.7)+.4)*.20*(.2+vn(p*.21+9.))*near;
  float far=dune(x/21.+.30*sin(z*.10+1.)+.10)*4.6*smoothstep(26.,46.,z)*(.35+.85*vn(vec2(x*.05+5.,z*.06)));
  vec2 top=vec2(5.4,16.);
  float g=arm(p,top,vec2(-3.2,10.5),vec2(1.0,1.2),5.6,.75,.95,.9);
  g=max(g,arm(p,top,vec2(9.,24.),vec2(24.,30.),5.6,2.2,1.4,1.4));
  g=max(g,arm(p,top,vec2(0.,21.),vec2(-15.,24.),5.6,.6,1.0,1.6));
  g=max(g,arm(p,vec2(17.,17.),vec2(17.,10.5),vec2(7.5,6.),2.9,-.4,.3,1.6)); // a lower one to the right
  g=max(g,arm(p,vec2(17.,17.),vec2(22.,20.),vec2(34.,20.),2.9,.4,.3,1.4));
  g=max(g,arm(p,vec2(-14.,17.),vec2(-15.,11.),vec2(-7.,7.),2.6,.2,.2,1.5)); // and to the left
  g=max(g,arm(p,vec2(-14.,17.),vec2(-12.,25.),vec2(-24.,31.),2.6,.6,.3,1.4));
  return smax(a+b+far,g,.55);}
float H(vec2 p){return textureLod(uLand,(p-FROM)/SIZE,0.).r;}
void main(){
  if(uPass==0){o=vec4(land(FROM+gl_FragCoord.xy/uRes*SIZE),0.,0.,1.);return;}
  vec2 s=mix(uSpan.xy,uSpan.zw,(gl_FragCoord.xy+uJit)/uRes);
  vec3 ro=vec3(0.,EYE,0.),rd=vec3(s.x/F,(s.y-HOR)/F,1.);
  float z=2.2,pz=z;bool hit=false;for(int i=0;i<1400;i++){vec3 q=ro+rd*z;if(q.y<H(q.xz)){hit=true;break;}pz=z;z*=1.0025;if(z>68.)break;}
  if(!hit){o=vec4(0.);return;}
  for(int i=0;i<10;i++){float m=.5*(z+pz);vec3 q=ro+rd*m;if(q.y<H(q.xz))z=m;else pz=m;}
  vec3 q=ro+rd*z;
  if(uPass==1){float e=.035+.0022*z;vec3 n=normalize(vec3(H(q.xz-vec2(e,0))-H(q.xz+vec2(e,0)),2.*e,H(q.xz-vec2(0,e))-H(q.xz+vec2(0,e))));
    // wind ripples, close by and on the gentler slopes
    float near=1.-smoothstep(5.,17.,z),ph=q.x*17.+3.2*vn(q.xz*.9)+6.*vn(q.xz*.4)+q.z*7.;n=normalize(n+vec3(-cos(ph),0.,-.35*cos(ph))*.035*near*smoothstep(.80,.93,n.y));
    o=vec4(n.x*.5+.5,n.z*.5+.5,z/70.,1.);return;}
  vec2 d=vec2(-cos(uSun),sin(uSun));float up=0.;for(float t=.05;t<30.;t*=1.055){vec2 r=q.xz+d*t;up=max(up,(H(r)-H(q.xz)-.012)/t);}
  o=vec4(atan(up),0.,0.,1.);
}
