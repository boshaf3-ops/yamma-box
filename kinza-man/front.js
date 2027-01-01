'use strict';
// Title, main menu, hero select and route map. All of them sit on a live 3D street.
const Front=(()=>{
 const items=['start','freePlay','customize','guide','optionsItem','phone'];
 const tips={start:'٧ أدوار ضد الشركتين. أنقذ ربعك الستّة.',freePlay:'أي مشهد، وبأي بطل تختاره.',customize:'سبعة أبطال، لكل واحد ميزة.',guide:'الحركات والأزرار.',optionsItem:'الجرافيك والصوت والكاميرا.',phone:'امسح الرمز والعب بجوالك.'};
 if(!Scene3.ok){const d=document.createElement('div');d.id='no3d';d.innerHTML='<strong>المتصفح ما يدعم رسوم اللعبة</strong><span>حدّث المتصفح أو فعّل تسريع الرسوم (WebGL 2) وجرّب مرة ثانية.</span>';document.getElementById('game').append(d)}
 const born=performance.now();let stepNow='splash',at=0,t=0,world='',s=null,fadeIn=0,jumpAt=3,pose=0,poseT=0,swap=0,lastKey='';
 const night=()=>0;
 const use=(i,free)=>{ // free: an empty street without hazards
  const key=i+':'+free;if(world===key&&stage===chapters[i])return;world=key;stage=chapters[i];L=stage.len;
  if(free){course=[];loot=[];halls=[]}else coursePlan();
  s=blankState();s.demo=free;s.launch=1;s.speed=12;s.stride=5.3;s.hp=3;s.d=free?24:18;fadeIn=0
 };
 function paint(){
  $('menu').dataset.step=stepNow;$('press').hidden=stepNow!=='title';$('mainNav').hidden=stepNow!=='main';$('navTip').hidden=stepNow!=='main';$('record').hidden=stepNow!=='main';$('splash').hidden=stepNow!=='splash';
  items.forEach((id,i)=>$(id).classList.toggle('on',i===at));$('navTip').textContent=tips[items[at]]
 }
 function step(n){stepNow=n;t=0;paint()}
 function select(i,quiet){at=(i+items.length)%items.length;paint();if(!quiet)fx(520,690,.06,.035)}
 function go(){fx(420,1250,.2,.08);noise(.2,.12,4200);$(items[at]).click()}
 // Returns true when the key belonged to a menu.
 function key(code){
  if(dlg)return false;
  if(mode==='menu'){
   if(stepNow==='splash'){step('title');return true}
   if(stepNow==='title'){unlock();fx(300,1400,.3,.09);noise(.3,.16,3600);step('main');return true}
   if(code==='ArrowDown'||code==='KeyS')select(at+1);else if(code==='ArrowUp'||code==='KeyW')select(at-1);
   else if(code==='Enter'||code==='Space'||code==='KeyX')go();else if(code==='Escape')step('title');else return false;
   return true}
  if(mode==='garage'){
   if(code==='ArrowDown'||code==='ArrowUp'||code==='Space'){act((pose+(code==='ArrowUp'?3:1))%4);return true}
   if(code==='Enter'){$('choose').click();return true}}
  return false
 }
 function act(n){pose=n;poseT=0;document.querySelectorAll('#demo button').forEach((b,i)=>b.setAttribute('aria-pressed',i===n))}
 addEventListener('keydown',e=>{if(e.repeat&&mode!=='garage')return;if(['Tab','F5','F11'].includes(e.code)||e.metaKey||e.ctrlKey)return;if(key(e.code)){e.preventDefault();e.stopImmediatePropagation()}},true);
 $('menu').addEventListener('pointerdown',e=>{if(stepNow!=='main'&&!dlg)key('Enter')});
 items.forEach((id,i)=>$(id).addEventListener('pointerenter',()=>{if(at!==i)select(i,true)}));
 document.querySelectorAll('#demo button').forEach((b,i)=>b.onclick=()=>act(i));
 $('prevHero').onclick=()=>pick(skin-1+7);$('nextHero').onclick=()=>pick(skin+1);
 const ratio=()=>innerWidth/innerHeight;
 function runDemo(dt){
  s.d+=11.5*dt;if(s.d>L-120)s.d=24;s.phase+=Math.PI*dt*3.5*(s.j>0?.3:1);
  if(s.j>0||s.vy>0){s.vy-=19.4*dt;s.j+=s.vy*dt;if(s.j<=0){s.j=s.vy=0;s.landing=.23;s.phase=s.lead===1?0:PI}}
  s.landing=Math.max(0,s.landing-dt);
  if(t>jumpAt){jumpAt=t+3.4+Math.random()*2;s.vy=8.5;s.j=.02;s.lead=sin(s.phase)>0?-1:1}
  s.x=.5*sin(t*.5);s.cameraX=s.x;s.lean=.25*cos(t*.5)
 }
 // Six seconds per shot. Hero stays clear of the menu column on the right.
 const shots=[
  (z,x,u,p)=>({eye:[x+1.9-u*.7,.85+.3*u,z-4.7],look:p?[x,.7,z]:[x-1.15,1.2,z],fov:.86,back:1}),
  (z,x,u,p)=>({eye:[x-4.3,1.15,z+.9-1.4*u],look:p?[x,.8,z]:[x,1.15,z+1.35],fov:.84}),
  (z,x,u,p)=>({eye:[x+.9-1.5*u,.75,z+3.5],look:p?[x,.9,z-2]:[x+1.25,1.45,z-2],fov:.98}),
  (z,x,u,p)=>({eye:[3.6-1.4*u,5.6-u*1.4,z+8],look:p?[x,.4,z-3]:[x+2.2,1.3,z-4],fov:.9})
 ];
 function title(dt){
  use(0,true);skin=chosen;runDemo(dt);
  const len=6.5,i=Math.floor(t/len)%4,u=(t%len)/len,p=ratio()<1,c=shots[i](-s.d,s.x,u,p),b=Math.min(1,(t%len)/.35,(len-t%len)/.25);
  if(p){const k=1.5;c.eye=c.eye.map((v,j)=>c.look[j]+(v-c.look[j])*k);c.look[1]-=.35}
  Scene3.frame(s,{still:1,cam:c,lo:c.back?s.d-120:s.d-16,hi:c.back?s.d+14:s.d+250,sc:c.back?s.d-12:s.d+15,fade:Math.min(fadeIn,.25+.75*smooth(b)),blur:.02})
 }
 function heroes(dt){
  use(0,true);s.d=432;s.demo=false;poseT+=dt;swap+=dt;const z=-s.d,p=ratio()<1,tall=p?1.5:1;
  const u=poseT%1.5/1.5,T=poseT%2.3,o={phase:now*2,cue:{idle:1},yaw:.16*sin(now*.7)+spin};let y=0;
  if(pose===1)Object.assign(o,{phase:poseT*11.5,run:1,cue:{},stride:5.3,yaw:-.75+spin});
  if(pose===2){const q=clamp((T-.35)/.9),h=4*1.55*q*(1-q);y=h;o.cue={spin:-tau*smooth((q-.06)/.86),tuck:sin(PI*clamp((q-.04)/.9))**.6};if(q<=0||q>=1)o.cue={idle:1};o.air=q;o.jump=h?.25:0;o.land=T>1.25&&T<1.5?sin(PI*(T-1.25)/.25):0;o.yaw=-.9+spin}
  if(pose===3){const q=clamp(T/1.5),d=smooth(q/.14)*smooth((1-q)/.16);Object.assign(o,{slide:d,run:1-d,phase:1.2+(T>1.5?T*11:0),progress:q,cue:{},yaw:-1.1+spin})}
  const pop=smooth(swap/.25),list=[[skin,p?0:.0,z,{...o,y:y+.3*sin(PI*pop)*(1-pop)}]];
  for(const [q,x] of [[-1,1.75],[1,-1.75]])list.push([(skin+q+7)%7,x*(p?.8:1),z+1.9,{phase:now*1.7+q,cue:{idle:1},yaw:.25*q}]);
  const cx=p?0:-.95;
  Scene3.podium(skin,null,{cast:list,sky:0,d:s.d,sr:16,fade:fadeIn,eye:[cx*.55,1.32,z-4.35*(p?1.72:1)],look:[cx,p?.1:.98,z],fov:.72,lo:s.d-130,hi:s.d+10,theme:{},
   props:(P,spark)=>{spark(0,.03,z,1.25,[...lin(skins[skin][6])],.55+.1*sin(now*3),-1,0,1,1);spark(0,.04,z,.5+.9*clamp(swap/.5),[1,1,1],.8*(1-clamp(swap/.5)),2,0,1,1);for(const [,x,q] of list)spark(x,.035,q,.6,[0,0,0],.5,0,0,1,1)}})
 }
 function route(dt){
  use(selection,false);
  const u=t*9,p=ratio()<1,span=L-90,d=20+(u%span),k=sin(t*.23),z=-d,b=Math.min(1,(u%span)/9);s.d=d;
  for(const o of course)if(KIT[o.type]?.wake&&!o.woke&&o.z-d<KIT[o.type].wake*9){o.woke=1;o.t=0;o.tta=KIT[o.type].wake}else if(o.woke)o.t+=dt;
  Scene3.frame(s,{still:1,noHero:1,cam:{eye:[1.5*k,2.9+.5*sin(t*.31),z],look:[p?0:.5*k-1.9,p?-.6:1.7,z-8],fov:1},lo:d-6,hi:d+250,sc:d+22,fade:Math.min(fadeIn,smooth(b)),blur:0,fly:1})
 }
 function frame(dt){
  t+=dt;if(!Scene3.ok)return;if(!Scene3.ready())return;fadeIn=Math.min(1,fadeIn+dt*2.4);dt=Math.min(dt,.05);
  if(mode==='menu'){if(stepNow==='splash'&&performance.now()-born>2600)step('title');title(dt)}
  else if(mode==='garage')heroes(dt);else if(mode==='map')route(dt)
 }
 paint();
 return {frame,key,act,step,
  entered(m){world=m==='map'?'':world;fadeIn=0;if(m==='garage'){act(0)}if(m==='menu'&&stepNow!=='splash')step('main')},
  swapped(){swap=0},stageChanged(){t=0;fadeIn=0},
  pad(i){const k={0:'Enter',1:'Escape',9:'Enter',12:'ArrowUp',13:'ArrowDown',14:'ArrowLeft',15:'ArrowRight'}[i];if(k)key(k)}}
})();
