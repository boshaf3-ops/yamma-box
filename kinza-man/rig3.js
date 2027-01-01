'use strict';
// Turns the athlete's bone matrices into GPU vertices and owns the 3D poses.
const Rig=(()=>{
 const F=17,templates=new WeakMap();
 const knit=[0x0b2b83,0xbac6de,0x860e26,0xd97915,0x34183f,0xd2e3df,0x41480e];
 const gloss=[.85,.28,.95,.7,.5,.85,.95,.7,.2,.7,.3,.85];
 // Heads of the two companies share the rig: 7 is the blue one, 8 the red one.
 const foes=[['صاعق',0x14181f,0x0a0c11,0x1664d8,0x2fc4ff,0x36c8ff,0x2aa4ff],['لهيب',0x17130f,0x0e0a0a,0xc8101e,0xff3a30,0xff3326,0xff2433]];
 const paint=k=>{const s=k>6?foes[k-7]:skins[k];if(k>6)return [s[1],s[2],s[3],s[4],s[5],0x0a0c11,0xd7dde6,s[3],0x0e1116,s[3],0x12151b,s[3]].map(lin);return [s[1],s[2],s[3],s[4],s[5],0x091432,0xe6f0ff,0x1029a8,0x161e34,0xe41839,knit[k],k===0?0x246cf2:s[3]].map(lin)};
 // Costume art without its studio backdrop: the backdrop is filled from the nearest suit colour.
 function suit(k){
  const have=G3.suitTex.get(k);if(have)return have;const im=k>6?hostileSuits[k-7]:concepts[k];if(!im.naturalWidth)return null;
  const w=1250,h=833,c=surface(w,h),q=c.getContext('2d',{willReadFrequently:true});q.drawImage(im,0,0,w,h);
  const d=q.getImageData(0,0,w,h),p=d.data,n=w*h,out=new Uint8Array(n),st=[];
  const bg=i=>{const r=p[i*4],g=p[i*4+1],b=p[i*4+2];return r>150&&Math.abs(r-g)<16&&Math.abs(b-g)<26};
  for(let x=0;x<w;x++)st.push(x,x+(h-1)*w);for(let y=0;y<h;y++)st.push(y*w,y*w+w-1);
  // The backdrop is a smooth gradient, so only step between near-equal neighbours.
  for(const i of st)out[i]=1;
  while(st.length){const i=st.pop(),x=i%w;for(const j of [x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<n&&!out[j]&&bg(j)&&Math.abs(p[j*4]-p[i*4])<7){out[j]=1;st.push(j)}}
  if(!k){for(let y=190;y<204;y++)for(let x=326;x<371;x++){const i=(y*w+x)*4,j=(189*w+x)*4;for(let a=0;a<3;a++)p[i+a]=p[j+a]}}
  let edge=[];for(let i=0;i<n;i++)if(out[i]&&((i%w&&!out[i-1])||(i%w<w-1&&!out[i+1])||i>=w&&!out[i-w]||i<n-w&&!out[i+w]))edge.push(i);
  // Step two pixels inside the outline first, its antialiased rim still carries backdrop.
  for(let t=0;t<2;t++){const e=[];for(const i of edge)for(const j of [i-1,i+1,i-w,i+w])if(j>=0&&j<n&&!out[j]){out[j]=1;e.push(j)}edge=edge.concat(e)}
  let front=[];for(let i=0;i<n;i++)if(out[i]&&((!out[i-1])||(!out[i+1])||(i>=w&&!out[i-w])||(i<n-w&&!out[i+w])))front.push(i);
  for(let t=0;t<46&&front.length;t++){const next=[];for(const i of front){if(!out[i])continue;let r=0,g=0,b=0,m=0;for(const j of [i-1,i+1,i-w,i+w])if(j>=0&&j<n&&!out[j]){r+=p[j*4];g+=p[j*4+1];b+=p[j*4+2];m++}if(!m){next.push(i);continue}p[i*4]=r/m;p[i*4+1]=g/m;p[i*4+2]=b/m;out[i]=2}
   for(const i of front)if(out[i]===2){out[i]=0;for(const j of [i-1,i+1,i-w,i+w])if(j>=0&&j<n&&out[j]===1)next.push(j)}front=[...new Set(next)]}
  q.putImageData(d,0,0);const t=G3.image(c);G3.suitTex.set(k,t);return t
 }
 // One vertex per body point; triangles are shared through an index list.
 function template(k,parts){
  let by=templates.get(parts);if(!by)templates.set(parts,by=[]);const had=by[k];if(had)return had;
  const civil=k>8?CIVIL[k-9]:null,all=[suitMesh,...parts].filter(p=>!civil||p===suitMesh||/^(hand|b)-?1$/.test(p.id)),col=civil?null:paint(k);let n=0,tri=0;for(const p of all){n+=p.v.length/8;tri+=p.idx.length}
  const slim=civil?new Float32Array(suitMesh.v.length/8):null;const data=new Float32Array(n*F),list=[],idx=new Uint32Array(tri);let o=0,base=0,w=0;const robe=civil&&[civil.shirt,civil.legs,civil.shoe,civil.skin].map(lin);
  for(const p of all){
   const art=!civil&&p.uv&&p.fade,uv=p.uv,m=p.material,count=p.v.length/8;list.push({p,o});
   for(let i=0;i<p.idx.length;i++)idx[w++]=base+p.idx[i];base+=count;
   for(let v=0;v<count;v++,o+=F){
    if(art){data[o+6]=uv[v*4]/1250;data[o+7]=uv[v*4+1]/833;data[o+8]=uv[v*4+2]/1250;data[o+9]=uv[v*4+3]/833;data[o+13]=1-p.fade[v];data[o+14]=1}
    let c,g,e=0;
    if(civil){const j=p===suitMesh?p.forearm[v]:0;c=p===suitMesh?robe[j===2&&p.v[v*8+7]<246?3:[5,6,9,10].includes(j)?1:0]:robe[p.id[0]==='b'?2:3];if(p===suitMesh)slim[v]=j===2?.03:civil.wear==='vest'?(j===1?.008:0):[5,6,9,10].includes(j)?.004:.026;g=p===suitMesh?.1:p.id[0]==='b'?.5:.28}
    else{c=col[m];g=gloss[m];e=m===4?1.5:0;if(p.wrist){const V=p.v[v*8+7];if(V>147&&V<155||V>314&&V<321){c=col[5];g=.8}else if(V>166&&V<277||V>333&&V<412){c=col[0];g=.85}}}
    data[o+10]=c[0];data[o+11]=c[1];data[o+12]=c[2];data[o+15]=g;data[o+16]=e}
  }
  return by[k]={data,list,slim,idx:G3.indices(idx)}
 }
 function fill(t,M){
  const d=t.data;
  for(const {p,o} of t.list){
   const m=p===suitMesh?unit:M[p.id],v=p.v,n=v.length;let q=o;
   if(!m){for(let a=0;a<n;a+=8,q+=F)d[q]=d[q+1]=d[q+2]=0;continue}
   if(m===unit){for(let a=0;a<n;a+=8,q+=F){const w=t.slim?t.slim[a>>3]:0;d[q]=v[a]-w*v[a+3];d[q+1]=v[a+1]-w*v[a+4];d[q+2]=v[a+2]-w*v[a+5];d[q+3]=v[a+3];d[q+4]=v[a+4];d[q+5]=v[a+5]}continue}
   const [A,B,C,D,E,G,H,I,J,K,L,N]=m;
   for(let a=0;a<n;a+=8,q+=F){const x=v[a],y=v[a+1],z=v[a+2],l=v[a+3],r=v[a+4],s=v[a+5];
    d[q]=A*x+B*y+C*z+D;d[q+1]=E*x+G*y+H*z+I;d[q+2]=J*x+K*y+L*z+N;d[q+3]=A*l+B*r+C*s;d[q+4]=E*l+G*r+H*s;d[q+5]=J*l+K*r+L*s}
  }
 }
 const mul=(a,b)=>{const r=[];for(let i=0;i<12;i+=4)for(let j=0;j<4;j++)r[i+j]=a[i]*b[j]+a[i+1]*b[j+4]+a[i+2]*b[j+8]+(j===3?a[i+3]:0);return r};
 // o: {phase,run,jump,slide,lean,yaw,hit,land,air,stride,recovery,progress,cue,glow,ghost}
 function draw(k,m,o={}){
  let bones=null;const tex=suit(k>8?0:k);
  const rig=(M,parts)=>{bones=M;if(!tex)return;suitMesh.pose(M);const t=template(k,parts);fill(t,M);o.keep?o.keep(t,tex):G3.actor(t.data,t.idx,m,tex,o.glow,o.ghost||0)};
  runner.render(null,k>6?0:k,0,0,1,o.phase||0,o.run||0,o.jump||0,o.slide||0,o.lean||0,o.yaw||0,0,-1,o.hit||0,o.land||0,o.air||0,o.stride||4.76,o.recovery?1:0,o.progress??.45,null,false,-1,{...o.cue,rig,...(k===7||k===8?{rival:k-6}:null)});
  if(bones?.drink)G3.put('can',mul(m,bones.drink));
  return bones
 }
 // Skin a pose once and keep it on the graphics card.
 function freeze(k,o){let out=null;const bones=draw(k,unit,{...o,keep:(t,tex)=>{out={mesh:G3.bake(t.data),idx:t.idx,tex}}});return out&&Object.assign(out,{bones:Object.fromEntries(Object.entries(bones).filter(e=>e[1]).map(([a,b])=>[a,b.slice()]))})}
 return {draw,freeze,mul,suit}
})();
