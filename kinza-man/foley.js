const soundBank={"takeoff": [1.336, 0.50884], "land": [1.94484, 0.40303], "skid": [2.44787, 0.81166], "tin": [3.35953, 0.38869], "smack": [3.84822, 0.63231], "tear": [4.58053, 0.66916], "clang": [5.34969, 0.87634], "drum": [6.32603, 1.1], "pass": [7.52603, 1.59166], "diesel": [9.21769, 3.471], "paper": [12.78869, 0.912], "warp": [13.80069, 1.741], "switch": [15.64169, 0.336], "sea": [16.07769, 1.993], "air": [18.17069, 0.654], "door": [18.92469, 1.214], "step0": [0.0, 0.249], "step1": [0.31, 0.249], "step2": [0.62, 0.249], "step3": [0.93, 0.249], "step4": [20.2986875, 0.249], "step5": [20.6076875, 0.249], "step6": [20.9166875, 0.249], "step7": [21.2256875, 0.249], "step8": [21.5346875, 0.249], "step9": [21.8436875, 0.249], "step10": [22.1526875, 0.249], "step11": [22.4616875, 0.249]};
function sfx(key,volume=.42,pitch=1,pan=0,delay=0){
 if(!soundOn||!audio||!samples.motion||!soundBank[key])return;
 if(key==='smack')raceSong.duck();
 // Keep engines and dense pickup trails behind the runner's contact sounds.
 if(mode==='run')volume*=({tin:.59,diesel:.39,air:.68,pass:.338,drum:.68,clang:.8,tear:.83})[key]??1;
 else if(key==='pass')volume*=.55;
 const [at,len]=soundBank[key],b=audio.createBufferSource(),v=audio.createGain(),p=audio.createStereoPanner?.();
 b.buffer=samples.motion;b.playbackRate.value=pitch;
 let t=audio.currentTime+delay;
 v.gain.setValueAtTime(volume,t);v.gain.setValueAtTime(volume,t+len/pitch*.82);v.gain.linearRampToValueAtTime(.00001,t+len/pitch);
 b.connect(v);
 if(p){v.connect(p);p.pan.value=clamp(pan,-1,1);p.connect(audio.destination)}else v.connect(audio.destination);
 playing.add(b);b.onended=()=>playing.delete(b);b.start(t,at,len);b.stop(t+len/pitch+.004)
}
function ambientStep(s,dt){
 let prev=s.beat||0;s.beat=prev+dt;
 if(stage.boss==='can'){
  if(Math.floor((prev+.02)/1.37)!==Math.floor((s.beat+.02)/1.37)){sfx('drum',.67,.89+.04*sin(now));s.rebound=.25}
  s.rebound=Math.max(0,(s.rebound||0)-dt)
 }
 if(stage.i===19&&Math.floor(prev/1.93)!==Math.floor(s.beat/1.93))sfx('sea',.133,1,.35);
 if(s.ride&&Math.floor(prev/.55)!==Math.floor(s.beat/.55))sfx('switch',.087,1.16);
 for(let [z,id,dir] of crossroads())if(!s.sounded[z]&&s.d>z-20.6){s.sounded[z]=1;sfx('pass',.46,s.speed/16+.24,dir*-.67)}
}
function knock(s,o){
 let back=!!o.back||o.type==='drum';
 s.hp--;s.crash={back,t:0,from:s.j};s.j=s.duck=s.queued=s.slide=s.vy=s.protect=s.boost=s.turbo=s.hit=0;s.ride=s.carry=false;s.slow=0;
 sfx('smack',.74,back?.97:1.22);if(o.type==='bag')sfx('tear',.65,1,-.24);
 if(o.back)sfx('clang',.43,1.14,.27);
 burst(s.x,1,s.d,true)
}
function recovering(s,dt){
 let f=s.crash,before=f.t;f.t+=dt;
 playTime=Math.min(LIMIT,playTime+dt);
 s.speed=0;s.lean*=.9;s.heading*=.9;s.vx=0;
 if(before<.39&&f.t>=.39)sfx('land',.68,.74);
 if(before<1.02&&f.t>=1.02)sfx('skid',.22,.91);
 if(f.t>=1.96){
  s.crash=null;s.launch=.07;s.immune=1.39;s.dust=[];sparks=[];s.phase=0;
  if(!s.hp||playTime>=LIMIT){s.timeout=playTime>=LIMIT;finish(false)}
 }
}
function downPose(s,p,b,inChase=false){
 let c=s.crash,t=c.t,k=p[2],turn=smooth(t/.376)*(1-smooth((t-.87)/.58)),recover=smooth((t-.875)/.471)*(1-smooth((t-1.27)/.52));
 let head=smooth((t-1.06)/.28)*(1-smooth((t-1.68)/.28)),shock=smooth(t/.16)*(1-smooth((t-.68)/.55));
 let a=turn*(c.back?1.44:-1.34);
 const P={performance:true,crash:true,lay:a,kneel:recover,lean:-.56*recover,nod:-.34*head,turn:.28*head,grip:.24,
 right:[-.325-.37*shock+.16*head,.039+.437*shock+.716*head-.598*recover,-.102-.197*shock-.117*head],
 left:[.29+.403*shock,-.029+.497*shock-.545*recover,-.156-.289*shock-.148*recover]};
 runner.render(display,skin,p[0],b[1]-k*(1+c.from*(1-smooth(t/.38))),k,t*3.3,0,0,0,0,(inChase?PI:0)+(.84*turn+.5*head)*(c.back?1:-1),.34,-1,0,0,0,5,0,.4,b[1],false,-1,P)
}
function junctions(){return !stage.i?[[65,1,-1],[125,2,1],[245,3,-1],[785,2,1],[845,1,-1]]:[]}
function atDelivery(z,gap=9){return course.some(o=>o.truck&&Math.abs(o.z-z)<gap)}
function crossroads(){return junctions().concat(course.filter(o=>o.truck).map(o=>[o.z,-1,-1]))}
function crossStreet(z){return atDelivery(z)||junctions().some(q=>Math.abs(q[0]-z)<7.3)}
function introSound(p,t){
 const hit=x=>p<x&&t>=x;
 if(hit(.2))sfx('sea',.079,1.04);
 for(let [i,n] of [6.51,6.86,7.163,7.446,7.73,7.994,8.25].entries())if(hit(n))sfx('step'+(i+1),.106+i*.029,1.03);
 if(hit(8.52))sfx('air',.27,.74);
 if(hit(12.61)){sfx('switch',.62);fx(1194,346,.27,.05)}
 if(hit(14.41)||hit(16.03))sfx('warp',.5);
 for(let j=0;j<6;j++){
  if(hit(15.72+j*.371))sfx('tin',.205,1+.095*sin(j*5),(j-2.5)*.217);
  if(hit(20.82+j*.282))sfx('switch',.31,.881+j*.06,j%2?.22:-.22)
 }
 if(hit(19.067))sfx('door',.51,1.22);
 if(hit(22.51))sfx('door',.59,1.16);
 if(hit(23.571))sfx('diesel',.39);
 if(hit(25.515))sfx('pass',.48,.93,-.236)
 if(hit(27))sfx('sea',.075,.92);
 for(let n of [27.58,28.65,31.89,32.83]){
  if(hit(n)){fx(426,426,.58,.047);fx(456,456,.57,.043)}
 }
 if(hit(29.43)||hit(33.74))fx(801,763,.24,.053)
}
