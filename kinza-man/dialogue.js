'use strict';
// Subtitles are timed in the performance's own clock. A cue ends on a safe
// frame before the camera cut. The score clock never advances during a scene.
const storyPlayer=(()=>{
 const movie=$('reel'),next=$('sayNext'),toggle=$('autoplay'),pane=$('speech'),sub=$('caption');
 let lines=[],row=null,auto=false,held=false,video=false,pending=false,stall=0,lastTime=-1,kind='',paused=false,epoch=0;
 const blue='#68caff',hot='#ff6678',ice='#74edff',gold='#ffda69';
 const name=k=>'كينزامان '+skins[k][0];
 const intro=[
  [0,70/24,'الليموني','موعدنا عند البرّادة، صح يا أبلو؟','#d7fa50'],
  [70/24,143/24,'أبلو','إي، بروح مشوار وبرجع لكم.',blue],
  [143/24,8.5,'الفضي','زين، لا تطوّل علينا!','#d2e8ff'],
  [8.5,11.20833,'صاعق','راقبت المرفأ… الأزرق مشى يا لهيب.',ice],
  [11.20833,14,'لهيب','خلّ الزر عليّ… بحوّلهم كلّهم لعلب!',hot],
  [14,16.75,'الذهبي','أبلو! شنو قاعد يصير لنا؟!',gold],
  [16.75,19,'صاعق','خذ العلب الست. السيارة ورا البرّادة!',ice],
  [19,23.5,'لهيب','بنفرّقهم على المكاين. ما بيحصلهم!',hot],
  [27,29.66667,'أبلو','ألو؟ وينكم يا الربع؟',blue],
  [29.66667,31.33333,'أبلو','ما ردّ… بجرّب مرّة ثانية.',blue],
  [31.33333,33.91667,'أبلو','ردّ عليّ يا خوي…',blue],
  [33.91667,36.5,'أبلو','ولا واحد يرد؟ برجع للبرّادة!',blue]
 ];
 function script(which){
  let id=stage.i,who=id?name(skin):'أبلو';
  if(which==='prologue'){
   if(!id)return intro;
   return [[0,1.71,'صاعق',reports[stage.boss],ice],
     [1.71,3.8,'لهيب',captions[stage.boss],hot]]
  }
  if(!id)return [
   [9.85,11.5,who,'وين الشباب؟ اتفقنا نلتقي هني…',blue],
   [11.5,12.36,who,'شنو هالورقة؟',blue],
   [12.36,17.043,'رسالة مجهولة','إحنا خطفنا ربعك الستّة. لا تحاول تلحقنا!',hot],
   [17.043,19.249,who,'خطفوهم؟! لحظة… في شي ورا الورقة.',blue],
   [19.249,23.314,who,'هذي خريطة رفيجي! علّم لي أماكن المكاين.',blue],
   [23.314,25.8,who,'ما بخلّيكم… أول شي المرفأ!',blue]
  ];
  if(id===20)return [[0,2.6,who,'بوابة! الإشارة من الكويت… بدشّ فيها.',ice],[3.634,5.94,who,'هذي أبراج الكويت! وصلنا.',gold]];
  if(id===17)return [[7.88,12,'فريق كينزا','رجعنا كلّنا… والمرّة الياية الموعد علينا!',gold]];
  if(stage.boss)return [[2.41,4,who,'عدّيناها! على '+chapters[stage.pos+1].country+' الحين.',gold]];
  if(stage.rescue){
   let pal=name(sceneFriend());
   return [[6.58,9,pal,'فكّيت القفل! أخيرًا شفتك يا خوي.',ice],
    [9,11.55,pal,['','الشاحنة على الجسر. أنا بلحقها!','الطريق يمرّ بالأحساء… شنو هالصوت؟','طريق دبي من البحر. يلا ننطلق!','باقي اثنين. أول إشارة في عُمان!','آخر إشارة في الكويت. شلون نلحق؟','صرنا سبعة! نرجع الرياض ونوقّفهم.'][stage.rescue],gold]]
  }
  let line=messages[id];if(!line)return [];
  return [[9.85,11.585,who,line[0],blue],[11.585,14.95,name(sceneFriend()),line[1],ice]]
 }
 const messages={
   18:['هذي آخر نخلة في الدرب…','إشارتنا من صوب استاد لوسيل!'],
   19:['وصلنا البر! من يكلّمني؟','اتبع الرصيف إلى مرسى دبي.'],
   2:['لقيت جهاز تتبّع تحت الماكينة…','شوفوا الشاحنة! خذت طريق الرياض.'],
   3:['التقطت إشارة من الربع!','أنا في الرياض… تحت جسر البرج!'],
   6:['صوتك يقطع… وينك؟','اتبع السجّاد الأحمر داخل سوق المباركية!'],
   9:['الصوت من ممرّ اللاعبين؟','طلّعوني من الاستاد! أنا عند الكورنيش.'],
   12:['سمعتك من داخل الكهف!','اتبع نور الفنار صوب سوق مطرح.'],
   15:['وينك؟ أشوف أنوار المارينا!','أنا عند البرج، في آخر الممر.']
 };
 const at=t=>lines.find(l=>t>=l[0]-1e-6&&t<l[1]-1e-6);
 function paint(line){
  if(line!==row){
   row=line;pane.hidden=sub.hidden=!line;
   if(line){
    $('speaker').textContent=line[2];sub.textContent=line[3];
    pane.style.setProperty('--ink',line[4]);next.disabled=false
   }else sub.textContent=''
  }
  next.setAttribute('data-ready',held?'1':'0')
 }
 function rate(line){
  if(!line)return 1;
  let length=line[1]-line[0];
  let read=2.36+line[3].length*.029;
  return Math.max(.39,Math.min(kind==='prologue'&&!stage.i?.973:.886,length/read))
 }
 function revert(){
  video=false;pending=false;movie.hidden=true;movie.pause?.();
  $('cinema').classList?.toggle('recorded',false)
 }
 function playback(){
  if(!video||held||paused||pending)return;
  let id=epoch;
  try{
   movie.playbackRate=rate(row);
   if(movie.paused){
    pending=true;
    const p=movie.play();
    p?.then(()=>{if(id===epoch)pending=false}).catch(()=>{if(id===epoch){pending=false;if(!held&&!paused&&!movie.seeking)revert()}})
   }
  }catch{revert()}
 }
 function modeChanged(m){
  epoch++;if(video)revert();held=paused=pending=false;stall=0;lastTime=-1;
  kind=m==='prologue'||m==='ending'?m:'';
  lines=kind?script(m):[];
  paint(kind==='prologue'?at(0):null);
  if(!kind){pane.hidden=sub.hidden=true;return}
  if(kind==='prologue'&&!stage.i&&movie.play&&movie.canPlayType?.('video/mp4')&&!movie.error){
   video=true;movie.muted=true;movie.currentTime=0;movie.hidden=false;
   $('cinema').classList?.toggle('recorded',true);
   playback()
  }
 }
 function pause(f){
  if(!kind)return;paused=f;if(!video)return;
  if(paused){movie.pause();pending=false;epoch++}else playback()
 }
 function showTime(from,to){
  if(kind==='ending'){if(!stage.boss&&stage.i!==20)finaleSound(from,to);storySound(from,to)}
  else if(stage.i)launchSound(from,to);else introSound(from,to)
 }
 function tick(s,dt){
  if(paused||held)return;
  let lead=kind==='prologue',key=lead?'movie':'end',a=s[key],len=lead?stage.i?8.05:36.5:endingTime();
  let line=at(a);
  let b=a+dt*rate(line);
  if(video){
   if(movie.error)revert();
   else if(movie.ended)b=len;
   else{
    playback();
    let tm=movie.currentTime;
    stall=lastTime===tm?stall+dt:0;lastTime=tm;
    if(stall>3.25)revert();
    else{
     if(movie.seeking)return;
     b=Math.max(a,Math.min(len,tm));
     if(b>=len-.023)b=len;
    }
   }
  }
  // A small guard leaves the last displayed frame in the current shot, including on slow screens.
  if(line&&!auto&&b>=line[1]-.104){
   b=line[1]-.104;held=true;
   if(video){
    movie.pause();pending=false;epoch++;
    if(movie.currentTime>=line[1]-.022)movie.currentTime=b
   }
  }
  if(b>a)showTime(a,b);
  s[key]=b;
  paint(at(b));
  if(lead&&b>=len){
   if(s.preview){s.d=L;s.end=stage.i?0:9.85;s.leg=6;skin=stage.i===17?order[6]:skin;screenMode('ending')}
   else skipScene()
  }else if(!lead){
   if(!s.preview&&a<len&&b>=len)sfx('paper',.4,1.12);
   if(b>=len+(s.preview?0:3.19))exitFilm()
  }
 }
 function advance(){
  if(dlg||!kind||!row)return;
  let key=kind==='prologue'?'movie':'end',t=row[1];
  held=false;state[key]=t;paint(at(t));
  if(video&&t<36.5){
   epoch++;pending=false;stall=0;
   movie.currentTime=t+.004;playback()
  }
  if(kind==='ending'&&!state.preview&&t>=endingTime())sfx('paper',.4,1.12);
  if(t>=(kind==='prologue'?(stage.i?8.05:36.5):endingTime()))tick(state,0)
 }
 function change(){
  if(dlg||!kind)return;
  auto=!auto;toggle.setAttribute('aria-pressed',String(auto));toggle.blur?.();
  if(auto&&held)advance()
 }
 next.onclick=advance;toggle.onclick=change;
 document.addEventListener('visibilitychange',()=>{
  if(kind)pause(document.hidden||!!dlg)
 });
 return {tick,modeChanged,pause,advance,change,video:()=>video,held:()=>held,auto:()=>auto,active:()=>!!kind}
})();
