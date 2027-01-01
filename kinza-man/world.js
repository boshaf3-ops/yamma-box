'use strict';
const sky=new Image();sky.src='sky.webp';
const $=id=>document.getElementById(id),screenCanvas=$('view'),display=screenCanvas.getContext('2d',{alpha:false}),worldLayer=surface(1),bg=worldLayer.getContext('2d',{alpha:false}),foreLayer=surface(1),fg=foreLayer.getContext('2d');
let g=bg;
let highRes=false,rasterScale=1,W,H,mid,hor,focal,camX,camY,behind,dist,curveVal,options={quality:0,brightness:100,camera:0,bloom:true,shake:true,blur:true,atmosphere:true};
function resize(){
 let fixed=highRes||options.quality===1;
 let ratio=Math.min(devicePixelRatio||1,2,(fixed?1920:1600*rasterScale)/innerWidth,(fixed?(innerWidth>innerHeight?1080:1840):(innerWidth>innerHeight?946:1380)*rasterScale)/innerHeight);
 W=worldLayer.width=Math.round(innerWidth*ratio);H=worldLayer.height=Math.round(innerHeight*ratio);
 foreLayer.width=W;foreLayer.height=H;
 let out=highRes?ratio:Math.min(devicePixelRatio||1,1.7,1920/innerWidth,1150/innerHeight);
 screenCanvas.width=Math.round(innerWidth*out);screenCanvas.height=Math.round(innerHeight*out);
 display.setTransform(screenCanvas.width/W,0,0,screenCanvas.height/H,0,0)
}
resize();addEventListener('resize',resize)
function grad(c,x,y,X,Y,...colors){let l=c.createLinearGradient(x,y,X,Y);colors.forEach((k,i)=>l.addColorStop(i/(colors.length-1),k));return l}
function path(c,pts,fill,stroke,width=1){c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);if(fill){c.closePath();c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function dot(c,x,y,rx,ry,color){c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=color;c.fill()}
function glow(c,x,y,r,col){let f=c.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,col);f.addColorStop(1,col.slice(0,7)+'00');rect(c,x-r,y-r,r*2,r*2,f)}
function label(c,t,x,y,size,col='#fff',font='Race'){c.font=size+'px '+font+',Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.fillText(t,x,y)}
let seed=582;function random(){seed=seed*16807%2147483647;return seed/2147483647}
function makePalm(){
 let cv=surface(700,900),p=cv.getContext('2d');p.translate(350,891);
 path(p,[-21,9,-12,-320,13,-647,35,-647,17,-316,23,9],grad(p,-23,0,25,0,'#483123','#845b3f','#cc9461','#6b3c20'));
 for(let i=0;i<95;i++){let y=-i*6.7,x=i*i*.0026,w=20-i*.078;path(p,[x-w,y-10,x-1,y-3,x+w,y-8,x+w,y-3,x,y+3,x-w,y-5],i%2?'#4a3329a0':'#edba765e')}
 p.translate(20,-631);for(let i=0;i<25;i++){
 let side=i%2?-1:1,dx=side*(88+random()*235),dy=175-i*14+random()*55,h=73+random()*92;
 let col=['#184f34','#287341','#48842c','#225f39','#5c9428','#709e32','#3e813e'][i%7];
 for(let j=0;j<60;j++){let q=j/60,X=dx*q,Y=dy*q-4*h*q*(1-q),k=Math.sin(PI*q)**.7;
 let u=side*(18+22*k+random()*14),v=k*(46+random()*40);path(p,[X,Y,X+u*.73,Y+v*.43,X+u,Y+v,X+4*side,Y+6],j%5===0?'#60943b':col);
 path(p,[X,Y,X+side*13,Y-8*k,X+side*35*k,Y-24*k+14*q,X+side*9,Y+1],j%4?'#37742f':'#92af33')
 }
 p.beginPath();p.moveTo(0,0);p.quadraticCurveTo(dx/2,dy/2-2*h,dx,dy);p.strokeStyle=i%2?'#88a346':'#426531';p.lineWidth=3;p.stroke()
 }return cv
}
const palm=leafLight(makePalm());
function towers(type){
 let cv=surface(780,840),c=cv.getContext('2d');
 if(type===0){
 for(let s of [-1,1]){c.save();c.translate(390,0);c.scale(s,1);
 function X(q){return 34+24*q+239*Math.sin(q*1.24)}
 for(let i=0;i<51;i++){let q=i/51,q2=(i+1)/51,y=40+q*750,Y=40+q2*750;
 path(c,[32,y,X(q),y,X(q2),Y+.8,32,Y+.8],grad(c,30,0,310,0,'#285989','#83c2ef','#4588c0','#134476'),'#c2e7ff',1.5);
 path(c,[X(q)-8,y,X(q)+12,y,X(q2)+12,Y+2,X(q2)-8,Y+2],'#dcedf3')}
 for(let j=1;j<10;j++){let pts=[];for(let i=0;i<33;i++)pts.push(34+j*(X(i/32)-35)/10,40+i/32*750);path(c,pts,null,'#defaff88',1.5)}
 rect(c,28,35,7,760,'white');path(c,[30,38,61,99,64,790,34,790],'#c2dbf2a0');c.restore()}
 for(let i=0;i<3;i++){
 let y=269+i*146;rect(c,350,y-8,80,15,'#546783');rect(c,352,y-8,78,7,'white');c.save();c.translate(390,y);c.rotate(i*.67);
 for(let j=0;j<3;j++){c.rotate(tau/3);path(c,[-4,0,-8,-14,0,-38,4,-7,3,0],'#fff','#7c94a7',1)}dot(c,0,0,6,6,'#fff');c.restore()}
 }else{
 for(let s of [-1,1]){c.save();c.translate(390,0);c.scale(s,1);c.beginPath();c.moveTo(45,126);c.lineTo(210,44);c.lineTo(271,178);c.lineTo(210,800);c.lineTo(76,800);c.closePath();c.clip();
 rect(c,0,0,300,818,grad(c,45,0,270,0,'#1a4262','#26959f','#306988','#113058','#5994b7'));
 for(let i=0;i<62;i++)rect(c,0,46+i*12.6,308,i%5?1.4:4,'#bcebf69c');
 for(let i=0;i<19;i++)path(c,[45+i*13,50,76+i*8,800],null,i%5?'#537e92':'#d8f4f7',i%5?1:5);
 path(c,[47,125,210,44,271,178,210,800],null,'#d5ecf5',15);path(c,[211,42,176,789],null,'#95c3d3',9);c.restore()}
 rect(c,275,543,230,45,'#275779');rect(c,275,541,230,7,'#e9f6fe')
 }
 rect(c,34,782,700,50,'#c8d7df');for(let i=0;i<22;i++)rect(c,57+i*31,793,22,36,'#274965');return cv
}
const spires=[towers(0),towers(1)];
function makeCan(){let cv=surface(152,242),c=cv.getContext('2d');c.translate(76,121);
 let blue=grad(c,-59,0,59,0,'#02184c','#0752bf','#2e8eff','#063bb4','#00154e');
 path(c,[-51,-97,-60,-80,-60,82,-51,99,51,99,60,82,60,-80,51,-97],blue);
 for(let i of [-1,1]){rect(c,-53,i*99-5,106,10,grad(c,-50,0,50,0,'#8794af','#fff','#a8bcd6','#eaf8ff'));dot(c,0,i*100-4,53,5,'#d9edff')}
 c.save();c.rotate(-PI/2);c.font='italic 900 50px Arial';c.fillStyle='#fff';c.fillText('kinza',-65,5);c.restore();
 for(let i=0;i<13;i++){let a=i*tau/13;path(c,[45,17,47+cos(a)*45,21+sin(a)*59,51,22],i%2?'#ff1033':'#fff')}
 return cv}
const canImg=makeCan();
function trackX(z){if(stage.i===19)return 1.24*sin(.044*z);if(stage.i)return stage.boss?1.3*sin(z*.026):stage.i===2?2.6*sin(z*.022):5*sin(.033*z+stage.i)+2.5*sin(.063*z)+9*sin(.017*z);return 4.0*sin(z*.043)+1.46*sin(z*.071+.6)+5.6*sin(z*.029)}
// Drop from the Doha waterfront into the submerged section, then climb out.
function roadHeight(z){
 if(stage.i===2)return 3.98*(smooth((z-105)/92)-smooth((z-466)/92));
 return -5.6*(smooth((z-216)/124)-smooth((z-571)/126))
}
function proj(x,y,z){
 if(stage.i===10||stage.i===2)y+=roadHeight(z)-roadHeight(dist);
 let dz=z-dist+behind,sc=focal/Math.max(.12,dz);
 return [mid+(x-camX+trackX(z)-trackX(dist)-curveVal*(z-dist))*sc,hor+(camY-y)*sc,sc]
}
function streetBand(z,Z,x,X,color,y=0){
 let a=proj(x,y,z),b=proj(X,y,z),c=proj(X,y,Z),d=proj(x,y,Z);path(g,[a[0],a[1],b[0],b[1],c[0],c[1],d[0],d[1]],color)
}
function cube(x,y,z,w,h,d,color,edge,top){
 let a=proj(x-w/2,y,z-d/2),b=proj(x+w/2,y,z-d/2),L=proj(x-w/2,y+h,z+d/2),R=proj(x+w/2,y+h,z+d/2),Y=a[1]-h*a[2],Z=L[1]+h*L[2];
 path(g,[a[0],Y,b[0],Y,R[0],R[1],L[0],L[1]],top);
 if(a[0]>L[0])path(g,[a[0],a[1],a[0],Y,L[0],L[1],L[0],Z],edge);
 if(b[0]<R[0])path(g,[b[0],b[1],b[0],Y,R[0],R[1],R[0],Z],edge);
 rect(g,a[0],Y,b[0]-a[0],a[1]-Y,color)
}
function local(x,y,z,fn){let a=proj(x,y,z);g.save();g.translate(a[0],a[1]);g.scale(a[2],a[2]);fn(g);g.restore()}
function flag(c,t,s=1){
 rect(c,-.028,-4.65,.057,4.65,'#415e79');rect(c,-.013,-4.65,.019,4.65,'white');dot(c,0,-4.65,.062,.062,'#f9cc61');
 c.save();c.scale(s,1);c.translate(0,-4.54);
 for(let i=0;i<32;i++){let x=i/32*1.63,dy=x*.057*sin(t*3.1+x*5),dy2=(x+.052)*.057*sin(t*3.1+(x+.052)*5);path(c,[x,dy,x+.059,dy2,x+.059,.95+dy2,x,.95+dy],i<10?'#fff':'#e61339')}
 for(let i=0;i<5;i++){let y=i*.19+.029*sin(t*3.1+2.53);path(c,[.47,y,.76,y+.095,.47,y+.19],'#fff')}c.restore()
}
function gate(c,t){
 let f=grad(c,-10,0,10,0,'#ddd1b7','#ffedc8','#f5e6ce','#c9aa80');
 for(let s of [-1,1]){c.save();c.scale(s,1);rect(c,4.26,-6.2,8.4,6.2,f);rect(c,4.2,-6.39,8.6,.26,'#fff7df');rect(c,4.3,-3.46,8.35,.14,'#bca382');
 for(let j=0;j<5;j++){let x=5.02+j*1.57;rect(c,x,-5.57,.69,1.58,'#28536a');rect(c,x-.08,-5.72,.85,.18,'#b08d64');rect(c,x+.31,-5.56,.06,1.6,'#eed6ad');rect(c,x,-2.47,.85,2.47,'#6f5945');dot(c,x+.425,-2.45,.43,.48,'#6f5945')}
 c.restore()}
 c.beginPath();c.moveTo(-4.6,-8.4);c.lineTo(4.6,-8.4);c.lineTo(4.6,0);c.lineTo(4.06,0);c.lineTo(4.06,-2.65);c.bezierCurveTo(4.06,-4.2,1.5,-5.3,0,-5.9);c.bezierCurveTo(-1.5,-5.3,-4.06,-4.2,-4.06,-2.65);c.lineTo(-4.06,0);c.lineTo(-4.6,0);c.closePath();c.fillStyle=f;c.fill();c.lineWidth=.11;c.strokeStyle='#b69d77';c.stroke();
 rect(c,-4.73,-8.6,9.46,.26,'#fff1d1');for(let i=-7;i<=7;i++)rect(c,i*.61-.15,-8.91,.31,.36,'#ffeac6');
 label(c,'باب البحرين',0,-7.45,.8,'#563a27','Arab');label(c,'BAB AL BAHRAIN',0,-6.75,.32,'#5b483a');c.save();c.translate(0,-8.47);c.scale(.8,.8);flag(c,t);c.restore()
}
function scenery(t){
 let sh=hor*1.58,sw=Math.max(W*1.21,sh*2.68);
 if(sky.naturalWidth)g.drawImage(sky,W*.83-sw*.865-camX*1.4-clamp(curveVal,-.4,.4)*W*.04,hor-sh*.81,sw,sh);
 else rect(g,0,0,W,hor+2,grad(g,0,0,0,hor,'#208dee','#e2f7ff'));
 g.drawImage(skyWash,0,0,W,hor+1);
 rect(g,0,hor,W,H-hor,grad(g,0,hor,0,H,'#238abe','#20cedc','#006eb3'));
 if(sky.naturalWidth){g.save();g.globalAlpha=.83;g.drawImage(sky,0,sky.naturalHeight*.815,sky.naturalWidth,sky.naturalHeight*.18,-W*.12+sin(t*.46)*8,hor,W*1.24,H*.66);g.restore()}
 for(let i=0;i<86;i++){let r=(i*.01731)%1,q=hor+H*.26*r*r,xx=W*((i*.732+.015*sin(t*.8+i))%1);rect(g,xx,q,(.004+r*.018)*W,.5+1.4*r,i%3?'#baf8ff40':'#f7ffff60')}
 for(let [id,z,x] of [[0,179,-21],[1,414,28],[0,610,-28],[1,888,32],[0,1094,-35]]){
 let d=z-dist;if(d<4)continue;let h=focal*39/(d+111),xx=mid+(x-camX*.18)*focal/(d+56);
 g.globalAlpha=clamp(1.28-d/382,0,1)*smooth((d-4)/29);g.drawImage(spires[id],xx-h*.465,hor-h*.985,h*.93,h);g.globalAlpha=1
 }
 neighborhood(t)
}
function shadow(x,y,rx,ry,opacity){g.save();g.translate(x,y);g.scale(rx,ry);let f=g.createRadialGradient(0,0,0,0,0,1);f.addColorStop(0,'rgba(0,11,42,'+opacity+')');f.addColorStop(1,'#081e4000');rect(g,-1,-1,2,2,f);g.restore()}
function obstacle(o){
 let z=o.z,x=o.x,w=o.w;
 if(o.car!=null){
 car(x,vehicleZ(o),o.car,approaching(o));return
 }
 if(o.truck){trailer(z);return}
 let a=proj(x,0,z);shadow(a[0],a[1],a[2]*w*.8,a[2]*.28,.64);
 if(o.kind==='jump'||o.kind==='slide'){
 let y=o.kind==='jump'?.24:1.16,h=o.kind==='jump'?.54:.71;
 for(let b of [-1,1]){cube(x+b*(w*.5-.12),0,z,.14,y+h,.21,'#e8eef4','#7d94ac','#fff');cube(x+b*(w*.5-.12),0,z,.38,.12,.55,'#19283a','#0a1633','#6b7d88')}
 cube(x,y,z,w,h,.23,'#f1f4f2','#933546','#fff');
 local(x,y,z-.12,c=>{
 let col=o.kind==='jump'?'#ea2734':'#0a60d6';c.save();c.beginPath();c.rect(-w/2,-h,w,h);c.clip();
 for(let v=-w/2-.6;v<w/2;v+=.51)path(c,[v,0,v+.28,0,v+.56,-h,v+.28,-h],col);c.restore();
 for(let ix=-1;ix<=1;ix++){if(w<3&&ix)continue;c.save();c.translate(2.4*ix,-h/2);c.scale(1,o.kind==='jump'?1:-1);rect(c,-.35,-h/2,.7,h,'#06244b');path(c,[-.23,.115,0,-.11,.23,.115],null,'#fff',.074);c.restore()}
 })
 }else{
 cube(x,0,z,1.95,1.87,1.84,'#de7327','#963f23','#ffbd53');
 local(x,0,z-.926,c=>{
 rect(c,-.925,-1.825,1.85,1.775,grad(c,0,-1.8,0,0,'#ffac37','#d25616'));
 for(let i=0;i<8;i++)rect(c,-.9+i*.24,-1.8,.045,1.69,'#84351d66');
 for(let s of [-1,1]){rect(c,s*.8-.062,-1.8,.124,1.76,'#36465d');path(c,[-.61,-.9-s*.55,.61,-.9+s*.55],null,'#622823',.235);path(c,[-.61,-.9-s*.55,.61,-.9+s*.55],null,'#ffecc0',.128)}
 rect(c,-.957,-1.86,1.91,.087,'#424766');rect(c,-.95,-.09,1.9,.09,'#27344e')
 })
 }
}
// Cache lit cylinder views at 48 angles. Each column samples the label
// by longitude rather than stretching a flat label across the silhouette.
const tins=[],canViews=new Image();canViews.src='tins.webp';
function tin(frame){
 frame=(frame+48)%48;if(tins[frame])return tins[frame];
 let cv=surface(136,224),c=cv.getContext('2d'),a=tau*frame/48;
 if(canViews.complete&&canViews.naturalWidth){
  c.drawImage(canViews,frame%8*136,Math.floor(frame/8)*224,136,224,0,0,136,224);
  return tins[frame]=cv
 }
 let labelCanvas=surface(380,180),l=labelCanvas.getContext('2d');
 rect(l,0,0,380,180,'#094bc5');
 for(let box of [0,190]){
  l.save();l.translate(box+64,92);l.rotate(-PI/2);l.fillStyle='#fff';l.font='italic 900 61px Arial';l.textAlign='center';l.fillText('kinza',0,18);l.restore();
  for(let j=0;j<26;j++){let f=tau*j/26,w=j%2?66:47;path(l,[box+143,89,box+143+cos(f)*w,89+sin(f)*w*1.26,box+143+cos(f+.12)*9,89+sin(f+.12)*9],j%2?'#ff1435':'#fff')}
  dot(l,box+143,89,6,6,'#ff1435')
 }
 c.translate(68,111);
 let chrome=grad(c,-52,0,52,0,'#596883','#fdfdff','#8097b2','#eff7ff','#9cb3d6','#fff','#586885');
 dot(c,0,94,51,11,chrome);dot(c,0,96,49,8,'#96acc7');
 c.save();c.beginPath();c.moveTo(-50,-96);c.lineTo(-59,-78);c.lineTo(-59,80);c.quadraticCurveTo(-59,98,-43,98);c.quadraticCurveTo(0,108,43,98);c.quadraticCurveTo(59,98,59,80);c.lineTo(59,-78);c.lineTo(50,-96);c.closePath();c.clip();
 rect(c,-60,-98,120,204,'#0d4cbc');
 for(let i=-59;i<59;i++){
  let az=Math.asin((i+.5)/59),u=((az+a+.97)/tau+1)%1,shift=11*cos(az);
  c.drawImage(labelCanvas,Math.floor(379*u),0,1.5,180,i,-91+shift,1.25,180)
 }
 rect(c,-60,-100,120,208,grad(c,-59,0,59,0,'#001332df','#0936a653','#bcdfff55','#efffff1c','#0014693b','#001435b9','#619fee77'));
 rect(c,-60,-100,120,207,grad(c,0,-98,0,104,'#9cc7ffbd','#00003300','#00154800','#00337414','#0014506a'));
 let sx=-29+9*sin(a);rect(c,sx,-83,5,162,grad(c,sx,0,sx+5,0,'#fff0','#fff5','#fff0'));c.restore();
 dot(c,0,-94,52,13,chrome);dot(c,0,-96,49,10,'#6e819b');dot(c,0,-96,46,8,chrome);
 dot(c,19*sin(a),-96+4*cos(a),12,3,'#465474');dot(c,-6*sin(a),-96-2*cos(a),11,3,'white');dot(c,-6*sin(a),-96-2*cos(a),6,1.8,'#7487a5');
 return tins[frame]=cv
}
function pickup(o,t){
 let a=proj(o.x,o.y+.052*sin(t*4+o.z),o.z),b=proj(o.x,0,o.z),u=a[2];
 shadow(b[0],b[1],u*.205,u*.067,.48);if(options.bloom)glow(g,a[0],a[1],u*.416,'#8acfff6a');
 g.save();g.translate(a[0],a[1]);g.rotate(.087+.12*sin(t*2.5+o.z*.055));
 let f=Math.floor(t*13+o.z*.106)%48;
 g.drawImage(tin(f),-u*.167,-u*.275,u*.334,u*.55);
 if(options.bloom&&f%24<5)glow(g,-u*.085,-u*.23,.085*u,'#ffffffdf');g.restore()
}
const finishAt={coin:2.22,button:2.83,drop:3.12,clunk:3.76,take:4.52,open:5.28,gulp:5.84,pose:8.19,end:10.66};
let shopArt;
function storefront(){
 let cv=surface(2560,960),c=cv.getContext('2d');c.scale(160,160);c.translate(8,6);
 rect(c,-8,-6,16,6,grad(c,0,-6,0,0,'#f1d9ab','#c99872','#f3d7aa'));
 for(let i=-8;i<8;i+=.88){
  rect(c,i,-5.83,.79,1.03,'#986445');
  rect(c,i+.04,-5.79,.71,.95,'#e0b58a');
  for(let j=0;j<5;j++)rect(c,i+.106+j*.122,-5.68,.069,.72,'#785239')
 }
 rect(c,-8,-4.72,16,.16,'#fff1c8');
 rect(c,-7.5,-4.55,15,4.55,'#60402e');
 for(let x=-7.25;x<7;x+=1.84){
  rect(c,x,-3,1.8,3,grad(c,0,-3,0,0,'#17223a','#417183','#142c4a'));
  for(let r=0;r<4;r++){
   for(let j=0;j<11;j++){
    let h=.15+.105*(1+sin(j*2+r+x));let p=x+.036+j*.152;
    rect(c,p,-r*.51-.34-h,.13,h,['#be4926','#dcac45','#387bb1','#48835d','#d4cfac'][(r*3+j)%5]);rect(c,p,-r*.51-.34-h*.64,.13,h*.27,'#fff7')
   }
   rect(c,x,-r*.51-.35,1.78,.045,'#dcc6ad')
  }
  rect(c,x,-3,1.8,3,grad(c,x,-3,x+1.8,0,'#9ddddc94','#042848ab','#24486773'));
  path(c,[x,-2.36,x+1.2,-3,x+1.79,-3,x+1.79,-2.9,x,-1.8],'#b8f5ff1f');
  rect(c,x,-3,.054,3,'#b1ccd0')
 }
 for(let x of [-3.3,-2.31]){
  rect(c,x,-2.83,.98,2.83,'#e1d6b2');rect(c,x+.055,-2.76,.88,2.69,grad(c,x,-2.76,x+.76,0,'#3c647e','#12283b','#376181'));
  rect(c,x+.07,-1.49,.86,.13,'#c8dbc999');rect(c,x+(x<-3?.79:.13),-1.6,.04,.61,'#f5ecd1')
 }
 for(let x of [-7.49,-3.61,-1.27,2.37,7.17]){
  rect(c,x,-3.53,.38,3.52,grad(c,x,0,x+.38,0,'#9d633f','#d2af7d','#f2d7a3','#916346'));
  rect(c,x-.05,-.3,.48,.3,'#87664d')
 }
 rect(c,-7.65,-4.53,15.3,1.32,'#fbe2ad');rect(c,-7.56,-4.46,15.12,1.12,grad(c,0,-4.46,0,-3.34,'#0e6d70','#054747'));
 c.save();c.setTransform(1,0,0,1,0,0);
 label(c,stage.i?'برادة كينزا':'برادة المنامة',1280,340,96,'#fff4ce','Arab');
 label(c,stage.i?'KINZA':'MANAMA MARKET',543,341,58,'#fff6d7');label(c,stage.i?'KINZA':'MANAMA MARKET',2017,341,58,'#fff6d7');c.restore();
 for(let i=0;i<38;i++){
  let x=-7.6+.4*i,col=i%2?'#de3945':'#fff1d7';rect(c,x,-3.33,.405,.36,col);dot(c,x+.2,-2.98,.2,.102,col)
 }
 rect(c,-7.6,-2.88,15.2,.58,grad(c,0,-2.88,0,-2.3,'#00103088','#00103000'));
 return cv
}
function marketEnd(z,t){
 if(!shopArt)shopArt=storefront();
 let stop=z+1.65;
 streetBand(stop-3.81,stop+.8,-8,8,grad(g,0,hor,0,H,'#ac9277','#e7cfaa'));
 for(let i=0;i<9;i++)streetBand(stop-3.81+i*.5,stop-3.79+i*.5,-8,8,'#82604373');
 local(0,0,stop,c=>c.drawImage(shopArt,-8,-6,16,6));
 for(let x of [-4.4,3.7]){
  cube(x,0,stop-.54,.93,.89,.82,'#ae623c','#733f26','#e2a95e');
  local(x,.82,stop-.6,c=>{for(let j=0;j<13;j++){let a=j*.21-1.24;path(c,[0,0,.61*sin(a),-.8*cos(a),.13*sin(a+.44),-.46],j%2?'#377444':'#54863b') }})
 }
 const x=1.096;
 cube(x,0,z,1.53,2.5,.86,'#062075','#031637','#5c8ddb');
 local(x,0,z-.446,c=>{
  let plate=grad(c,-.76,0,.76,0,'#092467','#155ad5','#001464');
  rect(c,-.754,-2.495,1.508,2.464,plate);
  rect(c,-.721,-2.457,1.445,2.373,'#edf6ff');rect(c,-.701,-2.44,1.406,2.335,plate);
  rect(c,-.65,-2.392,1.3,.352,'#06329d');
  c.save();c.font='italic 900 .30px Arial';c.fillStyle='white';c.textBaseline='middle';c.textAlign='center';c.fillText('kinza',.09,-2.226);c.restore();
  for(let i=0;i<15;i++){let a=i*tau/15;path(c,[-.465,-2.22,-.46+.17*sin(a),-2.22+.154*cos(a),-.448,-2.21],i%2?'#ed2041':'white')}
  rect(c,-.198,-2.023,.848,1.314,'#071940');rect(c,-.166,-1.996,.776,1.213,grad(c,-.167,0,.61,0,'#55bdff','#d6f8ff','#49bdff'));
  let fall=smooth((t-finishAt.drop)/.64);
  for(let i=0;i<3;i++){
   for(let j=0;j<4;j++){
    if(j===0&&i===2&&fall>0)continue;
    c.drawImage(tin(0),-.146+.191*j,-1.943+i*.397,.162,.291)
   }
   rect(c,-.16,-1.66+i*.397,.762,.039,'#f8faff');rect(c,-.16,-1.622+i*.397,.762,.024,'#3363b3')
  }
  path(c,[-.141,-1.984,.45,-1.984,-.157,-1.124],'#edfdff32');
  rect(c,-.646,-2.017,.41,1.306,'#021134');rect(c,-.603,-1.918,.325,.164,'#063b54');
  label(c,t<finishAt.coin?'100':t<finishAt.button?'OK':'00',-.444,-1.836,.103,'#94ffce');
  rect(c,-.565,-1.66,.235,.151,'#cfd9eb');rect(c,-.53,-1.609,.161,.041,'#071732');
  let on=t>=finishAt.coin&&t<finishAt.drop;
  dot(c,-.446,-1.3,.119,.119,'#9db0c8');dot(c,-.446,-1.3,.093,.093,on?'#45ffb3':'#fe344d');
  if(on)glow(c,-.446,-1.3,.206,'#44ffb894');
  path(c,[-.49,-1.314,-.407,-1.314,-.446,-1.261],'white');
  for(let i=0;i<5;i++)rect(c,-.58,-1.023+i*.046,.265,.017,'#374e6d');
  rect(c,-.622,-.686,1.218,.498,'#a1bbdb');rect(c,-.591,-.66,1.15,.423,'#02122f');
  rect(c,-.57,-.64,1.104,.046,'#589adf');rect(c,-.57,-.307,1.104,.046,'#3260a4');
  if(t>=finishAt.drop&&t<finishAt.take){
   let air=clamp((t-finishAt.drop)/.64),dy=.069*Math.abs(sin((t-finishAt.clunk)*25))*clamp(1-(t-finishAt.clunk)*4);
   c.drawImage(rewardTin(),-.15-.277*fall,-1.15+.566*air*air-(air>=1?dy:0),.171,.281)
  }
  rect(c,-.637,-.16,1.282,.035,'#519def')
 })
}
function skyFill(){
 const sky=surface(256,58),c=sky.getContext('2d'),im=c.createImageData(256,58);
 for(let y=0,j=0;y<58;y++)for(let x=0;x<256;x++,j+=4){
  let h=(58-y)/99,u=(x-128)/129,v=-.91,len=Math.hypot(h,u,v),i=skyRadiance.sample(u/len,h/len,v/len);
  for(let k=0;k<3;k++)im.data[j+k]=255*acesFit(skyRadiance.field[i+k]*1.22)**.4545;
  im.data[j+3]=31
 }
 c.putImageData(im,0,0);return sky
}
const skyWash=skyFill();
// Surface displacement and lighting are baked once per repeating ground tile.
function finishGround(image,kind){
 let a=image.data,src=new Uint8ClampedArray(a),f=weave;
 for(let y=0,j=0;y<768;y++)for(let x=0;x<1024;x++,j+=4){
  let u=f.at(x,y),v=f.at(x>>2,y>>2);
  let grass=kind===1,off=Math.abs(x-512);
  let sand=kind===2?clamp((off-85)/57+(f.height[v]-.5)*1.8):0;
  let edge=off<124&&off>5&&!grass&&kind!==3;
  let height=(f.height[u]-.5)*.64+(f.height[v]-.5)*1.61;
  let dy=Math.round(height*(grass?6:sand?4:edge?1.7:0));
  let k=(((y+dy+768)%768)*1024+x)*4;
  let light=1+height*.074+(f.nx[u]-.8*f.ny[u])*(grass?.42:.174);
  let spec=(edge?10:3)*(1-f.rough[v])**2;
  a[j]=mix(src[k]*light+spec,203+height*35,sand*.84);
  a[j+1]=mix(src[k+1]*light+spec,180+height*42,sand*.84);
  a[j+2]=mix(src[k+2]*light+spec*1.36,136+height*44,sand*.84)
 }
}
// Thin leaves scatter transmitted sunlight to adjacent texels. Preserve alpha edges.
function leafLight(canvas){
 let w=canvas.width,h=canvas.height,c=canvas.getContext('2d'),im=c.getImageData(0,0,w,h),p=im.data;
 let radiance=new Float32Array(w*h);
 for(let i=0,j=0;i<radiance.length;i++,j+=4)radiance[i]=(p[j+1]>p[j]?p[j+1]*.52:0)+(255-p[j+3])*.87;
 for(let step of [1,w,2,w*2,4,w*4]){
  let prev=radiance.slice();
  for(let i=step;i<prev.length-step;i++)radiance[i]=.5*prev[i]+.25*(prev[i-step]+prev[i+step])
 }
 for(let i=0,j=0;i<radiance.length;i++,j+=4){
  if(!p[j+3]||p[j+1]<=p[j])continue;
  let t=radiance[i]*(1-i/(w*h))*.25;
  p[j]+=t*.88;p[j+1]+=t;p[j+2]+=t*.16
 }
 c.putImageData(im,0,0);return canvas
}
// Integrate translucent, noisy air layers along each view ray at reduced resolution.
const mist=surface(160,96),mc=mist.getContext('2d'),fogImage=mc.createImageData(160,96);
let fogStamp=-5;
function atmosphere(s){
 if(!options.atmosphere)return;
 if(Math.abs(now-fogStamp)>.09){
  let a=fogImage.data;
  for(let y=0,i=0;y<96;y++)for(let x=0;x<160;x++,i+=4){
   let u=x/160,v=y/96,depth=clamp((v-hor/H)*11,.12,1);
   let far=v<hor/H?53:Math.min(64,camY*focal/H/Math.max(.01,v-hor/H));
   let angle=(u-.838)/(v+.22),ray=weave.height[weave.at(Math.floor(52*angle+s.d*.1),20)];
   let T=1,I=0;
   for(let n=1;n<=6;n++){
    let z=far*n/6;
    let density=.00174*weave.height[weave.at(Math.floor(2.3*(u-.5)*z+now*.63),Math.floor(s.d+z))];
    let absorb=1-Math.exp(-density*far/6);
    I+=T*absorb;T*=1-absorb
   }
   let beam=options.bloom?Math.max(0,ray-.47)*.36*clamp(1-v*1.3)*clamp(1-Math.abs(angle+.23)):0;
   a[i]=209+46*clamp(beam*35);a[i+1]=226+24*clamp(beam*35);a[i+2]=246-49*clamp(beam*35);
   a[i+3]=255*clamp(I*(v<hor/H?.83:1.62-.23*depth)+beam,0,.16)
  }
  mc.putImageData(fogImage,0,0);fogStamp=now
 }
 g.save();g.imageSmoothingEnabled=true;g.drawImage(mist,0,0,W,H);g.restore()
}
const sandZones=z=>stage.i?['rock','sand','oasis','cave'].includes(zone(z)):(z>599&&z<688)||(z>715&&z<744)||coast(z);
function spray(s,n,dust){
 if(!options.atmosphere)return;
 const grit=sandZones(s.d),size=grit?1.33:.86;
 for(let i=0;i<n&&s.dust.length<120;i++){
  let dir=Math.random()*2-1,side=dust?dir*.46:Math.cos(s.phase)>.01?.074:-.074;
  s.dust.push({x:s.x+side,y:.032,z:s.d-.24+Math.random()*.19,vx:dir*size*(dust?2:1)+s.vx*.15,vy:.36+Math.random()*size*(dust?1.9:1.04),vz:s.speed*(.053+Math.random()*.42),life:.265+Math.random()*.42,r:.007+.014*Math.random(),cloud:i%5===0,grit})
 }
}
function dustPhysics(s,dt){
 if(s.turbo>.045&&s.j<.24){
  s.smoke+=dt*68*s.turbo;
  while(s.smoke>=1){
   let side=Math.random()<.5?-1:1;
   s.dust.push({cloud:true,jet:true,x:s.x+side*.15,y:.104,z:s.d-.16,vx:side*(1+Math.random()*2.2),vy:1.9+Math.random(),vz:s.speed*.43,life:.41,r:.12+.12*Math.random()});
   s.smoke--
  }
 }
 if(s.duck>.45&&s.j<.07){s.emission+=dt*145;let n=Math.floor(s.emission);s.emission-=n;if(n)spray(s,n,true)}
 for(let p of s.dust){
  p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
  if(p.cloud){p.vy*=1-5*dt;p.r+=dt*(p.jet?1.47:.56)}
  else{p.vy-=10.6*dt;if(p.y<0){p.y=0;p.vy*=-.29;p.vx*=.62;p.vz*=.47}}
 }
 s.dust=s.dust.filter(p=>p.life>0&&p.z>s.d-behind+1.04)
}
function drawDust(s){
 g.save();
 for(let p of s.dust){
  let [x,y,r]=proj(p.x,p.y,p.z);
  if(y>H+12||r>H*.78)continue;
  g.globalAlpha=clamp(p.life*2.2)*(p.jet?.47:p.cloud?.27:.82);
  if(p.cloud)glow(g,x,y,r*p.r,p.jet?'#dbf3ffce':p.grit?'#fae6bbbc':'#edeceab3');
  else dot(g,x,y,p.r*r,p.r*r*.74,p.grit?'#edcb93':'#f1efe2')
 }
 g.restore()
}
// Store edge motion independently to keep the athlete and centre frame sharp.
let grade=surface(1);
let sceneHistory=surface(1),hc=sceneHistory.getContext('2d'),lastD=-1,edgeMask=surface(1);
function backdrop(s){
 atmosphere(s);
 if(grade.width!==W||grade.height!==H||grade.bloom!==options.bloom){
  grade.width=W;grade.height=H;grade.bloom=options.bloom;let c=grade.getContext('2d');
  let vignette=c.createRadialGradient(.51*W,.4*H,.164*H,.5*W,.44*H,Math.hypot(W,H)*.57);
  vignette.addColorStop(0,'#131d3700');vignette.addColorStop(.67,'#0e25461f');vignette.addColorStop(1,'#02132b75');
  rect(c,0,0,W,H,vignette);
  if(options.bloom)glow(c,W*.83,H*.013,H*.66,'#ffe7bc51')
 }
 g.drawImage(grade,0,0);
 if(sceneHistory.width!==W||sceneHistory.height!==H){sceneHistory.width=W;sceneHistory.height=H;edgeMask.width=W;edgeMask.height=H;let mask=edgeMask.getContext("2d");let ramp=mask.createLinearGradient(0,0,W,0);for(let [p,c] of [[0,"#fff"],[.35,"#fff0"],[.65,"#fff0"],[1,"#fff"]])ramp.addColorStop(p,c);rect(mask,0,0,W,H,ramp);lastD=-1}
 let dz=s.d-lastD;
 if(s.turbo>.01&&options.blur){
  hc.globalCompositeOperation='copy';hc.drawImage(worldLayer,0,0);
  hc.globalCompositeOperation='destination-in';hc.drawImage(edgeMask,0,0);
  g.save();g.globalAlpha=.24*s.turbo;
  for(let i=1;i<=6;i++){
   let q=i*.017*s.turbo;
   g.drawImage(sceneHistory,-q*mid,-q*hor,W*(1+q),H*(1+q))
  }
  g.restore()
 }
 if(options.blur&&rasterScale>.63&&lastD>0&&dz>0&&dz<.65){
  let q=clamp(dz*.041,.004,.019);
  g.save();g.globalAlpha=clamp(s.speed*.0125,0,.14);
  g.drawImage(sceneHistory,-q*mid-s.vx*.0022*W,-q*hor,W*(1+q),H*(1+q));g.restore()
 }
 if(options.blur&&rasterScale>.63){
  hc.globalCompositeOperation="copy";hc.drawImage(worldLayer,0,0);
  hc.globalCompositeOperation="destination-in";hc.drawImage(edgeMask,0,0)
 }
 if(s.turbo>.04){
  g.save();
  for(let i=0;i<38;i++){
   let u=(now*1.39+i*.618)%1,b=(i%2?1:-1)*(.6+u*.58),yy=(((i*.2923)%1)-.28)*H;
   let x=mid+b*.49*W,y=hor+yy*Math.abs(b);
   g.globalAlpha=s.turbo*.42*sin(PI*u);
   path(g,[x,y,x+(x-mid)*.27,y+(y-hor)*.27],null,i%4?'#ffffff':'#58e5ff',1+i%3)
  }
  g.restore()
 }
 lastD=s.d;
 display.imageSmoothingEnabled=true;display.drawImage(worldLayer,0,0,W,H);
 g=fg;g.clearRect(0,0,W,H);g.imageSmoothingEnabled=true
}
