'use strict';
const LIMIT=90,BOOST_TAP=2.4;
const icons={
star:'<path d="m12 2 3 6.6 7 .8-5.200 4.800 1.400 7L12 17.700 5.800 21.200l1.400-7L2 9.400l7-.8Z" fill="currentColor" stroke="none"/>',
boost:'<path d="M14 1 3 14h7l-1 9 12-14h-8Z" fill="currentColor" stroke="none"/>',
play:'<path fill="currentColor" stroke="none" d="M5 3Q5 1 7 2L21 11Q22 12 21 13L7 22Q5 23 5 21Z"/>',
pause:'<path stroke-width="4" d="M8 5v14M16 5v14"/>',
full:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
sound:'<path d="m3 9 4 0 5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q6 7 0 14"/>',
mute:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
gear:'<path d="m10 2-.65 2.5L7.1 5.8l-2.5-.6-2 3.5 1.8 1.9v2.8l-1.8 1.9 2 3.5 2.5-.6 2.25 1.3L10 22h4l.65-2.5 2.25-1.3 2.5.6 2-3.5-1.8-1.9v-2.8l1.8-1.9-2-3.5-2.5.6-2.25-1.3L14 2Z"/><circle cx="12" cy="12" r="3.3"/>',
cup:'<path d="M7 3h10v5q0 7-5 7T7 8V3ZM7 5H3q0 7 5 7m9-7h4q0 7-5 7M12 15v5m-5 1h10"/>',
pad:'<path d="M7 5h10q4 0 5 12 0 4-4 1l-3-3H9l-3 3q-4 3-4-1Q3 5 7 5zM6 10h4M8 8v4m7-1h.1m2-2h.1"/>',
suit:'<path d="M7 3l-5 3v5l4-1v10h12V10l4 1V6l-5-3q-5 6-10 0Z"/>',
heart:'<path fill="currentColor" stroke="none" d="M12 22 3 13C-4 5 6-2 12 5c6-7 16 0 9 8Z"/>',
x:'<path d="M5 5l14 14M19 5 5 19"/>',
head:'<path fill="currentColor" stroke="#04103a" stroke-width="1.3" d="M12 1.500C6 1.500 3.300 5.600 3.500 11c.2 5.400 3.700 10.500 8.500 11.500 4.800-1 8.300-6.100 8.500-11.500C20.700 5.600 18 1.500 12 1.500Z"/><path fill="#04103a" stroke="none" d="M4.600 9.300 11 11.600v3L6.400 13.400ZM19.400 9.300 13 11.600v3l4.600-1.200Z"/><path stroke="#fff" stroke-width="1.5" d="M12 2v5.500"/>',
flag:'<path fill="#fff" stroke="none" d="M4 2h2v20H4z"/><path fill="#fff" stroke="#04103a" stroke-width=".8" d="M6 3h15v10H6z"/><path fill="#04103a" stroke="none" d="M6 3h3.800v3.300H6zM13.500 3h3.800v3.300h-3.800zM9.800 6.300h3.700v3.400H9.800zM17.300 6.300H21v3.400h-3.700zM6 9.700h3.800V13H6zM13.500 9.700h3.800V13h-3.800z"/>',
p0:'<path fill="currentColor" stroke="none" d="M12 1 21 4.500v7C21 17 17 21 12 23 7 21 3 17 3 11.500v-7Z"/><path stroke="#04103a" stroke-width="2.4" d="m8 12 3 3 5-6"/>',
p1:'<circle cx="12" cy="13" r="8.500" stroke-width="2.600"/><path stroke-width="2.600" d="M12 8.500V13l3.500 2M9 1.800h6"/>',
p2:'<path stroke-width="4.400" stroke-linecap="butt" d="M5.500 3v9.500a6.500 6.500 0 0 0 13 0V3"/><path stroke="#fff" stroke-width="4.400" stroke-linecap="butt" d="M5.500 3v3.500M18.500 3v3.500"/>',
p3:'<path stroke-width="3.400" d="m5 11 7-7 7 7M5 20l7-7 7 7"/>',
p4:'<path stroke-width="2.800" d="M4 12a8.500 8.500 0 1 0 3-6.500M3.500 2.500 4.300 8l5.400-.9"/>',
p5:'<path fill="currentColor" stroke="none" d="M8.500 2h7v6.500H22v7h-6.500V22h-7v-6.500H2v-7h6.500Z"/>',
p6:'<path fill="currentColor" stroke="none" d="M12 21c-1-5-2-7-5-7.500C3.500 13 1 9 1 4c4 1 8.500 3 11 8 2.500-5 7-7 11-8 0 5-2.500 9-6 9.500-3 .5-4 2.500-5 7.500Z"/>',
left:'<path d="M20 12H4m7-7-7 7 7 7"/>',right:'<path d="M4 12h16m-7-7 7 7-7 7"/>',down:'<path d="M12 4v16m-7-7 7 7 7-7"/>',up:'<path d="M12 20V4m-7 7 7-7 7 7"/>'};
function icon(name){return '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>'}
document.querySelectorAll('[data-icon]').forEach(b=>b.innerHTML=icon(b.dataset.icon));
const show=(id,visible)=>$(id).hidden=!visible;
let mode='menu',dlg='',audio=null,soundOn=true,skin=0,chosen=0,spin=0,L=940,course=[],loot=[],sparks=[],playTime=0,state,record=0,now=0,frame=performance.now();
function save(){try{localStorage.setItem('kinza-m1',JSON.stringify({record,chosen,options,soundOn}))}catch{}}
try{let data=JSON.parse(localStorage.getItem('kinza-m1'));if(data){record=data.record||0;skin=chosen=data.chosen||0;Object.assign(options,data.options);soundOn=data.soundOn!==false}}catch{}
$('quality').value=options.quality;
rasterScale=options.quality===2?.59:1;if(options.quality===2)G3.scale=.72;
$('quality').onchange=e=>{
 options.quality=+e.target.value;rasterScale=options.quality===2?.59:1;G3.scale=options.quality===2?.72:1;frameSamples=slowSamples=0;resize();save()
};
$('best').textContent=record;$('light').value=options.brightness;$('camera').value=options.camera;$('bloom').checked=options.bloom;$('shake').checked=options.shake;
$('blur').checked=options.blur;$('atmosphere').checked=options.atmosphere;
function brightness(){screenCanvas.style.filter=options.brightness==100?'none':'brightness('+options.brightness+'%)';$('lightVal').textContent=options.brightness+'%';$('menu').style.filter=screenCanvas.style.filter}
brightness();
const samples={},playing=new Set();
function prepareSfx(){
 if(!audio)return;if(samples.loading)return;samples.loading=true;
 for(let key of ['fizz','gulp','motion']){
  fetch(key+'.mp3').then(r=>r.arrayBuffer()).then(x=>audio.decodeAudioData(x)).then(b=>samples[key]=b).catch(()=>{samples.loading=false})
 }
}
function sampleSfx(name,level,duration){
 if(!soundOn||!audio)return;
 if(!samples[name]){
  if(name==='fizz'){noise(duration,.34,8400);fx(720,130,.048,.07)}
  else for(let n of [0,.48])fx(285,93,.23,.09,'sine',n);
  return
 }
 let source=audio.createBufferSource(),gain=audio.createGain();source.buffer=samples[name];
 gain.gain.value=level;source.connect(gain);gain.connect(audio.destination);playing.add(source);source.onended=()=>playing.delete(source);
 let t=audio.currentTime;
 gain.gain.setValueAtTime(level,t+duration*.83);gain.gain.linearRampToValueAtTime(0,t+duration);
 source.start(t,0,duration)
}
function stopSamples(){for(let src of playing)src.stop();playing.clear()}
function finaleSound(a,b){
 const hit=t=>a<t&&b>=t;
 if(hit(1.6))noise(.26,.15,5400);
 if(hit(finishAt.button-.35)){sfx('switch',.5,.8);noise(.5,.12,1500)}
 if(hit(finishAt.take-.12)){fx(1620,1940,.105,.03,'sine');sfx('tin',.5,1.1)}
 if(hit(finishAt.take+.9))sfx('door',.3,1.3);
 if(hit(finishAt.open))sampleSfx('fizz',1.25,.55);
 if(hit(finishAt.gulp))sampleSfx('gulp',3.72,1.56);
 if(hit(finishAt.pose))sampleSfx('fizz',1.4,2.48)
}
function unlock(){try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();prepareSfx()}catch{}}
function fx(start,end,time,level=.06,type='sine',delay=0){
 if(!audio||!soundOn)return;
 let o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime+delay;o.type=type;o.frequency.setValueAtTime(start,t);o.frequency.exponentialRampToValueAtTime(end,t+time);
 v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(level,t+.008);v.gain.exponentialRampToValueAtTime(.0001,t+time);
 o.connect(v);v.connect(audio.destination);o.start(t);o.stop(t+time+.03)
}
function noise(time,volume,cut=2800){
 if(!audio||!soundOn)return;let b=audio.createBuffer(1,Math.ceil(audio.sampleRate*time),audio.sampleRate),a=b.getChannelData(0);
 for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(1-i/a.length)**2;
 let o=audio.createBufferSource(),f=audio.createBiquadFilter(),v=audio.createGain();v.gain.value=volume;f.type='lowpass';f.frequency.value=cut;o.buffer=b;o.connect(f);f.connect(v);v.connect(audio.destination);o.start()
}
function updateSound(){$('sound').innerHTML=icon(soundOn?'sound':'mute');$('sound').setAttribute('aria-pressed',soundOn)}
updateSound();$('sound').onclick=()=>{unlock();soundOn=!soundOn;if(!soundOn)stopSamples();updateSound();raceSong.sync();fx(600,890,.1);save()};
$('full').hidden=!document.documentElement.requestFullscreen&&!document.documentElement.webkitRequestFullscreen;
$('full').onclick=async()=>{try{if(document.fullscreenElement||document.webkitFullscreenElement)await(document.exitFullscreen||document.webkitExitFullscreen).call(document);else await(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen).call(document.documentElement)}catch{$('full').hidden=true}};
function dialog(name=''){
 if(name)stopInput();
 if(audio&&['ending','prologue'].includes(mode)){if(name)audio.suspend().catch(()=>{});else audio.resume().catch(()=>{})}
 dlg=name;storyPlayer.pause(!!name);raceSong.sync();show('curtain',!!name);for(let n of ['how','options','paused','result'])show(n,n===name);show('close',name!=='result');frame=performance.now();
 if(name)$(name).querySelector('button,input').focus({preventScroll:true});else document.activeElement.blur()
}
function screenMode(m){
 if(m!=='run')stopInput();mode=m;storyPlayer.modeChanged(m);raceSong.sync(m==='countdown'||m==='menu'||m==='end');show('map',m==='map');show('cinema',m==='prologue'||m==='ending');highRes=m==='garage'||m==='ending'||m==='prologue';resize();show('menu',m==='menu');show('hud',m==='run'||m==='countdown');show('garage',m==='garage');$('game').dataset.mode=m;if(typeof Front!=='undefined')Front.entered(m);show('pause',m==='run'||m==='countdown'||m==='ending');show('settings',!['map','garage'].includes(m));$('flash').style.opacity=0
}
function home(){stopSamples();dialog();screenMode('menu');skin=chosen;show('prompt',false)}
$('settings').onclick=()=>dialog('options');$('guide').onclick=()=>dialog('how');$('close').onclick=$('resume').onclick=$('apply').onclick=()=>dialog();
$('light').oninput=e=>{options.brightness=+e.target.value;brightness();save()};
$('camera').onchange=e=>{options.camera=+e.target.value;save()};
for(let key of ['bloom','shake','blur','atmosphere'])$(key).onchange=e=>{options[key]=e.target.checked;save()};
function pause(){if(mode==='map'){home();return}if(mode==='menu'||mode==='garage'||mode==='end')return;dialog(dlg?'':'paused')}
$('pause').onclick=pause;
function pick(i){skin=(i+7)%7;spin=0;runner.build(skin);$('skinName').textContent='كينزامان '+skins[skin][0];$('skinPower').textContent=powers[skin];$('skinTip').textContent=powerTips[skin];$('garage').style.setProperty('--hue','#'+skins[skin][6].toString(16).padStart(6,'0'));if(typeof Front!=='undefined')Front.swapped();[...$('swatches').children].forEach((b,j)=>{b.classList.toggle('active',j===skin);b.setAttribute('aria-pressed',j===skin)});fx(360,640,.07)}
skins.forEach((s,i)=>{let b=document.createElement('button');b.setAttribute('aria-label',s[0]);b.style.setProperty('--paint','#'+s[6].toString(16).padStart(6,'0'));b.onclick=()=>pick(i);$('swatches').append(b)});
$('customize').onclick=()=>{unlock();screenMode('garage');pick(chosen)};
$('choose').onclick=()=>{chosen=skin;save();home()};
let zoom=false,focusY=.608,demoTime=0;
$('freePlay').onclick=()=>{unlock();routeMap(0,true)};$('optionsItem').onclick=()=>dialog('options');
// Each hero's own colour, light enough to read over the street.
const HUES=['#4f93ff','#dbe6f6','#ff4766','#ffb52e','#b673ff','#19dba4','#c9ea1f'];
function ui(){
 let s=state;let remain=Math.max(0,LIMIT-playTime);
 $('count').textContent=s.count;
 const tag=skin+'|'+s.hp;
 if(s.shownHP!==tag){s.shownHP=tag;const hue=HUES[skin];$('hud').style.setProperty('--hue',hue);
  $('lives').innerHTML=[0,1,2].map(i=>'<span'+(i<s.hp?'':' class="lost"')+'>'+icon('head')+'</span>').join('')+'<strong>×'+s.hp+'</strong>';$('runner').innerHTML=$('chaser').innerHTML=icon('head');$('flag').innerHTML=icon('flag');
  $('tagIcon').innerHTML=icon('p'+skin);$('tagName').textContent=skins[skin][0];$('tagPower').textContent=powers[skin];$('powerBtn').querySelector('b').innerHTML=icon('p'+skin)}
 const way=clamp(s.d/L)*100;
 $('countAll').textContent='/'+loot.length;$('meters').textContent=Math.floor(s.d)+'/'+L+' m';$('distance').style.width=$('runner').style.left=way+'%';
 show('chaser',!!stage.boss);if(stage.boss)$('chaser').style.left=Math.max(-3,way-3-clamp(s.gap/9)*9)+'%';
 $('place').textContent=chapterName(s);
 let power=$('powerBtn'),full=s.power?clamp(s.power/(skin===1?1.6:4)):s.armor?1:s.fuel/20,key=skin+'|'+Math.round(full*40)+!!s.power;
 if(power.dataset.k!==key){power.dataset.k=key;$('guard').textContent=powers[skin];power.style.setProperty('--fill',full*360+'deg');power.style.setProperty('--hue',HUES[skin]);power.classList.toggle('ready',full>=1)}
 let secs=Math.ceil(remain);
 $('timeLeft').textContent=Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0');
 $('timeLeft').classList.toggle('low',remain<11);
 const active=s.boost>0||s.carry;
 $('boostBtn').style.setProperty('--fill',active?clamp(s.boost/BOOST_TAP)*360+'deg':'360deg');
 $('boostBtn').setAttribute('aria-pressed',active);
}
const WARMUP=5.06,READY=2.9;
function blankState(){return {crash:null,beat:0,sounded:{},fall:null,history:[],power:0,won:false,slow:0,armor:true,protect:0,fuel:0,leg:0,switch:0,ride:false,gap:7,movie:0,d:0,boost:0,turbo:0,carry:false,smoke:0,speed:0,x:0,heading:0,lean:0,hp:3,j:0,vy:0,slide:0,duck:0,hit:0,immune:0,count:0,phase:0,wait:WARMUP,launch:0,lead:1,end:0,queued:0,lastStep:0,loss:0,vx:0,cameraX:0,landing:0,dust:[],emission:0}}
function start(){
 stopSamples();unlock();dialog();coursePlan();skin=practice&&!stage.boss?chosen:pilot(stage);runner.build(skin);sparks=[];playTime=0;
 state=blankState();
 if(stage.i)state.wait=READY;lastSay='';screenMode('countdown');ui();show('prompt',false);frame=performance.now()
}
$('go').onclick=$('start').onclick=start;
document.querySelectorAll('.restart').forEach(b=>b.onclick=start);document.querySelectorAll('.home').forEach(b=>b.onclick=home);
function gradeRun(s,won,time){
 let rate=s.count/loot.length;
 if(!won)return 'D';
 if(s.count===loot.length&&time<=LIMIT)return 'S';
 let value=rate*.8+clamp((LIMIT-time)/15)*.2;
 return value>=.805?'A':value>=.62?'B':value>=.41?'C':'D'
}
function finish(won){
 let s=state,rank=gradeRun(s,won,playTime),bonus=won?Math.round(100*(LIMIT-playTime)):0;
 let points=s.count*100+Math.floor(s.d)*5+s.hp*250+bonus;
 let colors={S:'#ffdb52',A:'#42f5ae',B:'#59d7ff',C:'#ce9eff',D:'#ff7784'};
 $('rank').textContent=rank;$('rank').style.setProperty('--rank',colors[rank]);
 $('resultTitle').textContent=won?'خلّصت الدور الأول!':s.timeout?'انتهى الوقت':'خلصت الأرواح';
 $('resultSub').textContent=won?(rank==='S'?'بيرفكت! جمعت كل العلب':'وصلت برادة المنامة'):'جرّب مرة ثانية';
 conclude(won,rank);$('total').textContent=points;
 $('elapsed').textContent=playTime.toFixed(2)+' s';
 $('collected').textContent=s.count+' / '+loot.length;
 $('covered').textContent=Math.floor(s.d)+' / '+L+' m';
 record=Math.max(points,record);$('best').textContent=record;save();screenMode('end');dialog('result')
}
function boost(s){
 s.boost=BOOST_TAP;s.turbo=1;s.smoke=9;
 if(s.j>0)s.carry=true;
 noise(.43,.24,2100);fx(95,450,.31,.083,'triangle')
}
function input(k){
 if(mode==='garage'){if(k==='left'||k==='right')pick(skin+(k==='left'?-1:1));return}
 if(dlg||!['run','countdown'].includes(mode)||state.loss&&!(k==='box'&&skin===4))return;
 let s=state;
 if((s.fall||s.crash)&&!(k==='box'&&skin===4))return;
 if(k==='box'&&mode==='run'&&s.d<L-6){activate(s);return}if(s.rewind||skin===6&&s.power&&(k==='up'||k==='down'))return;
 if(k==='boost'){
  if(mode==='countdown')s.queuedBoost=true;else boost(s);
  return
 }
 if(mode==='countdown'||s.d>L-11)return;
 if(k==='up'){if(s.duck>.25){s.queued=.21;s.slide=Math.min(s.slide,.132);return}if(s.j<.01){s.slide=0;s.duck=0;s.lead=sin(s.phase+.48)>0?-1:1;s.carry=s.boost>0;s.vy=8.52;s.j=.015;sfx('takeoff',.39,s.ride?.85:1.04);fx(180,550,.25,.025)}else if(s.vy<0)s.queued=.16}
 if(k==='down'){if(s.ride||s.slide>.15)return;s.slide=GLIDE;s.queued=0;if(s.j>0)s.vy=-12;sfx('skid',.54)}
}
const north=new Set(),triangles=new Set();
function chord(){
 if(triangles.size){
  if(!heldBoost.size){heldBoost.add('chord');input('boost')}
 }else heldBoost.clear()
}
const heldBoost=new Set(),held=new Map(),EDGE=3.76,GLIDE=.732;
let finger=null,axis=0,tap=0,elapsed=0,target=null;
function stopInput(){north.clear();triangles.clear();heldBoost.clear();held.clear();axis=tap=elapsed=0;finger=target=null}
function turnKey(key,dir){
 if(!dir){north.delete(key);triangles.delete(key);chord()}
 if(dir&&(dlg||!['run','countdown'].includes(mode)))return;
 if(dir){held.set(key,dir);target=null}else held.delete(key);
 let v=clamp([...held.values()].reduce((a,b)=>a+b,0),-1,1);
 if(v!==axis){
  tap=!v&&!held.size&&elapsed<.074&&mode==='run'?axis*(.074-elapsed):0;
  elapsed=0;axis=v
 }
}
function steer(s,dt){
 let turn=(axis||Math.sign(tap))*(s.bin>0?-1:1),end=s.d>L-14;
 let dx=end?-s.x:target===null?null:target-s.x;
 let max=(6.24+.38*s.d/L)*(1+.29*s.turbo)*(1-.37*s.duck)*(1-.12*clamp(s.j));
 let goal=dx!==null?clamp(dx*(end?9:18),-max,max):turn*mix(2.32,max,smooth(elapsed/.212));
 if(turn)elapsed+=dt;
 tap=Math.sign(tap)*Math.max(0,Math.abs(tap)-dt);
 let rate=goal*s.vx<0?34:dx!==null?30:turn?21:31;
 s.vx=mix(s.vx,goal,1-Math.exp(-dt*rate));
 if(Math.abs(s.vx)<.008&&!turn)s.vx=0;
 s.x+=dt*s.vx;
 if(Math.abs(s.x)>EDGE){s.x=clamp(s.x,-EDGE,EDGE);s.vx=0;goal=0}
 if(dx!==null&&Math.abs(dx)<.005&&Math.abs(s.vx)<.12){s.x=end?0:target;s.vx=0;if(!finger)target=null}
 let aim=clamp((s.vx*.63+goal*.37)/6,-1,1);
 s.heading=mix(s.heading,aim,1-Math.exp(-dt*21));
 s.lean=mix(s.lean,aim,1-Math.exp(-dt*13));
 s.cameraX=mix(s.cameraX,s.x,1-Math.exp(-dt*(W/H<1?21:11)));
}
addEventListener('keydown',e=>{
 let k=({ArrowLeft:'left',ArrowRight:'right',ArrowDown:'down',ArrowUp:'up',KeyX:'up',KeyO:'down',KeyT:'triangle',KeyF:'box',KeyA:'left',KeyD:'right',KeyS:'down',KeyW:'up',Space:'up',ShiftLeft:'triangle',ShiftRight:'triangle'})[e.code];
 if(e.code==='Escape'||e.code==='KeyP'){if(dlg&&dlg!=='result')dialog();else if(mode==='garage')home();else pause();return}
 if(dlg)return;
 if(mode==='map'){
  if(e.code==='Enter'&&(document.activeElement.tagName!=='BUTTON'||document.activeElement.classList.contains('node'))){e.preventDefault();embark()}
  if(e.code==='ArrowUp'||e.code==='ArrowDown'){e.preventDefault();document.activeElement.blur();chooseStage(clamp(selection+(e.code==='ArrowUp'?-1:1),0,chapters.length-1))}return
 }
 if(mode==='prologue'||mode==='ending'){
  if(e.code==='Enter'||e.code==='Space'||e.code==='KeyX'){
   if((e.code==='Enter'||e.code==='Space')&&document.activeElement?.tagName==='BUTTON'&&document.activeElement!==$('sayNext'))return;
   e.preventDefault();if(!e.repeat)storyPlayer.advance()
  }else if(e.code==='KeyA'&&!e.repeat)storyPlayer.change();
  else if(e.code==='KeyK'&&!e.repeat)skipScene();
  return
 }
 if(e.code==='Enter'&&mode==='garage'){$('choose').click();return}
 if(mode==='menu'&&(e.code==='Enter'||e.code==='Space')&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();routeMap();return}
 if(k&&mode!=='menu'){e.preventDefault();if(!e.repeat)press(e.code,k)}
});
addEventListener('keyup',e=>turnKey(e.code,0));
addEventListener('blur',stopInput);
function press(key,k){
 if((k==='north'||k==='triangle')&&!dlg&&['run','countdown'].includes(mode)){(k==='north'?north:triangles).add(key);chord();return}
 if((k==='left'||k==='right')&&mode!=='garage')turnKey(key,k==='left'?-1:1);
 else input(k)
}
$('game').addEventListener('pointerdown',e=>{
 if(dlg||finger||e.target.closest('button,select,input')||!['run','countdown','garage'].includes(mode))return;
 finger={id:e.pointerId,x:e.clientX,y:e.clientY,base:state?.x||0};
 e.target.setPointerCapture?.(e.pointerId)
});
addEventListener('pointermove',e=>{
 if(!finger||finger.id!==e.pointerId||dlg)return;
 let x=e.clientX-finger.x,y=e.clientY-finger.y;
 if(mode==='garage'){spin+=x*.013;if(zoom)focusY=clamp(focusY+(e.clientY-finger.y)*1.65/innerHeight,-.67,.68);finger.y=e.clientY;finger.x=e.clientX;return}
 if(!finger.swipe&&Math.abs(y)>27&&Math.abs(y)>Math.min(30,Math.abs(x)*.82)){
  input(y<0?'up':'down');finger.swipe=true
 }
 if(Math.abs(x)>6||finger.moved){
  finger.moved=true;
  let a=finger.base+x*2*EDGE/Math.min(innerWidth*.8,innerHeight*.83);
  target=clamp(a,-EDGE,EDGE);finger.base+=target-a
 }
});
function lift(e){
 turnKey(e.pointerId,0);
 if(finger?.id===e.pointerId){finger=null;if(e.type==='pointercancel')target=null}
}
addEventListener('pointerup',lift);addEventListener('pointercancel',lift);
document.querySelectorAll('[data-key]').forEach(b=>{
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);press(e.pointerId,b.dataset.key)}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!dlg&&['run','countdown','ending'].includes(mode))pause()});
function burst(x,y,z,hit){
 for(let i=0;i<(hit?16:7);i++)sparks.push({x,y,z,vx:Math.random()*6-3,vy:Math.random()*5-1,vz:Math.random()*5,life:.42,col:hit?i%2?'#ff764a':'#ffdd68':i%3?'#77faff':'#fff'})
}
function update(dt){
 const s=state;
 if(mode==='prologue'){storyPlayer.tick(s,dt);return}
 if(mode==='countdown'){let n=Math.ceil(s.wait/.62);s.wait-=dt;if(n<=3&&n!==s.tick){s.tick=n;fx(550,530,.105)}if(s.wait<=0){s.phase=-.31;s.lastStep=-1;screenMode('run');if(s.queuedBoost||heldBoost.size){boost(s);s.queuedBoost=false}fx(750,1120,.2)}return}
 if(mode==='ending'){
 s.j=Math.max(0,s.j-6*dt);s.duck=Math.max(0,s.duck-5*dt);s.landing=Math.max(0,s.landing-dt);s.lean=0;
 storyPlayer.tick(s,dt);return}
 if(mode!=='run')return;
 if(skin===1&&s.power>0)dt*=.4;if(powerStep(s,dt))return;if(s.fall){sinking(s,dt);return}if(s.crash){recovering(s,dt);return}extras(s,dt);ambientStep(s,dt);s.protect=Math.max(0,s.protect-dt);s.bin=Math.max(0,(s.bin||0)-dt);s.hit=Math.max(0,s.hit-dt);s.immune=Math.max(0,s.immune-dt);
 if(s.loss>0){s.loss+=dt;if(s.loss>.67)finish(false);return}
 if(playTime>=LIMIT){s.timeout=true;finish(false);return}
 dt=Math.min(dt,LIMIT-playTime);
 playTime+=dt;
 // Taps refresh the impulse immediately. Holding either Shift or the
 // touch trigger sustains the sprint independently of steering or jumping.
 s.boost=Math.max(heldBoost.size ? .35 : 0,s.boost-dt);
 s.turbo=Math.max(s.carry&&s.j>0?.86:0,smooth(s.boost/.35));
 s.launch=Math.min(.36,s.launch+dt);
 s.speed=1.2*(s.slow>0?.64:s.ride?1.14:1)*(.19+.81*smooth(s.launch/.4))*(10.45+2.04*s.d/L)*(1+s.turbo*(.443+.233*smooth((s.boost-BOOST_TAP+.36)/.36)))*(1-.57*smooth(s.hit/.6))*(.17+.83*smooth((L-s.d)/6));
 let step=s.speed*dt;
 s.d=Math.min(L,s.d+step);
 s.landing=Math.max(0,s.landing-dt);

 steer(s,dt);
 s.stride=5.01+.43*s.d/L+.79*s.turbo;
 // Step contacts share the exact ankle cycle. Acceleration lengthens a stride instead of doubling cadence.
 let velocity=Math.hypot(s.speed,s.vx*.62);
 let cadence=3.33+.44*clamp((velocity-12)/4)+.54*s.turbo;
 let advance=PI*dt*Math.min(velocity*2/s.stride,cadence);
 s.phase+=advance*smooth((L-s.d)/3.9)*(1-.95*s.duck)*(1-.71*clamp(s.j*2));
 // Synchronise the last airborne frames with the contact foot.
 if(s.j>0&&s.vy<0&&s.j<1.03){
  let contact=(s.lead===1?0:PI)-.68*s.j;
  let delta=contact-s.phase;
  s.phase+=Math.atan2(sin(delta),cos(delta))*smooth((1.03-s.j)/.77)
 }
 let prev=s.slide;
 s.queued=Math.max(0,s.queued-dt);
 if(s.j<=.1)s.slide=Math.max(0,s.slide-dt);
 if(prev>.185&&s.slide<=.185)s.phase=Math.round(s.phase/PI)*PI-.48;
 s.duck=smooth((GLIDE-s.slide)/.117)*smooth(s.slide/.198);
  if(s.queued>0&&s.j===0&&s.slide===0){s.queued=0;input('up')}
 if(skin===6&&s.power){let lift=smooth((4.6-s.power)/.49),down=smooth(s.power/.51);s.j=(mix(s.baseY,2.15+.055*sin(now*6),lift))*down;s.vy=0}
 else if(s.j>0||s.vy>0){s.vy-=19.4*dt;s.j+=s.vy*dt;if(s.j<=0){s.j=0;s.vy=0;s.carry=false;s.phase=s.lead===1?0:PI;s.lastStep=Math.floor(s.phase/PI);s.landing=.23;spray(s,14,false);sfx('land',.395,s.ride?.78:1);if(s.queued>0){s.queued=0;input('up')}}}
 if(s.j===0&&s.slide<=0&&Math.floor(s.phase/PI)!==s.lastStep){s.lastStep=Math.floor(s.phase/PI);if(sandZones(s.d))spray(s,6,false);if(!s.ride&&s.duck<.1&&s.landing<.08&&!(skin===6&&s.power)){
   s.steps=(s.steps||0)+1;
   let shoe=(s.steps+(s.steps>12?2*Math.floor(s.steps/12):0))%12;
   sfx('step'+shoe,(sandZones(s.d)?.246:.306)*(.94+.06*sin(s.steps*2.37)),.982+.022*sin(s.steps*1.27)+.044*s.turbo,s.steps%2?.087:-.087)
  }}
 for(let o of loot){
 if(o.used||Math.abs(o.z-s.d)>.69||!(skin===2&&s.power)&&(Math.abs(s.x-o.x)>.86||!(skin===6&&s.power)&&(o.y<s.j-.23||o.y>s.j+2.16-1.25*s.duck)))continue;
 o.used=true;s.count++;if(!s.armor&&!s.power&&++s.fuel>=20){s.armor=true;s.fuel=0;fx(370,1150,.2)}burst(o.x,o.y,o.z,false);sfx('tin',.212,.963+.043*(s.count%4),o.x*.13);fx(860,1660,.115,.032);fx(1620,1940,.105,.016,'sine',.04)
 }
 if(garbageStep(s,dt)||hazards(s,dt))return;
 dustPhysics(s,dt);
 for(let p of sparks){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=9*dt}sparks=sparks.filter(a=>a.life>0);
 if(s.d>=L&&!s.loss){s.turbo=s.boost=s.slow=s.power=s.protect=0;s.ride=s.carry=false;s.dust=[];s.x=s.cameraX=0;screenMode('ending');s.end=0;show('prompt',false)}
}
// Only the route card after a stage is still painted. Everything else is 3D.
function race(){
 const s=state,card=mode==='ending'&&s.end>=endingTime()&&!s.preview;
 if(card||!Scene3.ok){Scene3.show?.(false);$('shout').hidden=true;lastSay='';if(card)routeCard(s.end-endingTime());return}
 const film=mode==='prologue'?Film.render(s.movie):mode==='ending'&&s.end>=Film.from()&&Film.length>Film.from()?Film.render(s.end):false;
 if(film){$('shout').hidden=true;lastSay='';return}
 if(mode!=='prologue'&&Scene3.frame(s))announce(s)
}
// Messages during play live in the page, above the 3D view.
let lastSay='';
function announce(s){
 let big='',small='',tone='';
 if(mode==='countdown'){const n=Math.ceil(s.wait/.62);if(n<=3)big=String(n);const card=$('stageCard'),on=s.wait>1.5;if(card.hidden===on){card.hidden=!on;const [a,b,c]=card.children;a.textContent='الدور '+ordinal[stage.act]+' · '+(stage.boss?'المطاردة':'المشهد '+(stage.scene+1));b.textContent=stage.title;c.textContent=ACTS[stage.act]+' · '+skins[skin][0]}}
 else if(mode==='run'&&s.launch<.36&&s.d<9){big='انطلق!';tone='go'}
 if(s.fall&&s.fall.t>.45){big=s.hp?(stage.i===19?'طحت في البحر!':'طحت في الحفرة!'):'خلصت الأرواح';small=s.hp?'اقفز قبل الحافة':'';tone='bad'}
 if(s.switch>.05){big=skins[skin][0];small=powers[skin];tone='team'}
 const key=big+'|'+small+tone;if(key!==lastSay){lastSay=key;const e=$('shout');e.className=tone;e.innerHTML='';if(big||small){const b=document.createElement('strong'),p=document.createElement('span');b.textContent=big;p.textContent=small;e.append(b,p)}e.hidden=!key.replace('|','')}
 let hint='',act='';
 if(mode==='run'&&!s.fall&&!s.crash&&!s.loss&&(stage.boss||stage.pos<4||practice)){
  const q=s.truck&&s.truck.t<6?null:threat(s);
  if(s.truck&&s.truck.t<6){const v=s.truck.items.at(-1);act=!v?'':!v.x?'jump':v.x<0?'right':'left';hint=!v?'انتبه لشاحنة النظافة!':!v.x?'اقفز فوق الحمولة':v.x<0?'خذ اليمين':'خذ اليسار'}
  else if(q&&q.sec<(q.act==='dodge'?1.5:.95)){act=q.act==='dodge'?q.tip:q.act;hint={jump:'اقفز',slide:'انزلق',left:'خذ اليسار',right:'خذ اليمين'}[act]}
 }
 // Trouble from behind and the can on the head are announced in every round.
 if(mode==='run'&&!s.crash&&!s.fall){const b=course.find(o=>o.type==='bike'&&o.woke&&!o.used&&o.z>s.d&&o.z-s.d<60);
  if(b&&Math.abs(s.x-b.x)<1.75){act='danger '+(b.line<0?'left':'right');hint='دبّاب وراك! '+(b.line<0?'خذ اليسار':'خذ اليمين')}
  else if(s.bin>0&&!hint){act='silly';hint='قوطي على راسك! الاتجاهات معكوسة'}}
 const p=$('prompt');if(p.dataset.k!==act+hint){p.dataset.k=act+hint;p.className=act;p.innerHTML=hint?'<b>'+icon({jump:'up',slide:'down',left:'left',right:'right','danger left':'left','danger right':'right'}[act]||'boost')+'</b>':'';p.append(hint)}show('prompt',!!hint);
 $('flash').style.opacity=s.hit;if(mode==='run')ui()
}
let repaintScene=false;addEventListener('resize',()=>{repaintScene=true});
let frameSamples=0,slowSamples=0;
// Keeps the picture smooth: a device that cannot hold the frame rate gets a
// slightly smaller picture. Pauses and background tabs do not count.
function pace(dt){
 if(dlg||options.quality||!Scene3.shown||dt>.15||G3.scale<=.5)return;
 if(dt>.024)slowSamples++;
 if(++frameSamples<40)return;
 if(slowSamples>22)G3.scale=Math.max(.5,G3.scale*(slowSamples>34?.8:.88));
 frameSamples=slowSamples=0
}
function loop(t){
 let dt=clamp((t-frame)/1000,0,mode==='run'?1:.34);frame=t;
 pace(dt);pollPad();if(!['menu','end','map','garage'].includes(mode)){
 if(!dlg){now+=dt;while(dt>.00001){let k=Math.min(dt,1/90);update(k);dt-=k}}
 if(!dlg||dlg==='options'){if(!['end','map','menu','garage'].includes(mode)){race();repaintScene=false}}
 }
 if(['menu','map','garage'].includes(mode)){now+=dt;Front.frame(dlg?0:dt)}
 requestAnimationFrame(loop)
}
frame=performance.now();addEventListener('load',()=>{document.body.classList.add('ready')});requestAnimationFrame(loop);

initStory();raceSong.init();
