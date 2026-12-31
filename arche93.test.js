import {viaduc,viaducPose} from "./viaduc91.js";
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {poseRig} from './rig.js';
import {station,railwayDistance} from './metropolis.js';
import {arche,spanAt,collarAt} from './arche93.js';
import {cues} from './orch89-score.js';
const D=t=>railwayDistance(station(t));
const base='./tracks/boss1/arche93.';
const meshes=JSON.parse(readFileSync(base+'json'));
const bytes=readFileSync(base+'bin');
function course(name,lod,sample){
 const m=meshes[name+lod],rig=meshes[name].rigs;
 assert.ok(rig.length<=48);
 const tri=new Uint16Array(bytes.buffer,bytes.byteOffset+m.start+m.count*12,m.length);
 const X=new Float32Array(m.count),Y=new Float32Array(m.count);
 const p=new Float32Array(12*rig.length);
 let margin=100;
 for(let f=0;f<=120;f++){
   const channels=sample(f/120);
   poseRig(rig,channels,p);
   for(let i=0;i<m.count;i++){
    const row=m.start+i*12,k=bytes[row+10]*12;
    const x=bytes.readInt16LE(row)*.001,y=bytes.readInt16LE(row+2)*.001,z=bytes.readInt16LE(row+4)*.001;
    X[i]=p[k]*x+p[k+1]*y+p[k+2]*z+p[k+3];
    Y[i]=p[k+4]*x+p[k+5]*y+p[k+6]*z+p[k+7];
   }
   for(let i=0;i<tri.length;i+=3){
    const a=tri[i],b=tri[i+1],c=tri[i+2];
    const slack=Math.max(Math.min(X[a],X[b],X[c])-1,-1-Math.max(X[a],X[b],X[c]),Math.min(Y[a],Y[b],Y[c])-1.2,-1.2-Math.max(Y[a],Y[b],Y[c]));
    margin=Math.min(slack,margin);
   }
 }
 assert.ok(margin>.04,name+lod+' '+margin);
 return margin;
}
for(const lod of ['','Low']){
 test('Viaduc • garde au passage des triangles '+(lod||'HD'),()=>{
   const camera=course('diapason',lod,k=>{const out={};spanAt(66+k*10.4,0,out);return out});
   const drum=course('tambours',lod,k=>{const out={};collarAt(55+5.9*k,out);return out});
   const bell=course('soufflerie',lod,k=>Object.fromEntries(Array.from({length:8},(_,i)=>['bell'+i,k])));
   console.log({camera,drum,bell});
 });
}
test('Viaduc • charnières à deux instants et point de reprise en aval de la caméra',()=>{
 assert.ok(cues.heavy.some(([t])=>t===70.94));
 assert.ok(cues.strings.some(([t])=>t===74.3697));
 assert.ok(cues.agile.some(([t])=>t===74.39));
 const before={},touch={},lock={};
 spanAt(74.3697,0,before);spanAt(74.385,0,touch);spanAt(74.39,0,lock);
 assert.ok(touch.flight0>before.flight0&&lock.flight0>touch.flight0);
 for(const row of [0,1]){
  const final={},z=spanAt(76.4,row,final);
  assert.ok(z-D(76.4)>4);
  const rig=meshes.diapason.rigs,p=poseRig(rig,final);
  for(let i=0;i<6;i++){
   const k=rig.findIndex(j=>j.channel==='flight'+i)*12;
   assert.equal(final['flight'+i],1);assert.equal(final['lock'+i],0);
   assert.ok(Math.abs(Math.hypot(p[k+3],p[k+7])-5.9)<.001);
   assert.equal(p[k+11],0);
  }
  for(let f=6601;f<=7640;f++)assert.ok(Math.abs(spanAt(f/100,row)-spanAt((f-1)/100,row))<.11);
 }
});
test('Viaduc • échantillonnage absolu, ordre de lecture, gels et reprises',()=>{
 function frame(t,d){
   const rows=[],rig={place(...args){rows.push(args)},draw(_,name,state){rows.push([name,{...state}])}};
   arche({rig,t,d});return rows;
 }
 const times=[56.17,58.94,68.17,70.94,71.075,72.56,74.3697,74.39,76.4,83.396];
 const frames=times.map(t=>frame(t,D(t)));
 for(let i=0;i<200;i++)frame(51+i*.21,D(70.94));
 assert.deepEqual(frames,times.slice().reverse().map(t=>frame(t,D(t))).reverse());
});
const files='./tracks/boss1/arche93.';
const data=readFileSync(files+'bin'),models=JSON.parse(readFileSync(files+'json'));
function skin(m,M,i){
  const k=m.start+i*12,o=data[k+10]*12;
  const x=data.readInt16LE(k)/1e3,y=data.readInt16LE(k+2)/1e3,z=data.readInt16LE(k+4)/1e3;
  const row=j=>M[j]*x+M[j+1]*y+M[j+2]*z+M[j+3];
  return [row(o),row(o+4),row(o+8)];
}
for(const p of viaduc)for(const grade of ['','Low']){
 const id=p.kind+grade,m=models[id],rig=models[p.kind].rigs;
 const matrix=t=>poseRig(rig,viaducPose(p,t));
 const vertices=rig.map(()=>[]);
 for(let i=0;i<m.count;i++)vertices[data[m.start+i*12+10]].push(i);
 test("Reconstruction " + id+' • two skins, both mallets in real pose and after recoil',()=>{
  let penetrated=0,minRebound=100,n=0,worstHit=0;
  for(const [index,[t]] of cues[p.family].entries()){
   const j=index%2,wrist=8+j*6,skinIndex=wrist+1;
   const hit=matrix(t);
   const cx=hit[skinIndex*12+3],cz=hit[skinIndex*12+11];
   const felt=vertices[wrist].filter(i=>{
    const [x,y,z]=skin(m,hit,i);
    return Math.hypot(x-cx,y-hit[skinIndex*12+7]-.485,z-cz)<.5;
   });
   assert.ok(felt.length>20);
   for(const dt of [-.11,-.03,0,.01,.07,.099]){
    const M=matrix(t+dt);
    const top=Math.max(...vertices[skinIndex].map(i=>skin(m,M,i)[1]));
    const low=Math.min(...felt.map(i=>skin(m,M,i)[1]));
    if(dt===0){
     const dist=Math.min(...felt.map(i=>{
      const [x,y,z]=skin(m,M,i);return Math.hypot(x-cx,y-top,z-cz);
     }));
     worstHit=Math.max(worstHit,dist); n++;
    }
    penetrated=Math.max(penetrated,top-low);
    if(dt===.099)minRebound=Math.min(minRebound,low-top);
   }
  }
  assert.ok(worstHit<.001,id+' gap '+worstHit);
  assert.ok(penetrated<.001,id+' penetration '+penetrated);
  assert.ok(minRebound>0,id+' rebound '+minRebound);
  console.log({id,n,worstHit,penetrated,minRebound});
 });
 test("Reconstruction " + id+' • clearance of complete track volume in swept poses',()=>{
  // The crossing upper arm stays above the corridor; all other moving
  // rigid channels avoid it laterally. Check triangles, not the pelvis.
  let margin=100;
  const indices=new Uint16Array(data.buffer,data.byteOffset+m.start+m.count*12,m.length);
  for(let k=0;k<=45;k++){
   const h=k/45,M=poseRig(rig,{arm0:h,arm1:h,wind0:Math.sqrt(h),wind1:Math.sqrt(h),wrist0:h**1.25,wrist1:h**1.25,dent0:1,dent1:1,bow:h});
   const v=Array.from({length:m.count},(_,i)=>skin(m,M,i));
   for(let i=0;i<indices.length;i+=3){
    const [[x,y],[a,b],[c,d]]=[v[indices[i]],v[indices[i+1]],v[indices[i+2]]];
    const gap=Math.max(Math.min(x,a,c)-1,-1-Math.max(x,a,c),Math.min(y,b,d)-1.2,-1.2-Math.max(y,b,d));
    margin=Math.min(margin,gap);
   }
  }
  assert.ok(margin>.05,id+' margin '+margin);
  console.log({id,margin});
 });
}
test('At 70.94 the shoulder beam itself straddles the camera in depth and width',()=>{
 const p=viaduc.find(p=>p.kind==='porter'),t=70.94;
 const dz=p.z-railwayDistance(station(t));
 assert.ok(Math.abs(dz)<1e-8);
 for(const grade of ['','Low']){
  const m=models[p.kind+grade],M=poseRig(models.porter.rigs,viaducPose(p,t));
  const indices=new Uint16Array(data.buffer,data.byteOffset+m.start+m.count*12,m.length);
  let nearest=Infinity;
  for(let i=0;i<indices.length;i+=3){
   if(data[m.start+indices[i]*12+10]!==6)continue;
   const [a,b,c]=indices.slice(i,i+3);
   const [x,y,z]=skin(m,M,a),[u,v,w]=skin(m,M,b),[q,r,s]=skin(m,M,c);
   const det=(u-x)*(s-z)-(q-x)*(w-z);
   if(Math.abs(det)<1e-8)continue;
   const A=(-x*(s-z)-(q-x)*(dz-z))/det;
   const B=((u-x)*(dz-z)+x*(w-z))/det;
   if(A>=0&&B>=0&&A+B<=1)nearest=Math.min(nearest,y+(v-y)*A+(r-y)*B);
  }
  assert.ok(nearest>1.2&&nearest<5);
  console.log('Arm height',grade,nearest);
 }
});
test('Loaded bridge • top faces contain the point of contact, both grades • no inter-strike penetration at 100 Hz',()=>{
 for(const p of viaduc)for(const grade of ['','Low']){
  const id=p.kind+grade,m=models[id],rig=models[p.kind].rigs;
  const matrix=t=>poseRig(rig,viaducPose(p,t));
  const indices=new Uint16Array(data.buffer,data.byteOffset+m.start+m.count*12,m.length);
  const a=p.kind==='sentinel'?53:65.5,b=p.kind==='sentinel'?61:77.5;
  for(let j=0;j<2;j++){
   const wrist=8+j*6,head=wrist+1,oy=head*12+7;
   const hit=matrix(cues[p.family][j][0]);
   const cx=hit[oy-4],cy=hit[oy],cz=hit[oy+4];
   const felt=[];
   let centre=false;
   for(let i=0;i<indices.length;i+=3){
    const tri=indices.slice(i,i+3);
    const bone=data[m.start+tri[0]*12+10];
    if(bone===wrist){
     for(const k of tri){
      const [x,y,z]=skin(m,hit,k);
      if(Math.hypot(x-cx,y-cy-.485,z-cz)<.5)felt.push(k);
     }
    }
    if(bone!==head)continue;
    const P=Array.from(tri,k=>skin(m,hit,k));
    if(P.some(pt=>Math.abs(pt[1]-cy)>.001))continue;
    const cross=P.map(([x,_,z],n)=>{
     const [u,,v]=P[(n+1)%3];return (x-cx)*(v-cz)-(u-cx)*(z-cz);
    });
    if(cross.every(n=>n>=-1e-5)||cross.every(n=>n<=1e-5))centre=true;
   }
   assert.ok(centre&&felt.length>10,id+' top face '+j);
   const tips=[...new Set(felt)];
   for(let f=a*100;f<=b*100;f++){
    const M=matrix(f/100);
    for(const k of tips)assert.ok(skin(m,M,k)[1]-M[oy]>-.001,id+' '+f);
   }
  }
 }
});
test('Viaduc • centre du feutre visible en portrait stabilisé sur la première frappe proche',()=>{
 const t=58.94,d=D(t),drawn=[],rig={place(x,y,z){drawn.push(z)},draw(){}};
 arche({t,d,rig});
 assert.ok(Math.abs(drawn[0]+d-601)<1e-6);
 const pose=poseRig(models.sentinel.rigs,viaducPose(viaduc[0],t));
 const depth=(drawn[0]-pose[9*12+11])*.82;
 const bend=.015*Math.sin(t*.28*.45+.03*depth)*depth;
 const center=pose[9*12+3];
 for(const aspect of [390/844,320/568]){
   const x=.5+.74*(center*.69+bend)/(aspect*depth);
   assert.ok(x>.055&&x<.43,'feutre x '+x);
 }
 assert.ok(Math.abs(collarAt(t)+pose[9*12+11]-601)<1e-4);
});
