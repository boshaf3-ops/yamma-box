'use strict';
// The itinerary is independent of existing stage IDs and costume unlocks.
const stops=[[248,157],[239,153],[216,154],[162,168],[94,192],[90,188],[207,194],[291,201],[296,210],[309,211],[366,230],[439,240],[446,235],[506,308],[556,307],[560,296],[501,271],[154,67],[147,64],[141,74],[94,192]];
function atlas(c,x,y,w,h,index,to=index,u=0,t=0){
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.translate(x,y);
 rect(c,0,0,w,h,grad(c,0,0,w,h,'#031b3c','#054a66','#082246'));
 const ratio=Math.min(w/640,h/368);c.translate((w-640*ratio)/2,(h-368*ratio)/2);c.scale(ratio,ratio);
 for(let i=-5;i<27;i++){rect(c,32*i,0,.72,369,'#82e1ff19');rect(c,-160,32*i,1000,.7,'#89eaff13')}
 const land=(p,col)=>path(c,p,col,'#5fa5bf',1.1);
 land([-180,-16,96,-16,123,34,105,60,122,85,162,93,169,99,171,113,193,131,206,135,211,149,220,161,229,178,251,192,259,224,272,232,285,235,307,242,328,258,320,277,392,311,447,319,483,350,454,391,-180,391],'#154569');
 land([96,-16,149,-16,166,25,139,33,123,34],'#1a3e5f');
 land([122,34,141,32,152,41,160,56,144,56,150,64,159,64,164,85,162,93,122,85,105,60],'#147a86');
 land([266,225,271,212,267,184,276,176,287,182,288,194,298,204,288,225,288,232,273,232],'#139ba1');
 land([234,143,245,146,248,155,244,175,236,163],'#26b8a6');
 land([307,242,340,248,366,258,399,249,427,242,444,223,458,211,467,194,473,221,469,249,459,256,455,279,438,277,437,300,393,310,320,277,328,258],'#15648c');
 land([467,194,475,171,483,222,507,267,560,293,580,319,567,332,578,343,548,383,453,390,482,350,447,319,393,310,437,300,438,277,455,279,459,256,469,249,473,221],'#19736e');
 land([191,-13,820,-13,820,235,514,203,498,182,476,148,427,158,388,140,350,104,290,90,261,73,248,65,211,47],'#143753');
 for(let i=0;i<14;i++)dot(c,333+i*8,239+sin(i*3.2)*6,.95,1.5,'#9ad3c5');
 let draw=(a,b,col,dash=[])=>{
  let [x,y]=stops[a],[X,Y]=stops[b];
  c.setLineDash(dash);c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);
  c.strokeStyle=col;c.lineWidth=2.55;c.stroke();c.setLineDash([])
 };
 for(let i=1;i<stops.length;i++)draw(i-1,i,i<=index?'#6aebd2':'#a1d9fa72',i===17?[3,9]:[5,4]);
 for(let i=0;i<stops.length;i++){let [x,y]=stops[i];dot(c,x,y,3.7,3.7,'#092433');dot(c,x,y,2.65,2.65,i<=index?'#9effde':'#84afce')}
 let [X,Y]=stops[index],[A,B]=stops[to],vx=mix(X,A,u),vy=mix(Y,B,u);
 path(c,[X,Y,vx,vy],null,'#ffce53',3.4);
 for(let [name,x,y] of [['الكويت',77,52],['البحرين',245,124],['الرياض',47,209],['الأحساء',190,228],['قطر',322,183],['الإمارات',396,283],['عُمان',516,340],['الخليج العربي',350,90]]){
  c.shadowColor='#000e';c.shadowBlur=6;
  label(c,name,x,y,name==='الخليج العربي'?17:21,name==='الخليج العربي'?'#73deff':'#fff','Arab')
 }
 c.shadowBlur=0;let r=14+4*sin(t*5);
 glow(c,vx,vy,29,'#ffbd32ae');dot(c,vx,vy,r,r,'#ffd54441');c.strokeStyle='#ffdd75';c.lineWidth=1.5;c.stroke();
 dot(c,vx,vy,8,8,'#fff');dot(c,vx,vy,5,5,'#ff9826');
 c.restore()
}
function routeCard(t){
 let c=display,i=stage.pos,j=Math.min(i+1,chapters.length-1),u=smooth((t-.7)/1.77);
 rect(c,0,0,W,H,grad(c,0,0,W,H,'#04122b','#062641','#03091d'));
 let w=Math.min(W*.968,H*1.46),h=w*.575,x=(W-w)*.5,y=(H-h)*.5;
 atlas(c,x,y,w,h,i,j,u,t);
 label(c,stage.country+'   ·   '+stage.title,W*.5,y-H*.065,Math.min(H*.043,W*.051),'#a4efff','Arab');
 label(c,i===j?'اكتملت رحلة الخليج':('المحطة الياية   •   '+chapters[j].title),W*.5,y+h+H*.062,Math.min(H*.048,W*.055),'#ffdd77','Arab');
 say('')
}
function updateChart(i){
 let c=$('routeView');if(!c?.getContext)return;
 let q=c.getContext('2d');atlas(q,0,0,c.width,c.height,i,i,0,0)
}
function journeyRide(id,d){
 return id===1&&d>127&&d<244||id===15&&d>311&&d<431
}
function joinRoute(){
 const extra=[
 ['السعودية','درب الأحساء',2,756,'من واحة النخيل إلى سلوى. انتبه للشاحنة والحمولة قبل منفذ قطر.','oasis oasis home sand rock sand'],
 ['قطر والإمارات','العبور البحري',5,495,'اقفز بين المنصات العائمة. اتبع الأسهم الذهبية وعبر البحر إلى دبي.','sea sea sea sea sea sea'],
 ['عُمان والكويت','بوابة مسقط',6,544,'طاقة غريبة عند الميناء. اقطع الممر وادخل البوابة صوب الكويت.','oasis port cave tunnel under port']
 ];
 extra.forEach(([country,title,skyID,len,brief,z],j)=>chapters.push({country,title,skyID,len,brief,zones:z.split(' '),i:18+j,rescue:0,boss:''}));
 chapters[7].rescue=6;chapters[10].rescue=3;chapters[16].rescue=4;
 chapters[0].brief='محد يرد على اتصالات أبلو. ارجع للبرادة عبر الفريج، وانتبه للتقاطعات وشاحنة النظافة.';
 chapters[2].brief='العمال يصلّحون جزء من الجسر. اصعد منصّة الصيانة وانزلق تحت أسياخ الحديد.';
 chapters[6].brief='البوابة ودّتك إلى أبراج الكويت. اتبع إشارة آخر رفيق باتجاه برج التحرير.';
 chapters[15].brief='من رصيف المارينا للدراجة على الجسر. كمّل على رجولك باتجاه الأبراج.';
 chapters[16].brief='إشارة ثانية بين ناطحات السحاب. دور الماكينة عند برج خليفة.';
 chapters[1].brief='خذ الدراجة بين الأبراج وانط فيها فوق الحفر. رفيقك ينتظرك عند المرفأ.';
 const plan=[0,1,2,3,4,5,18,9,10,11,19,15,16,12,13,14,20,6,7,8,17];
 chapters.splice(0,chapters.length,...plan.map((id,pos)=>Object.assign(chapters[id],{pos})))
}
