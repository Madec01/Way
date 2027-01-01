import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Session,target} from './orbs.js';
import {instrumentalArrangement} from './boss1.js';
import {cardinalFlows} from './final-flows.js';
import {arrangeSilk} from './sillage130.js';
import {path} from './practice.js';

const read=name=>JSON.parse(readFileSync('tracks/finalbattle/'+name+'.json'));
const world=read('voyage.rift'),book=read('voices');
for (const mode of ['accessible','normal','expert','rift','voyage']){
 test('Final Battle Drop • Évolution '+mode,()=>{
  const level=instrumentalArrangement(world,book,mode);
  for(const hand of ['quad',0,1,-1,'solo']){
    const score=hand==='solo'?level.soloNotes:level.notes;
    const before=JSON.stringify(score);
    const game=new Session(score,()=>{},level.difficulty,hand==='solo',null,hand==='solo'?0:hand);
    cardinalFlows(game.notes);
    const timing=n=>[n.time,n.end,n.kind,n.side];
    const original=game.notes.map(timing);
    arrangeSilk(game.notes);
    assert.deepEqual(game.notes.map(timing),original);
    assert.equal(JSON.stringify(score),before);
    const flows=game.notes.filter(n=>n.sillage);
    assert.equal(flows.length,game.notes.filter(n=>n.kind==='flow').length);
    assert.equal(new Set(flows.map(n=>n.sillage)).size,3);
    for(const n of flows){
      for(const [w,h] of [[390,844],[800,360]]){
        for(const u of [0,.5,1]){
          const p=target(w,h,n,n.time+(n.end-n.time)*u);
          const q=path({kind:n.sillage,side:n.side},w,h,u);
          assert.ok(Math.hypot(p.x-q.x,p.y-q.y)<.001);
        }
      }
      const {x,y,r}=target(390,844,n,n.time);
      assert.equal(game.press(n.side,n.time,n.side,x,y,r,{width:390,height:844}),n);
      for(let j=1;j<=60;j++){
        const t=n.time+(n.end-n.time)*j/60,p=target(390,844,n,t);
        game.move(n.side,t,n.sillage==='orange'?195+140*Math.sin(j/8):p.x,p.y);
      }
      game.release(n.side,n.end);
      assert.ok(n.value>0,n.sillage+' '+n.time);
    }
  }
 });
}
