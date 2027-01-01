'use strict';
// A periodic height field and its tangent-space normal, albedo and roughness maps.
function surfaceMaps(n,seed){
 const size=n*n,height=new Float32Array(size),nx=new Float32Array(size),ny=new Float32Array(size),rough=new Float32Array(size),grain=new Float32Array(size);
 function at(x,y){return (y&n-1)*n+(x&n-1)}
 for(let i=0;i<size;i++){seed=(Math.imul(1664525,seed)+1013904223)>>>0;grain[i]=seed/4294967296}
 for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){
  let v=0;
  for(let r=1;r<=32;r*=2){
   let u=x-x%r,w=y-y%r,k=smooth(x%r/r),l=smooth(y%r/r);
   v+=mix(mix(grain[at(u,w)],grain[at(u+r,w)],k),mix(grain[at(u,w+r)],grain[at(u+r,w+r)],k),l)/6
  }
  height[i]=v;rough[i]=clamp(.5+1.55*(v-.5)+.11*sin((x+y)*tau/8))
 }
 for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){
  nx[i]=height[at(x-1,y)]-height[at(x+1,y)];
  ny[i]=height[at(x,y-1)]-height[at(x,y+1)]
 }
 return {height,nx,ny,rough,grain,at}
}
const weave=surfaceMaps(128,3021);
// Linear radiance in a floating-point, equirectangular environment. The sun
// and bright sky have radiance above 1.0. The same field lights the suit.
function daylight(){
 const W=256,H=128,field=new Float32Array(W*H*3);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  let a=(x+.5)*tau/W,b=(y+.5)*PI/H,h=cos(b),u=sin(a)*sin(b),v=cos(a)*sin(b);
  let solar=Math.max(0,.557*u+.588*h-.586*v),sun=solar**1560*38+solar**84*1.8;
  let haze=Math.exp(-Math.abs(h)*8),sky=Math.max(0,h),land=h<0;
  let cloud=weave.height[weave.at(x,y*2)]*sky*.44;
  let strip=h<0&&h>-.19?(.12+.06*cos(a*37)):0;
  let i=(y*W+x)*3;
  field[i]=(land?.13:.44-.36*sky)+haze*.48+cloud+sun+strip;
  field[i+1]=(land?.16:.61-.28*sky)+haze*.38+cloud+sun*.88+strip;
  field[i+2]=(land?.21:1.07-.27*sky)+haze*.24+cloud+sun*.73+strip
 }
 function sample(x,y,z){
  return 3*((Math.min(H-1,Math.floor(Math.acos(clamp(y,-1,1))*H/PI))*W)+((Math.atan2(x,z)*W/tau+W|0)&255))
 }
 return {field,W,H,sample}
}
const skyRadiance=daylight();
function acesFit(x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14))}
