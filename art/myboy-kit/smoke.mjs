import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {loadTrio} from './adapter.mjs';
import {readFile} from 'node:fs/promises';
const loader=new GLTFLoader();
const local={async loadAsync(href){let data=await readFile(new URL(href));return loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')}};
for(let lite of [true,false]){
 const trio=await loadTrio(T,local,new URL('./models/',import.meta.url),lite);
 for(let t of [0,32.71,34.34,76.32,114.1,185.8,201.95,202.56,34.34]){
  trio.update(t);
  let pose=[];
  for(let actor of trio.actors){
   actor.updateMatrixWorld(true);
   let count=0,tri=0,shapes=0,q;
   actor.traverse(o=>{
    if(o.isSkinnedMesh)tri+=o.geometry.index.count/3;
    if(o.isBone){count++;if(!o.matrixWorld.elements.every(Number.isFinite))throw Error('NaN');}
    if(o.name=='head')q=o.quaternion.toArray();
    if(o.morphTargetInfluences)shapes+=o.morphTargetInfluences.length;
   });
   if(count!==203||shapes!==4||!q)throw Error('bad rig '+[count,shapes,q]);
   if(t===0)console.log(actor.name,lite,count,tri,shapes);
   pose.push(q);
  }
  if(t===34.34){
   if(trio.last&&trio.last!==JSON.stringify(pose))throw Error('seek');
   trio.last=JSON.stringify(pose);
  }
 }
 trio.dispose();
}
