'use strict';
const PI=Math.PI, tau=2*PI, sin=Math.sin,cos=Math.cos,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t, smooth=t=>(t=clamp(t),t*t*(3-2*t));
const rgb=h=>[h>>16,h>>8&255,h&255];
function surface(w,h=w){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
const skins=[
['الأزرق',0x0c39a9,0x132a78,0xc8def5,0xfb1a34,0xff1628,0x163eff],
['الفضي',0xc0d5f1,0x212e47,0x164cdf,0xf22b39,0xff1221,0xc0cde0],
['الياقوتي',0xac1239,0x400929,0xe8cdd6,0xffbcb8,0xff2516,0xc91339],
['الذهبي',0xfa8612,0x923813,0xffdc89,0xffefaa,0xff3314,0xffaa21],
['البنفسجي',0x582693,0x201133,0xc1a3d9,0xf025ff,0xf320ff,0x8c3ada],
['الزمردي',0x008761,0x062e33,0xd8eee9,0xffda16,0xedff33,0x00b884],
['الليموني',0x9fcb02,0x22320b,0x333d38,0xedff2a,0xf7fd17,0xbcd70b]];
// Affine bone transforms. Y points up, -Z is the direction of travel.
const unit=[1,0,0,0,0,1,0,0,0,0,1,0];
function bone(p,x=0,y=0,z=0,a=0,b=0,c=0){
 let A=cos(a),B=sin(a),C=cos(b),D=sin(b),E=cos(c),F=sin(c);
 let r=[C*E,D*B*E-A*F,D*A*E+B*F,x,C*F,D*B*F+A*E,D*A*F-B*E,y,-D,C*B,C*A,z],m=[];
 for(let i=0;i<12;i+=4)for(let j=0;j<4;j++)m[i+j]=p[i]*r[j]+p[i+1]*r[j+4]+p[i+2]*r[j+8]+(j==3?p[i+3]:0);
 return m
}
const palettes=new Map();
function matcap(color,fabric=false,glow=false){
 let key=color+":"+fabric+":"+glow;if(palettes.has(key))return palettes.get(key);
 let tab=new Uint32Array(128*128*3),base=rgb(color).map(v=>(v/255)**2.2);
 const curve=x=>Math.round(255*Math.pow(acesFit(x),.4545));
 for(let i=0;i<16384;i++){
 let x=(i%128-63.5)/64,y=((i>>7)-63.5)/64,z=Math.sqrt(Math.max(0,1-x*x-y*y));
 let light=.089+1.11*Math.max(0,-x*.66+y*.74+z*.29)+.47*Math.max(0,x*.84+y*.34);
 let keyLight=Math.max(0,-x*.464+y*.616+z*.636),edge=Math.max(0,x*.797+y*.29+z*.53);
 let rim=(1-z)**3*(.65+.35*y);
 let glint=keyLight**38*1.45+edge**27*.84+.25*Math.max(0,y)**12+.012*Math.exp(-((y+.39+x*.2)**2)*49)+.131*Math.max(0,.48*x+.66*y+.57*z)**16;
 let env=skyRadiance,idx=env.sample(2*x*z,2*y*z,2*z*z-1);
 let diffuse=env.sample(x,y,z);
 for(let r=0;r<3;r++){
 let gloss=fabric?.236:.82-.072*r;
 let shine=glint*gloss;
 if(color===0xc8def5||color===0xe6f0ff)shine+=.29*Math.exp(-((y-.41)**2)*60);
 let ch=j=>{
  let reflection=Math.min(env.field[idx+j],6.5)*gloss;
  let skylight=Math.min(1.7,env.field[diffuse+j]);
  let l=light*(.84+.11*cos(11*x-2*y)+.38*y*y);
  let energy=base[j]*((glow?4:l)*(1+j*.05)+skylight*.133);
  return curve(energy+shine*(.74+j*.115)+rim*(.18+.094*j)+reflection*(.063+.16*(1-z)**2)+(glow?.01:0))
 };
 tab[i+r*16384]=(255<<24)|(ch(2)<<16)|(ch(1)<<8)|ch(0)
 }
 }palettes.set(key,tab);return tab
}
// Project the two approved views into bind-space UVs. Each chart follows
// corresponding anatomy, independent of joint angles and camera direction.
// Align each approved costume sheet to the common body at bind time.
// Per view: centre of helmet, shoulder, waist, knee and ankle.
const concepts=skins.map((_,i)=>{let img=new Image();img.src=i?'suit'+(i+1)+'.webp':'kinza01.webp';return img});
// Only use the two costumes below their neckline; headgear is a closed, shaded 3-D shell.
const hostileSuits=['volt','ember'].map(id=>{let img=new Image();img.src=id+'.webp';return img});
const hostileCloth=[];
let reference,activeSuit=-1;
function darkSuit(id){
 let img=hostileSuits[id-1];if(!img.naturalWidth)return null;
 if(hostileCloth[id])return hostileCloth[id];
 let q=surface(1250,833).getContext('2d',{willReadFrequently:true});
 // Project torso and limbs into rest space. Unpainted texels use charcoal.
 q.fillStyle='#0f1624';q.fillRect(0,0,1250,833);
 q.drawImage(img,0,160,img.naturalWidth,img.naturalHeight-160,0,130,1250,703);
 let bytes=q.getImageData(0,0,1250,833).data;
 for(let i=0;i<bytes.length;i+=4){
  if(bytes[i]>137&&bytes[i+1]>136&&Math.abs(bytes[i+2]-bytes[i])<32&&Math.abs(bytes[i+1]-bytes[i])<14){
   let v=(i>>2)/1250;
   if(v<138||v>229||bytes[i]<224){bytes[i]=19;bytes[i+1]=26;bytes[i+2]=37}
  }
 }
 return hostileCloth[id]=new Uint32Array(bytes.buffer)
}
const clothCache=[];
function loadSuit(k){
 let image=concepts[k];
 activeSuit=k;reference=clothCache[k];
 if(reference||!image.naturalWidth)return;
 let c=surface(1250,833).getContext('2d',{willReadFrequently:true});
 c.drawImage(image,0,0,1250,833);
 reference=clothCache[k]=new Uint32Array(c.getImageData(0,0,1250,833).data.buffer)
}
// Head, chest, pelvis, back, thigh half span, shin centre, ankle, wrist, shoulder
const cuts=[null,
 [352,353,354,890,88,70,97,151,119],
 [351,351,352,898,97,78,106,163,148],
 [337,337,337,912,86,71,101,151,121],
 [340,344,345,899,80,66,87,138,111],
 [352,354,355,887,86,70,96,148,123],
 [344,343,343,888,84,70,97,145,109]];
function refit(mesh,k,kind){
 if(!mesh.original)mesh.original=mesh.uv;
 if(!k){mesh.uv=mesh.original;return}
 let [hc,cc,pc,bc,hip,knee,ankle,wrist,shoulder]=cuts[k],src=mesh.original;
 const rows=[
 [12,3,0,0,2],[24,21,0,0,21],[45,32,0,0,32],[64,34,0,0,34],[90,25,0,0,25],[108,21,0,0,21],[121,24,0,0,24],
 [139,65,0,0,65],[154,102,0,0,shoulder*.84],[177,119,0,0,shoulder],[207,119,0,0,shoulder*.97],
 [230,117,0,0,shoulder*.98],[248,66,78,116,k===4?52:60],[270,54,94,145,k===4?47:50],
 [290,55,108,155,k===4?50:53],[308,58,112,160,55],[330,62,124,162,59],[360,72,138,165,hip*.79],[390,80,0,0,hip*.93],[406,85,0,0,hip],
 [420,87,0,0,hip],[450,88,16,0,hip+2],[490,87,33,0,hip+1],[525,90,48,0,knee+20],[565,100,54,0,knee+37],[607,112,58,0,ankle+15],[651,112,78,0,ankle+14],[688,113,83,0,ankle+15],[720,114,82,0,ankle+16],[762,135,73,0,ankle+26]
 ].reverse();
 let uv=mesh.uv=new Float32Array(src.length);
 for(let j=0;j<src.length;j+=2){
  let v=src[j+1],back=j%4===2,old=back?(v<270?884:885):v<140?358:v<220?361:360;
  if(kind==='shoe'&&!back)old=362;
  let sign=Math.sign(src[j]-old),x=Math.abs(src[j]-old);
  let center=back?bc:mix(hc,cc,smooth((v-108)/52))+smooth((v-250)/121)*(pc-cc);
  if(back&&k===4)center+=5*(1-smooth((v-80)/100));
  if(back&&k===5)center+=6*(1-smooth((v-80)/70));
  if(back&&k===6)center+=4*(1-smooth((v-90)/90));
  let [,outer,inner,edge,extent]=sampleRow(rows,v),y=v,pos;
  if(kind==='head'){
   y=mix(k===5?30:16,k===2?120:111,clamp((v-13)/(back?92:101)));
   pos=x*(k===1?1.08:k===4?.93:1);
   if(k===5)pos*=.92
  }else if(kind==='shoe'){
   pos=ankle+(x-98)*(k===2?1.03:.84);
  }else if(v>=410){
   let m=smooth((v-410)/116),n=smooth((v-529)/163);
   let width=k===2?25:k===4?17:19;
   let left=mix(0,knee-width,m)+n*(ankle-knee+4);
   pos=mix(left,extent,clamp((x-inner)/(outer-inner)));
   pos=Math.max(pos,Math.max(0,inner+3+(k===4?5:0)));
   if(v<440)pos=Math.max(pos,smooth((v-409)/29)*(k===4?13:11))
  }else if(v>=241&&v<376&&x>73+.39*(v-241)){
   if(v<249){inner=78;edge=116}
   let middle=(inner+edge)/2;
   let mu=mix(k===2?129:k===4?103:107,wrist,clamp((v-244)/108));
   if(k===2)mu+=10*sin(PI*clamp((v-250)/110));
   if(k===4)mu+=4*sin(PI*clamp((v-250)/110));
   pos=mu+clamp((x-middle)/Math.max(11,(edge-inner)/2),-1,1)*mix(k===2?25:18,11,clamp((v-291)/69));
  }else{
   pos=x/outer*extent;
   if(v<128)pos=x*.88;
   if(v>215&&v<241&&x<72)pos=Math.min(pos,60);
   if(v>=220&&v<249)pos=mix(pos,x*(k===2?1.15:.91),smooth((v-220)/18));
   if(v>223&&v<249&&x>74)pos=mix(pos,(k===2?126:k===4?100:106)+(x-98)*.74,smooth((v-223)/17));
  }
  uv[j]=center+sign*pos;uv[j+1]=y
 }
}
const trunk=[
 [820,35,87,22],[740,72,106,21],[700,74,113,25],[680,85,120,30],[660,123,128,40],[640,191,137,61],
 [620,288,147,95],[600,309,155,108],[580,326,163,114],[560,338,171,117],[540,345,180,119],[520,347,188,119],[500,345,196,118],[480,342,203,117],[460,341,209,116],[440,345,215,119],[420,352,220,121],[400,360,225,123],[380,367,231,125],[360,373,236,126],
 [340,195,244,68],[320,188,251,65],[300,179,258,61],[280,171,265,57],[260,163,272,55],[240,158,280,54],[220,156,287,54],[200,155,294,54],[180,153,301,55],[160,153,308,56],[140,156,315,58],[120,159,322,60],[100,165,329,62],[80,172,336,64],[60,184,343,66],[40,193,350,69],[20,198,356,72],[0,203,363,75],[-40,208,374,79],[-80,210,385,82],[-120,211,394,85],[-160,217,400,87]
];
const sleeve=[[360,211,373,236,78,126],[340,229,379,244,85,128],[320,241,384,251,88,130],[300,255,388,260,94,137],[280,268,393,268,99,143],[260,283,400,277,102,148],[240,295,409,285,105,153],[220,304,423,292,107,157],[200,311,435,298,108,160],[180,313,444,305,111,161],[160,317,452,312,113,162],[140,322,457,318,116,162],[120,330,461,325,121,162],[100,340,465,331,125,162],[80,352,468,337,129,162],[60,364,472,344,134,162],[40,376,476,351,137,163],[20,388,481,357,139,164],[0,400,486,363,140,165],[-20,411,492,370,140,166],[-40,421,499,376,139,166],[-60,430,509,382,138,166],[-100,435,499,390,137,165]];
const limbs=[[-160,0,217,400,2,87],[-200,17,220,416,7,90],[-240,25,219,430,11,91],[-280,32,214,446,17,92],[-320,39,205,460,23,92],[-360,44,197,475,29,90],[-400,56,197,488,34,89],[-440,67,198,501,39,88],[-480,74,199,515,43,90],[-520,76,203,531,49,93],[-560,75,211,546,54,100],[-600,70,219,561,53,106],[-640,70,223,577,53,110],[-680,77,224,591,55,112],[-720,89,221,606,59,112],[-760,102,218,621,66,111],[-800,115,213,636,71,111],[-840,126,211,650,76,111],[-880,132,213,665,80,112],[-920,136,216,680,82,113],[-960,136,224,696,83,115],[-1000,140,215,710,84,116]];
function sampleRow(rows,y){
 let i=1;while(i+1<rows.length&&y<rows[i][0])i++;
 let a=rows[i-1],b=rows[i],t=clamp((y-a[0])/(b[0]-a[0]));
 return b.map((k,j)=>mix(a[j],k,t))
}
const bellUV=x=>Math.exp(-x*x/160);
function atlasXY(x,y){
 let X=Math.abs(x)*1000,Y=y*1000;
 let q,V;
 if(Y< -160 || (Y<360&&X>209+.28*(360-Y)&&Y>-98)){
  let [,l,r,v,left,right]=sampleRow(Y<-160?limbs:sleeve,Y);
  q=mix(left,right,clamp((X-l)/(r-l)));V=v
 }else{
  let [,r,v,rad]=sampleRow(trunk,Y);
  q=rad*clamp(X/r);V=v
 }
 if(Y<0&&X>300)V=Math.min(364,V);
 if(V>376&&V<441)q=Math.max(q,clamp((V-389)/11)*(9+(V-395)*.24));
 if(V>226&&V<274)q+=4*Math.tanh((q-77-.38*(V-235))*.59)*bellUV(q-77-.38*(V-235));
 let front=V<140?358:V<220?361:360;
 let back=V<270?884:885;
 return [front-Math.sign(x)*q,V,back+Math.sign(x)*q*(V<260?.994:1),V]
}
function mapArtwork(part,coords,faces){
 let n=part.v.length/8,uv=part.uv=new Float32Array(n*4);
 for(let j=0;j<n;j++)uv.set(coords(j),j*4);
 part.fade=Float32Array.from({length:n},(_,i)=>smooth(.5+faces(i)*10));part.charts=new Uint8Array(part.idx.length);
 for(let i=0;i<part.idx.length;i+=3){
  let a=part.idx[i],b=part.idx[i+1],c=part.idx[i+2];
  part.charts[i]=faces(a)+faces(b)+faces(c)>0?2:0
 }
}
function clothShade(U,V,xx,yy,old){
 let u=U|0,v=V|0;
 let a=(U-u)*256|0,b=(V-v)*256|0;
 let i=u+v*1250;
 // Omit the flavour caption, sampling the plain knit above/below it.
 if(!activeSuit&&v>=191&&v<=203&&u>=326&&u<371){i=u+190*1250;b=clamp((V-190)/14)*256|0}
 let offset=!activeSuit&&i>=190*1250+326&&i<190*1250+371?17500:1250;
 let A=reference[i],B=reference[i+1],C=reference[i+offset],D=reference[i+offset+1];
 let w=(256-a)*(256-b),p=a*(256-b),q=(256-a)*b,t=a*b;
 let r=((A&255)*w+(B&255)*p+(C&255)*q+(D&255)*t)>>>16,
 g=(((A>>8)&255)*w+((B>>8)&255)*p+((C>>8)&255)*q+((D>>8)&255)*t)>>>16,
 z=(((A>>16)&255)*w+((B>>16)&255)*p+((C>>16)&255)*q+((D>>16)&255)*t)>>>16;
 if(!activeSuit&&((v>227&&v<272&&Math.abs(Math.abs(U-(U<640?360:885))-77-.36*(v-235))<16)||(v>380&&v<439&&Math.abs(U-(U<640?360:885))<19))&&r>108&&z-r<36&&g>103){r=11;g=18;z=50}
 if(activeSuit>0&&activeSuit!==5&&r>130&&Math.abs(z-r)<32&&Math.abs(g-r)<21&&((v>222&&v<278&&Math.abs(u-(u>620?cuts[activeSuit][3]:cuts[activeSuit][1]))>47)||(v>390&&v<520&&Math.abs(u-(u>620?cuts[activeSuit][3]:cuts[activeSuit][2]))<42))){
  r=(old&255)*.61;g=(old>>8&255)*.61;z=(old>>16&255)*.61
 }
 let u0=(xx-63.5)/64,v0=(yy-63.5)/64,d=Math.max(0,1-u0*u0-v0*v0);
 if(!activeSuit&&(v>355&&v<=366)&&(u<225||u>492&&u<535||u>700&&u<746||u>1024)){r=14;g=33;z=94}
 let l=.76+.26*Math.max(0,v0*.75-u0*.6+.39)+.09*d;
 let h=.082*(old>>8&255)+.082*(old&255)+7*(1-d)**4;
 return 0xff000000|(Math.min(255,r*l+h))|(Math.min(255,g*l+h)<<8)|(Math.min(255,z*l+h+4)<<16)
}

// Bind the connected mesh to neighbouring joints. Offset pivots refer to the A pose.
const suitMesh=(()=>{
 const [raw,idx]=athleteData,n=raw.length/6,rest=Float32Array.from(raw,x=>x/30000),v=new Float32Array(n*8),p=new Float32Array(n*7);
 const A=new Uint8Array(n),B=new Uint8Array(n),weight=new Float32Array(n),face=new Uint8Array(idx.length);
 for(let i=0;i<n;i++){
  let j=i*6,x0=rest[j],x=Math.abs(x0),y=rest[j+1],off=x0>0?3:7;
  let arm=(x-.235)*sin(.369)+(.543-y)*cos(.369),leg=(x-.093)*sin(.09)-y*cos(.09);
  let a=0,b=1,t=smooth((y-.061)/.156);
  let edge=.159+.068*smooth((.507-y)/.202)+.086*smooth((.32-y)/.325);
  if(x>edge&&y>-.098&&(y>.36||x>.209+.28*(.36-y))){
   a=1;b=off;t=smooth((x-edge)/.153+.88*smooth((arm-.03)/.17)-.22*smooth((y-.52)/.106));
   if(arm>.25){a=off;b=a+1;t=smooth((arm-.25)/.173)}
  }else if(y>.625){a=1;b=2;t=smooth((y-.625)/.102)}
  else if(y<.061){
   a=0;b=off+2;t=smooth((.061-y)/.206)*smooth(x/.068+clamp(-y/.158));
   if(leg>.38){a=b;b++;t=smooth((leg-.38)/.19)}
  }
  A[i]=a;B[i]=b;weight[i]=t;
  v[8*i+6]=512+x0*950;v[8*i+7]=860-y*950
 }
 for(let i=0;i<idx.length;i+=3)face[i]=rest[6*idx[i]+5]+rest[6*idx[i+1]+5]+rest[6*idx[i+2]+5]>0?1:0;
 function pose(M){
  let rig=[M.hip,M.body,bone(M.neck,0,-.642,0)];
  for(let s of [1,-1]){
   function inv(id,x,y,a,l){rig.push(bone(bone(M[id+s],0,l,0,0,0,-s*a),-s*x,-y,0))}
   inv('u',.235,.543,.369,0);inv('f',.235,.543,.369,.337);
   inv('t',.093,0,.09,0);inv('c',.093,0,.09,.48)
  }
  for(let i=0,j=0,h=0;i<n;i++,j+=6,h+=8){
   let a=rig[A[i]],b=rig[B[i]],t=weight[i],x=rest[j],y=rest[j+1],z=rest[j+2],nx=rest[j+3],ny=rest[j+4],nz=rest[j+5];
   for(let row=0;row<3;row++){
    let k=row*4,l=mix(a[k],b[k],t),m=mix(a[k+1],b[k+1],t),r=mix(a[k+2],b[k+2],t);
    v[h+row]=l*x+m*y+r*z+mix(a[k+3],b[k+3],t);
    v[h+row+3]=l*nx+m*ny+r*nz
   }
   // Restore volume at a hinge. Preserve the joint-axis component and
   // compensate only the radial component lost under linear weighting.
   if(t>.001&&t<.999&&B[i]>2){
    let j=(B[i]-3)%4,s=B[i]>=7?-1:1;
    let knee=j===3,elbow=j===1;
    let px=s*(j<2?.235+(elbow?.337*sin(.369):0):.093+(knee?.48*sin(.09):0));
    let py=j<2?.543-(elbow?.337*cos(.369):0):knee?-.48*cos(.09):0;
    let dx=x-px,dy=y-py;
    let ax=a[0]*dx+a[1]*dy+a[2]*z,ay=a[4]*dx+a[5]*dy+a[6]*z,az=a[8]*dx+a[9]*dy+a[10]*z;
    let bx=b[0]*dx+b[1]*dy+b[2]*z,by=b[4]*dx+b[5]*dy+b[6]*z,bz=b[8]*dx+b[9]*dy+b[10]*z;
    let X=mix(ax,bx,t),Y=mix(ay,by,t),Z=mix(az,bz,t);
    let ratio=Math.sqrt((dx*dx+dy*dy+z*z)/(X*X+Y*Y+Z*Z+.000001));
    let strength=(elbow||knee)?.88:j===0?.52:.39;
    let r=clamp(ratio-1,0,1.9)*strength;
    v[h]+=r*X;v[h+1]+=r*Y;v[h+2]+=r*Z
   }
   let X=v[h+3],Y=v[h+4],Z=v[h+5],f=1/Math.sqrt(.000001+X*X+Y*Y+Z*Z);
   v[h+3]*=f;v[h+4]*=f;v[h+5]*=f
  }
 }
 let body={v,idx,p,face,pose,material:0};
 mapArtwork(body,i=>atlasXY(rest[i*6],rest[i*6+1]),i=>rest[i*6+2]);
 body.forearm=B;
 return body
})();
function tailoring(k,back){
 const c=surface(1024,2048),q=c.getContext('2d',{willReadFrequently:true});
 q.translate(512,860);q.scale(.95,-.95);
 const swatch=['000000','0000ff','00ff00','ff0000','00aacc','ff00ff','ffff00','3344cc','00ffff','ff33aa','ffffff','808000'];
 const ink=m=>'#'+swatch[m];
 const fill=(m,d)=>{q.fillStyle=ink(m);q.fill(new Path2D(d))};
 const stroke=(m,w,d)=>{q.strokeStyle=ink(m);q.lineWidth=w;q.stroke(new Path2D(d))};
 const line=(m,w,...a)=>{q.strokeStyle=ink(m);q.lineWidth=w;q.beginPath();for(let i=0;i<a.length;i+=2)q.lineTo(a[i],a[i+1]);q.stroke()};
 for(let s of [-1,1]){
 q.save();q.scale(s,1);
 fill(10,'M-5 820 L134 820 L96 670 L0 631Z');
 let collar='M-4 623 Q64 618 158 658 L111 687 Q79 661 -4 659';
 stroke(5,10,collar);fill(2,collar);stroke(6,5,'M-2 633 Q62 625 137 661');

 let cut='M0 325 Q107 365 202 438 L144 173 Q131 101 169 65 L185 -33 Q145 -184 162 -315 L144 -612 L97 -660 L38 -431 L-2 -132';
 fill(1,cut);stroke(5,4,cut);
 stroke(11,2,'M15 319 Q122 362 186 412 L135 170 Q125 105 159 62');
 fill(10,'M-2 295 Q119 339 168 390 Q88 203 94 105 L1 48');
 stroke(5,3,'M95 193 L68 100 L0 54 M127 486 Q232 469 244 307 L261 233');
 stroke(11,3,'M192 486 Q235 449 238 390 M159 302 L125 206');
 let waist='M61 6 Q93 143 176 166 L188 122 Q112 113 61 6';
 stroke(5,9,waist);fill(2,waist);stroke(6,5,'M76 49 Q112 130 176 151');
 stroke(8,2,'M72 39 Q108 117 184 141');
 fill(1,'M212 44 C175 -140 264 -228 188 -414 L240 -315 L251 -74');
 let trim='M189 -62 C157 -226 259 -241 161 -436 C226 -282 137 -209 189 -62';
 stroke(5,6,trim);fill(2,trim);stroke(6,3,'M183 -111 C174 -213 247 -288 177 -402');
 stroke(11,3,'M176 -77 Q142 -177 175 -276 L155 -380');
 fill(1,'M56 -395 Q163 -527 138 -655 L150 -910 L97 -797');
 stroke(5,5,'M58 -402 Q165 -530 138 -655 L149 -895');
 stroke(11,3,'M81 -421 Q172 -531 147 -645');
 let shin='M252 -566 C214 -671 157 -672 139 -807 C178 -690 249 -717 262 -620Z';
 stroke(5,9,shin);fill(2,shin);stroke(6,6,'M151 -756 Q159 -712 223 -659 L250 -620');
 stroke(8,3,'M169 -733 L237 -659');stroke(2,17,'M103 -943 Q183 -905 239 -942');
 fill(10,'M232 410 L367 273 L407 33 L346 -120 L278 121');
 stroke(11,3,'M230 425 Q354 300 345 217 L372 77');
 let cuff='M303 18 Q336 113 443 206 L448 150 Q385 113 303 -27Z';
 stroke(5,9,cuff);fill(2,cuff);stroke(6,6,'M323 9 Q358 93 433 161');stroke(8,3,'M324 18 Q368 113 437 172');
 stroke(5,4,'M101 -913 Q156 -878 240 -894');
 stroke(2,22,'M121 -979 Q182 -917 240 -957');
 line(5,33,340,-8,459,-39);line(2,25,340,-8,459,-39);line(6,5,340,0,459,-31);
 stroke(5,5,'M187 615 Q259 573 266 453 Q274 400 369 357');
 stroke(11,3,'M218 602 Q262 551 276 456 Q284 405 367 365');
 q.restore()
 }
 if(k===0){
  // The burst wraps over the athlete's left shoulder.
  let x=-184,y=550;
  const tips=back?[[191,520],[85,405],[127,247],[-34,316],[-97,326],[-184,396],[-259,411],[-317,416],[-370,492],[-343,551],[-287,619],[-236,662],[-168,670],[-90,678],[63,682],[101,619]]:[[82,571],[69,529],[142,365],[98,238],[-18,286],[-100,327],[-191,359],[-275,405],[-359,467],[-364,551],[-304,612],[-237,668],[-174,670],[-123,657],[-12,647],[71,613]];
  tips.forEach(([a,b],i)=>{
   let h=Math.hypot(a-x,b-y),dx=-(b-y)/h,dy=(a-x)/h,w=back&&i===2||!back&&i===3?16:11.4;
   q.beginPath();q.moveTo(x+dx*w,y+dy*w);
   q.quadraticCurveTo((x+a)/2+dx*w*1.2,(y+b)/2+dy*w*1.2+16,a,b);
   q.quadraticCurveTo((x+a)/2-dx*w*.72,(y+b)/2-dy*w*.72+16,x-dx*w,y-dy*w);
   q.fillStyle=ink((back?[0,2,6,9,11,14]:[2,3,7,9,11,14]).includes(i)?6:3);q.fill()
  });
  q.fillStyle=ink(3);q.beginPath();q.arc(x,y,19,0,tau);q.fill();
 }else{
  q.save();q.translate(0,550);
  if(k===1)fill(2,'M-236 100 L88 -76 L-17 -59 L148 -219 L-168 -47 L-81 -53Z');
  if(k===2||k===3)for(let j=0;j<k+1;j++){fill(j%2?2:3,'M-249 45 L-200 -27 L123 -139Z');q.translate(0,-43)}
  if(k===4)fill(3,'M-173 28 L138 -170 L51 -73 M-125 -101 L127 -234 L43 -146');
  if(k===5||k===6){line(2,39,-239,53,0,-110,239,53);line(3,13,-210,17,0,-139,210,17)}
  q.restore()
 }
 if(!back){
  q.save();q.scale(-1,-1);q.textAlign='center';q.font='italic 800 97px Arial,"DejaVu Sans",sans-serif';q.lineWidth=7;
  q.strokeStyle=ink(0);q.strokeText('kinza',30,-505,244);q.fillStyle=ink(k===1?5:6);q.fillText('kinza',30,-505,244);q.restore()
 }
 const src=q.getImageData(0,0,1024,2048).data,atlas=new Uint8Array(1024*2048);
 let lookup=new Map(swatch.map((c,i)=>[parseInt(c,16),i]));
 for(let i=0;i<atlas.length;i++)if(src[4*i+3]>120){
  let value=(src[4*i]<<16)+(src[4*i+1]<<8)+src[4*i+2];
  atlas[i]=lookup.get(value)??(src[4*i+1]>173&&src[4*i+2]<110?2:src[4*i]>172&&src[4*i+2]<107?3:0)
 }
 return atlas
}
function linkArm(origin,target,length){
 let V=[0,1,2].map(i=>origin[i]-target[i]),r=Math.hypot(...V),[x,y,z]=V.map(a=>a/r),n=Math.hypot(y,z)||1,dx=r/length;
 return [n,x*dx,0,origin[0],-x*y/n,y*dx,-z/n,origin[1],-x*z/n,z*dx,y/n,origin[2]]
}
const runner=(()=>{
 function buffer(W,H){
  let cv=surface(W,H),ctx=cv.getContext('2d'),im=ctx.createImageData(W,H),pix=new Uint32Array(im.data.buffer),zb=new Float32Array(pix.length);
  return {cv,ctx,im,pix,zb,W,H}
 }
 let closeBuffer;const normal=buffer(856,904),raceBuffer=buffer(536,578),castBuffer=buffer(324,356);
 let studio,cv,ctx,im,pix,zb,W,H;
 let rival=0,maskInk=null,skin=-1,hasArt=false,ms,parts=[],tex,proj=185;
 const shadowCanvas=surface(111,118),shade=shadowCanvas.getContext('2d');
 function castShadow(g,x,y,r,amount){
  shade.globalCompositeOperation='source-over';
  shade.clearRect(0,0,111,118);shade.drawImage(cv,0,0,111,118);
  shade.globalCompositeOperation='source-in';shade.fillStyle='#090f2c';shade.fillRect(0,0,111,118);
  g.save();g.translate(x,y);g.scale(r,r);
  g.transform(1,0,.72*(1-amount),-.238,0,0);g.globalAlpha*=.33-.13*amount;
  g.drawImage(shadowCanvas,-W*.5/proj,-H*.5/proj-1,W/proj,H/proj);
  g.restore()
 }
 function rings(id,rows,material,n=16,map=false,shape=null){
 const sx=1,sy=1,sz=1;
 let v=[],idx=[];
 n=Math.max(8,Math.round(n*.82/2)*2);
 for(let j=0;j<rows.length;j++){let [y,rx,rz,oz=0,ox=0]=rows[j];for(let i=0;i<=n;i++){
 let a=i*tau/n,x=rx*sin(a)+ox,z=rz*cos(a)+oz,pt=shape?shape(x,y,z,a,j):[x,y,z];
 v.push([sx*pt[0],sy*pt[1],sz*pt[2],0,0,0,1023*i/n,(rows[0][0]-y)/(rows[0][0]-rows[rows.length-1][0])*510]);
 if(j&&i){let b=v.length-1;idx.push(b-n-2,b-n-1,b,b-n-2,b,b-1)}
 }}
 for(let j=0;j<rows.length;j++)for(let i=0;i<=n;i++){let a=j*(n+1)+i,b=v[j*(n+1)+(i+1)%n],c=v[j*(n+1)+(i+n-1)%n],d=v[Math.max(0,j-1)*(n+1)+i],e=v[Math.min(rows.length-1,j+1)*(n+1)+i];
 let u=b[0]-c[0],w=b[1]-c[1],r=b[2]-c[2],l=d[0]-e[0],m=d[1]-e[1],o=d[2]-e[2],X=w*o-r*m,Y=r*l-u*o,Z=u*m-w*l,L=Math.hypot(X,Y,Z)||1;
 v[a][3]=X/L;v[a][4]=Y/L;v[a][5]=Z/L}
 parts.push({id,v:new Float32Array(v.flat()),idx:new Uint16Array(idx),p:new Float32Array(v.length*7),material,map})
 }
 function oval(id,x,y,z,rx,ry,rz,m,n=12){let rows=[];for(let i=0;i<=6;i++){let a=i*PI/6;rows.push([y+ry*cos(a),rx*(.004+sin(a)),rz*(.004+sin(a)),z,x])}rings(id,rows,m,n)}
 // Sculpt the suit over continuous cross-sections. Values in model metres.
 const bell=(x,w)=>Math.exp(-x*x/(w*w));
 const bump=(x,y,u,v,w,h)=>bell(x-u,w)*bell(y-v,h);
 function loft(id,rows,m,n,warp,tex=false,sub=2){
  let shape=[];
  for(let i=0;i<rows.length-1;i++){
   let a=rows[Math.max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[Math.min(rows.length-1,i+2)];
   for(let j=0;j<sub;j++){
    let t=j/sub;
    shape.push(b.map((x,k)=>x+t*.5*((c[k]-a[k])+t*(2*a[k]-5*x+4*c[k]-d[k]+t*(3*(x-c[k])+d[k]-a[k])))))
   }
  }
  shape.push(rows.at(-1));rings(id,shape,m,n,tex,warp)
 }
 // Share the rig between actors, but retain each outfit's UV and glove buffers.
 const wardrobe=new Map(),portraits=new Map();
 let outfit=-1;
 function build(k,enemy=0){
 const key=enemy?skins.length+enemy:k;
 if(key===outfit&&hasArt===!!concepts[k].naturalWidth)return;
 hasArt=!!concepts[k].naturalWidth;skin=k;outfit=key;
 const cached=wardrobe.get(key);
 if(cached&&cached.ready===hasArt){
  ms=cached.ms;parts=cached.parts;tex=cached.tex;suitMesh.uv=cached.uv;return
 }
 parts=[];refit(suitMesh,k,'suit');
 let suit=skins[k],wide=k===2?1.08:k===6?.94:1,trim=k===5?0:2;
 ms=[matcap(suit[1]),matcap(suit[2],true),matcap(suit[3]),matcap(suit[4]),matcap(suit[5],false,true),matcap(0x091432),matcap(0xe6f0ff),matcap(0x1029a8),matcap(0x161e34,true),matcap(0xe41839),matcap([0x0b2b83,0xbac6de,0x860e26,0xd97915,0x34183f,0xd2e3df,0x41480e][k],true)];
 ms.push(matcap(k===0?0x246cf2:suit[3]));
 tex=[tailoring(k,false),tailoring(k,true)];
 // Outlines specific to the armour in the reference views.
 if(k===5){
  loft('head',[[.324,.004,.003],[.301,.015,.029],[.275,.021,.049],[.222,.024,.065],[.168,.023,.061],[.13,.004,.04]],0,24,
   (x,y,z)=>[x+.05-.147*Math.sin((y-.13)*12.6),y,z])
 }
 // Faceted helmet with swept chrome crown, cheek panels and recessed visor.
 const helmet=[[.255,.009,.014,0],[.245,.054,.063,0],[.218,.092,.101,0],[.181,.11,.123,0],[.136,.115,.127,-.002],[.085,.107,.117,-.01],[.043,.088,.104,-.024],[.009,.064,.078,-.047],[-.006,.031,.046,-.061],[-.01,.005,.004,-.045]];
 loft('head',helmet,0,64,(x,y,z,a)=>[x,y,z-.011*bell(x,.034)*Math.max(0,-cos(a))+.003*cos(10*a)*cos(a)]);
 let shell=parts.at(-1);
 mapArtwork(shell,i=>{
  let j=i*8,t=clamp((.255-shell.v[j+1])/.264),a=sin(tau*shell.v[j+6]/1023);
  let [,w]=sampleRow([[0,3],[-.1,16],[-.22,27],[-.35,34],[-.5,36],[-.63,34],[-.76,30],[-.88,24],[-1,10]],-t);
  return [358-w*a,13+t*101,884+w*a,13+t*92]
 },i=>shell.v[i*8+2]);
 refit(shell,k,'head');
 for(let s of [-1,1]){
  oval('head',s*.108,.111,.006,.009,.034,.03,5,12);
  oval('head',s*.114,.112,.006,.006,.026,.023,trim,12);
 }
 function visor(m,Y,D,w,reach){
  rings('head',[[Y,.1,.1],[Y-D,.1,.1]],m,32,false,(x,y,z,a,i)=>{
   let t=a/PI-1,b=PI+t*w,up=(k===1?.026:.063)*Math.abs(t)**.82;
   return [(.116+reach)*sin(b),y+up+i*D*.72*Math.abs(t),(.141+reach)*cos(b)-.01]
  })
 }
 if(k!==0&&!concepts[k].naturalWidth){visor(5,.132,.061,1.54,.002);visor(4,.122,.031,1.48,.006);visor(6,.119,.004,1.24,.007)}
 for(let s of [-1,1]){
  let U='u'+s,F='f'+s,T='t'+s,C='c'+s,B='b'+s;
  if(k===2||k===3||k===5||s<0&&(k===4||k===6)){
   const wing=k===4||k===6,cap=k===2?.129:wing?.114:.105;
   loft(U,[[.113,.01,.025],[.086,cap*.77,.113],[.041,cap,.137],[-.034,cap*1.05,.141],[-.08,cap,.119],[-.102,.077,.092]],0,36,(x,y,z)=>{
    let tip=Math.max(0,x*s/cap);
    return [x+s*(wing?.031:.014),y+(wing?.081:k===2?-.035:0)*tip,z]
   });
   const pauldron=parts.at(-1);
   mapArtwork(pauldron,i=>{
    let x=pauldron.v[i*8]*s,y=pauldron.v[i*8+1];
    let r=k===2?121:wing?92:95;
    let q=r+(x-.011)*(wing?87:225);
    let v=clamp(166-y*272+(k===2?-x*48:0),k===2?123+Math.max(0,q-111)*.46:wing?154:155,k===2?205:195);
    return [cuts[k][1]-s*q,v,cuts[k][3]+s*q,v]
   },i=>pauldron.v[8*i+2])
  }
  // The palm widens over four metacarpals. Each finger has a proximal,
  // middle and distal joint. The opposed thumb has a separate saddle joint.
  const H='hand'+s;
  rings(F,[[-.254,.046,.049],[-.264,.048,.051],[-.296,.045,.046],[-.305,.042,.045]],trim,26);
  rings(F,[[-.267,.049,.052],[-.272,.049,.052]],5,26);
  rings(F,[[-.288,.047,.049],[-.293,.047,.049]],6,26);
  loft(H,[[.016,.034,.039,0],[-.01,.037,.044,-.003],[-.034,.039,.054,0],[-.058,.036,.059,.001],[-.079,.033,.059,0],[-.093,.026,.052,0],[-.1,.013,.042,0]],10,32,
   (x,y,z)=>[x+s*(.004+.003*cos(z*209)*bell(y+.067,.03)),y+.012*bell(z-.047,.02),z]);
  for(let j=0;j<4;j++){
   const z=(j-1.5)*.03,r=[.016,.0162,.0153,.0135][j],drop=[.078,.083,.079,.069][j];
   const id='digit'+s+':'+j;
   // A single profiled surface over the flexed interphalangeal joints.
   const lengths=[[.045,.028,.022],[.049,.032,.023],[.045,.032,.019],[.033,.024,.017]][j];
   let order=[[-.013,0,.41],[-.005,0,.94],[0,0,1.025],[.006,0,1],[.015,0,.91]];
   let L=lengths[0],K=L+lengths[1],J=K+lengths[2];
   for(let [t,b,h] of [[L-.011,.06,.8],[L-.004,.32,.95],[L,.51,1],[L+.004,.73,.94],[L+.01,.94,.83],[K-.008,1,.78],[K-.003,1.28,.85],[K,1.5,.89],[K+.004,1.78,.84],[K+.01,2,.76],[J-.003,2,.58],[J+.001,2,.17]])order.push([t,b,h]);
   const make=(curl)=>{
    let px=.017,py=-drop,pt=0,last=0;
    return order.map(([d,b,h])=>{
     let angle=(.055+b*.144+curl*(1.055+b*.9)+j*.033);
     px-=sin((last+angle)*.5)*(d-pt);py-=cos((last+angle)*.5)*(d-pt);
     pt=d;last=angle;
     return [px,py,angle,h,d]
    })
   };
   let poses=[0,.25,.5,.75,1].map(make);
   for(let pose of poses){
    rings(id,pose.map(([x,y,a,h],i)=>[-i,1,1,0]),0,15,false,(x,y,v,a,i)=>{
     let [cx,cy,ang,h]=pose[i],radius=r*h;
     return [cx*s+radius*x*cos(ang),cy-radius*x*s*sin(ang),z+v*radius*.96+(j-1.5)*i*.00049*(1-poses.indexOf(pose)/4)]
    });
   }
   let poses4=parts.splice(-4),closed=poses4.at(-1),finger=parts.at(-1);
   finger.digit=j;finger.material=10;finger.open=finger.v.slice();finger.samples=[finger.open,...poses4.map(f=>f.v)];finger.close=closed.v;finger.wrist=H;finger.id=H;
   oval(H,(.022-.003*Math.abs(j-1.5))*s,-drop+.007,z,.012,.021,.013,10,16);
  }
  loft(H,[[.002,.01,.016,-.017],[-.018,.023,.024,-.027],[-.04,.029,.038,-.032],[-.059,.028,.032,-.033],[-.078,.019,.024,-.024],[-.088,.003,.011,-.022]],10,20,(x,y,z)=>[x-s*(.019+.011*bell(y+.044,.025)),y,z]);
  for(let close of [0,1]){
   const thumb=[[.004,-.015,-.026,.019],[-.012,-.024,-.039,.023],[-.029,-.037,-.052,.024],[-.041,-.053,-.061,.021],[-.048,-.067,-.062,.019],[-.053,-.079,-.055,.017],[-.055,-.091,-.044,.016],[-.057,-.099,-.032,.015],[-.058,-.102,-.025,.009],[-.059,-.104,-.022,.002]];
   // An orthogonal section follows the thumb from the web to the pad.
   let track=thumb.map(([x,y,z,r],i)=>[(x-.007*(1-close)*i/9)*s,y,z-(1-close)*.032*i/9,r]);
   const norm=([x,y,z])=>{let length=Math.hypot(x,y,z);return [x/length,y/length,z/length]};
   const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
   let side=[1,0,0];
   let frame=track.map((pt,i)=>{
    let tangent=norm(track[Math.min(i+1,9)].slice(0,3).map((x,j)=>x-track[Math.max(i-1,0)][j]));
    let normal=norm(cross(tangent,side));side=cross(normal,tangent);
    return [side,normal]
   });
   rings(H,thumb.map((v,i)=>[-i,1,1]),10,20,false,(x,y,z,a,i)=>{
    let [u,v]=frame[i],p=track[i];
    return u.map((n,j)=>p[j]+p[3]*(n*x+v[j]*z))
   })
  }
  let thumbClosed=parts.pop(),thumb=parts.at(-1);
  thumb.open=thumb.v.slice();thumb.close=thumbClosed.v;thumb.wrist=H;
  loft(B,[[.079,.047,.056,.001],[.052,.055,.07,0],[.018,.058,.085,-.004],[-.002,.062,.106,-.02],[-.028,.068,.139,-.05],[-.054,.074,.161,-.067],[-.074,.078,.169,-.071],[-.089,.078,.17,-.071]],10,36,(x,y,z)=>[x,y+.011*bell(z+.24,.047),z]);
  const shoe=parts.at(-1);
  mapArtwork(shoe,i=>{
   let j=i*8,u=shoe.v[j],h=shoe.v[j+1],z=shoe.v[j+2];
   let t=clamp((.079-h)/.168),q=sin(shoe.v[j+6]*tau/1023);
   let c=s>0?262:462;
   return [c-s*(t*t*11)-q*(14+19*t*t),685+75*t,884+s*(98+9*t*t)+q*(14+14*t*t),685+72*t]
  },i=>shoe.v[i*8+2]+.05);

  refit(shoe,k,'shoe');
  rings(B,[[-.069,.077,.173,-.071],[-.085,.08,.176,-.072],[-.106,.078,.172,-.07]],6,24,false,(x,y,z)=>[x,y+.018*bell(z+.24,.051),z]);
  rings(B,[[-.102,.079,.172,-.07],[-.114,.076,.167,-.07],[-.117,.002,.006,-.07]],8,22);
  for(let j=0;j<4;j++)oval(B,0,-.114,-.177+j*.063,.056,.004,.012,2,8);
  if(k!==0&&!concepts[k].naturalWidth)for(let j=0;j<5;j++)oval(B,0,.015-.013*j,-.083-.023*j,.044,.004,.006,6,16);
  if(k!==0&&!concepts[k].naturalWidth)rings(B,[[-.026,.071,.125,-.034],[-.046,.077,.139,-.042]],2,32,false,(x,y,z,a)=>[x,y+.028*cos(a),z]);
  rings(B,[[-.057,.079,.174,-.072],[-.077,.08,.175,-.072]],2,28,false,(x,y,z)=>[x,y+.022*bell(z+.235,.045),z]);
  if(k!==0){oval(B,0,-.032,.086,.055,.021,.013,trim);oval(B,0,-.036,.101,.038,.009,.003,3)}
 }
 rings('drink',[[.137,.047,.047],[.125,.055,.055],[.092,.066,.066],[-.091,.066,.066],[-.119,.054,.054]],7,16);
 for(let y of [.13,-.12])rings('drink',[[y+.008,.001,.001],[y+.007,.058,.058],[y-.005,.059,.059]],6);
 rings('drink',[[.016,.068,.068],[-.019,.068,.068]],9,18,false,(x,y,z,a)=>[x,y+.05*cos(a),z]);
 // The scout has an asymmetric receiver and two swept side rails.
 // The operator wears a ridged crown, heavy shoulder guards and a reinforced jaw.
 if(enemy===1){
  for(let s of [-1,1]){
   oval('head',s*.115,.12,.005,.018,.048,.043,8,20);
   oval('head',s*.13,.12,.005,.006,.035,.031,5,20);
   oval('head',s*.135,.12,.005,.006,.025,.022,8,20);
   loft('head',[[.255,.002,.008,.132],[.22,.012,.053,.07],[.17,.017,.082,.03],[.136,.011,.042,.019]],8,15,(x,y,z)=>[x+s*(.104+.103*(y-.116)),y,z]);
   rings('head',[[.241,.004,.008,.102],[.166,.006,.025,.05]],5,12,false,(x,y,z)=>[x+s*.123,y,z])
  }
  oval('head',.115,.237,.054,.007,.099,.009,8,10);
  oval('head',.115,.328,.054,.008,.013,.009,5,10)
 }
 if(enemy===2){
  loft('head',[[.305,.01,.02,.089],[.288,.032,.07,.052],[.239,.046,.116,.007],[.192,.042,.117,-.014]],8,18);
  loft('head',[[.303,.004,.016,.089],[.284,.01,.081,.048],[.228,.013,.135,.003],[.192,.007,.128,-.013]],5,16);
  for(let s of [-1,1]){
   oval('head',s*.086,.066,-.05,.03,.06,.062,8,12);
   oval('head',s*.098,.062,-.069,.014,.033,.042,5,12);
   const sweep=(x,y,z)=>[x+s*.031,y+.047*s*x/.14,z];
   rings('u'+s,[[.111,.029,.042],[.077,.103,.14],[.024,.142,.153],[-.066,.136,.147],[-.096,.109,.131]],8,18,false,sweep);
   rings('u'+s,[[.012,.145,.155],[-.003,.144,.155]],7,18,false,sweep);
   rings('u'+s,[[-.016,.145,.154],[-.022,.145,.154]],7,18,false,sweep)
  }
 }
 wardrobe.set(key,{ms,parts,tex,uv:suitMesh.uv,ready:hasArt});
 }
 // Indexed, depth-tested triangle rasterizer with interpolated normals.
 function drawPart(part,m,detail=false){
 let {p,v,idx,material}=part,helmet=part.id==='head'&&material===0;
 for(let i=0,j=0;i<v.length;i+=8,j+=7){
 let x=v[i],y=v[i+1],z=v[i+2],d=m[8]*x+m[9]*y+m[10]*z+m[11],f=proj/(1-d*.13);
 p[j]=W*.5+(m[0]*x+m[1]*y+m[2]*z+m[3])*f;p[j+1]=H*.5-(m[4]*x+m[5]*y+m[6]*z+m[7])*f;p[j+2]=d;
 x=v[i+3];y=v[i+4];z=v[i+5];p[j+3]=63.5+63*(m[0]*x+m[1]*y+m[2]*z);p[j+4]=63.5+63*(m[4]*x+m[5]*y+m[6]*z);p[j+5]=v[i+6];p[j+6]=v[i+7]
 }
 for(let i=0;i<idx.length;i+=3){
 if(detail&&part.forearm[idx[i]]!==4)continue;
 let a=idx[i]*7,b=idx[i+1]*7,c=idx[i+2]*7,X=p[a],Y=p[a+1],bx=p[b]-X,by=p[b+1]-Y,cx=p[c]-X,cy=p[c+1]-Y,D=bx*cy-by*cx;if(D<=.0001)continue;
 let lx=Math.max(0,Math.ceil(Math.min(X,p[b],p[c]))),rx=Math.min(W-1,Math.floor(Math.max(X,p[b],p[c]))),ly=Math.max(0,Math.ceil(Math.min(Y,p[b+1],p[c+1]))),ry=Math.min(H-1,Math.floor(Math.max(Y,p[b+1],p[c+1])));
 if(lx>rx||ly>ry)continue;
 let chart=reference&&(!rival||part===suitMesh)&&part.uv;
 if(chart){
  let side=part.charts[i],i0=idx[i]*4+side,i1=idx[i+1]*4+side,i2=idx[i+2]*4+side;
  p[a+5]=chart[i0];p[b+5]=chart[i1];p[c+5]=chart[i2];
  p[a+6]=chart[i0+1];p[b+6]=chart[i1+1];p[c+6]=chart[i2+1]
 }
 let masks=!chart&&part.face?tex[part.face[i]]:null;
 let ib=cy/D,ic=-by/D,jb=-cx/D,jc=bx/D;
 for(let y=ly;y<=ry;y++){
 let u=(lx-X)*ib+(y-Y)*jb,vv=(lx-X)*ic+(y-Y)*jc;
 for(let x=lx,q=y*W+lx;x<=rx;x++,q++,u+=ib,vv+=ic){
 let w=1-u-vv;if(w<-.00005||u<-.00005||vv<-.00005)continue;
 let d=p[a+2]*w+p[b+2]*u+p[c+2]*vv;if(zb[q]>=d)continue;zb[q]=d;
 let xx=(p[a+3]*w+p[b+3]*u+p[c+3]*vv)|0,yy=(p[a+4]*w+p[b+4]*u+p[c+4]*vv)|0;
 let U=(p[a+5]*w+p[b+5]*u+p[c+5]*vv)|0,V=(p[a+6]*w+p[b+6]*u+p[c+6]*vv)|0;
 let uv=((U>>1)&127)+(((V>>1)&127)<<7),rough=material===2?0:weave.rough[uv];
 let slot=masks?masks[U+(V<<10)]:material;
 let lut=(clamp(yy+weave.ny[uv]*rough*3,0,127)<<7)+(clamp(xx+weave.nx[uv]*rough*3,0,127)|0)+(rough>.67?32768:rough>.45?16384:0);
 let color=ms[slot][lut];
 if(masks){
  // Filter narrow metallic piping at subpixel widths and preserve the fabric weave.
  let neighbor=masks[U+1+((V+1)<<10)];
  if(neighbor!==slot){
   let b=ms[neighbor][lut];
   color=0xff000000|(((((color&0xff00ff)*3+(b&0xff00ff))>>>2)&0xff00ff))|((((color&0xff00)*3+(b&0xff00))>>>2)&0xff00)
  }else if(slot===1||slot===10){
   let t=(weave.grain[uv]*5)|0;
   color=(color&0xff000000)|Math.min(255,(color&255)+t)|(Math.min(255,(color>>8&255)+t)<<8)|(Math.min(255,(color>>16&255)+t)<<16)
  }
 }
 if(chart){
  let i0=idx[i],i1=idx[i+1],i2=idx[i+2],f=part.fade;
  let side=f[i0]*w+f[i1]*u+f[i2]*vv;
  let source=color;
  color=clothShade(p[a+5]*w+p[b+5]*u+p[c+5]*vv,p[a+6]*w+p[b+6]*u+p[c+6]*vv,xx,yy,source);
  if(side>.01&&side<.99){
   let alt=2-part.charts[i];i0=i0*4+alt;i1=i1*4+alt;i2=i2*4+alt;
   let other=clothShade(chart[i0]*w+chart[i1]*u+chart[i2]*vv,chart[i0+1]*w+chart[i1+1]*u+chart[i2+1]*vv,xx,yy,source);
   let b=(alt?side:1-side)*256|0;
   color=0xff000000|((((color&0xff00ff)*(256-b)+(other&0xff00ff)*b)>>>8)&0xff00ff)|((((color&0xff00)*(256-b)+(other&0xff00)*b)>>>8)&0xff00);
  }
 }else if(helmet){
 let back=Math.min(U,1024-U)/163,face=Math.abs(512-U)/163,h=V/510;
 let sweep=back-.70+.77*h,beak=face-1.39+2.99*h;
 let crown=Math.abs(beak+.58),ear=Math.abs(face-1.97-.92*(h-.46));
 let code=0;
 if((sweep<.046&&sweep>-.19&&h<.73)||(beak<0&&h<.473)||h<.034||ear<.097&&h>.26&&h<.84)code=2;
 if((Math.abs(sweep-.065)<.025&&h<.73)||(Math.abs(beak)<.032&&h<.51)||crown<.036&&h<.33||face<.027&&h<.41||ear<.027&&h>.26)code=5;
 if(h>.51&&face<.082+(h-.5)*1.22||h>.63&&back<1.65)code=10;
 if(h>.45&&h<.82&&Math.abs(face-1.81+1.6*(h-.45))<.087)code=2;
 if(h<.48&&Math.abs(beak+.16)<.047||h<.71&&Math.abs(sweep+.055)<.029)code=6;
 if(h>.61&&h<.81&&Math.abs(face-.6-1.1*(h-.6))<.025)code=2;
 if(code)color=ms[code][(yy<<7)+xx]
 }
 if(part.wrist){
  if((V>147&&V<155)||(V>314&&V<321))color=ms[5][lut];
  else if((V>166&&V<277)||(V>333&&V<412))color=ms[0][lut]
 }
 if(rival){
  const cold=rival===1,light=cold?0xffffb532:0xff3332ff;
  const s=maskInk[lut],edge=Math.max(0,Math.abs(xx-64)-34);
  if(!chart)color=s;
  if(helmet){
   // Polar visor pattern. UV here is intrinsic to the closed shell, never the face of a costume.
   let ax=Math.abs(512-U),side=ax<250,slot=V-(cold?292-ax*.565:235+ax*.17-.00166*ax*ax);
   let tint=s&255;
   if(side&&slot<54&&slot> -92)color=0xff000000|((tint+21)<<16)|((tint+10)<<8)|tint;
   if(side&&Math.abs(slot+87)<5||ax>256&&ax<269||V>319&&Math.abs(ax-.77*(V-313)-31)<8)color=ms[8][lut];
   if(cold){
    if(ax<300&&Math.abs(slot)<18||ax>233&&ax<247&&V<189)color=light;
    if(ax<202&&Math.abs(slot+3)<6||ax>348&&ax<362&&V<285)color=0xfffffcdd;
    if(ax<210&&Math.abs(slot-33)<5)color=0xff2523ff;
   }else{
    if(ax<260&&Math.abs(slot)<14||ax<215&&Math.abs(slot-29)<4||Math.abs(ax-169+.287*V)<6&&V<196)color=light;
    if(ax<248&&Math.abs(slot)<4)color=0xff9bbdff
   }
  }else if(part.id==='head')color=material===5?light:s;
  else if(part.id?.[0]==='u'&&material===7)color=light;
  else if((part.id?.[0]==='f'||part.id?.[0]==='b')&&material===6)color=light;
  if(edge){
   let r=color&255,g=(color>>8)&255,b=color>>16&255;
   color=0xff000000|Math.min(255,r+edge*(cold?.3:1.66))|(Math.min(255,g+edge*(cold?.96:.22))<<8)|(Math.min(255,b+edge*(cold?1.52:.38))<<16)
  }
 }
 pix[q]=color
 }}}
 }
 // One leg through a sprint cycle as joint angles. t=0 is the foot strike.
 // Columns: time, hip flexion, knee flexion, foot pitch, lateral reach.
 const sprint=[[0,.50,.30,-.02,-.040],[.05,.36,.46,-.05,-.046],[.10,.14,.50,-.20,-.050],[.16,-.14,.36,-.62,-.044],[.21,-.36,.24,-1.06,-.032],[.27,-.40,.62,-1.24,-.016],[.35,-.22,1.34,-1.30,-.004],[.44,.14,1.98,-1.14,.004],[.53,.60,2.14,-.86,.010],[.62,.98,1.86,-.56,.014],[.71,1.16,1.38,-.28,.014],[.80,1.10,.86,-.04,.006],[.89,.86,.44,.16,-.014],[.95,.66,.28,.10,-.030],[1,.50,.30,-.02,-.040]];
 function curve(rows,t){
  let j=0;while(j<rows.length-2&&t>=rows[j+1][0])j++;
  const n=rows.length-1,a=rows[(j+n-1)%n],b=rows[j],c=rows[j+1],d=rows[(j+2)%n===0?0:(j+2>n?(j+2)%n:j+2)],h=c[0]-b[0],u=(t-b[0])/h;
  const ta=a[0]>b[0]?a[0]-1:a[0],td=d[0]<c[0]?d[0]+1:d[0];
  return b.map((x,i)=>{if(!i)return t;const m0=(c[i]-a[i])/(c[0]-ta)*h,m1=(d[i]-x)/(td-b[0])*h;return x+u*(m0+u*((3*(c[i]-x)-2*m0-m1)+u*(2*(x-c[i])+m0+m1)))})
 }
 function stridePose(t,stride){
  const [,hip,knee,pitch,reach]=curve(sprint,t),power=clamp((stride-4.4)/1.9);
  const H=hip*(.93+.13*power),K=knee*(.95+.07*power),hipY=.971-.041*cos(tau*(2*t-.167));
  let z=-(.48*sin(H)+.49*sin(H-K)),y=hipY-(.48*cos(H)+.49*cos(H-K)),r=pitch;
  // During contact the sole stays on the road and travels back with it.
  const w=smooth((t>.93?(t-.93)/.07:1)*(t<.5?1:1))*(t>.93?1:0)+(t<=.5?1-smooth((t-.15)/.09):0);
  if(w>0){const u=t>.5?t-1:t,roll=-.05-1.0*smooth((u-.075)/.13),back=-.36+u*stride*.84;
   r=mix(r,roll,w);z=mix(z,back+.203*cos(roll)+.105*sin(roll)-.16,w);y=mix(y,.105*cos(roll)-.203*sin(roll),w)}
  // Arms swing against the legs from the shoulder, elbows close to ninety degrees.
  const s=cos(tau*(t-.035)),arm=.06-.98*s-.06*cos(2*tau*t),elbow=1.5-.3*s+.1*sin(tau*t);
  return [z,Math.max(y,.07),r,reach,arm,elbow,.2+.1*Math.max(0,s)]
 }
 // Solve the two bone chain in 3D around a forward knee pole.
 // Off-axis foot placement must not rotate the shin around the ankle.
 function leg(M,s,root,ay,az,foot,dx,bank,slide){
  const L=.48,N=.49;
  let len=Math.hypot(dx,ay,az)||.01,R=clamp(len,.065,L+N-.0003);
  let x=dx/len,y=-ay/len,z=az/len;
  let poleX=s*(.029+.22*slide),poleZ=-1;
  let dot=poleX*x+poleZ*z,px=poleX-x*dot,py=-y*dot,pz=poleZ-z*dot;
  let norm=Math.hypot(px,py,pz)||1;px/=norm;py/=norm;pz/=norm;
  let along=(L*L-N*N+R*R)/(2*R),radius=Math.sqrt(Math.max(0,L*L-along*along));
  let kx=along*x+px*radius,ky=along*y+py*radius,kz=along*z+pz*radius;
  let ax=y*pz-z*py,ay0=z*px-x*pz,az0=x*py-y*px;
  function segment(x,y,z,tx,ty,tz){
   let u=[ax,-x,az0*y-ay0*z,tx,ay0,-y,ax*z-az0*x,ty,az0,-z,ay0*x-ax*y,tz],m=[];
   for(let i=0;i<12;i+=4)for(let j=0;j<4;j++)m[i+j]=root[i]*u[j]+root[i+1]*u[j+4]+root[i+2]*u[j+8]+(j===3?root[i+3]:0);
   return m
  }
  M['t'+s]=segment(kx/L,ky/L,kz/L,s*.093,0,0);
  M['c'+s]=segment((R*x-kx)/N,(R*y-ky)/N,(R*z-kz)/N,s*.093+kx,ky,kz);
  M['b'+s]=bone(root,s*.093+R*x,R*y,R*z,foot,-s*bank,0)
 }
 function wrist(M,s,target,pole){
 let u=M['u'+s],start=[u[3],u[7],u[11]],v=target.map((p,i)=>p-start[i]);
 let len=Math.hypot(...v)||.001,dir=v.map(n=>n/len),r=clamp(len,.104,.707),hand=start.map((n,i)=>n+r*dir[i]);
 let along=(.337**2-.37**2+r*r)/(2*r),radius=Math.sqrt(Math.max(0,.337**2-along**2));
 let dot=dir.reduce((a,n,i)=>a+n*pole[i],0),normal=pole.map((n,i)=>n-dot*dir[i]),l=Math.hypot(...normal)||1;
 let elbow=start.map((n,i)=>n+dir[i]*along+normal[i]*radius/l);
 M['u'+s]=linkArm(start,elbow,.337);M['f'+s]=linkArm(elbow,hand,.37)
 }
 function render(g,k,x,y,scale,phase,run,jump,slide,lean,yaw,pitch,drink=-1,hit=0,land=0,air=0,stride=4.76,recovery=0,progress=.45,ground=null,inspect=false,handFocus=-1,cue=null){
 rival=cue?.rival||0;if(!cue?.rig)loadSuit(k);
 if(rival){maskInk=maskInk||matcap(0x131929,true);activeSuit=-1;reference=darkSuit(rival)}
 build(k,rival);
 // Supersample the still garment view and reuse it until the viewing angle changes.
 if(inspect&&!studio)studio=buffer(1060,1780);
 let compact=!cue?.performance&&ground!==null&&!cue?.finish&&cue?.start==null&&scale<=235;
 const close=cue?.performance&&scale>361;
 if(close&&!closeBuffer)closeBuffer=buffer(1064,1260);
 let buf=close?closeBuffer:inspect?studio:cue?.performance&&scale<115?castBuffer:compact||cue?.performance&&scale<186?raceBuffer:normal;
 ({cv,ctx,im,pix,zb,W,H}=buf);
 // Commit each actor to their own surface. Only the temporary depth and
 // triangle buffers are shared when several suits are drawn in the same frame.
 if(cue?.performance&&!cue.rig){
  let portrait=portraits.get(outfit);
  if(!portrait||portrait.width!==W||portrait.height!==H){
   portrait=surface(W,H);portraits.set(outfit,portrait)
  }
  cv=portrait;ctx=cv.getContext('2d')
 }
 if(handFocus<0&&inspect&&buf.angle===yaw&&buf.outfit===skin&&buf.art===!!reference){
  let r=scale/780;g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(cv,x-W*r/2,y-H*r/2,W*r,H*r);g.restore();return
 }
 if(inspect){buf.angle=handFocus<0?yaw:NaN;buf.outfit=skin;buf.art=!!reference}
 proj=close?Math.min(537,scale*1.14):cue?.performance?Math.min(359,Math.max(102,scale*1.19)):handFocus>=0?1750:inspect?780:ground===null?395:compact?Math.min(229,Math.max(142,scale*1.21)):Math.min(370,Math.max(178,scale*1.73));if(!cue?.rig){pix.fill(0);zb.fill(-100)}
 // Warm-up choreography uses the same ankle and wrist targets as the race.
 const warm=cue?.start,opening=warm!=null,arrived=Number.isFinite(cue?.finish);
 // Do not sample the victory timeline during play or in the wardrobe.
 const finish=arrived?cue.finish:0;
 const clock=opening?warm:0,launch=opening?1-smooth((clock-5.06)/.34):0;
 const knot=opening?1-smooth((clock-1.34)/.86):0;
 const pull=opening?smooth((clock-.63)/.46)*(1-smooth((clock-1.21)/.32)):0;
 const tuck=opening?smooth((clock-4.12)/.72)*launch:0;
 const shake=opening?sin(9*(clock-2.18))*smooth((clock-2.1)/.23)*(1-smooth((clock-2.65)/.33)):0;
 const spring=a=>{let u=clamp((clock-a)/.327);return 4*u*(1-u)};
 const dip=a=>Math.exp(-(((clock-a)/.094)**2));
 const hop=opening?.14*spring(3.02)+.167*spring(3.55):0;
 const bounce=opening?.093*dip(2.94)+.104*dip(3.424)+.078*dip(3.956):0;
 const cueAt=(a,b)=>arrived?smooth((finish-a)/(b-a)):0;
 const bend=cueAt(3.55,4.39)*(1-cueAt(4.57,5.23));
 const liftCan=cueAt(5.33,5.98),lower=cueAt(6.97,7.56);
 const celebrate=cueAt(7.01,8.065),peace=cueAt(7.72,8.255);
 const victoryNod=peace>0 ? .066*peace*sin(finish*4) : 0;
 const glance=cueAt(1.03,1.33)*(1-cueAt(1.58,2.01))+.66*cueAt(2.97,3.58)*(1-cueAt(4.59,5.24));
 const walk=arrived?smooth((finish-.24)/.98):0;
 const right=arrived?smooth((finish-.21)/.45):0,left=arrived?smooth((finish-.69)/.5):0;
 const look=arrived?smooth((finish-.08)/.52):0;
 const weight=arrived?-.066*sin(PI*right)+.057*sin(PI*left):0;
 const reset=opening?1-smooth((clock-2.13)/.844):0;
 const setL=opening?smooth((clock-2.058)/.437):0,setR=opening?smooth((clock-2.478)/.493):0;
 const heading=-1.48*walk-1.631*celebrate-2.29*reset;
 let t=(phase/tau%1+1)%1,cycle=t*2%1,drive=run*(1-jump)*(1-slide)*(1-launch),stumble=smooth(hit/.55);
 let twist=cos(tau*(t+.073))*drive,shift=cos(tau*(t-.045))*drive;
 // Air time is reconstructed from vertical velocity, independent of frame rate.
 const flight=clamp(.5-air*.489),leadSign=cue?.lead||1;
 const rise=smooth(flight/.39),drop=smooth((flight-.52)/.45),peak=sin(PI*flight);
 let h=1.067+drive*(-.096-.041*cos(tau*(cycle-.167)))-(.073+.065*peak)*jump-.094*land-.179*stumble;
 let pose=slide*(1-slide)*4,glide=slide*(progress-.45);
 let sway=slide*sin(PI*progress);
 h=mix(h,.158,slide)-.081*pose;
 h+=hop-.416*bend-bounce-.537*knot-.229*tuck-.034*launch-.034*walk-.43*Math.abs(weight);
 if(cue?.seated)h=.76;if(cue?.board!=null)h=.9-.22*cue.board+.02*sin(phase*1.3);if(cue?.tuck)h-=.02*cue.tuck;
 if(cue?.crash)h-=.486*cue.kneel;
 let view=bone(unit,0,0,0,pitch),frame=bone(view,0,-1,0,0,yaw+heading);
 let rock=opening?.058*(sin(PI*setL)-sin(PI*setR)):0;
 if(cue?.lay){
  let lean=cue.lay,Y=.209+.858*Math.max(0,cos(lean));
  frame=bone(frame,0,Y,-.06*sin(lean),lean);
  frame=bone(frame,0,-1.067,0)
 }
 if(cue?.spin){frame=bone(frame,0,1.02,0,cue.spin);frame=bone(frame,0,-1.02,0)}
 let root=bone(frame,shift*.017+weight+.026*knot-.05*tuck+rock,h-.38*Math.abs(rock),.041*knot);
 let spine=-.294*drive-(.18+.252*peak)*jump-.19*land+.68*stumble+.04*sin(phase*2)*drive;
 spine+=-.75*bend-.093*glance-1.05*knot-.574*tuck-.045*launch+.047*shake-.53*bounce-.049*walk;
 let tilt=cueAt(5.72,6.24)*(1-cueAt(6.84,7.27));
 let leanSide=-lean*.141+.046*shift+.075*shake+.095*tuck-.08*knot;
 let M={hip:bone(root,0,0,0,-.043*drive-.24*knot,.12*twist+.08*jump*leadSign,-.062*shift+.068*slide),
 body:bone(root,0,.018,0,spine+.662*slide+.077*sway-.139*glide-pose*(recovery?.54:.33),-.214*twist-.22*jump*leadSign-.092*lean+.095*slide+.53*stumble-.18*knot+.23*tuck-.42*(look-walk)+.4*rock*9,leanSide-.062*slide-.074*jump*leadSign)};
 if(cue?.performance){
  M.body=bone(M.body,0,.005*sin(phase*1.47),0,cue.lean||0,cue.turn||0,cue.sway||0)
 }
 M.neck=bone(M.body,0,.642,-.007*drive,.112*drive+.07*tilt-.33*slide+.15*tuck,.108*twist-.033*slide-.34*(look-walk),-leanSide*.32);
 M.head=bone(M.neck,0,.093,-.009-.02*drive,.106*drive+.21*jump+.39*tilt-.335*glance+.15*bend+victoryNod-.582*slide+.08*pose+.213*tuck-.27*knot+.26*sin(PI*reset),.146*twist-.07*slide+.18*lean-.29*(look-walk)-.51*(cueAt(6.888,7.6)-celebrate)+.18*knot,-leanSide*.47+.04*slide);
 for(let s of [-1,1]){
 if(s===-1&&cue?.performance)M.head=bone(M.head,0,0,0,cue.nod||0,cue.look||0,cue.roll||0);
 let u=(t+(s<0?.5:0))%1;
 let [z,y0,foot,dx,ar,el,spread]=stridePose(u,stride);
 let az=z*drive,ay=mix(.112,y0,drive),toe=foot*drive;
 let side=(1-drive)*.17+dx*drive*.48;
 let plant=1-smooth((Math.abs((u+.46)%1-.53)-.074)/.172);
 const front=s===leadSign;
 if(jump){
  // The leading knee drives up before the shin opens, with the trail heel tucked.
  let z0=front?-.16-.512*rise+.381*drop:.48+.19*rise-.31*drop;
  let y1=front?.49+.14*rise-.513*drop:.19+.455*rise-.077*drop;
  az+=jump*z0;ay+=jump*(y1-.112);
  side+=jump*(front?-.118+.058*peak:-.085+.139*peak);
  toe+=jump*(front?-.82+.9*rise-.12*drop:-1.03-.26*peak)
 }
 let lead=s<0;
 az=mix(az,lead?-.963:-.52+.09*glide,slide)+pose*(recovery?.245:-.059);
 ay=mix(ay,lead?.143:.111,slide);
 if(!lead){
  let support=smooth(slide/.33);
  ay=mix(ay,.111,support);
  az=mix(az,-.09-.43*smooth((slide-.48)/.52)+.085*glide,support)
 }
 toe=mix(toe,lead?1.17:.036,lead?slide:smooth(slide/.32));
 side=mix(side,lead?.005:.075,slide)+pose*(recovery?.045:.025);
 let bank=.21-.152*drive-.19*slide-.17*jump;
 if(opening){
  let rear=s<0,step=rear?smooth((clock-1.36)/.51):smooth((clock-1.7)/.413);
  let set=rear?smooth((clock-4.26)/.42):smooth((clock-4.04)/.34);
  side-=.095*launch;
  az+=launch*((1-step)*(rear?.674:-.512)+set*(rear?.405:-.184));
  toe-=launch*((rear?1.32:0)*(1-step)+(rear?.85:.04)*set+hop*1.67);
  ay+=launch*((rear?.128:0)*(1-step)+.089*sin(PI*step)+.066*sin(PI*set)+(rear?.115:0)*set-.34*hop);
  bank-=.133*launch;
  if(clock>2.05&&clock<3){
   let f=rear?setL:setR,offset=-2.29*(1-f)-heading;
   side=s*(cos(offset)*s*.168-rock)-.093;
   az=-sin(offset)*s*.168-.074*sin(PI*f);
   ay+=.135*sin(PI*f);toe-=.23*sin(PI*f);
   bank-=s*offset
  }
 }
 if(arrived){
  let f=s===1?right:left,step=s===1?cueAt(7,7.47):cueAt(7.49,7.995),yawDelta=-1.48*f-1.631*step-heading;
  side=s*(cos(yawDelta)*s*mix(.263,.17,f)+sin(yawDelta)*(-s*.058*f)-weight)-.093;
  az=-sin(yawDelta)*s*mix(.263,.17,f)+cos(yawDelta)*(-s*.058*f);
  ay+=.119*(sin(PI*f)+sin(PI*step));toe=-.24*(sin(PI*f)+sin(PI*step));
  bank=.21-.135*f-s*yawDelta
 }
 if(cue?.seated){az=-.55;ay=.168;toe=.22;side=.12}
 if(cue?.board!=null){az=s>0?-.34:.3;ay=.105;toe=0;side=-.06;bank=.1}
 if(cue?.tuck){az=mix(az,-.34-.05*s,cue.tuck);ay=mix(ay,.52,cue.tuck);toe=mix(toe,-.5,cue.tuck);side=mix(side,.02,cue.tuck)}
 if(cue?.pedal){az=-.328+.15*s*cos(phase*.44);ay=.183+.14*s*sin(phase*.44);side=.09;toe=.08}
 if(cue?.crash){az=(s>0?-.43:.12)*cue.kneel;ay=.098}
 if(cue?.fly){az=.24+s*.11;ay=.22+s*.067;toe=-1;side=.024}
 leg(M,s,root,h-ay,az,toe,side*s-.017*shift-.047*lean*(.43+.57*plant),bank,slide*.24);
 let arm=-.13+(ar+.13)*drive+jump*(front?-1.1+.34*drop:1.55-.63*drop)+.46*stumble;
 let elbow=.29+(el-.29)*drive+jump*(front?.61+.35*drop:1.025+.11*peak);
 spread=.407+(.086+spread*.32-.407)*drive+jump*(-.197+.244*peak)+.41*stumble+.14*land;
 arm=mix(arm,s<0?.605:-1.62,slide);elbow=mix(elbow,s<0?.84:1.37,slide);
 spread+=.138*slide+.18*pose;
 if(opening){
  arm+=.17*shake*s+.22*knot+hop*1.9-.92*bounce;
  elbow+=.29*knot+.31*launch+hop*1.87;
  spread+=.095*shake+.22*hop-.14*launch;
  arm=mix(arm,s<0?1.51:-.91,tuck);
  elbow=mix(elbow,s<0?1.57:.81,tuck);
  spread=mix(spread,s<0?.42:.23,tuck)
 }
 if(arrived){arm+=s*.24*sin(PI*walk);elbow+=.22*walk;spread-=.18*walk}
 if(cue?.plunge!=null){arm=2.38+.41*sin(cue.plunge*21+s);elbow=.28;spread=.81*s+.39}
 if(cue?.seated){arm=.52;elbow=.59;spread=.21}
 if(cue?.board!=null){arm=.34*s+.2*sin(phase*.9+s);elbow=.62;spread=.95+.22*s*lean}
 if(cue?.tuck){arm=mix(arm,.95,cue.tuck);elbow=mix(elbow,1.5,cue.tuck);spread=mix(spread,.14,cue.tuck)}
 if(cue?.idle){arm=-.06+.03*sin(phase);elbow=.34;spread=.24+.015*sin(phase)}
 if(cue?.pedal){arm=.97;elbow=.55;spread=.18}
 if(cue?.fly){arm=2.64;elbow=.14;spread=.15}
 M['u'+s]=bone(M.body,s*.235,.543-.012*s*shift+.012*drive,-.013*s*twist,arm-.032*drive,0,s*spread);
 M['f'+s]=bone(M['u'+s],0,-.337,0,elbow,-s*.2,-s*(drink>=0?.24:.235-.13*drive));
 if(slide>.005){
  let q=bone(root,...(s<0?[-.43,.615-.26*glide,-.398]:[.414,-.081,.56+.1*glide]));
  let hand=bone(M['f'+s],0,-.37,0),target=[3,7,11].map(i=>mix(hand[i],q[i],smooth(slide)));
  let p=bone(frame,.73*s,s<0?.42:.34,.6);
  wrist(M,s,target,[3,7,11].map(i=>p[i]-frame[i]))
 }
 if(opening&&clock<1.97){
  let grip=1-smooth((clock-1.28)/.51),weave=sin(clock*11.2);
  let focus=bone(frame,.191+s*(.056+.139*pull)+.054*weave*(1-pull),.159+.12*pull+.047*(1+s*cos(clock*11.2)),-.575+.035*weave*s);
  let rest=bone(M['f'+s],0,-.37,0),p=bone(frame,s,.18,.42);
  wrist(M,s,[3,7,11].map(i=>mix(rest[i],focus[i],grip)),[3,7,11].map(i=>p[i]-frame[i]))
 }
 if(arrived){
  const xyz=m=>[m[3],m[7],m[11]];
  const aim=(a,b,u)=>a.map((p,i)=>mix(p,b[i],u));
  const toView=(x,y,z)=>xyz(bone(view,x,y,z));
  const rest=xyz(bone(M['f'+s],0,-.37,0));
  if(s<0){
   // Reach the pocket, feed the coin slot, press the button, follow the tray.
   let aimPoint=aim(rest,xyz(bone(root,-.201,.024+.039*sin(23*finish),-.145)),cueAt(1.03,1.36));
   aimPoint=aim(aimPoint,toView(.40,.38,-.233),cueAt(1.48,1.85));
   aimPoint=aim(aimPoint,toView(.57,.535,-.40),cueAt(1.88,2.206));
   aimPoint=aim(aimPoint,toView(.387,.32,-.275),cueAt(2.25,2.53));
   aimPoint=aim(aimPoint,toView(.558,.253,-.414),cueAt(2.59,2.82));
   aimPoint=aim(aimPoint,toView(.29,.083,-.29),cueAt(2.91,3.32));
   aimPoint=aim(aimPoint,toView(.614,-.516,-.396),cueAt(3.72,4.49));
   aimPoint=aim(aimPoint,toView(.391,.25,-.225),cueAt(4.57,5.23));
   aimPoint=aim(aimPoint,xyz(bone(M.head,-.035,.007,-.259)),liftCan);
   aimPoint=aim(aimPoint,xyz(bone(root,-.365,.135,-.167)),lower);
   let pole=bone(frame,-.67,-.61,.27);
   wrist(M,s,aimPoint,[3,7,11].map(i=>pole[i]-frame[i]));
   if(finish>=finishAt.take){
    let hand=bone(M['f-1'],0,-.378,0),a=liftCan*(1-lower)*(1.29+.64*tilt);
    M.drink=bone(view,hand[3]+.035,cos(pitch)*hand[7]+sin(pitch)*hand[11]+.024,-sin(pitch)*hand[7]+cos(pitch)*hand[11]+.031,a,yaw+heading)
   }
  }else{
   let poseHand=toView(-.37+.02*sin(finish*4),.659+.027*sin(4*finish),.385);
   let armTarget=aim(rest,toView(.394,.382,-.109),cueAt(4.97,5.24)*(1-cueAt(5.38,5.62)));
   armTarget=aim(armTarget,poseHand,peace);
   let pole=bone(frame,.71,-.51,.16);
   if(finish>=4.97)wrist(M,s,armTarget,[3,7,11].map(i=>pole[i]-frame[i]))
  }
 }
 }
 if(cue?.performance)for(let s of [-1,1]){
  const key=s===1?'left':'right',data=cue[key];
  if(!data)continue;
  let target=bone(frame,data[0],1+data[1],data[2]),elbow=bone(frame,s*.44,-.45,.21);
  wrist(M,s,[target[3],target[7],target[11]],[3,7,11].map(i=>elbow[i]-frame[i]))
 }
 for(let s of [-1,1]){
  let f=M['f'+s],grip=(drink>=0&&s<0);
  M['hand'+s]=bone(f,0,-.293,0,.031,-s*(.45-.28*drive+.16*slide),-s*.237)
 }
 if(peace>0){
  let m=M.hand1,rotation=bone(view,0,0,0,0,PI*.5,PI+.07);
  for(let i=0;i<12;i++)if(i%4!==3)m[i]=mix(m[i],rotation[i],peace)
 }
 for(let part of parts)if(part.wrist){
   let curl=clamp(.49-.14*drive-.37*jump-.4*slide+.065*twist);
   if(knot>.1)curl=.28+.18*sin(clock*11.2);
   if(part.wrist==='hand-1'&&arrived){
    curl=.47;
    if(part.digit===0)curl-=.45*cueAt(2.32,2.7)*(1-cueAt(2.89,3.25))
   }
   if(part.wrist==='hand1'&&peace)curl=mix(curl,part.digit<2?0:1,peace);
   if(cue?.performance&&cue[part.wrist==='hand1'?'left':'right']){
    curl=(part.wrist==='hand1'?cue.leftGrip:cue.rightGrip)??cue.grip??.68;
    if(part.wrist==='hand-1'&&cue.point&&part.digit===0)curl=mix(curl,.025,cue.point)
   }
   if(handFocus>=0)curl=handFocus;
   let from=part.open,to=part.close;
   if(part.samples){
    let j=Math.min(3,Math.floor(curl*4));from=part.samples[j];to=part.samples[j+1];curl=curl*4-j
   }
   for(let j=0;j<part.v.length;j+=8){
    for(let n=j;n<j+6;n++)part.v[n]=mix(from[n],to[n],curl);
    if(peace&&part.wrist==='hand1'&&part.digit<2){
     let dy=Math.max(0,-part.v[j+1]-.076);
     part.v[j+2]+=peace*(.008+dy*.255)*(part.digit?1:-1)*smooth(dy/.052);
     part.v[j+1]-=peace*dy*.118
    }
   }
 }
 if(handFocus>=0){
  // Follow the near glove, keeping the actual wrist and arm in the frame.
  let hand=bone(M.hand1,0,-.074,0);
  for(let m of Object.values(M))for(let j of [3,7,11])m[j]-=hand[j]
 }
 if(cue?.rig){cue.rig(M,parts);return}
 suitMesh.pose(M);drawPart(suitMesh,unit,handFocus>=0);
 for(let part of parts)if(M[part.id]&&(handFocus<0||part.id==="hand1"||part.id==="f1"))drawPart(part,M[part.id]);
 ctx.putImageData(im,0,0);
 if(M.drink&&typeof tin==='function'){
  let m=M.drink,k=proj/(1-m[11]*.13);
  ctx.save();ctx.translate(W/2+m[3]*k,H/2-m[7]*k);ctx.rotate(Math.atan2(m[1],m[5]));
  ctx.drawImage(tin(0),-.084*k,-.146*k,.168*k,.292*k);ctx.restore()
 }
 if(arrived&&finish>1.52&&finish<2.232){
  let m=bone(M['f-1'],0,-.405,-.021),k=proj/(1-m[11]*.13);
  ctx.save();ctx.translate(W*.5+k*m[3],H*.5-k*m[7]);ctx.scale(k,k);
  ctx.fillStyle='#a46210';ctx.beginPath();ctx.arc(0,0,.047,0,tau);ctx.fill();
  ctx.fillStyle='#ffe367';ctx.beginPath();ctx.arc(.002,-.004,.042,0,tau);ctx.fill();
  ctx.fillStyle='#b65c12';ctx.font='bold .039px Arial';ctx.textAlign='center';ctx.fillText('100',0,.009);ctx.restore()
 }
 if(opening&&clock<1.76){
  // Shoelaces are attached to the instep and each moving set of finger tips.
  function point(m){
   let k=proj/(1-m[11]*.13);return [W/2+m[3]*k,H/2-m[7]*k]
  }
  let knotAt=point(bone(M.b1,0,.039,-.113));
  ctx.save();ctx.lineCap='round';
  for(let s of [-1,1]){
   let hand=point(bone(M['hand'+s],0,-.096,-.016));
   let snug=smooth((clock-1.22)/.33),x=knotAt[0],y=knotAt[1];
   let x2=mix(hand[0],x+s*proj*.047,snug),y2=mix(hand[1],y-.012*proj,snug);
   ctx.beginPath();ctx.moveTo(x,y);
   ctx.quadraticCurveTo((x+x2)/2+s*.014*proj,(y+y2)/2+.032*proj*(1-pull),x2,y2);
   if(snug>.5)ctx.quadraticCurveTo(x+.063*s*proj,y-.036*proj,x,y);
   ctx.strokeStyle='#0b2952';ctx.lineWidth=proj*.009;ctx.stroke();
   ctx.strokeStyle='#e8f5ff';ctx.lineWidth=proj*.0046;ctx.stroke()
  }
  ctx.restore()
 }
 let r=scale/proj;
 if(ground!==null&&(opening||arrived)){
  for(let s of [-1,1]){
   let boot=M['b'+s],a=bone(boot,0,-.106,-.052),b=bone(boot,0,-.078,-.212);
   let groundY=m=>cos(pitch)*m[7]+sin(pitch)*m[11]+1;
   let m=groundY(a)<groundY(b)?a:b,h0=Math.max(0,groundY(m)),k=scale/(1-m[11]*.13);
   g.save();g.translate(x+k*m[3],y-k*(m[7]-cos(pitch)*h0));g.scale(scale*.223,scale*.049);
   let sh=g.createRadialGradient(0,0,0,0,0,1);sh.addColorStop(0,'#07122bde');sh.addColorStop(1,'#07122b00');g.fillStyle=sh;g.globalAlpha*=1-smooth(h0/.18);g.fillRect(-1,-1,2,2);g.restore()
  }
 }
 g.save();g.imageSmoothingEnabled=true;if(inspect)g.imageSmoothingQuality='high';if(ground!==null)castShadow(g,x,ground,scale,slide);g.drawImage(cv,x-W*r/2,y-H*r/2,W*r,H*r);g.restore()
 }
 return {render,build}
})();
