globalThis.window=globalThis;
const root=new URL('..',import.meta.url).href;
await import(root+'js/data.js'); await import(root+'js/engine.js');
const E=window.MajlisEngine, D=window.MAJLIS_DATA, IDS=Object.keys(D.chars);
const assert=(c,m)=>{if(!c)throw new Error('ASSERT '+(m||''))}; assert.equal=(a,b,m)=>{if(a!==b)throw new Error('EQ '+a+' != '+b+' '+(m||''))};
function mk(a,b,training=true,human2=false,stage=0){return new E.Match({data:D,p1:{id:a,human:true},p2:{id:b,human:human2},stage,training,rand:()=>0.3})}
function run(m,sec,i1,i2,each){for(let t=0;t<sec;t+=1/60){m.step(1/60,[i1&&i1(t)||E.IN0,i2&&i2(t)||E.IN0]);each&&each(m)}}
const P=(o)=>Object.assign({},E.IN0,o);
const once=o=>{let d=false;return ()=>{if(d)return;d=true;return P(o)}};
const ready=(a='solar',b='flash',tr=true,h2=false,d=120)=>{const m=mk(a,b,tr,h2);run(m,2.65);assert.equal(m.phase,'fight');m.f[0].x=600;m.f[1].x=600+d;return m};
assert.equal(IDS.length,17);
// basic hits
for(const [o,dmg] of [[{psquare:1},6],[{pcircle:1},9],[{psquare:1,down:1},11],[{pcircle:1,down:1},8]]){
  const m=ready(); run(m,.8,once(o)); assert.equal(100-m.f[1].hp,dmg,JSON.stringify(o)); }
