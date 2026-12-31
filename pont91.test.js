import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {performanceAt,railwayDistance} from './metropolis.js';
import {poseRig} from './rig.js';
import {pont,pontPose} from './pont91.js';
const read=n=>JSON.parse(fs.readFileSync('tracks/boss1/'+n+'.json'));
const score=read('orchestra'),motion=read('city-motion'),meta=read('pont91');
const bytes=fs.readFileSync('tracks/boss1/pont91.bin');
for(const lod of ['','Low']) test('Pont 91 · dégagement réel et premier plan sur le bras '+(lod||'HD'),()=>{
 for(const p of pont){
   const {count,start,length}=meta[p.kind+lod],rigs=meta[p.kind].rigs;
   const triangles=new Uint16Array(bytes.buffer,bytes.byteOffset+start+count*12,length);
   const v=new Float64Array(count*3),joint=new Uint8Array(count);
   const src=new Int16Array(bytes.buffer,bytes.byteOffset+start,count*6);
   for(let i=0;i<count;i++)joint[i]=bytes[start+i*12+10];
   let ceiling=Infinity,contact=Infinity;
   for(let f=0;f<=17*30;f++){
     const t=118+f/30,s=performanceAt(score,motion,t);
     const mat=poseRig(rigs,pontPose(p,t,s)),cross=f===408&&p.kind==='director';
     for(let i=0;i<count;i++){
       const k=joint[i]*12,j=i*6,x=src[j]*.001,y=src[j+1]*.001,z=src[j+2]*.001;
       v[i*3]=p.x+p.r*(mat[k]*x+mat[k+1]*y+mat[k+2]*z+mat[k+3]);
       v[i*3+1]=p.y+p.r*(mat[k+4]*x+mat[k+5]*y+mat[k+6]*z+mat[k+7]);
       if(cross)v[i*3+2]=p.z-railwayDistance(s.distance)-p.r*(mat[k+8]*x+mat[k+9]*y+mat[k+10]*z+mat[k+11]);
     }
     for(let j=0;j<length;j+=3){
       const a=3*triangles[j],b=3*triangles[j+1],c=3*triangles[j+2];
       if(Math.min(v[a],v[b],v[c])>1||Math.max(v[a],v[b],v[c])< -1)continue;
       if(Math.max(v[a+1],v[b+1],v[c+1])< -1.2)continue;
       ceiling=Math.min(ceiling,v[a+1],v[b+1],v[c+1]);
       if(cross&&joint[triangles[j]]===37){
         // Vertical ray from the actual route, intersect projected forearm triangles.
         const u=v[b]*v[c+2]-v[b+2]*v[c],w=v[c]*v[a+2]-v[c+2]*v[a],q=v[a]*v[b+2]-v[a+2]*v[b],area=u+w+q;
         if(u/area>=0&&w/area>=0&&q/area>=0)
           contact=Math.min(contact,(u*v[a+1]+w*v[b+1]+q*v[c+1])/area);
       }
     }
   }
   console.log(p.id,{ceiling,...(Number.isFinite(contact)?{contact}:{})});
   assert.ok(ceiling>1.2);
   if(p.kind==='director')assert.ok(contact>1.2&&contact<6);
 }
});
test('Pont 91 · phases absolues des deux traverses et des réponses',()=>{
 const pose=(p,t)=>pontPose(p,t,performanceAt(score,motion,t));
 const [outer,inner,chef]=pont;
 assert.equal(pose(outer,118.4579).release,0);
 assert.equal(pose(outer,120.2969).release,1);
 assert.equal(pose(inner,120.2969).release,0);
 assert.equal(pose(inner,122.15).release,1);
 const first=pose(chef,125.86),second=pose(chef,129.53);
 assert.equal(first.conduct,.8);
 assert.equal(second.conduct,.8);
 assert.ok(first.gaze<.5&&second.gaze>.5);
 const rigs=meta.director.rigs;
 const before=poseRig(rigs,first);
 for(const hz of [30,60,120]){
   for(let f=0;f<=17*hz;f+=7)poseRig(rigs,pose(chef,118+f/hz));
   assert.deepEqual(poseRig(rigs,pose(chef,125.86)),before);
 }
});
