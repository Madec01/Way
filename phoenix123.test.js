import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync as read } from 'node:fs';
import { Vector3 } from './three.js';
import { createScore } from './score100.js';
import { unpackPhoenix, phoenixRig } from './phoenix119.js';

const score=createScore(JSON.parse(read('tracks/myboy/sync.json')));
for(const lod of ['','-lite']){
 const actors=()=>unpackPhoenix(Uint8Array.from(read('tracks/myboy/phoenix123'+lod+'.bin')).buffer);
 test('Phoenix123'+lod+' • blended weights match Blender stroke at frame 46',()=>{
   const models=actors();
   for(const role of ['Mother','Wings']){
     const {g,clips}=models[role];
     for(const [name,clip] of Object.entries(clips))if(name!=='Stroke')clip[1]={};
     const w=g.attributes.skinWeight;
     let blends=0;
     for(let i=0;i<w.count;i++){
       assert.ok(Math.abs(w.getX(i)+w.getY(i)-1)<1e-6);
       if(w.getY(i)>.15&&w.getY(i)<.85)blends++;
     }
     assert.ok(blends>200);
   }
   const rig=phoenixRig(models);
   const t=162.14-.125*1.08;
   rig.update(t,score(t),false);
   rig.mother.updateMatrixWorld(true);
   const skin=rig.mother.children[0];
   for(const [i,x,y,z] of models.Mother.check){
     const vertex=skin.getVertexPosition(i,new Vector3());
     const error=vertex.distanceTo(new Vector3(x,y,z));
     assert.ok(error<.0002,i+' differs by '+error);
   }
   rig.dispose();
 });
 test('Phoenix123'+lod+' • strike contact, beak ellipse, blink, flight and random access',()=>{
   const models=actors(),rig=phoenixRig(models);
   const bone=k=>rig.mother.getObjectByName(k);
   function beak(t){
     rig.update(t,score(t),false);
     return bone('Skull').localToWorld(new Vector3(0,-.31,1.82));
   }
   const contact=beak(75.85);
   assert.ok(contact.y<beak(75.8).y-.2&&contact.y<beak(75.9).y-.2);
   assert.ok(beak(71.293).x<-.65);
   const ellipse=[77.356,77.567,77.778,77.989,78.2].map(beak);
   assert.ok(ellipse[2].y-ellipse[0].y>2.7&&ellipse[1].x-ellipse[3].x>2);
   assert.ok(ellipse[4].distanceTo(ellipse[0])<.3);
   beak(145.5);
   const lid=bone('Lid1').position.y;
   beak(148);
   assert.ok(bone('Lid1').position.y-lid>.17);
   function pose(t){
     beak(t);
     return [rig.mother,rig.wings].flatMap(o=>o.children[0].skeleton.bones.flatMap(b=>b.quaternion.toArray()));
   }
   const airborne=pose(162.14);
   assert.notDeepEqual(airborne,pose(162.4));
   pose(198.5);
   assert.deepEqual(airborne,pose(162.14));
   assert.deepEqual(contact,beak(75.85));
   rig.dispose();
 });
}

// Spot-check the actual mesh with the two camera postures. A small subset
// of vertices keeps this guard cheap enough to run alongside the full suite.
import { PerspectiveCamera } from './three.js';
import { bodyFrame } from './myth119.js';
import { route,band } from './flight119.js';
test('Phoenix123 • wing roots clear the sightline at release and during the high sweep',()=>{
 const bird=phoenixRig(unpackPhoenix(Uint8Array.from(read('tracks/myboy/phoenix123-lite.bin')).buffer));
 const p=new Vector3(),skin=bird.wings.children[0];
 for(const aspect of [.46,1.77])for(const motion of [0,1]){
   const cam=new PerspectiveCamera(65,aspect,.08,230);
   for(const t of [151.35,151.6,161.9,162.0,162.14,164.7,166,166.8,168.4,170.6,171,172.97,175,177,185,194.4,198.03]){
     const s=score(t);
     bird.update(t,s,!motion);
     bodyFrame(bird.wings,t,aspect,motion);
     bird.wings.updateMatrixWorld(true);
     const [x,y,z,heading,tilt]=route(t);
     cam.position.set(x,y,z);
     cam.rotation.set(tilt*motion*Math.PI/180,-heading*Math.PI/180,0,'YXZ');
     cam.fov=61+Math.max(0,1-aspect)*31+motion*(s.pressure*4+5*band(161,164,166,170,t));
     cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
     for(let i=0;i<skin.geometry.attributes.position.count;i+=3){
       skin.getVertexPosition(i,p).applyMatrix4(skin.matrixWorld);
       assert.ok(p.distanceTo(cam.position)>.8,'camera clearance '+t);
       p.project(cam);
       if(Math.abs(p.y)<.8&&p.z<1)assert.ok(Math.abs(p.x)>.23,'wing encroachment '+t);
     }
   }
 }
 bird.dispose();
});
