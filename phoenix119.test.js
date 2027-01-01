import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { Vector3 } from './three.js';
import { createScore } from './score100.js';
import { unpackPhoenix, phoenixRig } from './phoenix119.js';

const read=file=>readFileSync(new URL('./tracks/myboy/'+file,import.meta.url));
const score=createScore(JSON.parse(read('sync.json')));
for(const suffix of ['','-lite']){
 const actors=()=>unpackPhoenix(Uint8Array.from(read('phoenix'+suffix+'.bin')).buffer);
 test('Phoenix'+suffix+' • Blender Beat frame 46 and rendered skin agree',()=>{
   const models=actors();
   for(const [name,clip] of Object.entries(models.Mother.clips))if(name!=='Beat')clip[1]={};
   const rig=phoenixRig(models);
   const t=162.14+.875/.82;
   rig.update(t,score(t),false);
   rig.mother.updateMatrixWorld(true);
   const mesh=rig.mother.children[0];
   for(const [idx,x,y,z] of models.Mother.check){
     const vertex=mesh.getVertexPosition(idx,new Vector3());
     const error=vertex.distanceTo(new Vector3(x,y,z));
     assert.ok(error<.0002,idx+' differs by '+error);
   }
   rig.dispose();
 });
 test('Phoenix'+suffix+' • cue replay, nested sockets, beak, feathers, disposal',()=>{
   const models=actors(),rig=phoenixRig(models);
   let released=0;
   for(const model of Object.values(models))model.g.addEventListener('dispose',()=>released++);
   function snapshot(t){
     rig.update(t,score(t),false);
     rig.mother.updateMatrixWorld(true);
     return rig.mother.children[0].skeleton.bones.flatMap(o=>o.matrixWorld.toArray());
   }
   const first=snapshot(75.85);
   assert.ok(rig.anchor(-1).x< -2 && rig.anchor(1).x>2);
   assert.notDeepEqual(first,snapshot(76.4));
   snapshot(198.5);
   assert.ok(rig.mother.getObjectByName('Tail3').scale.x<.01);
   assert.deepEqual(first,snapshot(75.85));
   rig.update(145,{...score(145),lead:0},false);
   assert.equal(rig.mother.getObjectByName('Bill').rotation.x,0);
   rig.update(145,{...score(145),lead:1},false);
   assert.ok(rig.mother.getObjectByName('Bill').rotation.x>.15);
   rig.dispose();
   assert.equal(released,Object.keys(models).length);
 });
}
