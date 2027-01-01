'use strict';
const raceSong=(()=>{
 // K-weighted level between takeoff (-22 LUFS) and slide (-18.8 LUFS).
 // Normalize all four tracks to this reference before applying player volume.
 const actionLufs=-20.4;
 const tracks=[
  {url:'kinza-run.mp3',lufs:-14.61},
  {url:'kinza-run-2.mp3',lufs:-14.91},
  {url:'kinza-run-3.mp3',lufs:-15.34},
  {url:'kinza-run-4.mp3',lufs:-15.14}
 ];
 // Shuffle without replacement across the whole route, including chase stages.
 // Only consume a choice once playback really begins. Previewing a movie,
 // skipping its dialogue or returning from pause must not rotate the song.
 const rotation=tracks.slice(0,3),finale=tracks[3];
 const historyKey='kinza-music-rotation';
 let last=-1,remaining=[],previous={},round=null,roundStage=-1,started=false;
 try{
  const saved=JSON.parse(localStorage.getItem(historyKey));
  if(saved&&rotation[saved.last]&&Number.isInteger(saved.last)&&
     Array.isArray(saved.remaining)&&saved.remaining.every(i=>Number.isInteger(i)&&rotation[i])&&
     saved.previous&&typeof saved.previous==='object'){
   last=saved.last;remaining=[...new Set(saved.remaining)];previous=saved.previous
  }
 }catch{}
 function pick(){
  if(stage.boss==='engine')return finale;
  const allowed=i=>i!==last&&i!==previous[stage.i];
  const pool=remaining.filter(allowed);
  // A replay can conflict with the only unused choice. In that case
  // allow a fresh choice rather than repeating the previous take.
  const choices=pool.length?pool:rotation.map((_,i)=>i).filter(allowed);
  return rotation[choices[Math.floor(Math.random()*choices.length)]]
 }
 function rememberPlay(){
  if(started||track===finale)return;
  started=true;
  last=rotation.indexOf(track);
  if(!remaining.includes(last))remaining=rotation.map((_,i)=>i);
  remaining=remaining.filter(i=>i!==last);
  previous[stage.i]=last;
  try{localStorage.setItem(historyKey,JSON.stringify({last,remaining,previous}))}catch{}
 }
 let level=100,track=null,song=null,pending=null;
 let node=null,bus=null,offset=0,startAt=0;
 const gain=()=>level/100*10**((actionLufs-track.lufs)/20);
 function fade(value,period=.05){
  if(!bus)return;
  const at=audio.currentTime;
  bus.gain.cancelScheduledValues(at);bus.gain.setTargetAtTime(value,at,period)
 }
 function set(value){
  level=clamp(Math.round(value/10)*10,0,100);
  $('musicVolume').value=level;$('musicValue').textContent=level+'%';
  options.songLevel=level;
  if(bus)fade(gain())
 }
 function stop(){
  if(!node)return;
  const t=audio.currentTime;
  offset=(offset+Math.max(0,t-startAt))%node.buffer.duration;
  fade(0,.019);node.stop(t+.112);node=null;bus=null
 }
 // Only hold one decoded song. A late fetch or decode must never start
 // a previous stage's music after the player has chosen a different route.
 async function load(){
  if(!audio||!track||song||pending)return;
  const request=pending=new AbortController();
  try{
   const r=await fetch(track.url,{signal:request.signal});
   if(!r.ok)throw Error('Audio load');
   const data=await r.arrayBuffer();
   if(pending!==request)return;
   const buffer=await audio.decodeAudioData(data);
   if(pending!==request)return;
   song=buffer;sync()
  }catch(e){
   if(!request.signal.aborted)console.warn('Music unavailable',e)
  }finally{if(pending===request)pending=null}
 }
 function sync(reset=false){
  const playMode=mode==='run'||mode==='countdown';
  const newRound=playMode&&state&&(state!==round||roundStage!==stage.i);
  if(newRound){round=state;roundStage=stage.i;started=false}
  const next=newRound?pick():track;
  const active=!!next&&soundOn&&level>0&&!document.hidden;
  const run=active&&mode==='run'&&!dlg&&!state?.preview;
  if(!run||reset||newRound)stop();
  if(reset||newRound)offset=0;
  if(track!==next){
   pending?.abort();pending=null;song=null;track=next
  }
  if(active&&(mode==='countdown'||run)&&!song)load();
  if(!run||node||!song||!audio)return;
  node=audio.createBufferSource();bus=audio.createGain();node.buffer=song;node.loop=true;
  node.connect(bus);bus.connect(audio.destination);
  startAt=audio.currentTime;bus.gain.value=0;
  node.start(startAt,offset);bus.gain.setTargetAtTime(gain(),startAt,.126);rememberPlay()
 }
 function duck(){
  if(!bus||!node)return;
  const t=audio.currentTime;
  fade(gain()*.88,.018);bus.gain.setTargetAtTime(gain(),t+.135,.086)
 }
 function init(){
  // Upgrade the old defaults once. Keep mute and later adjustments, including 80%.
  const saved=options.songLevel;
  const oldDefault=!options.actionMix&&(saved===18||saved===80);
  set(saved==null||oldDefault?100:saved===0?0:Math.max(10,saved));
  options.actionMix=true;
  $('musicVolume').oninput=e=>{set(e.target.value);sync();save()};
  document.addEventListener('visibilitychange',()=>sync())
 }
 return {init,sync,duck}
})();
