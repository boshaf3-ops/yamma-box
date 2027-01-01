'use strict';
const chapters=[
['البحرين','باب البحرين',0,940,'الربع ناطرينك عند برادة المنامة. اقطع الحديقة وفريج البيوت قبل الموعد.','city lawn home coast gate city'],
['البحرين','المرفأ المالي',0,840,'الإشارة الأولى بين أبراج البنوك. اضغط زر الماكينة وفك أسر رفيقك.','banks banks coast banks tunnel banks',1],
['البحرين والسعودية','جسر الملك فهد',1,650,'طلعت شاحنة من المرفأ. اتبعها على الجسر لين توصل للخبر.','bridge bridge bridge port bridge bridge'],
['السعودية','طريق الرياض',2,890,'آثار الشاحنة تختفي تحت الرمل. خذ طريق الصخور وادخل النفق.','sand sand rock tunnel sand rock'],
['السعودية','قلب الرياض',3,900,'في إشارة تحت برج المملكة. اقطع الحي المالي ووصل للماكينة قبلهم.','metro banks tunnel metro lawn metro',2],
['السعودية','العلبة العملاقة',3,530,'قطعوا سلاسل الإعلان! راقب التحذير وانط فوق الحواجز قبل المنعطف.','metro metro banks metro metro metro',0,'can'],
['الكويت','أبراج الكويت',4,810,'آخر إحداثية على الكورنيش. اتبع العلب صوب برج التحرير.','coast kuwait lawn kuwait metro kuwait'],
['الكويت','سوق المباركية',4,820,'بائع السجاد سمع صوت رفيقنا. فتّش بين المحلات داخل السوق.','kuwait home souk souk souk home',3],
['الكويت','شاحنة الخردة',4,540,'الشاحنة كسرت بوابة السوق! تفادَ الخشب والحمولة المتطايرة.','home souk home port kuwait port',0,'truck'],
['قطر','استاد لوسيل',5,870,'من الممر تحت المدرجات إلى أرض الملعب. الإشارة جاية من بوابة اللاعبين.','metro tunnel pitch pitch tunnel pitch'],
['قطر','كورنيش الدوحة',5,910,'انزل الممر البحري عند الأبراج. رفيقنا محبوس في الماكينة عند المرفأ.','coast metro under under coast port',4],
['قطر','سرب الدرونات',5,590,'رصدونا فوق الخليج. الغطاء الأحمر يحدّد مكان الضربة. ابتعد عنه.','coast metro port coast bridge coast',0,'drone'],
['عُمان','جبال الحجر',6,890,'اختفت الشاحنة في الجبل. اقطع الوادي وادخل الكهف قبل الغروب.','rock oasis rock cave cave rock'],
['عُمان','سوق مطرح',6,850,'صوت الاستغاثة يرجع مع صدى البحر. اتبع الطريق للسوق.','oasis home coast souk souk port',5],
['عُمان','الثلاجة الهاربة',6,610,'الماكينة تحرّكت! تفادَ عبوات الثلج واهرب من الوادي.','rock home rock oasis rock home',0,'ice'],
['الإمارات','مرسى دبي',7,900,'آخر إشارة عبر المارينا. اركب العربة وعدّ الجسر بين الأبراج.','port metro bridge metro under metro'],
['الإمارات','برج خليفة',7,950,'باقي واحد من الربع. فك أسره وخذ إحداثيات المقر في الرياض.','metro banks metro tunnel metro banks',6],
['السعودية','العودة إلى الرياض',3,1050,'وصلتوا مقرّهم في الرياض. تناوبوا على الهروب لين يحترق المحرّك.','metro banks metro tunnel banks metro',0,'engine']
].map(([country,title,skyID,len,brief,zones,rescue=0,boss=''],i)=>({country,title,skyID,len,brief,zones:zones.split(' '),rescue,boss,i}));
joinRoute();
const art={};for(let id of ['atlas','gulf','tiles','machines','harbor','vault','van','cargo']){art[id]=new Image();art[id].src=id+'.webp'}
// Blocking of the opening, the transformed cans and the reunion is fixed.
const lineup=Object.freeze([2,6,4,0,5,1,3]);
const friends=Object.freeze(lineup.filter(id=>id!==0));
// Only the order in which the six friends are found is shuffled.
let order=[0,1,2,3,4,5,6],cleared=0,medals=[],stage=chapters[0],practice=false,selection=0;
for(let i=6;i>1;i--){let j=1+Math.floor(Math.random()*i);[order[i],order[j]]=[order[j],order[i]]}
try{
 const m=JSON.parse(localStorage.getItem('gulf-run-2')||localStorage.getItem('gulf-run-1'));
 if(Array.isArray(m?.order)&&m.order.length===skins.length&&m.order[0]===0&&lineup.every(id=>m.order.includes(id))){
  order=m.order;cleared=clamp(m.cleared,0,chapters.length);medals=m.medals||[];if(!m.itinerary){medals=chapters.map(c=>medals[c.i]);if(cleared===18)cleared=chapters.length}
 }
}catch{}
function remember(){try{localStorage.setItem('gulf-run-2',JSON.stringify({order,cleared,medals,itinerary:2}))}catch{}}
remember();
const number=n=>String(n+1).padStart(2,'0'),color=k=>'#'+skins[k][6].toString(16).padStart(6,'0');
const squad=n=>chapters.slice(0,n).filter(c=>c.rescue).length;
function pilot(c){return c.i===5||c.i===17?0:order[squad(c.pos)]}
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
const localNames={coast:'الكورنيش',rock:'الجبال',cave:'الكهف',under:'الممر البحري',tunnel:'النفق',home:'الفريج',pitch:'الملعب',lawn:'الحديقة',oasis:'الوادي',port:'المرفأ',souk:'السوق'};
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
 let b=document.createElement('button'),locked=!free&&c.pos>cleared;
 b.className='node'+(c.boss?' danger':'')+(locked?' locked':c.pos<cleared?' done':'');
 b.innerHTML='<strong>'+number(c.pos)+'</strong><span>'+c.title+'</span><em>'+(locked?'◆':medals[c.pos]|| (c.boss?'⚡':c.rescue?'★':''))+'</em>';
 b.onclick=()=>chooseStage(c.pos);$('route').append(b)
 }
 chooseStage(selection)
}
function chooseStage(i){
 selection=i;
 let c=chapters[i],locked=!practice&&i>cleared;
 [...$('route').children].forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
 $('where').textContent=c.country+'　/　'+number(i);
 $('chapter').textContent=c.title;$('brief').textContent=c.brief;
 $('distanceInfo').textContent=c.len+' م　 •　'+(c.boss?'مطاردة':c.rescue?'إنقاذ':c.i===19?'قفز بحري':c.i===20?'بوابة':c.i===2?'صيانة الجسر':journeyRide(c.i,c.i===1?160:355)?'دراجة':'بحث');
 $('screening').disabled=locked;$('travel').disabled=locked;$('travel').textContent=locked?'أكمل المحطة '+number(cleared):practice?'العب بحرية':'ابدأ المحطة';
 const who=practice&&!c.boss?chosen:pilot(c);
 $('who').textContent=c.i===17?'الفريق كامل':'كينزامان '+skins[who][0]+' · '+powers[who];$('who').style.setProperty('--hue',color(who));
 updateChart(i);if(typeof Front!=='undefined')Front.stageChanged();
 $('abilityInfo').textContent=c.i===17?'تتغيّر ميزة المربّع مع كل تبديل':powerTips[who];

 let b=$('route').children[i];b?.scrollIntoView?.({block:'nearest'});
 fx(410,620,.07,.02)
}
function embark(){
 if(!practice&&selection>cleared)return;
 stage=chapters[selection];begin()
}
function begin(){
 L=stage.len;shopArt=null;lastD=-1;start();
 if(!stage.i||stage.boss){screenMode('prologue');state.movie=0;noise(.62,.21,700);fx(255,45,.66,.16,'triangle')}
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
 $('ribbon').textContent=stage.title+'　/　'+number(stage.pos);
 $('resultTitle').textContent=won?(stage.i===17?'فاز فريق كينزا!':stage.boss?'نجوت من المطاردة!':stage.rescue?'أنقذت '+skins[sceneFriend()][0]+'!':'وصلت!'):state.timeout?'انتهى الوقت':'خلصت القلوب';
 $('resultSub').textContent=practice?'لعب حرّ • خارج تقدّم القصة':won?(stage.i===17?'رجعوا الربع كلهم': 'المحطة الجاية　'+chapters[stage.pos+1].title):'جرّب مرة ثانية';
 $('next').textContent=won&&stage.i!==17?'الخريطة والمحطة التالية':'خريطة الخليج'
}
function screening(){
 if(!practice&&selection>cleared)return;
 stage=chapters[selection];begin();state.preview=true;
 if(stage.i&&!stage.boss){skin=pilot(stage);state.d=L;screenMode('ending');state.end=stage.i===20?0:stage.rescue?1.02:9.85}
}
function exitFilm(){
 if(state.preview){routeMap(stage.pos,practice);return}
 finish(true)
}
function skipScene(){
 if(dlg)return;
 if(state.preview){routeMap(stage.pos,practice);return}
 if(mode==='prologue'){stopSamples();screenMode('countdown');state.wait=stage.i?READY:WARMUP;ui()}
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
 let pad;try{pad=navigator.getGamepads?.()?.find(p=>p?.connected)}catch{}
 if(!pad&&!padLast.length)return;
 const map={0:'up',1:'down',2:'box',3:'triangle',12:'up',13:'down',14:'left',15:'right'};
 for(let i of [0,1,2,3,9,12,13,14,15]){
  let on=!!pad?.buttons[i]?.pressed;if(on===!!padLast[i])continue;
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

