import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { instrumentalArrangement } from './boss1.js';
import { Session,target } from './orbs.js';
import { fitThumbs } from './boss-pulse.js';
import { arrangeFinal } from './final-flows.js';
const get=name=>JSON.parse(readFileSync(new URL('./tracks/finalbattle/'+name+'.json',import.meta.url)));
const level=get('voyage.rift'), book=get('voices');
for(const difficulty of ['accessible','normal','expert','rift','voyage']){
 const c=instrumentalArrangement(level,book,difficulty);
 for(const hand of [0,'quad',-1,1,'solo']) test('Final Battle Drop · '+difficulty+' · '+hand,()=>{
  const solo=hand==='solo'||Math.abs(hand)===1;
  const s=new Session(solo?c.soloNotes:c.notes,undefined,difficulty,solo,null,hand==='solo'?0:hand);
  fitThumbs(s.notes,.87);
  const old=s.notes.map(n=>[n.time,n.end,n.kind,n.side]);
  arrangeFinal(s.notes);
  assert.deepEqual(s.notes.map(n=>[n.time,n.end,n.kind,n.side]),old);
  const figures=s.notes.filter(n=>n.figure);
  assert.ok(figures.some(n=>n.figure==='orbit'));
  assert.equal(figures.filter(n=>n.figure==='fusion').length,solo||difficulty==='accessible'?0:2);
  for(const n of figures){
   for(const [w,h] of [[390,844],[844,390],[320,568]]){
    for(let i=0;i<=40;i++){
     const {x,y}=target(w,h,n,n.time+(n.end-n.time)*i/40);
     assert.ok((x-w/2)*n.side>0 && x>0 && x<w && y>h*.4 && y<h*.9);
    }
   }
  }
  for(const n of s.notes)if(!n.figure)n.done=true;
  const w=390,h=844;
  for(const n of figures){
   const p=target(w,h,n,n.time);
   assert.equal(s.press(n.side,n.time,n.side,p.x,p.y,p.r,{width:w,height:h})?.time,n.time);
   for(let i=1;i<=Math.ceil((n.end-n.time)*30);i++){
    const t=Math.min(n.end,n.time+i/30),q=target(w,h,n,t);
    s.move(n.side,t,q.x,q.y);
   }
   s.release(n.side,n.end);
   assert.equal(n.value,1,n.figure+' '+n.time);
  }
  if(!solo && difficulty!=='accessible') assert.ok(figures.some(n=>n.merged));
 });
}
test('Fusion nécessite deux mouvements indépendants et Orbit ne se valide pas à l’arrêt',()=>{
 const c=instrumentalArrangement(level,book,'normal');
 const s=new Session(c.notes);
 fitThumbs(s.notes,.87);
 arrangeFinal(s.notes);
 for(const figure of ['orbit','fusion']){
  const n=s.notes.find(a=>a.figure===figure);
  const p=target(390,844,n,n.time);
  s.press(n.side,n.time,1,p.x,p.y,p.r,{width:390,height:844});
  if(figure==='fusion') for(let i=1;i<=200;i++){
    const t=n.time+(n.end-n.time)*i/200,q=target(390,844,n,t);
    s.move(1,t,q.x,q.y);
  }
  s.release(1,n.end);
  assert.equal(!!n.merged,false);
  assert.equal(n.value,figure==='orbit'?0:1);
 }
});
test('Pulse · chaque accent correspond à une attaque MIDI recalée sur le master',()=>{
 const c=instrumentalArrangement(level,book,'normal');
 const s=new Session(c.notes);
 arrangeFinal(s.notes);
 const {sources}=get('instruments');
 let count=0;
 for(const n of s.notes.filter(a=>a.figure==='pulse')){
   const src=sources.find(a=>a.id===n.source);
   for(const at of n.accents){
     assert.ok(src.events.some(e=>Math.abs(e.time+src.offset-at)<.0001));
     count++;
   }
 }
 assert.equal(count,24);
});
