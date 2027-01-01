'use strict';
function gulfScenery(t){
 const id=stage.skyID,n=zone(dist),night=id===3||id===7,sea=['bridge','port','coast'].includes(n),sand=id===2||id===6;
 const skyH=hor*1.21,skyW=Math.max(W*1.035,skyH*3.55);
 rect(g,0,0,W,H,grad(g,0,0,0,H,night?'#493675':'#5cb7e7',sand?'#cd9668':'#f9d8a9',sand?'#f8c26c':'#4894a5'));
 g.save();g.translate((W-skyW)*.5-clamp(curveVal*.05,-.014,.014)*W,0);sceneImage(g,id,skyW,skyH);g.restore();
 if(sea){
 rect(g,0,hor*1.04,W,H,grad(g,0,hor,0,H,night?'#243a70':'#448b9e',night?'#122053':'#4fd0d6',night?'#133065':'#1760a3'));
 for(let j=0;j<130;j++){
 let r=(j*.713)%1,y=hor*1.04+H*.47*r*r;
 rect(g,W*((j*.6181+.008*sin(t+j))%1),y,W*(.003+.021*r),1+r,j%3?'#a5edfb4a':'#ffffbf6a')
 }
 }
 ground();vegetation();avenues();
 if(night)rect(g,0,hor,W,H-hor,grad(g,0,hor,0,H,'#23235999','#080e3db5','#3d25547a'));
 else if(sand)rect(g,0,hor,W,H-hor,'#ff863d38');
 else rect(g,0,hor,W,H-hor,'#fff0ae12');
 for(let z=Math.ceil((dist+104)/4)*4;z>dist-behind+.8;z-=4){
 let m=zone(z),i=z/4;
 if(!stage.boss&&z>L+3)continue;if(atDelivery(z))continue;
 let inside=['under','tunnel','souk','cave'].includes(m),city=['banks','metro','kuwait'].includes(m);
 if(m==='pitch'&&i%4===0){
  streetBand(z,z+.15,-7,7,'#ffffefdc');
  if(i%8===0){cube(-4.85,0,z,.12,3.3,.12,'white','#a7bac8','white');cube(4.85,0,z,.12,3.3,.12,'white','#a7bac8','white');cube(0,3.18,z,9.8,.14,.13,'white','#a7bac8','white')}
 }
 if(m==='kuwait'&&i%35===8)local(-9,0,z,c=>kuwaitTower(c,i));
 if(stage.i===6&&z===496)local(8,0,z,liberation);
 if(m==='banks'&&i%32===8)local(10,0,z,c=>c.drawImage(spires[1],-6,-20,15,20));
 for(let side of [-1,1]){
 let a=i+(side===1?2:0),p=proj(side*5,0,z);
 if(city&&a%5===0&&!atDelivery(z,15)){
  let h=13+Math.abs(sin(i+side))*23;
  wall(side*(8+2*sin(i)),z,10,h,2,side,art.tiles);
  if(night)cube(side*7.9,0,z,.16,h,.14,'#ffeccd','#34a3ff','#fff');
  if(a%10===0)local(side*7.4,3.8,z,c=>{rect(c,-1.64,-.84,3.28,.92,'#063865');label(c,stage.i===1?'بنك الخليج':stage.country,0,-.35,.49,'#e8faff','Arab')})
 }
 if((m==='home'||m==='oasis')&&a%5===0)wall(side*7,z,13,5.8+(i%3),i%4,side);
 if(['rock','sand','cave','pitch','souk'].includes(m)&&i%4===0){
 let id=m==='pitch'?3:m==='souk'?0:1;
 if(m!=='sand'||a%8===0)wall(side*(m==='souk'?5.1:m==='pitch'?9:m==='sand'?15:6.3),z,15,m==='souk'?6:m==='pitch'?9:m==='cave'?7:m==='sand'?3:7+4*sin(i),id,side,art.tiles)
 }
 if(['bridge','port','coast'].includes(m)){
  for(let h of [.22,.83]){
   let a=proj(4.94*side,h,z),b=proj(4.94*side,h,z+4.1);
   path(g,[a[0],a[1],b[0],b[1]],null,h>.4?'#e6eaea':'#aab9ca',.12*a[2])
  }
  cube(4.94*side,0,z,.116,.91,.14,'#dbeaf0','#596078','#fff');
  if(m==='port'&&side<0&&i%4===0)wall(-6,z,12,7,2,side,art.tiles)
 }
 if((m==='tunnel'||m==='under')){
  cube(side*5.55,0,z,1.6,6,4.04,'#233247','#384355','#4b5665');
  cube(side*4.71,1,z,.12,.144,4,side>0?'#ffb84c':'#6afffd','#7bdbff','white');
 }
 if(!inside&&m!=='pitch'){
 if(a%5===1&&m!=='sand'){
 local(side*4.72,0,z,c=>{streetLight(c,side);if(night)glow(c,-1.26*side,-5,.91,'#ffcd8cf0')})
 }else if((a%3===0||m==='lawn')&&!['bridge','sand','rock'].includes(m)){
 let r=p[2]*(m==='lawn'?2.3:1.83);g.drawImage(fronds?fronds[a%2][0]:palm,p[0]-r,p[1]-r*2.83,2*r,r*2.83)
 }else if(a%4===1&&sand){
 local(5*side,0,z,c=>{for(let j=0;j<16;j++)path(c,[0,0,.43*cos(j),-.5*Math.abs(sin(j*7)),.08,0],j%2?'#677530':'#b3a644')})
 }
 }
 }
 if(inside){
 let h=m==='souk'?5.8:5.3;
 const A=proj(-6,h,z),B=proj(6,h,z),C=proj(6,h,z+4.1),D=proj(-6,h,z+4.1);
 path(g,[...A.slice(0,2),...B.slice(0,2),...C.slice(0,2),...D.slice(0,2)],m==='souk'?'#5b371d':m==='cave'?'#372c25':'#172138');
 cube(0,h-.36,z,12,.39,.39,m==='souk'?'#754526':'#353b4c','#26232c','#10172c');
 local(0,h-.44,z,c=>{
 for(let x of [-3.1,3.1]){
 rect(c,x-.48,-.06,.96,.11,m==='under'?'#7afbff':'#ffdc8f');
 glow(c,x,0,1.27,m==='under'?'#44ffff8c':'#ffce7270')
 }
 if(m==='souk')for(let j=-3;j<=3;j++){rect(c,j,0,.024,.47,'#101526');dot(c,j,.52,.112,.2,'#ffdd76');glow(c,j,.54,.48,'#ffd261ab')}
 });
 streetBand(z,z+4.1,-5,5,m==='souk'?'#8a411938':'#091a415c')
 }
 if(!stage.boss&&!inside&&i%33===9&&z<L-40&&m!=='pitch'){
 for(let s of [-1,1])cube(s*4.67,0,z,.12,6,.18,'#abbac0','#444b62','white');
 local(0,4.68,z,c=>{
 rect(c,-4.77,-1.5,9.54,1.55,'#fff');rect(c,-4.7,-1.43,9.4,1.4,stage.i===2?'#00785a':'#085091');
 label(c,stage.title,0,-.81,.77,'white','Arab');label(c,'↑',3.65,-.7,.9,'white','Arial')
 })
 }
 }
 if(night)rect(g,0,0,W,H,grad(g,0,0,0,H,'#240b4247','#08002712','#03031b35'));
 if(n==='cave'||n==='under'||n==='tunnel')rect(g,0,0,W,H,'#00103235');
}
function kuwaitTower(c,i){
 for(let k=0;k<3;k++){
 let x=k*2.93,h=[18,25,13][k];
 path(c,[x-.59,0,x,-h,x+.6,0],'#f6eee0');
 if(k<2)for(let j=0;j<=k;j++){
 let y=-h*(.54+j*.19),r=j?.91:1.57;
 dot(c,x,y,r,r,grad(c,x-r,0,x+r,0,'#0b2742','#4ac7ce','#17638d','#07365a'));
 rect(c,x-r,y-.19,r*2,.33,'#f1ece7')
 }
 }
}
function magnet(o,s){
 if(skin!==2||!s.power)return o;
 let f=smooth(1-Math.abs(o.z-s.d)/7);return {...o,x:mix(o.x,s.x,f),y:mix(o.y,s.j+1,f)}
}
function gear(c,s,p,b){
 const [x,y,k]=p;
 c.save();c.translate(x,y);c.scale(k,k);
 if(s.ride)bike(c,s);
 if(s.slow>0){
 c.save();c.translate(0,-.86);c.rotate(sin(now*17)*.26);
 path(c,[-.32,-.36,.32,-.36,.37,.34,-.37,.34],grad(c,-.36,0,.35,0,'#244739','#60cf87','#115747'));
 for(let a=-.27;a<.33;a+=.09)rect(c,a,-.27,.019,.52,'#1129195a');
 rect(c,-.39,.24,.78,.07,'#04362c');c.restore()
 }
 if(s.power>0||s.switch){
 let hue=color(skin);c.lineWidth=.027;c.strokeStyle=skin===0?'#6bffff':hue;
 if(!skin){dot(c,0,0,.81,1.14,'#64fff431');c.stroke()}
 for(let j=0;j<13;j++){let a=tau*j/13+now*4;glow(c,.77*cos(a),sin(a),.128,hue+'d9')}
 if(skin===6){for(let a of [-.18,.18])path(c,[a-.14,.5,a,1.95+sin(now*46)*.17,a+.15,.52],grad(c,0,.52,0,1.9,'#fff','#cdff2788','#b8ff0000'))}
 }
 c.restore()
}
function risk(o,s){
 let gap=o.z-s.d,u=clamp(gap/21),x=o.x,z=o.z,y=0;
 if(o.type==='wood'||o.type==='bag'){
 let tx=Math.sign(x)*3.32;
 if(gap<27&&gap>-1){
 let tz=z+1.9+11*(1-u);
 local(tx,0,tz,c=>machine(c,'truck',now,.51));
 x=mix(x,tx,u);y=1.8*u+sin(PI*u)*1.45
 }
 }else if(o.type==='bike')x+=sin(u*3.7)*1.09;
 let b=proj(x,0,z);shadow(b[0],b[1],b[2]*.75,b[2]*.18,.57);
 local(x,y,z,c=>{
 if(o.type==='bike'){
 dot(c,0,-.34,.18,.35,'#121524');rect(c,-.085,-.94,.17,.68,'#d6dce3');
 path(c,[-.35,-1.06,0,-.59,.35,-1.06,0,-1.28],'#cf223a');
 dot(c,0,-1.48,.26,.25,'#030c23');rect(c,-.2,-1.57,.4,.13,'#6a9ba6');
 rect(c,-.61,-1.14,1.22,.07,'#091735');glow(c,0,-.98,.42,'#ffffdc');dot(c,0,-.98,.13,.11,'#fff');
 }else if(o.type==='bin'){
 c.translate(0,-1.34-3.7*u);c.rotate(u*5);path(c,[-.44,-.69,.44,-.69,.53,.29,-.53,.29],grad(c,-.5,0,.5,0,'#004e3b','#60c582','#134027'));rect(c,-.55,.22,1.1,.14,'#13362c')
 }else if(o.type==='bag'){
 c.rotate(u*7);for(let a of [-.28,.22]){dot(c,a,-.36,.39,.42,grad(c,-.4,-.64,.4,-.16,'#10121f','#575164','#101522'));path(c,[a,-.68,a-.14,-.95,a+.14,-.97],'#202734')}
 }else for(let j=0;j<3;j++){
 c.save();c.translate(0,-.12-j*.195);c.rotate(sin(j*50)*.17+u*3);rect(c,-.75,-.089,1.5,.185,'#783d1b');rect(c,-.75,-.089,1.5,.069,'#fbc47d');c.restore()
 }
 })
}
const flavorCans={};
function rewardTin(){
 if(!stage.rescue)return tin(0);
 let k=sceneFriend();if(flavorCans[k])return flavorCans[k];
 let cv=surface(260,450),c=cv.getContext('2d');
 c.drawImage(tin(0),0,0,260,450);
 let im=c.getImageData(0,0,260,450),d=im.data,base=rgb(skins[k][6]);
 for(let i=0;i<d.length;i+=4){
  let b=d[i+2],a=Math.max(0,b-d[i]);
  if(a>8)for(let j=0;j<3;j++)d[i+j]=Math.min(255,b-a+base[j]*a/225)
 }
 c.putImageData(im,0,0);flavorCans[k]=cv;return cv
}

