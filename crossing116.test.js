import {readFile} from 'node:fs/promises';
import * as T from './three.js';
import {GLTFLoader} from './vendor/three169/GLTFLoader.js';
import {loadTrio} from './singers112.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {soloist,trackCurve,slab,crossings} from './crossing116.js';
import {createScore} from './score100.js';
const dist=trackCurve(createScore(JSON.parse(await readFile(new URL('./tracks/myboy/sync.json',import.meta.url)))));
test('La chaussée se referme et les passages restent calés après recherche',()=>{
 for(const lane of [-2.5,-1.5,-.5,.5,1.5,2.5]){
  const a=slab(2,lane,.8,1,1);
  assert.ok(Math.abs(a.y+4.44)<.005);
  assert.equal(Math.abs(a.spin),0);
  assert.ok(Math.abs(slab(26,lane,.8,1,1).spin)>6);
 }
 for(const hit of [...crossings].reverse()){
  for(const fps of [30,60,120]){
   for(const j of [-1,0,1]){
    const t=hit+j/fps,pose=soloist(t,dist);
    assert.ok(pose.visible && pose.gate);
    assert.ok(Math.sign(pose.z)===j);
   }
  }
  assert.ok(!soloist(hit,dist,0).gate);
 }
});
for(const lite of [true,false])test('Passages sous Ohra • '+(lite?'mobile':'HD'),async()=>{
const loader=new GLTFLoader();
const diva=await loadTrio(T,{async loadAsync(url){
 const bytes=await readFile(new URL(url));
 return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
}},new URL('./tracks/myboy/models/',import.meta.url),lite,['Ohra']);
const a=diva.actors[0];
for (const at of crossings){
 let min=99,moment;
 const point=new T.Vector3(),cam=new T.Vector3();
 for(let j=-15;j<=15;j+=3){
  const t=at+j/60;const {k,x,y,z}=soloist(t,dist);
  a.position.set(x,y+8.33*k,z);a.scale.setScalar(k);diva.update(t,'stable');a.updateMatrixWorld(true);
  cam.set(.64*Math.sin(t*.61),.36*Math.sin(t*.87),0);
  a.traverse(o=>{if(!o.isSkinnedMesh)return;o.skeleton.update();for(let i=0;i<o.geometry.attributes.position.count;i++){
   o.getVertexPosition(i,point).applyMatrix4(o.matrixWorld);
   if(point.distanceTo(cam)<min){min=point.distanceTo(cam);moment=t;}
  }});
 }
 assert.ok(min>.8, `Proximité à ${moment}s : ${min}`);
}
});
