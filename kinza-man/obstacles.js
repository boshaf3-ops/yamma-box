'use strict';
// Every hazard is a small actor: it wakes up when the runner is a fixed time
// away, moves on its own clock, and reports the boxes it occupies right now.
// Box: [centre x, bottom, top, half width, z offset, half length].
const ROAD=4.25;
const KIT={
 hurdle:{act:'jump',boxes:o=>o.at.map(x=>[x,0,.84,1.32,0,.12])},
 jersey:{act:'jump',boxes:o=>o.at.map(x=>[x,0,.78,1.3,0,.24])},
 crates:{act:'dodge',boxes:o=>o.at.map(x=>[x,0,2.6,.78,0,.72])},
 stalls:{act:'dodge',boxes:o=>o.at.map(x=>[x,0,2.4,1.2,0,.6])},
 sand:{act:'jump',soft:1,boxes:o=>[[o.x,0,.62,1.15,0,.7]]},
 pipe:{act:'slide',boxes:o=>[[0,1.14,1.8,ROAD,0,.26]]},
 trailer:{act:'slide',boxes:o=>[[0,1.14,4.2,ROAD,0,1.12]]},
 shutter:{act:'slide',wake:2.6,boxes:o=>[[0,doorY(o),5,ROAD,0,.14]]},
 carpet:{act:'slide',wake:3.2,boxes:o=>{const x=slideX(o,1.15);return [[x,1.2,1.9,2.2,0,.26],[x-2.2,0,1.8,.24,0,.24],[x+2.2,0,1.8,.24,0,.24]]}},
 sofa:{act:'dodge',wake:3.2,boxes:o=>{const x=slideX(o,1);return [[x,.35,1.2,1.5,0,.45],[x-1.75,0,1.8,.24,0,.24],[x+1.75,0,1.8,.24,0,.24]]}},
 karak:{act:'dodge',wake:3.2,boxes:o=>{const x=slideX(o,1.3);return [[x,0,2.5,.95,0,.55],[x-o.dir*1.45,0,1.8,.25,0,.25]]}},
 camel:{act:'dodge',wake:3.6,boxes:o=>[[slideX(o,.95),0,2.6,1.25,0,.42]]},
 cross:{act:'dodge',wake:2.5,back:1,boxes:o=>{const x=slideX(o,10.5);return [[x,0,.86,2.3,0,.82],[x,0,1.34,1.15,0,.72]]}},
 oncoming:{act:'dodge',wake:4.4,back:1,boxes:o=>{const z=rollZ(o,9.5);return [[o.x,0,.9,.86,z,2.2],[o.x,0,1.42,.76,z,1.05]]}},
 reverse:{act:'dodge',wake:2.3,back:1,boxes:o=>[[backX(o),0,1.5,2.35,0,.86]]},
 barrels:{act:'jump',wake:3.2,boxes:o=>o.at.map((x,i)=>[x,0,.8,.56,rollZ(o,5.2)+i*.5,.36])},
 boulder:{act:'dodge',wake:3.4,back:1,boxes:o=>[[o.x+.35*sin(o.t*2),0,2,1.02,rollZ(o,6),.85]]},
 balls:{act:'jump',wake:3,soft:1,boxes:o=>o.at.map((x,i)=>[x+.5*sin(o.t*1.6+i),ballY(o,i),ballY(o,i)+.5,.24,rollZ(o,4)+i*1.3,.24])},
 wreck:{act:'dodge',wake:5,back:1,boxes:o=>{const [x,y]=wreckAt(o);return [[x,y-.8,y+.8,.85,0,.8]]}},
 drop:{act:'dodge',wake:2.1,back:1,boxes:o=>o.at.map((x,i)=>[x,dropY(o,i),dropY(o,i)+1.45,.76,0,.74])},
 // From the companies: rolling and carried bottles, guards, quad bikes from behind, presses.
 roller:{act:'jump',wake:3.2,boxes:o=>[[o.x,0,.8,2.1,rollZ(o,5.6),.36]]},
 heist:{act:'slide',wake:3.2,boxes:o=>{const x=slideX(o,1.15);return [[x,1.16,2,2.1,0,.3],[x-2.5,0,1.8,.24,0,.24],[x+2.5,0,1.8,.24,0,.24]]}},
 guard:{act:'dodge',boxes:o=>o.at.map(x=>[x,0,1.8,.98,0,.3])},
 bike:{act:'dodge',wake:3,back:1,boxes:o=>[[o.x,0,1.4,.72,bikeZ(o),1]]},
 press:{act:'dodge',wake:2.6,back:1,boxes:o=>o.at.map((x,i)=>[x,pressY(o,i),9,.78,0,.68])},
 bin:{act:'dodge',soft:2,boxes:o=>o.at.map(x=>[x,0,.95,.42,0,.38])},
 shot:{act:'dodge',wake:1.9,back:1,boxes:o=>o.at.map(x=>[x,shotY(o),shotY(o)+1.2,.66,0,.6])}
};
const left=o=>o.tta-o.t;
const slideX=(o,v)=>o.woke?o.x-o.dir*v*left(o):o.x-o.dir*v*KIT[o.type].wake;
const rollZ=(o,v)=>o.woke?v*left(o):v*KIT[o.type].wake;
const doorY=o=>o.woke?mix(1.14,3.5,smooth((left(o)-.45)/1.5)):3.5;
const backX=o=>o.side*(o.woke?mix(2.95,7.4,smooth((left(o)-.35)/1.2)):7.4);
const ballY=(o,i)=>.3+.62*Math.abs(sin(o.t*3.3+i*1.2));
const wreckAt=o=>{const a=(o.woke?cos(1.75*left(o)):.2)*o.side*.56;return [6.6*sin(a),7.75-6.75*cos(a)]};
const dropY=(o,i)=>{if(!o.woke)return 9;const t=o.t-(i*.17);const land=o.tta-.62;return t>=land?0:clamp(9*(1-((t-land+.62)/.62)**2),0,9)};
const bikeZ=o=>o.woke?-32*left(o):-90;
const pressY=(o,i)=>{if(!o.woke)return 3.1;const u=(o.t*1.15+i*.32)%1,land=o.tta-.5;return o.t>land?0:u<.16?3.1*(1-(u/.16)**2):u<.4?0:3.1*smooth((u-.4)/.5)};
const shotY=o=>{if(!o.woke)return 6;const u=clamp(o.t/Math.max(.35,o.tta-.5));return u>=1?0:4.6*sin(PI*Math.min(1,u*.86+.14))};
// What belongs where. Repeats raise the odds.
const cast={
 city:'cross reverse hurdle carpet guard karak pit edge oncoming trailer crates bin roller heist',
 home:'carpet sofa karak roller hurdle shutter edge bin reverse pit guard',
 lawn:'karak hurdle roller pipe balls edge pit bin stalls guard',
 coast:'barrels karak pipe pit guard oncoming hurdle edge roller bin heist',
 gate:'stalls carpet cross shutter pit heist jersey trailer guard',
 banks:'cross oncoming trailer drop wreck guard pit reverse heist roller',
 metro:'oncoming cross wreck drop trailer roller pit guard bike pipe heist',
 tunnel:'oncoming jersey pipe roller hurdle pit guard',
 bridge:'pipe wreck drop pit edge guard roller oncoming heist',
 port:'drop wreck barrels guard shutter pit edge pipe roller bin',
 sand:'bike camel boulder bike sand pit edge bike roller hurdle',
 rock:'boulder sand bike pit edge pipe boulder roller',
 souk:'carpet sofa heist stalls guard shutter bin roller karak',
 pitch:'balls hurdle guard heist pipe balls roller hurdle',
 under:'pipe guard pit shutter roller hurdle edge heist',
 oasis:'camel bike sand boulder pit edge bike stalls guard',
 cave:'boulder pit edge pipe hurdle boulder roller',
 kuwait:'cross oncoming heist trailer pit drop guard edge wreck roller bin',
 room:'sofa carpet hurdle heist bin',
 plant:'press roller guard heist press pit pipe drop press hurdle edge',
 sea:'pit'
};
const chaseCast={bottle:'shot hurdle pit shot jersey edge',car:'hurdle shot pit jersey shot edge',can:'hurdle shot pit edge jersey',truck:'shot hurdle shot pit edge',drone:'shot shot hurdle pit edge',ice:'shot hurdle edge shot pit',engine:'shot hurdle pit shot jersey edge'};
// Opening stage is laid out by hand so that it teaches one idea at a time.
const firstRun='hurdle hurdle crates pipe bin jersey carpet pit guard hurdle sofa pipe roller edge cross hurdle heist pit karak trailer oncoming stalls shutter bin roller cross';
// Majlis corridors: the street runs straight through the house.
function indoorRuns(){
 if(stage.boss)return [];
 if(!stage.i)return [[320,368]];
 const r=[];for(let i=0;i<6;i++)if(stage.zones[i]==='home'&&r.length<1){const a=Math.ceil((L*i/6+30)/12)*12;r.push([a,a+48])}
 return r
}
let halls=[];
const indoors=z=>halls.some(([a,b])=>z>a&&z<b);
const place=z=>indoors(z)?'room':zone(z);
function coursePlan(){
 course=[];loot=[];halls=indoorRuns();
 let seed=stage.i*977+131;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,pick1=a=>a[Math.floor(rnd()*a.length)];
 const hard=clamp(stage.pos/20),boss=stage.boss,sea=stage.i===19,at=dispatch[stage.i],bags={},recent=[];
 const script=!stage.i?firstRun.split(' '):null,lanes=[-2.75,0,2.75],knots=[[0,0],[12,0]];
 const draw=m=>{if(boss)m=boss;const src=boss?chaseCast[boss]:cast[m]||cast.city;let b=bags[m];if(!b?.length){b=bags[m]=src.split(' ');for(let i=b.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[b[i],b[j]]=[b[j],b[i]]}}
  let i=b.findIndex(t=>!recent.includes(t));if(i<0)i=0;return b.splice(i,1)[0]};
 const busy=z=>at&&z>at-22&&z<at+122;
 let z=boss?46:40,n=0;
 const end=L-(sea?24:PLACES[stage.i]?.[4]?48:40);
 while(z<end){
  if(busy(z)){z+=6;continue}
  // Nothing wide or wheeled fits near a doorway, and pits never open indoors.
  const near=halls.some(([a,b])=>Math.abs(z-a)<11||Math.abs(z-b)<11),room=indoors(z);
  if(near){z+=6;continue}
  let type=sea?'pit':script&&n<script.length?script[n]:n||boss?draw(place(z)):'hurdle';n++;
  if(room&&!cast.room.split(' ').includes(type))type=pick1(['sofa','carpet','hurdle']);
  if(type==='bike'&&[10,20,30].some(v=>['tunnel','under','cave'].includes(zone(z-v))))type='guard';
  // Nobody can slide while riding, so low bars stay out of those stretches.
  const ride=[-14,0,14].some(v=>journeyRide(stage.i,z+v));
  if(ride&&KIT[type]?.act==='slide')type=rnd()<.5?'hurdle':'crates';
  recent.push(type);if(recent.length>3)recent.shift();
  const side=rnd()<.5?-1:1,o={z,type,side,dir:rnd()<.5?-1:1,x:0,t:0,tta:0,w:0,kind:'actor',seed:rnd()};
  let line=0;
  if(type==='pit'||type==='edge'){
   o.kind='pit';const full=type==='pit';
   o.w=sea?9:full?8.66:5.1;o.x=full?0:side*1.75;o.span=sea?4+1.15*rnd():full?mix(3.5,5.5,clamp(hard*.7+rnd()*.4)):6.4;line=full?0:-side*2.5
  }else if(type==='hurdle'||type==='jersey'){
   const open=n>3&&rnd()<.5?Math.floor(rnd()*3):-1;o.at=lanes.filter((_,i)=>i!==open);line=open<0?0:lanes[open]
  }else if(['crates','stalls','drop','shot','guard','press'].includes(type)){
   const open=Math.floor(rnd()*3);o.at=lanes.filter((_,i)=>i!==open);if(type==='shot'&&rnd()<.4)o.at=[o.at[0]];line=lanes[open]
  }else if(type==='barrels'||type==='balls'){
   const open=Math.floor(rnd()*3);o.at=lanes.filter((_,i)=>i!==open);line=lanes[open]
  }else if(type==='sand'||type==='boulder'||type==='oncoming'){o.x=side*(type==='sand'?1.2:1.35);line=-side*2.1}
  else if(type==='roller'){o.x=side*1.75;line=-side*2.75;o.red=rnd()<.5}
  else if(type==='heist')o.red=rnd()<.5;
  else if(type==='bike'){o.x=side*1.45;line=-side*2.3;o.red=rnd()<.5}
  else if(type==='bin'){const at=Math.floor(rnd()*3);o.at=[lanes[at]];line=lanes[at?0:2]}
  else if(type==='wreck'||type==='reverse')line=-side*2.5;
  else if(['sofa','karak','camel','cross'].includes(type)){o.x=side*(type==='cross'?1.9:1.7);line=-side*2.75}
  o.line=line;course.push(o);
  knots.push([z-7,line],[z+5,line]);
  let gap=mix(31,23,hard)+rnd()*5;
  if(boss)gap=mix(30,24,hard);if(sea)gap=24.5+rnd()*3;
  // Later stages chain a jump straight into a slide.
  if(!boss&&!sea&&hard>.2&&rnd()<.16+.24*hard&&!['trailer','pit'].includes(type))gap=mix(18,15,hard);
  z+=gap
 }
 knots.push([L+20,0]);
 for(let z=8,i=1;z<L-16;z+=stage.boss?4.6:2.9){
  // Cans come in trails with a breath between them.
  if(!boss&&!sea&&Math.floor(z/2.9)%9>6)continue;
  while(knots[i][0]<z)i++;
  const [a,x]=knots[i-1],[b,X]=knots[i],o=course.find(o=>Math.abs(o.z-z)<6.6);let y=.95;
  const act=o&&(o.kind==='pit'?(o.type==='pit'?'jump':''):KIT[o.type].act);
  const over=act==='jump'&&(o.type==='pit'||o.at?.some(v=>Math.abs(v-o.line)<1));
  if(over)y=Math.max(.95,2.45-.047*(z-o.z)**2);
  if(act==='slide')y=Math.abs(z-o.z)<4?.45:.95;
  let tx=mix(x,X,smooth((z-a)/Math.max(1,b-a)));
  if(at&&z>at-8&&z<at+122){const k=smooth((z-at+8)/10)*(1-smooth((z-at-96)/24));tx=mix(tx,0,k);if(z>at+9&&z<at+98)y=1.793}
  loot.push({z,x:tx,y})
 }
}
const wakeUp=(o,s)=>{
 const k=KIT[o.type];if(o.woke||!k?.wake)return;
 const tta=(o.z-s.d)/Math.max(9,s.speed);if(tta>k.wake)return;
 o.woke=1;o.t=0;o.tta=Math.max(.9,tta);
 if(o.type==='oncoming')sfx('pass',.34,1.1,o.x*.2);
 if(o.type==='cross')sfx('pass',.4,1,-o.dir*.7);
 if(o.type==='reverse')for(let i=0;i<3;i++)fx(1180,1180,.11,.03,'square',i*.26);
 if(o.type==='shutter')sfx('door',.34,.8);
 if(o.type==='boulder'||o.type==='barrels')sfx('drum',.5,o.type==='boulder'?.6:1.1,o.x*.2);
 if(o.type==='roller')sfx('drum',.42,1.5,o.x*.2);if(o.type==='heist')sfx('tin',.3,.6);if(o.type==='press')sfx('switch',.4,.6);
 if(o.type==='bike'){sfx('diesel',.5,1.7,o.x*.2);fx(980,980,.12,.05,'square');fx(980,980,.12,.05,'square',.2)}
 if(o.type==='shot')sfx('air',.4,.8);if(o.type==='drop')sfx('switch',.4,.7)
};
// Returns true when the runner was knocked over.
function hazards(s,dt){
 const body=s.duck>.45?.82:1.72,hx=.27,hz=.22;
 for(const o of course){
  if(o.kind==='pit'){if(!o.used)overGap(s,o);if(s.fall)return true;continue}
  const k=KIT[o.type],gap=o.z-s.d;
  if(o.woke){const a=o.t;
   // Keep every moving hazard on schedule when the runner speeds up or slows down, so the announced line stays safe.
   const due=gap/Math.max(9,s.speed);o.t+=dt*(gap>1.5&&left(o)>.05?clamp(left(o)/due,.55,1.8):1);
   if(o.type==='drop')o.at.forEach((_,i)=>{const land=o.tta-.62+i*.17;if(a<land&&o.t>=land){sfx('land',.5,.6,o.at[i]*.2);if(Math.abs(gap)<16)s.jolt=.22;dustAt(o.at[i],o.z)}});
   if(o.type==='press'){const u=x=>(x*1.15)%1;if(Math.abs(gap)<26&&u(o.t)<u(a)){sfx('clang',.3,.55);s.jolt=Math.max(s.jolt||0,.08);o.at.forEach(x=>dustAt(x,o.z))}}
   if(o.type==='shot'){const land=Math.max(.35,o.tta-.5);if(a<land&&o.t>=land){sfx('clang',.34,.8);s.jolt=.2;dustAt(o.at[0],o.z)}}
  }else if(gap<95)wakeUp(o,s);
  if(o.used||gap>62||gap<-14)continue;
  for(const [x,y0,y1,w,z,l] of k.boxes(o)){
   if(Math.abs(gap+z)>l+hz||Math.abs(s.x-x)>w+hx-.06||s.j>=y1-.1||s.j+body<=y0)continue;
   if(skin===6&&s.power&&s.j>1.5||s.immune)continue;
   o.used=1;
   if(s.protect>0){s.protect=s.power=0;o.gone=1;s.immune=.6;burst(s.x,1,s.d,false);fx(812,193,.24);sfx('warp',.4);return false}
   if(k.soft===2){s.bin=3.8;o.gone=1;s.jolt=.25;sfx('clang',.5,1.4);return false}
   if(k.soft){s.hit=.62;s.slow=.5;s.jolt=.25;o.kicked=1;sfx('smack',.42,1.3);burst(s.x,.4,s.d,false);return false}
   o.struck=1;o.back=k.back||k.act==='slide';knock(s,o);return true
  }
 }
 return false
}
function dustAt(x,z){for(let i=0;i<14;i++){const a=i*tau/14;sparks.push({x,y:.15,z,vx:3.4*cos(a),vy:.7+Math.random(),vz:3.4*sin(a),life:.6,max:.6,r:.42,col:'#d9c3a0',soft:1})}}
function overGap(s,o){
 if(s.d>o.z+o.span/2-.07){o.used=true;return}
 if(s.d<o.z-o.span/2+.13||Math.abs(s.x-o.x)>o.w/2-.07)return;
 if(s.j>.012||s.vy>0)return;
 s.fall={t:0,pit:o,at:s.d,drop:0};s.hp--;s.j=s.vy=s.queued=s.duck=s.slide=s.slow=s.boost=s.turbo=0;
 s.ride=s.carry=false;s.power=s.protect=0;s.dust=[];s.hit=0;
 noise(.32,.21,1320);fx(305,41,.66,.13,'triangle')
}
function sinking(s,dt){
 const f=s.fall;let prev=f.t;f.t+=dt;
 let end=f.pit.z+f.pit.span/2-.42;
 s.d=mix(f.at,Math.max(f.at,Math.min(f.at+2.28,end)),1-Math.exp(-5.4*f.t));
 s.speed=0;s.phase+=dt*9;s.lean*=.93;s.heading*=.88;
 f.drop=13*f.t*f.t;s.cameraX=mix(s.cameraX,s.x,clamp(dt*12));
 if(prev<.56&&f.t>=.56){if(stage.i===19)sfx('sea',.92);noise(.34,.36,420);fx(97,28,.27,.17)}
 playTime=Math.min(LIMIT,playTime+dt);
 if(f.t<1.15)return;
 if(s.hp<=0||playTime>=LIMIT){s.timeout=playTime>=LIMIT;finish(false);return}
 // Restart just before the gap. Cans and elapsed time are kept.
 s.d=f.pit.z-(stage.i===19?13:19);s.x=s.cameraX=s.vx=s.launch=s.j=s.vy=0;
 for(const o of course)if(o.z<f.pit.z&&o.z>s.d-4)o.used=o.gone=true;
 s.fall=null;s.history=[];s.immune=.9;s.retry=1;s.hit=0;sparks=[];target=null;
 fx(640,930,.14,.07)
}
// The nearest thing the runner must react to, with its remaining time.
function threat(s){
 let best=null;
 for(const o of course){
  const gap=o.z-s.d;if(o.used||gap<.2||gap>46)continue;
  const sec=gap/Math.max(9,s.speed);if(sec>1.9||best&&best.sec<sec)continue;
  let act,tip='';
  if(o.kind==='pit'){if(Math.abs(s.x-o.x)>o.w/2+.1)continue;act=o.type==='pit'?'jump':'dodge'}
  else{const k=KIT[o.type];act=k.act;if(o.at?.length<3&&!o.at.some(x=>Math.abs(x-s.x)<1.75))continue;if((act==='dodge'||o.type==='roller')&&!o.at&&Math.sign(s.x-o.line)*o.line>=0&&Math.abs(s.x)>.9&&Math.sign(s.x)===Math.sign(o.line))continue}
  if(act==='dodge')tip=o.line-s.x>0?'right':'left';
  best={o,sec,act,tip}
 }
 return best
}
