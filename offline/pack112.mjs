// Run after prepare.py with @gltf-transform/{core,functions} 4.5.1 and meshoptimizer 1.3.0.
import {NodeIO} from '@gltf-transform/core';
import {prune,dedup,weld,simplifyPrimitive} from '@gltf-transform/functions';
import {MeshoptSimplifier} from 'meshoptimizer';
await MeshoptSimplifier.ready;
const io=new NodeIO();
for(const suffix of ['-Lite',''])for(const name of ['Ohra','Roux','Cendre']){
 const file=name+suffix+'.glb',doc=await io.read('art/myboy-kit/models/'+file);
 const root=doc.getRoot();
 for(const a of root.listAnimations())if(a.getName()!=='MyBoy'){
  for(const entry of [...a.listChannels(),...a.listSamplers()])entry.dispose();
  a.dispose();
 }
 // Keep every key, including 50 Hz passages. glTF permits normalized shorts for rotations.
 for(const channel of root.listAnimations()[0].listChannels()){
  if(channel.getTargetPath()!=='rotation')continue;
  const q=channel.getSampler().getOutput();
  if(q.getNormalized())continue;
  q.setArray(Int16Array.from(q.getArray(),x=>Math.round(Math.max(-1,Math.min(1,x))*32767))).setNormalized(true);
 }
 await doc.transform(prune({keepLeaves:true}),dedup());
 if(suffix){
  await doc.transform(weld());
  for(const mesh of root.listMeshes()){
   if(!/Crinière|Parure/.test(mesh.getName()))continue;
   for(const p of mesh.listPrimitives())simplifyPrimitive(p,{simplifier:MeshoptSimplifier,ratio:.55,error:.002});
  }
 }
 await doc.transform(prune({keepLeaves:true}));
 await io.write('tracks/myboy/models/'+file,doc);
 console.log(file,root.listMeshes().flatMap(m=>m.listPrimitives().map(p=>p.getIndices().getCount()/3)));
}
