import {readFile} from 'node:fs/promises';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as T from 'three';
import assert from 'node:assert/strict';
for(const who of ['Ohra','Roux','Cendre']){
 const data=await readFile('models/'+who+'.glb');
 const {scene,animations}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
 const mixer=new T.AnimationMixer(scene),action=mixer.clipAction(animations[0]);
 action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();action.paused=true;
 let feet=[],head,roots=[],pelvis,skin,poseCount=0;
 scene.traverse(o=>{
  if(o.name==='root')pelvis=o;
  if(o.name==='head')head=o;
  if(o.isBone&&o.name.startsWith('foot'))feet.push(o);
  if(o.isBone&&o.name.startsWith('Hair')&&o.name.endsWith('00'))roots.push(o);
  if(o.isSkinnedMesh&&o.name.includes('Crini'))skin=o;
 });
 assert.equal(roots.length,16);assert.equal(feet.length,2);
 const ref=feet.map(o=>o.getWorldPosition(new T.Vector3()));
 let min=0, max=0, raised=0,minX=10,maxX=-10,maxJump=0,last=null,st=0;
 let follicle=roots.map(o=>head.worldToLocal(o.getWorldPosition(new T.Vector3()))),drift=0;
 let motion=roots.map(o=>o.quaternion.clone()),amplitude=roots.map(o=>0);
 let fixed=0,total=skin.geometry.attributes.position.count;
 for(let j=0;j<total;j++){
   let v=skin.geometry.attributes.skinIndex.getX(j);
   if(skin.skeleton.bones[v]===head&&skin.geometry.attributes.skinWeight.getX(j)>.99999)fixed++;
 }
 for(let t=0;t<=20256;t+=4){
  action.time=t/100;mixer.update(0);scene.updateMatrixWorld(true);
  let dy=feet.map((o,i)=>o.matrixWorld.elements[13]-ref[i].y);
  let anchor=Math.min(...dy);
  min=Math.min(min,anchor);max=Math.max(max,anchor);
  if(t>8640&&t<10822){
   raised=Math.max(raised,...dy);minX=Math.min(minX,pelvis.position.x);maxX=Math.max(maxX,pelvis.position.x);
   if(last)maxJump=Math.max(maxJump,Math.abs(pelvis.position.x-last));
   last=pelvis.position.x;
  }
  for(let i=0;i<16;i++){
   let pt=head.worldToLocal(roots[i].getWorldPosition(new T.Vector3()));
   drift=Math.max(drift,pt.distanceTo(follicle[i]));
   amplitude[i]=Math.max(amplitude[i],roots[i].quaternion.angleTo(motion[i]));
  }
  poseCount++;
 }
 console.log(who,JSON.stringify({poseCount,hairVertices:total,fixed,rootDriftMM:drift*1000,minRootDegrees:Math.min(...amplitude)*180/Math.PI,minSupportMM:min*1000,maxSupportMM:max*1000,liftCM:raised*100,hipTravelCM:(maxX-minX)*100,maxJumpCM:maxJump*100}));
}
