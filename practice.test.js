import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lesson,Practice,path,pose,drills,mirrorable,wake,flightWake} from './practice.js';
const tracks=['boss1','attraction2','finalbattle','roboticdancebattle','myboy'];
for(const id of tracks){
 const {beats,audio}=JSON.parse(readFileSync('tracks/'+id+'/voyage.rift.json'));
 for(const fps of [30,60,120])test('Tunnel • '+id+' • '+fps+' Hz',()=>{
  const {notes,duration,start}=lesson(beats,'all');
  assert.ok(start+duration<audio.duration);
  const sim=new Practice(notes,()=>{});
  const w=fps===60?844:390,h=fps===60?390:844;
  let previous=-1;
  for(let i=0;i<duration*fps;i++){
    const t=i/fps;
    for(const n of notes){
      if(n.time>t||n.done)continue;
      if(n.time>previous){
        assert.ok(beats.some(b=>Math.abs(b-start-n.time)<1e-6));
        assert.ok(!sim.active.has(n.side));
        const a=pose(n,w,h,n.time);
        sim.down(n.side,a.x,a.y,t,w,h);
      }
      const p=path(n,w,h,Math.min(1,(t-n.time)/(n.end-n.time||1)));
      sim.move(n.side,p.x,p.y-(n.kind==='cut'?42:0),t);
    }
    sim.tick(t);previous=t;
  }
  assert.deepEqual(notes.filter(n=>!n.hit).map(n=>n.key),[]);
  assert.equal(sim.active.size,0);
 });
}
const beats=Array.from({length:200},(_,i)=>i*.46);
test('Tunnel • only three mirrors, no compulsory second touch in solo',()=>{
 for(const key in drills){
  const pair=lesson(beats,key,true),solo=lesson(beats,key,false);
  assert.equal(pair.notes.length,solo.notes.length*(mirrorable.includes(key)?2:1));
 }
});
test('Tunnel • early lift, wrong swipe and stationary slide fail, orange accepts arbitrary motion',()=>{
 for(const key of ['green','violet','slice','orange']){
  const n=lesson(beats,key).notes[0],s=new Practice([n],()=>{});
  s.down(12,65,500,n.time,390,844);
  if(key==='violet')s.up(12,n.time+.1);
  if(key==='slice')s.move(12,65,580,n.time+.02);
  s.tick(n.end+.4);
  assert.equal(n.hit,key==='orange');
 }
});
test('Sillage • rejoint le doigt, se résorbe au fil de la tenue et disparaît à la fin',()=>{
 for(const key of [...mirrorable,'relay','hold']){
  const n=lesson(beats,key).notes[0];
  const s=new Practice([n],()=>{}),w=390,h=844;
  const flying=wake(n,w,h,n.time-1.4);
  assert.ok(flying.at(-1).y<flying[0].y);
  s.down(4,86,581,n.time,w,h);
  let length=Infinity;
  for(let i=0;i<60;i++){
    const t=n.time+(n.end-n.time)*i/60;
    const p=path(n,w,h,i/60);
    s.move(4,p.x+2,p.y-1,t);
    const pts=wake(n,w,h,t);
    assert.ok(Math.hypot(pts[0].x-n.x,pts[0].y-n.y)<1e-6);
    const span=n.kind==='green'?Math.abs(pts.at(-1).x-n.x):Math.abs(pts.at(-1).y-n.y);
    assert.ok(span<length);
    length=span;
  }
  assert.deepEqual(wake(n,w,h,n.end),[]);
 }
});
test('Entraînement • laisser le temps de changer de pouce',()=>{
 for(const id of tracks){
  const {beats}=JSON.parse(readFileSync('tracks/'+id+'/voyage.rift.json'));
  for(const n of lesson(beats,'all').notes){
    if(n.prev)assert.ok(n.time-n.prev.time>.78);
    if(n.kind==='green')assert.ok(n.end-n.time>2.6);
  }
 }
});
test('Sillage • origine réelle, contact continu et propagation du geste',()=>{
 for(const [w,h] of [[390,844],[844,390]])for(const side of [-1,1])for(const kind of ['green','orange','violet']){
   const n={kind,side,time:2,end:6,approach:1.6};
   const source=pose(n,w,h,0);
   for(const t of [.6,1.5,1.99,2]){
     const curve=flightWake(n,w,h,t),head=pose(n,w,h,t);
     assert.deepEqual(curve[0],{x:head.x,y:head.y});
     assert.ok(Math.hypot(curve.at(-1).x-source.x,curve.at(-1).y-source.y)<1e-6);
   }
   const {x,y}=pose(n,w,h,2);
   Object.assign(n,{id:0,x,y,trail:[{x,y,t:2}]});
   const before=flightWake(n,w,h,2.1);
   n.x+=40;
   const after=flightWake(n,w,h,2.1);
   assert.equal(after[0].x,x+40);
   assert.ok(Math.abs(after[15].x-before[15].x)<20);
   assert.deepEqual(flightWake(n,w,h,6),[]);
 }
});
