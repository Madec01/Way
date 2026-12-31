// Run from the repository root with the prepared kit in art/myboy-kit.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from '../vendor/three169/GLTFLoader.js';
async function tracks(path){
 const data=await readFile(path);
 const gltf=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
 return new Map(gltf.animations.find(c=>c.name==='MyBoy').tracks.map(t=>[t.name,t]));
}
for(const who of ['Ohra','Roux','Cendre'])for(const suffix of ['','-Lite']){
 const file=who+suffix+'.glb';
 const a=await tracks('art/myboy-kit/models/'+file),b=await tracks('tracks/myboy/models/'+file);
 assert.equal(a.size,b.size);
 let keys=0;
 for(const [name,x] of a){
   const y=b.get(name);
   assert.ok(y,name);
   assert.deepEqual(x.times,y.times);
   assert.deepEqual(x.values,y.values);
   keys+=y.times.length;
 }
 console.log(file,a.size,keys);
}
