'use strict';
// Composes each 3D frame: camera, runner, hazards, pickups, effects.
const Scene3=(()=>{
 if(!G3.ok)return {ready:()=>false,ok:false,hide(){}};
 const P=G3.put,spark=G3.spark,rot=(x,y,z,a,b,c,s=1)=>scl(bone(unit,x,y,z,a,b,c),s);
 let loaded=false,shown=false,mx=1,T=0,cam=null;
 const need=[walls,art.tiles,art.atlas,art.gulf,concepts[0]];
 function ready(){
  if(loaded)return true;if(need.some(i=>!i.complete||!i.naturalWidth))return false;
  buildTextures();loaded=true;return true
 }
 const show3=on=>{if(shown===on)return;shown=on;G3.cv.hidden=!on};
 const skinGlow=k=>lin(skins[k][6]);
 // Everybody on the street is a full character near the camera; far away, where a
 // person is a few pixels tall, a light stand-in is enough.
 const typeOf=(k,worker)=>worker?2:k<.3?1:k<.58?0:k<.68?4:3;
 let crowd=0,focus=0,runnerZ=0;
 function person(x,y,z,ry,k,t,walk=0,reach=0,worker=false){
  const sw=sin(t*5.4)*walk,type=typeOf(k,worker);
  if(Math.abs(z-focus)<46&&crowd<12){crowd++;People.stand(type,reach>2.7?'carry':reach>2?'wave':reach>.7?'front':'idle',x,y+Math.abs(sw)*.03,z,ry+sw*.06,walk,t,sw*.025+(reach>2&&reach<2.7?.02*sin(now*7):0),Math.abs(z-runnerZ)>9);return}
  const m=rot(x,y,z,0,ry,0);
  if(worker){P('worker',m);for(const s of [-1,1])P('leg',bone(m,s*.1,.86,0,sw*.6*s))}
  else if(type!==3){P('man',bone(m,0,Math.abs(sw)*.02,0,0,0,sw*.03),tint(0xcbc8c0));P('ghutra',m,type===0?tint(0xffffff):tint(0xd8433f))}
  else{P('abaya',bone(m,0,Math.abs(sw)*.02,0,0,0,sw*.03),tint(0x17161c));return}
  for(const s of [-1,1])P('arm',bone(m,s*.21,1.36,0,reach?reach:-sw*.5*s+.05,0,s*(reach?.04:.12)),worker?tint(0x2f66a8):tint(0xffffff))
 }
 function camel(x,z,ry,t,walk){const m=rot(x,0,z,0,ry,0);P('camel',bone(m,0,.02*sin(t*4)*walk,0,.012*sin(t*2)));for(const [a,b,f] of [[-1,-.62,0],[1,-.62,1.6],[-1,.66,2.4],[1,.66,.8]])P('cleg',bone(m,a*.22,1.5,b,sin(t*2.6+f)*.34*walk))}
 const marker=(x,z,r,k)=>{P('ring',scl(bone(unit,x,.02,z),r),[1,1,1,k]);spark(x,.04,z,r*1.1,[1,.12,.06],.34+.2*sin(T*16),0,0,1,1)};
 const draw={
  hurdle:(o,z)=>{for(const x of o.at)P('hurdle',o.struck&&Math.abs(x-o.hitX)<1.5?rot(x*mx,.1,z-1,-1.35,0,.2):at3(x*mx,0,z))},
  jersey:(o,z)=>{for(const x of o.at)P('jersey',at3(x*mx,0,z))},
  crates:(o,z)=>{for(const x of o.at){P('crate',at3(x*mx,0,z,.08));P('crate',at3(x*mx+.08,1.5,z,-.13,.86));}if(o.at.length>1&&Math.abs(o.at[0]-o.at[1])<3)P('crate',at3((o.at[0]+o.at[1])/2*mx,0,z-.3,.3,.72))},
  stalls:(o,z)=>{for(const x of o.at)P('stall',at3(x*mx,0,z,0,1))},
  sand:(o,z)=>{P('sand',at3(o.x*mx,0,z,o.seed*6,1.05,.84,1))},
  pipe:(o,z)=>{P('pipe',at3(0,0,z));for(const s of [-1,1])P('trestle',at3(s*4.5,0,z))},
  trailer:(o,z)=>P('trailer',at3(0,0,z,0),tint([0xd8dde2,0x2c66b0,0xc7342b][Math.floor(o.seed*3)])),
  shutter:(o,z)=>{P('shutterframe',at3(0,0,z-.05));P('shutter',at3(0,doorY(o),z))},
  carpet:(o,z)=>{const x=slideX(o,1.15)*mx,d=o.dir*mx,w=o.woke&&!o.struck?1:0;P('rolled',at3(x,1.56+.03*sin(o.t*10)*w,z));for(const s of [-1,1])person(x+s*2.1,0,z,-d*PI/2,o.seed*.5+s*.1+.1,o.t*1.3+s,w,2.9)},
  sofa:(o,z)=>{const x=slideX(o,1)*mx,d=o.dir*mx,w=o.woke&&!o.struck?1:0;P('sofa',at3(x,.42+.02*sin(o.t*10)*w,z));for(const s of [-1,1])person(x+s*1.72,0,z,s*PI/2*(1),o.seed,o.t*1.2+s,w,.85,o.seed>.5)},
  karak:(o,z)=>{const x=slideX(o,1.3)*mx,d=o.dir*mx,w=o.woke&&!o.struck?1:0;P('karak',rot(x,0,z,0,0,.012*sin(o.t*9)*w));person(x-d*1.5,0,z,-d*PI/2,o.seed*.6,o.t*1.3,w,1.25)},
  camel:(o,z)=>{const x=slideX(o,.95)*mx;camel(x,z,-o.dir*mx*PI/2,o.t*1.3+o.seed*5,o.woke?1:.1);person(x+o.dir*mx*2.3,0,z,-o.dir*mx*PI/2,.1,o.t,1,.5)},
  cross:(o,z)=>{const x=slideX(o,10.5)*mx;if(Math.abs(x)<52)car(o,x,z,-o.dir*mx*PI/2)},
  oncoming:(o,z)=>{const q=z-rollZ(o,9.5);if(rollZ(o,9.5)>-22){car(o,o.x*mx,q,PI);for(const s of [-.62,.62])spark(o.x*mx+s,.74,q+2.4,.5,[1,.9,.62],.55,-1)}},
  reverse:(o,z)=>{const x=backX(o)*mx,s=Math.sign(x)||1;car(o,x,z,s*-PI/2*-1);if(o.woke&&sin(o.t*18)>0)for(const q of [-.6,.6])spark(x-s*2.4,.8,z+q,.42,[1,.2,.1],.8,-1)},
  barrels:(o,z)=>{o.at.forEach((x,i)=>P('barrel',rot(x*mx,.48,z-rollZ(o,5.2)-i*.5,(o.woke?o.t:0)*10.8,0,0),tint([0xc4302b,0x1c62b5][i%2])))},
  boulder:(o,z)=>{P('boulder',rot((o.x+.35*sin(o.t*2))*mx,1+.06*Math.abs(sin(o.t*5)),z-rollZ(o,6),(o.woke?o.t:0)*5.9,0,.3))},
  balls:(o,z)=>{o.at.forEach((x,i)=>P('ball8',rot((x+.5*sin(o.t*1.6+i))*mx,ballY(o,i),z-rollZ(o,4)-i*1.3,o.t*9,o.t,0)))},
  wreck:(o,z)=>{const [x,y]=wreckAt(o),a=Math.atan2(x*mx,7.75-y);P('gantry',at3(0,0,z,0,1,1.07,1));P('chain',bone(unit,0,7.75,z,PI,0,-a));P('ball7',bone(unit,x*mx,y,z,0,0,a));spark(x*mx,.03,z,1.1,[.05,.03,.03],.45,0,0,1,1)},
  drop:(o,z)=>{o.at.forEach((x,i)=>{const y=dropY(o,i);if(o.woke&&y>0)marker(x*mx,z,.86,sin(T*18)>0?1:0);if(y<8.9)P('crate',rot(x*mx,y,z,0,i+.2,y?.1*sin(o.t*7):0));});P('gantry',at3(0,0,z-.9,0,1.05,1.1,1))},
  roller:(o,z)=>{P(o.red?'rollR':'rollB',rot(o.x*mx,.44,z-rollZ(o,5.6),(o.woke?o.t:0)*12,0,0))},
  heist:(o,z)=>{const x=slideX(o,1.15)*mx,w=o.woke&&!o.struck?1:0;P(o.red?'rollR':'rollB',rot(x,1.66+.03*sin(o.t*10)*w,z,o.t*.6*w,0,.02*sin(o.t*5)));for(const q of [-1,1])People.foe(o.red?8:7,'carry',x+q*1.9,0,z,-o.dir*mx*PI/2,{walk:w,t:o.t+q*.25})},
  guard:(o,z)=>{o.at.forEach((x,i)=>{const q=sin(T*2.6+i*2);People.foe((i+(o.seed>.5))%2?8:7,'block',x*mx+.14*q,.03*Math.abs(cos(T*5.2+i*4)),z,PI,{roll:.05*q});marker(x*mx,z,.9,.25)})},
  bike:(o,z)=>{if(!o.woke)return;const q=z-bikeZ(o),l=left(o);if(l>1.9)return;People.rider(o.red,o.x*mx,.03*Math.abs(sin(T*27)),q,0,.02*sin(T*19),.02*sin(T*13));for(let i=0;i<5;i++){const u=(T*2+i*.2)%1;spark(o.x*mx+(i%2?.5:-.5),.2+u*.7,q+1+u*2,.3+u*.7,[.86,.74,.55],.4*(1-u))}
   if(l>0)for(let i=0;i<7;i++)P('slab',scl(bone(unit,o.x*mx,.03,z+4-i*1.5),.72,1,.34),[1,.08,.06,sin(T*16+i)>0?1:0])},
  press:(o,z)=>{P('gantry',at3(0,0,z-.2,0,1.05,1.05,1));o.at.forEach((x,i)=>{const y=pressY(o,i);P('press',at3(x*mx,y,z));marker(x*mx,z,.95,y<1?1:sin(T*14)>0?1:0);if(y<.05)for(const q of [-.8,.8])spark(x*mx+q,.15,z+.5,.4,[1,.7,.3],.7,-1)})},
  bin:(o,z)=>{for(const x of o.at)P('binhat',at3(x*mx,.03,z))},
  shot:(o,z)=>{for(const x of o.at){const y=shotY(o);if(o.woke){const u=clamp(o.t/Math.max(.35,o.tta-.5));if(u<1)marker(x*mx,z,.8,sin(T*18)>0?1:0);const q=u<1?mix(3,z,u):z;debris(x*mx,y,q,o)}}}
 };
 function debris(x,y,z,o){
  const b=stage.boss,a=y>0?o.t*7:o.seed;
  if(b==='ice')P('ice',rot(x,y,z,a*.6,a,0));
  else if(b==='truck')P(o.seed>.5?'crate':'barrel',o.seed>.5?rot(x,y,z,y?a*.5:0,a,0,.86):rot(x,y+.47,z,a,0,0,1),tint(0x9a5a24));
  else if(b==='bottle'||b==='car'||b==='drone'||b==='engine'){P(o.seed>.5?'flaskR':'flaskB',rot(x,y+.3,z,y?a:0,0,y?a*1.3:PI/2-.35,1.75));spark(x,y+.4,z,1,b==='drone'||o.seed>.5?[1,.15,.08]:[.1,.5,1],.45,-1)}
  else if(b==='can')P('crate',rot(x,y,z,y?a*.5:0,a,0,.86));
  else{P('barrel',rot(x,y+.55,z,y?a:PI/2,0,y?a*.4:PI/2,1.05),[...lin(b==='drone'?0xff2a1a:0x6a2cff),1.5]);spark(x,y+.55,z,1.1,b==='drone'?[1,.15,.08]:[.5,.2,1],.5,-1)}
 }
 const kinds=['sedan','suv','pickup','taxi','van','suv'];
 const car=(o,x,z,ry)=>P(kinds[Math.floor(o.seed*6)],rot(x,o.woke?.012*sin(o.t*31):0,z,0,ry,0),tint(Stage3.paint[Math.floor(o.seed*53)%9]));
 // Bosses
 function boss(s,t){
  const z=-(s.d-s.gap-2.4),x=(.5*sin(t*1.9)+s.x*.42)*mx,k=stage.boss,hit=s.crash?1:0;
  if(k==='bottle'){P('gbottle',rot(x*.5,2.5,z-1,-s.d/2.46,0,.05*sin(t*2)));for(let i=0;i<6;i++)spark(x+(i-2.5)*1.7,.3,z+1.4,.8,[.75,.66,.5],.3)}
  else if(k==='car'){for(const q of [-1,1]){const lunge=1.5*Math.max(0,sin(t*1.1+q*1.57)),X=q*2.15*mx+.45*sin(t*1.7+q),Z=z+2.2-lunge;P(q<0?'rivalR':'rivalB',rot(X,.02*sin(t*43+q),Z,.01*sin(t*21),.05*sin(t*1.7+q+1.5),0),tint(q<0?0xc8101e:0x1260d0));for(const e of [-.62,.62])spark(X+e,.74,Z-2.5,.8,[1,.92,.7],.75,-1);spark(X,.1,Z,2,q<0?[1,.1,.08]:[.1,.5,1],.35,-1,0,1,1);for(let i=0;i<3;i++){const u=(t*1.6+i*.33)%1;spark(X,.3+u,Z+2.6+u*2,.4+u,[.5,.5,.54],.3*(1-u))}}}
  else if(k==='can'){const h=1.25*Math.abs(sin(PI*(s.beat||0)/1.37));P('fakecan',rot(x*.6,2.55+h,z-1,-s.d/2.5,0,.05*sin(t*2)).map((v,i)=>i%4?v:-v));if(h<.12)for(let i=0;i<5;i++)spark(x+(i-2)*1.7,.3,z+1.6,.8,[.75,.66,.5],.3)}
  else if(k==='truck'){P('junk',rot(x,.05*sin(t*27),z+2,.012*sin(t*13),PI,.02*sin(t*5)));for(const q of [-1.5,1.5])spark(x+q,2.1,z-1.6,1.1,[1,.85,.5],.75,-1);for(let i=0;i<5;i++){const u=(t*1.4+i*.2)%1;spark(x+(i%2?2.2:-2.2),5.4+u*2.4,z-1.4-u*3,.4+u*1.2,[.1,.1,.11],.5*(1-u))}}
  else if(k==='drone')for(let i=-1;i<2;i++){const X=x+i*3.1,Y=3.5+.35*sin(t*3+i*2)-Math.abs(i)*.3;P('drone',rot(X,Y,z+Math.abs(i)*1.2,.16,PI,.12*sin(t*2+i),i?.85:1.15));spark(X,Y-.05,z-1+Math.abs(i),.9,[1,.1,.08],.7,-1);spark(X,.04,z+1.5,1.3,[1,.08,.05],.22,0,0,1,1)}
  else if(k==='ice'){P('fridge',rot(x,.04*sin(t*31),z+1,0,PI,.025*sin(t*7)));for(let i=0;i<9;i++){const u=(t*1.1+i*.111)%1;spark(x+(i-4)*.7+sin(i*7),.4+u*1.6,z-1-u*2.2,.5+u*.9,[.72,.92,1],.3*(1-u))}}
  else{P('engine',rot(x,.05*sin(t*33),z+1.6,.01*sin(t*17),PI,.014*sin(t*6)));for(const [q,c] of [[-1.1,[.15,.8,1]],[1.1,[1,.14,.2]]]){spark(x+q,3.2,z-.7,1.7+.2*sin(t*23),c,.8,-1);spark(x+q,3.2,z-.8,1.4,c,.6,4,t*3)}for(let i=0;i<8;i++){const u=(t*1.8+i*.125)%1;spark(x+(i%2?2.5:-2.5),8.2+u*2.6,z-3-u*2,.4+u*1.3,[1,.45-.3*u,.1],.7*(1-u),-1)}}
 }
 function truck(s){
  const m=s.truck;if(!m)return;const t=m.t,gap=13.5+11.2*(1-smooth((t+.89)/.91))+32*smooth((t-5.96)/1.52),x=1.17*sin(t*1.48);
  P('garbage',rot(x,.02*sin(t*31),-(s.d+gap+1),0,0,.02*sin(t*5)));
  for(const q of [-.95,.95])spark(x+q,3.85,-(s.d+gap+.4),.7+.3*sin(t*18+q),[1,.6,.1],.8,-1);
  for(const v of m.items){const u=t-v.t;if(u>1.5||v.gone)continue;const r=clamp(u/.87),z=-(s.d+(u<.87?mix(gap,2.31,r):2.31-13.13*(u-.87))),X=mix(x,v.x,smooth(u/.678)),y=2.3*(1-r)+2.032*sin(PI*r)+.45*v.r,a=(1-r)*tau;
   if(u<.871)marker(v.x,-(s.d+Math.max(1.6,6*(1-r))),.66*v.r,1);
   if(v.type==='bag')P('bag',rot(X,y,z,a,a*.5,0,v.r));else if(v.type==='drum')P('barrel',rot(X,y,z,a*2,0,0,v.r),tint(0xc4302b));else P('crate',rot(X,y-.45*v.r,z,a,a,0,v.r*.68))}
 }
 // The runner
 let flips=0,wasUp=false,trick=0;
 function heroPose(s){
  const run=mode==='run'||s.demo,end=mode==='ending',intro=mode==='countdown',turn=end&&!stage.boss?smooth(s.end/1.23):0;
  if(s.j>.02&&!wasUp){flips++;trick=s.turbo>.5||flips%4===0?1:flips%3===0?2:0}wasUp=s.j>.02;
  const clock=intro?WARMUP-s.wait:WARMUP+s.launch,board=s.ride?clamp(s.duck+.3*smooth(s.landing/.2)):null;
  const cue={lead:s.lead,fly:skin===6&&s.power>0};
  if(end&&stage.boss){if(s.end>.9){const u=smooth((s.end-1)/.5);cue.performance=true;cue.grip=.95;cue.right=[-.34,.02+1.02*u,-.06];cue.left=[.3,-.02,-.05]}}else if(end)cue.finish=s.end;else if((intro||s.launch<.35)&&!stage.i&&!stage.boss)cue.start=clock;
  if(s.ride)cue.board=board;
  const air=clamp(.5-s.vy/8*.489);
  if(s.j>.02&&trick&&!s.ride&&!cue.fly){if(trick===1){const u=smooth((air-.06)/.86);cue.spin=-tau*u;cue.tuck=Math.sin(PI*clamp((air-.04)/.9))**.6}}
  const moving=s.demo?1:end&&stage.boss?1-smooth((s.end-.8)/.6):run?smooth((L-s.d)/4.4)*(.62+.38*smooth(s.d/2.8)):intro&&(stage.i||stage.boss)?0:0;
  const o={phase:s.phase,run:s.ride?0:moving,jump:s.ride||cue.spin?smooth(s.j*1.23)*.25:smooth(s.j*1.23)*(1-turn),slide:s.ride?0:s.duck*(1-turn),lean:s.lean*(1-.6*s.duck)*mx*1.5*(1-turn),yaw:-(s.heading*.5*(1-.94*s.duck))*mx*(1-turn),hit:s.hit,land:sin(PI*s.landing/.23),air:s.vy/8,stride:s.stride||5,recovery:s.slide<.2,progress:1-s.slide/GLIDE,cue};
  if(intro&&cue.start==null){o.phase=now*2;cue.idle=1}
  if(s.ride)o.yaw-=.5;
  return o
 }
 function crashPose(s){
  const c=s.crash,t=c.t,turn=smooth(t/.376)*(1-smooth((t-.87)/.58)),recover=smooth((t-.875)/.471)*(1-smooth((t-1.27)/.52)),head=smooth((t-1.06)/.28)*(1-smooth((t-1.68)/.28)),shock=smooth(t/.16)*(1-smooth((t-.68)/.55));
  return {phase:t*3.3,yaw:(.5*turn+.3*head)*(c.back?1:-1),stride:5,progress:.4,cue:{performance:true,crash:true,lay:turn*(c.back?1.44:-1.34),kneel:recover,lean:-.56*recover,nod:-.34*head,turn:.28*head,grip:.24,right:[-.325-.37*shock+.16*head,.039+.437*shock+.716*head-.598*recover,-.102-.197*shock-.117*head],left:[.29+.403*shock,-.029+.497*shock-.545*recover,-.156-.289*shock-.148*recover]}}
 }
 function runnerDraw(s){
  const chase=!!stage.boss,z=-s.d,x=s.x*mx,glow=s.power>0||s.switch>0?skinGlow(skin).map(v=>v*.45*(.7+.3*sin(now*9))):s.turbo>.3?[.05*s.turbo,.13*s.turbo,.3*s.turbo]:undefined;
  const ghost=s.immune&&sin(41*now)<-.3?.9:0;let o,y=1;
  if(s.fall){o={phase:s.phase,jump:.47,lean:.2,yaw:s.fall.t*1.86,air:-.7,stride:5,cue:{plunge:s.fall.t}};y=1-s.fall.drop}
  else if(s.crash){o=crashPose(s);y=1+s.crash.from*(1-smooth(s.crash.t/.38));const k=(s.crash.back?1:-.35)*1.15*smooth(s.crash.t/.5);
   const m=at3(x,y,z+(chase?-k:k));Rig.draw(skin,m,{...o,glow,ghost});
   if(s.crash.t<1)for(let i=0;i<5;i++){const a=i*tau/5+now*5;spark(x+.34*cos(a),1.05-.6*smooth(s.crash.t/.4)+.35*smooth((s.crash.t-.9)/.4),z+k+.34*sin(a)+.5,.1,[1,.85,.3],1,4,now*4)}return}
  else{o=heroPose(s);y=1+s.j+(s.ride?.13:0)-(o.cue.start!=null&&mode==='countdown'?.05:0)}
  const M=Rig.draw(skin,at3(x,y,z),{...o,glow,ghost});
  if(s.bin>0&&M?.head){const q=Rig.mul(at3(x,y,z),M.head),k=s.bin<.3?1-s.bin/.3:0;P('binhat',rot(q[3]+k*.8,q[7]+.52+k*1.2-k*k*2,q[11],PI+k*4,now*3*(s.bin>0?.2:0),.1*sin(now*12)+k*3))}
  if(s.ride)P('board',rot(x,y-1-.13,z+.02,s.j>0?-.35*clamp(s.vy/8):0,-.5-s.heading*.5+(s.j>.3?tau*smooth(clamp(.5-s.vy/16)):0),-s.lean*.2,1.5));
  if(s.protect>0){for(let i=0;i<22;i++){const a=i*2.4+now*2,u=1-2*(i+.5)/22,q=Math.sqrt(1-u*u);spark(x+cos(a)*q*.95,y+.05+u*1.2,z+sin(a)*q*.95,.16,[.3,.85,1],.9,4,a)}spark(x,y,z,1.5,[.1,.4,.9],.28,-1)}
  else if(s.power>0||s.switch>0){const c=skinGlow(skin);for(let i=0;i<14;i++){const a=i*tau/14+now*4;spark(x+cos(a)*.8,y-.9+1.9*((i*.37+now)%1),z+sin(a)*.8,.13,c,1,4,a)}}
  if(skin===6&&s.power>0)for(const q of [-.16,.16])for(let i=0;i<6;i++)spark(x+q,y-.7-i*.16,z+.35+i*.12,.22-.02*i,[1,.8-.1*i,.2],.7,-1);
  if(s.slow>0&&s.hit>0)for(let i=0;i<4;i++){const a=i*tau/4+now*6;spark(x+.4*cos(a),y+1,z+.4*sin(a),.11,[1,.85,.3],1,4,a)}
  // Warm contact shade right under the feet keeps the runner grounded.
  if(!s.fall)spark(x,.035,z,.62-.16*clamp(s.j),[0,0,0],.42*(1-clamp(s.j*.5)),0,0,1,1);
  if(s.duck>.5&&run3())for(let i=0;i<3;i++)spark(x-.2+i*.2,.12+Math.random()*.2,z+.6+Math.random(),.3+Math.random()*.2,[.8,.72,.6],.2)
 }
 const run3=()=>mode==='run';
 // The fridge at the back of the shop. Its door follows the runner's hand, and
 // the can on the lower shelf is the one that ends up in the glove.
 function shop(s,opt){
  const z=-L,e=mode==='ending'&&!opt.film?s.end:0,door=opt.open?1.9:1.9*smooth((e-finishAt.button+.35)/.6)*(1-smooth((e-finishAt.take-.35)/.7));
  P(opt.bottles?'bfridge':'kfridge',at3(0,0,z));P('kdoor',at3(.55,0,z-.45));P('kdoor',at3(1.36,0,z-.45,door));
  if(e<finishAt.take){const q=smooth((e-finishAt.drop)/1.1);P('can',at3(.616,.46+.02*q,mix(z-.64,z-.43,q)))}
  if(!opt.film){const w=[18,20,3].includes(stage.i);person(-3.5,0,z-1.15,Math.atan2(-(s.x+3.5),-((-s.d)-(z-1.15))),stage.i%2?.45:.2,now*.6,.08,s.d>L-16?2.4:.2,w)}
  spark(.5,1.2,z+.1,1.5,[.6,.85,1],.16,-1)
 }
 function cans(s){
  const near=s.d-(stage.boss?6:3),far=s.d+(stage.boss?6:78),pull=skin===2&&s.power;
  for(const o of loot){if(o.used||o.z<near||o.z>far)continue;let x=o.x,y=o.y;
   if(pull){const f=smooth(1-Math.abs(o.z-s.d)/7);x=mix(x,s.x,f);y=mix(y,s.j+1,f)}
   const a=now*3.4+o.z*.35;P('can',bone(bone(unit,x*mx,y+.05*sin(a),-o.z,0,a,.24),0,0,0,0,0,0).map((v,i)=>i%4===3?v:v*1.38));
   if(Math.abs(o.z-s.d)<34&&Math.sin(a*.7)>.86)spark(x*mx+.1,y+.2,-o.z,.34,[.8,.95,1],.8,4,a)}
 }
 const colour=new Map(),rgbOf=c=>{if(!colour.has(c))colour.set(c,lin(parseInt(c.slice(1).replace(/^(.)(.)(.)$/,'$1$1$2$2$3$3'),16)));return colour.get(c)};
 // Camera rig: springs for height, roll and field of view.
 const lensState={fov:1,roll:0,y:2.7,look:1.2,t:0};
 function lens(s,dt){
  const ratio=G3.size[0]/Math.max(1,G3.size[1])||innerWidth/innerHeight,tall=ratio<.9,z=-s.d,mode3=options.camera,C=lensState,chase=!!stage.boss;
  const in3=Stage3.insides.some(([a,b])=>s.d>a-3&&s.d<b+1)?1:0;C.in=mix(C.in||0,in3,1-Math.exp(-dt*5));
  let back=(mode3===1?2.85:mode3===2?5.4:3.45)*(tall?1.5:1),h=(mode3===1?2.2:mode3===2?3:2.38)*(tall?1.2:1);h=mix(h,Math.min(h,2.5),C.in);
  const turbo=s.turbo||0;C.fov=mix(C.fov,1+.17*turbo,1-Math.exp(-dt*6));C.roll=mix(C.roll,(s.lean||0)*.035*mx,1-Math.exp(-dt*7));
  C.y=mix(C.y,h+s.j*.34-.42*(s.duck||0),1-Math.exp(-dt*9));s.jolt=Math.max(0,(s.jolt||0)-dt);
  const shake=options.shake?(s.hit*.09+s.jolt*.3+(s.crash&&s.crash.t<.3?.12:0)+turbo*.012):0,sx=sin(now*61)*shake,sy=sin(now*73)*shake;
  const fov0=(tall?1.14:.98)*C.fov;let eye,look,fov=fov0;
  if(chase){
   eye=[s.x*.35*mx+sx,2.75+sy+(tall?.9:0),z-(tall?9.4:7.3)];look=[s.x*.22*mx,1.75,z+6];fov=tall?1.2:1.04;
   if(mode==='ending'){const a=smooth(s.end/1.3);eye=mixv(eye,[-1.1*(tall?0:1),1.35,z-(tall?5.2:4.1)],a);look=mixv(look,[tall?0:-.3,1.25,z+2],a)}
   return {eye,look,fov,roll:-C.roll}
  }
  eye=[clamp(s.cameraX*.86,s.x-1.3,s.x+1.3)+sx,C.y+sy+(s.fall?1.4*smooth(s.fall.t):0),z+back];look=[s.cameraX*.74,s.fall?mix(1.3,-1.4,smooth(s.fall.t/.5)):(mode3===2?1.3:1.02)+s.j*.2-.2*(s.duck||0),z-5.5];
  if(s.fall)look[2]=mix(look[2],z-.5,smooth(s.fall.t/.5));
  // A hit pulls the camera back and down so the tumble stays in frame.
  C.hit=mix(C.hit||0,s.crash&&s.crash.t<1.75?1:0,1-Math.exp(-dt*(s.crash?7:4)));
  if(C.hit>.01){eye[2]+=1.9*C.hit;look[1]=mix(look[1],.55,C.hit);look[2]=mix(look[2],z-1.5,C.hit)}
  if(mode==='countdown'){
   const total=stage.i?1.85:WARMUP,c=clamp(1-s.wait/total);
   if(!stage.i){const a=smooth((c-.24)/.5),near=1-a;const ang=mix(2.35,0,a),r=mix(2.25,back,a);eye=mixv([Math.sin(ang)*r,mix(.55,C.y,a),z+Math.cos(ang)*r],eye,smooth((c-.72)/.28));look=mixv([0,mix(.62,1.3,a),z],look,smooth((a-.62)/.38));fov=mix(.82,fov0,a)}
   else{const a=smooth(c/.85),ang=mix(-2.5,0,a),r=mix(3.1,back,a);eye=[Math.sin(ang)*r,mix(1.1,C.y,a),z+Math.cos(ang)*r];look=[0,1.25,z-5.5*smooth((a-.6)/.4)];fov=mix(.86,fov0,a)}
  }
  if(mode==='ending'){const a=smooth(s.end/1.3),b=smooth((s.end-7.2)/1.2),r=tall?1.5:1;eye=mixv(eye,[mix(-1.15,.1,b)*r,mix(1.65,1.35,b),z+mix(3.3,2.35,b)*r],a);look=mixv(look,[mix(.35,0,b),mix(1.12,1.36,b),z-.5],a);fov=mix(fov0,tall?.98:.8,a)}
  return {eye,look,fov,roll:C.roll}
 }
 // The pursuer trips, slides and blows up while the runner slows and salutes.
 function bossEnd(s,t){
  const z=-(s.d-s.gap-2.4-9*smooth(t/3)),k=stage.boss,f=smooth((t-.5)/.7),m=rot(0,(k==='can'||k==='bottle'?2.5:k==='drone'?3.4*(1-f)+.6:0)+.9*sin(PI*clamp((t-.5)/.7)),z+1.5,k==='drone'?.9*f:-.12*f,k==='can'||k==='bottle'?.5*f:PI+.5*f,1.25*f*(k==='can'||k==='bottle'?.3:1));
  if(k==='car')for(const q of [-1,1])P(q<0?'rivalR':'rivalB',rot(q*(2.15-1.1*f),.8*sin(PI*clamp((t-.5)/.7)),z+1.5,-.1*f,q*1.1*f,q*.5*f),tint(q<0?0xc8101e:0x1260d0));
  else if(k!=='bottle'||t<1.05)P({can:'fakecan',bottle:'gbottle',truck:'junk',ice:'fridge'}[k]||k,k==='can'||k==='bottle'?m.map((v,i)=>i%4?v:-v):m);
  if(k==='bottle'&&t>1.05)for(let i=0;i<60;i++){const u=t-1.05,a=i*2.4,v=2+i%7*.8,y=.5+i%9*.5+(2+i%5)*u-5.2*u*u;if(y>0)P('shard',rot(v*cos(a)*u+(i%8-3.5)*.8,y,z+v*sin(a)*u,a+u*6,a+u*5,i,2+i%3))}
  if(t>1.05){const u=t-1.05;for(let i=0;i<26;i++){const a=i*2.4,r=(1.2+i%5*.7)*(1-Math.exp(-u*3)),y=1+i%4*.7+u*1.1;spark(r*cos(a)*1.5,y+r*sin(a*1.3)*.6,z+1+r*sin(a),.9+u*1.1,i%3?[1,.42,.08]:[1,.86,.4],.9*Math.exp(-u*1.9),-1);spark(r*1.5*cos(a+1),y+u,z+1+r*sin(a+1),1+u*1.3,[.09,.09,.1],.42*Math.exp(-u*.8))}
   for(let i=0;i<30;i++){const a=i*2.1,v=4+i%6;spark(v*.55*cos(a)*u*1.4,1+v*u-4.9*u*u*1.3,z+1.5+v*.5*sin(a)*u,.16,[1,.8,.3],u<1.6?1:0,4,a+u*8)}}
 }
 const mixv=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
 const tracks=()=>{
  if(stage.i===19)return [[1.24,.044,0],[0,0,0],[0,0,0]];
  if(!stage.i)return [[4,.043,0],[1.46,.071,.6],[5.6,.029,0]];
  if(stage.boss)return [[1.3,.026,0],[0,0,0],[0,0,0]];
    return [[4.4,.033,stage.i],[1.3,.063,0],[8,.017,0]]
 };
 const swell=s=>{const t=clamp(s);return t*t*(3-2*t)};
 function road(d,flat=false){
  const tr=flat?[[0,0,0],[0,0,0],[0,0,0]]:tracks(),hill=stage.i===10?[-5,L*.24,L*.62,120]:[0,0,1,1],roll=flat||stage.i===19||stage.boss?[0,0,0]:[1.05,.026,stage.i];
  const x=s=>tr.reduce((v,[a,w,p])=>v+a*sin(w*s+p),0),y=s=>hill[0]*(swell((s-hill[1])/hill[3])-swell((s-hill[2])/hill[3]))+roll[0]*sin(roll[1]*s+roll[2]);
  const e=.5;return {track:tr,hill:flat?[0,0,1,1]:hill,roll,base:flat?[0,0,0,0]:[x(d),(x(d+e)-x(d-e))/(2*e),y(d),(y(d+e)-y(d-e))/(2*e)]}
 }
 const inside=()=>{const v=new Float32Array(12).fill(-999);Stage3.insides.slice(0,6).forEach(([a,b],i)=>{v[i*2]=a;v[i*2+1]=b});return v};
 let last=0;
 function frame(s,opt={}){
  if(mode==='ending'&&stage.boss)s.phase=s.end*11;
  if(!ready())return false;const th=Stage3.theme(stage.skyID);if(!th)return false;
  Stage3.build();show3(true);T=now;const dt=clamp(now-last,0,.1);last=now;mx=stage.boss?-1:1;
  const C=opt.cam?{roll:0,fov:1,...opt.cam}:lens(s,dt),chase=!!stage.boss&&!opt.fly,d=s.d;if(opt.fly)mx=1;
  const lo=opt.lo??d-(chase?95:16),hi=opt.hi??d+(chase?24:250);
  if(!opt.film)for(const o of course){const g=o.z-d;if(o.gone||g>(chase?9:150)||g<(chase?-30:o.type==='bike'?-60:['crates','stalls','drop','karak','camel'].includes(o.type)&&!s.crash?-2.4:-9))continue;
   if(o.kind==='pit'){if(!chase&&stage.i!==19&&g>1&&g<90&&o.type==='pit')for(const q of [1.6,2.9])P('arrowpad',at3(0,0,-(o.z-o.span/2-q)));
    if(!chase&&o.type==='edge')for(const q of [-1,1])P('cone',at3((o.x+Math.sign(-o.x)*(o.w/2+.1))*mx,0,-(o.z+q*o.span*.4)));
    for(const q of [-1,1]){const X=o.type==='pit'?q*(o.w/2+.25):(o.x+q*o.w/2);if(Math.abs(X)<6)spark(X*mx,.5,-(o.z-o.span/2-.1),.3+.1*sin(now*9),[1,.5,.05],.9,-1)}continue}
   if(o.struck&&o.hitX==null)o.hitX=s.x;draw[o.type](o,-o.z)}
  if(opt.film){}else if(chase&&mode==='ending')bossEnd(s,s.end);else if(chase){boss(s,now);if(mode==='run')lanesAhead(s)}
  if(!opt.film){truck(s);cans(s)}
  focus=chase?-d:-d-14;runnerZ=-d;crowd=0;
  if(PLACES[stage.i]&&!opt.still&&d>L-170)shop(s,opt);
  for(const a of Stage3.actors){if(a.z<d-10||a.z>d+85)continue;if(a.camel)camel(a.x,-a.z,a.ry,now+a.p,.12);else{const near=a.z-d<30;person(a.x,.16,-a.z,near?Math.atan2(a.x-s.x,-(a.z-d)*-1)+PI*0+PI:a.ry,a.k,now*.6+a.p,.12,near&&a.p>4?2.5+.35*sin(now*7+a.p):0)}}
  if(stage.i===19)for(let z=Math.floor(d/18)*18;z<d+150;z+=18)for(const q of [-1,1])P('lantern',at3(q*4.1,0,-z));
  if(th.night)for(const [x,z] of Stage3.lamps)if(z>d-8&&z<d+90){spark(x*mx,.19,-z,4.2,[1,.72,.36],.2,-1,0,1,1);spark(x*1.02*mx,6.9,-z,1.2,[1,.8,.5],.6,-1)}
  for(const p of sparks){const c=rgbOf(p.col||'#ffffff');if(p.soft)spark(p.x*mx,Math.max(.1,p.y),-p.z,p.r*(1.6-p.life/p.max),c,.5*p.life/p.max);else spark(p.x*mx,p.y,-p.z,.13+.2*p.life,c,1.2,4,p.life*9)}
  if(options.atmosphere&&mode==='run'){const turbo=s.turbo;
   if(turbo>.25&&!chase)for(let i=0;i<16;i++){const u=(now*(2.2+i%3*.4)+i*.618)%1,a=i*2.4,r=2.4+(i%5)*.5;spark(s.x*.6+cos(a)*r,1.6+Math.abs(sin(a))*r*.9,-(d+26-u*32),.035,[.7,.88,1],.5*turbo*sin(u*PI),3,0,26)}
   if(['sand','oasis','rock'].includes(zone(d)))for(let i=0;i<10;i++){const u=(now*.5+i*.1)%1;spark(-9+i*2+3*u,.4+.5*sin(i*3+now),-(d+6+i*3),1.9,[.93,.7,.42],.09)}}
  if(!opt.noHero)runnerDraw(s);
  const R=road(d),up=[sin(C.roll),cos(C.roll),0],hero=-(chase?d-14:d+16);
  const grove=['sand','sea','bridge','tunnel','under','cave','port'].includes(zone(d))?0:1;C.grove=C.grove==null?grove:mix(C.grove,grove,.03);
  G3.render({theme:{...th,look:[th.look[0],th.look[1]*C.grove,th.look[2]*(['sand','rock'].includes(zone(d))?.35:1),0]},eye:C.eye,look:C.look,up,fov:fovY(C.fov),d,time:now,...R,inside:inside(),indoor:opt.cam?(Stage3.insides.some(([a,b])=>d>a&&d<b)?1:0):lensState.in||0,lo,hi,sc:opt.sc??(chase?d-12:d+17),cx:0,sr:opt.sr||(chase?30:34),yaw:Math.atan(R.base[1])+(chase?0:0),blur:opt.blur??(.085*smooth((s.speed-5)/7)+.1*s.turbo)*(mode==='run'?1:0),hit:s.hit*.7+(s.crash?.5*(1-smooth(s.crash.t/.7)):0),fade:opt.fade??(s.fall?1-.9*smooth((s.fall.t-.55)/.5):1)});
  return true
 }
 const fovY=f=>{const r=innerWidth/innerHeight;return r>=1.5?f:r>=.9?f*mix(1.12,1,(r-.9)/.6):f};
 // During a pursuit the blocked width is painted on the road in front.
 function lanesAhead(s){
  const q=threat(s);if(!q||q.sec>1.75)return;const o=q.o,a=.35+.3*sin(now*15),c=q.act==='jump'?[1,.75,.1]:[1,.07,.07];
  const bars=o.kind==='pit'?[[o.x,o.w/2]]:o.at?o.at.map(x=>[x,1.25]):[[o.x,1.4]];
  for(const [x,w] of bars)for(let i=0;i<9;i++)P('slab',scl(bone(unit,x*mx,.03,-(s.d+.9+i*.72)),w,1,.24),[...c,0])
  void a
 }
 // Stand-alone stage for menus: a lit podium in front of a live street.
 function podium(k,pose,view){
  if(!ready())return false;const th=Stage3.theme(view.sky??0);if(!th)return false;show3(true);T=now;mx=1;
  G3.statics===G3.statics;const list=view.cast||[[k,0,0,pose]];
  for(const [id,x,z,p] of list)Rig.draw(id,at3(x,1+(p.y||0),z),p);
  view.props?.(P,spark,rot);
  G3.render({theme:{...th,...view.theme},eye:view.eye,look:view.look,up:[0,1,0],fov:fovY(view.fov),d:view.d||0,time:now,...road(view.d||0,true),inside:(()=>{const v=new Float32Array(12).fill(-999);if(view.inside)v.set(view.inside);return v})(),indoor:view.indoor||0,lo:view.lo??-40,hi:view.hi??200,sc:view.d||0,cx:0,sr:view.sr||14,yaw:view.yaw||0,blur:0,fade:view.fade??1});
  return true
 }
 return {ok:true,ready,frame,podium,show:show3,get shown(){return shown},lensState,person,draw}
})();
