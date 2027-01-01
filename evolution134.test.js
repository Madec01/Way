import {incoming} from './orbs.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Evolution,scores,railClip,scoreFor} from './evolution134.js';
import {targetX} from './rails128.js';
import {path} from './practice.js';
for(const id of Object.keys(scores)){
 const read=f=>JSON.parse(readFileSync('tracks/'+id+'/'+f+'.json'));
 const level={...read('voyage.rift'),accents:read('voices').charts.rift.notes,evolutionSource:read('voices').charts.normal.notes};
 const snapshot=JSON.stringify(level);
 test(id+' • gestes, provenance et occupation des mains',()=>{
   const {notes,sections}=scoreFor(level);
   assert.deepEqual(new Set(notes.map(n=>n.kind)),new Set(['tap','cut','hold','violet','green','orange']));
   assert.deepEqual(new Set(sections.map(n=>n.key)),new Set(['mirror','parallel','dialog','independent']));
   for(const [i,p] of sections.entries()){
     assert.ok(p.end<level.audio.duration&&p.preview>(sections[i-1]?.end??0));
     assert.ok(p.pulses.length,p.voice+" "+p.start);
     assert.equal(p.start,scores[id].rails[i][0]);
     for(let j=-4;j<p.grid.total;j++){
       assert.ok(p.grid.at(j+1)>p.grid.at(j));
       assert.ok(Math.abs(p.grid.beat(p.grid.at(j))-j)<1e-6);
     }
     const clip=railClip(level,String(i));
     assert.equal(clip.start,p.preview);
     assert.ok(notes.every(n=>n.end<p.preview||n.time>p.end));
   }
   for(const side of [-1,1]){
     let end=-1;
     for(const n of notes.filter(n=>n.side===side)){
       assert.ok(n.time>=end);
       const receives=level.evolutionSource.filter(a=>a.duet==='receive');
       const swapped=receives.some(a=>n.time>=a.time&&n.time<a.end);
       const original=level.evolutionSource.find(a=>a.time===n.time&&a.side===(swapped?-side:side));
       const tail=original.duet==='pass'?receives.find(a=>a.time===original.end):null;
       assert.equal(n.end,(tail??original).end);
       end=n.end;
     }
   }
 });
 test(id+' • projection Classique et scène animée',()=>{
   const g=new Evolution(level,390,844,()=>{});
   for(const p of g.sections){
     for(const t of [p.preview,p.start-.18,p.start,p.start+.4,p.end-.1]){
       g.tick(t);
       const notes=g.visible(t);
       assert.equal(notes.length,2);
       for(const n of notes)assert.ok(Object.values(incoming(390,844,n,t)).every(Number.isFinite));
       assert.ok(Object.values(g.world(t)).every(Number.isFinite));
     }
   }
   for(const n of g.heads)assert.ok(['tap','cut','hold','flow'].includes(n.kind));
 });
 for(const fps of [30,60,120])test(id+' • Duo '+fps+' Hz',()=>{
   const [w,h]=fps===60?[844,390]:[390,844];
   const g=new Evolution(level,w,h,()=>{}),events=[];
   let expected=g.notes.length;
   for(const n of g.notes){
     const {x,y}=path(n,w,h,0);
     events.push(['down',n.side,x,y,n.time]);
     if(n.kind==='cut')events.push(['move',n.side,x,y-46,n.time+.06]);
     for(let i=1;i/fps<n.end-n.time;i++){
       const p=path(n,w,h,i/fps/(n.end-n.time));
       events.push(['move',n.side,p.x,p.y,n.time+i/fps]);
     }
     events.push(['up',n.side,x,y,n.end+.075]);
   }
   for(const p of g.sections){
     expected+=p.grid.total/2;
     for(let i=0;i<2;i++){
       for(let j=0;j/fps<p.end-p.start;j++){
         const t=p.start+j/fps;
         events.push([j?'move':'down',i,targetX(p.key,i,p.grid.beat(t),w,h),h*.72,t]);
       }
       events.push(['up',i,0,0,p.end+.03]);
     }
   }
   for(const e of events.sort((a,b)=>a[4]-b[4])){
     g.input(...e);
     assert.ok(Object.values(g.camera(e[4])).every(Number.isFinite));
   }
   g.tick(level.audio.duration);
   assert.equal(g.results.length,expected);
   assert.deepEqual(g.results.filter(n=>!n.value),[]);
   assert.equal(JSON.stringify(level),snapshot);
 });
}
