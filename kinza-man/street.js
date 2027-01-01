'use strict';
const dispatch={0:121,1:457,4:498,6:292,10:57,15:508,18:353};
function bar(c,x,y,a,b,col,w){c.lineCap='round';path(c,[x,y,a,b],null,col,w)}
function bike(c,s){
 c.save();c.rotate(.13*s.lean);
 // Seat, fork, mudguard, rear tyre and cranks stay in the rider's frame.
 for(let i of [-1,1]){
  bar(c,0,.32,.31*i,.77,'#071326',.081);
  bar(c,.3*i,.73,0,.79,'#b9ddfa',.035);
  bar(c,.34*i,.34,.33*i,.61,'#d5e2f7',.055);
  bar(c,.39*i,.25,.48*i,.11,'#142d4c',.035);
  dot(c,.486*i,.105,.087,.057,'#86cdff');
  bar(c,.047*i,.24,.52*i,.28,'#17223a',.086);
  bar(c,.416*i,.27,.52*i,.29,'#42d3fd',.047)
 }
 dot(c,0,.753,.139,.287,'#071225');dot(c,0,.759,.085,.271,'#263247');
 for(let j=0;j<5;j++)bar(c,-.072,.586+j*.078,.072,.628+j*.078,'#535d6f',.016);
 path(c,[-.364,.409,.364,.409,.26,.703,.18,.822,-.18,.822,-.26,.703],grad(c,-.36,0,.36,0,'#0c214a','#126afa','#0343a1','#80d4ff','#11274a'),'#9acbff',.013);
 bar(c,-.312,.422,.312,.422,'#091328',.122);
 bar(c,-.184,.523,.184,.523,'#ff2636',.058);
 glow(c,0,.53,.32,'#ff303a86');label(c,'kinza',0,.661,.129,'#fff','Arial');
 c.restore()
}
function avenues(){
 for(let [z,id] of crossroads()){
  if(z<dist-behind+1||z>dist+72)continue;
  for(let a of [-1,1]){
   // Keep the delivery bay open all the way to the turning vehicle.
   for(let i of [-1,1]){
    let q=proj(16.72*a,0,z+i*8.17),r=q[2];
    if(r<0||q[0]<-5*r||q[0]>W+5*r)continue;
    cube(16.42*a,0,z+i*8.16,6.92,5.71,5.871,'#d5b694','#a97e62','#efd9ae');
    for(let n=0;n<3;n++)cube(16.42*a+(n-1)*1.68,2.31,z+i*8.16-3,1.092,1.56,.075,'#405a70','#304156','#eaeaea')
   }
   if(id===-1&&a===1)local(6.75,0,z-5.62,c=>{
    rect(c,-.046,-2.766,.092,2.77,'#23354a');rect(c,-1.154,-2.783,2.308,.825,'#0f367b');
    label(c,'مدخل الشاحنات',0,-2.344,.314,'#fff','Arab')
   });
   let left=a===1?4.14:-31,right=a===1?31:-4.14;
   streetBand(z-4.94,z+4.94,left,right,'#555a63');
   for(let b of [-1,1]){
    let Z=z+b*4.66;streetBand(Z,Z+.132,left,right,'#f6da8f');
    cube(a*5.59,0,Z,.087,3.28,.087,'#364854','#152736','#fefefe');
    local(a*5.59,3.2,Z,c=>{
     rect(c,-.202,-.591,.404,1.18,'#14243b');
     for(let i=0;i<3;i++)dot(c,0,-.364+.359*i,.135,.135,i===0?'#ff4328':'#41515e');
     glow(c,0,-.364,.44,'#ff47339a')
    })
   }
   for(let i=0;i<9;i++){
    let X=a*(5.21+2.96*i);streetBand(z-.051,z+.057,X,X+a*1.53,'#fff8ce');
    streetBand(z-3.6+i*.85,z-3.13+i*.85,4.42*a,6.25*a,'#f5f1e4')
   }
  }
 }
}
function citizen(c,kind,t,action=0){
 const worker=kind===2,black=kind===1,skin='#995637';
 c.save();c.lineJoin='round';c.lineCap='round';c.scale(.94,.94);
 let base=grad(c,-.27,0,.27,0,...(black?['#070e1c','#28334a','#0a1325']:['#abb9cf','#fffdf3','#c6cfdb']));
 let sw=Math.sin(t*3)*.044;
 dot(c,0,.005,.392,.067,'#0d162773');
 for(let j of [-1,1]){
  bar(c,j*.106,-.81,.141*j+j*sw,-.074,worker?'#193f69':'#372825',.169);
  dot(c,.16*j+j*sw,-.044,.116,.069,'#151928')
 }
 if(worker){
  rect(c,-.221,-1.423,.442,.761,'#f6740c');rect(c,-.232,-.948,.464,.084,'#ffff8b');
  for(let i of [-1,1])rect(c,i*.125-.025,-1.407,.054,.633,'#fffc8e');
 }else{
  path(c,[-.181,-1.474,-.218,-1.25,-.336-sw,-.124,.027,-.101,.327-sw,-.136,.193,-1.35,.141,-1.485],base);
  bar(c,-.068,-1.03,-.109-sw,-.177,black?'#536078':'#d2d9e7',.014);
  if(!black)bar(c,0,-1.384,0,-1.14,'#a2b5cd',.017)
 }
 for(let i of [-1,1]){
  let y=i===1&&action?-.998-action*.531:-.798+i*.087*sin(t*3.1);
  let x=i*(.291+.125*action);
  bar(c,i*.184,-1.343,x,y,worker?'#0862a1':base,.151);
  dot(c,x,y,.066,.082,skin)
 }
 dot(c,0,-1.613,.156,.208,black?'#11192b':skin);
 if(black){
  path(c,[-.164,-1.661,-.289,-1.279,.058,-1.21,.258,-1.327,.141,-1.739],'#131c2e');
  dot(c,.021,-1.582,.114,.14,'#ba7754')
 }else if(worker){
  dot(c,0,-1.753,.183,.119,'#ffaa17');bar(c,-.179,-1.694,.223,-1.694,'#ffe462',.045)
 }else{
  let scarf=kind===3?'#bd3634':'#fafaff';
  for(let s of [-1,1])path(c,[s*.11,-1.766,s*.17,-1.679,s*.238,-1.234,s*.119,-1.306],scarf);
  dot(c,0,-1.755,.18,.085,scarf);bar(c,-.157,-1.722,.16,-1.722,'#151828',.049)
 }
 for(let j of [-1,1])dot(c,.045*j,-1.619,.017,.014,'#281718');
 bar(c,-.036,-1.518,.036,-1.516,'#693e30',.016);
 if(worker&&!action){
  let a=.4+.31*sin(4*t);
  bar(c,.272,-1.254,.66*a,-.139,'#b57835',.052);
  path(c,[.66*a-.138,-.257,.66*a+.121,-.254,.66*a+.064,-.022,.66*a-.092,-.041],'#485f6c')
 }
 c.restore()
}
function streetCast(){
 if(mode==='ending'||stage.i===19)return;
 for(let z=Math.floor((dist+49)/7)*7;z>dist-1.6;z-=7){
  if(z<7||z>L-20||crossStreet(z))continue;
  const id=z/7,m=zone(z),isBridge=stage.i===2&&z>105&&z<540,market=m==='souk',crowd=m==='pitch';
  if(['under','tunnel','cave','rock','sand'].includes(m))continue;
  if(isBridge){
   for(let i of [-1,1]){
    cube(i*4.78,0,z,.151,5.61,.151,'#cb6f23','#8e4517','#fff');
    let a=proj(i*4.8,.6,z),b=proj(i*4.8,5.221,z+7);
    bar(g,...a.slice(0,2),...b.slice(0,2),'#c17840',a[2]*.101)
   }
   cube(0,5.41,z,9.7,.156,.16,'#ffb547','#c06316','#fff1c1')
  }
  for(let side of [-1,1]){
   let x=side*(market?4.5:crowd?5.58:isBridge?4.411:4.91+.286*sin(id)),i=id+(side>0?3:0);
   if(market){
    local(side*4.88,0,z,c=>{
     c.scale(side,1);rect(c,-.057,-2.92,.121,2.92,'#784a26');
     for(let j=0;j<8;j++)rect(c,-.55+.241*j,-2.89,.245,.413,j%2?'#feebd4':'#a92224');
     rect(c,-.26,-.81,1.46,.81,'#784322');
     for(let j=0;j<10;j++)dot(c,-.241+.135*j,-.864,.096,.121,j%3?'#efa327':'#57914c')
    })
   }
   if(crowd){
    for(let n=0;n<4;n++){
     cube(side*(6.12+n*.608),.28*n,z,1.05,.34,7.02,n%2?'#801f3d':'#e9b06a','#51304a','#b8886e');
     if(z<dist+29)local(side*(6.12+n*.608),.33+n*.28,z,c=>citizen(c,(n+i)%2,now+i,.98))
    }
   }
   if(!isBridge&&!market&&!crowd&&i%4!==0)continue;
   if(isBridge&&i%3!==0)continue;
   let dig=isBridge||(!market&&!crowd&&i%16===4);
   if(dig)for(let a of [-1,1])local(x,.01,z+a*1.65,c=>{
    path(c,[-.19,0,.19,0,.052,-.59,-.05,-.59],'#ff6621');rect(c,-.126,-.298,.252,.09,'#fff')
   });
   local(x,0,z,c=>{c.scale(-side,1);citizen(c,dig?2:[0,1,3][Math.abs(i+stage.i)%3],now+z,!dig&&i%3===1?.77:0)})
  }
 }
 if(stage.i===20&&dist>L-73)portalRoad(L+.32);
}
function steel(o,s){
 let f=smooth((2.26-(o.z-s.d)/Math.max(9,s.speed))/1.59);
 for(let i of [-1,1]){
  local(i*4.44,0,o.z,c=>{c.scale(-i,1);citizen(c,2,now,.6)});
  for(let j=0;j<3;j++){
   let a=proj(4.11*i,1.241+j*.078,o.z),b=proj(i*(4.11-4.31*f),1.241+j*.078,o.z+4.241*(1-f));
   bar(g,...a.slice(0,2),...b.slice(0,2),['#35435c','#ff8a20','#a1b1c6'][j],a[2]*.091)
  }
 }
 if(f>.45)local(0,1.41,o.z-.08,c=>{rect(c,-.497,-.478,.994,.47,'#e8800e');path(c,[-.219,-.328,0,-.089,.219,-.328],null,'#fff',.096)})
}
function marine(){
 const w=Math.max(W,hor*4.13);
 rect(g,0,0,W,H,'#64d2ed');
 g.save();g.translate((W-w)/2,0);sceneImage(g,dist<L*.56?5:7,w,hor*1.165);g.restore();
 let y=hor*1.1;rect(g,0,y,W,H,grad(g,0,y,0,H,'#7de6fa','#00a3b5','#045990','#012e61'));
 for(let i=0;i<386;i++){
  let d=(i*.6273+.25+dist*.004)%1,x=W*((i*.593+sin(i+now)*.015+1)%1);
  bar(g,x,y+H*.691*d*d,x+(1+44*d*d),y+H*.691*d*d+sin(i+now)*.92,i%2?'#b3ffff4e':'#40d1ff69',1+2*d)
 }
 for(let z=32*Math.floor((dist+112)/32);z>dist-2;z-=32)for(let s of [-1,1]){
  let x=8.4*s+sin(z*7);
  local(x,-.431+.122*sin(now+z),z,c=>{
   if(s<0){path(c,[-1.87,0,1.8,0,1.23,.57,-1.3,.57],'#724328');rect(c,-.06,-4,.08,4,'#6e4338');path(c,[0,-3.94,1.86,-.19,0,-.19],'#fff9da');path(c,[-.12,-3,-1.47,-.19,-.12,-.19],'#ffcb77')}
   else{dot(c,0,0,.241,.33,'#ee5040');rect(c,-.139,-.57,.278,.47,'#fff');glow(c,0,-.55,.361,'#ffda78dc')}
  })
 }
 // Only the actual landing pontoons support the player.
 for(let i=course.length;i>=0;i--){
  let prev=course[i-1],next=course[i];
  let a=prev?prev.z+prev.span/2:-8,b=next?next.z-next.span/2:L+5;
  if(a>dist+112||b<dist-behind+.62)continue;
  a=Math.max(a,dist-behind+.65);
  cube(0,-.598,(a+b)*.5,8.68,.595,b-a,'#12658c','#034975','#236580');
  for(let j=b;j>a;j-=1.19){
   let k=Math.max(a,j-1.15);
   if(j<=k)break;
   streetBand(k,j,-4.27,4.27,'#334e67');
   streetBand(k,j,-3.76,3.76,Math.round((b-j)/1.19)%2?'#b6976c':'#c8a77f');
   for(let s of [-1,1])streetBand(k,j,s*3.82,s*4.13,'#ffdc65')
  }
  for(let s of [-1,1])local(4.092*s,.05,b,c=>{rect(c,-.071,-.7,.14,.69,'#f57c16');glow(c,0,-.7,.37,'#ffe165cc')});
  if(next)for(let q=1;q<4;q++)if(b-q>dist-behind+.51)flatFace([proj(-.87,.027,b-q),proj(0,.027,b-q+.47),proj(.87,.027,b-q)],null,'#fff49e',.12*proj(0,0,b-q)[2])
 }
}
function portalRoad(z){
 local(0,0,z,c=>{
  dot(c,0,-2.373,2.34,2.42,'#052553');
  for(let j=0;j<21;j++){
   let a=now*1.23+j*.3;
   dot(c,cos(a)*2.267,-2.38+2.33*sin(a),.113,.114,'#d8ffff');
   glow(c,cos(a)*2.267,-2.38+2.33*sin(a),.75,j%2?'#008effbb':'#28ffcdaf')
  }
  label(c,'الكويت',0,-2.46,.716,'#fff','Arab')
 })
}

