'use strict';
// KinzaMan 3D: a small WebGL2 renderer. The road is simulated straight and bent
// in the vertex shader, so curves and hills never disturb collisions or shadows.
const lin=h=>[h>>16,h>>8&255,h&255].map(v=>(v/255)**2.2);
const scl=(m,x,y=x,z=x)=>[m[0]*x,m[1]*y,m[2]*z,m[3],m[4]*x,m[5]*y,m[6]*z,m[7],m[8]*x,m[9]*y,m[10]*z,m[11]];
const at3=(x,y,z,ry=0,s=1,sy=s,sz=s)=>scl(bone(unit,x,y,z,0,ry,0),s,sy,sz);
const mul4=(a,b)=>{const r=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let v=0;for(let k=0;k<4;k++)v+=a[k*4+j]*b[i*4+k];r[i*4+j]=v}return r};
const sub3=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm3=a=>{const l=Math.hypot(...a)||1;return [a[0]/l,a[1]/l,a[2]/l]};
function lookAt(e,t,up=[0,1,0]){const z=norm3(sub3(e,t)),x=norm3(cross3(up,z)),y=cross3(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot3(x,e),-dot3(y,e),-dot3(z,e),1])}
function persp(f,a,n,r){const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0])}
// Mesh builder. Vertex: position, normal, uv, colour, layer, gloss, emission.
// Emission -1 marks paint that takes the instance tint.
class MB{
 constructor(){this.v=[];this.mat(0xffffff)}
 mat(c,l=-1,g=.12,e=0,us=0){this.c=typeof c==='number'?lin(c):c;this.l=l;this.g=g;this.e=e;this.us=us;return this}
 vert(p,n,u){const c=this.c;this.v.push(p[0],p[1],p[2],n[0],n[1],n[2],u[0],u[1],c[0],c[1],c[2],this.l,this.g,this.e)}
 quad(a,b,c,d,uv=[0,0,1,1],n){
  n=n||norm3(cross3(sub3(b,a),sub3(d,a)));if(!isFinite(n[0]))n=[0,1,0];
  const [u,v,U,V]=uv,t=[[u,v],[U,v],[U,V],[u,V]],p=[a,b,c,d];
  for(const i of [0,1,2,0,2,3])this.vert(p[i],Array.isArray(n[0])?n[i]:n,t[i]);return this
 }
 // x,z centred, y at the base. faces: string of sides to omit (b = bottom).
 box(x,y,z,w,h,d,skip='b',top=1){
  const X=w/2,Z=d/2,T=X*top,Q=Z*top,k=this.us,f=(a,b)=>k?[0,0,a/k,b/k]:[0,0,1,1];
  const p=(a,b,c)=>[x+a,y+b,z+c];
  if(!skip.includes('f'))this.quad(p(-X,0,Z),p(X,0,Z),p(T,h,Q),p(-T,h,Q),f(w,h));
  if(!skip.includes('k'))this.quad(p(X,0,-Z),p(-X,0,-Z),p(-T,h,-Q),p(T,h,-Q),f(w,h));
  if(!skip.includes('r'))this.quad(p(X,0,Z),p(X,0,-Z),p(T,h,-Q),p(T,h,Q),f(d,h));
  if(!skip.includes('l'))this.quad(p(-X,0,-Z),p(-X,0,Z),p(-T,h,Q),p(-T,h,-Q),f(d,h));
  if(!skip.includes('t'))this.quad(p(-T,h,Q),p(T,h,Q),p(T,h,-Q),p(-T,h,-Q),f(w,d));
  if(!skip.includes('b'))this.quad(p(-X,0,-Z),p(X,0,-Z),p(X,0,Z),p(-X,0,Z),f(w,d));
  return this
 }
 // Surface of revolution from [y,radius] rows. Optional elliptical scale and transform.
 lathe(rows,n=16,o={}){
  const {x=0,y=0,z=0,sx=1,sz=1,axis='y',rep=1}=o,P=[];
  const put=(a,b,c)=>axis==='y'?[x+a,y+b,z+c]:axis==='x'?[x+b,y+a,z+c]:[x+a,y+c,z+b];
  const dir=(a,b,c)=>axis==='y'?[a,b,c]:axis==='x'?[b,a,c]:[a,c,b];
  const flip=axis!=='y';
  for(let j=0;j<rows.length;j++){const A=rows[Math.max(0,j-1)],B=rows[Math.min(rows.length-1,j+1)],row=[];
   let ny=A[1]-B[1],nr=B[0]-A[0];const l=Math.hypot(ny,nr)||1;ny/=l;nr/=l;
   for(let i=0;i<=n;i++){const a=i/n*tau,s=sin(a),c=cos(a),r=rows[j][1];row.push([put(r*s*sx,rows[j][0],r*c*sz),norm3(dir(nr*s/sx,ny,nr*c/sz)),[i/n*rep,j/(rows.length-1)]])}P.push(row)}
  for(let j=0;j+1<P.length;j++)for(let i=0;i<n;i++){const a=P[j][i],b=P[j][i+1],c=P[j+1][i+1],d=P[j+1][i];for(const q of flip?[a,c,b,a,d,c]:[a,b,c,a,c,d])this.vert(...q)}
  return this
 }
 cyl(x,y,z,r,h,n=14,axis='y',R=r){return this.lathe([[0,0],[0,r],[h,R],[h,0]].flatMap((p,i)=>i===1||i===2?[p,p]:[p]),n,{x,y,z,axis})}
 ball(x,y,z,rx,ry=rx,rz=rx,n=14){const r=[];for(let i=0;i<=8;i++){const a=i*PI/8;r.push([-ry*cos(a),sin(a)*rx])}return this.lathe(r,n,{x,y,z,sz:rz/rx})}
 tube(pts,r,n=8,taper=1){
  let prev,last;for(let i=0;i<pts.length;i++){const d=norm3(sub3(pts[Math.min(i+1,pts.length-1)],pts[Math.max(i-1,0)])),k0=last&&last[0]*d[0]+last[1]*d[1]+last[2]*d[2],u=last=norm3(last?last.map((v,k)=>v-d[k]*k0):cross3(Math.abs(d[1])>.9?[1,0,0]:[0,1,0],d)),w=cross3(d,u),q=mix(r,r*taper,i/(pts.length-1)),ring=[];
   for(let j=0;j<=n;j++){const a=j/n*tau,N=[0,1,2].map(k=>u[k]*cos(a)+w[k]*sin(a));ring.push([pts[i].map((v,k)=>v+N[k]*q),N,[j/n,i]])}
   if(prev)for(let j=0;j<n;j++)for(const q of [prev[j],prev[j+1],ring[j+1],prev[j],ring[j+1],ring[j]])this.vert(...q);prev=ring}return this
 }
 add(mesh,m){const v=mesh.v;for(let i=0;i<v.length;i+=14){const [x,y,z,a,b,c]=v.slice(i,i+6),n=norm3([m[0]*a+m[1]*b+m[2]*c,m[4]*a+m[5]*b+m[6]*c,m[8]*a+m[9]*b+m[10]*c]);this.v.push(m[0]*x+m[1]*y+m[2]*z+m[3],m[4]*x+m[5]*y+m[6]*z+m[7],m[8]*x+m[9]*y+m[10]*z+m[11],...n,...v.slice(i+6,i+14))}return this}
}
const G3=(()=>{
 const cv=document.createElement('canvas');cv.id='view3';cv.hidden=true;screenCanvas.after(cv);
 const gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
 if(!gl||!gl.getExtension('EXT_color_buffer_float'))return {ok:false,cv};
 gl.getExtension('OES_texture_float_linear');
 const aniso=gl.getExtension('EXT_texture_filter_anisotropic'),small=matchMedia('(pointer:coarse)').matches;
 const COMMON=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;precision highp sampler2DShadow;
uniform float uD,uTime;uniform vec3 uT0,uT1,uT2,uRoll;uniform vec4 uHill,uBase;
uniform vec2 uIn[6];
float sm(float t){t=clamp(t,0.,1.);return t*t*(3.-2.*t);}
float tx(float s){return uT0.x*sin(uT0.y*s+uT0.z)+uT1.x*sin(uT1.y*s+uT1.z)+uT2.x*sin(uT2.y*s+uT2.z);}
float ty(float s){return uHill.x*(sm((s-uHill.y)/uHill.w)-sm((s-uHill.z)/uHill.w))+uRoll.x*sin(uRoll.y*s+uRoll.z);}
vec3 bend(vec3 p){float s=-p.z,r=s-uD;return vec3(p.x+tx(s)-uBase.x-uBase.y*r,p.y+ty(s)-uBase.z-uBase.w*r,p.z);}
float inside(float s){float k=0.;for(int i=0;i<6;i++)k=max(k,smoothstep(uIn[i].x-1.,uIn[i].x+7.,s)*(1.-smoothstep(uIn[i].y-7.,uIn[i].y+1.,s)));return k;}
`;
 const SKY=`uniform vec3 uSun,uSunC,uHor,uZen,uGround;
vec3 env(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHor,uZen,pow(h,.5));
 float az=atan(d.x,d.z)*9.;float roof=.05+.1*(.5+.5*sin(floor(az)*12.7))*(.4+.6*fract(floor(az)*.37));
 if(d.y<roof)c=mix(uHor*.34,c,smoothstep(roof-.02,roof+.02,d.y));
 if(d.y<0.)c=mix(uHor*.34,uGround*.75,min(1.,-d.y*4.));
 float s=max(dot(d,uSun),0.);return c+uSunC*(pow(s,420.)*5.+pow(s,18.)*.13);}
`;
 const VS=COMMON+`
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aU;layout(location=3)in vec3 aC;layout(location=4)in vec3 aM;
layout(location=5)in vec4 r0;layout(location=6)in vec4 r1;layout(location=7)in vec4 r2;layout(location=8)in vec4 aT;
uniform mat4 uVP,uLight;uniform bool uDepth;
out vec3 vW,vB,vN,vC;out vec2 vU;out vec3 vM;out float vIn;
void main(){
 vec3 p=aP;
 if(aM.y>1.5){float k=clamp(aP.x/2.7,0.,1.);p.z+=sin(uTime*6.-aP.x*3.4+r2.w)*.3*k;p.y+=sin(uTime*4.-aP.x*2.+r2.w)*.09*k-.12*k*k;}
 vec3 w=vec3(dot(r0,vec4(p,1.)),dot(r1,vec4(p,1.)),dot(r2,vec4(p,1.)));
 if(aM.x>13.5&&aM.x<15.5){float q=clamp((p.y-1.)*.12,0.,1.);w.x+=sin(uTime*1.4+w.z*.4+p.x*.7)*.11*q;w.y+=sin(uTime*2.1+p.x*1.7+p.z)*.06*q;}
 vW=w;vN=vec3(dot(r0.xyz,aN),dot(r1.xyz,aN),dot(r2.xyz,aN));vU=aU;vM=aM;vC=aM.z<-.5?aC*aT.rgb:aC;vM.z=max(0.,aM.z)*(1.+aT.a);
 vIn=inside(-w.z);
 vB=bend(w);gl_Position=uDepth?uLight*vec4(w,1.):uVP*vec4(vB,1.);}`;
 const FS=COMMON+SKY+`
in vec3 vW,vB,vN,vC;in vec2 vU;in vec3 vM;in float vIn;out vec4 o;
uniform sampler2DArray uTex;uniform sampler2DShadow uSh;uniform mat4 uLight;uniform vec3 uEye,uAmb;uniform float uFog,uNight;uniform bool uDepth;uniform vec2 uShP;uniform vec4 uLook;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float shade(vec3 n){vec4 q=uLight*vec4(vW+n*.05,1.);vec3 s=q.xyz*.5+.5;if(s.x<.01||s.y<.01||s.x>.99||s.y>.99||s.z>1.)return 1.;
 float z=s.z-.0009,a=0.;float r=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283;mat2 m=mat2(cos(r),sin(r),-sin(r),cos(r))*uShP.x;
 vec2 k[6]=vec2[6](vec2(.3,.2),vec2(-.9,.6),vec2(.7,-.9),vec2(-.5,-.7),vec2(1.4,.5),vec2(-.2,1.4));
 for(int i=0;i<6;i++)a+=texture(uSh,vec3(s.xy+m*k[i],z));a/=6.;
 vec2 e=min(s.xy,1.-s.xy);return mix(1.,a,smoothstep(.01,.07,min(e.x,e.y)));}
void main(){
 vec4 t=vec4(1.);float lay=floor(vM.x+.5);bool tex=vM.x>-.5;
 if(tex){t=texture(uTex,vec3(vU,lay));if(lay>13.5&&lay<15.5){float a=(t.a-.42)/max(fwidth(t.a),.0001)+.5;if(t.a<.3)discard;t.a=clamp(a,0.,1.);if(t.a<.1)discard;}}
 // Glass keeps its rim and lets the middle through.
 if(lay<-1.5){if(uDepth)discard;float k=abs(dot(normalize(vN),normalize(uEye-vB)));float q=smoothstep(.3,.92,1.-k)*.85+.05;if(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))>q)discard;}
 if(uDepth){o=vec4(1.);return;}
 vec3 V=normalize(uEye-vB);vec3 N=normalize(vN);if(dot(cross(dFdx(vB),dFdy(vB)),V)*dot(cross(dFdx(vB),dFdy(vB)),N)<0.)N=-N;
 float glo=vM.y>1.5?.1:vM.y;vec3 alb=vC*t.rgb;
 float dist=length(uEye-vB);
 if(tex&&(lay<13.5||lay>15.5)){float l=dot(t.rgb,vec3(.5));vec3 dx=dFdx(vB),dy=dFdy(vB);vec3 r1=cross(dy,N),r2=cross(N,dx);float det=dot(dx,r1);
  float k=.045*clamp(1.-dist/42.,0.,1.);vec3 g=sign(det)*(dFdx(l)*k*r1+dFdy(l)*k*r2);N=normalize(max(abs(det),1e-7)*N-g);}
 float night=uNight;
 // Concrete-pale road, leaf shade moving over it, and a wet sheen that mirrors the sky.
 bool road=lay==0.&&N.y>.7;float leafy=1.,wet=0.;
 if(road){alb=pow(alb,vec3(.86))*uLook.x*vec3(1.12,1.04,.82);float w=n2(vW.xz*vec2(.34,.17))*.65+n2(vW.xz*vec2(1.1,.5)+7.)*.35;wet=smoothstep(.46,.68,w)*uLook.z*(1.-vIn);}
 if(N.y>.55&&uLook.y>.01&&vW.y<2.){vec2 k=vW.xz+uTime*vec2(.05,.03);float w=n2(k*.21+3.)*.5+n2(k*.62)*.3+n2(k*1.9)*.2;leafy=1.-uLook.y*smoothstep(.5,.6,w);}
 bool leaf=lay>13.5&&lay<15.5;
 float sh=shade(N)*(1.-vIn)*leafy;
 float nl=dot(N,uSun);float df=leaf?.35+.65*clamp(nl*.6+.4,0.,1.):max(nl,0.);
 float ao=clamp(.55+.45*vW.y*1.1,.55,1.);if(N.y>.7)ao=1.;
 vec3 hemi=mix(uGround,uAmb,N.y*.5+.5);
 vec3 inner=vec3(.62,.55,.46)*(.55+.45*N.y)+vec3(.35,.33,.3);
 vec3 amb=mix(hemi*ao,inner*1.28,vIn);
 vec3 c=alb*(uSunC*df*sh+amb);
 if(leaf)c+=alb*uSunC*sh*pow(max(dot(-V,uSun),0.),3.)*.55*vec3(1.,1.1,.4);
 vec3 R=reflect(-V,N);float nv=clamp(dot(N,V),0.,1.);
 if(lay==8.){float win=smoothstep(.25,.02,dot(t.rgb,vec3(.33)));glo=mix(.5,.95,win);}
 float F=(.04+.96*pow(1.-nv,5.))*glo;if(glo>.9)F=max(F,.32);else if(glo>.7)F=max(F,.1);
 vec3 H=normalize(V+uSun);float pw=exp2(2.+9.*glo);
 vec3 e=mix(glo<.7?mix(uHor,uZen,sqrt(max(R.y,0.))):env(R),inner*.8,vIn);
 if(glo>.3)c=mix(c,e*(glo>.9?mix(vec3(1.),alb*1.6,.5):vec3(1.)),clamp(F,0.,1.));
 c+=uSunC*sh*pow(max(dot(N,H),0.),pw)*(pw*.06+.1)*(.03+F)*glo*2.;
 if(wet>.01){float k=pow(1.-nv,2.2);vec3 m=uHor*(.5+.3*sh)+uSunC*.13*sh;c=mix(c,m,clamp(wet*(.2+.7*k),0.,.85));c+=uSunC*sh*wet*.34*pow(max(dot(N,H),0.),16.);}
 c+=alb*vM.z*(1.+night*1.6);
 float f=1.-exp(-pow(dist*uFog,1.6));f*=1.-vIn*.7;
 vec3 fc=mix(uHor,uHor+uSunC*.16,pow(max(dot(-V,uSun),0.),6.));
 c=mix(c,fc,f);if(!(c.r>=0.&&c.g>=0.&&c.b>=0.))c=max(alb*uAmb,0.);o=vec4(min(c,40.),t.a);}`;
 const QUAD=`#version 300 es
