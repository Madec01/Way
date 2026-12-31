import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createDivas } from './divas100.js';
import { createScore, impacts } from './score100.js';

const score=createScore(JSON.parse(await readFile('tracks/myboy/sync.json','utf8')));
for(const lite of [false,true])test('Caldeira • articulated '+(lite?'mobile':'full')+' chorus, impact, inertial whip, seek',async context=>{
  context.mock.method(globalThis,'fetch',async path=>new Response(await readFile(path)));
  const rig=await createDivas(lite);
  context.after(()=>rig.dispose());
  assert.equal(rig.actors.length,3);
  const bodies=rig.actors.map(group=>group.children[0]);
  for(const body of bodies){
    assert.ok(body.isSkinnedMesh);
    const fiber = body.geometry.attributes.fiber;
    let portrait = 0, hair = 0;
    for(let i=0;i<fiber.count;i++){
      if(fiber.getZ(i)===-1){
        portrait++;
        assert.ok(fiber.getX(i)>=0 && fiber.getX(i)<=1 && fiber.getY(i)>=0 && fiber.getY(i)<=1);
      }else if(fiber.getZ(i)>0){
        hair++;
        assert.ok(fiber.getX(i)>=0 && fiber.getX(i)<=1 && fiber.getY(i)>=0 && fiber.getY(i)<=1);
        if(body.geometry.attributes.position.getY(i)>9.04){
          const {skinIndex,skinWeight}=body.geometry.attributes;
          assert.equal(body.skeleton.bones[skinIndex.getX(i)].name,'head');
          assert.equal(skinWeight.getX(i),1);
        }
      }
    }
    assert.ok(portrait>1000 && hair>1000);
    assert.equal(body.skeleton.bones.filter(b=>b.name.startsWith('veil')).length,60);
    const geo=body.geometry, {position,skinWeight,skinIndex}=geo.attributes;
    assert.ok(geo.index.count/3 < (lite?19000:46000));
    for(let i=0;i<position.count;i++){
      assert.ok(skinIndex.getX(i)<body.skeleton.bones.length && skinIndex.getY(i)<body.skeleton.bones.length);
      assert.ok(Math.abs(skinWeight.getX(i)+skinWeight.getY(i)-1)<1e-6);
    }
    for(const i of geo.index.array)assert.ok(i<position.count);
  }
  // The actual portrait geometry, not a detached gaze marker, has to move.
  for(const body of bodies){
    const {position, fiber}=body.geometry.attributes;
    const [lid, expression]=body.geometry.morphAttributes.position.slice(-2);
    let lids=0, brows=0, corners=0;
    for(let i=0;i<position.count;i++){
      if(fiber.getZ(i)!==-1){
        assert.equal(lid.getY(i),0);
        assert.equal(expression.getX(i),0);
      }else{
        if(Math.abs(lid.getY(i))>.008) lids++;
        if(position.getY(i)>8.55 && expression.getY(i)>.025) brows++;
        if(position.getY(i)<8 && Math.abs(expression.getX(i))>.018) corners++;
      }
    }
    assert.ok(lids>6 && brows>6 && corners>6);
  }
  const motion=t=>{
    rig.update(t,score(t));
    return bodies.map(body=>body.skeleton.bones.map(b=>[...b.position,...b.quaternion,...b.scale]));
  };
  const bend=(body,name)=>body.skeleton.getBoneByName(name).rotation.x;
  for(const ms of impacts){
    const t=ms/1000;
    motion(t-.14);
    assert.ok(bend(bodies[0],'head')<0);
    const contact=motion(t);
    const cast=ms===32710?bodies.slice(0,1):bodies;
    for(const body of cast){
      assert.ok(bend(body,'head')>.3);
      assert.ok(bend(body,'sternum')>.12);
      assert.ok(bend(body,'veil00')<.25);
    }
    motion(t+.176);
    for(const body of cast)assert.ok(bend(body,'veil00')>.85);
    motion(198);
    assert.deepEqual(motion(t),contact);
  }
  const face=bodies[0].morphTargetInfluences;
  motion(16);
  assert.ok(face.at(-1)>.25 && face.at(-2)<.1);
  motion(16.21);
  assert.equal(face.at(-1),0);
  motion(17.92);
  assert.ok(face.at(-2)>.98);
  const eyelids=face.slice();
  motion(75.85);
  motion(17.92);
  assert.deepEqual(face,eyelids);
  // A soft response travels along the chain instead of locking every
  // strand to the same phase throughout the impact.
  motion(76.01);
  const hair=bodies[0];
  assert.ok(Math.abs(bend(hair,'veil00')-bend(hair,'veil04'))>.4);
  assert.ok(Math.abs(bend(hair,'veil60')-bend(hair,'veil80'))>.015);
  motion(143);
  assert.ok(bend(bodies[0],"jaw")>.12);
  assert.equal(bend(bodies[1],"jaw"),0);
  assert.equal(bend(bodies[2],"jaw"),0);
  motion(38);
  assert.equal(bodies[0].morphTargetInfluences[1],1);
  motion(198.1);
  assert.equal(bodies[0].morphTargetInfluences[1],0);
  assert.ok(bodies[0].skeleton.getBoneByName('gaze').scale.y<.01);
});
