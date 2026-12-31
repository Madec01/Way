import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from './three.js';
import {GLTFLoader} from './vendor/three169/GLTFLoader.js';
import {loadTrio} from './singers112.js';

for(const lite of [true,false])test('My Boy • '+(lite?'Lite':'HD')+' • absolute poses, entries, expressions and reduced motion',async()=>{
 const loader=new GLTFLoader(),files=[];
 const trio=await loadTrio(T,{async loadAsync(url){
  files.push(url);
  const bytes=await readFile(new URL(url));
  const result=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
  assert.deepEqual(result.animations.map(a=>a.name),['MyBoy']);
  assert.equal(result.animations[0].tracks.length,178);
  assert.ok(result.animations[0].tracks.some(t=>t.name==='root.position'));
  return result;
 }},new URL('./tracks/myboy/models/',import.meta.url),lite);
 assert.equal(files.length,3);
 assert.ok(files.every(f=>f.endsWith('-Lite.glb')===lite));
 const pose=(t,mode)=>{
  trio.update(t,mode);
  return trio.actors.map(actor=>{
   let bones=0,hair=0,expressions=[];
   const rotations=[];
   actor.traverse(o=>{
    if(o.isBone){
     bones++;
     if(o.name.startsWith('Hair'))hair++;
     rotations.push(...o.quaternion.toArray());
    }
    if(o.morphTargetInfluences)expressions.push(...o.morphTargetInfluences);
   });
   assert.equal(hair,128);assert.equal(bones,203);assert.equal(expressions.length,4);
   assert.ok([...rotations,...expressions].every(Number.isFinite));
   return {rotations,expressions,hips:actor.getObjectByName('root').position.toArray()};
  });
 };
 const rest=pose(10),live=pose(101);
 for(const [mode,weight] of [['soft',.56],['off',.24]]){
  const reduced=pose(101,mode);
  for(let i=0;i<3;i++){
   const quiet=new T.Vector3().fromArray(rest[i].hips);
   const full=new T.Vector3().fromArray(live[i].hips);
   assert.ok(quiet.distanceTo(full)>.001);
   assert.ok(quiet.lerp(full,weight).distanceTo(new T.Vector3().fromArray(reduced[i].hips))<1e-6);
  }
  assert.deepEqual(reduced,pose(101,mode));
 }
 const first=pose(12);
 trio.actors[1].visible=false;
 const next=pose(33.2);
 assert.deepEqual(first[1],next[1]);assert.notDeepEqual(first[0],next[0]);
 trio.actors[1].visible=true;
 for(const t of [32.71,75.85,86.64,94.73,97.42,99,102,105,108.21,111,162.14,198,202.56]){
  const normal=pose(t);
  assert.deepEqual(pose(t),normal);
  pose(10);assert.deepEqual(pose(t),normal);
  const soft=pose(t,'off');
  assert.deepEqual(pose(t,'off'),soft);
  assert.deepEqual(soft[0].expressions,normal[0].expressions);
  assert.notDeepEqual(soft[0].rotations,normal[0].rotations);
  assert.deepEqual(pose(t),normal);
 }
 const parent=new T.Group();parent.add(...trio.actors);trio.dispose();assert.equal(parent.children.length,0);
});