out vec2 q;void main(){q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(q,.99999,1.);q=q*.5+.5;}`;
 const SKYFS=COMMON+SKY+`in vec2 q;out vec4 o;uniform mat4 uInv;uniform sampler2D uPan;uniform vec4 uPn;uniform float uYaw,uNight;
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.5,v=0.;for(int i=0;i<5;i++){v+=a*ns(p);p=p*2.03+7.1;a*=.5;}return v;}
void main(){vec4 a=uInv*vec4(q*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w);float el=asin(clamp(d.y,-1.,1.)),az=atan(d.x,-d.z)+uYaw;
 vec3 c=mix(uHor,uZen,pow(max(d.y,0.),.62));
 if(d.y>.02){vec2 p=d.xz/(d.y+.16)*1.5;float m=fb(p+uTime*.008),m2=fb(p*2.1+3.);float k=smoothstep(.5,.78,m*.8+m2*.2)*smoothstep(.03,.25,d.y);
  vec3 cc=mix(uHor*1.05+.1*uSunC,uSunC*.36+uAmbC(),smoothstep(.4,.85,m2+.25));c=mix(c,cc,k*.82);}
 float s=max(dot(d,uSun),0.);c+=uSunC*(smoothstep(.9992,.9997,s)*9.+pow(s,90.)*.35+pow(s,9.)*.12);
 vec2 u=vec2(az/uPn.x+uPn.w,uPn.z-el/uPn.y);
 if(u.y>.0&&u.y<1.){float mx=abs(fract(u.x*.5+.25)*2.-1.);vec3 p=pow(texture(uPan,vec2(mix(.02,.98,mx),u.y)).rgb,vec3(2.2));c=mix(c,p*mix(1.25,1.5,uNight),smoothstep(0.,.42,u.y)*(1.-smoothstep(.97,1.,u.y)));}
 if(uNight>.5&&d.y>.1){float st=step(.9975,hs(floor(d.xz/(d.y+.3)*260.)));c+=st*.8;}
 o=vec4(c,1.);}`.replace('float hs(','vec3 uAmbC(){return uHor*.55;}\nfloat hs(');
 const PVS=COMMON+`layout(location=0)in vec2 aQ;layout(location=1)in vec4 aP;layout(location=2)in vec4 aC;layout(location=3)in vec4 aX;uniform mat4 uVP;uniform vec3 uR,uU;out vec2 q;out vec4 c;out float k;
