import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {acts,route,keys,parentPose,sites} from './flight119.js';
import {chainPoint} from './myth119.js';
import {phoenixRig,unpackPhoenix} from './phoenix119.js';
import {unpackStrata} from './strata119.js';
import {createScore} from './score100.js';
import {Vector3} from './three.js';
const score=createScore(JSON.parse(read('tracks/myboy/sync.json')));
test('My Boy • master anchors, continuity and reverse traversal',()=>{
  assert.deepEqual(acts,[0,32.71,65.08,97.47,140.43,162.14,189.13,202.56]);
  for(const [t,...values] of keys)assert.ok(route(t).every((v,i)=>Math.abs(values[i]-v)<1e-8));
  for(const t of [32.71,75.85,108.21,162.14]) assert.ok(keys.some(k=>k[0]===t));
  for(let i=1;i<=202.56*120;i++){
    const a=route(i/120),b=route((i-1)/120);
    assert.ok(Math.hypot(...a.slice(0,3).map((x,j)=>x-b[j]))<.18);
    assert.ok(Math.abs(a[3]-b[3])<.52);
  }
  assert.deepEqual(route(230),route(202.56));
});
for(const lod of ['','-lite'])test('My Boy • articulated chain endpoints and seek '+lod,()=>{
 const mesh=name=>Uint8Array.from(read('tracks/myboy/'+name+lod+'.bin')).buffer;
 const bird=phoenixRig(unpackPhoenix(mesh('phoenix'))),rocks=unpackStrata(mesh('strata119'));
 for(const name in sites)rocks[name].visible=name==='prison';
 let clearance=Infinity;
 function frame(t){
   const s=score(t),[x,y,z,heading]=parentPose(t),cam=new Vector3(...route(t));
   bird.mother.position.set(x,y,z);bird.mother.rotation.set(0,heading,0);
   rocks.prison.position.set(...(t<120?sites.prison:[0,-72,-370]));
   bird.update(t,s,false);rocks.update(t,s,false);
   return [-1,1].map(side=>{
     const a=bird.anchor(side),b=rocks.socket(side);
     assert.ok(chainPoint(a,b,t,0).distanceTo(a)<1e-6);
     assert.ok(chainPoint(a,b,t,1).distanceTo(b)<1e-6);
     for(let i=0;i<=42;i++)clearance=Math.min(clearance,chainPoint(a,b,t,i/42).distanceTo(cam));
     return [a.toArray(),b.toArray()];
   });
 }
 const start=frame(75.85);
 for(const [from,end] of [[60,89],[131,162.14]])for(let i=from*30;i<end*30;i++)frame(i/30);
 frame(162.14);
 assert.deepEqual(frame(75.85),start);
 console.log('Chain clearance',lod,clearance);
 assert.ok(clearance>.56);
 rocks.dispose();bird.dispose();
});
test('My Boy • 37 historical marks retimed only in the staging layer',()=>{
 const {alignment,cues}=JSON.parse(read('tracks/myboy/sync.json'));
 assert.equal(alignment.alreadyApplied,true);
 const eyelid=10480;
 for(const {tMs} of cues)assert.ok(tMs===eyelid||keys.some(([at])=>Math.round(at*1000)===tMs),String(tMs));
});
test('My Boy • no obsolete dependencies in active graph or offline cache',()=>{
 for(const file of ['myboy-world.js','myboy.js','myth119.js','flight119.js','phoenix119.js','strata119.js','horizon119.js','sw.js'])
   assert.doesNotMatch(read(file,'utf8'),/acting105|dance113|route105|hands105|diction107|divas100|singers112|crossing116|long-.*hairstyle|female-head|woman-head/);
});
test('My Boy • pass behind the tail and rise clear of the second wing',()=>{
 const bird=phoenixRig(unpackPhoenix(Uint8Array.from(read('tracks/myboy/phoenix.bin')).buffer));
 const skin=bird.mother.children[0],local=new Vector3();
 for(let frame=81*30;frame<=91*30;frame++){
  const t=frame/30,[x,y,z,heading]=parentPose(t);
  bird.mother.position.set(x,y,z);bird.mother.rotation.set(0,heading,0);
  bird.update(t,score(t),false);bird.mother.updateMatrixWorld(true);
  const c=skin.worldToLocal(new Vector3(...route(t)));
  for(let i=0;i<skin.geometry.attributes.position.count;i++)
    assert.ok(skin.getVertexPosition(i,local).distanceToSquared(c)>4);
 }
 bird.dispose();
});
