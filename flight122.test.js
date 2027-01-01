import test from 'node:test';
import assert from 'node:assert/strict';
import {exercise} from './evo-school.js';
import {names} from './evo.js';
import {target,incoming} from './orbs.js';
import {drawEvolution,flightCue} from './evolution-art.js';

const context = () => new Proxy({
  globalAlpha:1,createRadialGradient:()=>({addColorStop(){}}),
  translate(x,y){assert.ok(Number.isFinite(x+y));},
  rotate(a){assert.ok(Number.isFinite(a));}
},{get:(o,k)=>o[k]??(()=>{})});
for(const name of Object.keys(names))test('Final Battle · '+name+' · approche et visibilité',()=>{
  for(const [w,h] of [[320,680],[390,844],[640,320],[844,390]])for(const quad of [false,true]){
    const notes=exercise(name).map(n=>({...n,quad,lane:0,secondary:n.pair&&n.side===1}));
    const first=notes.filter(n=>!n.index);
    const t=first[0].time;
    const c=context();
    let seen=0;
    drawEvolution(c,w,h,notes,t-.75,{flight(n,now,p){
      assert.deepEqual(p,incoming(w,h,n,now));
      assert.ok(p.p>0 && p.p<1);
      seen++;
    }});
    assert.equal(seen,first.length);
    for(const n of first){
      const p=flightCue(w,h,n,t),end=target(w,h,n,t);
      assert.ok(Math.hypot(p.ball.x-end.x,p.ball.y-end.y)<1e-6);
      for(let now=t-1.42;now<=n.end;now+=.025){
        const {x,y,r,head}=flightCue(w,h,n,now);
        assert.ok(x-r*1.32>=0 && x+r*1.32<=w && y-r*.76>=0);
        assert.ok(y+r*.76<head.y-42);
        assert.ok((x-w/2)*n.side>r*1.32);
      }
    }
  }
});
