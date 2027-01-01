'use strict';
// Seven acts of three scenes, like the arcade runners of the nineties: two runs
// that end at a shop with a Kinza fridge, then a chase that frees one friend.
// The freed friend plays the next act. Stage ids are kept from older versions.
const ACTS=['البحرين','السعودية','قطر','الإمارات','عُمان','الكويت','المصنع'];
const ordinal=['الأول','الثاني','الثالث','الرابع','الخامس','السادس','السابع'];
const chapters=[
[0,'البحرين','باب البحرين',0,940,'الشركتين حوّلوا كينزا إلى غراش وخطفوا ربعك. اقطع الفريج ووصل لآخر ثلاجة في برادة المنامة.','city lawn home coast gate city'],
[1,'البحرين','المرفأ المالي',0,840,'خذ الدراجة بين أبراج البنوك. حرّاس الشركة الحمرا مسكّرين الطريق.','banks banks coast banks tunnel banks'],
[2,'البحرين','الغرشة العملاقة',1,560,'أول رفيق محبوس آخر الجسر، ووراك غرشة أكبر من بيت. اركض!','bridge bridge bridge port bridge bridge',1,'bottle'],
[3,'السعودية','طريق الرياض',2,890,'عصابة البانشيات تطلع من ورا الرمل. خلّ عينك على تحذير الخطر.','sand sand rock tunnel sand rock'],
[4,'السعودية','قلب الرياض',3,900,'الحي المالي مليان غراش تتدحرج. وصل للسوبرماركت قبل يقفل.','metro banks tunnel metro lawn metro'],
[5,'السعودية','العلبة المقلّدة',3,530,'صنعوا علبة كينزا مزيّفة بحجم شاحنة. لا تخليها تطحنك!','metro metro banks metro metro metro',2,'can'],
[9,'قطر','استاد لوسيل',5,870,'من الممر تحت المدرجات إلى أرض الملعب. ثلاجة اللاعبين بعدها سليمة.','metro tunnel pitch pitch tunnel pitch'],
[10,'قطر','كورنيش الدوحة',5,910,'انزل الممر البحري عند الأبراج، وخذ الدرب صوب المرفأ.','coast metro under under coast port'],
[11,'قطر','سرب الدرونات',5,590,'درونات الشركة الزرقا ترمي غراش من فوق. العلامة الحمرا مكان الضربة.','coast metro port coast bridge coast',3,'drone'],
[19,'الإمارات','العبور البحري',5,495,'البحر بينك وبين دبي. اقفز بين المنصات العائمة.','sea sea sea sea sea sea'],
[15,'الإمارات','مرسى دبي',7,900,'من رصيف المارينا للدراجة على الجسر، وبعدها على رجولك للأبراج.','port metro bridge metro under metro'],
[16,'الإمارات','سيارات الشركتين',7,620,'سيارة حمرا وسيارة زرقا، والاثنين يبونك. اهرب بين أبراج دبي!','metro banks metro banks metro banks',4,'car'],
[12,'عُمان','جبال الحجر',6,890,'اقطع الوادي وادخل الكهف. الصخور تتدحرج من فوق.','rock oasis rock cave cave rock'],
[13,'عُمان','سوق مطرح',6,850,'درب السوق ضيّق، والحرّاس شايلين غراش بينه.','oasis home coast souk souk port'],
[14,'عُمان','الثلاجة الهاربة',6,610,'ثلاجة الشركة الزرقا صار لها رجول وترمي ثلج. اطلع من الوادي!','rock home rock oasis rock home',5,'ice'],
[6,'الكويت','أبراج الكويت',4,810,'كل ثلاجات الكورنيش صارت غراش إلا وحدة. اسبقهم لها.','coast kuwait lawn kuwait metro kuwait'],
[7,'الكويت','سوق المباركية',4,820,'ادخل السوق من بين المحلات. آخر رفيق قريب!','kuwait home souk souk souk home'],
[8,'الكويت','شاحنة الخردة',4,540,'شاحنة محمّلة غراش تلاحقك من السوق للميناء.','home souk home port kuwait port',6,'truck'],
[18,'المصنع','درب الأحساء',2,756,'سبعة ربع رايحين لمصنع الغراش. البانشيات تحرس الدرب.','oasis oasis home sand rock sand'],
[20,'المصنع','مصنع الغراش',2,620,'سيور ومكابس وغراش في كل مكان. وصل للمكينة وخرّبها.','port plant plant plant plant plant'],
[17,'المصنع','المكينة الأخيرة',3,1050,'لهيب وصاعق ركبوا المكينة ويلاحقونكم. كل واحد من السبعة يركض شوط.','metro banks metro tunnel banks metro',0,'engine']
].map(([i,country,title,skyID,len,brief,zones,rescue=0,boss=''],pos)=>({i,pos,act:Math.floor(pos/3),scene:pos%3,country,title,skyID,len,brief,zones:zones.split(' '),rescue,boss}));
const art={};for(let id of ['atlas','gulf','tiles']){art[id]=new Image();art[id].src=id+'.webp'}
// Blocking of the opening, the transformed cans and the reunion is fixed.
const lineup=Object.freeze([2,6,4,0,5,1,3]);
const friends=Object.freeze(lineup.filter(id=>id!==0));
// Only the order in which the six friends are found is shuffled.
let order=[0,1,2,3,4,5,6],cleared=0,medals=[],stage=chapters[0],practice=false,selection=0;
for(let i=6;i>1;i--){let j=1+Math.floor(Math.random()*i);[order[i],order[j]]=[order[j],order[i]]}
// Older saves counted positions in a different running order. Translate them
// through the stage ids so nobody loses progress or medals.
const OLD_PLAN=[0,1,2,3,4,5,18,9,10,11,19,15,16,12,13,14,20,6,7,8,17];
function migrate(m){
 if(m.itinerary===3)return m;
 const plan=m.itinerary?OLD_PLAN:[...Array(18).keys()],done=new Set(plan.slice(0,clamp(m.cleared||0,0,plan.length))),won={};
 (m.medals||[]).forEach((r,p)=>{if(r)won[plan[p]]=r});
 const all=done.size===plan.length;let n=0;while(n<chapters.length&&(all||done.has(chapters[n].i)))n++;
 return {...m,cleared:n,medals:chapters.map(c=>won[c.i])}
}
try{
 let m=JSON.parse(localStorage.getItem('gulf-run-2')||localStorage.getItem('gulf-run-1'));
 if(Array.isArray(m?.order)&&m.order.length===skins.length&&m.order[0]===0&&lineup.every(id=>m.order.includes(id))){
  m=migrate(m);order=m.order;cleared=clamp(m.cleared,0,chapters.length);medals=m.medals||[]
 }
}catch{}
function remember(){try{localStorage.setItem('gulf-run-2',JSON.stringify({order,cleared,medals,itinerary:3}))}catch{}}
remember();
const number=n=>String(n+1).padStart(2,'0'),color=k=>'#'+skins[k][6].toString(16).padStart(6,'0');
const squad=n=>chapters.slice(0,n).filter(c=>c.rescue).length;
function pilot(c){return c.boss==='engine'?0:order[squad(c.pos)]}
// A free-play runner may be the character whose rescue is scripted here.
// Substitute the blue lead in that slot only. This keeps all six rescues
// unique for any one free-play hero, across signal, can, dialogue and result.
function sceneFriend(c=stage,lead=skin){
 const target=c.rescue||squad(c.pos)+1;
 const id=order[target];
 return lead===id?0:id
}
function zone(z){
 if(!stage.i)return z<261?'city':z<387?'lawn':z<596?'coast':z<747?'gate':'city';
 return stage.zones[clamp(Math.floor(6*z/stage.len),0,5)]
}
const localNames={coast:'الكورنيش',rock:'الجبال',cave:'الكهف',under:'الممر البحري',tunnel:'النفق',home:'الفريج',pitch:'الملعب',lawn:'الحديقة',oasis:'الوادي',port:'المرفأ',souk:'السوق',plant:'المصنع',sand:'الصحرا',bridge:'الجسر'};
function chapterName(s){return stage.boss==='engine'?skins[skin][0]+' · '+(s.leg+1)+'/7':(localNames[zone(s.d)]||stage.title)}
function sceneImage(c,id,w,h){
 let im=art[id<4?'atlas':'gulf'];if(!im.naturalWidth)return;
 let ht=im.naturalHeight/4;
 c.drawImage(im,0,(id%4)*ht+3,im.naturalWidth,ht-6,0,0,w,h)
}
function routeMap(n=cleared,free=false){
 stopSamples();dialog();screenMode('map');practice=free;selection=Math.min(n,chapters.length-1);
 $('campaign').setAttribute('aria-pressed',!free);$('free').setAttribute('aria-pressed',free);
 $('mapTotal').textContent='أنقذت '+squad(cleared)+' من 6';
 $('route').innerHTML='';
 for(let c of chapters){
 if(!c.scene){const h=document.createElement('h3'),k=order[c.act]??0;h.className='act';h.style.setProperty('--hue',HUES[k]);h.innerHTML='<b>الدور '+ordinal[c.act]+'</b><span>'+ACTS[c.act]+'</span><i>'+(c.act<1||cleared>=c.pos||free?skins[k][0]:'؟')+'</i>';$('route').append(h)}
 let b=document.createElement('button'),locked=!free&&c.pos>cleared;
 b.className='node'+(c.boss?' danger':'')+(locked?' locked':c.pos<cleared?' done':'');
 b.innerHTML='<strong>'+(c.scene+1)+'</strong><span>'+c.title+'</span><em>'+(locked?'◆':medals[c.pos]|| (c.boss?'⚡':''))+'</em>';
 b.onclick=()=>chooseStage(c.pos);$('route').append(b)
 }
 chooseStage(selection)
}
function chooseStage(i){
 selection=i;
 let c=chapters[i],locked=!practice&&i>cleared;
 const nodes=[...$('route').querySelectorAll('.node')];nodes.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
 $('where').textContent='الدور '+ordinal[c.act]+'　/　'+(c.boss?'المطاردة':'المشهد '+(c.scene+1));
 $('chapter').textContent=c.title;$('brief').textContent=c.brief;
 $('distanceInfo').textContent=c.len+' م　 •　'+(c.boss?(c.rescue?'مطاردة وإنقاذ':'المواجهة الأخيرة'):c.i===19?'قفز بحري':c.i===20?'داخل المصنع':'ركض إلى '+PLACE_NAMES[PLACES[c.i][0]]);
 $('screening').disabled=locked;$('travel').disabled=locked;$('travel').textContent=locked?'خلّص اللي قبلها أول':practice?'العب بحرية':'ابدأ الدور';
 const who=practice&&!c.boss?chosen:pilot(c);
 $('who').textContent=c.i===17?'الفريق كامل':'كينزامان '+skins[who][0]+' · '+powers[who];$('who').style.setProperty('--hue',color(who));
 updateChart(i);if(typeof Front!=='undefined')Front.stageChanged();
 $('abilityInfo').textContent=c.i===17?'تتغيّر ميزة المربّع مع كل تبديل':powerTips[who];

 let b=nodes[i];b?.scrollIntoView?.({block:'nearest'});
 fx(410,620,.07,.02)
}
function embark(){
 if(!practice&&selection>cleared)return;
 stage=chapters[selection];begin()
}
function begin(){
 L=stage.len;shopArt=null;lastD=-1;start();
 if(!practice&&Film.has(stage,'prologue')){screenMode('prologue');state.movie=0;noise(.62,.21,700);fx(255,45,.66,.16,'triangle')}
}
function initStory(){
 $('start').onclick=$('go').onclick=()=>{unlock();routeMap()};
 $('campaign').onclick=()=>routeMap();$('free').onclick=()=>routeMap(selection,true);
 $('screening').onclick=screening; $('travel').onclick=embark;$('back').onclick=home;
 $('next').onclick=()=>routeMap(Math.min(chapters.length-1,stage.pos+(state.won&&stage.i!==17?1:0)),practice);
 $('skip').onclick=skipScene;$('toMap').onclick=()=>routeMap(stage.pos,practice);
 document.querySelectorAll('.restart').forEach(b=>b.onclick=begin);
 $('startText').textContent=cleared>0&&cleared<chapters.length?'كمّل القصة':'ابدأ القصة'
}
function conclude(won,rank){
 state.won=won;
 if(won&&!practice){
  cleared=Math.max(cleared,stage.pos+1);
  if(!medals[stage.pos]||'SABCD'.indexOf(rank)<'SABCD'.indexOf(medals[stage.pos]))medals[stage.pos]=rank;
  remember()
 }
 $('startText').textContent=cleared>0&&cleared<chapters.length?'كمّل القصة':'ابدأ القصة';
 $('ribbon').textContent='الدور '+ordinal[stage.act]+'　/　'+stage.title;
 $('resultTitle').textContent=won?(stage.i===17?'فاز فريق كينزا!':stage.rescue?'أنقذت '+skins[sceneFriend()][0]+'!':'وصلت '+PLACE_NAMES[PLACES[stage.i][0]]+'!'):state.timeout?'انتهى الوقت':'خلصت القلوب';
 $('resultSub').textContent=practice?'لعب حرّ • خارج تقدّم القصة':won?(stage.i===17?'رجعت كينزا لكل الخليج':stage.rescue?'الدور الجاي يلعبه '+skins[sceneFriend()][0]:'اللي بعده　'+chapters[stage.pos+1].title):'جرّب مرة ثانية';
 $('next').textContent=won&&stage.i!==17?'كمّل القصة':'خريطة الخليج'
}
function screening(){
 if(!practice&&selection>cleared)return;
 stage=chapters[selection];const free=practice;practice=false;begin();practice=free;state.preview=true;
 if(!Film.has(stage,'prologue')){skin=pilot(stage);state.d=L;screenMode('ending');state.end=Film.from()}
}
function exitFilm(){
 if(state.preview){routeMap(stage.pos,practice);return}
 finish(true)
}
function skipScene(){
 if(dlg)return;
 if(state.preview){routeMap(stage.pos,practice);return}
 if(mode==='prologue'){stopSamples();screenMode('countdown');state.wait=stage.i?READY:WARMUP;skin=practice&&!stage.boss?chosen:pilot(stage);ui()}
 else if(mode==='ending'){stopSamples();finish(true)}
}
function extras(s,dt){
 let was=s.ride;s.slow=Math.max(0,s.slow-dt);
 s.ride=(s.j>0||s.duck>.15)?was:journeyRide(stage.i,s.d);
 if(s.ride&&!was){noise(.25,.08,490);fx(175,530,.24)}
 if(stage.i===17){
 let leg=Math.min(6,Math.floor(7*s.d/L));
 if(leg!==s.leg){if(skin===6&&s.power){s.j=0;s.vy=0}s.leg=leg;s.power=s.protect=s.fuel=0;s.armor=true;s.history=[];s.switch=1;skin=order[leg];fx(370,1500,.51,.09);noise(.45,.17)}
 s.switch=Math.max(0,s.switch-dt)
 }
 if(stage.boss)s.gap=mix(s.gap,s.loss?0:4.1+.91*s.hp+2.4*s.turbo-3*s.hit,1-Math.exp(-dt*4))
}