void main(){vec3 b=bend(aP.xyz);float s=sin(aX.x),e=cos(aX.x);vec2 r=vec2(aQ.x*e-aQ.y*s,aQ.x*s+aQ.y*e)*vec2(1.,aX.y);q=aQ;c=aC;k=aX.z;
 vec3 v=aX.w>.5?vec3(r.x*aP.w,0.,r.y*aP.w):(uR*r.x+uU*r.y)*aP.w;gl_Position=uVP*vec4(b+v,1.);}`;
 const PFS=`#version 300 es
precision highp float;in vec2 q;in vec4 c;in float k;out vec4 o;void main(){float r=length(q);float a=k<.5?smoothstep(1.,.0,r):k<1.5?smoothstep(1.,.82,r):k<2.5?smoothstep(1.,.9,r)*smoothstep(.66,.78,r):max(0.,1.-abs(q.x))*smoothstep(1.,.2,abs(q.y));
 if(k>3.5){float s=max(0.,1.-abs(q.x)*abs(q.y)*26.)*(1.-r);a=max(0.,s);}
 o=vec4(c.rgb*a*c.a,a*c.a*step(k,2.5)*step(-.5,k));}`;
 const DOWN=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D a;uniform vec2 p;uniform float th;
void main(){vec3 c=texture(a,q+p*vec2(-1,-1)).rgb+texture(a,q+p*vec2(1,-1)).rgb+texture(a,q+p*vec2(-1,1)).rgb+texture(a,q+p).rgb;c*=.25;c=min(c,vec3(24.));if(th>0.){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-th)/max(l,.001);}o=vec4(c,1.);}`;
 const UP=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D a;uniform vec2 p;void main(){vec3 c=texture(a,q).rgb*4.;for(int i=-1;i<2;i+=2){c+=texture(a,q+p*vec2(i,0)).rgb*2.+texture(a,q+p*vec2(0,i)).rgb*2.+texture(a,q+p*vec2(i,i)).rgb+texture(a,q+p*vec2(i,-i)).rgb;}o=vec4(c/16.,1.);}`;
 const POST=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D a,b;uniform float uBlur,uBloom,uSat,uCon,uHit,uExp,uFade;uniform vec3 uLift,uGain;uniform vec2 px;uniform float uTone;
// Grade measured from the reference clip: navy shadows, olive mids, warm whites, greens pulled to yellow.
vec3 tone(vec3 c){float l=dot(c,vec3(.2126,.7152,.0722)),hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b));
 float blue=smoothstep(.02,.2,c.b-max(c.r,c.g)),green=smoothstep(.0,.16,c.g-max(c.r,c.b))*(1.-smoothstep(.02,.2,c.b-c.r)),mid=smoothstep(.12,.3,l)*(1.-smoothstep(.62,.9,l));
 vec3 k=c;k.b*=1.-.25*mid*(1.-blue);k.rg*=1.+.03*mid;
 k.r=mix(k.r,max(k.r,k.g*.84),green*.75);k.b*=1.-.35*green;
 k.g+=blue*.05*smoothstep(.3,.6,l);k.r*=1.-.22*blue*(1.-smoothstep(.5,.85,l));
 float s=pow(1.-clamp(l*2.8,0.,1.),2.),teal=1.-smoothstep(.07,.4,l),warm=smoothstep(.02,.2,c.r-max(c.g,c.b)+.06);k=mix(k,k*vec3(.3,.8,1.)+vec3(0.,.004,.07),s);k.r*=1.-.5*teal*(1.-.55*warm);k.g*=1.+.06*teal;float ol=smoothstep(.1,.28,l)*(1.-smoothstep(.55,.8,l))*(1.-blue);k.r*=1.-.1*ol;k.g*=1.+.035*ol;
 float top=smoothstep(.55,.85,l);k.g*=1.-.045*top;k.b=mix(k.b,l*.97,.55*smoothstep(.74,.93,l)*(1.-blue));return max(k,0.)*.955;}
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 d=q-vec2(.5,.56);float r=dot(d,d);vec3 c=texture(a,q).rgb;
 if(uBlur>.002){float m=smoothstep(.035,.26,r)*uBlur*(1.-.9*(1.-smoothstep(.07,.2,abs(d.x)))*smoothstep(0.,-.12,d.y)),j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5);if(m>.001){vec3 s=c;for(int i=0;i<12;i++)s+=texture(a,q-d*m*(float(i)+.5+j)/12.).rgb;c=s/13.;}}
 else{vec3 n=texture(a,q+vec2(px.x,0)).rgb+texture(a,q-vec2(px.x,0)).rgb+texture(a,q+vec2(0,px.y)).rgb+texture(a,q-vec2(0,px.y)).rgb;c=max(vec3(0.),c+clamp((c-n*.25)*.22,-.08,.08));}
 c+=texture(b,q).rgb*uBloom;c=aces(c*uExp);c=pow(c,vec3(1./2.2));
 c=c*uGain+uLift*(1.-c);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,uSat);c=mix(c,c*c*(3.-2.*c),uCon);c=mix(c,tone(c),uTone);
 vec2 e=q-.5;c*=1.-.5*smoothstep(.16,.62,dot(e,e));c=mix(c,vec3(.8,.02,.05),uHit*smoothstep(.08,.5,dot(e,e)));c*=uFade;
 c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)-.5)/255.;o=vec4(c,1.);}`;
 function prog(v,f){const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name.replace('[0]','')]=[gl.getUniformLocation(p,a.name),a.type]}return {p,u}}
 function set(P,o){for(const k in o){const u=P.u[k];if(!u)continue;const v=o[k],l=u[0];switch(u[1]){case gl.FLOAT:gl.uniform1f(l,v);break;case gl.FLOAT_VEC2:gl.uniform2fv(l,v);break;case gl.FLOAT_VEC3:gl.uniform3fv(l,v);break;case gl.FLOAT_VEC4:gl.uniform4fv(l,v);break;case gl.FLOAT_MAT4:gl.uniformMatrix4fv(l,false,v);break;default:gl.uniform1i(l,v)}}}
 const main=prog(VS,FS),skyP=prog(QUAD,SKYFS),partP=prog(PVS,PFS),down=prog(QUAD,DOWN),up=prog(QUAD,UP),post=prog(QUAD,POST);
 // Skinned athletes are deformed on the CPU and shaded here with their own costume art.
 const HVS=COMMON+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aU;layout(location=3)in vec4 aC;layout(location=4)in vec3 aM;uniform vec4 r0,r1,r2;uniform mat4 uVP,uLight;uniform bool uDepth;out vec3 vW,vB,vN;out vec4 vU,vC;out vec3 vM;