// Each load has an independent flight, marked landing zone and impact test.
const payloads=[[0,-2.57,'bag',.73],[.84,1.84,'drum',1.22],[1.91,0,'box',1.35],[2.89,-2.12,'drum',1.16],[3.89,2.43,'bag',.87],[4.94,0,'bag',1.26]];
function garbageStep(s,dt){
 let at=dispatch[stage.i];if(!at||s.d<at||s.sent)return false;
 if(!s.truck){s.truck={t:-.89,loaded:0,items:[]};sfx('diesel',.57,.9)}
 let a=s.truck,p=a.t;
 // A sprinting runner covers the cleared stretch early, so the lorry stops throwing and pulls away before the next hazard.
 const spent=s.d>at+86;a.t+=dt*(spent&&a.t<5.96&&a.items.every(m=>m.used)?3:1);
 if(p<2.79&&a.t>=2.79)sfx('diesel',.48,1.04);
 if(p<6.04&&a.t>=6.04)sfx('pass',.4,.88,.48);
 while(a.loaded<6&&!spent&&a.t>=payloads[a.loaded][0]){
  let [t,x,type,r]=payloads[a.loaded++];a.items.push({t,x,type,r});sfx('air',.27,.85+r*.19,x*.26);
  sfx('switch',.24,.81)
 }
 for(let m of a.items){
  let v=a.t-m.t;
  if(!m.landed&&v>.865){m.landed=true;sfx(m.type==='bag'?'tear':m.type==='drum'?'clang':'land',.31,1/m.r,m.x*.284)}
  if(m.used||v<1.046)continue;m.used=true;
  if(s.immune||Math.abs(s.x-m.x)>.48*m.r+.229||s.j>(m.type==='bag'?.492:.822)*m.r)continue;
  if(s.protect){s.protect=s.power=0;s.immune=.55;sfx('warp',.38);continue}
  m.gone=true;knock(s,m);return true
 }
 if(a.t>7.34){s.truck=null;s.sent=true}
 return false
}
function truckDrawList(s){
 let m=s.truck,t=m.t,gap=13.48+11.21*(1-smooth((t+.89)/.91))+32*smooth((t-5.96)/1.52);
 let x=1.17*sin(t*1.48)+2.45*smooth((t-5.98)/1.48);
 let list=[{kind:'rubbish',z:s.d+gap,x,t}];
 for(let v of m.items){
  let u=t-v.t;if(u>1.35||v.gone)continue;
  let r=clamp(u/.87);
  list.push({kind:'rubbish',z:s.d+(u<.87?mix(gap,2.31,r):2.31-13.13*(u-.87)),x:mix(x,v.x,smooth(u/.678)),v,u,r})
 }
 return list
}
function drawRubbish(o,s){
 if(!o.v){
  let z=o.z,x=o.x,t=o.t,a=proj(x,0,z);
  shadow(a[0],a[1],2.45*a[2],.62*a[2],.67);
  cube(x,.65,z+2.276,3.21,3.33,4.5,'#256b68','#19514e','#a2ccbb');
  for(let i of [-1,1]){
   cube(x+i*1.595,1.461,z+2.37,.117,1.875,3.77,'#bad6bc','#accab9','#fff');
   for(let j=0;j<3;j++)cube(x+i*1.53,0,z+.7+j*1.188,.575,1.1,.91,'#202433','#111623','#434857')
  }
  local(x,0,z,c=>{
   let k=.186*sin(t*9);
   for(let side of [-1,1]){
    let r=side*1.19;
    rect(c,r-.298,-1.15,.596,1.148,'#17212b');
    for(let j=0;j<4;j++)rect(c,r-.21+j*.136,-.616,.041,.576,'#35404c')
   }
   path(c,[-1.61,-3.526,-1.184,-4.143,1.172,-4.143,1.61,-3.526,1.61,-.829,-1.61,-.829],grad(c,-1.57,0,1.61,0,'#054043','#40aa8a','#176058','#519878','#053d47'),'#bddec8',.039);
   rect(c,-1.147,-3.564,2.294,2.371,'#15282c');rect(c,-1.036,-3.213,2.072,1.82,'#081723');
   for(let i=0;i<5;i++)dot(c,-.866+.431*i,-1.813+sin(t*5+i)*.13,.353,.415,i%2?'#283647':'#665038');
   rect(c,-1.171,-2.02+k,2.342,.743,'#538476');
   for(let i=0;i<10;i++)bar(c,-1.059+i*.217,-1.39+k,-.915+i*.217,-1.884+k,i%2?'#ffc23b':'#161c2b',.127);
   for(let i of [-1,1]){
    bar(c,i*1.364,-3.417,i*1.169,-1.82+k,'#0e2634',.262);
    bar(c,i*1.294,-2.824,i*1.169,-1.82+k,'#e3ebe8',.127);
    rect(c,i*1.371-.16,-1.7,.294,.524,'#ff412d');
    dot(c,i*1.077,-4.098,.188,.131,'#ffc34d');
    glow(c,i*1.077,-4.154,.43+.18*cos(t*18),'#ffb41dee')
   }
   rect(c,-1.618,-.983,3.236,.28,'#aebfc4');
   rect(c,-.465,-1.08,.93,.294,'#ffe89a');
   label(c,'نظافة المدينة',0,-3.798,.387,'white','Arab')
  });return
 }
 let {x,z,v,u,r}=o,y=2.49*(1-r)+2.032*sin(PI*r),q=proj(v.x,0,s.d+Math.max(1.4,6*(1-r)));
 if(u<.871){
  dot(g,q[0],q[1],q[2]*v.r*.68,q[2]*.23,'#ff160880');
  g.strokeStyle='#ffba61';g.lineWidth=2;g.stroke()
 }
 let p=proj(x,0,z);shadow(p[0],p[1],p[2]*.63*v.r,p[2]*.153,.49);
 local(x,y+.445*v.r,z,c=>{
  c.scale(v.r,v.r);c.rotate((1-r)*tau*(v.type==='bag'?1:2));
  if(v.type==='bag'){
   dot(c,0,.047,.447,.414,grad(c,-.37,-.177,.34,.073,'#0a1827','#575f68','#15243c','#030816'));
   path(c,[-.023,-.267,-.176,-.588,.192,-.542,.034,-.272],'#172333');
   for(let i=-1;i<2;i++)bar(c,0,-.323,.281*i,.054,'#94a6b84d',.026)
  }else{
   let drum=v.type==='drum';rect(c,-.467,-.466,.934,.943,drum?grad(c,-.456,0,.466,0,'#61152c','#e7401e','#f59351','#7d1720'):'#98602c');
   for(let j of [-.297,.277])rect(c,-.475,j,.95,.082,drum?'#dddabe':'#d39f5c');
   if(drum)dot(c,0,-.46,.467,.077,'#70293a');else bar(c,-.322,-.368,.345,.371,'#d39f5c',.09)
  }
 })
}
function streetHint(s){
 let a=s.truck;
 if(a&&a.t<6.02){
  const v=a.items.at(-1);$('prompt').textContent=v&&!v.x?'×  اقفز فوق الحمولة':v?v.x<0?'الحمولة يسار • خذ اليمين':'الحمولة يمين • خذ اليسار':'انتبه لشاحنة النظافة!';
  $('prompt').style.background='#951f22';show('prompt',true)
 }else if(stage.i===19&&!$('prompt').hidden&&$('prompt').textContent==='انقطاع في الطريق')$('prompt').textContent='استعد للقفز بين المنصّات';
 else if(course.some(o=>o.type==='steel'&&o.z>s.d&&o.z-s.d<s.speed*1.7)){
  $('prompt').textContent='○  انزلق تحت الحديد';show('prompt',true)
 }
}