// one punch: hit reaction then back to idle, no knockdown
let m=ready(); let seen=new Set(); run(m,1,once({psquare:1}),null,x=>seen.add(x.f[1].state)); assert(seen.has('hit')&&!seen.has('fall'),'single'); assert.equal(m.f[1].state,'idle');
// 5 consecutive punches knock down, 4 do not
m=ready(); let falls=0,n=0;
for(let i=0;i<5;i++){ m.f[0].x=600;m.f[1].x=720; run(m,.55,once({psquare:1}),null,x=>{if(x.f[1].state==='fall')falls++}); n++; if(i===3)assert.equal(falls,0,'fell early'); }
assert(falls>0,'5th punch knocks down'); run(m,3); assert.equal(m.f[1].state,'idle','gets up');
// blocked combo: no fall
m=mk('flash','solar',true,true);run(m,2.65);m.f[0].x=600;m.f[1].x=800;let fell=false;run(m,2,once({pcombo:1}),()=>P({down:1}),x=>{if(x.f[1].state==='fall')fell=true});assert(!fell&&m.f[1].hp<100&&m.f[1].hp>90,'blocked combo '+m.f[1].hp);
// every fighter: combo & super land, full damage, and knock down after the last hit
const DMG={solar:[21,37],flash:[19,38],gamer:[21,36],ember:[20,35],gale:[20,37],pixl:[20,30],alba:[22,36],ai:[20,36],rose:[20,35],feast:[21,36],ammar:[22,35],boku:[23,37],osama:[23,39],bushafi:[20,36],aftan:[17,30],tokhm:[21,34],khu:[25,38]};
for(const c of IDS){ for(const [j,mv] of ['combo','super'].entries()){
  const m=ready(c,'flash',false,false,300); m.f[1].x=900; m.slots[1].human=true; m.f[0].energy=100; let fell=false;
  run(m,3.5,once(mv==='combo'?{pcombo:1}:{ptriangle:1}),null,x=>{if(x.f[1].state==='fall')fell=true});
  const dmg=100-m.f[1].hp; console.log(c,mv,'dmg',dmg,fell?'knockdown':'');
  assert.equal(dmg,DMG[c][j],c+' '+mv); assert(fell,c+' '+mv+' knockdown');
}}
// ai ground lightning can be jumped
m=mk('ai','solar',true,true);run(m,2.65);m.f[0].x=500;m.f[1].x=900;let jumped=false;
run(m,2,once({pcombo:1}),()=>{const p=m.proj[0];if(p&&!jumped&&Math.abs(p.x-m.f[1].x)<150){jumped=true;return P({pup:1,up:1})}});assert.equal(m.f[1].hp,100,'jump over bolt');
// fire: full length, must jump or duck; standing guard does not help
const fire=(move,def,dist=900)=>{const m=ready('feast','solar',false,false,dist);m.slots[1].human=true;m.f[0].x=250;m.f[1].x=250+dist;m.f[0].energy=100;run(m,3,once(move),def&&(()=>def(m)));return 100-m.f[1].hp};
const away=m=>P({right:1});                                   // دفاع واقف
const duck=()=>P({down:1});
let jd=false;const jump=m=>{const s=m.streams[0];if(s&&!jd){jd=true;return P({pup:1,up:1})}return E.IN0};
for(const [mv,d] of [[{pcombo:1},21],[{ptriangle:1},36]]){ assert.equal(fire(mv),d,'fire reaches far'); assert.equal(fire(mv,away),d,'standing guard fails'); assert.equal(fire(mv,duck),0,'duck'); jd=false; assert.equal(fire(mv,jump),0,'jump'); assert.equal(fire(mv,null,1000),d,'very far'); }
// shafe (ember) strikes reach the far side, both directions
for(const mv of [{pcombo:1},{ptriangle:1}]){ for(const flip of [false,true]){ const m=ready('ember','solar',false,false,900);m.slots[1].human=true;m.f[0].x=flip?1300:300;m.f[1].x=flip?300:1300;m.f[0].energy=100;run(m,3,once(mv));assert(m.f[1].hp<=80,'ember reach '+JSON.stringify(mv)+flip+' '+m.f[1].hp);} }
// super needs energy
m=ready('solar','flash',false);m.f[0].energy=74;run(m,.1,()=>P({ptriangle:1}));assert(m.f[0].state!=='attack','no super');
m.f[0].energy=75;run(m,.05,()=>P({ptriangle:1}));assert.equal(m.f[0].state,'attack');assert.equal(m.f[0].energy,0);
// الكومبو: □ ○ مرتين
m=ready('gale','solar',true,false,400);
for(let i=0;i<2;i++){run(m,.05,()=>P({psquare:1}));run(m,.05,()=>P({pcircle:1}));assert(i===1||m.f[0].action.name!=='combo','one pair is not enough');run(m,.05)}
assert.equal(m.f[0].action&&m.f[0].action.name,'combo','chord');
// double tap: run forward, backdash
m=ready('solar','flash',true,false,500);run(m,1/60,()=>P({pright:1,right:1}));run(m,.08);run(m,1/60,()=>P({pright:1,right:1}));assert.equal(m.f[0].state,'run');let x0=m.f[0].x;run(m,.3,()=>P({right:1}));assert(m.f[0].x-x0>140,'run speed');run(m,.05);assert.equal(m.f[0].state,'idle');
x0=m.f[0].x;run(m,1/60,()=>P({pleft:1,left:1}));run(m,.08);run(m,1/60,()=>P({pleft:1,left:1}));assert.equal(m.f[0].state,'backdash');run(m,.7);assert(x0-m.f[0].x>170,'backdash distance');assert.equal(m.f[0].state,'idle');
// jump & air attacks
m=ready('ember','gale');run(m,1/60,()=>P({pup:1,up:1}));let maxy=0;run(m,1.3,null,null,x=>maxy=Math.max(maxy,x.f[0].y));assert(maxy>120&&m.f[0].y===0);
for(const k of [{pcircle:1},{psquare:1}]){m=ready('solar','flash',true,false,100);run(m,1/60,()=>P({pup:1,up:1}));run(m,.3);run(m,.5,once(k));assert(m.f[1].hp<100,'air '+JSON.stringify(k));}
// block chip
m=ready('solar','flash',true,true);run(m,.5,once({psquare:1}),()=>P({down:1}));assert.equal(m.f[1].hp,98);
// KO: freeze -> slow fall -> stays down until reset
m=ready('solar','flash',false,false);m.slots[1].human=true;m.f[1].hp=5;const log=[];run(m,.6,once({psquare:1}),null,x=>{if(x.phase==='ko'&&log[log.length-1]!==x.koStage)log.push(x.koStage)});
let fallT=0,downT=0;run(m,8,null,null,x=>{if(x.phase==='ko'){if(log[log.length-1]!==x.koStage)log.push(x.koStage);if(x.koStage==='fall')fallT+=1/60;if(x.koStage==='down')downT+=1/60} if(x.round===1&&(x.phase==='ko'&&x.koStage==='down'||x.phase==='roundend'))assert.equal(x.f[1].state,'ko')});
console.log('ko stages',log.join('>'),'fall',fallT.toFixed(2),'down',downT.toFixed(2),'round',m.round,m.score);
assert.equal(log.join('>'),'freeze>fall>down');assert(fallT>1&&downT>=1.5);assert(m.score[0]===1&&m.round===2);assert.equal(m.f[1].hp,100);assert.equal(m.f[1].state,'idle');
// training KO refills
m=ready();m.f[1].hp=3;m.f[1].lastHit=m.now;run(m,.5,once({psquare:1}));run(m,4);assert.equal(m.f[1].hp,100);assert.equal(m.f[1].state,'idle');
// time up
m=ready('solar','flash',false);m.slots[1].human=true;m.f[1].hp=50;m.time=.05;run(m,3);assert(m.score[0]===1,'time up');
// cpu vs cpu: every pair runs to completion without exceptions
for(let i=0;i<10;i++){m=new E.Match({data:D,p1:{id:IDS[i],human:false},p2:{id:IDS[(i+3)%10],human:false},stage:i%9,training:false,difficulty:i%2?'hard':'normal',rand:Math.random});run(m,400);assert(m.matchWinner>=0,'match ends '+IDS[i]+' '+m.phase+' '+m.score);assert(m.f.every(f=>Number.isFinite(f.x)&&Number.isFinite(f.y)));}
console.log('OK');

