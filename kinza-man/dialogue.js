'use strict';
// Runs a film on the performance's own clock: shows each line, and waits at
// the end of it until the player presses Next (unless auto-play is on).
const storyPlayer=(()=>{
 const next=$('sayNext'),toggle=$('autoplay'),pane=$('speech'),sub=$('caption');
 let lines=[],row=null,auto=false,held=false,kind='',paused=false;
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
 function modeChanged(m){
  held=paused=false;
  kind=m==='prologue'||m==='ending'?m:'';
  lines=kind?Film.plan(m):[];
  paint(kind==='prologue'?at(0):null);
  if(!kind)pane.hidden=sub.hidden=true
 }
 function pause(f){if(kind)paused=f}
 function showTime(from,to){
  if(kind==='ending'){if(stage.boss)crashSound(from,to);else finaleSound(from,to)}
  Film.sound(from,to)
 }
 function tick(s,dt){
  if(paused||held)return;
  const lead=kind==='prologue',key=lead?'movie':'end',a=s[key],len=Film.length,line=at(a);
  let b=a+dt;
  // A small guard leaves the held picture inside the current shot.
  if(line&&!auto&&b>=line[1]-.104){b=line[1]-.104;held=true}
  if(b>a)showTime(a,b);
  s[key]=b;
  paint(at(b));
  if(lead&&b>=len){
   if(s.preview){s.d=L;s.leg=6;if(stage.i===17)skin=order[6];screenMode('ending');s.end=Film.from()}
   else skipScene()
  }else if(!lead){
   if(!s.preview&&a<len&&b>=len)sfx('paper',.4,1.12);
   if(b>=len+(s.preview?0:3.19))exitFilm()
  }
 }
 function advance(){
  if(dlg||!kind||!row)return;
  const t=row[1];
  held=false;state[kind==='prologue'?'movie':'end']=t;paint(at(t));
  if(kind==='ending'&&!state.preview&&t>=Film.length)sfx('paper',.4,1.12);
  if(t>=Film.length)tick(state,0)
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
 return {tick,modeChanged,pause,advance,change,calm:()=>held,held:()=>held,auto:()=>auto,active:()=>!!kind}
})();
