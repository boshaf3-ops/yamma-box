'use strict';
// Story scenes, acted by the same 3D cast as the race. A film is a list of
// shots; each shot has a set, a camera move, actors, and at most one line.
const Film=(()=>{
 const HOT='#ff6678',ICE='#74edff',GOLD='#ffda69',SAND='#ffe3b0',Z=-3000;
 const LAHEEB='لهيب · الشركة الحمرا',SAEQ='صاعق · الشركة الزرقا';
 const name=k=>'كينزامان '+skins[k][0],hue=k=>k?color(k):'#68caff';
 const P=(...a)=>G3.put(...a),S=(...a)=>G3.spark(...a),rot=(x,y,z,a,b,c,s=1)=>scl(bone(unit,x,y,z,a,b,c),s);
 // Hand targets relative to the chest. Facing -z, the "right" glove is at -x.
 const POSE={
  stand:{right:[-.3,-.15,-.05],left:[.3,-.15,-.05]},
  hips:{right:[-.28,.02,.08],left:[.28,.02,.08],nod:-.05},
  talk:{right:[-.38,.3,-.38],left:[.28,0,.05]},
  both:{right:[-.42,.28,-.36],left:[.42,.28,-.36]},
  point:{right:[-.16,.46,-.66],left:[.28,.02,.08],point:1},
  cheer:{right:[-.42,1.22,-.08],left:[.42,1.22,-.08],nod:-.12},
  toast:{right:[-.24,.92,-.22],left:[.28,.02,.08],grip:.8,nod:-.1},
  angry:{right:[-.34,.36,-.3],left:[.34,.36,-.3],lean:-.12,nod:.12,grip:.95},
  shock:{right:[-.5,.5,-.2],left:[.5,.5,-.2],lean:.14,nod:-.16,grip:.1},
  think:{right:[-.05,.6,-.3],left:[.05,.25,-.3],nod:.16},
  call:{right:[-.2,.68,-.08],left:[.28,.02,.06],nod:.05,grip:.8},
  hold:{right:[-.14,.34,-.44],left:[.28,-.1,0],nod:.28,grip:.85},
  reach:{right:[-.2,.2,-.56],left:[.28,-.12,-.02],grip:.3},
  shake:{right:[-.1,.2,-.58],left:[.3,-.12,0],grip:.8},
  glass:{right:[-.26,.5,-.48],left:[.26,.5,-.48],grip:.02},
  tired:{right:[-.16,-.28,-.3],left:[.16,-.28,-.3],lean:-.5,nod:-.3}
 };
 const mixn=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u));
 function actor(a,ox,oz,t,u,talking){
  const x=ox+a.x,z=oz+a.z,ry=a.f?Math.atan2(-(a.f[0]-a.x),-(a.f[1]-a.z)):a.ry||0,y=a.y||0;
  const person={man:a.v>.42?4:a.v>.3?0:1,worker:2,woman:3}[a.k],foe={guardR:8,guardB:7}[a.k],k=foe??a.k;
  if(person===undefined&&typeof k==='string'){P(k,rot(x,y,z,0,ry,0),a.t);return}
  if(person!==undefined&&!a.pose)a={...a,pose:talking?'talk':a.cheer?'cheer':a.reach?'reach':'stand'};
  if(foe)a={...a,pose:a.pose||'hips'};
  const q=POSE[a.pose||'stand'],w=talking?.06:.012,c={performance:true,idle:1,grip:.5,...q,...a.cue};
  c.right=[q.right[0]+w*sin(now*3.1),q.right[1]+w*sin(now*4.3+a.x),q.right[2]];c.left=[q.left[0]+w*.7*sin(now*2.7+1),q.left[1]+w*.8*sin(now*3.7+a.x),q.left[2]];
  const n=a.x*3+(person??k);c.nod=(q.nod||0)+(talking?.07*sin(now*5.1):.02*sin(now*1.3+n));c.look=a.look||.05*sin(now*.7+n);
  if(person!==undefined){if(a.cheer)for(const h of [c.right,c.left])h[1]+=.06*sin(now*7+n);People.act(person,x,y+(a.hop?.14*Math.abs(sin(now*7+n)):0),z,ry,{phase:now*1.5+n,cue:c});S(x,.035,z,.6,[0,0,0],.4,0,0,1,1);return}
  let grip=null;if(a.run)Rig.draw(k,at3(x,1+y,z),{yaw:ry,run:1,phase:now*11.5+k,stride:5.3,cue:{},glow:a.glow});
  else{const M=Rig.draw(k,at3(x,1+y,z),{yaw:ry,phase:now*2+k,jump:a.jump||0,air:a.air||0,cue:a.cueOnly||c,glow:a.glow});if(M)grip=Rig.mul(at3(x,1+y,z),bone(M['hand-1'],0,-.1,-.03));if(!foe&&k>6&&M)P(k===8?'capeR':'capeB',Rig.mul(at3(x,1+y,z),M.body))}
  if(a.item&&grip)held(a,grip,ry);
  S(x,.035,z,.6,[0,0,0],.4*(1-clamp(y)),0,0,1,1)
 }
 // A can or a bottle in the right glove.
 function held(a,m,ry){const q=bone(unit,m[3],m[7],m[11],0,ry,0);if(a.item==='can')P('can',bone(q,0,.02,-.05));else P(a.item,scl(bone(q,0,.1,-.05,0,0,PI/2),.46))}
 const cage=(x,z,y=0)=>P('cage',at3(x,y,z,now*.05));
 const upright=(m,x,y,z,s=.5)=>P(m,rot(x,y+.5*s,z,0,0,PI/2,s));
 // ---- Sets
 function lair(back=false){
  for(const z of [-4,8,20])P('plant',at3(0,0,Z+z));P('lairfloor',at3(0,0,Z));P('lairfloor',at3(0,0,Z+20));P('lairback',at3(0,0,Z-9.9));P('machine',at3(0,0,Z-8.2));
  for(const s of [-1,1])P('belt',at3(s*3.9,0,Z-7.9));
  const r=back?-1:1;for(let i=0;i<5;i++){const u=((now*.32*r+i/5)%1+1)%1,x=-6+4.4*u,X=1.7+4.4*u;P('can',rot(x,1.02,Z-7.9,0,now+i,0));back?0:upright(i%2?'flaskR':'flaskB',X,.76,Z-7.9,.62);if(back)P('can',rot(X,1.02,Z-7.9,0,now+i,0))}
  const f=.7+.3*sin(now*11);S(-.72,2.05,Z-7,1.1,[1,.12,.1],.6*f,-1);S(.72,2.05,Z-7,1.1,[.1,.6,1],.6*f,-1);
  for(let i=0;i<7;i++){const u=(now*.35+i/7)%1;S(-.4+.8*(i%3)/2,4.4+u*1.9,Z-8.2,.4+u*.7,[.6,.64,.7],.2*(1-u))}
  S(-4.5,3,Z-1,3.4,[1,.08,.06],.16,-1);S(4.5,3,Z-1,3.4,[.05,.4,1],.18,-1)
 }
 // ---- Shot builders. Cameras are [eye, look, eye at the end, look at the end, fov].
 const say1=(who,text,col)=>[who,text,col];
 const red=(text,o={})=>({set:'lair',line:say1(LAHEEB,text,HOT),cam:[[.9,1.62,.2],[-.75,1.42,-3],[.45,1.56,-.5],[-.8,1.44,-3],.68],cast:[{k:8,x:-.95,z:-3,f:[.4,0],pose:o.pose||'talk',talk:1},{k:7,x:1.05,z:-3.5,f:[-.9,-2.4],pose:'hips'}],...o.x});
 const blue=(text,o={})=>({set:'lair',line:say1(SAEQ,text,ICE),cam:[[-.9,1.62,.2],[.75,1.42,-3],[-.45,1.56,-.5],[.8,1.44,-3],.68],cast:[{k:7,x:.95,z:-3,f:[-.4,0],pose:o.pose||'talk',talk:1},{k:8,x:-1.05,z:-3.5,f:[.9,-2.4],pose:'hips'}],...o.x});
 const wide=(who,text,o={})=>({set:'lair',line:who===8?say1(LAHEEB,text,HOT):say1(SAEQ,text,ICE),cam:[[0,2.7,7],[0,1.9,-5],[0,2.1,3.2],[0,1.6,-5],.82],cast:[{k:8,x:-1.1,z:-3.4,f:[.3,4],pose:who===8?'both':'hips',talk:who===8},{k:7,x:1.1,z:-3.4,f:[-.3,4],pose:who===7?'both':'hips',talk:who===7},{k:'guardR',x:-3,z:-4.4,ry:PI-.3},{k:'guardB',x:3,z:-4.4,ry:PI+.3},{k:'guardR',x:-3.9,z:-2,ry:PI-.6},{k:'guardB',x:3.9,z:-2,ry:PI+.6}],...o});
 // Local and hero talking, on the street (d) or at the door of a shop.
 const local=(who,text,k,o={})=>({set:'road',d:16,line:say1(who,text,SAND),cam:[[-1.7,1.6,3],[.3,1.35,0],[-1.25,1.55,2.5],[.35,1.38,0],.72],cast:[{k,x:-.75,z:.1,f:[.8,.2],pose:'think'},{k:o.kind||'man',v:o.v,x:.8,z:-.1,f:[-.7,.5],talk:1}],...o.x});
 const lead=(k,text,o={})=>({set:'road',d:16,line:say1(name(k),text,hue(k)),cam:[[.95,1.5,2.35],[0,1.4,0],[.45,1.46,1.75],[0,1.44,0],.66],cast:[{k,x:0,z:0,f:[.25,3],pose:o.pose||'angry',talk:1}],props:(t)=>glow(k,0,0,t),...o.x});
 function glow(k,x,z,t){const c=lin(skins[k][6]),o=current.oz;for(let i=0;i<12;i++){const a=i*tau/12+now*2.2;S(x+.85*cos(a),.1+1.9*((i*.37+now*.6)%1),o+z+.85*sin(a),.1,c,.8,4,a)}}
 const boom=(x,y,z,t,n=18,c=[1,.5,.12])=>{if(t<0||t>1.6)return;for(let i=0;i<n;i++){const a=i*2.4,r=(.6+i%5*.32)*(1-Math.exp(-t*4));S(x+r*cos(a),y+r*sin(a*1.3)*.8,z+r*sin(a)*.6,.5+t*.7,i%3?c:[1,.9,.6],.85*Math.exp(-t*3),-1)}};
 const shards=(x,z,t)=>{if(t<0||t>2)return;for(let i=0;i<46;i++){const a=i*2.4,v=1.6+i%7*.5,y=.4+i%9*.35+(1.2+i%4)*t-5.2*t*t;if(y<0)continue;P('shard',rot(x+v*cos(a)*t,y,z+v*sin(a)*t,a+t*7,a*2+t*5,i,.9+i%3*.5))}S(x,1.4,z,2.4*(1-clamp(t)),[.7,.95,1],.8*(1-clamp(t*1.6)),-1)};
 const confetti=oz=>{const C=[[1,.15,.2],[.1,.5,1],[1,.8,.1],[.2,.9,.5],[1,1,1]];for(let i=0;i<70;i++){const u=(now*.22+i*.137)%1;S(-5+((i*1.93)%10)+.3*sin(now*3+i),5.4-5.6*u,oz-3+((i*.71)%6),.07,C[i%5],1,4,now*4+i)}};

 // ---- The story
 const opening=()=>[
  {set:'shop',line:say1('الراوي','كل عصر، ربع كينزا السبعة يتجمعون عند برادة المنامة.',GOLD),cam:[[4.2,3,19.5],[0,2,9],[1.2,1.9,16.4],[0,1.75,9],.8],
   cast:[...lineup.map((k,i)=>({k,x:(i-3)*1.05,z:10.6-.35*Math.abs(i-3)*-.6,f:[(i-3)*.9,18],pose:['toast','hips','cheer','toast','hips','cheer','toast'][i],item:[0,3,6].includes(i)?'can':0})),{k:'man',x:-4.7,z:9.6,f:[-2,14],cheer:1},{k:'woman',x:4.7,z:9.6,f:[2,14]}]},
  {set:'shop',line:say1('الراوي','وكل الخليج صار يختار كينزا… ومحد يشتري غراش الشركتين.',GOLD),cam:[[-2.9,1.9,5.6],[.4,1.25,-1],[-1.9,1.65,3.9],[.45,1.3,-1],.84],open:1,
   cast:[{k:'man',v:.1,x:.3,z:.35,f:[.5,-1],reach:1.2},{k:'man',v:.5,x:-.5,z:1.2,f:[.3,-1],cheer:1},{k:'woman',x:1.9,z:1.5,f:[.4,-1]},{k:'man',v:.35,x:1.2,z:2.5,f:[.4,-1],walk:.3},{k:'man',v:.2,x:-3.5,z:-1.2,f:[-2,3]}]},
  wide(8,'مبيعات الشركة الحمرا طاحت! محد يبي غراشنا… كله من كينزا!'),
  blue('والشركة الزرقا نفس الحال. عدوّنا واحد يا لهيب… خلّنا نتفق.'),
  {set:'lair',line:say1(LAHEEB,'اتفقنا! الأحمر والأزرق ضد كينزا، لين ما تبقى ولا علبة.',HOT),cam:[[0,1.5,.6],[0,1.3,-3],[0,1.42,-.5],[0,1.28,-3],.72],cast:[{k:8,x:-.58,z:-3,f:[.6,-3],pose:'shake',talk:1},{k:7,x:.58,z:-3,f:[-.6,-3],pose:'shake'}],props:t=>{S(0,1.25,Z-3,.7+.1*sin(now*17),[1,.35,.9],.7,-1)}},
  {set:'lair',line:say1(SAEQ,'هذي مكينتنا: تدش علبة كينزا… وتطلع غرشة من غراشنا!',ICE),cam:[[-5.2,2.1,-3.4],[-1.5,1.3,-8],[4.6,2,-3.2],[2,1.3,-8],.8],cast:[{k:7,x:.4,z:-5.6,f:[3,-2],pose:'point',talk:1}]},
  {set:'shop',bottles:1,open:1,line:say1('راعي البرادة','وين الكينزا؟! كل الثلاجة صارت غراش!',SAND),cam:[[-1.7,1.7,3.4],[.5,1.3,-1],[-1,1.55,2.3],[.6,1.3,-1],.78],cast:[{k:'man',v:.2,x:-.35,z:.5,f:[.5,-.3],talk:1,cheer:1}],props:t=>{const o=current.oz;S(.52,1.3,o-.3,2.6*(1-clamp(t*1.3)),[.8,.3,1],.9*(1-clamp(t*1.3)),-1)}},
  {set:'shop',line:say1(name(6),'محد يلمس كينزا! وقفوا مكانكم!',hue(6)),cam:[[1.2,1.5,17.5],[-.6,1.35,11],[.2,1.45,16.3],[-.6,1.35,11],.8],
   cast:[6,1,3,2,4,5].map((k,i)=>({k,x:-3.2+i*.62+(i%2)*.1,z:12.4-i*.55,f:[5,13],pose:i?['angry','hips','angry','point','angry','hips'][i]:'point',talk:!i})).concat([{k:8,x:3,z:12.6,f:[-3,12],pose:'hips'},{k:7,x:3.9,z:11.6,f:[-3,12],pose:'hips'},{k:'guardR',x:4.8,z:13.2,ry:1.4},{k:'guardB',x:5.2,z:11,ry:1.5}])},
  {set:'shop',line:say1(LAHEEB,'وأنتوا بعد… كل واحد منكم في غرشة!',HOT),cam:[[3.6,2.5,20],[-.2,1.6,11],[2.6,2.1,18.4],[-.2,1.6,11],.84],
   cast:t=>[6,1,3,2,4,5].map((k,i)=>({k,x:-5+i*1.95,z:11.4+(i%2)*.5,f:[2,18],y:.2*clamp((t-.3-i*.13)*4),pose:t>.5+i*.13?'glass':'shock'})).concat([{k:8,x:1.5,z:15.2,f:[-1,12],pose:'point',talk:1}]),
   props:t=>{const o=current.oz;[6,1,3,2,4,5].forEach((k,i)=>{const q=clamp((t-.15-i*.13)/.4),x=-5+i*1.95,z=11.4+(i%2)*.5;cage(x,o+z,9*(1-q*q));boom(x,.3,o+z,t-.55-i*.13,8,[.4,.8,1])})},fx:[[.55,()=>sfx('clang',.5,.9)],[.8,()=>sfx('clang',.5,1.1)],[1.1,()=>sfx('clang',.5,.8)]]},
  {set:'shop',line:say1(SAEQ,'بنوزّعهم على الخليج، كل واحد في ديرة. محد بيلقاهم!',ICE),cam:[[-4.4,2,20],[1.5,1.7,13],[-3.4,1.8,18.8],[2,1.7,13],.84],
   cast:[{k:7,x:-1.4,z:15.4,f:[-3.4,19],pose:'both',talk:1},{k:8,x:-.2,z:14.7,f:[-3,19],pose:'hips'},...[6,1,3].map((k,i)=>({k,x:1.6+i*1.9,z:12.2,y:.2,f:[-3,18],pose:'glass'}))],
   props:()=>{const o=current.oz;for(let i=0;i<3;i++)cage(1.6+i*1.9,o+12.2);P('junk',rot(4.4,.03*sin(now*27),o+7.6,0,-PI/2,0,.8))},fx:[[.2,()=>sfx('diesel',.5)]]},
  {set:'road',d:16,line:say1(name(0),'شنو هالطعم؟ هذي مو كينزا… ليش صارت غرشة؟!',hue(0)),cam:[[1.3,1.5,2.7],[0,1.35,0],[.7,1.5,1.9],[0,1.42,0],.68],cast:[{k:0,x:0,z:0,f:[.5,3],pose:'hold',item:'flaskR',talk:1}]},
  {set:'road',d:16,line:say1('راعي البرادة على التلفون','الحق! الشركة الحمرا والزرقا خطفوا ربعك الستة وخلّوهم في غراش!',SAND),cam:[[-1.5,1.6,2.1],[0,1.45,0],[-.9,1.56,1.5],[0,1.5,0],.66],cast:[{k:0,x:0,z:0,f:[-.5,3],pose:'call'}],fx:[[.05,()=>{for(const q of [0,.16])fx(880,880,.1,.05,'sine',q)}]]},
  lead(0,'ربعي؟! جايكم للبرادة… وما أوقف لين أرجّع كل واحد فيهم!')
 ];
 const briefs={
  1:k=>[red('فكّ الأول؟! املوا درب الرياض غراش، ولا تخلّون علبة وحدة!',{pose:'angry'}),blue('عصابة البانشيات تنتظره ورا الرمل. بتطلع عليه من وراه.'),
   local('سايق تريلة','الدرب كله غراش تتدحرج… وبانشيات! انتبه وراك يا ولدي.',k,{v:.1}),lead(k,'دوري الحين! صديقنا الياي في قلب الرياض، وأنا اللي بطلّعه.')],
  2:k=>[blue('خسرنا الرياض؟ أطلقوا الدرونات فوق الدوحة!'),red('وحرّاسي جوّا الاستاد. كل ثلاجة فيه لازم تصير غراش.'),
   local('مشجّع','وقفوا المباراة! حوّلوا مشروب الملعب كله غراش.',k,{v:.5}),lead(k,'الملعب ملعبنا! بوصل لثلاجة اللاعبين قبلهم.')],
  3:k=>[wide(8,'سيارة حمرا وسيارة زرقا في شارع الشيخ زايد. ما بيمرّ!'),blue('والبحر بينه وبين دبي… ولا له جسر!'),
   local('النوخذة','المنصّات تطفو فوق الموج. نط في وقتك ولا تطالع تحت!',k,{v:.45}),lead(k,'أعدّي البحر نط، وأجيب رابع واحد من دبي!')],
  4:k=>[blue('خشّيت الخامس في جبال الحجر، عند ثلاجتي العملاقة.'),red('وحرّاسنا في سوق مطرح. خلّه يضيع بين المحلات!'),
   local('راعي الجبل','سمعت صوت ينادي من ورا الكهف… والصخر يتدحرج اليوم.',k,{v:.12}),lead(k,'الصوت هذا أعرفه. ماسك الدرب لين أوصله!')],
  5:k=>[red('باقي عندنا واحد! جهّزوا الشاحنة، لا يلحقون عليه.'),blue('كل ثلاجات الكويت صارت غراش… إلا وحدة. لقوها!'),
   local('بنت الفريج','آخر ثلاجة كينزا على الكورنيش. الحرّاس رايحين لها الحين!',k,{kind:'woman'}),lead(k,'ما يوصلون قبلي. آخر رفيق ينتظرنا في المباركية!')],
  6:k=>[wide(8,'فكّوهم كلهم؟! شغّلوا المصنع على الآخر!'),blue('باجر الصبح ما تبقى ولا علبة كينزا في الخليج كله.'),
   {set:'road',d:16,line:say1('ربع كينزا','رجعنا سبعة! نروح المصنع ونوقّف المكينة.',GOLD),cam:[[2.6,1.9,5.6],[0,1.35,0],[1.3,1.7,4.5],[0,1.4,0],.8],cast:lineup.map((q,i)=>({k:q,x:(i-3)*.86,z:-.4*Math.abs(i-3),f:[(i-3)*.5,6],pose:['angry','cheer','hips','cheer','angry','cheer','hips'][i],talk:i===3}))},
   lead(k,'المصنع ورا درب الأحساء. أنا أفتح الدرب، ولحقوني!')],
  20:k=>[{set:'road',d:16,line:say1(name(k),'هذا مصنع الغراش… وكل كينزا الخليج محبوسة جوّا.',hue(k)),cam:[[-1.6,1.3,3.6],[.3,1.7,-4],[-1,1.5,2.9],[.2,1.8,-6],.8],cast:[{k,x:0,z:0,f:[0,-5],pose:'point',talk:1}]},
   wide(7,'دشّ المصنع! شغّل المكابس… خلّها تسوّيه غطا غرشة!'),lead(k,'أوصل للمكينة، وأخليها تدور بالعكس!')]
 };
 // The machine the companies send after the runner.
 const engineOf={bottle:['gbottle',2.5],can:['fakecan',2.55],drone:['drone',2.6],car:['sedan',0],ice:['fridge',0],truck:['junk',0],engine:['engine',0]};
 const launchProps=b=>t=>{const o=current.oz,u=clamp(t/2.2);
  if(b==='bottle'||b==='can')P(engineOf[b][0],rot(0,2.5+2.2*Math.abs(cos(t*3))*Math.exp(-t*1.6),o-9+2*u,-t*1.6,0,0));
  else if(b==='drone')for(let i=-1;i<2;i++)P('drone',rot(i*3,3.4+.3*sin(now*3+i)+4*(1-smooth(u)),o-8,.16,PI,.1*sin(now*2+i)));
  else if(b==='car'){P('rivalR',rot(-2,.01*sin(now*40),o-10+3*u,0,PI,0),tint(0xc8101e));P('rivalB',rot(2,.01*sin(now*37),o-10+3*u,0,PI,0),tint(0x1260d0))}
  else P(engineOf[b][0],rot(0,.04*sin(now*29),o-9+1.5*u,0,0,0));
  for(let i=0;i<8;i++){const q=(now*1.2+i*.125)%1;S((i-3.5)*.9,.3+q,o-6.4+q,.7+q,[.7,.6,.5],.22*(1-q))}};
 const launchLines={
  bottle:[8,'تبي غراش؟ خذ هالغرشة العملاقة! ادهسيه!','غرشة أكبر من بيت؟! اركض!'],
  can:[7,'صنعنا علبة كينزا مزيّفة… خلّها تطحنه طحن!','هذي مو كينزا، هذي مقلّدة! اركض!'],
  drone:[7,'الدرونات لقطته. ارموا عليه الغراش من فوق!','العلامة الحمرا مكان الضربة… عيوني عليها!'],
  car:[8,'الحمرا من يمين والزرقا من يسار. سكّروا عليه!','سيارتين؟ زين… خلّوهم يلحقوني!'],
  ice:[7,'ثلاجتي العملاقة صحت! جمّديه في مكانه!','ثلاجة وتركض؟! لا توقف!'],
  truck:[8,'الشاحنة محمّلة غراش. افرغوها كلها عليه!','آخر رفيق قدّامي… ما يوقفني خردة!'],
  engine:[8,'المكينة بروحها بتلحقكم! هالمرّة أنا وصاعق داخلها!','سبعة ضد اثنين. كل واحد يركض شوط… يلا!']
 };
 const launch=k=>{const b=stage.boss,[v,a,c]=launchLines[b];return [
  {set:'road',d:60,line:v===8?say1(LAHEEB,a,HOT):say1(SAEQ,a,ICE),cam:[[2.6,1.3,2.6],[0,2.3,-7],[1.5,1.1,1.5],[0,2.2,-7],.92],cast:[{k:v,x:-1.5,z:-2.4,f:[1,2.5],pose:'point',talk:1}],props:launchProps(b),fx:[[.1,()=>sfx(['bottle','can'].includes(b)?'drum':'diesel',.6,.8)],[.9,()=>sfx('clang',.5,.7)]]},
  {set:'road',d:60,line:say1(b==='engine'?'ربع كينزا':name(k),c,b==='engine'?GOLD:hue(k)),cam:[[-.5,1.25,3.6],[.2,1.5,-1],[-.9,1.15,4.4],[.1,1.5,-1],.86],cast:b==='engine'?lineup.map((q,i)=>({k:q,x:(i-3)*.72,z:-.5*Math.abs(i-3)-.2,f:[(i-3)*.4,5],pose:i===3?'point':'angry',talk:i===3})):[{k,x:0,z:0,f:[.1,4],run:1}],props:t=>launchProps(b)(t+2.2),fx:[[.1,()=>sfx('air',.4,.8)]]}]};
 // What the shopkeeper tells the runner after the drink.
 const tips={
  0:['راعي البرادة','هذي آخر ثلاجة سليمة. شفت شاحنتهم رايحة المرفأ المالي!','برّدت على قلبي. الحين المرفأ!'],
  1:['راعي البقالة','سمعتهم يقولون: المحبوس الأول على جسر الملك فهد.','الجسر؟ خلّ لي علبة… راجع ومعاي رفيجي.'],
  3:['عامل المحطة','غراشهم رايحة للحي المالي. رفيجك هناك، تحت البرج.','كينزا باردة ودرب طويل… يلا!'],
  4:['الكاشير','صوت كبير يتدحرج برّا… علبة كينزا بس سودا!','علبة مزيّفة؟ وراها رفيقنا أكيد.'],
  9:['راعي الكافتيريا','اللاعبين شافوا غرشة كبيرة فوق قارب عند الكورنيش.','داخلها رفيقنا. بلحقها!'],
  10:['راعي الكافتيريا','الدرونات تلف فوق المرفأ. المحبوس هناك!','خلّها تلف… بعد هالعلبة محد يلحقني.'],
  19:['راعي الاستراحة','وصلت البر؟ ما شاء الله! دربك مرسى دبي.','البحر خلّصناه، باقي الأبراج.'],
  15:['راعي البقالة','سيارتين وحدة حمرا ووحدة زرقا يدورون عليك.','وأنا أدوّر عليهم. رفيقنا معاهم.'],
  12:['راعي الدكان','ردّ الصدى من صوب مطرح. في السوق حرّاس وايد.','صوته قريب. السوق!'],
  13:['راعي الدكان','ثلاجة كبيرة تمشي بروحها في الوادي! والله ما أجذب.','مصدّقك… رفيقنا وراها.'],
  6:['راعي البرادة','الحرّاس توّهم طلعوا. راحوا المباركية.','سبقتهم هالمرّة. السوق!'],
  7:['راعي البقالة','آخر ربعك في شاحنة الخردة، بتطلع صوب الميناء!','آخر واحد… ما بتطلع من الكويت!'],
  18:['عامل المحطة','المصنع ورا هالكثيب. الليل والنهار يشتغل.','اليوم آخر يوم له.'],
  20:['عامل المصنع','أنا مع كينزا! المكينة في الصالة الأخيرة… بس هم داخلها.','خلّهم يطلعون لنا. السبعة جاهزين!']
 };
 const visit=k=>{const q=tips[stage.i];if(!q)return [];const w=[18,20,3].includes(stage.i)?'worker':'man';return [
  {set:'shop',line:say1(q[0],q[1],SAND),cam:[[-1.2,1.65,2.9],[-3,1.35,-.9],[-1.5,1.6,2.1],[-3.2,1.38,-.9],.74],cast:[{k:w,v:stage.i%2?.45:.2,x:-3.5,z:-1.15,f:[-1.8,1.4],talk:1},{k,x:-1.75,z:.75,f:[-3.5,-1],pose:'hips',item:0}]},
  {set:'shop',line:say1(name(k),q[2],hue(k)),cam:[[-2.9,1.5,-.2],[-.4,1.42,1.2],[-2.3,1.5,0],[-.35,1.46,1.2],.7],cast:[{k,x:-.3,z:1.2,f:[-2.6,-.3],pose:'toast',item:'can',talk:1},{k:w,v:.3,x:-3.5,z:-1.15,f:[0,1]}]}]};
 const nextLand=['','السعودية؟ خلّوها عليّ!','قطر دوري. والدرونات ما تخوّفني!','الإمارات عليّ، بحر وبر!','عُمان؟ أعرف جبالها حجر حجر!','الكويت عليّ. آخر رفيق وبنرجع سبعة!','صرنا سبعة! الحين دور المصنع.'];
 const rescue=k=>{const f=sceneFriend(),n=stage.rescue;return [
  {set:'road',d:L+14,line:say1('الرفيق المحبوس','أنا هني! طلّعني من هالغرشة!',hue(f)),cam:[[-3,1.9,4.6],[.1,1.5,-1],[-2,1.7,3.6],[.2,1.55,-1],.78],cast:[{k:f,x:.6,z:-1.2,y:.2,f:[-1,2.5],pose:'glass',talk:1},{k,x:-1.5,z:1,f:[.6,-1.2],pose:'shock'}],props:()=>{const o=current.oz;cage(.6,o-1.2)},fx:[[.3,()=>sfx('tin',.5,.6)],[.8,()=>sfx('tin',.5,.55)]]},
  {set:'road',d:L+14,dur:1.9,cam:[[-.2,1.1,3.7],[-.5,1.45,-1.2],[.1,1.1,3.1],[-.3,1.4,-1.2],.86],cast:t=>{const u=clamp(t/.72),v=clamp((t-.72)/.6);return [{k:f,x:.6,z:-1.2,y:.2*(1-v),f:[-1,2.5],pose:t>.72?'cheer':'glass'},{k,x:mix(-4.2,-.45,u)-.55*v,z:-1.1,y:.95*sin(PI*u*.72)*(1-v*v),f:[.6,-1.2],jump:t<1.2?1:0,air:.1-u*.4,cueOnly:t<1.2?{lead:1}:undefined,pose:'angry'}]},props:t=>{const o=current.oz;if(t<.72)cage(.6,o-1.2);else{P('ring',scl(bone(unit,.6,.05,o-1.2),1+3*(t-.72)),[.6,.95,1,1]);shards(.6,o-1.2,t-.72)}},fx:[[.05,()=>sfx('takeoff',.5)],[.72,()=>{sfx('smack',.7,1.1);sfx('tear',.8,1.5);sfx('clang',.6,1.7);noise(.5,.3,7000)}]]},
  {set:'road',d:L+14,line:say1(name(f),'أنا '+skins[f][0]+'. قدرتي '+powers[f]+': '+powerTips[f].replace('السباق','الركض')+'.',hue(f)),cam:[[1.5,1.3,3],[0,1.35,-.4],[.8,1.4,2.1],[0,1.42,-.4],.7],cast:[{k:f,x:0,z:-.4,f:[.5,3],pose:'angry',talk:1,glow:lin(skins[f][6]).map(v=>v*.35)}],props:t=>glow(f,0,-.4,t),fx:[[.05,()=>fx(260,1400,.5,.09)]]},
  {set:'road',d:L+14,line:say1(name(k),n===6?'كذي رجعنا كلنا… بس المكينة بعدها تشتغل!':'رجولي خلصت… الدور عليك يا بطل!',hue(k)),cam:[[2.2,1.5,2.5],[-.2,1.3,-.3],[1.7,1.5,2],[-.1,1.32,-.3],.76],cast:[{k,x:-.75,z:-.3,f:[.7,-.1],pose:n===6?'talk':'tired',talk:1},{k:f,x:.7,z:-.4,f:[-.75,-.2],pose:'hips'}]},
  {set:'road',d:L+14,line:say1(name(f),nextLand[n],hue(f)),cam:[[-1.3,1.5,2.6],[.4,1.38,-.4],[-.7,1.5,2],[.5,1.42,-.4],.72],cast:[{k:f,x:.6,z:-.4,f:[-.8,3],pose:'toast',item:'can',talk:1},{k,x:-.85,z:-.9,f:[.6,-.4],pose:'hips'}]}]};
 const finale=()=>[
  {set:'lair',back:1,line:say1('الراوي','المكينة انعكست… والغراش رجعت علب كينزا!',GOLD),cam:[[4.8,2.1,-3.2],[1.8,1.4,-8],[-1,2.3,-1.4],[0,1.6,-8],.8],cast:[],props:t=>{for(let i=0;i<3;i++)boom(-1+i,2.4,Z-7.6,(now*.9+i*.33)%1,10)},fx:[[.1,()=>sfx('warp',.6)],[1,()=>noise(.8,.3,900)]]},
  {set:'lair',back:1,line:say1(LAHEEB,'لا لا لا! طلّعونا من الغراش!',HOT),cam:[[1.2,1.7,1.6],[-.5,1.6,-3],[.8,1.65,.8],[-.6,1.6,-3],.76],cast:[{k:8,x:-1.1,z:-3,y:.2,f:[.5,1],pose:'glass',talk:1},{k:7,x:1.2,z:-3.3,y:.2,f:[-1,-2.5],pose:'think'}],props:()=>{cage(-1.1,Z-3);cage(1.2,Z-3.3)},fx:[[.05,()=>sfx('clang',.6,.7)]]},
  {set:'lair',back:1,line:say1(SAEQ,'كله منك! قلت لك كينزا ما تنغلب!',ICE),cam:[[-.8,1.7,.9],[.9,1.6,-3],[-.4,1.65,.4],[1,1.6,-3],.74],cast:[{k:7,x:1.2,z:-3,y:.2,f:[-1.1,-2.6],pose:'point',talk:1},{k:8,x:-1.1,z:-3.2,y:.2,f:[1,-3],pose:'shock'}],props:()=>{cage(1.2,Z-3);cage(-1.1,Z-3.2)}},
  {set:'road',d:L+14,line:say1('أهل الخليج','رجعت الكينزا! كل الثلاجات مليانة!',SAND),cam:[[-3.4,2,6.4],[.4,1.5,-.6],[-2.2,1.8,5],[.4,1.5,-.6],.8],cast:[0,1,2,3,4,5,6].map(i=>({k:i%3===2?'woman':'man',v:i%3===2?.8:[.1,.5][i%2],x:-3.3+i*1.1,z:.9-.3*(i%3),f:[-1+i*.3,6],cheer:1,hop:1})),props:()=>{const o=current.oz;for(const x of [-2.6,0,2.6]){P('kfridge',at3(x-.5,0,o-1.2));P('kdoor',at3(x+.05,0,o-1.66));P('kdoor',at3(x+.85,0,o-1.66,.9))}confetti(o)},fx:[[.1,()=>sampleSfx('fizz',1.3,1.4)]]},
  {set:'road',d:L+14,line:say1('ربع كينزا','سبعة ربع… وكينزا وحدة. محد يغيّرها!',GOLD),cam:[[3.4,1.3,6],[0,1.5,0],[0,1.55,4.5],[0,1.45,0],.8],cast:lineup.map((k,i)=>({k,x:(i-3)*.95,z:-.32*Math.abs(i-3),f:[(i-3)*.6,6],pose:'toast',item:'can',talk:i===3})),props:()=>confetti(current.oz),fx:[[.1,()=>sampleSfx('fizz',1.4,2.4)],[1.2,()=>sampleSfx('gulp',2.6,1.5)]]}
 ];
 // ---- Timeline
 let shots=[],current=null,length=0,base=0,fs=null;
 const read=l=>clamp(1.5+l[1].length*.062,2.5,6.6);
 function plan(which){
  const k=pilot(stage);let list=[];base=0;
  if(which==='prologue')list=!stage.i?opening():stage.boss?launch(k):briefs[stage.i===20?20:stage.scene?-1:stage.act]?.(k)||[];
  else{base=stage.boss?2.7:finishAt.end;list=practice?[]:stage.i===17?finale():stage.boss?rescue(skin):visit(skin)}
  let t=base;shots=list.map(s=>{const d=s.line?read(s.line):s.dur;const r={...s,a:t,b:t+d};t+=d;return r});length=t;current=null;fs=null;
  return shots.filter(s=>s.line).map(s=>[s.a,s.b,...s.line])
 }
 const has=(c,which)=>which==='prologue'&&(!c.i||!!c.boss||c.i===20||!c.scene);
 const at=t=>shots.find(s=>t>=s.a-1e-6&&t<s.b-1e-6);
 function render(time){
  const s=at(time)||(shots.length&&time>=length-1e-6?shots.at(-1):null);if(!s||!Scene3.ready())return false;
  const t=time-s.a,u=smooth(clamp(t/(s.b-s.a))),ratio=innerWidth/innerHeight,crowd=s.set!=='lair'&&s.cast.length>5,pair=s.set!=='lair'&&s.cast.length===2,far=ratio<.9?crowd?2.2:pair?1.85:1.62:ratio<1.3?1.22:1;
  // Portrait phones see a narrower slice, so the camera stands further away.
  let eye=mixn(s.cam[0],s.cam[2],u),look=mixn(s.cam[1],s.cam[3],u);eye=eye.map((v,i)=>look[i]+(v-look[i])*(i===1?1:far));
  // Inside the shop the camera stays between the shelves.
  const room=s.set==='shop'&&s.cam[0][2]<6.6;if(room){eye[0]=clamp(eye[0],-4.9,4.9);eye[1]=Math.min(eye[1],3.1);eye[2]=Math.min(eye[2],6.4)}
  else if(crowd&&ratio<.9)eye[0]=clamp(eye[0],-3.2,3.2);
  eye[0]+=.012*sin(now*.9);eye[1]+=.01*sin(now*1.1);if(ratio<.9)look[1]-=.25;
  const d=s.set==='shop'?L:s.set==='road'?s.d:0,oz=s.set==='lair'?Z:-d;current={...s,oz};
  if(s.set==='lair')lair(s.back);
  const cast=typeof s.cast==='function'?s.cast(t,u):s.cast;for(const a of cast)actor(a,0,oz,t,u,a.talk&&!storyPlayer.calm());
  s.props?.(t,u);
  const cut=clamp(t/.16),fade=Math.min(s===shots[0]?clamp(t/.5):1,.35+.65*cut),cam={eye:[eye[0],eye[1],eye[2]+oz],look:[look[0],look[1],look[2]+oz],fov:s.cam[4]+(room&&ratio<.9?.16:0)};
  if(s.set==='lair')return Scene3.podium(0,null,{cast:[],sky:3,d:-Z,sr:13,...cam,lo:-Z-60,hi:-Z+60,fade,inside:[-Z-70,-Z+80],indoor:1,theme:{exp:.95,con:.3,fog:.012,bloom:.16}});
  if(!fs)fs=blankState();fs.d=d;
  return Scene3.frame(fs,{film:1,still:s.set!=='shop',noHero:1,fly:1,cam,lo:d-70,hi:d+190,sc:d-eye[2]*.5,sr:16,fade,blur:0,open:s.open,bottles:s.bottles})
 }
 function sound(a,b){for(const s of shots)for(const [t,f] of s.fx||[])if(a<s.a+t&&b>=s.a+t)f()}
 return {plan,has,render,sound,at,from:()=>base,get length(){return length},get shots(){return shots},POSE}
})();
function endingTime(){return Film.length}
// The chaser trips, slides and bursts.
function crashSound(p,t){
 if(p<.5&&t>=.5)sfx('skid',.6,.7);
 if(p<1.05&&t>=1.05){sfx(stage.boss==='bottle'?'tear':'clang',.75,.63);fx(123,21,1.42,.24,'triangle');noise(1.873,.497,stage.boss==='bottle'?5200:671)}
}
