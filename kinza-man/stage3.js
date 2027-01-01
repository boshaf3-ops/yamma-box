'use strict';
// Builds the whole street of a stage once: ground, buildings, trees, traffic.
(M=>{if(!G3.ok)return;
 M.container=()=>{const b=new MB;b.mat(0xffffff,17,.3,-1).box(0,.06,0,2.5,2.55,6.1,'');b.mat(0x22262b,-1,.3);for(const x of [-1.2,1.2])for(const z of [-3,3])b.box(x,0,z,.14,2.66,.14,'');b.mat(0xffffff,16,.3,.1);b.quad([1.262,.9,1.6],[1.262,.9,-1.6],[1.262,1.8,-1.6],[1.262,1.8,1.6],SHOP(12)).quad([-1.262,.9,-1.6],[-1.262,.9,1.6],[-1.262,1.8,1.6],[-1.262,1.8,-1.6],SHOP(12));return b};
 M.garbage=()=>{const b=new MB;b.mat(0x1d7a66,-1,.45).box(0,.8,-1.7,2.5,2.9,4.6,'',.97);b.mat(0x16594b,-1,.4).box(0,1,.75,2.5,2.5,.5,'');b.mat(0x0c1418,-1,.1).box(0,1.35,.9,1.95,1.75,.3,'');b.mat(0xffffff,24,.3).quad([-1.2,.78,1.02],[1.2,.78,1.02],[1.2,1.15,1.02],[-1.2,1.15,1.02],[0,.1,1.6,.4]);b.mat(0xffffff,16,.3,.3).quad([-1,3.05,1.01],[1,3.05,1.01],[1,3.48,1.01],[-1,3.48,1.01],SHOP(10));b.mat(0xe9edf0,-1,.6).box(0,.9,-5,2.3,2.2,2,'',.94);b.mat(0x0d1a26,-1,.96).box(0,1.9,-5,2.34,.8,1.6,'');for(const s of [-1,1]){b.mat(0xff2a1a,-1,.5,3).box(s*1.05,1.25,1.03,.22,.34,.06,'');b.mat(0xffa91f,-1,.4,4).cyl(s*.95,3.72,.6,.13,.2,10);for(const z of [-.6,-1.7,-4.9]){b.mat(0x141518,-1,.15).cyl(s*1.12-.16,.5,z,.5,.32,18,'x');b.mat(0xaab2b9,-1,.8).cyl(s*1.29-.01,.5,z,.28,.02,12,'x')}}b.mat(0x22262b,-1,.2).box(0,.55,-2.5,2.1,.35,6.6,'');return b};
 M.boulder=()=>{const b=new MB,P=[];for(let i=0;i<=12;i++)P.push([...Array(19)].map((_,j)=>{const a=i/12*PI,t=j/18*tau,r=1.02*(1+.1*sin(a*3+t*2)+.07*sin(t*5)*sin(a));return [r*sin(a)*sin(t),r*cos(a),r*sin(a)*cos(t)]}));return b.mat(0xe2c39a,7,.06).grid(P,{wrap:1,ru:2,rv:1.2,flip:1})};
 M.bag=()=>new MB().mat(0x16181d,-1,.55).ball(0,0,0,.46,.42,.44,12).cyl(0,.34,0,.08,.2,8,'y',.17);
 M.lot=()=>{const b=new MB;b.mat(0xf3ead9,12,.1,0,3).box(0,0,-.2,12.6,2.2,.4);b.mat(0xe2cfa9,12,.1,0,2).box(0,2.2,-.2,12.7,.2,.55);return b};
 M.arrowpad=()=>{const b=new MB;b.mat(0xffc51f,-1,.3,.6);for(const s of [-1,1])b.quad([0,.02,-.5],[s*.95,.02,.25],[s*.95,.02,.6],[0,.02,-.12]);return b};
 M.ring=()=>new MB().mat(0xff2a1e,-1,.2,2.4).lathe([[.02,.86],[.025,1.06]],28);
 M.slab=()=>new MB().mat(0xffffff,-1,.1,-1).quad([-1,0,1],[1,0,1],[1,0,-1],[-1,0,-1]);
})(G3.makers||{});
const Stage3=(()=>{
 if(!G3.ok)return null;
 const sea=new Set(['bridge','coast','port','sea']),closed=new Set(['tunnel','under','souk','cave','plant']);
 const flagOf={'البحرين':0,'السعودية':1,'الكويت':2,'قطر':3,'عُمان':4,'الإمارات':5,'المصنع':1};
 const carPaint=[0xf2f3f4,0xffffff,0x14161a,0x8d959c,0xb3131c,0x12356b,0xd8c9a8,0x2f3a42,0x0f5c49];
 const themes={};
 const base={sat:1.1,con:.24,exp:1,lift:[0,.004,.012],gain:[1.02,1,.985],bloom:.085,fog:.0042,night:0};
 const S=(a,b,c)=>norm3([a,b,c]);
 const looks=[
  // noon, sea breeze, sunset, blue night
  {...base,look:[1.5,.75,.85,0],sun:S(-.3,.6,-.66),sunC:[4.9,4.3,3.3],amb:[.29,.37,.5],ground:[.24,.2,.15],hor:[.66,.86,1.06],zen:[.07,.25,.72],con:.46,exp:.59},
  {...base,look:[1.5,.75,.85,0],sun:S(.32,.58,-.66),sunC:[4.9,4.25,3.2],amb:[.34,.46,.61],ground:[.25,.24,.2],hor:[.68,.88,1.04],zen:[.06,.27,.7],con:.46,exp:.59},
  {...base,look:[1.35,.55,.9,0],tone:.8,sun:S(-.3,.36,-.7),sunC:[4.1,2.45,1.15],amb:[.84,.72,.84],ground:[.56,.34,.2],hor:[1.15,.66,.4],zen:[.25,.26,.5],exp:.76,sat:1.14,fog:.0052,gain:[1.04,.99,.95]},
  {...base,look:[1.15,0,1,0],tone:.75,sun:S(.42,.66,.5),sunC:[.62,.7,1.25],amb:[.46,.46,.82],ground:[.24,.18,.28],hor:[.42,.2,.42],zen:[.035,.03,.13],exp:1.12,night:1,bloom:.13,th:.9,fog:.0046,sat:1.14,lift:[.008,.002,.02]}
 ];
 const moodOf=[0,1,2,3,0,2,2,3];
 const pans={};
 function pano(id){
  if(pans[id])return pans[id];const im=art[id<4?'atlas':'gulf'];if(!im.naturalWidth)return null;
  const ht=im.naturalHeight/4,c=surface(2048,512);c.getContext('2d').drawImage(im,0,(id%4)*ht+3,im.naturalWidth,ht-6,0,0,2048,512);return pans[id]=G3.image(c)
 }
 const horizon=[.87,.84,.68,.86,.8,.73,.86,.84];
 function theme(id){
  const pan=pano(id);if(!pan)return null;
  return themes[id]||(themes[id]={...looks[moodOf[id]],pan,pn:[Math.PI,.72,horizon[id],.25]})
 }
 let built=null,lamps=[],actors=[],insides=[];
 const waterY=z=>zone(z)==='sea'?-.9:-3.2;
 const ground=()=>{
  const b=new MB,cuts=new Set(),lo=-36,hi=L+230;
  for(let z=lo;z<=hi;z+=3)cuts.add(z);
  const pits=course.filter(o=>o.kind==='pit');
  for(const p of pits){cuts.add(p.z-p.span/2);cuts.add(p.z+p.span/2)}
  for(let i=1;i<6;i++)cuts.add(Math.round(L*i/6));for(const h of halls){cuts.add(h[0]);cuts.add(h[1])}
  const Z=[...cuts].sort((a,b)=>a-b);
  const flat=(x,X,z,w,y,c,l,g,us,Y=y)=>{b.mat(c,l,g);b.quad([x,y,-z],[X,Y,-z],[X,Y,-w],[x,y,-w],[x/us,z/us,X/us,w/us],[0,1,0])};
  const up=(x,z,w,y,Y,c,l,g,s)=>{b.mat(c,l,g);b.quad(s>0?[x,y,-z]:[x,y,-w],s>0?[x,y,-w]:[x,y,-z],s>0?[x,Y,-w]:[x,Y,-z],s>0?[x,Y,-z]:[x,Y,-w],[z/3,y/3,w/3,Y/3],[s>0?-1:1,0,0])};
  for(let i=0;i+1<Z.length;i++){
   const z=Z[i],w=Z[i+1];if(w-z<.01)continue;
   const c=(z+w)/2,m=place(clamp(c,0,L-1)),pit=pits.find(p=>c>p.z-p.span/2&&c<p.z+p.span/2);
   const street=(x,X)=>{
    if(X-x<.01)return;
    if(m==='sea'){flat(x,X,z,w,0,0xe8c794,13,.15,2);return}
    if(m==='pitch'){flat(x,X,z,w,0,Math.floor(c/6)%2?0xbfe08a:0x9ccc6c,11,.08,4);return}
    if(m==='souk'){flat(x,X,z,w,0,0xe9cfa6,1,.3,4);return}
    if(m==='room'){flat(x,X,z,w,0,0xd8a878,13,.55,2.4);return}
    if(m==='cave'){flat(x,X,z,w,0,0xd9b98e,10,.08,4);return}
    if(m==='plant'){flat(x,X,z,w,0,0x8b96a5,28,.75,7);return}
    if(m==='oasis'||m==='lawn'&&stage.i){flat(x,X,z,w,0,m==='oasis'?0xf0cf9c:0xe2cfae,m==='oasis'?10:1,.1,5);return}
    flat(x,X,z,w,0,m==='sand'||m==='rock'?0xcdbb9f:m==='under'?0x9fb7c9:0xb9bcc4,0,m==='under'||m==='tunnel'?.5:.34,6)
   };
   const half=m==='room'?4.9:m==='souk'?6.2:m==='sea'?4.35:m==='bridge'?5.4:6;
   if(!pit)street(-half,half);else{
    const a=Math.max(-half,pit.x-pit.w/2),e=Math.min(half,pit.x+pit.w/2);if(m!=='sea'){street(-half,a);street(e,half)}
    const deep=m==='sea'?-.9:-5,wall=['rock','sand','oasis','cave'].includes(m)?[0xa06a3c,7]:[0x5d5650,12];
    if(m!=='sea'){up(a,z,w,deep,0,...wall,.05,-1);up(e,z,w,deep,0,...wall,.05,1);
     const wet=sea.has(m)||m==='under';flat(a,e,z,w,wet?-2.1:deep,wet?0x6fd4e0:0x2a211c,wet?23:12,wet?.9:.03,4)}
    for(const [Q,s] of [[pit.z-pit.span/2,1],[pit.z+pit.span/2,-1]])if(Math.abs((s>0?z:w)-Q)<.01){
     const q=-Q;b.mat(wall[0],wall[1],.05);if(m!=='sea')b.quad([a,deep,q],[e,deep,q],[e,-.12,q],[a,-.12,q],[a/3,-1.6,e/3,0],[0,0,-s]);
     b.mat(0xffffff,24,.3,.25).quad([a,-.26,q+s*.01],[e,-.26,q+s*.01],[e,.02,q+s*.01],[a,.02,q+s*.01],[0,.55,(e-a)/1.6,.7],[0,0,1]);
     b.mat(0xffffff,24,.3,.2).quad([a,.012,q+s*.5],[e,.012,q+s*.5],[e,.012,q],[a,.012,q],[0,.55,(e-a)/2,.75],[0,1,0])}
   }
   // Markings
   if(!['sea','pitch','souk','room','cave','oasis','plant'].includes(m)&&!(m==='lawn'&&stage.i)){
    const line=(x,t,col)=>{if(pit&&Math.abs(x-pit.x)<pit.w/2+t)return;b.mat(col,-1,.3,.06).quad([x-t,.012,-z],[x+t,.012,-z],[x+t,.012,-w],[x-t,.012,-w],undefined,[0,1,0])};
    if(Math.floor(c/3)%3===0){line(-1.38,.07,0xf6f4ea);line(1.38,.07,0xf6f4ea)}
    line(-4.1,.06,0xf3c23a);line(4.1,.06,0xf3c23a)}
   if(m==='pitch'){b.mat(0xffffff,-1,.1,.1);if(!pit)for(const x of [-4.1,4.1])b.quad([x-.06,.012,-z],[x+.06,.012,-z],[x+.06,.012,-w],[x-.06,.012,-w],undefined,[0,1,0]);if(Math.floor(z/24)!==Math.floor(w/24)&&!pit)b.quad([-4.1,.012,-z],[4.1,.012,-z],[4.1,.012,-z-.14],[-4.1,.012,-z-.14],undefined,[0,1,0])}
   if(m==='room'&&!pit)flat(-1.5,1.5,z,w,.015,0xffffff,20,.05,3);
   // Verges
   for(const s of [-1,1]){
    const X=x=>s*x,span=(a,e,y,...r)=>flat(Math.min(X(a),X(e)),Math.max(X(a),X(e)),z,w,y,...r);
    if(m==='sea'){up(X(half),z,w,-.5,0,0x3b6f92,-1,.3,-s)}
    else if(m==='bridge'){span(5.4,6.9,.16,0xdcd6ca,1,.2,4);up(X(5.4),z,w,0,.16,0xe8e4da,12,.1,s);up(X(6.9),z,w,-1.4,.16,0xcfc8ba,12,.1,-s)}
    else if(m==='room')up(X(half),z,w,0,.1,0x5b371c,13,.2,s);
    else if(m==='under'||m==='tunnel'){span(6,7.6,.18,0xc9ccd0,12,.2,3);up(X(6),z,w,0,.18,0xffd34d,-1,.3,s)}
    else if(m==='plant'){span(half,7.4,.02,0x59626f,28,.5,5);up(X(6),z,w,0,.1,0xf2b21c,24,.3,s)}
    else if(m==='cave')span(half,12,-.02,0xc9a274,10,.05,5);
    else if(m==='souk')span(half,9,-.01,0xd9bd92,1,.2,4);
    else if(m==='pitch'){span(half,30,-.01,0x8cc25c,11,.06,5)}
    else if(m==='sand'||m==='rock'||m==='oasis'){span(6,60,-.015,m==='oasis'?0xffe2b0:0xffffff,10,.06,6);span(60,420,-.3,0xffffff,10,.05,22)}
    else{
     const wet=s>0&&sea.has(m);
     up(X(6),z,w,0,.16,Math.floor(c/3)%2?0xf3f1ea:(stage.i?0xf3f1ea:0xd8b43a),12,.2,s);span(6,wet?9.4:9.3,.16,0xffffff,1,.24,4);
     if(wet)up(X(9.4),z,w,-3.4,.16,0xd6c6a6,12,.1,-s);
     else if(m==='lawn'||m==='coast'||m==='port'){span(9.3,70,.14,m==='lawn'?0xffffff:0xe6d9bd,m==='lawn'?11:12,.08,m==='lawn'?5:6);span(70,420,-.2,0xd9c8a4,12,.05,30)}
     else span(9.3,420,.1,0xd9c8a4,12,.06,14)}
    if(sea.has(m)&&(s>0||m!=='coast'&&m!=='port'||m==='bridge')){const from=m==='sea'?-.1:m==='bridge'?6.9:9.4,y=waterY(c);
     if(!(m==='port'||m==='coast')||s>0){span(from,60,y,0xffffff,23,.94,11);span(60,900,y-.05,0xbfe9ef,23,.94,46)}}
   }
   if(m==='sea')flat(-4.4,4.4,z,w,-.9,0xffffff,23,.94,11)
  }
  return b
 };
 function dress(){
  let seed=stage.i*131+77;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,list=[],flag='flag'+(flagOf[stage.country.split(' ')[0]]??0);
  const paint=()=>tint(carPaint[Math.floor(rnd()*carPaint.length)]),add=(k,x,z,ry=0,s=1,t,y=0)=>{list.push({k,m:at3(x,y,-z,ry,s),t})};
  lamps=[];actors=[];insides=[];
  const face=s=>-s*PI/2,mouths=course.filter(o=>['cross','trailer'].includes(o.type)).map(o=>o.z).concat(course.filter(o=>o.type==='reverse').map(o=>o.z));
  const open=(z,r)=>mouths.some(q=>Math.abs(q-z)<r),hole=(z,r=4)=>course.some(o=>o.kind==='pit'&&Math.abs(o.z-z)<r);
  const person=(x,z,ry,k=rnd())=>actors.push({x,z,ry,k,p:rnd()*9});
  // Closed sections first, they also drive the interior lighting.
  const runs=[];for(const h of halls)runs.push(h);
  {let a=null;for(let z=0;z<=L+1;z++){const on=z<L-26&&closed.has(zone(z));if(on&&a==null)a=z;if(!on&&a!=null){runs.push([a,z]);a=null}}}
  insides=runs;
  for(const [a,e] of runs){
   const m=place(a+2),key={tunnel:'tunnel',under:'sea_tunnel',cave:'cavering',plant:'plant'}[m];
   for(let z=a+6;z<=e-5.9;z+=12){
    if(key)add(key,0,z);
    if(m==='room')add('room',0,z);
    if(m==='souk'){for(const s of [-1,1])add('soukwall',s*6.6,z,face(s));add('soukroof',0,z);for(const x of [-2.6,2.6])for(const q of [-3,3])add('hang',x,z+q,0,1,0,6.6)}
   }
   if(m==='room'){add('roomdoor',0,a-.4);add('roomdoor',0,e+.4,PI)}
   if(m==='tunnel'||m==='under'||m==='cave'||m==='plant')for(const [z,q] of [[a,0],[e,PI]])for(const s of [-1,1]){add(m==='cave'?'cliff0':'lot',s*13.9,z+(q?.3:-.3),q,1)}
  }
  // The shop at the end of the road needs its plot clear on both sides.
  const plot=PLACES[stage.i],front=plot?(plot[4]?L-25:L-14):1e9,shut=z=>runs.some(([a,e])=>z>a-5&&z<e+5)||z>front&&z<L+14;
  if(plot){add('place'+stage.i,0,L);insides=runs.concat([[L-5.6,L+2.6]])}
  for(const s of [-1,1]){
   let z=-14;
   while(z<L+150){
    const m=zone(clamp(z,0,L-1)),wet=s>0&&sea.has(m);
    if(shut(z)){z+=6;continue}
    if(['city','home','gate','kuwait','metro','banks','plant'].includes(m)||(m==='coast'||m==='port')&&!wet){
     const big=m==='metro'||m==='banks'||m==='coast'&&stage.i>0&&rnd()<.5;
     if(open(z+6.5,11.5)){z+=4;continue}
     if(m==='port'||m==='plant'){add('container',s*12.2,z+4,rnd()*.06,1,tint([0xc43326,0x1f5fa8,0xe0a021,0x2c7a53][Math.floor(rnd()*4)]));if(rnd()<.6)add('container',s*12.2,z+4,0,1,tint([0xc43326,0x1f5fa8,0xe0a021][Math.floor(rnd()*3)]),2.66);if(rnd()<.5)add('container',s*15.4,z+4,0,1,tint(0x9fb0ba));if(rnd()<.14)add('crane',s*22,z+4,s>0?PI:0);z+=7.4;continue}
     if(big){const k=Math.floor(rnd()*5);add('tower'+k,s*16.5,z+9,face(s),1);if(rnd()<.55){add('house3'+Math.floor(rnd()*2),s*9.6,z+6.3,face(s));add('shop'+Math.floor(rnd()*12),s*9.3,z+6.3,face(s),1,0,7.1)}else{add('hedge',s*8.7,z+5,0);add('hedge',s*8.7,z+13,0);add('palm'+Math.floor(rnd()*3),s*8.8,z+9,rnd()*6)}z+=19.5;continue}
     if(rnd()<(m==='home'?.34:stage.country==='عُمان'?.3:.1)){add('badgir',s*9.7,z+4,face(s));z+=7.8;continue}
     const k=Math.floor(rnd()*4),f=m==='city'||m==='kuwait'?Math.floor(rnd()*3):Math.floor(rnd()*2);add('house'+k+f,s*9.5,z+6.3,face(s));
     if(k===0||k===2)if(rnd()<.6)add('shop'+Math.floor(rnd()*12),s*9.2,z+6.3,face(s),.9,0,4.5);
     if(rnd()<.5)add('tower'+[2,3][Math.floor(rnd()*2)],s*(26+rnd()*10),z+6,face(s),.8+rnd()*.5);
     z+=12.7;continue}
    if(m==='lawn'){add(rnd()<.5?'tree':'palm'+Math.floor(rnd()*3),s*(8.6+rnd()),z+2,rnd()*6,.9+rnd()*.4);add('hedge',s*9.9,z+2,0);if(rnd()<.3)add('bench',s*8,z+4,face(s));if(rnd()<.6)add('tree',s*(14+rnd()*12),z+3,rnd()*6,1+rnd()*.6);if(rnd()<.2)add('house'+Math.floor(rnd()*4)+'1',s*34,z+5,face(s));if(rnd()<.08)add('dallah',s*13,z+2,rnd()*6,1);z+=5.4;continue}
    if(wet||m==='bridge'||m==='sea'){
     if(m!=='sea'){add(m==='coast'?'seawall':'rail',s*(m==='bridge'?6.6:9.1),z+2);if(m==='coast'&&rnd()<.5)add('rocks',s*10.4,z+2,0,1.4,0,-2.6);if(m==='coast'&&Math.floor(z/4)%3===0)add('palm'+Math.floor(rnd()*3),s*8.2,z+2,rnd()*6)}
     if(rnd()<.055)add('dhow',s*(26+rnd()*50),z,rnd()*6,1.3+rnd(),0,waterY(z)-.3);
     z+=4;continue}
    if(m==='sand'){if(rnd()<.5)add('dune',s*(17+rnd()*16),z+8,face(s)+rnd()*.6,1+rnd()*.7);if(rnd()<.3)add('bush',s*(7.5+rnd()*5),z+4,rnd()*6,.5+rnd()*.5);if(rnd()<.12)add('cliff'+Math.floor(rnd()*2),s*(46+rnd()*20),z+10,face(s),2.2);if(rnd()<.14)actors.push({camel:1,x:s*(9+rnd()*6),z:z+4,ry:rnd()*6,p:rnd()*9});z+=9;continue}
    if(m==='rock'){add('cliff'+Math.floor(rnd()*2),s*(11.5+rnd()*2),z+9,face(s),.95+rnd()*.5);if(rnd()<.6)add('bush',s*(7.3+rnd()*1.6),z+4,rnd()*6,.4+rnd()*.4);z+=17;continue}
    if(m==='oasis'){add('palm'+Math.floor(rnd()*3),s*(7.5+rnd()*3),z+2,rnd()*6,.85+rnd()*.5);if(rnd()<.7)add('palm'+Math.floor(rnd()*3),s*(12+rnd()*12),z+2,rnd()*6,1+rnd()*.4);if(rnd()<.7)add('bush',s*(7+rnd()*5),z+3,rnd()*6,.5+rnd()*.7);if(rnd()<.14)add('badgir',s*19,z+3,face(s));if(rnd()<.16)add('cliff1',s*40,z,face(s),2);z+=5;continue}
    if(m==='pitch'){add('stands',s*13,z+10,face(s));z+=20;continue}
    z+=5
   }
   // Kerb line: lamps, palms, flags, parked cars, people.
   for(let z=4,i=0;z<L+60;z+=6.2,i++){
    const m=zone(clamp(z,0,L-1));if(shut(z)||['sea','cave','souk','pitch','rock','sand','oasis'].includes(m))continue;
    const q=(i+(s>0?2:0))%8,x=s*7;
    if(q===0){add('lamp',x,z,-s*PI/2);lamps.push([s*4.9,z])}
    else if(m==='bridge'){if(q===4)add('flagpole',s*6.3,z),add(flag,s*6.3,z,0)}
    else if(q===2||q===6){if(!open(z,7))add('palm'+(i%3),s*7.1,z,i*2.1,.95)}
    else if(q===4&&i%3===0){add('flagpole',s*7,z);add(i%2?flag:'flag6',s*7,z)}
    else if(q===5&&m!=='lawn'){add(i%2?'bin':'bench',s*8.3,z,-s*PI/2)}
    if(['city','home','gate','kuwait','metro','banks'].includes(m)&&rnd()<.34&&!open(z,8)&&!hole(z,7)&&z>26&&z<L-20&&!course.some(o=>o.type==='edge'&&Math.abs(o.z-z)<9))add(['sedan','suv','suv','pickup','taxi','van'][Math.floor(rnd()*6)],s*5.02,z,rnd()<.5?0:PI,1,paint());
    if(!['bridge','tunnel','under'].includes(m)&&rnd()<.3)person(s*(7.6+rnd()),z+2,rnd()*6)
   }
  }
  // Side streets for crossing traffic.
  for(const z of mouths)for(const s of [-1,1]){const m=zone(z);if(['sea','bridge'].includes(m)||s>0&&sea.has(m)||shut(z))continue;
   list.push({k:'slab',m:scl(bone(unit,s*36,.17,-z),30,1,4.6),t:tint(0x4c4f55)});for(const q of [-1,1])add('lantern',s*6.6,z+q*5.3)}
  // Landmarks
  const mid=(name)=>{const i=stage.zones.indexOf(name);return i<0?null:L*(i+.5)/6};
  const C=stage.country,far=(k,x,z,s,y=0)=>add(k,x,z,face(Math.sign(x)),s,0,y);
  if(C==='البحرين'){if(!stage.i){add('gate',0,672,0,1);far('sails',62,300,1.25);far('mosque',-30,430,1.5)}else far('sails',-52,360,1.3)}
  if(stage.skyID===3)for(const z of [L*.3,L*.85])far('kingdom',-50,z,1.3);
  if(C.includes('الكويت')&&!stage.boss&&stage.i!==20){const z=mid('kuwait')||L*.3;add('kwtower',44,z,0,1.25)}
  if(C==='قطر'||C==='الإمارات')for(const z of [L*.2,L*.55,L*.9]){far('tower4',-44,z,1.5);far('tower1',-62,z+50,1.5)}
  if(C==='عُمان'&&zone(L*.9)!=='rock')far('mosque',-26,L*.62,1.3);
  if(stage.zones.includes('bridge'))for(let z=70;z<L-20;z+=92)if(zone(z)==='bridge')add('pylon',0,z);
  if(!stage.boss)add('arch',0,3)
  return list
 }
 function build(){
  const key=stage.i+':'+L+':'+course.length+':'+(course[1]?.type||'');if(built===key)return;built=key;
  G3.statics(dress(),ground());
  // Most sections are short, keep at most six for the shader.
  while(insides.length>6)insides.splice(insides.length-2,1)
 }
 return {build,theme,looks,get lamps(){return lamps},get actors(){return actors},get insides(){return insides},paint:carPaint,flagOf,reset(){built=null}}
})();
