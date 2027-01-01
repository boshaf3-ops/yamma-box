'use strict';
// Real-time stage camera. The same metre scale is used by the joint rig and props.
// Objects use local transforms; the camera orbits a moving point of interest.
const cinema=(()=>{
 let c,view,F,radius,angle,pitch,faces=[],skyId;
 const at=(m,x,y,z)=>[m[0]*x+m[1]*y+m[2]*z+m[3],m[4]*x+m[5]*y+m[6]*z+m[7],m[8]*x+m[9]*y+m[10]*z+m[11]];
 function screen(v){
  let r=F/Math.max(.025,radius-v[2]);return [W*.5+v[0]*r,H*.5-v[1]*r,r,v[2]]
 }
 function point(m,x=0,y=0,z=0){return screen(at(m,x,y,z))}
 function camera(x,y,z,yaw,tilt,distance,lens=1.16,bg=stage.skyID){
  c=display;angle=yaw;pitch=tilt;radius=distance;F=Math.min(H*lens,W*lens*1.04);skyId=bg;
  view=bone(bone(bone(unit,0,0,0,tilt),0,0,0,0,-angle),-x,-y,-z);
  faces=[];c.save();c.imageSmoothingEnabled=true;
  let skyH=H*.82,skyW=Math.max(W*1.4,skyH*3.66);
  rect(c,0,0,W,H,'#051533');c.save();
  c.translate((W-skyW)*.5+sin(yaw)*.16*skyW,-H*.037-F*tilt*.31);
  sceneImage(c,bg,skyW,skyH);c.restore()
 }
 function wrap(){
  flush();
  c.save();c.globalCompositeOperation='screen';
  glow(c,W*.144,H*.131,H*.597,skyId===3?'#4a38b422':'#ffe4be26');
  c.restore();
  let v=c.createRadialGradient(W/2,H*.47,H*.19,W/2,H*.46,Math.hypot(W,H)*.59);
  v.addColorStop(0,'#03091b00');v.addColorStop(.67,'#05153322');v.addColorStop(1,'#000622a6');rect(c,0,0,W,H,v);
  c.restore()
 }
 function face(m,verts,fill){
  let a=verts.map(v=>at(m,...v));
  if(a.some(p=>p[2]>=radius-.025))return;
  let pts=a.map(screen);
  if(pts.every(p=>p[0]<0)||pts.every(p=>p[0]>W)||pts.every(p=>p[1]<0)||pts.every(p=>p[1]>H))return;
  let dist=a.reduce((n,v)=>n+v[2],0)/a.length;
  faces.push([dist,pts,fill])
 }
 function flush(){
  faces.sort((a,b)=>a[0]-b[0]);
  for(let [,pts,col] of faces){
   let p=pts.flatMap(v=>v.slice(0,2));
   path(c,p,col,col, .49)
  }
  faces=[]
 }
 function box(m,w,h,d,col,edge='#0c2042',cap='#6282b3'){
  let x=w/2,y=h/2,z=d/2;
  for(let n of [-1,1]){
   face(m,[[-x,-y,z*n],[x,-y,z*n],[x,y,z*n],[-x,y,z*n]],col);
   face(m,[[x*n,-y,-z],[x*n,-y,z],[x*n,y,z],[x*n,y,-z]],edge);
   face(m,[[-x,y*n,-z],[x,y*n,-z],[x,y*n,z],[-x,y*n,z]],n===1?cap:edge)
  }
 }
 const chrome=['#192946','#65829c','#d5e5fa','#334966','#f6ffff','#697d95','#132944'];
 function tube(m,r,h,palette=chrome,N=22,spin=0){
  const top=[],bottom=[];
  for(let j=0;j<N;j++){
   let a=tau*j/N+spin,b=a+tau/N,x=r*cos(a),z=r*sin(a),X=r*cos(b),Z=r*sin(b),y=h/2;
   let light=clamp(.5+.47*(m[8]*cos(a)+m[10]*sin(a))-.17*(m[0]*cos(a)+m[2]*sin(a)));
   let col=typeof palette==='string'?palette:palette[Math.min(palette.length-1,Math.floor(light*palette.length))];
   face(m,[[x,-y,z],[X,-y,Z],[X,y,Z],[x,y,z]],col);
   top.push([x,y,z]);bottom.push([x,-y,z])
  }
  face(m,top,typeof palette==='string'?palette:'#bdcde2');face(m,bottom,'#334561')
 }
 function flare(m,x,y,z,r,hue){
  let p=point(m,x,y,z);
  if(p[3]<radius-.09)glow(c,p[0],p[1],p[2]*r,hue)
 }
 function plane(m,img,w,h,back=false){
  // Perspective-correct textured quad, subdivided so type stays legible on oblique screens.
  let a=back?-1:1,ww=img.width,hh=img.height;
  const uv=(x,y)=>point(m,(x-.5)*w*a,(.5-y)*h,0);
  let count=Math.abs(m[8])+Math.abs(m[9])<.029?1:8;
  function tri(A,B,D,u,v,i,j){
   if(Math.max(A[3],B[3],D[3])>radius-.04)return;
   let dx=(B[0]-A[0])/i,dy=(B[1]-A[1])/i,ex=(D[0]-A[0])/j,ey=(D[1]-A[1])/j;
   let X=(A[0]+B[0]+D[0])/3,Y=(A[1]+B[1]+D[1])/3;
   c.save();c.beginPath();
   for(let p of [A,B,D]){let f=1+.84/Math.max(1,Math.hypot(p[0]-X,p[1]-Y));c.lineTo(X+(p[0]-X)*f,Y+(p[1]-Y)*f)}
   c.closePath();c.clip();c.transform(dx,dy,ex,ey,A[0]-dx*u-ex*v,A[1]-dy*u-ey*v);c.drawImage(img,0,0);c.restore()
  }
  for(let y=0;y<count;y++)for(let x=0;x<count;x++){
   let i=ww/count,j=hh/count,u=x*i,v=y*j;
   let A=uv(x/count,y/count),B=uv((x+1)/count,y/count),C=uv((x+1)/count,(y+1)/count),D=uv(x/count,(y+1)/count);
   tri(A,B,D,u,v,i,j);tri(C,D,B,u+i,v+j,-i,-j)
  }
 }
 function softShadow(x,y,rx,ry,a){
  c.save();c.translate(x,y);c.scale(rx,ry);let sh=c.createRadialGradient(0,0,0,0,0,1);
  sh.addColorStop(0,'#040c20e2');sh.addColorStop(.48,'#02091795');sh.addColorStop(1,'#15223500');
  c.globalAlpha*=a;rect(c,-1,-1,2,2,sh);c.restore()
 }
 function room(t,lab=false){
  let im=lab?art.vault:art.harbor;
  if((lab||!stage.i||stage.i===1)&&im?.naturalWidth){
   let scale=Math.max(W/im.width,H/im.height)*(1.026+(lab?.023:.034)*clamp(3.4-radius));
   let w=im.width*scale,h=im.height*scale;
   c.drawImage(im,(W-w)*(.5-.163*sin(angle)),(H-h)*.6,w,h);
   if(lab){
    c.save();c.globalCompositeOperation='screen';
    glow(c,W*.063,H*.48,H*.49,'#008fee37');glow(c,W*.975,H*.47,H*.483,'#ff003c38');
    c.restore()
   }
   return
  }
  // Preserve the regional skyline and open the view of the water and city.
  let top=H*(.615-.23*pitch);
  rect(c,0,top,W,H-top,grad(c,0,top,0,H,skyId===3?'#40496b':'#c3bcb1',skyId===3?'#182940':'#9a9795',skyId===3?'#0a1426':'#595c68'));
  for(let j=-12;j<13;j++){
   let x=j*H*.081+W*.5;
   path(c,[x,top,x+(x-W/2)*1.93,H],null,'#15213e42',1.14)
  }
  for(let j=0;j<9;j++)rect(c,0,top+H*.006*j*j,W,1,'#04091845');
  for(let i=-5;i<6;i++){
   let a=W/2+(i+.61*sin(angle))*H*.294,r=H*.292;
   rect(c,a,top-H*.135,r,H*.123,grad(c,a,top-H*.125,a,top,'#88dcff13','#38669c31','#17294479'));
   rect(c,a,top-H*.145,H*.006,H*.145,'#35405b')
  }
  rect(c,0,top-.14*H,W,H*.004,'#88a1be');rect(c,0,top-.145*H,W,H*.004,'#f7fcff');rect(c,0,top-.016*H,W,H*.022,'#222e44');
 }
 function actor(k,x,y,z,yaw,t,cue={}){
  flush();let p=point(view,x,(cue.size||1)+y,z),b=point(view,x,y,z);
  let scale=p[2]*(cue.size||1);
  if(p[3]>radius-.28)return;
  if(y<.3)softShadow(b[0],b[1],scale*.59,scale*.088,.82);
  let phase=cue.phase??t*2.23;
  runner.render(c,k,p[0],p[1],scale,phase,cue.run||0,cue.jump||0,0,0,yaw-angle,pitch,-1,0,0,0,5,0,.45,b[1],false,-1,{performance:true,...cue});
 }
 function soda(m,k,size=1,spin=0){
  let r=.057*size,h=.205*size,base=color(k);
  let palette=['#030e2d',base,base,base,base,base,base,base,'#c3eaff',base];
  tube(m,r,h,palette,28,spin);
  for(let i of [-1,1])tube(bone(m,0,i*.103*size,0),r*.89,.012*size,chrome,20);
  flush();
  let p=point(m,0,0,0);
  c.save();c.translate(p[0],p[1]);c.rotate(Math.atan2(m[1],m[5]));c.scale(p[2]*size,p[2]*size);
  if(k===0)c.drawImage(tin(Math.floor(spin*7)), -.063,-.109,.126,.218);
  else{
   let fill=grad(c,-.057,0,.057,0,'#07133d70','#ffffff49','#ffffff00','#020720a6');
   rect(c,-.057,-.098,.114,.196,fill);
   c.rotate(-PI/2);label(c,'kinza',0,0,.045,k===1?'#0d3389':'white','Arial')
  }
  c.restore()
 }
 let shopScreen;
 function shopTexture(){
  if(shopScreen)return shopScreen;
  let a=shopScreen=surface(552,980),q=a.getContext('2d');
  const inset=(x,y,w,h,r,color)=>{q.fillStyle=color;q.beginPath();q.roundRect(x,y,w,h,r);q.fill()};
  const steel=grad(q,0,0,552,0,'#1a293c','#d4dfe7','#6c788f','#f7fbff','#3d5872');
  rect(q,0,0,552,980,steel);
  inset(6,6,540,968,16,grad(q,0,0,525,834,'#1568ec','#091f88','#031451'));
  inset(22,22,508,123,18,grad(q,0,0,0,130,'#082080','#074ed5','#1f6bde'));
  for(let j=0;j<22;j++){
   const t=j*tau/22;
   path(q,[396,84,396+(j%2?84:51)*cos(t),84+(j%2?63:44)*sin(t),398+14*cos(t+.31),84+14*sin(t+.31)],j%3===0?'#ff283a':'#f8feff')
  }
  label(q,'kinza',213,84,89,'#f8fdff','Arial');
  inset(140,156,395,580,13,steel);inset(148,164,379,565,9,'#031130');
  for(let i=0;i<4;i++){
   let y=180+136*i;
   rect(q,160,y,354,105,grad(q,200,y,200,y+105,'#175fc6','#07254c','#030c2a'));
   for(let j=0;j<5;j++){
    let x=170+j*69,id=(i+j)%7;
    inset(x,y+7,52,96,9,color(id));inset(x,y+7,52,96,9,grad(q,x,y,x+51,y,'#00033191','#f7fdff74','#ffffff05','#03061d9b'));
    q.save();q.translate(x+24,y+52);q.rotate(-PI/2);label(q,'kinza',0,0,24,'#ffffff','Arial');q.restore();
    for(let h of [7,99])rect(q,x+4,y+h,44,4,'#cbe2ff')
   }
   rect(q,160,y+104,354,6,'#cdf9ff');rect(q,160,y+112,354,13,'#385983');
   for(let j=0;j<5;j++)inset(174+j*69,y+115,40,5,2,'#3cedf3')
  }
  path(q,[153,164,405,164,152,608],'#caf5ff19');path(q,[513,253,513,370,295,723,231,723],'#ffffff14');
  inset(23,156,106,580,9,'#081635');inset(32,196,88,58,7,'#1cc7f0');
  inset(46,301,66,15,5,steel);inset(54,305,50,6,3,'#000');
  for(let j=0;j<12;j++)inset(42+j%3*25,351+22*Math.floor(j/3),17,15,3,'#9cb5d2');
  inset(52,647,49,11,4,'#80ece2');inset(69,768,414,134,18,steel);inset(77,777,398,116,11,'#00091b');
  rect(q,86,780,380,71,grad(q,0,780,0,852,'#0a1327','#344460','#091633'));
  for(let i=0;i<41;i++)rect(q,53+i*11,932,7,24,'#020827');
  return a
 }
 function vending(m,t,k){
  let base=point(m,0,-1.222,0);softShadow(base[0],base[1],base[2]*1.45,base[2]*.23,.67);
  box(m,1.38,2.45,.89,'#07349a','#061f69','#6f9ddd');flush();
  if(m[10]>.07){
   plane(bone(m,0,0,.453),shopTexture(),1.375,2.447);
   tube(bone(m,-.499,-.172,.482,PI/2),.081,.046,chrome,22);
   tube(bone(m,-.499,-.172,.515,PI/2),.064,.022,color(k),22);flush();
   flare(m,-.499,-.172,.527,.171,color(k)+'b1')
  }
 }
 function phoneArt(page){
  let cv=surface(640,1190),q=cv.getContext('2d');
  rect(q,0,0,640,1190,grad(q,0,0,280,1190,'#071737','#041331','#113264'));
  q.direction='rtl';const txt=(s,y,n,col='white')=>label(q,s,320,y,n,col,'Arab');
  rect(q,247,23,146,30,'#010310');for(let i=0;i<4;i++)rect(q,50+i*13,47-6*i,8,9+i*6,'#cff7ff');
  rect(q,528,30,61,24,'#2af2c1');
  if(!page){
   dot(q,320,191,83,83,'#572341');dot(q,320,191,61,61,'#d72b50');
   label(q,'!',320,196,84,'white','Race');txt('رسالة مجهولة',344,65,'#ff8399');
   rect(q,63,422,514,3,'#5788bc');
   txt('الأشرار اختطفوا',556,65);txt('الكينزاوات!',663,88,'#ffdd57');
   txt('حبسوهم في ست علب.',809,49);
   txt('أول إشارة عند المرفأ المالي.',896,40,'#abddff');
   rect(q,58,985,524,122,'#1174e2');txt('افتح الخريطة',1055,53)
  }else{
   txt('تتبّع الإشارة',155,69);
   rect(q,27,244,586,678,'#0b3b72');
   for(let i=0;i<14;i++){rect(q,27,244+i*49,586,1,'#388cd1');rect(q,27+i*44,244,1,678,'#388cd1')}
   path(q,[27,881,288,789,399,642,346,484,580,381,613,422,613,922,27,922],'#0e7391');
   let pts=[155,780,242,680,203,529,420,398];
   path(q,pts,null,'#001a3a',25);path(q,pts,null,'#ffda51',14);
   dot(q,155,780,17,17,'white');glow(q,420,398,127,'#ff365dbf');dot(q,420,398,32,32,'#ff4352');dot(q,420,398,12,12,'#fff');
   txt('المرفأ المالي',1018,66,'#79fff6');txt('البحرين',1110,44)
  }
  return cv
 }
 let screens=[];
 function phone(m,page,lit=true){
  box(m,.126,.238,.014,'#111832','#7283a5','#dae7fe');
  for(let a of [-1,1])box(bone(m,a*.063,0,0),.0023,.229,.017,'#182d57','#80caff');
  box(bone(m,.064,.024,0),.004,.036,.018,'#adb9c9');
  flush();
  if(m[10]<0&&lit){
   let i=Number(page);if(!screens[i])screens[i]=phoneArt(i);
   plane(bone(m,0,0,-.008),screens[i],.117,.222,true)
  }else{
   for(let i of [-1,1])tube(bone(m,.037,.081+i*.014,.008,PI/2),.012,.007,chrome,14);
   flush()
  }
 }
 function hands(m,t,tap){
  const blue=['#030d27','#081d52','#05328c','#0d46bc','#2878df','#448ce9','#b1defb'];
  box(bone(m,.058,-.153,.025,-.11,.17,.18),.082,.188,.076,'#07368e','#041a4c','#578dce');
  tube(bone(m,.061,-.129,.03,0,0,.16),.061,.023,chrome);
  tube(bone(m,.043,-.067,.034,.14,0,.23),.054,.129,blue);
  for(let i=0;i<4;i++){
   let y=-.094+i*.029;
   tube(bone(m,-.049,y,.021,0,0,PI/2),.013,.061,blue);
   tube(bone(m,-.073,y,.007,PI/2),.012,.045,blue);
  }
  flush();phone(m,t>3.18);
  for(let i=0;i<4;i++){
   let y=-.094+i*.029;
   tube(bone(m,-.068,y,-.015,0,0,1.48),.010,.022,blue);
  }
  tube(bone(m,.073,-.066,-.014,.06,-.24,-.14),.021,.073,blue);
  tube(bone(m,.064-.02*tap,-.053-.022*tap,-.023+.006*tap,0,.09,-.56-.66*tap),.017,.059,blue);
  flush()
 }
 function shards(x,y,z,u,hue,scale=1){
  if(u<0||u>1)return;
  for(let i=0;i<49;i++){
   let a=i*2.399,b=(.41+sin(i*12)*.28)*scale;
   let v=3.2*b*u,r=.068*(1-u)*scale;
   box(bone(view,x+cos(a)*v,y+scale*(sin(i*8.34)*1.2+1.8-1.59*u)*u,z+sin(a)*v,a+8*u,a*3,u*13),r,r*1.8,r*.6,i%3?hue:'#fff7c9')
  }
  flush();flare(view,x,y,z,scale*(1.5-u),hue+Math.floor(254*(1-u)).toString(16).padStart(2,'0'))
 }
 function rescue(t){
  let k=sceneFriend(),u=smooth(t/1.31),reveal=smooth((t-1.17)/1.32),step=smooth((t-3.21)/.79)*(1-smooth((t-4.39)/.62)),go=smooth((t-5.02)/1.86);
  let rise=.416+.76*u+.23*sin(PI*u),x=.56,z=-.84+1.166*u;
  camera(.56-.51*reveal,.41+.59*u,.17,.27-.82*reveal+.46*go,.078,.83+1.01*u+1.24*reveal+.97*go,1.25);
  room(t);vending(bone(view,x,1.226,-1.45),t,k);
  let a=-.64+.081*step,b=.59-.075*step;
  actor(skin,a,0,.25,-1.61-.53*(1-reveal)-.43*go,t,{nod:-.46*(1-reveal)+.12*sin(5*t)*step,turn:-.21*step,right:[-.23+.14*step,-.068+.421*step,-.136-.416*step],look:-.46*go,grip:.98});
  if(t<1.92)soda(bone(view,x,rise,z,0,0,(1-u)*tau),k,1.12*(1-smooth((t-1.39)/.53)),t*5);
  if(t>1.52){
   let f=.025+.975*smooth((t-1.52)/.891),y=(1-f)*1.13;
   actor(k,b+.72*go,y,.265+1.37*go,1.59+1.94*go,t,{size:f,lean:-.37*sin(f*PI),phase:t*13,run:smooth(go*3),nod:-.43*(1-smooth((t-2.23)/.6))+.113*sin(t*6)*step,turn:.24*step,...(go<.035?{left:[.215-.124*step,-.074+.43*step,-.18-.378*step],grip:.99}:{})})
  }
  shards(x,1,.38,(t-1.42)/1.46,color(k));
  if(t>3.96&&t<4.5)flare(view,0,1.356,.354,.38*sin((t-3.96)*5.8),'#fff2aecc');
  say(t<2.12?'':t<4.54?'فكّيت القفل! أخيرًا شفتك يا خوي.':['','الشاحنة على الجسر. أنا بلحقها!','الطريق يمر بالأحساء… شنو هالصوت؟','طريق دبي من البحر. يلا ننطلق!','باقي اثنين. أول إشارة في عُمان!','آخر إشارة في الكويت. شلون نلحق؟','صرنا سبعة! نرجع الرياض ونوقّفهم.'][stage.rescue]);
  wrap()
 }
 function robot(m,type,t){
  const blue='#27dfff',red='#ff234d',steel='#425675',dark='#0c152b',black='#050b1a';
  const B=(x,y,z,w,h,d,col,a=0)=>box(bone(m,x,y,z,0,0,a),w,h,d,col,dark,steel);
  let floor=point(m,0,0,0);dot(c,floor[0],floor[1],3.4*floor[2],.42*floor[2],'#020a2863');
  if(type==='can'){
   let spin=3.78*t,M=bone(m,0,1.84,0,0,0,PI/2);
   tube(M,1.84,5.61,['#03051e','#0d1549','#051d83','#0c319e','#214bbc','#588ef2','#0d36b9'],42,spin);
   for(let d of [-1,1]){
    tube(bone(M,0,d*2.89,0),1.69,.188,chrome,29);
    tube(bone(M,0,d*2.99,0),1.76,.082,chrome,29);
    tube(bone(M,0,d*2.54,0),1.848,.082,'#80faff',42);
   }
   for(let i=0;i<6;i++){
    let a=spin+i*PI/3;
    for(let j of [-1,1]){
     let q=bone(m,0,1.84,0,a);
     box(bone(q,j*.8,0,1.83,0,0,-j*.23),1.82,.235,.053,i%2?'#fc1642':'#f1feff')
    }
   }
  }else if(type==='drone'){
   for(let i of [-1,1,0]){
    let x=i*2.08+sin(t*2+i)*.21,y=2.76-.47*Math.abs(i)+.29*sin(t*5+i),z=-Math.abs(i);
    B(x,y,z,1.042,.6,.87,dark);B(x,y,z+.5,.74,.087,.072,red);
    tube(bone(m,x,y-.2,z+.57,PI/2),.127,.28,chrome);
    for(let d of [-1,1]){
     B(x+d*.64,y+.13,z,.78,.123,.24,steel,d*.36);
     tube(bone(m,x+d*.93,y+.29,z),.19,.24,chrome,12);
     for(let j of [0,1])box(bone(m,x+d*.93,y+.43,z,0,t*23+j*PI/2),1.05,.026,.14,black,steel,blue)
    }
   }
  }else{
   const boss=type==='engine',ice=type==='ice';
   for(let s of [-1,1]){
    for(let j=0;j<3;j++){
     let z=.7-1.48*j;
     tube(bone(m,s*1.643,.718,z,0,0,PI/2),.718,.913,['#020611','#0a1320','#283146'],14,t*6);
     tube(bone(m,s*2.116,.718,z,0,0,PI/2),.421,.097,chrome,12,t*6);
    }
    B(s*1.73,1.482,-.71,.975,.22,4.39,steel);
   }
   B(0,1.01,-.58,3.34,1.05,4.12,dark);
   B(0,2.47,-1.47,3.44,2.53,3,boss?'#2d3456':ice?'#84bdea':'#ab4330');
   B(0,2.436,.834,3.243,2.25,1.64,steel);
   if(type==='truck')for(let s of [-1,1]){
    let panel=bone(m,1.768*s,2.676,-1.45,0,s*PI/2);
    box(panel,2.904,2.203,.093,'#b44319','#692723','#ffc95e');
    for(let i=-3;i<=3;i++)box(bone(panel,.39*i,0,.089),.076,2.21,.069,'#ff9c35');
    for(let i of [-1,1])box(bone(panel,0,.86*i,.152),2.91,.054,.062,'#ffe4a1');
    box(bone(m,1.68*s,2.831,.825,0,s*PI/2),1.35,.921,.083,'#266281');
    for(let j=0;j<3;j++)tube(bone(m,s*2.204,.718,.7-1.48*j,0,0,PI/2),.189,.09,'#eca935',9)
   }
   B(0,2.928,1.681,3,.922,.157,black);
   B(0,3.49,1.66,3.39,.097,.32,steel);
   B(0,2.416,1.71,3.312,.077,.13,'#a3b9c9');
   for(let i=-6;i<=6;i++)B(i*.224,3.514,1.835,.151,.07,.061,i===0||i===-6||i===6?'#fff9dc':'#fe8132');
   for(let s of [-1,1]){
    B(s*1.854,2.726,.739,.18,.55,.226,black);
    B(s*1.738,2.711,.826,.28,.075,.115,steel);
    B(s*.49,2.613,1.77,.893,.027,.085,'#354567',-.15);
    for(let j=0;j<4;j++)B(s*(.32+j*.183),3.189,1.762,.071,.284,.034,'#1c2a46',-.42);
   }
   B(0,.604,1.872,4.28,.433,.42,steel);
   for(let j=0;j<6;j++)B(0,1.046+j*.181,1.724,2,.1,.26,black);
   for(let s of [-1,1]){
    let neon=boss&&s===1||type==='truck'?red:blue;
    B(1.37*s,1.65,1.77,.536,.39,.27,neon);
    B(1.37*s,1.63,1.925,.445,.123,.11,'#fff9e5');
    B(s*1.48,2.957,1.788,.079,1.27,.1,neon);
    for(let i=0;i<4;i++)B(s*(.28+i*.532),.58,2.102,.248,.32,.064,neon,-.41);
    if(ice){
     B(0,4.037,0,3.4,1.43,2.9,'#c3e7ff');
     B(s*.795,3.06,1.812,1.47,2.589,.116,dark);
     for(let j=0;j<4;j++)B(s*.795,3.59-j*.389,1.921,1.327,.098,.23,j===0?red:blue)
    }
    if(boss){
     let p=bone(m,1.096*s,1.707,2.05,PI/2);
     tube(p,.97,.87,chrome,27);tube(bone(p,0,.46,0),.806,.058,black,25);
     for(let j=0;j<9;j++){
      let b=bone(m,s*1.096,1.707,2.586,0,0,9*t*s+tau*j/9);
      box(bone(b,.479,0,0,.38,.19,.21),.63,.147,.072,neon,black,steel)
     }
     tube(bone(p,0,.608,0),.242,.14,chrome,12);
     B(s*1.998,2.521,-.11,.36,2.48,.414,steel)
    }
   }
  }
  flush();
  if(type==='engine'&&m[10]>.59)for(let s of [-1,1]){
   let p=point(m,s*.738,2.914,1.795);c.save();c.beginPath();c.rect(p[0]-.583*p[2],p[1]-p[2]*.69,p[2]*1.161,p[2]*.954);c.clip();
   runner.render(c,0,p[0],p[1],p[2]*.58,t*2,0,0,0,0,PI-angle,pitch,-1,0,0,0,5,0,.45,null,false,-1,{performance:true,rival:s>0?2:1,look:s*.146*sin(2*t+s),lean:s>0?-.19:0,
   right:s>0?[-.261,.25,-.519]:[-.18,.328,-.327],left:s>0?[.24,.293,-.45]:[.166,.742,-.124]});c.restore()
  }
  if(type!=='can')for(let s of [-1,1])flare(m,1.344*s,1.65,2.01,.68,s>0?'#ff2b5a9a':'#29deff87')
 }
 function launch(t){
  let type=stage.boss,both=type==='engine',red=type==='truck'||type==='ice',neon=red?'#ff2648':'#2cebff';
  if(t<3.8){villains(t)}
  else{
   let u=t-3.8,roll=smooth((u-1.39)/2.79),release=smooth(u/1.36),drop=type==='can'?4.43*(1-release)+.45*Math.max(0,sin((u-1.36)*6))*(1-roll):0;
   camera(0,1.95+.96*(1-release)-.73*roll,0,-.36+.64*roll,.063,8.4-2.17*roll,1.087);room(t);
   for(let s of [-1,1]){
    let x=s*3.92;box(bone(view,x,3.36,-2.46),.574,6.72,.69,'#173358');
    box(bone(view,x,3.36,-2.016),.101,6.7,.089,neon);
    if(type==='can')box(bone(view,s*(2.47+release*.61),6.36,-.1,0,0,s*release),.1,2.26,.1,'#526983')
   }
   box(bone(view,0,6.29,-2.49),8,1.12,.893,'#152347');flush();
   robot(bone(view,-.472*roll,drop,-1.138+1.09*roll,0,-.119*roll),type,Math.max(.01,u-1.19));
   if(type!=='can'&&release<1){
    for(let j=0;j<12;j++)box(bone(view,0,.226+j*.443+5.36*release,2.16),7.387,.429,.11,j%3?'#384866':'#1b223d');
    flush()
   }
   shards(0,.21,1.81,(u-1.29)/1.22,'#ffb758',1.29);
   if(roll>.017)actor(skin,1.751-.884*roll,0,1.96+1.588*roll,3.328,t,{phase:t*14,run:1,look:1.06*(1-roll)});
   say('')
  }
  wrap()
 }
 function team(t){
  let pan=smooth(t/3.08),sign=smooth((t-4.16)/.92);
  camera(-1.21*(1-pan),1.84+.41*sign,.28,-.38+.37*pan,-.018,4.16+1.96*pan+Math.max(0,1.68-W/H)*1.86,1.07,3);room(t);
  for(let j=-3;j<=3;j++){
   let x=1.05*j;
   box(bone(view,x,.64,-.334),1.044,1.284,.943,'#063490','#051b56','#8bc1fa');
   box(bone(view,x,.682,.179),.912,.89,.049,'#031337');
   for(let s=0;s<3;s++)for(let i=0;i<4;i++)tube(bone(view,x-.305+.204*i,1.012-.323*s,.217),.065,.2,color((i+s+j+4)%7),8)
  }
  flush();
  for(let j of [-3,3,-2,2,-1,1,0]){
   let x=j*1.05,k=lineup[j+3],s=t-[.05,.71,.32,.11,.64,.18,.49][k];
   let drink=smooth((s-.582)/(.62+.046*k))*(1-smooth((s-2.02-.14*(k%4))/.762));
   let cheer=smooth((s-3.168)/.767)*[1,.48,.72,.88,.54,.29,.94][k];
   let dx=.291-.206*drink+.15*cheer,dy=.085+.42*drink+.608*cheer,dz=.416-.199*drink-.163*cheer;
   let idle=1-drink,side=Math.sign(j),toast=sin(t*3.39+k);
   const spare=[[.264,.02,-.157],[.361,.49+.15*toast,-.179],[.142,.113,-.36],[.357,-.131,-.21],[.19,.161,-.261],[.223,.012,-.43],[.313,.716+.134*toast,-.284]][k];
   actor(k,x,.589,.092,PI,t+j,{seated:true,look:idle*(-.27*side+.227*toast),roll:.063*toast*idle,
    nod:.31*drink+.081*idle*sin(2*s+k),grip:.91,leftGrip:k===1||k===6?.08:.59,
    left:spare,right:[-dx,dy,-dz]});
   soda(bone(view,x+dx,1.605+dy,.097+dz,-1.163*drink,0,-.12*cheer),k,1.21,s)
  }
  for(let i=0;i<73;i++){
   let x=W*((i*.618+t*.031*sin(i)+1)%1),y=H*((i*4.523+t*.234)%1);
   c.save();c.translate(x,y);c.rotate(t*3+i);rect(c,0,0,H*.005,H*.017,color(i%7));c.restore()
  }
  if(sign){
   c.save();c.globalAlpha=sign;c.shadowBlur=H*.025;c.shadowColor='#091752';
   label(c,'kinza',W*.5,H*.181,Math.min(H*.152,W*.235)*sign,'#ffffff','Arial');c.restore()
  }
  say(t>4.32?'رجعنا كلّنا… والمرّة الياية الموعد علينا!':'')
  wrap()
 }
 function escape(t){
  let last=stage.boss==='engine',u=smooth((t-.84)/1.52),hit=smooth((t-2.14)/1.26);
  if(last&&t>=3.56)return team(t-3.56);
  camera(-.7*u,1.38,1.29,.25+.47*u,.092,7.43+.38*u,1.16);room(t);
  for(let s of [-1,1]){
   box(bone(view,s*4.65,1.51,-1.31),1.41,3.02,6.413,'#9c8270','#967154','#eeddb5');
   for(let i=0;i<5;i++)box(bone(view,s*3.894,1.44,.79-i*1.088),.096,1.91,.689,'#062740','#06304a')
  }
  flush();
  if(hit<.96||!last)robot(bone(view,1.37*hit,-.27*hit,-3.65+2.13*t,hit*.25,.22*hit,.49*hit),stage.boss,t);
  let jump=sin(PI*clamp((t-.55)/.86));
  actor(skin,-3.414*u,jump*.98,2.14+1.314*Math.min(1.43,t)+.423*u,PI+u*1.47,t,{look:-.86*(1-u),phase:t*14,run:1,jump});
  if(last){
   for(let i=0;i<4;i++)shards((i-2)*.73,.74+.239*i,2.29,(t-2.08-i*.167)/1.158,i%2?'#ff5508':'#fff083',2.272);
   rect(c,0,0,W,H,'rgba(255,234,189,'+(.96*smooth((t-3.23)/.33))+')')
  }else{
   shards(1.21,.971,3.027,(t-2.197)/1.595,'#ffaa52',1.62);
   if(t>2.41)say('عدّيناها! على '+chapters[stage.pos+1].country+' الحين.')
  }
  wrap()
 }
 // A brief transmission between races. The transmitter and the signal use world coordinates.
 function signal(t){
  let id=stage.i,friend=sceneFriend(),hue=color(friend);
  let lines={
   18:['هذي آخر نخلة في الدرب…','إشارتنا من صوب استاد لوسيل!'],
   19:['وصلنا البر! من يكلّمني؟','اتبع الرصيف إلى مرسى دبي.'],
   2:['لقيت جهاز تتبّع تحت الماكينة…','شوفوا الشاحنة! خذت طريق الرياض.'],
   3:['التقطت إشارة من الربع!','أنا في الرياض… تحت جسر البرج!'],
   6:['صوتك يقطع… وينك؟','اتبع السجّاد الأحمر داخل سوق المباركية!'],
   9:['الصوت من ممرّ اللاعبين؟','طلّعوني من الاستاد! أنا عند الكورنيش.'],
   12:['سمعتك من داخل الكهف!','اتبع نور الفنار صوب سوق مطرح.'],
   15:['وينك؟ أشوف أنوار المارينا!','أنا عند البرج، في آخر الممر.']
  };
  let e=smooth((t-.21)/1.16),zoom=smooth((t-1.46)/1.76),f=smooth((t-1.58)/.58)*(1-smooth((t-4.09)/.79));
  let y=1.036+.248*e,z=.23+.231*e;
  if(id===2&&t>1.65){
   let u=(t-1.65)/3.45;
   camera(.68,1.164,0,.37-1.12*u,.024,6.77,1.157,2);room(t);
   let p=bone(view,0,0,-2);
   for(let a of [-1,1])box(bone(p,a*3.4,.533,.43),.39,1.066,.46,'#e29a46');
   box(bone(p,-3.33+3.31*cos(u*1.72),1+3.31*sin(u*1.72),.43,0,0,u*1.72),6.76,.139,.12,'#fbcd7b');flush();
   robot(bone(view,3.86-10*u,0,.59,0,-1.42), 'truck',t);
   actor(skin,1.51-.94*u,0,3.256,.942+.608*u,t,{look:-.33+.51*u,left:[.152,.336+.18*u,-.64]});
  }else{
   camera(-.153+.116*zoom,1.337+.242*zoom,.174+.219*zoom,-.121-.39*zoom,.029,2.088-.906*zoom,1.215);
   room(t);vending(bone(view,-1.578,1.23,-.987,0,.24),t,friend);
   actor(skin,-.293,0,0,PI,t,{look:-.42+.13*zoom,nod:-.6*e+.49*f,lean:-.12*e,grip:.29,right:[-.367,y-1.026,-z],left:[.27,-.136,-.09]});
   let m=bone(view,.083,y+.063,z+.033);
   tube(m,.114,.044,chrome);tube(bone(m,0,.029,0),.093,.017,'#51faff');flush();
   flare(m,0,.059,0,.282,'#24e5ffbb');
   if(f>.002){
    let a=point(m,0,0,0),b=point(m,0,.548*f,0),w=.19*b[2]*f;
    path(c,[a[0]-.021*a[2],a[1],b[0]-w,b[1],b[0]+w,b[1],a[0]+.021*a[2],a[1]],grad(c,0,b[1],0,a[1],'#30ecff05','#1feaff52','#97f6ffcd'));
    c.save();c.globalAlpha=.735+.133*sin(t*31);
    actor(friend,.083,y+.154+.017*sin(t*7),z+.036,PI+.669,t,{size:.245*f,look:-.257,turn:.2*sin(t*4),right:[-.29,.68+.178*sin(t*9),-.294],left:[.38,.323,-.27]});
    c.restore();
    for(let i=0;i<9;i++){
     let h=((i*.113+t*.61)%1)*.528*f;
     let a=point(m,0,.047+h,0);dot(c,a[0],a[1],.087*a[2],.002*a[2],'#80ecff86')
    }
    flush();flare(m,0,.282,0,.43,hue+'5a')
   }
  }
  say(lines[id][t<1.735?0:1]);wrap()
 }
 // Story performance and props use the same stage, projection and character skeleton as the race.
 // An elevated switch in brushed graphite with a recessed glass fascia.
 function consoleDesk(m,t,push){
  const base=bone(m,0,-.204,0);
  box(base,2.48,.284,.631,'#071021','#131d36','#243957');
  box(bone(base,0,.132,0),2.52,.032,.659,'#677494','#324469','#546689');
  box(bone(base,0,.165,0),2.49,.041,.628,'#101b30','#34445a','#0b1527');
  box(bone(base,0,-.081,.32),2.47,.018,.01,'#486281');
  for(let s of [-1,1]){
   for(let j=0;j<21;j++){
    let x=s*(.14+j*.048);
    box(bone(base,x,.029,.322),.034,.014+.048*(.5+.5*sin(t*4+j*.45)),.014,s===1?(j%5?'#e02343':'#ff9958'):(j%5?'#26b7fe':'#c1faff'));
   }
   for(let i=0;i<4;i++)box(bone(base,s*1.16,.18,.185-i*.127),.058,.043,.079,i%2?'#5980a4':'#131e33')
  }
  flush();
  let button=bone(m,.735,0,0);
  tube(button,.182,.062,chrome,44);
  tube(bone(button,0,.04,0),.165,.043,'#0e1220',44);
  tube(bone(button,0,.067,0),.156,.02,['#5e2236','#e0363f','#ffdb9c'],44);
  tube(bone(button,0,.107-.036*push,0),.137,.071,['#65071a','#a80d2c','#ef1845','#ff6072'],44);flush();
  let p=point(button,0,.142-.036*push,0),r=p[2]*.134;
  dot(c,p[0],p[1],r,r*.21,push>.67?'#ffecae':'#ff3548');
  dot(c,p[0]-r*.17,p[1]-r*.062,r*.7,r*.049,'#ffcdadac');
  flare(button,0,.11,0,.24+.32*push,'#ff15377a');
  if(push>.9)flare(button,0,.124,0,.274,'#ffeea37a')
 }
 // A single tracker operator on the left and a single launch operator on the right.
 function trackingDisplay(t,lock){
  let p=point(view,-.665,1.057,.486),k=p[2],r=.178*k;
  c.save();c.translate(p[0],p[1]);
  c.shadowBlur=.03*k;c.shadowColor='#09dcff';
  dot(c,0,0,r*1.32,r*.275,'#051525');
  c.lineWidth=k*.006;
  for(let j=0;j<3;j++){
   c.strokeStyle=j?'#24d2feaf':'#c6fcff';
   c.beginPath();c.ellipse(0,-.008*k*j,r*(1.17-.17*j),r*(.218-j*.03),0,0,tau);c.stroke()
  }
  c.globalCompositeOperation='screen';
  path(c,[-r*.8,0,-r,-r*1.45,r,-r*1.45,r*.8,0],grad(c,0,-r*1.45,0,0,'#20beff00','#00c6ff6a'));
  c.translate(0,-r*1.27);
  c.scale(1,.58);c.rotate(-.42);c.lineWidth=.0045*k;
  for(let j=0;j<3;j++){c.beginPath();c.arc(0,0,r*(.33+j*.3),0,tau);c.strokeStyle='#72edffad';c.stroke()}
  for(let j=0;j<4;j++){
   c.rotate(PI*.5);path(c,[0,0,r,0],null,'#6cddff91',k*.0034)
  }
  let a=t*2.9;
  path(c,[0,0,r*.86*cos(a-.32),r*.86*sin(a-.32),r*.98*cos(a),r*.98*sin(a)],'#61eeffaa');
  for(let j=0;j<6;j++){
   let a=j*1.0472+.2;
   dot(c,r*.63*cos(a),r*.63*sin(a),r*.067,r*.078,lock>.62?'#ff5c4e':'#caffff')
  }
  c.restore()
 }
 function villains(t,first=false){
  let len=first?5.5:3.8,v=t/len,shift=smooth((v-.34)/.27);
  const mode=first?'grab':stage.boss;
  const action={grab:0,can:1,drone:2,ice:3,truck:4,engine:5}[mode];
  let angle0=[.08,.31,-.16,.11,.21,-.07][action],pan=smooth(v/.87);
  const moment=first?4.11:2.61;
  let lift=smooth((t-moment+.97)/.6),strike=smooth((t-moment+.31)/.31);
  let push=strike*(1-smooth((t-moment-.36)/.42)),withdraw=smooth((t-moment-.33)/.51);
  let lock=smooth((v-.22)/.22);
  camera(-.2+.47*pan,1.49-.049*push,.152,angle0*(1-pan)-.104*pan,.076,2.45+.8*clamp(1.72-W/H)-.133*push,1.18,3);
  room(t,true);
  const handToEar=1-smooth((v-.26)/.39)+.97*smooth((v-.636)/.23),speaking=sin(PI*clamp(v/.508));
  const listen=mode==='drone'||first||mode==='engine',pointing=mode==='truck'||mode==='can';
  const a=sin(t*4.86+action);
  const left=listen?[.174+.152*(1-handToEar),.779*handToEar+.034,-.075-.22*(1-handToEar)]:
             pointing?[.172,.08+.044*a,-.213]:[.452,.268+.37*speaking,-.318];
  const right=pointing?[-.422-.15*speaking,.264+.261*speaking,-.288-.122*speaking]:
              mode==='engine'?[-.239,.149+.44*speaking,-.28]:[-.198,.124+.204*speaking,-.242-.164*speaking];
  actor(0,-.645,0,-.084,PI+.19+.115*shift,t+.47,{
   rival:1,size:1.026,look:.293+.344*shift+.089*sin(2.37*t),nod:-.29*(1-shift)+.099*speaking*sin(t*6.1)-.06*push,
   lean:-.081*(1-shift),turn:.15*shift,roll:-.09*handToEar,sway:.028*a,
   right,left,leftGrip:listen?.3:.58,rightGrip:pointing?.95:.21,point:pointing?speaking:0
  });
  consoleDesk(bone(view,.047,1.032,.538),t,push);
  trackingDisplay(t,lock);
  // The hand is composited in front of the switch. Its fingertip follows
  // the plunger through its stroke. The other operator stays at the scanner.
  const p=point(view,.6,1.038,.329);
  c.save();c.beginPath();c.rect(0,0,W,p[1]);c.clip();
  let focus=smooth((v-.27)/.32);
  let drive=lift*(1-withdraw),press=strike*(1-withdraw);
  let rx=-.224-.05*(1-focus)-.073*press,ry=.153+.04*cos(t*2.72)*(1-press)+.535*drive-.524*press-.034*push;
  let rz=-.2-.116*drive-.154*press;
  if(mode==='ice'||mode==='truck')ry+=.156*(1-focus);
  const support=mode==='engine'?[.325,.123,-.418]:mode==='drone'?[.277,.19,-.364]:[.239,.058+.042*sin(t*2.62),-.154];
  actor(0,.542,0,.014,PI-.228*(1-focus),t+1.7,{
   rival:2,turn:-.19*(1-focus)-.064*press,look:-.473*(1-focus)+.131*focus,
   nod:-.457*focus+.052*sin(4.5*t)+.185*withdraw,lean:-.182*press-.017,roll:.052*shift,
   sway:-.045*press,left:support,right:[rx,ry,rz],point:drive,leftGrip:.93,rightGrip:.81
  });
  c.restore();
  if(push>.78)flare(view,.782,1.144,.572,.213*push,'#ffcb787d');
  if(!first)say(t<1.71?reports[stage.boss]:captions[stage.boss])
 }
 // The same six places are used for greetings, the attack and the cans.
 // Every performer has their own timing, eyeline and arm targets.
 function greeting(k,t,bye){
  const u=bye?t-143/24:t;
  const wave=sin(PI*clamp(u/2.38)),a=sin(t*3.34+k),b=cos(t*4.14+.67*k);
  const base={turn:.052*a,sway:.018*b,grip:.33,nod:-.08+.035*b,look:.105*a};
  switch(k){
   case 2:return {...base,look:.41+.09*b,lean:-.083,turn:.137,
     right:[-.163,.058,-.236],left:[.345,.243+.079*a,-.382],leftGrip:.78};
   case 6:return {...base,look:.15+.136*a,roll:-.101*wave,nod:bye?-.02:.155*sin(t*6.2),
     left:[.18,.196,-.268],right:[-.289-.104*wave,.178+.27*wave+.047*b,-.281-.086*wave],rightGrip:.097};
   case 4:return {...base,look:.297-.461*(1-smooth((t-1)/.61)),lean:.037,grip:.891,
     left:[.209,.154+.014*a,-.112],right:[-.214,.125,-.134]};
   case 5:return {...base,look:-.329+.152*a,lean:-.05,rightGrip:.932,
     left:[.358,-.065,-.071],right:[-.056,.431+.043*b,-.233]};
   case 1:return {...base,look:-.172-.164*wave,nod:bye?.11*b:-.076,grip:.04,
     left:[.328+wave*.162*sin(t*9),.134+.78*wave*(bye?1:.25),-.274],right:[-.293,-.083,-.151]};
   case 3:return {...base,look:-.37+.18*a,sway:.065*b,grip:.744,
     right:[-.312,.124+.141*wave,-.312],left:[.047,.348,-.327]};
  }
 }
 function startled(k,i,u,f){
  let shock=smooth((u-.09*i)/.36),w=sin(5.82*u+1.47*i);
  const poses=[
   [[-.38,.59,-.341],[.246,.08,-.14]],
   [[-.16,.35,-.43],[.477,.671,-.21]],
   [[-.171,.822,-.05],[.201,.791,-.091]],
   [[-.431,.35,-.378],[.51,.195,-.195]],
   [[-.424,.805,-.236],[.172,.392,-.229]],
   [[-.145,.372,-.238],[.456,.879,-.097]]
  ][i];
  const idle=greeting(k,8.499,true);
  const arm=(key,n)=>idle[key].map((x,j)=>mix(x,poses[n][j]+(j===1?.098*w*(n?1:-1):0),shock));
  return {size:1-.925*f,lean:.131*shock-.44*f,look:mix(idle.look,.31*sin(3*u+i),shock),nod:-.24+.244*w,
    turn:.102*cos(3*u+i),roll:.12*w,grip:.136,right:arm('right',0),left:arm('left',1)}
 }
 function garageShot(t){
  let u=t/4.5,rise=smooth(t/.59),shut=smooth((t-3.43)/.662),back=rise*(1-shut),q=smooth((t-.13)/2.99);
  camera(0,1.16,0,0,.022,3.97-.47*q,1.24,0);room(t);
  let k=point(view,0,1.13,0)[2],w=k*3.661,y=H*.477;
  softShadow(W*.5,y+k*1.016,k*1.512,k*.162,.78);
  c.drawImage(art.cargo,(W-w)/2,y-w*.5,w,w);
  c.save();c.translate(W/2,y);c.scale(k,k);
  let text='#08142d';rect(c,-.197,.753,.394,.076,'#d9e6ed');
  label(c,'04   279',0,.794,.068,text,'Arial');
  // Interior cold-storage rails, six sockets and an overhead roller shutter.
  for(let j of [-1,1]){
   rect(c,j*.547-.039,-.584,.078,.968,'#1e2f45');
   rect(c,j*.547-.01,-.578,.02,.956,'#3e86c4')
  }
  rect(c,-.723,.149,1.446,.19,grad(c,0,.141,0,.34,'#c1d2ea','#142030','#29364c'));
  rect(c,-.698,.21,1.396,.115,'#07101b');c.restore();
  for(let i=0;i<6;i++){
   let side=i%2===0?-1:1,d=smooth((t-.59-i*.282)/1.212),x=side*mix(1.235,.113+.219*(i>>1),d);
   if(!d)continue;
   let id=friends[[2,3,1,4,0,5][i]],col=color(id),a=1.37+.22*sin(d*PI)-.241*d;
   let cy=y+(1.13-a)*k;
   let xx=W/2+x*k;
   for(let n=1;n<6;n++)glow(c,xx-n*k*.054*side*-1,cy,k*.201*(1-d),col+'38');
   if(d>.83)glow(c,xx,y+k*.103,k*.214,col+'a9');
   let m=bone(view,x,a+.031,-.034,-.033,0,.403*(1-d)*side);
   soda(m,id,1.716+.544*(1-d),t*6-i);
   dot(c,W/2+side*(.113+.219*(i>>1))*k,y+k*.265,k*.022,k*.018,d>.97?'#75ffdb':'#ff323c')
  }
  c.save();c.translate(W/2,y);c.scale(k,k);
  c.beginPath();c.rect(-.786,-.85,1.572,1.482);c.clip();
  for(let j=0;j<14;j++){
   let Y=-.867+j*.111-1.57*back;
   rect(c,-.785,Y,1.57,.112,grad(c,0,Y,0,Y+.11,'#68071a','#ff3753','#ba0822','#80091e'))
  }
  if(back<.89){
   let yy=.51-1.57*back;
   rect(c,-.8,yy,1.6,.098,'#280e21');rect(c,-.79,yy,1.58,.014,'#efcfba');
   rect(c,-.186,yy-.079,.372,.054,'#12131d');rect(c,-.163,yy-.058,.326,.031,'#9facc2')
  }
  c.restore();
  for(let s of [-1,1]){
   let red=s>0,step=smooth((t-(red?3.37:3.06))/(red?.93:1.16));
   let lift=smooth((t-(red?.42:.094))/.598)*(1-smooth((t-2.906)/.618));
   let move=.5+.5*sin(t*5.7+(red?1.7:0));
   let hands=red?{right:[-.277,.081+.272*lift,-.31-.24*lift],left:[.272,.145+.31*lift*move,-.37],grip:.474}:
    {left:[.147,.145+.628*lift,-.106],right:[-.266,.138+.222*move,-.265-.29*lift],point:.81,grip:.722};
   actor(0,s*(1.416+.852*step),0,.16-.31*step,1.054*s-1.334*s*step,t,{rival:red?2:1,lean:red?-.197*lift:-.032,look:s*.208,nod:red?-.15*move:.13*move,phase:t*10.2+s,run:step,
    ...(step<.14?hands:{})})
   if(shut>.9)flare(view,.89*s,1.51,.01,.256,'#ff122690')
  }
 }
 function vanShot(t){
  let u=clamp(t/3.5),end=smooth((u-.698)/.302),move=u*u;
  camera(0,1,0,.11*u,.03,4,1.13,0);room(t);
  let floor=.709*H;
  rect(c,0,floor,W,H-floor,grad(c,0,floor,0,H,'#79818b','#636978','#424e5e'));
  rect(c,0,floor,W,H*.017,'#ede3cb');
  for(let n=-8;n<9;n++){
   let x=(n*.37+(move*2.9)%.37)*W;
   path(c,[x,H*.83,x+W*.209,H*.83,x+W*.219,H*.842,x-W*.002,H*.842],'#f8dd8c')
  }
  let w=Math.min(W*.94,H*1.702)*(1+.046*u),h=w*532/992,x=W*(.515+.067*sin(u*PI)-.889*end);
  let y=H*.802-h*.431;
  softShadow(x,y+h*.394,w*.454,h*.105,.76);
  softShadow(x,y+h*.377,w*.316,h*.073,.58);
  let body=typeof motorFrame==='function'?motorFrame(Math.round(u*84)):art.van;
  c.drawImage(body,x-w/2,y-h/2,w,h);
  if(u>.621)for(let j=0;j<14;j++){
   let q=Math.max(0,u-.62),cx=x+w*(.367+.213*sin(j+3*t)),cy=y+h*(.389+.096*sin(j*2+t));
   glow(c,cx,cy,h*q*.47,'#f8f4e340')
  }
 }
 function opening(t){
  if(t<8.5){
   const first=t<70/24,bye=t>=143/24;
   if(!first&&!bye){
    let a=t-70/24,k=smooth(a/3.041),wave=sin(PI*clamp((a-.26)/2.72));
    camera(.03,1.549,0,.196-.35*k,.04,2.197-.31*k,1.169,0);room(t);
    vending(bone(view,-1.063,1.226,-.994,0,.261),t,0);
    actor(0,.11,0,0,PI-.268+.215*k,t,{look:.246*sin(2*a),turn:-.18,grip:.026,nod:.129*sin(6*a),left:[.321+.134*wave+.089*sin(t*9)*wave,.05+.858*wave,-.35],right:[-.338,-.12,-.23]})
   }else{
    let u=first?t:t-143/24;
    let leave=bye?smooth((u-.25)/2.22):0;
    camera(0,1.23+.213*leave,0,.033*sin(1.3*u),.028,5.46-.312*smooth(u/2.5),1.147,0);room(t);
    vending(bone(view,.023,1.226,-1.765),t,0);
    // Keep the six silhouettes on either side of the speaker's lane.
    for(let i=0;i<6;i++){
     let side=i<3?-1:1,j=i<3?2-i:i-3,x=side*(1.056+j*1.073),z=-.46+.087*j*j;
     const id=friends[i];
     actor(id,x,0,z,PI-side*(.46+.113*j),t+.386*i,greeting(id,t,bye))
    }
    let turn=bye?smooth(u/1.04):0;
    actor(0,.018+.036*leave,0,.569+2.574*leave,-.56-2.607*turn,t,{phase:u*10,turn:-.103,look:.218*sin(t*2),run:leave>.003?smooth(leave*3):0,...(turn<.76?{right:[-.271,.098+.172*sin(u*2),-.32],nod:.09*sin(5*t)}:{})});
   }
  }else if(t<14){villains(t-8.5,true)}
  else if(t<19){
   let u=t-14;
   camera(0,1.096-.34*smooth((u-2.8)/1.61),0,.063-.03*u,.077,4.778-.349*smooth(u/4.5),1.168,0);room(t);
   vending(bone(view,0,1.226,-1.883),t,0);
   for(let i=0;i<6;i++){
    let x=(i-2.5)*1.013,k=friends[i],f=smooth((u-.525-i*.371)/1.334);
    if(f<.62)actor(k,x,f*.674,0,PI+.049*(2-i),t+i,startled(k,i,u,f));
    else soda(bone(view,x,.987-.77*smooth((f-.62)/.38),.187,0,0,PI*(1-f)),k,1.997*f,t*3);
    if(f>0&&f<1){
     flare(view,x,.996,0,1.07*sin(f*PI),color(k)+'ed');
     for(let j=0;j<12;j++){
      let q=point(view,x+.38*sin(t*7+j),f*1.89+.167*cos(j),.1);dot(c,q[0],q[1],q[2]*.035,q[2]*.039,'#ebffff')
     }
    }
   }
  }else if(t<23.5)garageShot(t-19);
  else if(t<27)vanShot(t-23.5);
  else{
   let u=t-27,repeat=smooth((u-2.65)/.642)*(1-smooth((u-4.04)/.662)),f=smooth(u/.651)*(1-.94*repeat)*(1-smooth((u-6.823)/.697));
   camera(0,1.48-.13*repeat,0,.377-.083*u,.036,2.335-.373*sin(u*.334)+.252*repeat,1.147,0);
   room(t);actor(0,0,0,0,PI,t,{nod:-.33*(1-f),look:-.23+.115*sin(4*t),right:[-.177,.326+.321*f,-.38+.337*f],left:[.282,.077+.316*repeat,-.18],grip:.76});
   phone(bone(view,.17,1.379+.335*f,.423-.367*f,.13,1.285*f),false);
   let w=Math.min(W*.39,H*.384),h=w*.261,x=W*.165-w*.5,y=H*.554;
   c.save();c.beginPath();c.roundRect(x,y,w,h,h*.42);c.fillStyle='#031434ed';c.fill();c.strokeStyle='#98d4ffb8';c.lineWidth=1.3;c.stroke();
   let ringing=u<2.64||u>4.309&&u<6.88;
   dot(c,x+w*.12,y+h*.5,h*.15,h*.15,ringing?'#53e7af':'#ff5b63');
   if(ringing)glow(c,x+w*.12,y+h*.5,h*(.18+.47*Math.abs(sin(t*6))),'#63ffa8c7');
   label(c,ringing?(u<2.65?'المحاولة الأولى':'المحاولة الثانية'):'لا يوجد ردّ',x+w*.56,y+h*.5,h*.389,'#ecfaff','Arab');c.restore()
  }
  wrap()
 }
 let letter;
 function paper(){
  if(letter)return letter;
  let a=surface(936,650),q=a.getContext('2d');
  rect(q,0,0,936,650,grad(q,0,0,916,600,'#f4ddaf','#fffbec','#f1d297'));
  for(let i=0;i<2600;i++)rect(q,random()*935,random()*650,random()*3,1,'#6d3a1116');
  rect(q,28,31,880,589,'#8b451911');rect(q,45,68,846,3,'#a21e24');q.direction='rtl';
  label(q,'رسالة إلى أبلو',463,135,69,'#9c2426','Arab');label(q,'إحنا خطفنا ربعك الستّة.',468,257,68,'#1e2034','Arab');
  label(q,'كل واحد فيهم محبوس في علبة.',468,361,55,'#13223a','Arab');
  label(q,'لا تحاول تلحقنا!',468,487,74,'#b71929','Arab');
  for(let i=0;i<4;i++)bar(q,722+i*24,555,744+i*24,589,i%2?'#da2848':'#1378db',13);
  rect(q,452,0,3,650,'#925a2733');rect(q,0,319,936,2,'#925a2740');letter=a;return a
 }
 function note(t){
  if(t<2.51){
   let f=smooth((t-.927)/1.317);
   camera(.05,1.19-.306*f,0,.311-.543*f,.06+.162*f,2.925-.457*f,1.189);
   room(t);vending(bone(view,-1.27,1.226,-.41),t,0);
   actor(0,.218,0,0,PI,t,{look:.79*sin(4*t)*(1-f),nod:-.724*f,lean:-.924*f,right:[-.334,-.095-.361*f,-.294-.372*f]});
   let m=bone(view,.566,.071+.529*smooth((t-1.633)/.805),.671,-PI*.463+.437*f,.311);
   box(m,.57,.387,.009,'#fff3cd','#fce7bb','#ffe7bd');
   say(t<1.65?'وين الشباب؟ اتفقنا نلتقي هني…':'شنو هالورقة؟')
  }else if(t<7.193){
   let u=t-2.51;camera(0,0,0,.078*sin(t*2),.014,.893-.047*smooth(u/4),1.22);
   rect(c,0,0,W,H,'#021636ca');
   let m=bone(view,0,.006*sin(4*t),0,-.086,.072,.038*sin(t*2));
   box(m,.651,.455,.009,'#fff1dd');flush();plane(bone(m,0,0,.006),paper(),.65,.452);
   say('')
  }else if(t<9.399){
   let f=smooth((t-7.193)/.738);
   camera(0,1.568,.05,.18-.33*f,.024,1.325+.56*f,1.19);room(t);
   actor(0,0,0,0,PI,t,{lean:.126*sin(PI*f),nod:-.34+.526*sin(f*PI),right:[-.189,.487-.192*f,-.428],left:[.213,.439+.228*f,-.357+.164*f],roll:.056*sin(t*8)});
   box(bone(view,.137,1.502-.259*f,.516,-.36,.19,-.24),.449,.317,.004,'#ffe6af');
   say('خطفوهم؟! لحظة… في شي ورا الورقة.')
  }else if(t<13.464){
   camera(0,0,0,.065*sin(t),.054,.929,1.215);rect(c,0,0,W,H,'#00142edf');
   let m=bone(view,0,0,0,.042,.077,.064*sin(t));
   if(!screens[4]){
    let a=surface(852,595),q=a.getContext('2d');rect(q,0,0,852,595,'#ffeac4');atlas(q,12,12,828,458,1);
    q.direction='rtl';label(q,'أبلو، أول ماكينة في المرفأ المالي!',421,531,43,'#123458','Arab');screens[4]=a
   }
   plane(m,screens[4],.681,.478);say('هذي خريطة رفيجي! علّم لي أماكن المكاين.')
  }else{
   let k=smooth((t-13.46)/2.219);
   camera(0,1.189,0,-.541,.029,2.43+1.384*k,1.14);room(t);
   actor(0,.96*k,0,.65*k,PI-.784*k,t,{look:.339,run:k,phase:t*12,nod:-.129+.216*k});
   say('ما بخلّيكم… أول شي المرفأ!')
  }
  wrap()
 }

 function portal(t){
  let f=smooth((t-1.146)/2.154);
  camera(.147,1.612,.053,-.26+.501*f,.066,5.21-2.41*f+Math.max(0,1.55-W/H)*1.53,1.156,t<3.397?6:4);
  room(t);
  let m=bone(view,0,1.725,0);
  for(let j=0;j<44;j++){
   let a=j*tau/44+t*1.211,p=bone(m,0,0,0,0,0,a);
   box(bone(p,0,1.644,0),.228,.143,.361,j%2?'#16d8f6':'#90ffef')
  }
  flush();
  flare(m,0,0,0,2.122,'#07e8ff9c');
  for(let j=0;j<55;j++){
   let a=t*2.6+j*3.168,r=(j*.192+t*.643)%1;
   flare(m,cos(a)*1.564*r,sin(a)*1.54*r,0,.14,'#d7ffffdf')
  }
  actor(skin,.22*sin(f*PI),0,t<3.397?1.671-2.232*f:.654*(t-3.397),t<3.397?0:PI,t,{run:t<1.24?.03:1,phase:t*13,look:t<1.24?.43*sin(t*4):0});
  rect(c,0,0,W,H,'rgba(213,255,255,'+Math.exp(-(((t-3.397)/.29)**2))+')');
  say(t<2.6?'بوابة! الإشارة من الكويت… بدشّ فيها.':t<3.634?'':'هذي أبراج الكويت! وصلنا.');wrap()
 }
 return {opening,note,rescue,launch,escape,signal,portal}

})();
function discovery(s){cinema.note(s.end-9.85)}
function prologue(s){cinema.launch(s.movie)}
function liberate(s){cinema.rescue(s.end-4.46)}
function getaway(s){cinema.escape(s.end)}
function endingTime(){return stage.boss?stage.i===17?12:4:!stage.i?25.8:stage.i===20?5.94:stage.rescue?11.55:14.95}
function launchSound(p,t){
 if(p<2.61&&t>=2.61){sfx("switch",.448);fx(1805,810,.14,.1);noise(.324,.194,1234)}
 if(p<3.81&&t>=3.81){noise(1.53,.22,560);fx(96,245,1.198,.13,'triangle')}
 if(p<5.16&&t>=5.16){sfx(stage.boss==="can"?"drum":"diesel",.5);fx(159,38,.84,.17);noise(.91,.23,423)}
}
function storySound(p,t){
 const hit=u=>p<u&&t>=u;
 if(!stage.i){
  if(hit(11.45)||hit(19.19))sfx('paper',.53);
  if(hit(17.137))sfx('drum',.49,.77);
  if(hit(19.86))fx(427,1265,.27,.071)
 }
 if(stage.i===20&&hit(2.13))sfx('warp',.84,.81);
 if(stage.i&&!stage.boss&&!stage.rescue){
  if(hit(10.5)){fx(917,1365,.235,.055);fx(1222,1542,.184,.07,'triangle',.17)}
  if(hit(11.555)){noise(.463,.142,1675);fx(stage.i===2?82:1644,stage.i===2?215:336,stage.i===2?2.293:.48,.106,'triangle')}
 }
 if(stage.rescue&&hit(8.46)){fx(204,68,.16,.117);noise(.165,.254,1321)}
 if(stage.boss){
  if(hit(2.186)){sfx('clang',.75,.63);fx(123,21,1.42,.24,'triangle');noise(1.873,.497,671)}
  if(stage.i===17&&hit(5.22))sampleSfx('gulp',3.38,1.5);
  if(stage.i===17&&hit(7.61))sampleSfx('fizz',1.42,2.48)
 }
}
