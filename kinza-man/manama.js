'use strict';
// Perspective-correct ground. One texel = 1/32 m, one scanline per rendered row.
const walls=new Image();walls.src='manama.webp';
const park=z=>z>=261&&z<387;
const coast=z=>z>=387&&z<596;
const market=z=>z>=596&&z<747;
const cross=z=>Math.abs(((z+25)%60)-30)<3.6;
function groundTile(kind){
 let cv=surface(1024,768),c=cv.getContext('2d');
 rect(c,0,0,1024,768,'#649344');
 for(let j=0;j<8500;j++){let x=random()*1024,y=random()*768;rect(c,x,y,random()*12,random()*6,j%2?'#dce95752':'#37652548')}
 if(kind!==1){
 rect(c,0,0,1024,768,kind===2?'#c1b29b':'#749349');
 for(let s of [-1,1]){
 c.save();c.translate(512,0);c.scale(s,1);
 rect(c,152,0,63,768,'#ded9cd');rect(c,215,0,4,768,'#acaa98');
 for(let j=0;j<768;j+=32)rect(c,148,j,67,2,'#bcb7ab');
 rect(c,122,0,14,768,'#545757');
 for(let j=0;j<768;j+=40)rect(c,136,j,15,40,kind===2?(j%80?'#faf7df':'#b84334'):'#bbb7a7');
 c.restore()
 }
 if(kind===3)rect(c,0,0,1024,768,'#7b817e');
 rect(c,378,0,268,768,'#77767a');
 for(let i=0;i<80;i++)rect(c,378+random()*262,0,random()*7,768,i%2?'#eafaff0a':'#2030360c');
 for(let j=0;j<768;j+=192)if(kind!==3)rect(c,510,j,4,91,'#f5f6ea9e');
 for(let j=0;j<16;j++){let x=381+random()*258,y=random()*768;
 for(let m=0;m<15;m++){let X=x+random()*8-4,Y=y+random()*5;path(c,[x,y,X,Y],null,'#454d5259',.85);x=X;y=Y}}
 for(let s of [-1,1]){
 c.save();c.translate(512,0);c.scale(s,1);
 if(kind!==3){
 rect(c,128,0,2,768,'#fff8cc');rect(c,125,0,1,768,'#dad3a3');

 for(let j=0;j<768;j+=192){rect(c,130,j,5,19,'#505558');for(let k=0;k<6;k++)rect(c,130,j+k*3,5,1,'#252e34')}
 if(kind===2)rect(c,208,0,230,768,'#dac1a1')
 }
 c.restore()
 }
 }else{
 rect(c,380,0,264,768,'#8dea3226');
 for(let k=0;k<7600;k++){let x=random()*1024,y=random()*768;rect(c,x,y,random()*6,random()*4,k%3?'#f2ec5b55':'#29783264')}
 }
 let im=c.getImageData(0,0,1024,768),v=im.data;
 for(let i=0;i<v.length;i+=4){let q=(random()+random()-1)*(kind===1?35:15);v[i]+=q;v[i+1]+=q;v[i+2]+=q}
 finishGround(im,kind);c.putImageData(im,0,0);return cv
}
const terrain=[0,1,2,3].map(k=>new Uint32Array(groundTile(k).getContext("2d").getImageData(0,0,1024,768).data.buffer));
let asphalt,roadLayer,roadData,roadPixels;
function rasterLayer(){
 if(asphalt&&asphalt.width===W&&asphalt.height===H)return;
 asphalt=surface(W,H);roadLayer=asphalt.getContext('2d');roadData=roadLayer.createImageData(W,H);roadPixels=new Uint32Array(roadData.data.buffer)
}
function ground(){
 g.imageSmoothingEnabled=true;rasterLayer();
 let first=Math.floor(hor+focal*camY/(118+behind));roadPixels.fill(0,first*W);
 for(let j=first;j<H;j++){
 let sc=(j+.5-hor)/camY,z=dist-behind+focal/sc;
 if(stage.i===10||stage.i===2){
  const level=roadHeight(dist);
  for(let pass=0;pass<3;pass++){
   sc=(j+.5-hor)/Math.max(.8,camY+level-roadHeight(z));z=dist-behind+focal/sc
  }
 }
 let x=mid+(-camX+trackX(z)-trackX(dist)-curveVal*(z-dist))*sc;
 let place=stage.i?zone(z):null;let type=stage.i?place==="pitch"||place==="lawn"?1:["oasis","souk","home","sand","rock"].includes(place)?2:0:park(z)?1:cross(z)&&z>10&&!coast(z)&&Math.abs(z-705)>15?3:market(z)?2:0;
 let l=stage.i?['bridge','port','coast'].includes(place)?5.2:16:coast(z)?6.95:16;
 let start=Math.max(0,Math.ceil(x-(stage.i?l:16)*sc)),end=Math.min(W,Math.ceil(x+l*sc));
 let tile=terrain[type],sy=(z+48)*32,row=(767-((sy|0)%768))*1024,prev=row===0?767*1024:row-1024;
 let f=(sy%1*256)|0;
 let dx=32/sc,sx=512+(start-x)*dx;
 for(let p=j*W+start,e=j*W+end;p<e;p++,sx+=dx){
  let x=sx|0,u=(sx-x)*256|0;
  let A=tile[row+x],B=tile[row+x+1],C=tile[prev+x],D=tile[prev+x+1];
  let p0=(((A&0xff00ff)*(256-u)+(B&0xff00ff)*u)>>>8)&0xff00ff,p1=(((C&0xff00ff)*(256-u)+(D&0xff00ff)*u)>>>8)&0xff00ff;
  let gr=(((A&0xff00)*(256-u)+(B&0xff00)*u)*(256-f)+((C&0xff00)*(256-u)+(D&0xff00)*u)*f)>>>16;
  roadPixels[p]=0xff000000|(gr&0xff00)|(((p0*(256-f)+p1*f)>>>8)&0xff00ff)
 }
 }
 roadLayer.putImageData(roadData,0,0,0,first,W,H-first);g.drawImage(asphalt,0,first,W,H-first,0,first,W,H-first);
 if(stage.i)return;for(let z=65;z<922;z+=60){
 if(z<dist-behind||z>dist+82||park(z)||coast(z)||Math.abs(z-705)<15)continue;
 for(let s of [-1,1]){let a=z+s*4.1;streetBand(a,a+.17,-4.2,4.2,'#f3f2e4');for(let i=-4;i<=4;i++)streetBand(a-.45*s,a-1.93*s,i*.94-.265,i*.94+.265,'#f3f4e6')}
 }
}
function leafy(){
 let cv=surface(208,242),c=cv.getContext('2d');
 path(c,[96,242,99,151,54,84,104,135,151,59,112,155,111,242],'#453630');
 path(c,[106,240,107,143,146,73,110,149,112,240],'#92653e');
 for(let i=0;i<2700;i++){
 let x=random()*2-1,y=random()*2-1,q=x*x+y*y+sin(x*9)*.06+cos(y*11)*.08;if(q>.89)continue;
 let a=Math.floor(clamp(.36+x*.18-y*.34+sin(x*11)*.11+sin(y*14+x*8)*.13+random()*.31,0,.999)*7);
 let b=2+random()*9;dot(c,104+96*x,84+77*y,b,b*.89,['#0b382c','#125036','#196133','#297b32','#549432','#79ac39','#a6c842'][a]);
 }
 return cv
}
const tree=leafLight(leafy());
const foliage=new Image();foliage.src="foliage.webp";
let fronds;
function vegetation(){
 if(fronds||!foliage.naturalWidth)return;
 fronds=[[0,644],[646,890]].map(([x,w])=>{
  let cut=surface(w,1024),c=cut.getContext('2d');c.drawImage(foliage,x,0,w,1024,0,0,w,1024);
  let sh=surface(w>>1,512),b=sh.getContext('2d');b.drawImage(cut,0,0,w>>1,512);
  b.globalCompositeOperation='source-in';rect(b,0,0,w>>1,512,'#0a1935');
  return [cut,sh]
 })
}
function canopyShade(){
 if(!fronds)return;
 for(let z=3*Math.floor((dist+55)/3);z>dist-behind+1;z-=3){
  let i=z/3+1;
  if(Math.abs(z-705)<6||!park(z)&&!coast(z)&&cross(z)&&z>10||i%(park(z)?2:5)!==0)continue;
  let palm=coast(z)||market(z)||i%3===0;
  let a=proj(park(z)?5.1+1.13*sin(i*15):5.99,0,z),b=a[2]*((palm?6.3:5.65)+sin(i*71)*.79),r=b*(palm?.33:.45);
  g.save();g.translate(a[0],a[1]);g.transform(.97,.062,1.06,-.28,0,0);g.globalAlpha=.32;
  g.drawImage(fronds[palm?0:1][1],-r,-b,2*r,b);g.restore()
 }
}
const windowWalls=walls;
function wall(x,z,w,h,id,side,walls=windowWalls){
 let depth=market(z)||z<39?5.96:9,farZ=z+depth,nearZ=z-depth,a=proj(x,0,nearZ),b=proj(x,0,farZ);
 if(side>0?Math.min(a[0],b[0])>W:Math.max(a[0],b[0])<0)return;
 let f=proj(x+w*side,0,nearZ),l=Math.min(f[0],a[0]),u=Math.abs(f[0]-a[0]);
 let iw=walls.naturalWidth/2,ih=walls.naturalHeight/2;
 if(nearZ>dist-behind+.8){
 if(iw)g.drawImage(walls,iw*(id%2)+5,ih*(id>>1)+5,iw-10,ih-10,l,a[1]-h*a[2],u,h*a[2]);
 else rect(g,l,a[1]-h*a[2],u,h*a[2],'#f8dabc');
 rect(g,l,a[1]-h*a[2],u,h*a[2],'#30375242');rect(g,l,a[1]-h*a[2],u,a[2]*.13,'#fff6db')
 }
 // Texture strips use a reciprocal depth interpolation along the street.
 let first=Math.max(nearZ,dist-behind+.65),p=proj(x,0,first);
 let count=Math.min(rasterScale<.66?42:92,Math.ceil(Math.abs(p[0]-b[0])*.24)+3);
 let id2=walls===windowWalls?(id+1)%4:id;
 for(let j=0;j<count;j++){
 let z0=first+(farZ-first)*j/count,z1=first+(farZ-first)*(j+1)/count;
 let p0=proj(x,0,z0),p1=proj(x,0,z1),left=Math.min(p0[0],p1[0]),width=Math.abs(p0[0]-p1[0])+1;
 if(left>W||left+width<0)continue;
 let k=side<0?(z0-nearZ)/(2*depth):(farZ-z1)/(2*depth);
 if(iw)g.drawImage(walls,iw*(id2%2)+4+k*(iw-8),ih*(id2>>1)+5,(iw-8)*(z1-z0)/(2*depth),ih-10,left,p0[1]-h*p0[2],width,h*p0[2]+1);
 else rect(g,left,p0[1]-h*p0[2],width,h*p0[2]+1,'#fadaaf')
 }
 if(side===1)path(g,[p[0],p[1],p[0],p[1]-h*p[2],b[0],b[1]-h*b[2],b[0],b[1]],'#1a235333');
}
function sign(c,stop){
 rect(c,-.042,-2.19,.084,2.19,'#475358');rect(c,0,-2.19,.026,2.19,'#eef5ed');
 if(stop){
 let pts=[];for(let i=0;i<8;i++)pts.push(.476*cos((i+.5)*PI/4),-2+.476*sin((i+.5)*PI/4));
 path(c,pts,'#d42028','#fff',.038);label(c,'قف',0,-2.13,.34,'#fff','Arab');label(c,'STOP',0,-1.88,.18)
 }else{
 rect(c,-.85,-2.46,1.7,.86,'#fff');rect(c,-.81,-2.42,1.62,.78,'#055ba2');label(c,'المنامة',0,-2.12,.32,'#fff','Arab');label(c,'MANAMA',0,-1.82,.19)
 }
}
function streetLight(c,s){
 c.save();c.scale(s,1);path(c,[-.045,0,-.045,-4.7,-1.1,-5.08,-1.1,-5.17,.055,-4.8,.072,0],'#63777f');
 rect(c,0,-4.75,.033,4.75,'#e5ecef');rect(c,-1.58,-5.19,.75,.15,'#495361');rect(c,-1.54,-5.07,.65,.07,'#fff9de');rect(c,-.12,-.52,.24,.52,'#596475');c.restore()
}
const motors=new Image();motors.src='motors.webp';
const paints=['#d8dace','#cf1524','#163687','#ed9d11'],sheets=[];
function motor(id){
 if(!motors.naturalWidth)return null;
 if(sheets[id])return sheets[id];
 let c=surface(1254,1254),p=c.getContext('2d');p.drawImage(motors,0,0);
 let data=p.getImageData(0,0,1254,1254),a=data.data;
 for(let y=0;y<1254;y++)for(let [l,r] of y<838?[[0,1254]]:[[0,621],[621,1254]]){
  let white=x=>{let j=(y*1254+x)*4;return a[j]>230&&a[j+1]>230&&a[j+2]>230};
  for(let x=l;x<r&&white(x);x++)a[(y*1254+x)*4+3]=0;
  for(let x=r-1;x>=l&&white(x);x--)a[(y*1254+x)*4+3]=0
 }
 for(let x=0;x<1254;x++){
  for(let y=408;y>329;y--){let j=(1254*y+x)*4;if(a[j]<200||a[j+1]<200||a[j+2]<200)break;a[j+3]=0}
  for(let y=1253;y>1194;y--){let j=(1254*y+x)*4;if(a[j]<200||a[j+1]<200||a[j+2]<200)break;a[j+3]=0}
 }
 if(id!==1)for(let i=0;i<a.length;i+=4){
  let v=a[i],k=a[i+1],b=a[i+2],d=v-Math.max(k,b);if(d<16)continue;
  if(id===2){a[i]=b;a[i+1]=k+d*.14;a[i+2]=v}
  if(id===0){a[i]=a[i+1]=v*.68+77;a[i+2]=v*.71+75}
  if(id===3){a[i]=v+31;a[i+1]=k+d*.66}
 }
 p.putImageData(data,0,0);
 sheets[id]=c;return c
}
function crossCar({x,z,id,dir}){
 let sheet=motor(id);if(!sheet)return;
 local(x,0,z,c=>{
 dot(c,0,.01,2.33,.16,'#10132877');c.scale(dir,1);
 c.drawImage(sheet,0,0,1254,409,-2.26,-1.46,4.52,1.48)
 })
}
const approaching=o=>o.car===1||o.car===2;
function vehicleZ(o,d=dist){return o.z+(approaching(o)?.52:-.18)*clamp(o.z-d,-6,38)}
function car(x,z,id,front=false){
 let a=proj(x,0,z-2.03),m=motor(id);
 if(!m||a[0]<-a[2]*2.1||a[0]>W+a[2]*2.1||z-2.03<=dist-behind+.2)return;
 let k=a[2],color=paints[id],s=x>camX?-1:1;
 let pt=(u,v,d)=>proj(x+u,v,z+d).slice(0,2),quad=(ps,col)=>path(g,ps.flat(),col);
 quad([pt(-1.13,0,-2.1),pt(1,0,-2.1),pt(1,0,2),pt(-1.13,0,2)],'#14141e99');
 shadow(a[0],a[1]-.048*k,1.33*k,k*.26,.78);
 let near=front?-1.14:-1.45,r0=front?-.48:-.94,r1=front?.94:.48;
 let side=(h,d)=>pt(s*(.938-h*.1),h*1.45,d);
 let n=Math.min(rasterScale<.66?52:120,Math.ceil(k*.72)+4);
 for(let i=n-1;i>=0;i--){
  let t=i/n,v=(i+1)/n,p=side(0,t*4.06-2.03),q=side(0,v*4.06-2.03),height=p[1]-side(1,t*4.06-2.03)[1];
  let u=front?1-v:t;
  g.save();g.translate(p[0],p[1]);g.scale(Math.sign(q[0]-p[0])*(front?-1:1)||1,1);
  g.drawImage(m,1254*u,0,1254/n,408,front?-Math.abs(q[0]-p[0]):0,-height,Math.abs(q[0]-p[0])+1.1,height);g.restore()
 }
 let edge=pt(-.95,.91,-2.03),lip=pt(.95,.91,-2.03);
 quad([edge,lip,pt(.91,.96,near),pt(-.91,.96,near)],grad(g,0,edge[1],0,pt(0,.96,near)[1],color,'#fff6f6',color,color));
 quad([pt(-.74,1.46,r0),pt(.74,1.46,r0),pt(.74,1.46,r1),pt(-.74,1.46,r1)],id===0?'#dc1e26':color);
 let l=pt(-.94,.95,near),r=pt(.94,.95,near),top=pt(0,1.46,r0);
 g.drawImage(m,front?27:653,842,front?564:578,137,l[0]-(r[0]-l[0])*.11,top[1],(r[0]-l[0])*1.22,l[1]-top[1]+1);
 g.drawImage(m,front?19:651,1020,front?576:585,234,edge[0],edge[1]-1,lip[0]-edge[0],a[1]-edge[1]+1);
 if(!front)for(let j of [-1,1])rect(g,a[0]+k*(j*.633-.24),a[1]-k*.824,k*.48,k*.18,'#ff2022');
 if(front&&options.bloom)for(let j of [-1,1])glow(g,a[0]+k*j*.633,a[1]-k*.744,.31*k,'#fffde8a6');
 if(k>24)label(g,'BH '+(8517+id*621),a[0],a[1]-k*(front?.327:.726),k*.092,'#19202c');
 if(id===0){cube(x,1.46,z,.53,.158,.24,'#ffcb22','#cc8010','#ffec94');local(x,1.54,z-.126,c=>label(c,'TAXI',0,0,.122,'#231e18'))}
}
function trailer(z){
 let x=17.8*smooth((z-dist-6.811)/26.36);
 streetBand(z-1.12,z+1.2,x-7.4,x+8.65,'#0c153b68');
 cube(x,1.21,z,14.3,2.04,2.13,'#1357b7','#051355','#437bd4');
 cube(x,1.13,z,14.3,.14,2.1,'#3b4550','#152541','#8498ac');
 cube(x-8,.35,z,2.16,2.47,2.04,'#1b5ac4','#102957','#437bd4');
 local(x,0,z-1.08,c=>{
 rect(c,-7.14,-3.24,14.28,2.02,grad(c,0,-3.24,0,-1.22,'#255fd2','#10379e','#002475'));
 for(let i=-7;i<7;i+=.22)rect(c,i,-3.19,.032,1.88,'#ffffff0c');
 for(let i=0;i<23;i++){
 let j=i*tau/23,dx=cos(j),dy=sin(j);
 path(c,[-3.82-.12*dy,-2.19+.11*dx,-3.82+dx*(i%2?2.5:2.35),-2.19+.96*dy,-3.82+.12*dy,-2.19-.11*dx],i%3?'#eb193d':'#e6f4fd')
 }
 c.save();c.translate(.4,-2.19);c.transform(1.37,0,-.17,1,0,0);label(c,'kinza',0,0,1.86);c.restore();
 for(let j=0;j<10;j++)rect(c,-7+j*1.51,-1.3,.4,.074,'#ffbe38');
 for(let y of [-3.25,-1.26])rect(c,-7.15,y,14.3,.058,'#c1cddd');
 for(let x of [-2.8,0,2.8])path(c,[x-.21,-1.7,x,-1.49,x+.21,-1.7],null,'#fff',.082);
 c.scale(-1,1);rect(c,6.92,-2.7,1.91,1,'#103257');path(c,[7,-2.64,8.76,-2.64,8.76,-2.48,7,-1.84],'#549dd4');
 rect(c,7,-1.49,.56,.102,'#182354');rect(c,6.9,-.98,2.11,.21,'#dae0f3');
 for(let j of [-6.53,-5.32,5.44,6.58,8.31]){
  dot(c,j,-.574,.576,.576,'#111725');dot(c,j,-.574,.376,.376,'#9ea8b7');dot(c,j,-.574,.27,.27,'#454961');dot(c,j,-.574,.143,.143,'#b9bdc0')
 }
 })
}
function neighborhood(t){
 ground();vegetation();avenues();
 let warm=grad(g,W*.17,hor,W*.84,H,'#ffdeb531','#ffecce24','#cbe0ff05','#10213d20');
 rect(g,0,hor,W,H-hor,warm);canopyShade();
 rect(g,0,hor,W,.22*H,grad(g,0,hor,0,hor+.22*H,'#c8e5f959','#d4eef610','#d4eef600'));
 for(let z=3*Math.floor((dist+(rasterScale<.66?69:104))/3);z>=dist-behind+.65;z-=3){
 if(z>941)continue;
 let ix=z/3;if(z===705)local(0,0,z,c=>gate(c,t));
 for(let s of [-1,1]){
 let i=ix+(s===1?1:0);
 if(crossStreet(z))continue;
 if(ix%4===0&&!park(z)&&!(coast(z)&&s===1)&&!(Math.abs(z-705)<12)&&!cross(z)){
 if(!crossStreet(z-5)&&!crossStreet(z+5)&&(ix%8===0||market(z)||z<39)){
 let x=(market(z)?7.55:10.16+sin(ix*11+s)*1.2)*s;
 wall(x,z,11,market(z)?6.8:5.46+cos(ix*3+s)*1.05,(Math.abs(Math.floor(ix/4)+s*3)+1)%4,s)
 }}
 if(Math.abs(z-705)<6)continue;
 if(!market(z)&&!coast(z)&&!park(z)&&!cross(z)&&!cross(z+2)&&ix%12<9){
 let X=7.28*s;
 for(let y of [.34,.7]){let a=proj(X,y,z),b=proj(X,y,z+3.08);path(g,[a[0],a[1],b[0],b[1]],null,'#eaece3',.136*a[2])}
 for(let j=0;j<3;j+=.5){let p=proj(X,0,z+j);rect(g,p[0],p[1]-p[2]*.89,p[2]*.169,.89*p[2],'#f9f9f4')}
 }
 if(coast(z)&&s===1){
 for(let j of [.42,.87]){let a=proj(6.62,j,z),b=proj(6.62,j,z+3);path(g,[a[0],a[1],b[0],b[1]],null,j>.6?'#fff':'#88a2b3',.063*a[2])}
 cube(6.62,0,z,.107,.93,.11,'#d8e1df','#547787','#fff')
 }
 let x=s*(park(z)?5.1+1.13*sin(i*15):5.99),a=proj(x,0,z);
 if(a[0]<-a[2]*3.5||a[0]>W+a[2]*3.5)continue;
 if(!park(z)&&!coast(z)&&cross(z)&&z>10)continue;
 if(park(z)&&ix%7===0)wall(s*8,z,11,5.2,i%2,s);
 if(park(z)&&i%2===0||!park(z)&&i%5===0){
 let isPalm=coast(z)||market(z)||i%3===0;
 let h=(isPalm?6.3:5.65)+sin(i*71)*.79,b=a[2]*h,r=b*(isPalm?.39:.43);
 if(fronds)r=b*(isPalm?.33:.45);
 shadow(a[0],a[1],r*.41,b*.027,.47);
 g.drawImage(fronds?fronds[isPalm?0:1][0]:isPalm?palm:tree,a[0]-r,a[1]-b,2*r,b);
 }else if(park(z)){
 if(i%4===1)local(4.75*s,0,z,c=>flag(c,t+ix,s));
 }else if(s===1&&z%60===0&&!coast(z))local(s*4.68,0,z,c=>sign(c,true));
 else if(i%9===2)local(s*5.24,0,z,c=>flag(c,t+ix,s));
 else if(i%7===1)local(s*4.65,0,z,c=>streetLight(c,s));
 else if(i%11===3)local(s*4.79,0,z,c=>sign(c,false));
 else if(i%12===4&&!market(z)&&!(coast(z)&&s>0))car(s*5.58,z,(Math.abs(Math.floor(ix/12))+s+3)%4);
 else if(i%6===3){
 cube(s*4.86,0,z,.58,.87,.55,'#256053','#154538','#347964');cube(s*4.86,.82,z,.64,.09,.6,'#153d3f','#183330','#1d564c')
 }
 }}
 if(options.bloom)glow(g,W*.84,H*.055,H*.36,'#fff0bd42');
}