// الثلاثة الجدد
{ // ضربة أسامة الخفيفة سيف أطول وأقوى
  const m=ready('osama','solar',true,false,185); run(m,.8,once({psquare:1})); assert.equal(100-m.f[1].hp,8,'sword'); }
for(const side of [false,true]){ // ناقلة بوكو والهلال يوصلون لآخر الساحة من الجهتين
  for(const [c,mv,d] of [['boku',{ptriangle:1},37],['osama',{ptriangle:1},39]]){ const m=ready(c,'solar',false,false,1100); m.slots[1].human=true; m.f[0].x=side?1400:250; m.f[1].x=side?300:1350; m.f[0].energy=100; run(m,4,once(mv)); assert.equal(100-m.f[1].hp,d,c+' far '+side); } }
{ // الناقلة كبيرة: ما تنقفز
  const m=ready('boku','solar',false,false,700); m.slots[1].human=true; m.f[0].x=300; m.f[1].x=1000; m.f[0].energy=100; let j=false;
  run(m,4,once({ptriangle:1}),()=>{const p=m.proj[0]; if(p&&!j&&Math.abs(p.x-m.f[1].x)<400){j=true;return P({pup:1,up:1})} return E.IN0}); assert.equal(m.f[1].hp,63,'jump tanker '+m.f[1].hp); }
{ // تنقطع ضربة قريبة؟ لا، الناقلة تطلع دايماً
  const m=ready('boku','solar',false,false,150); m.slots[1].human=true; m.f[0].x=600; m.f[1].x=750; m.f[0].energy=100; let seen=false; run(m,4,once({ptriangle:1}),()=>P({psquare:1}),x=>{if(x.proj.length)seen=true}); assert(seen,'tanker always comes'); }
{ // ضغطة وقت توقف الضربة تنحفظ
  const m=ready('solar','flash',false,false,150); m.hitstop=0.05; run(m,.3,once({psquare:1})); assert.equal(100-m.f[1].hp,6,'held press '+m.f[1].hp); }
for(const d of [150,300,500,800]) { // المرساة تنزل على الخصم من قريب وبعيد
  const m=ready('boku','solar',false,false,d); m.slots[1].human=true; m.f[0].x=300; m.f[1].x=300+d; run(m,3,once({pcombo:1})); assert.equal(100-m.f[1].hp,23,'anchor '+d+' '+m.f[1].hp); }
{ // دراجة عمار تعبر الخصم، وإذا صدها توقف عنده
  let m=ready('ammar','solar',false,false,400); m.slots[1].human=true; m.f[0].x=300; m.f[1].x=700; m.f[0].energy=100; run(m,3,once({ptriangle:1})); assert.equal(100-m.f[1].hp,35); assert(m.f[0].x>m.f[1].x-60,'bike passes '+m.f[0].x+' '+m.f[1].x);
  m=ready('ammar','solar',false,false,400); m.slots[1].human=true; m.f[0].x=300; m.f[1].x=700; m.f[0].energy=100; run(m,3,once({ptriangle:1}),()=>P({down:1})); assert(m.f[1].hp>85&&m.f[1].hp<100,'blocked bike '+m.f[1].hp); assert(m.f[0].x<m.f[1].x,'bike stops'); }
// الكمبيوتر يلعب بالثلاثة بدون أخطاء
for(const c of ['ammar','boku','osama']) for(const d of ['easy','hard']){ const m=new E.Match({data:D,p1:{id:c,human:false},p2:{id:'boku',human:false},stage:12,difficulty:d}); let ev=new Set(); run(m,120,null,null,x=>x.events.forEach(e=>ev.add(e.type))); assert(ev.has('hit')&&ev.has('combo'),'ai '+c+' '+[...ev]); }
{ // ✕ ينط، وبالاتجاه، وما يضرب
  const m=ready('solar','flash',true,false,120); run(m,1/60,()=>P({pcross:1,right:1})); let top=0; run(m,1.2,null,null,x=>top=Math.max(top,x.f[0].y)); assert(top>120,'cross jumps'); assert.equal(m.f[1].hp,100); }
{ // ○ بعدها □ (بالعكس) ما تسوي كومبو
  const m=ready('solar','flash',true,false,500); for(let i=0;i<3;i++){run(m,.05,()=>P({pcircle:1}));run(m,.4);run(m,.05,()=>P({psquare:1}));run(m,1)} assert(!m.f[0].action||m.f[0].action.name!=='combo','reverse order'); }
console.log('NEW OK');