function liberation(c){
 path(c,[-1.41,0,-.38,-19,.38,-19,1.41,0],'#cfac89');
 rect(c,-.088,-28,.176,10,'#eddab6');
 for(let j=0;j<6;j++){
  let r=j<3?2.3-j*.26:1.03;
  dot(c,0,-16-j*.68,r,.49,grad(c,-r,0,r,0,'#482834','#fbb081','#414457'));
  rect(c,-r,-16.23-j*.68,2*r,.13,'#efddc7')
 }
 glow(c,0,-28,.74,'#ff4262')
}
function houseRun(d){
 for(let z=362;z>=326;z-=4){
 if(z<d-behind+.8)break;
 for(let side of [-1,1]){
 if((z-326)%12===0)wall(5.85*side,z,8,5.61,0,side);
 cube(side*4.81,0,z,.35,5,.4,'#e9c997','#905735','#fff');
 }
 cube(0,4.35,z,11,.42,4.12,'#ad7247','#674129','#f9dda5');
 streetBand(z-2,z+2,-4.63,4.63,'#a05238');streetBand(z-1.9,z+1.9,-4.4,4.4,'#b97852');
 for(let s of [-1,1])streetBand(z-2,z+2,s*3.8,s*4.09,'#f0b55d');
 local(0,4.36,z,c=>{rect(c,-.033,0,.066,.51,'#301c21');dot(c,0,.53,.16,.22,'#fff5a6');glow(c,0,.52,.66,'#ffc1429e')})
 }
}
