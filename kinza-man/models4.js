'use strict';
// The two rival soda companies, their bottles and factory, and the shops where
// every running stage ends. Nothing here copies a real brand.
const PLACES={
 // stage id: [sign, wall layer, wall colour, upper floor layer, petrol canopy, trim colour]
 0:[0,12,0xf2e6cf,2,0,0x0a2fa8],1:[1,12,0xdfe6ea,4,0,0x0b6b5d],3:[2,12,0xefe3c8,0,1,0x0a2fa8],4:[3,12,0xe9ecef,5,0,0x1b7a3e],
 9:[4,12,0xf0eef0,0,0,0x8a1538],10:[5,12,0xf3ead6,3,0,0x0a6f92],19:[6,13,0xffffff,0,0,0x0a6f92],15:[7,12,0xe7edf2,4,0,0x0a2fa8],
 12:[8,7,0xffffff,0,0,0x7a3b12],13:[9,12,0xf4ecd9,3,0,0x0f5c7a],6:[10,12,0xefe6d6,2,0,0x0a2fa8],7:[11,6,0xffffff,0,0,0x7c2331],
 18:[12,12,0xf0dfba,0,1,0xb3131c],20:[13,12,0xc9d2d8,0,0,0x0a2fa8]
};
const PLACE_NAMES=['برادة المنامة','بقالة المرفأ','محطة الصحرا','سوبرماركت النخيل','كافتيريا الاستاد','كافتيريا الكورنيش','استراحة البحر','بقالة المارينا','دكان الجبل','دكان مطرح','برادة الكويت','بقالة المباركية','محطة الأحساء','كانتين المصنع'];
const COMPANY={red:[1,.12,.08],blue:[.12,.62,1]};
function rivalTextures(){
 const S=1024,cvs=f=>{const c=surface(S);f(c.getContext('2d'));return c},font='"Geeza Pro",Arab';
 const flame=(q,x,y,r,col='#fff')=>{q.save();q.translate(x,y);q.scale(r,r);q.beginPath();q.moveTo(0,-1);q.bezierCurveTo(.2,-.45,.78,-.2,.62,.42);q.bezierCurveTo(.5,.95,-.5,.95,-.62,.42);q.bezierCurveTo(-.72,.02,-.34,-.12,-.3,-.5);q.bezierCurveTo(-.1,-.36,-.06,-.2,-.05,-.05);q.bezierCurveTo(.12,-.35,.1,-.66,0,-1);q.fillStyle=col;q.fill();q.beginPath();q.ellipse(0,.5,.24,.3,0,0,tau);q.fillStyle='#ffb52b';q.fill();q.restore()};
 const bolt=(q,x,y,r,col='#fff')=>path(q,[.15,-1,-.55,.16,-.06,.16,-.2,1,.56,-.24,.06,-.24,.42,-1].map((v,i)=>v*r+(i%2?y:x)),col);
 // Shop signs, then the two company boards.
 const tone=['#0a2fa8','#0b6b5d','#0a2fa8','#1b7a3e','#8a1538','#0a6f92','#0a6f92','#12356b','#7a3b12','#0f5c7a','#0a2fa8','#7c2331','#b3131c','#2c3038'];
 G3.layer(26,cvs(q=>{for(let i=0;i<16;i++){const x=i%2*512,y=(i>>1)*128,foe=i>13,a=foe?(i===14?'#b3101a':'#0b57c9'):tone[i];
  rect(q,x,y,512,128,a);q.globalAlpha=.22;rect(q,x,y,512,44,grad(q,0,y,0,y+44,'#fff','#fff0'));q.globalAlpha=1;q.strokeStyle='#fff';q.lineWidth=5;q.strokeRect(x+10,y+10,492,108);
  if(foe){(i===14?flame:bolt)(q,x+78,y+64,42);label(q,i===14?'الشركة الحمرا':'الشركة الزرقا',x+304,y+70,62,'#fff',font)}
  else{label(q,PLACE_NAMES[i],x+296,y+71,58,'#fff',font);rect(q,x+22,y+22,74,84,'#fff');label(q,'kinza',x+59,y+60,26,'#0a2fa8','Race');rect(q,x+22,y+92,74,14,'#e0122f')}}}));
 // Shelves packed with goods.
 G3.layer(27,cvs(q=>{rect(q,0,0,S,S,'#e9e4d8');let n=77;const r=()=>(n=n*16807%2147483647)/2147483647,C=['#d3122b','#f0a81c','#1767c9','#2c8a4b','#f4f1e6','#7a2f8f','#e8641b','#0aa3a3','#8a4a1f'];
  for(let j=0;j<6;j++){const y=j*170;rect(q,0,y,S,170,grad(q,0,y,0,y+170,'#7d7466','#c9c0ae'));let x=6;while(x<S-20){const w=Math.min(26+r()*44,S-x),h=70+r()*66,c=C[Math.floor(r()*C.length)],k=1+Math.floor(r()*3);for(let i=0;i<k&&x+w<=S+1;i++){rect(q,x,y+152-h,w-4,h,c);rect(q,x+3,y+152-h*.66,w-10,h*.3,'#fffd');rect(q,x+2,y+152-h,5,h,'#fff5');x+=w}}rect(q,0,y+150,S,20,'#f5f2ea');for(let i=0;i<16;i++)rect(q,i*64+12,y+153,34,13,i%3?'#ffe04a':'#e0122f')}}));
 // Factory wall: panels, pipes and warning bands.
 G3.layer(28,cvs(q=>{rect(q,0,0,S,S,'#4a5260');for(let y=0;y<4;y++)for(let x=0;x<4;x++){rect(q,x*256+5,y*256+5,246,246,grad(q,0,y*256,0,y*256+256,'#687385','#3c4452'));for(const a of [22,234])for(const b of [22,234])dot(q,x*256+a,y*256+b,6,6,'#9aa6b6')}
  for(const [y,c] of [[150,'#9a2430'],[196,'#27629c'],[560,'#8b95a2']]){rect(q,0,y,S,30,grad(q,0,y,0,y+30,'#fff5',c,c,'#0006'));for(let x=90;x<S;x+=250)rect(q,x,y-5,18,40,'#20242c')}
  for(let i=-2;i<20;i++)path(q,[i*64,S,i*64+32,S,i*64+92,S-70,i*64+60,S-70],'#f2b21c')}));
 const tag=(a,b,f,t)=>cvs(q=>{rect(q,0,0,S,S,grad(q,0,0,S,0,b,a,b,a,b));for(const x of [256,768]){q.save();q.translate(x,512);q.rotate(-PI/2);f(q,-270,0,150);q.restore();q.save();q.translate(x,400);q.rotate(-PI/2);label(q,t,70,0,210,'#fff',font);q.restore()}rect(q,0,0,S,60,'#fff');rect(q,0,S-60,S,60,'#fff')});
 G3.layer(29,tag('#d01020','#8c0812',flame,'الحمرا'));G3.layer(30,tag('#1470e0','#0a3a8c',bolt,'الزرقا'));
}
const SIGN2=i=>{const u=i%2*.5,v=1-(i>>1)*.125;return [u+.002,v-.123,u+.498,v-.002]};
(M=>{if(!G3.ok)return;
 // Plain straight bottle, one metre long, lying on the x axis.
 const body=[[-.5,0],[-.5,.15],[-.48,.166],[.06,.166],[.17,.15],[.27,.082],[.42,.058],[.43,.072],[.46,.072]],scaleRow=(k,r)=>body.map(([y,q])=>[y*k,q*r]);
 const flask=red=>()=>{const b=new MB;b.mat(red?0x4d0d10:0x0a2250,-1,.97,.05).lathe(body,18,{axis:'x'});b.mat(0xffffff,red?29:30,.5,.12).lathe([[-.3,.17],[.02,.17]],18,{axis:'x'});b.mat(red?0xe8b02a:0xdfe7ee,-1,.9).lathe([[.45,.078],[.5,.078],[.5,0]],14,{axis:'x'});return b};
 M.flaskR=flask(1);M.flaskB=flask(0);
 // The rolling giant: dark drink behind thick glass.
 M.gbottle=()=>{const b=new MB,k=10.4,r=14.6;b.mat(0x3b080b,-1,.98,.06).lathe(scaleRow(k,r),44,{axis:'x'});b.mat(0xffffff,29,.6,.1).lathe([[-3.4,2.46],[.3,2.46]],44,{axis:'x',rep:2});b.mat(0xe8b02a,-1,.92).lathe([[4.66,1.14],[5.2,1.14],[5.2,0]],26,{axis:'x'});for(let i=0;i<24;i++){const a=i/24*tau;b.box(4.93,1.14*cos(a)-.06,1.14*sin(a),.5,.12,.12,'')}b.mat(0xffffff,-1,.9,.25);for(let i=0;i<5;i++){const a=i*tau/5;b.box(-4.3,2.44*cos(a),2.44*sin(a),1.1,.05,.1,'').box(1.1,2.3*cos(a),2.3*sin(a),.7,.05,.1,'')}return b};
 // A counterfeit can: dented, black, with its paint scraped off.
 M.fakecan=()=>{const b=new MB;b.mat(0x8f97a6,18,.7,.02).lathe([[-4.2,2.55],[-2.2,2.55],[-1.8,2.4],[-1.3,2.55],[2.1,2.55],[2.5,2.42],[2.9,2.55],[4.2,2.55]],34,{axis:'x'});b.mat(0x3a3f49,-1,.9);for(const s of [-1,1])b.lathe(s>0?[[4.2,2.55],[4.65,2.15],[4.75,2.2],[4.75,2],[4.55,1.9],[4.55,0]]:[[-4.55,0],[-4.55,1.9],[-4.75,2],[-4.75,2.2],[-4.65,2.15],[-4.2,2.55]],34,{axis:'x'});for(const s of [-1,1]){const c=s>0?0xff2433:0x2aa4ff;b.mat(c,-1,.4,3).lathe([[s*3.5-.09,2.58],[s*3.5+.09,2.58]],34,{axis:'x'})}b.mat(0xd9dee6,-1,.9);for(let i=0;i<12;i++){const a=i*tau/12;b.ball(0,2.55*cos(a),2.55*sin(a),.13,.13,.13,6)}return b};
 // Glass prison around a captured friend.
 M.cage=()=>{const b=new MB,rows=[[.22,.86],[2.25,.86],[2.55,.78],[2.95,.44],[3.5,.31],[3.56,.37],[3.7,.37]];b.mat(0xd9f4ff,-2,.95,.75).lathe(rows,30);b.mat(0x2a3038,-1,.8).cyl(0,0,0,1.02,.22,28);b.mat(0xff2a3a,-1,.3,3.4).lathe([[.2,1.03],[.25,1.03]],28);b.mat(0xe8b02a,-1,.92).cyl(0,3.68,0,.43,.2,22);b.mat(0xffffff,-1,.9,1.1);for(const [a,y,h] of [[.7,.7,1.3],[.84,.9,.7],[3.9,.6,1.1]])b.box(.85*sin(a),y,.85*cos(a),.05,h,.05,'');return b};
 // Bottles long enough to block two lanes, rolling or carried by two guards.
 const roll=red=>()=>{const b=new MB;b.mat(red?0x4d0d10:0x0a2250,-1,.97,.06).lathe(scaleRow(4.4,2.6),22,{axis:'x'});b.mat(0xffffff,red?29:30,.5,.14).lathe([[-1.35,.44],[.15,.44]],22,{axis:'x',rep:1});b.mat(red?0xe8b02a:0xdfe7ee,-1,.9).lathe([[1.98,.21],[2.2,.21],[2.2,0]],16,{axis:'x'});return b};
 M.rollR=roll(1);M.rollB=roll(0);
 // Company cars: a tinted sedan with a ram, light strips and a bottle on the roof.
 const rival=red=>()=>{const b=M.sedan(),c=red?0xff2433:0x2aa4ff;b.mat(0x1a1d22,-1,.7).box(0,.28,-2.45,1.9,.5,.3,'');b.mat(0xffffff,24,.3).quad([.95,.3,-2.61],[-.95,.3,-2.61],[-.95,.76,-2.61],[.95,.76,-2.61],[0,.1,1,.3]);b.mat(c,-1,.4,3.4).box(0,.16,0,1.96,.05,3.6,'').box(0,.84,-2.44,1.5,.05,.05,'');b.mat(red?0x4d0d10:0x0a2250,-1,.97,.06).lathe(scaleRow(1.7,1.9),16,{axis:'x',y:1.78,z:.2});b.mat(0xffffff,red?29:30,.5,.25).lathe([[-.52,.325],[.04,.325]],16,{axis:'x',y:1.78,z:.2});return b};
 M.rivalR=rival(1);M.rivalB=rival(0);
 M.press=()=>{const b=new MB;b.mat(0x59626f,-1,.7).box(0,.22,0,1.5,.9,1.3,'');b.mat(0xffffff,24,.3);for(const s of [-1,1])b.quad([s*-.76,.24,s*.66],[s*.76,.24,s*.66],[s*.76,.66,s*.66],[s*-.76,.66,s*.66],[0,.1,.9,.3]);b.mat(0x2a2f37,-1,.5).box(0,0,0,1.56,.22,1.36,'');b.mat(0xd5dbe2,-1,.95).cyl(0,1.1,0,.2,8,14);b.mat(0xff3040,-1,.3,3).box(0,1.13,.5,1.1,.08,.1,'');return b};
 M.binhat=()=>{const b=new MB;b.mat(0x7f8891,-1,.7).lathe([[0,.34],[.92,.4]],20);b.mat(0x5b636c,-1,.6);for(const y of [.24,.5,.76])b.lathe([[y-.03,.37+y*.05],[y,.395+y*.05],[y+.03,.37+y*.05]],20);b.mat(0x3c434b,-1,.5).cyl(0,-.02,0,.35,.04,20).lathe([[.9,.42],[.95,.42]],20);return b};
 // Factory sections. A roofed tile for the run and an open one for the scenes.
 const plant=open=>()=>{const b=new MB;b.mat(0xffffff,28,.5);for(const s of [-1,1]){const w=s<0?[[-7.2,0,6],[-7.2,0,-6],[-7.2,6.6,-6],[-7.2,6.6,6]]:[[7.2,0,-6],[7.2,0,6],[7.2,6.6,6],[7.2,6.6,-6]];b.quad(...w,[0,0,2,1]);
   const c=s<0?0xff2433:0x2aa4ff;b.mat(c,-1,.3,3.4).box(s*7.08,3.25,0,.1,.12,11.6,'').box(s*7.08,5.7,0,.1,.1,11.6,'');b.mat(0x2b313a,-1,.6).box(s*5.95,0,0,1.5,.86,12);b.mat(0x15181d,-1,.3).box(s*5.95,.86,0,1.2,.06,12);b.mat(c,-1,.4,1.6).box(s*5.18,.4,0,.04,.08,11.8,'');
   for(let i=0;i<6;i++){const z=-5+i*2,f=(k,r)=>body.map(([y,q])=>[(y+.5)*k+.92,q*r]);b.mat(s<0?0x4d0d10:0x0a2250,-1,.97,.05).lathe(f(1.2,1.25),10,{x:s*5.95,z});b.mat(0xffffff,s<0?29:30,.5,.15).lathe([[1.14,.212],[1.5,.212]],10,{x:s*5.95,z})}
   b.mat(s<0?0x8c1f2a:0x1f4f86,-1,.6).tube([[s*6.6,4.4,-6],[s*6.6,4.4,6]],.24,10).tube([[s*6.2,5,-6],[s*6.2,5,6]],.16,8)}
  if(!open){b.mat(0x3c444f,28,.3).quad([-7.2,6.6,6],[-7.2,6.6,-6],[7.2,6.6,-6],[7.2,6.6,6],[0,0,2,1]);b.mat(0xfff0d0,-1,.2,4).box(-2.6,6.4,0,.3,.1,4.6,'').box(2.6,6.4,0,.3,.1,4.6,'')}
  b.mat(0x59626e,-1,.6);for(const z of [-5.6,.4]){b.box(0,6.05,z,14.4,.3,.3,'').box(-7,0,z,.3,6.3,.3,'').box(7,0,z,.3,6.3,.3,'')}return b};
 M.plant=plant(0);M.lair=plant(1);
 M.lairfloor=()=>{const b=new MB;b.mat(0x5d6673,28,.82).quad([-9,0,10],[9,0,10],[9,0,-10],[-9,0,-10],[0,0,3,3]);return b};
 M.lairback=()=>{const b=new MB;b.mat(0xffffff,28,.5).quad([-9,0,0],[9,0,0],[9,7.2,0],[-9,7.2,0],[0,0,2.6,1]);for(const s of [-1,1]){b.mat(0xffffff,26,.4,.75).quad([s*3.9-2.6,4.5,.1],[s*3.9+2.6,4.5,.1],[s*3.9+2.6,5.8,.1],[s*3.9-2.6,5.8,.1],SIGN2(s<0?14:15));b.mat(s<0?0xff2433:0x2aa4ff,-1,.3,3.5).box(s*3.9,4.3,.1,5.4,.08,.1,'').box(s*3.9,5.9,.1,5.4,.08,.1,'')}return b};
 // The bottling machine: cans go in on the left, bottles leave on the right.
 M.machine=()=>{const b=new MB;b.mat(0x3a414d,-1,.75).box(0,0,0,3.2,3.3,2.2,'b',.94);b.mat(0xffffff,24,.3).quad([-1.55,.1,1.11],[1.55,.1,1.11],[1.55,.5,1.1],[-1.55,.5,1.1],[0,.1,1.8,.3]);for(const s of [-1,1]){const c=s<0?0xff2433:0x2aa4ff;b.mat(c,-1,.5,3.6).lathe([[0,.62],[.06,.62],[.06,.5],[0,.5]],26,{x:s*.72,y:2.05,z:1.09,axis:'z'});b.mat(0xd7dde4,-1,.95).cyl(s*.72,2.05,1.08,.46,.05,20,'z');b.mat(c,-1,.4,2).box(s*1.56,1.2,1.0,.06,1.5,.06,'')}
  b.mat(0x8d97a3,-1,.8).lathe([[3.25,.5],[3.7,.55],[4.3,1.05],[4.36,1.05]],22);b.mat(0x11141a,-1,.2).box(-1.58,.82,.35,.2,.75,.9,'').box(1.58,.82,.35,.2,1.05,.9,'');b.mat(0xffffff,26,.4,.6).quad([-1.3,2.72,1.06],[-.05,2.72,1.06],[-.05,3.03,1.05],[-1.3,3.03,1.05],SIGN2(14)).quad([.05,2.72,1.06],[1.3,2.72,1.06],[1.3,3.03,1.05],[.05,3.03,1.05],SIGN2(15));return b};
 M.belt=()=>{const b=new MB;b.mat(0x2b313a,-1,.6).box(0,0,0,4.4,.7,.9);b.mat(0x15181d,-1,.3).box(0,.7,0,4.4,.06,.8);b.mat(0xe8b02a,-1,.4,.5).box(0,.5,.46,4.4,.08,.02,'');return b};
 // Shop fridge. Right door opens; the lower shelf is where the hand goes.
 const cooler=full=>()=>{const b=new MB;b.mat(0x0a2fa8,-1,.8).box(.52,0,-1.24,1.72,2.5,.06,'').box(-.31,0,-.88,.08,2.5,.76,'').box(1.35,0,-.88,.08,2.5,.76,'').box(.52,0,-.88,1.7,.2,.76,'').box(.52,2.12,-.86,1.74,.42,.82,'');
  b.mat(0xffffff,26,.5,1).quad([-.3,2.15,-.44],[1.34,2.15,-.44],[1.34,2.51,-.44],[-.3,2.51,-.44],SIGN2(0));b.mat(0xffffff,16,.5,1).quad([-.3,2.15,-.43],[1.34,2.15,-.43],[1.34,2.51,-.43],[-.3,2.51,-.43],SHOP(12));
  b.mat(0xeaf6ff,-1,.3,1).quad([-.27,.2,-1.2],[1.31,.2,-1.2],[1.31,2.12,-1.2],[-.27,2.12,-1.2]);for(const y of [.2,.66,1.14,1.62]){b.mat(0xdfe9f0,-1,.7,.3).box(.52,y-.02,-.85,1.56,.03,.66,'');for(let i=0;i<8;i++)for(const z of [-.64,-.92]){const x=-.16+i*.194;if(y<.3&&i===4&&z>-.7)continue;if(!full){const rows=body.map(([h,r])=>[y+.015+(h+.5)*.4,r*.4]);b.mat((i+(z>-.7))%2?0x4d0d10:0x0a2250,-1,.97,.1).lathe(rows,9,{x,z});b.mat(0xffffff,(i+(z>-.7))%2?29:30,.5,.3).lathe([[y+.1,.068],[y+.22,.068]],9,{x,z});continue}b.mat(0xffffff,18,.8,.35).lathe([[y+.015,.07],[y+.255,.07]],10,{x,z});b.mat(0xdfe6ec,-1,.96).cyl(x,y+.25,z,.062,.018,10)}}
  b.mat(0xffffff,-1,.3,4).box(.52,2.08,-.55,1.5,.03,.05,'');return b};
 M.kfridge=cooler(1);M.bfridge=cooler(0);
 const door=()=>{const b=new MB;b.mat(0xe7edf2,-1,.85).box(-.39,.2,0,.78,.06,.05,'').box(-.39,2.04,0,.78,.06,.05,'').box(-.025,.2,0,.05,1.9,.05,'').box(-.755,.2,0,.05,1.9,.05,'');b.mat(0xd9f4ff,-2,.95,.5).quad([-.74,.25,.01],[-.04,.25,.01],[-.04,2.05,.01],[-.74,2.05,.01]);b.mat(0xffffff,-1,.9,.9).quad([-.5,1.2,.02],[-.44,1.2,.02],[-.2,1.95,.02],[-.26,1.95,.02]);b.mat(0xcfd6dd,-1,.95).box(-.7,.95,.06,.04,.6,.05,'');return b};
 M.kdoor=door;
 // One shop per running stage. Origin: where the runner stops.
 for(const id in PLACES)M['place'+id]=()=>{const [sg,lay,col,up,petrol,trim]=PLACES[id],b=new MB,W=8,F=7,B=-1.9,H=3.55;
  b.mat(0xcfc8b8,12,.1,0,3).box(0,-.7,2.6,16.4,.7,10,'t');b.mat(0xf3efe6,12,.6,.12).quad([-6,.025,F+.4],[6,.025,F+.4],[6,.025,B],[-6,.025,B],[0,0,6,5]);b.mat(trim,-1,.5);for(let i=0;i<5;i++)b.box(0,.026,F-1-i*2,12,.006,.1,'');
  // Shell
  b.mat(0xf4efe2,12,.12,.3).quad([-6,0,B],[6,0,B],[6,H,B],[-6,H,B],[0,0,4,1.2]).quad([-6,0,F],[-6,0,B],[-6,H,B],[-6,H,F],[0,0,3,1.2]).quad([6,0,B],[6,0,F],[6,H,F],[6,H,B],[0,0,3,1.2]).quad([-6,H,F],[-6,H,B],[6,H,B],[6,H,F],[0,0,3,3]);
  b.mat(0xfffbf0,-1,.3,2.6);for(const z of [.2,3.4])for(const x of [-2.6,2.6])b.box(x,H-.07,z,1.8,.06,.3,'');
  for(const s of [-1,1]){const x=s*5.72;b.mat(0xffffff,27,.35,.16).quad(...(s<0?[[-5.5,.1,F-1],[-5.5,.1,B+.1],[-5.5,2.5,B+.1],[-5.5,2.5,F-1]]:[[5.5,.1,B+.1],[5.5,.1,F-1],[5.5,2.5,F-1],[5.5,2.5,B+.1]]),[0,0,2.6,1]);b.mat(0x8a8f96,-1,.5).box(x,0,2.5,.5,.1,7.6,'').box(x,2.5,2.5,.56,.08,7.6,'')}
  b.mat(0xffffff,27,.5,.35).quad([2.1,.15,B+.42],[5.3,.15,B+.42],[5.3,2.3,B+.42],[2.1,2.3,B+.42],[0,.16,1,1]);b.mat(trim,-1,.7).box(3.7,2.3,B+.22,3.3,.36,.44,'').box(3.7,0,B+.22,3.3,.15,.44,'');
  b.mat(0xffffff,27,.4,.2).quad([-5.2,1.25,B+.12],[-1.2,1.25,B+.12],[-1.2,2.8,B+.12],[-5.2,2.8,B+.12],[0,0,1.2,.66]);
  // A plain lit panel behind the till, so the shopkeeper stands out.
  b.mat(trim,-1,.4,.25).box(-3.5,.9,B+.16,1.7,2.1,.06,'');b.mat(0xfffbf0,-1,.3,2.4).box(-3.5,3,B+.3,1.7,.07,.3,'');
  // Counter
  b.mat(trim,-1,.5).box(-3.5,0,-.35,2.7,.95,.7);b.mat(0xb98250,13,.4,0,1).box(-3.5,.95,-.35,2.9,.07,.86,'');b.mat(0x2a2f37,-1,.5).box(-4.3,1.02,-.4,.5,.34,.4,'',.8);b.mat(0x77ffc6,-1,.3,1.8).box(-4.3,1.22,-.18,.3,.09,.03,'');for(let i=0;i<4;i++){b.mat([0xe8781c,0xc71f2d,0x5f9a2d,0xf0b41e][i],-1,.7).cyl(-3.5+i*.28,1.02,-.3,.1,.26,10);b.mat(0xeeeeee,-1,.8).cyl(-3.5+i*.28,1.28,-.3,.09,.04,10)}
  b.mat(0xffffff,16,.4,.6).quad([-4.7,.2,.01],[-2.3,.2,.01],[-2.3,.8,.01],[-4.7,.8,.01],SHOP(13));
  // Front
  for(const s of [-1,1]){const a=s<0?-W:2.7,e=s<0?-2.7:W;b.mat(col,lay,.14).quad([a,0,F+.3],[e,0,F+.3],[e,3.2,F+.3],[a,3.2,F+.3],[0,0,1.8,1.1]);b.mat(0xffffff,27,.6,.3).quad([a+1,.75,F+.33],[e-1,.75,F+.33],[e-1,2.45,F+.33],[a+1,2.45,F+.33],[0,0,1,.5]);b.mat(0xf2f4f5,-1,.5).box((a+e)/2,.66,F+.36,3.5,.1,.14,'').box((a+e)/2,2.44,F+.36,3.5,.08,.14,'').box(a+1,.7,F+.36,.08,1.8,.1,'').box(e-1,.7,F+.36,.08,1.8,.1,'');
   b.mat(0xffffff,25,.15).quad([a+.4,2.6,F+1.55],[e-.4,2.6,F+1.55],[e-.4,3.15,F+.3],[a+.4,3.15,F+.3],[0,0,1.5,.3]);b.mat(col,lay,.14).quad(...(s<0?[[-W,0,B-.2],[-W,0,F+.3],[-W,5.4,F+.3],[-W,5.4,B-.2]]:[[W,0,F+.3],[W,0,B-.2],[W,5.4,B-.2],[W,5.4,F+.3]]),[0,0,2,1.5]);b.mat(trim,-1,.5).box(s*2.7,0,F+.32,.26,3.3,.3,'')}
  b.mat(col,lay,.14).quad([-W,3.2,F+.3],[W,3.2,F+.3],[W,5.4,F+.3],[-W,5.4,F+.3],[0,0,4,.7]);b.mat(trim,-1,.5).box(0,3.15,F+.34,5.7,.22,.34,'').box(0,5.3,F+.2,16.4,.24,.6,'');
  b.mat(0xf3f5f6,-1,.5).box(0,3.52,F+.42,7.5,1.62,.14,'');b.mat(0xffffff,26,.45,.75).quad([-3.65,3.6,F+.5],[3.65,3.6,F+.5],[3.65,5.06,F+.5],[-3.65,5.06,F+.5],SIGN2(sg));b.mat(0xfff0c8,-1,.3,3);for(let i=-2;i<3;i++)b.box(i*1.5,5.3,F+.8,.36,.1,.16,'');
  if(up){b.mat(0xffffff,up,.2,.1).quad([-W,5.5,F],[W,5.5,F],[W,10.6,F],[-W,10.6,F],[0,0,1.6,.8]);b.mat(0xe9dcc2,12,.1).box(0,10.6,F-.4,16.4,.5,1,'');for(const s of [-1,1])b.quad([s*W,5.5,s>0?F:B],[s*W,5.5,s>0?B:F],[s*W,10.6,s>0?B:F],[s*W,10.6,s>0?F:B])}
  else{b.mat(0xe9dcc2,12,.1).box(0,5.4,F-.2,16.2,.5,.3,'');b.mat(0xdfe5ea,-1,.4).box(-4.6,5.4,F-2.4,1.3,.9,.9,'').box(4,5.4,F-2.8,1.3,.9,.9,'');b.mat(0xf0f2f2,-1,.3).cyl(6,5.4,F-3,.8,1.5,14)}
  // Pavement clutter: freezer, crates, chairs, plants.
  b.mat(0xf4f7f9,-1,.7).box(-5.6,0,F+1.1,1.7,.9,.75,'');b.mat(0x9fe4ff,-1,.95).box(-5.6,.9,F+1.1,1.62,.05,.68,'');b.mat(0xffffff,16,.4,.4).quad([-6.4,.15,F+1.49],[-4.8,.15,F+1.49],[-4.8,.75,F+1.49],[-6.4,.75,F+1.49],SHOP(12));
  for(let i=0;i<3;i++){b.mat([0x0a2fa8,0xd3122b,0x0a2fa8][i],-1,.5).box(5+(i%2)*.1,i*.36,F+1,.95,.33,.66,'');}for(const s of [-1,1]){b.mat(0xa0542c,-1,.2).lathe([[0,.2],[.42,.28]],12,{x:s*3.3,z:F+1});b.mat(0x3d8a35,15,.1);for(let i=0;i<5;i++){const a=i*1.26;b.quad([s*3.3-.3*cos(a),.4,F+1-.3*sin(a)],[s*3.3+.3*cos(a),.4,F+1+.3*sin(a)],[s*3.3+.36*cos(a),1.15,F+1+.36*sin(a)],[s*3.3-.36*cos(a),1.15,F+1-.36*sin(a)])}}
  if(petrol){const z0=10.4,z1=20.4,m=(z0+z1)/2;b.mat(0xf6f8f9,-1,.5).box(0,4.75,m,15.6,.7,10.2,'');b.mat(trim,-1,.5,.35).box(0,4.9,m,15.7,.34,10.3,'');b.mat(0xffffff,26,.4,.7).quad([-3,4.76,z1+.2],[3,4.76,z1+.2],[3,5.9,z1+.2],[-3,5.9,z1+.2],SIGN2(sg));b.mat(0xfffbf0,-1,.3,3);for(const x of [-3.4,0,3.4])for(const z of [-3,0,3])b.box(x,4.72,m+z,.9,.05,.5,'');
   for(const s of [-1,1]){b.mat(0xdfe3e6,-1,.6);for(const z of [z0+1,z1-1])b.box(s*6.1,0,z,.42,4.8,.42,'');b.mat(0xd8d2c4,12,.1,0,2).box(s*5.55,0,m,1.3,.16,6.4);for(const z of [-1.7,1.7]){b.mat(0xf4f6f7,-1,.7).box(s*5.55,.16,m+z,.7,1.75,.9,'',.96);b.mat(trim,-1,.6,.3).box(s*5.55,1.55,m+z,.74,.38,.94,'');b.mat(0x0d1a26,-1,.9).box(s*5.18,1.05,m+z,.04,.36,.6,'').box(s*5.92,1.05,m+z,.04,.36,.6,'');b.mat(0x15171b,-1,.3).tube([[s*5.2,1.2,m+z+.5],[s*5.05,.55,m+z+.62],[s*5.25,.5,m+z+.35],[s*5.25,1.1,m+z+.3]],.03,5)}}}
  return b};
 // Jagged pieces that fly when a prison breaks.
 M.shard=()=>new MB().mat(0xd6f4ff,-1,.97,.8).quad([-.1,-.12,0],[.12,-.07,0],[.05,.14,0],[-.05,.09,0]);
})(G3.makers||{});