const powers=['الدرع','إبطاء الوقت','المغناطيس','القفزة الهوائية','إرجاع الزمن','العلاج','الطيران'];
const powerTips=['يصدّ ضربة واحدة خلال ٤ ثوانٍ','يبطّئ الحركة ويعطيك وقت للتفادي','يسحب العلب من عرض الشارع','قفزة إضافية حتى وإنت في الجو','يرجّع آخر ثانيتين ونصف من السباق','يرجّع قلب أو يضيف قلب احتياطي','تحليق موجّه فوق العقبات لمدة ٤ ثوانٍ'];
function activate(s){
 if(!s.armor||s.power>0)return;
 if(skin===4&&s.history.length<2)return;
 if(skin===5&&s.hp>=4)return;
 s.armor=false;s.fuel=0;s.power=[4,2.4,6,.85,.64,1.25,4.6][skin];s.maxPower=s.power;
 if(skin===0)s.protect=s.power;
 if(skin===3){s.duck=s.slide=0;s.j=Math.max(.02,s.j);s.vy=8.85;s.carry=s.boost>0}
 if(skin===4){s.fall=null;s.crash=null;s.loss=0;s.rewind=s.history.slice();s.history=[];s.immune=1.2}
 if(skin===5){s.hp++;s.hit=s.slow=0}
 if(skin===6){s.baseY=s.j;s.duck=s.slide=s.queued=0;s.vy=0}
 fx(skin===4?1220:234,skin===4?94:1200,.43,.09);noise(.35,.11)
}
function powerStep(s,dt){
 s.power=Math.max(0,s.power-dt);
 if(skin!==4)return false;
 if(s.rewind){s.fall=null;
 let snap=s.rewind[Math.round((s.rewind.length-1)*smooth(s.power/.64))];
 Object.assign(s,snap.body);playTime=snap.clock;s.hit=s.loss=0;
 for(let [i,o] of course.entries())Object.assign(o,snap.flags[i]);
 for(let [i,o] of loot.entries())o.used=snap.cans[i];
 s.dust=[];sparks=[];if(!s.power){s.rewind=null;s.immune=1.2}
 return true
 }
 if(!s.loss&&!s.fall&&(!s.history.length||playTime-s.history.at(-1).clock>.045)){
  let body={};for(let k of ['d','x','vx','cameraX','lean','heading','phase','hp','count','j','vy','slide','duck','slow','ride','speed','lastStep'])body[k]=s[k];
  s.history.push({clock:playTime,body,flags:course.map(o=>({used:o.used,gone:o.gone,struck:o.struck,kicked:o.kicked,woke:o.woke,t:o.t,tta:o.tta})),cans:loot.map(o=>!!o.used)});
  if(s.history.length>46)s.history.shift()
 }
 return false
}
let padLast=[];
function pollPad(){
 let list=[];try{list=[...(navigator.getGamepads?.()||[])].filter(p=>p?.connected)}catch{}
 const pad=list[0];
 if(!pad&&!padLast.length)return;
 // العصا: لفوق وتحت لازم يكون الميل واضح، عشان ما ينط وانت تلف
 const stick=i=>list.some(p=>{const x=p.axes[0]||0,y=p.axes[1]||0;return i===14?x<-.4:i===15?x>.4:i===12?y<-.55&&-y>Math.abs(x)*1.1:i===13?y>.55&&y>Math.abs(x)*1.1:false});
 const map={0:'up',1:'down',2:'box',3:'triangle',12:'up',13:'down',14:'left',15:'right'};
 for(let i of [0,1,2,3,9,12,13,14,15]){
  let on=list.some(p=>p.buttons[i]?.pressed)||stick(i);if(on===!!padLast[i])continue;
  padLast[i]=on;const id='joy'+i;
  if(!on){turnKey(id,0);continue}
  if(i===9){pause();continue}
  if(dlg){if(!i)(dlg==='result'?$('next'):$('resume')).click();continue}
  if(mode==='menu'||mode==='garage'){Front.pad(i);if(mode==='garage'&&(i===14||i===15))press(id,map[i])}
  else if(mode==='map'){if(!i)embark();else if(i===1)home();else if(i===12||i===13)chooseStage(clamp(selection+(i===12?-1:1),0,chapters.length-1))}
  else if(mode==='ending'||mode==='prologue'){if(!i)storyPlayer.advance();else if(i===2)storyPlayer.change();else if(i===3)skipScene()}
  else press(id,map[i])
 }
 if(!pad)padLast=[]
}

