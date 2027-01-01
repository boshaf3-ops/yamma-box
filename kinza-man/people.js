'use strict';
// Everyone who is not a hero: shopkeepers, drivers, workers, company guards and
// riders. They all use the athletes' body and hands, so they move and hold up
// close to the camera exactly like the heroes do.
const CIVIL=[
 // suit-mesh colours: [shirt or robe, trousers, shoes, skin], clothes worn over the body, face in the atlas
 {shirt:0xf6f3ea,legs:0xf2eee4,shoe:0x4a2b16,skin:0xc48d64,wear:'robe',hat:'white',face:0},
 {shirt:0xf6f3ea,legs:0xf2eee4,shoe:0x3a2416,skin:0xac754d,wear:'robe',hat:'red',face:1,shades:1},
 {shirt:0x1f4f8c,legs:0x26334a,shoe:0x3b2415,skin:0x8e5a3a,wear:'vest',hat:'helmet',face:2},
 {shirt:0x15151b,legs:0x15151b,shoe:0x1a1216,skin:0xdba982,wear:'abaya',hat:'shayla',face:3},
 {shirt:0xd9c7a2,legs:0xd6c49e,shoe:0x3a2416,skin:0xac754d,wear:'robe',hat:'red',face:1,cloth:0xa8946c}
];
function peopleTextures(){
 const S=1024,c=surface(S),q=c.getContext('2d'),H=S/2;
 const soft=(x,y,rx,ry,col,a)=>{q.save();q.globalAlpha=a;q.translate(x,y);q.scale(rx,ry);const g=q.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,col+'00');q.fillStyle=g;q.fillRect(-1,-1,2,2);q.restore()};
 const line=(pts,w,col)=>{q.beginPath();q.moveTo(pts[0],pts[1]);q.quadraticCurveTo(pts[2],pts[3],pts[4],pts[5]);q.lineWidth=w;q.strokeStyle=col;q.lineCap='round';q.stroke()};
 const faces=[['#c48d64','#7d4b2e','#17100c',1,.9],['#ac754d','#673b22','#1d120c',1,1],['#8e5a3a','#4e2c19','#0f0a08',0,.75],['#dba982','#a5664b','#1b100d',-1,0]];
 faces.forEach(([skin,dark,hair,beard,thick],n)=>{const X=n%2*H,Y=(n>>1)*H;let seed=n*31+7;const r=()=>(seed=seed*16807%2147483647)/2147483647;
  q.save();q.beginPath();q.rect(X,Y,H,H);q.clip();q.translate(X,Y);q.fillStyle=skin;q.fillRect(0,0,H,H);
  soft(256,120,210,90,'#ffe2c0',.22);soft(150,300,90,80,'#c2553d',.16);soft(362,300,90,80,'#c2553d',.16);soft(40,260,120,300,dark,.25);soft(472,260,120,300,dark,.25);
  for(const s of [-1,1]){const x=256+s*68,y=216;soft(x,y-6,56,36,dark,.3);soft(x,y+28,46,16,dark,.28);soft(256+s*22,250,16,70,dark,.35);soft(256+s*19,302,15,11,'#2a120a',.75);
   q.save();q.beginPath();q.moveTo(x-33,y+3);q.quadraticCurveTo(x,y-22,x+33,y+1);q.quadraticCurveTo(x,y+19,x-33,y+3);q.closePath();q.fillStyle='#f3ece4';q.fill();q.clip();soft(x,y-14,40,14,'#3a2018',.6);
   dot(q,x+s*-2,y-1,13.5,13.5,n===3?'#5b3317':'#3c2110');dot(q,x+s*-2,y-1,6.5,6.5,'#080504');dot(q,x+4,y-6,3.4,3.4,'#fff');q.restore();
   line([x-34,y+3,x,y-24,x+35,y+1],n===3?6.5:4.6,'#140b08');line([x-30,y+5,x,y+19,x+30,y+3],1.8,dark);line([x-30,y-15,x,y-32,x+33,y-13],2,dark);
   if(n===3)line([x+s*33,y+1,x+s*42,y-5,x+s*46,y-10],4,'#140b08');
   for(let i=0;i<46;i++){const u=i/45,bx=x-s*34+s*78*u,by=y-41-13*sin(PI*(.2+.72*u))+(r()-.5)*(n===3?5:10);line([bx,by+5,bx+s*3,by,bx+s*7,by-4],n===3?2.4:3.4,hair)}}
  // Nose bridge light, nostrils, lips.
  soft(256,246,10,62,'#fff0da',.34);soft(256,290,16,12,'#fff0da',.4);line([236,308,256,316,276,308],3,dark);
  const lip=n===3?'#b2374a':'#9b5546';q.beginPath();q.moveTo(216,352);q.quadraticCurveTo(242,339,256,345);q.quadraticCurveTo(270,339,296,352);q.quadraticCurveTo(256,361,216,352);q.fillStyle=n===3?'#9a2a3c':dark;q.fill();
  q.beginPath();q.moveTo(218,353);q.quadraticCurveTo(256,360,294,353);q.quadraticCurveTo(256,380,218,353);q.fillStyle=lip;q.fill();line([218,353,256,358,294,353],2.2,'#3c1712');soft(256,366,22,6,'#ffd9cc',.35);
  if(beard>=0){ // hair by hair: moustache, then jaw line and chin
   const hairAt=(x,y,a,l)=>{q.beginPath();q.moveTo(x,y);q.lineTo(x+l*sin(a),y+l*cos(a));q.stroke()};q.strokeStyle=hair;q.lineWidth=2.3;q.globalAlpha=.85;
   for(let i=0;i<520;i++){const s=r()<.5?-1:1,u=r();hairAt(256+s*(4+58*u),327+13*u+r()*13,s*(.9-.3*u),9)}
   if(beard)for(let i=0;i<4200;i++){const x=40+r()*432,d=Math.abs(x-256)/216,top=d>.34?332-120*Math.max(0,d-.62)/.38+(d<.5?34*(.5-d)/.16:0):378,y=top+r()*(470-top);if(d<.24&&y<384)continue;q.globalAlpha=.55*thick+.35*Math.min(1,(y-top)/40);hairAt(x,y,(r()-.5)*.7,9)}
   else for(let i=0;i<1500;i++){const x=80+r()*352,y=330+r()*130;if(Math.abs(x-256)<50&&y<384)continue;q.globalAlpha=.22;hairAt(x,y,0,4)}q.globalAlpha=1}
  q.restore()});
 G3.layer(31,c);
 const k=surface(S);{const q=k.getContext('2d');rect(q,0,0,S,S,'#f7f2ec');for(let y=0;y<16;y++)for(let x=0;x<16;x++){const a=x*64,b=y*64;rect(q,a+3,b+3,26,26,'#c0172b');rect(q,a+35,b+35,26,26,'#c0172b');for(let i=0;i<4;i++){rect(q,a+35+i*7,b+3,3,26,'#c0172b');rect(q,a+3,b+35+i*7,26,3,'#c0172b')}}}G3.layer(32,k)
}
(M=>{if(!G3.ok)return;
 // Far away the same clothes are cut from a quarter of the triangles.
 let low=0;
 // Cloth is a grid of ellipses whose radius carries folds that deepen downward.
 const cloth=(b,rows,o={})=>{const P=[],n=Math.round((o.n||64)/(low?2.3:1)),m=low?2:o.sub||5;for(let j=0;j+1<rows.length;j++)for(let k=0;k<m+(j+2===rows.length?1:0);k++){const u=k/m,t=u*u*(3-2*u)*.5+u*.5,[y,rx,rz,f=0,z=0]=rows[j].map((v,i)=>mix(v,rows[j+1][i]??0,t)),row=[];
  for(let i=0;i<=n;i++){const a=i/n*tau,w=f*(.55*sin(a*7+y*2.3)+.3*sin(a*13-y*4+1)+.25*sin(a*4+2)+.2*sin(y*17+a*3));row.push([(rx+w)*sin(a),y,(rz+w)*cos(a)+z])}P.push(row)}return b.grid(P,{wrap:1,flip:1,ru:o.ru||1,rv:o.rv||1})};
 const robe=(c,trim)=>{M['robe_t'+c]=()=>{const b=new MB;b.mat(c,-1,.1);cloth(b,[[.692,.064,.068,0,-.003],[.662,.07,.077,0,-.002],[.642,.1,.098,.001],[.612,.17,.126,.002],[.57,.222,.155,.003],[.5,.238,.184,.004],[.36,.226,.184,.006],[.2,.205,.166,.008],[.04,.212,.17,.009,.006],[-.12,.236,.19,.011,.01],[-.2,.243,.195,.012,.01]]);
   b.mat(trim,-1,.15);b.lathe([[.655,.074],[.7,.067],[.703,.062]],28,{sz:1.05,z:-.005});b.mat(c,-1,.16);for(let i=0;i<9;i++){const y=.6-i*.045,z=-(.132+.054*smooth((.62-y)/.14)-.018*smooth((.4-y)/.2));b.box(0,y-.045,z,.04,.046,.012,'')}b.mat(0xe8e2d4,-1,.8);for(const y of [.58,.49,.4,.31])b.ball(0,y,-(.14+.054*smooth((.62-y)/.14)-.018*smooth((.4-y)/.2)),.009,.009,.005,8);b.mat(c,-1,.14).box(.1,.37,-.172,.085,.1,.012,'');b.mat(0x1b2c6b,-1,.9).box(.115,.42,-.18,.01,.075,.008,'');return b};
  M['robe_s'+c]=()=>{const b=new MB;b.mat(c,-1,.1);cloth(b,[[-.06,.243,.196,.008,.01],[-.2,.252,.2,.014,.01],[-.4,.262,.2,.02],[-.65,.292,.205,.026],[-.9,.33,.225,.032],[-.905,.322,.217,.032]],{n:88,sub:6});return b};
  M['robe_u'+c]=()=>{const b=new MB;b.mat(c,-1,.1);cloth(b,[[.101,.004,.004],[.092,.042,.042],[.07,.073,.074,.001],[.035,.095,.097,.002],[-.02,.1,.104,.003],[-.12,.094,.1,.005],[-.26,.085,.09,.007],[-.38,.079,.082,.006]],{n:30});return b};
  M['robe_f'+c]=()=>{const b=new MB;b.mat(c,-1,.1);cloth(b,[[.05,.079,.082,.005],[-.08,.077,.079,.007],[-.2,.068,.07,.005],[-.27,.062,.063,.003]],{n:30});b.mat(c,-1,.2);b.lathe([[-.225,.066],[-.285,.065],[-.287,.056]],24);return b}};
 robe(0xcbc8c0,0xd6d3ca);robe(0xa8946c,0xb7a47c);robe(0x15151b,0xcfa349);
 // The open abaya edge, embroidered in gold.
 M.abaya_trim=()=>{const b=new MB;for(const s of [-1,1]){b.mat(0xcfa349,-1,.85,.05);const p=[];for(let i=0;i<=12;i++){const y=.62-i*.125;p.push([s*(.03+.012*i/12),y,-(.142+.056*smooth((.62-y)/.14)-.016*smooth((.4-y)/.3)+.032*smooth((.1-y)/.9))])}b.tube(p,.008,6);if(!low)for(let i=0;i<22;i++){const u=i/22*12,j=Math.floor(u),f=u-j,a=p[j],c=p[Math.min(12,j+1)];b.ball(mix(a[0],c[0],f)+s*.02,mix(a[1],c[1],f),mix(a[2],c[2],f)-.001,.007,.01,.004,6)}}return b};
 // Work trousers and rolled sleeves, loose over the legs and arms.
 M.pant_t=()=>{const b=new MB;b.mat(0x22304a,-1,.1);cloth(b,[[.09,.098,.118,0],[0,.118,.132,.002],[-.2,.108,.118,.004],[-.4,.092,.1,.005],[-.53,.086,.094,.006]],{n:30});b.box(.1,-.28,.0,.035,.16,.13,'');return b};
 M.pant_c=()=>{const b=new MB;b.mat(0x22304a,-1,.1);cloth(b,[[.06,.085,.092,.004],[-.12,.086,.098,.005],[-.3,.082,.09,.007],[-.44,.084,.094,.008],[-.445,.076,.086,.008]],{n:30});b.mat(0xdfe5e8,-1,.9,.1);b.lathe([[-.24,.089],[-.19,.091]],26,{sz:1.1});return b};
 M.sleeve_u=()=>{const b=new MB;b.mat(0x1d4a80,-1,.1);cloth(b,[[.101,.004,.004],[.092,.046,.046],[.07,.08,.081,.001],[.035,.104,.106,.002],[-.02,.108,.113,.003],[-.12,.1,.106,.004],[-.26,.088,.092,.006],[-.35,.084,.086,.006]],{n:30});return b};
 M.sleeve_f=()=>{const b=new MB;b.mat(0x1d4a80,-1,.1);cloth(b,[[.05,.082,.085,.004],[-.06,.08,.082,.005],[-.12,.074,.076,.003],[-.15,.078,.08,.002],[-.19,.074,.076,.002]],{n:30});return b};
 // Work vest with reflective bands.
 M.vest=()=>{const b=new MB;b.mat(0xff6412,-1,.14);cloth(b,[[.63,.12,.11,0],[.6,.2,.14,.002],[.5,.235,.196,.003],[.36,.232,.192,.004],[.2,.2,.166,.006],[.02,.215,.172,.007],[-.1,.23,.184,.007,.01]]);b.mat(0xe6ff4a,-1,.3,.35);cloth(b,[[.3,.222,.184,.002],[.235,.212,.175,.003]]);cloth(b,[[.12,.211,.173,.003],[.055,.217,.176,.004]]);b.mat(0xdfe5e8,-1,.9,.1);cloth(b,[[.28,.223,.185,.002],[.255,.219,.181,.002]]);b.mat(0xe6ff4a,-1,.3,.35);for(const s of [-1,1])b.tube([[s*.13,.62,-.1],[s*.135,.52,-.198],[s*.13,.3,-.19]],.02,8);b.mat(0x15171b,-1,.5).box(0,-.1,-.19,.016,.72,.01,'').box(.12,.38,-.205,.07,.1,.02,'');return b};
 // Head: an egg with brow, sockets, nose, lips, jaw and ears; the face is painted on the front half.
 M.head0=()=>0;
 for(let n=0;n<4;n++)M['head'+n]=()=>{const b=new MB,P=[],N=low?24:56,R=low?18:44,skin=CIVIL.find(c=>c.face===n).skin,female=n===3,g=(x,s)=>Math.exp(-x*x/(s*s));
  for(let j=0;j<=R;j++){const v=j/R,phi=v*PI,y=cos(phi),q=sin(phi),row=[];for(let i=0;i<=N;i++){const a=(i/N-.5)*tau,f=Math.max(0,cos(a));
    const jaw=Math.max(0,-y),w=.079*(1-(female?.34:.24)*jaw**1.6),d=(a>-PI/2&&a<PI/2?.088:.104)*(1-.1*jaw);
    let x=w*q*sin(a),z=-d*q*cos(a),Y=.128+.125*y+(y<0?-.008*f*jaw:0),X=Math.abs(x),yy=Y-.128;
    if(f>0){let o=0;o+=.021*g(x,.0125+.006*smooth((-yy+.02)/.05))*smooth((.026-yy)/.055)*smooth((yy+.046)/.014);o+=.006*g(x,.05)*g(yy-.036,.013);o-=.0085*g(X-.03,.017)*g(yy-.012,.014);o+=.0045*g(X-.037,.02)*g(yy+.024,.02);o+=.0055*g(x,.02)*g(yy+.062,.008);o-=.003*g(x,.02)*g(yy+.08,.007);o+=.007*g(x,.022)*g(yy+.103,.014);z-=o*f**.5}
    row.push([x,Y,z])}P.push(row)}
  const Q=P.map((r,i)=>r.map((p,j)=>{const w=(j+N-1)%N,e=(j+1)%N,u=P[i][e],v=P[i][w],l=P[Math.min(R,i+1)][j],h=P[Math.max(0,i-1)][j];let k=norm3(cross3(sub3(u,v),sub3(l,h)));if(!isFinite(k[0]))k=[0,i?-1:1,0];if(k[0]*p[0]+k[1]*(p[1]-.128)+k[2]*p[2]<0)k=k.map(t=>-t);return [p,k]}));
  const U=n%2*.5,V=.5-(n>>1)*.5;for(let i=0;i<R;i++)for(let j=0;j<N;j++){const a=((j+.5)/N-.5)*tau,front=Math.abs(a)<PI/2-.02;if(front)b.mat(0xffffff,31,.34);else b.mat(skin,-1,.28);
   for(const [r,c] of [[i,j],[i,j+1],[i+1,j+1],[i,j],[i+1,j+1],[i+1,j]]){const t=(c/N-.5)*tau,p=Q[r][c];b.vert(p[0],p[1],[U+.5*clamp(.5+t/PI,.006,.994),V+.5*clamp((p[0][1]-.003+.004)/.25,.006,.994)])}}
  b.mat(skin,-1,.28);for(const s of [-1,1]){b.ball(s*.08,.128,.004,.012,.03,.018,12);b.ball(s*.085,.128,-.002,.006,.018,.01,10)}b.lathe([[-.07,.056],[-.02,.051],[.04,.05],[.07,.046]],22,{z:.014});return b};
 // Headdress: cap, sides falling in folds, double black cord.
 const ghutra=red=>()=>{const b=new MB,P=[],n=low?32:72,rows=low?12:26;b.mat(red?0xffffff:0xd0cec6,red?32:-1,.1);
  for(let j=0;j<=rows;j++){const v=j/rows,row=[];for(let i=0;i<=n;i++){const u=i/n*2-1,open=mix(.0,1,smooth((v-.3)/.14))*.62,a=PI+ (u)*(PI-open-.03*sin(v*9)),back=Math.max(0,-cos(a-0))*1;
    const drop=smooth((v-.34)/.66),top=clamp(v/.34);let r,y;
    if(v<.34){const t=top*PI*.5;r=.1*sin(t);y=.19+.083*cos(t)}else{y=.19-drop*.37;r=mix(.1,.2,drop**.8)}
    const side=Math.abs(sin(a)),fold=drop*(.016*sin(u*21)+.01*sin(u*37+2)+.008*sin(u*11+v*5));
    r+=fold;const X=r*sin(a)*(v<.34?.98:1+.2*drop*side),Z=-r*cos(a)*(v<.34?1.1:mix(1.1,.86,drop))+.004-.02*drop*(1-side)*0;row.push([X,y-.01*drop*Math.abs(sin(u*9)),Z])}P.push(row)}
  b.grid(P,{flip:0,ru:red?3.2:1,rv:red?2.4:1});b.mat(0x0b0b0d,-1,.45);for(const [y,r] of [[.196,.104],[.219,.098]]){const q=[];for(let i=0;i<=40;i++){const a=i/40*tau;q.push([r*sin(a),y-.012*cos(a)*-1,r*1.1*-cos(a)+.004])}b.tube(q,.0125,10)}return b};
 M.ghutraW=ghutra(0);M.ghutraR=ghutra(1);
 M.hardhat=()=>{const b=new MB;b.mat(0xffc21a,-1,.8);b.lathe([[.165,.098],[.2,.1],[.24,.09],[.272,.06],[.285,.02],[.286,0]],32,{sz:1.14});b.lathe([[.168,.1],[.166,.128],[.16,.13],[.16,.1]],32,{sz:1.2,z:-.008});b.box(0,.262,0,.024,.03,.16,'');for(const s of [-1,1])b.box(s*.04,.252,0,.014,.026,.15,'');b.mat(0x18191c,-1,.3);for(const s of [-1,1])b.tube([[s*.084,.17,-.01],[s*.083,.07,-.02],[s*.03,.0,-.06]],.005,6);b.mat(0xffffff,-1,.5).box(0,.2,-.112,.04,.03,.006,'');return b};
 M.shayla=()=>{const b=new MB,P=[],n=low?28:60,rows=low?11:22;b.mat(0x17171d,-1,.24);for(let j=0;j<=rows;j++){const v=j/rows,row=[];for(let i=0;i<=n;i++){const u=i/n*2-1,hood=v<.72,t=hood?v/.72:1,d=hood?0:(v-.72)/.28,open=hood?.86*sin(PI*clamp((t-.3)/.95)**.8)+.0:mix(.18,.0,d),a=PI+u*(PI-Math.max(0,open)),th=.06+t*2.62;
    let r=hood?.101*sin(th):mix(.052,.17,d),y=hood?.14+.136*cos(th):.022-d*.1;r=Math.max(r,hood?.02:0);if(hood&&t>.7)r=mix(r,.07,(t-.7)/.3);r+=(.003+.008*d)*sin(u*17+v*9);row.push([r*sin(a),y,-r*1.08*cos(a)+.006])}P.push(row)}b.grid(P,{flip:0});b.lathe([[-.05,.074],[-.01,.07],[.02,.066],[.035,.06]],28,{z:.008});return b};
 M.drape=()=>{const b=new MB;b.mat(0x17171d,-1,.24);cloth(b,[[.735,.062,.066,.001,.004],[.7,.078,.084,.003],[.665,.108,.112,.005],[.63,.178,.145,.006],[.585,.243,.176,.007],[.5,.285,.206,.009],[.4,.292,.214,.013],[.395,.285,.208,.013]],{n:84});b.mat(0x2a2733,-1,.3).tube([[-.1,.69,-.05],[-.02,.655,-.115],[.09,.63,-.135],[.17,.54,-.165],[.19,.4,-.205]],.02,8);return b};
 M.shades=()=>{const b=new MB;b.mat(0x0b0c10,-1,1);for(const s of [-1,1]){b.ball(s*.033,.137,-.088,.029,.021,.012,16);b.tube([[s*.058,.144,-.084],[s*.079,.142,-.05],[s*.085,.136,.005]],.0042,6)}b.mat(0xc79a3a,-1,1).tube([[-.012,.143,-.1],[0,.146,-.104],[.012,.143,-.1]],.004,6);return b};
 // Company leaders wear a cape.
 const cape=red=>()=>{const b=new MB,P=[],n=34;b.mat(red?0xa80f1b:0x1152b8,-1,.3,.05);for(let j=0;j<=20;j++){const v=j/20,row=[];for(let i=0;i<=n;i++){const u=i/n*2-1,w=mix(.2,.4,v**.8);row.push([u*w,.6-1.28*v,.17+.09*v+.05*(1-u*u)*(1-v*.4)+v*(.032*sin(u*15)+.02*sin(u*8+v*4))-.1*(1-v)**3*u*u])}P.push(row)}b.grid(P,{flip:1});const back=P.map(r=>r.map(p=>[p[0],p[1],p[2]-.006]));b.mat(0x0d0e12,-1,.2).grid(back,{});b.mat(red?0xe8b02a:0xdfe7ee,-1,.95);for(const s of [-1,1])b.ball(s*.17,.585,-.03,.035,.035,.03,14).ball(s*.19,.6,.09,.03,.03,.03,12);return b};
 M.capeR=cape(1);M.capeB=cape(0);
 // Quad bike on its own; the rider is a full character sitting on it.
 const quad=red=>()=>{const b=new MB,c=red?0xc8101e:0x1260d0,lit=red?0xff3040:0x35a8ff;
  for(const [x,z] of [[-.55,-.7],[.55,-.7],[-.55,.68],[.55,.68]]){const s=Math.sign(x);b.mat(0x121316,-1,.12).lathe([[-.15,.2],[-.15,.31],[-.11,.36],[.11,.36],[.15,.31],[.15,.2]],28,{x,y:.36,z,axis:'x'});for(let i=0;i<18;i++){const a=i/18*tau,m=bone(unit,x,.36+.355*cos(a),z+.355*sin(a),-a+PI/2*0,0,0);b.mat(0x0c0d0f,-1,.1);b.add(new MB().mat(0x0c0d0f,-1,.1).box(-.07,-.01,0,.13,.035,.06,'').box(.07,-.01,.05,.13,.035,.06,''),bone(unit,x,.36+.352*cos(a),z+.352*sin(a),a,0,0))}
   b.mat(0xc3cad1,-1,.95).lathe([[s*.12,.2],[s*.155,.19],[s*.13,.12],[s*.16,.05],[s*.16,0]],20,{x,y:.36,z,axis:'x'});b.mat(lit,-1,.4,2).lathe([[s*.15,.205],[s*.158,.195]],24,{x,y:.36,z,axis:'x'});b.mat(0x8a929b,-1,.8).tube([[x*.9,.38,z],[x*.35,.46,z*.9]],.03,8).tube([[x*.85,.4,z+.05],[x*.5,.74,z*.85]],.035,8);
   b.mat(c,-1,.9);const P=[];for(let j=0;j<=10;j++){const a=(j/10-.5)*2.3,row=[];for(let i=0;i<=6;i++){const u=i/6-.5;row.push([x+u*.38,.38+(.47+.03*(1-4*u*u))*cos(a),z+.5*sin(a)])}P.push(row)}b.grid(P,{flip:1}).grid(P.map(r=>r.map(p=>[p[0],p[1]-.012,p[2]])),{})}
  const body=[[-1.06,.2,.5,.58],[-.95,.3,.5,.74],[-.6,.3,.48,.92],[-.25,.24,.46,.9],[.05,.2,.46,.78],[.5,.22,.48,.78],[.9,.28,.52,.82],[1.02,.2,.58,.76]],G=body.map(([z,w,y0,y1])=>[...Array(17)].map((_,i)=>{const a=i/16*tau,k=Math.sign(sin(a))*Math.abs(sin(a))**.65,l=Math.sign(cos(a))*Math.abs(cos(a))**.65;return [w*k,(y0+y1)/2+(y1-y0)/2*l,z]}));b.mat(c,-1,.9).grid(G,{wrap:1});
  b.mat(0x17181c,-1,.28);const seat=[[.02,.14,.82],[.14,.19,.84],[.5,.2,.83],[.8,.17,.88],[.92,.1,.88]].map(([z,w,y])=>[...Array(13)].map((_,i)=>{const a=-PI/2+i/12*PI;return [w*sin(a),y-.07+.09*cos(a),z]}));b.grid(seat,{flip:1});b.mat(c,-1,.4).tube([[-.19,.79,.15],[-.2,.79,.5],[-.16,.83,.82]],.008,5).tube([[.19,.79,.15],[.2,.79,.5],[.16,.83,.82]],.008,5);
  b.mat(0x2a2e34,-1,.7).box(0,.3,0,.42,.24,1.1,'');b.mat(0xaab2ba,-1,.9);for(const s of [-1,1]){b.box(s*.33,.27,.02,.22,.04,.5,'');b.tube([[s*.2,.45,.3],[s*.3,.5,.7],[s*.3,.56,1.1]],.05,10,1.1)}
  b.mat(0x9aa2aa,-1,.9).tube([[0,.8,-.5],[0,1.08,-.36]],.035,8).tube([[-.4,1.13,-.24],[-.2,1.11,-.34],[0,1.08,-.37],[.2,1.11,-.34],[.4,1.13,-.24]],.019,8);b.mat(0x111215,-1,.3).tube([[-.42,1.13,-.23],[-.28,1.12,-.3]],.03,8).tube([[.42,1.13,-.23],[.28,1.12,-.3]],.03,8);
  b.mat(0x202329,-1,.8).tube([[-.34,.5,-1.12],[-.3,.84,-1.14],[.3,.84,-1.14],[.34,.5,-1.12]],.03,8).tube([[-.3,.66,-1.14],[.3,.66,-1.14]],.024,8);b.mat(0xfff3cf,-1,.6,3.2);for(const s of [-1,1])b.ball(s*.17,.76,-1.0,.075,.05,.05,14);b.mat(0xffffff,red?29:30,.5,.15).quad([.14,.53,-1.075],[-.14,.53,-1.075],[-.14,.66,-1.075],[.14,.66,-1.075],[.14,.3,.36,.62]);b.mat(0xff2418,-1,.5,2.6).box(-.17,.68,1.0,.14,.05,.04,'').box(.17,.68,1.0,.14,.05,.04,'');
  b.mat(0x202329,-1,.7);for(const z of [.72,.9,1.08])b.tube([[-.34,.94,z],[.34,.94,z]],.014,6);b.tube([[-.34,.94,.66],[-.34,.94,1.12]],.014,6).tube([[.34,.94,.66],[.34,.94,1.12]],.014,6);b.tube([[.25,.92,1.05],[.25,1.9,1.16]],.008,5);b.mat(lit,-1,.3,.7).quad([.25,1.88,1.16],[.25,1.62,1.13],[.25,1.66,1.48],[.25,1.84,1.5]).quad([.25,1.84,1.5],[.25,1.66,1.48],[.25,1.62,1.13],[.25,1.88,1.16]);return b};
 M.quadR=quad(1);M.quadB=quad(0);
 for(const k of Object.keys(M))if(/^(robe_|pant_|sleeve_|head\d|ghutra[WR]|hardhat|shayla|drape|vest|abaya_trim|shades)/.test(k)){const full=M[k];M[k+'~']=()=>{low=1;try{return full()}finally{low=0}}}
})(G3.makers||{});
const People=(()=>{
 const P=G3.put,mul=Rig.mul,SCALE=.95;
 // Poses for whoever is not acting a line. Hands are relative to the chest, like in film.js.
 const POSES={
  idle:{right:[-.3,-.17,-.06],left:[.3,-.17,-.06]},
  front:{right:[-.2,.12,-.52],left:[.2,.12,-.52],grip:.7},
  carry:{right:[-.24,.66,-.14],left:[.24,.66,-.14],grip:.8,nod:-.05},
  wave:{right:[-.44,1.14,-.12],left:[.3,-.15,-.04],grip:.06,nod:-.06},
  clap:{right:[-.07,.42,-.4],left:[.07,.42,-.4],grip:.1},
  cheer:{right:[-.42,1.22,-.08],left:[.42,1.22,-.08],grip:.9,nod:-.12},
  block:{right:[-.66,.42,-.2],left:[.66,.42,-.2],grip:.06,nod:.06},
  ride:{right:[-.36,.02,-.5],left:[.36,.02,-.5],grip:.92,seated:1,lean:-.18,nod:.12}
 };
 function dress(type,m,B,far=0){
  const P=(k,q)=>G3.put(far?k+'~':k,q);
  const c=CIVIL[type],at=b=>mul(m,b);if(!B)return;
  if(c.wear==='vest'){P('vest',at(B.body));for(const q of [1,-1]){P('pant_t',at(B['t'+q]));P('pant_c',at(B['c'+q]));P('sleeve_u',at(B['u'+q]));P('sleeve_f',at(B['f'+q]))}}
  else{const k=c.wear==='abaya'?0x15151b:c.cloth||0xcbc8c0;P('robe_t'+k,at(B.body));P('robe_s'+k,at(B.hip));for(const s of [1,-1]){P('robe_u'+k,at(B['u'+s]));P('robe_f'+k,at(B['f'+s]))}if(c.wear==='abaya')P('abaya_trim',at(B.body))}
  if(c.hat==='shayla')P('drape',at(B.body));const h=at(bone(B.head,0,-.05,0));P('head'+c.face,h);if(c.shades)P('shades',h);P({white:'ghutraW',red:'ghutraR',helmet:'hardhat',shayla:'shayla'}[c.hat],h)
 }
 const place=(x,y,z,ry,s=SCALE,roll=0,type=0)=>type===3?scl(bone(unit,x,y+.9,z,0,ry,roll),.79,.9,.84):scl(bone(unit,x,y+s,z,0,ry,roll),s);
 // Live acting, for the story scenes.
 function act(type,x,y,z,ry,o){const m=place(x,y,z,ry,SCALE,0,type);dress(type,m,Rig.draw(9+type,m,o))}
 // Frozen poses for crowds: skinned once, then drawn from the graphics card.
 const ready=new Map();
 function frozen(k,pose,step=0){const key=k+pose+step;let f=ready.get(key);if(!f){const q=POSES[pose];f=Rig.freeze(k,{phase:step/6*tau,run:step?.42:0,stride:3.4,cue:{performance:true,idle:step?0:1,...q}});if(!f)return null;ready.set(key,f)}return f}
 function stand(type,pose,x,y,z,ry,walk=0,t=0,roll=0,far=0){const step=walk>.5&&CIVIL[type].wear==='vest'?1+Math.floor(((t*1.7)%1+1)%1*6):0,f=frozen(9+type,pose,step);if(!f)return;const m=place(x,y,z,ry,SCALE,roll,type);G3.actor(f.mesh,f.idx,m,f.tex);dress(type,m,f.bones,far)}
 // Company men: 7 blue, 8 red.
 function foe(k,pose,x,y,z,ry,o={}){const step=o.walk?1+Math.floor(((o.t||0)*1.9%1+1)%1*6):0,f=frozen(k,pose,step);if(!f)return;G3.actor(f.mesh,f.idx,scl(bone(unit,x,y+1,z,o.pitch||0,ry,o.roll||0),1),f.tex,o.glow)}
 function rider(red,x,y,z,ry,pitch=0,roll=0){const m=bone(unit,x,y,z,pitch,ry,roll),f=frozen(red?8:7,'ride');P(red?'quadR':'quadB',m);if(f)G3.actor(f.mesh,f.idx,mul(m,bone(unit,0,1.12,.34,0,0,0)),f.tex)}
 return {act,stand,foe,rider,POSES}
})();