void main(){vec4 p=vec4(aP,1.);vW=vec3(dot(r0,p),dot(r1,p),dot(r2,p));vN=vec3(dot(r0.xyz,aN),dot(r1.xyz,aN),dot(r2.xyz,aN));vU=aU;vC=aC;vM=aM;vB=bend(vW);gl_Position=uDepth?uLight*vec4(vW,1.):uVP*vec4(vB,1.);}`;
 const HFS=COMMON+SKY+`in vec3 vW,vB,vN;in vec4 vU,vC;in vec3 vM;out vec4 o;uniform sampler2D uSuit;uniform sampler2DShadow uSh;uniform mat4 uLight;uniform vec3 uEye,uAmb,uGlow;uniform bool uDepth;uniform vec2 uShP;uniform float uGhost,uFog,uInside;
float shade(){vec4 q=uLight*vec4(vW+normalize(vN)*.035,1.);vec3 s=q.xyz*.5+.5;float a=0.;for(int i=0;i<4;i++)a+=texture(uSh,vec3(s.xy+uShP.x*(vec2(i&1,i>>1)*1.6-.8),s.z-.0011));return a*.25;}
void main(){if(uGhost>.01){if(fract(dot(floor(gl_FragCoord.xy),vec2(.5,.25)))<uGhost*.6)discard;}if(uDepth){o=vec4(1.);return;}
 vec3 N=normalize(vN),V=normalize(uEye-vB);vec3 a=vC.rgb;float g=vM.y;
 if(vM.x>.5){vec3 f=texture(uSuit,vU.xy).rgb,b=texture(uSuit,vU.zw).rgb;a=mix(b,f,vC.a);a=pow(a,vec3(2.2))*1.12;float l=dot(a,vec3(.333));g=.82;}
 float sh=shade()*(1.-uInside);float nl=dot(N,uSun);float df=max(nl,0.)*.86+.14*max(nl*.5+.5,0.);
 vec3 amb=mix(mix(uGround,uAmb,N.y*.5+.5)*.9,vec3(1.02,.95,.86)*(.72+.36*N.y),uInside);if(vM.x>.5)amb=max(amb,vec3(.66,.8,1.2));
 vec3 c=a*(uSunC*df*sh+amb);vec3 R=reflect(-V,N);float nv=clamp(dot(N,V),0.,1.);float fr=pow(1.-nv,4.);
 vec3 e=mix(env(R),vec3(.8,.72,.6)*(.4+.6*max(R.y,0.)),uInside);
 c+=e*(.055+.5*fr)*g*(vM.x>.5?vec3(.75,.85,1.):vec3(1.));
 vec3 H=normalize(V+uSun);float h=max(dot(N,H),0.);c+=uSunC*sh*(pow(h,90.)*1.5+pow(h,18.)*.16)*g;
 c+=mix(uHor,uZen,.4)*fr*.35;c+=a*vM.z*3.;c+=uGlow*(.12+fr*1.6);
 float f=1.-exp(-pow(length(uEye-vB)*uFog,1.6));c=mix(c,uHor,f);if(!(c.r>=0.&&c.g>=0.&&c.b>=0.))c=a*.5;o=vec4(min(c,40.),1.);}`;
 const hero=prog(HVS,HFS);
 // Texture array shared by the whole world.
 const TS=small?512:1024,LAYERS=33,tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,Math.log2(TS)+1,gl.SRGB8_ALPHA8,TS,TS,LAYERS);
 gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(aniso)gl.texParameterf(gl.TEXTURE_2D_ARRAY,aniso.TEXTURE_MAX_ANISOTROPY_EXT,small?4:12);
 let mipDirty=false;
 function layer(i,src){const c=surface(TS),q=c.getContext('2d');q.imageSmoothingQuality='high';if(Array.isArray(src))q.drawImage(src[0],...src.slice(1),0,0,TS,TS);else q.drawImage(src,0,0,TS,TS);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,TS,TS,1,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);mipDirty=true}
 function image(src,flip=false,mip=true){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,flip);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);if(mip)gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t}
 // Geometry
 const meshes={},INST=16;
 function upload(b){const data=b instanceof MB?new Float32Array(b.v):b,vb=gl.createBuffer(),va=gl.createVertexArray();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  let o=0;for(const [i,n] of [[0,3],[1,3],[2,2],[3,3],[4,3]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,56,o);o+=n*4}for(let i=5;i<9;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1)}
  return {va,vb,n:data.length/14}}
 const makers={};
 const mesh=k=>meshes[k]||(meshes[k]=upload(makers[k]()));
 let stat=[],ground=null,dynBuf=gl.createBuffer();
 const one=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,one);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,1,1,1,0]),gl.STATIC_DRAW);
 function statics(list,g){
  for(const s of stat)gl.deleteBuffer(s.buf);if(ground){gl.deleteBuffer(ground.vb);gl.deleteVertexArray(ground.va)}
  const by={};for(const a of list)(by[a.k]=by[a.k]||[]).push(a);
  stat=Object.keys(by).map(k=>{const L=by[k].sort((a,b)=>b.m[11]-a.m[11]),f=new Float32Array(L.length*INST),z=new Float32Array(L.length);L.forEach((a,i)=>{f.set(a.m,i*INST);f.set(a.t||[1,1,1,0],i*INST+12);z[i]=-a.m[11]});
   const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,f,gl.STATIC_DRAW);return {k,buf,z,n:L.length}});
  ground=g?upload(g):null
 }
 function bindInst(buf,off){gl.bindBuffer(gl.ARRAY_BUFFER,buf);for(let i=0;i<4;i++)gl.vertexAttribPointer(5+i,4,gl.FLOAT,false,64,off*64+i*16)}
 const find=(z,v)=>{let a=0,b=z.length;while(a<b){const m=a+b>>1;z[m]<v?a=m+1:b=m}return a};
 let dyn=new Map(),dynList=[];
 function put(k,m,t){let a=dyn.get(k);if(!a)dyn.set(k,a=[]);a.push(m,t||[1,1,1,0])}
 function flush(){let n=0;for(const a of dyn.values())n+=a.length/2;const f=new Float32Array(n*INST);dynList=[];let i=0;for(const [k,a] of dyn){if(!a.length)continue;dynList.push([k,i,a.length/2]);for(let j=0;j<a.length;j+=2,i++){f.set(a[j],i*INST);f.set(a[j+1],i*INST+12);if(a[j+1].length<4)f[i*INST+15]=0}}dyn=new Map();gl.bindBuffer(gl.ARRAY_BUFFER,dynBuf);gl.bufferData(gl.ARRAY_BUFFER,f,gl.DYNAMIC_DRAW)}
 let drawn=0;
 function world(lo,hi){
  if(ground){gl.bindVertexArray(ground.va);bindInst(one,0);gl.drawArraysInstanced(gl.TRIANGLES,0,ground.n,1)}
  for(const s of stat){const a=find(s.z,lo),b=find(s.z,hi);if(b<=a)continue;const m=mesh(s.k);gl.bindVertexArray(m.va);bindInst(s.buf,a);gl.drawArraysInstanced(gl.TRIANGLES,0,m.n,b-a);drawn+=m.n*(b-a)}
  for(const [k,i,n] of dynList){const m=mesh(k);gl.bindVertexArray(m.va);bindInst(dynBuf,i);gl.drawArraysInstanced(gl.TRIANGLES,0,m.n,n);drawn+=m.n*n}
 }
 // Athlete buffers, one per visible actor.
 const actors=[];let actorCount=0;
 const suitTex=new Map();
 const slot=()=>{const a={vb:gl.createBuffer(),va:gl.createVertexArray()};gl.bindVertexArray(a.va);gl.bindBuffer(gl.ARRAY_BUFFER,a.vb);let o=0;for(const [i,k] of [[0,3],[1,3],[2,4],[3,4],[4,3]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,k,gl.FLOAT,false,68,o);o+=k*4}return a};
 // Shared triangle lists, and bodies that were skinned once and never change.
 function indices(list){const ib=gl.createBuffer();gl.bindVertexArray(null);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,list,gl.STATIC_DRAW);return {ib,n:list.length}}
 function bake(data){const a=slot();gl.bindBuffer(gl.ARRAY_BUFFER,a.vb);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return {baked:a.va}}
 const live=[];let liveCount=0;
 function actor(data,idx,m,suit,glow=[0,0,0],ghost=0){
  let va=data.baked;if(!va){const a=live[liveCount]||(live[liveCount]=slot());liveCount++;gl.bindBuffer(gl.ARRAY_BUFFER,a.vb);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);va=a.va}
  actors[actorCount++]={va,idx,m,suit,glow,ghost}
 }
 function heroes(depth,o){if(!actorCount)return;gl.useProgram(hero.p);set(hero,o);for(let i=0;i<actorCount;i++){const a=actors[i];set(hero,{r0:a.m.slice(0,4),r1:a.m.slice(4,8),r2:a.m.slice(8,12),uGlow:a.glow,uGhost:a.ghost,uDepth:depth?1:0});gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,a.suit);gl.uniform1i(hero.u.uSuit[0],2);gl.bindVertexArray(a.va);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,a.idx.ib);gl.drawElements(gl.TRIANGLES,a.idx.n,gl.UNSIGNED_INT,0)}gl.bindVertexArray(null)}
 // Particles
 const pv=gl.createVertexArray(),pq=gl.createBuffer(),pb=gl.createBuffer();gl.bindVertexArray(pv);gl.bindBuffer(gl.ARRAY_BUFFER,pq);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,pb);for(let i=1;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,(i-1)*16);gl.vertexAttribDivisor(i,1)}
 let parts=[];
 // kind 0 soft, 1 disc, 2 ring, 3 streak (additive), 4 star (additive), -1 glow (additive). flat lies on the road.
 const spark=(x,y,z,r,c,a=1,kind=0,rot=0,asp=1,flat=0)=>parts.push(x,y,z,r,c[0],c[1],c[2],a,rot,asp,kind,flat);
 // Render targets
 const SM=small?1536:2560,shT=gl.createTexture(),shF=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,shT);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,SM,SM);for(const [a,b] of [[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
 gl.bindFramebuffer(gl.FRAMEBUFFER,shF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shT,0);gl.drawBuffers([gl.NONE]);
 let T=null,scale=1,RW=0,RH=0;
 function target(w,h){const t=gl.createTexture(),f=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.R11F_G11F_B10F,w,h);for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return {t,f,w,h}}
 function size(){
  const r=Math.min(devicePixelRatio||1,options.quality===2?1:2,(options.quality===1?2200:small?1500:1760)/Math.max(innerWidth,innerHeight))*scale;
  const w=Math.max(2,Math.round(innerWidth*r)),h=Math.max(2,Math.round(innerHeight*r));if(T&&w===RW&&h===RH)return;RW=w;RH=h;cv.width=w;cv.height=h;
  if(T){for(const x of [T.hdr,...T.b,...T.u]){gl.deleteTexture(x.t);gl.deleteFramebuffer(x.f)}gl.deleteRenderbuffer(T.c);gl.deleteRenderbuffer(T.d);gl.deleteFramebuffer(T.ms)}
  const n=Math.min(4,gl.getParameter(gl.MAX_SAMPLES)),c=gl.createRenderbuffer(),d=gl.createRenderbuffer(),ms=gl.createFramebuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER,c);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,gl.R11F_G11F_B10F,w,h);gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,gl.DEPTH_COMPONENT24,w,h);
  gl.bindFramebuffer(gl.FRAMEBUFFER,ms);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);
  const b=[],u=[];for(let i=1;i<6;i++){const W=Math.max(1,w>>i),H=Math.max(1,h>>i);b.push(target(W,H));if(i<5)u.push(target(W,H))}T={hdr:target(w,h),b,u,c,d,ms}
 }
 const fsq=gl.createVertexArray();
 function pass(P,to,o,...tx){gl.bindFramebuffer(gl.FRAMEBUFFER,to?to.f:null);gl.viewport(0,0,to?to.w:RW,to?to.h:RH);gl.useProgram(P.p);tx.forEach(([n,t],i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(P.u[n][0],i)});set(P,o);gl.bindVertexArray(fsq);gl.drawArrays(gl.TRIANGLES,0,3)}
 // f: frame description from scene3.js
 function render(f){
  size();drawn=0;if(mipDirty){gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);mipDirty=false}flush();
  const t=f.theme,P=persp(f.fov,RW/RH,.12,900),Vw=lookAt(f.eye,f.look,f.up),VP=mul4(P,Vw);
  const sun=t.sun,c=[f.cx||0,0,-f.sc],ey=[c[0]+sun[0]*90,sun[1]*90,c[2]+sun[2]*90],LV=lookAt(ey,c),R=f.sr||38;
  // Snap to texels so that shadow edges do not crawl.
  const st=2*R/SM;LV[12]=Math.round(LV[12]/st)*st;LV[13]=Math.round(LV[13]/st)*st;
  const LP=new Float32Array([1/R,0,0,0,0,1/R,0,0,0,0,-1/110,0,0,0,-90/110,1]),L=mul4(LP,LV);
  const C={uD:f.d,uTime:f.time,uT0:f.track[0],uT1:f.track[1],uT2:f.track[2],uRoll:f.roll,uHill:f.hill,uBase:f.base,uIn:f.inside,
   uVP:VP,uLight:L,uSun:sun,uSunC:t.sunC,uHor:t.hor,uZen:t.zen,uGround:t.ground,uAmb:t.amb,uEye:f.eye,uFog:t.fog,uNight:t.night||0,uShP:[1.25/SM,0],uInside:f.indoor||0};
  gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthMask(true);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null);
  gl.bindFramebuffer(gl.FRAMEBUFFER,shF);gl.viewport(0,0,SM,SM);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.6,2.5);
  // The shadow texture is being written here, so sample a dummy on its unit.
  gl.useProgram(main.p);set(main,{...C,uTex:0,uSh:3,uDepth:1});world(f.sc-R-8,f.sc+R+8);heroes(true,{...C,uSh:3});gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.bindFramebuffer(gl.FRAMEBUFFER,T.ms);gl.viewport(0,0,RW,RH);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,shT);
  gl.useProgram(main.p);set(main,{...C,uTex:0,uSh:1,uDepth:0,uLook:t.look||[1,0,0,0]});gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);world(f.lo,f.hi);gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  heroes(false,{...C,uSh:1});
  gl.depthFunc(gl.LEQUAL);gl.useProgram(skyP.p);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,t.pan);set(skyP,{...C,uInv:f.inv||inverseVP(P,Vw),uPan:2,uPn:t.pn,uYaw:f.yaw||0});gl.bindVertexArray(fsq);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthFunc(gl.LESS);
  if(parts.length){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.useProgram(partP.p);set(partP,{...C,uR:[Vw[0],Vw[4],Vw[8]],uU:[Vw[1],Vw[5],Vw[9]]});gl.bindVertexArray(pv);gl.bindBuffer(gl.ARRAY_BUFFER,pb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(parts),gl.DYNAMIC_DRAW);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,parts.length/12);gl.depthMask(true);gl.disable(gl.BLEND)}
  parts=[];actorCount=liveCount=0;
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,T.ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,T.hdr.f);gl.blitFramebuffer(0,0,RW,RH,0,0,RW,RH,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.disable(gl.DEPTH_TEST);
  let src=T.hdr;if(options.bloom){for(const b of T.b){pass(down,b,{p:[.5/b.w,.5/b.h],th:src===T.hdr?(t.th||1.05):0},['a',src.t]);src=b}
   for(let i=3;i>=0;i--){const u=T.u[i];pass(up,u,{p:[1/src.w,1/src.h]},['a',src.t]);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);pass(up,u,{p:[.5/u.w,.5/u.h]},['a',T.b[i].t]);gl.disable(gl.BLEND);src=u}}
  pass(post,null,{uBlur:options.blur?f.blur||0:0,uBloom:options.bloom?(t.bloom||.09):0,uSat:t.sat,uCon:t.con,uHit:f.hit||0,uExp:t.exp*(options.brightness/100),uLift:t.lift,uGain:t.gain,uTone:(t.tone??1)*(1-.5*(f.indoor||0)),uFade:f.fade??1,px:[1/RW,1/RH]},['a',T.hdr.t],['b',options.bloom?src.t:T.b[4].t]);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null)
 }
 // Directions only: undo projection, then rotate by the transposed view.
 function inverseVP(P,V){const a=1/P[0],b=1/P[5];return new Float32Array([V[0]*a,V[4]*a,V[8]*a,0,V[1]*b,V[5]*b,V[9]*b,0,0,0,0,0,-V[2],-V[6],-V[10],1])}
 const dummy=gl.createTexture();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,dummy);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,1,1);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.activeTexture(gl.TEXTURE0);
 let lost=false;cv.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true});cv.addEventListener('webglcontextrestored',()=>location.reload());
 return {ok:true,cv,gl,layer,image,makers,mesh,statics,put,actor,bake,indices,spark,render,suitTex,get scale(){return scale},set scale(v){scale=v},get tris(){return drawn/3},get size(){return [RW,RH]},get lost(){return lost}}
})();
