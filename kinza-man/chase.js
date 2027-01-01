'use strict';
const reports={
 can:'رصدتهم عند البرج. بيمرّون تحت الإعلان!',
 drone:'وصلوا الكورنيش. قاعد أتتبّعهم من فوق.',
 ice:'الإشارة رجعت! طلعوا من سوق مطرح.',
 truck:'شايفهم عند مخرج المباركية. لحّق عليهم!',
 engine:'رجعوا الرياض وكلّهم معاهم… الخطة الأخيرة!'
};
const captions={
 can:'بفكّ السلاسل… خلّهم يتفادون هالعلبة!',
 truck:'بسدّ المخرج بالشاحنة. نزّل الحمولة!',
 drone:'بطلّع السرب. وجّه الدرونات عليهم!',
 ice:'بشغّل الماكينة. ما بيطلعون من الوادي!',
 engine:'بشغّل المحرّكين. هالمرّة أنا وياك!'
};
function say(str){if(storyPlayer.active())return;show('caption',!!str);if($('caption').textContent!==str)$('caption').textContent=str}
function machine(c,type,t,k=1){
 c.save();c.scale(k,k);
 if(type!=='can'&&art.machines.naturalWidth){
 let ix=['engine','truck','ice','drone'].indexOf(type);
 let sprite=(x,y,w,h)=>c.drawImage(art.machines,(ix%2)*627+2,(ix>>1)*627+2,623,623,x,y,w,h);
 if(ix===3){
  for(let j=-1;j<=1;j++){
   let r=j?2.45:3.6,x=2.83*j+.38*sin(t*2+j),y=-3.29+.29*Math.abs(j)+.26*cos(t*5+j);
   sprite(x-r/2,y-r/2,r,r);glow(c,x,y,.44+.05*sin(t*13),'#ff1422cc')
  }
 }else{
  let w=[5.82,4.74,4.26][ix],h=w*.94;
  sprite(-w*.5,-h+sin(31*t)*.025,w,h);
  if(ix===0){
   for(let side of [-1,1]){
    let x=w*side*.128,y=-h*.497;
    glow(c,x,y,.62+.16*sin(t*23),side>0?'#ff143759':'#29ceff58');
    for(let j=0;j<8;j++)dot(c,x+.43*sin(t*11+j*PI/4),y+.43*cos(t*11+j*PI/4),.05,.05,'#ffe8c47c')
   }
  }
  if(ix===1)for(let j of [-1,1])glow(c,j*1.1,-h*.81,.62,Math.sin(t*10)*j>0?'#ff7700ee':'#ffca5777')
 }
 c.restore();return
 }
 const metal=grad(c,-2,0,2,0,'#303349','#f7fcff','#728590','#fff','#3b5064');
 if(type==='can'){
 c.translate(0,-2.08);c.rotate(-.06*sin(t*3));
 rect(c,-3.24,-2.05,6.48,4.1,grad(c,0,-2.05,0,2.06,'#07142c','#2865ec','#62caff','#0752c3','#00134c','#071020'));
 for(let s of [-1,1]){
  rect(c,3.22*s-.104,-2.045,.208,4.09,metal);dot(c,s*3.28,0,.22,2.05,metal);
  dot(c,s*3.31,0,.147,1.83,'#37465e')
 }
 c.save();c.beginPath();c.rect(-3,-2.04,6,4.08);c.clip();
 for(let j=0;j<24;j++){
  let a=t*6+j*tau/24;if(cos(a)<0)continue;
  let y=2.04*sin(a);rect(c,-3,y,6,.034*cos(a),'#bbfaff36')
 }
 for(let i=0;i<3;i++){
  let x=-2.58+.23*i;for(let j=0;j<65;j++){
   let a=(j/64-.5)*PI,y=2.05*sin(a);
   rect(c,x+.38*sin(a+t*6),y,.18,.106,['#e02b3b','#fff','#228cfa'][i])
  }
 }
 rect(c,-3,-2.05,6,4.1,grad(c,0,-2.04,0,2.04,'#01113d96','#fff5','#fff0','#00174180'));
 c.restore()
 }else if(type==='drone'){
 for(let j=-1;j<=1;j++){
 c.save();c.translate(j*2.85,-3.37+sin(t*4+j)*.41+.62*Math.abs(j));c.rotate(sin(t*4+j)*.16);
 c.scale(j?.72:1,j?.72:1);
 for(let side of [-1,1]){
 path(c,[0,.14,side*1.43,-.34,side*1.25,-.5,0,-.17],'#1c293c','#8196ab',.062);
 dot(c,side*1.36,-.58,.91,.18,'#99d6ff6a');rect(c,side*1.36-.82*cos(t*70),-.63,1.64*cos(t*70),.062,'#60f6ff')
 }
 dot(c,0,0,.83,.5,metal);dot(c,0,0,.63,.39,'#020c1f');glow(c,0,.09,.82,'#ff0000');dot(c,0,.09,.165,.166,'#ffdfdd');c.restore()
 }
 }else{
 let boss=type==='engine',ice=type==='ice',w=boss?2.88:ice?1.76:2.24,h=boss?5.05:4.34;
 for(let side of [-1,1]){
 let x=side*(w-.42);
 rect(c,x-.45,-1.55,.9,1.55,'#081225');
 for(let j=0;j<8;j++)rect(c,x-.42,-1.45+(j+t*24)%8*.17,.84,.055,'#444651')
 }
 c.translate(0,.036*cos(t*24));
 rect(c,-w,-h,w*2,h-.62,grad(c,-w,0,w,0,'#111628','#393c50','#091225','#030619','#657081'));
 rect(c,-w+.2,-h+.18,2*w-.4,h-.99,'#090f1c');
 rect(c,-w+.3,-h+.34,2*w-.6,1.63,grad(c,0,-h,0,-h+2,'#83dfff','#07385b','#080e19'));
 for(let side of [-1,1]){
 let col=side<0&&boss||ice?'#25d9ff':'#ff2c39';
 rect(c,side*(w-.22)-.06,-h+.19,.12,h-.88,col);
 rect(c,side*(w-.72)-.38,-1.48,.76,.32,col);glow(c,side*(w-.72),-1.36,.98,col+'a3');
 if(boss||!ice&&side===1){
 let x=side*w*.43;
 dot(c,x,-h+1.36,.35,.41,'#020418');
 rect(c,x-.32,-h+1.3,.64,.065,col);glow(c,x,-h+1.32,.38,col+'6a');
 path(c,[x-.7,-h+1.99,x-.52,-h+1.68,x+.52,-h+1.68,x+.7,-h+1.99],'#161928',col,.027)
 }
 }
 if(ice){for(let i=0;i<5;i++)for(let j=0;j<4;j++){
 rect(c,-1.31+i*.54,-3.84+j*.56,.36,.48,grad(c,-1.31+i*.54,0,-.95+i*.54,0,'#124497','#85dcff','#051d5c'))
 }}else if(boss){
 for(let side of [-1,1]){
 c.save();c.translate(side*1.21,-1.95);c.rotate(t*side*7);dot(c,0,0,1,1,metal);dot(c,0,0,.92,.92,'#060e20');
 let hue=side===1?'#ff2341':'#26cdff';
 for(let j=0;j<12;j++){c.rotate(PI/6);path(c,[0,0,.22,-.77,-.12,-.85],hue)}
 dot(c,0,0,.37,.37,'#10131d');glow(c,0,0,.63,hue);dot(c,0,0,.14,.14,'white');c.restore()
 }
 }else for(let j=0;j<6;j++)rect(c,-1.02,-2.14+j*.2,2.04,.08,metal);
 rect(c,-w-.1,-.9,w*2+.2,.36,metal);
 for(let j=-w;j<w-.1;j+=.39)path(c,[j,-.56,j+.19,-.56,j+.36,-.89,j+.17,-.89],'#171c2d')
 }
 c.restore()
}
function pursuitObstacle(c,o,s){
 if(o.kind==='pit')return;
 let gap=o.z-s.d,sec=gap/Math.max(8,s.speed),dodge=o.kind==='block',x=o.x;
 let z=dist-gap,shooter=stage.boss==='drone'||stage.boss==='ice'||stage.boss==='truck'||stage.boss==='engine';
 if(shooter&&sec>0&&sec<1.45){
 let u=clamp((sec-.2)/1.24),q=proj(x*(1-u),.47+2.68*u+2.3*sin(u*PI),dist+s.gap*u-1.05*(1-u));
 c.save();c.translate(q[0],q[1]);c.scale(q[2],q[2]);c.rotate(9*u);
 rect(c,-.31,-.33,.62,.66,stage.boss==='ice'?'#9bfcff':stage.boss==='truck'?'#ff9432':'#ff2644');glow(c,0,0,.62,'#ffddae9c');c.restore()
 }
 if(Math.abs(gap)>behind-1.3||gap< -5)return;
 let a=proj(x,0,z),w=a[2]*o.w;
 c.save();c.globalAlpha*=smooth((gap+5)/3);
 if(gap>.03)c.globalAlpha*=.76;
 c.translate(a[0],a[1]);c.scale(a[2],a[2]);
 let h=dodge?1.57:.59,base=stage.boss==='ice'?'#04bbe4':dodge?'#bc1334':'#f39722';
 rect(c,-o.w/2,-h,o.w,h,grad(c,0,-h,0,0,base,'#190e1e'));
 for(let x=-o.w/2;x<o.w/2-.25;x+=.51)path(c,[x,0,x+.24,0,x+.47,-h,x+.22,-h],stage.boss==='ice'?'#cdfffe':'#ffdb97');
 rect(c,-o.w/2,-h,o.w,.07,'#fff');c.restore()
}
function chase(s){
 const t=0,boss=stage.boss,final=boss==='engine',bend=0,crash=false;
 dist=L+61-s.d;mid=W*.5;hor=H*.285;focal=H*(W/H<1?.82:.97);behind=7.4;camY=3.53;camX=s.x*.84;
 curveVal=(trackX(dist+8)-trackX(dist))/8;
 g=bg;gulfScenery(now);drawGaps();
 let [xx,yy,kk]=proj(.25*sin(now*3)+s.x*.39,0,dist+s.gap);
 shadow(xx,yy,kk*3.82,kk*.39,.84);
 g.save();g.translate(xx,yy-(boss==='can'?kk*1.35*Math.abs(sin(PI*(s.beat||0)/1.37)):0));g.scale(kk,kk);machine(g,boss,now);g.restore();
 let px=s.x+bend*Math.min(3.1,W/H*2),p=proj(px,s.j+1,dist),b=proj(px,0,dist);
 let next=course.find(o=>!o.used&&o.z>s.d-.1);
 for(let o of course)if(!o.crashed&&o.z<s.d-.02&&o.z>s.d-6)pursuitObstacle(g,o,s);
 for(let o of loot)if(!o.used&&Math.abs(o.z-s.d)<4&&Math.abs(o.z-s.d)>.42){
 let q=magnet(o,s);pickup({...q,z:dist+s.d-o.z,y:.26},now)
 }
 if(s.crash){backdrop(s);downPose(s,p,b,true);show('prompt',false);g=bg;ui();return}
 if(s.fall){backdrop(s);fallingActor(s);show('prompt',false);g=bg;ui();return}
 shadow(b[0],b[1],b[2]*.58,b[2]*.12,.55);backdrop(s);
 runner.render(display,skin,p[0],p[1],p[2],s.phase+8.5*t,mode==='countdown'||crash?0:1,clamp(s.j*1.38),s.duck,-s.lean*.78,PI+s.heading*.4+bend*1.18,.16,-1,s.hit,0,s.vy/8,s.stride||5,0,1-s.slide/GLIDE,b[1],false,-1,{lead:s.lead,fly:skin===6&&s.power>0});
 gear(display,s,p,b);
 if(next){
 let gap=next.z-s.d,sec=gap/Math.max(7,s.speed),danger=next.kind==='block';
 if(sec<1.82&&sec>0){
 let x1=next.x>0?.35:0,x2=next.x>0?1:.65;
 let u=clamp(1-sec/1.82);
 let y=H*(.968-u*.201);
 if(danger){
 let x=next.x>0?W*.35:0;
 rect(g,x,0,W*.65,H,grad(g,0,H*.28,0,H,'#fb133000','#ff132c80'));
 }else{x1=.23;x2=.77}
 rect(g,W*x1,y,(x2-x1)*W,.013*H,danger?'#fd2850':'#ffdd74');
 let urgent=sec<.62;$('prompt').textContent=danger?(next.x>0?'روح يسار!  ←':'→  روح يمين!'):urgent?'×  اقفز الحين!':'استعد للقفز';
 $('prompt').style.background=urgent?'#bd1437':'#031744e0';show('prompt',true)
 }else show('prompt',false)
 if(gap>-.02)pursuitObstacle(g,next,s)
 }else show('prompt',false);
 if(next?.kind==='pit')dangerSign(s);
 if(final&&mode==='run'){
 const w=Math.min(290,W*.42,H*.36),y=H*(W/H<1?.219:.133);
 for(let i=0;i<7;i++){
 let x=W/2+w*((i+.5)/7-.5);
 dot(g,x,y,w*.051,w*.051,i===s.leg?'#fff':'#0008');
 dot(g,x,y,w*.039,w*.039,i<s.leg?'#162937':color(order[i]));
 if(i<s.leg)label(g,'✓',x,y,w*.059,'#9fffe9','Arial')
 }
 }
 if(s.switch>.05){glow(g,p[0],p[1],p[2]*1.85,color(skin)+'78');label(g,skins[skin][0]+'  ·  '+powers[skin],W*.5,H*.245,H*.042,'#fff','Arab')}
 if(mode==='countdown')label(g,String(Math.ceil(s.wait/.62)),W*.77,H*.37,H*.118);

 $('flash').style.opacity=s.hit;
 display.drawImage(foreLayer,0,0,W,H);g=bg;ui()
}
