import {test} from 'node:test';
import assert from 'node:assert/strict';
import {exercise} from './evo-school.js';
import {names,evoTarget} from './evo.js';
import {drawEvolution,evolutionHint,worldResponse} from './evolution-art.js';
import {ribbonAngle,ribbonCues} from './barrel.js';

test('La faille charge les gonds et ne lance pas un second tonneau',()=>{
  const notes=exercise('breach').map((n,i)=>({...n,down:n.time,secondary:!!i}));
  assert.equal(ribbonAngle(notes,3),0);
  assert.deepEqual(ribbonCues(notes,[{type:'drop',time:4}]),[{type:'drop',time:4}]);
  assert.ok(worldResponse(notes,3.8,[]).pull>worldResponse(notes,2,[]).pull);
  const hits=[{time:4.12,note:notes[0],hit:true}];
  const played=worldResponse(notes,4.32,hits),failed=worldResponse(notes,4.32,[]);
  assert.equal(played.open,failed.open);
  assert.ok(played.accent>0&&played.light>failed.light);
  assert.equal(worldResponse(notes,4.32,hits,true).open,0);
  const impact=[{...hits[0],note:exercise('impact')[0]}];
  assert.ok(worldResponse([],4.24,impact).accent>0);
  assert.equal(worldResponse([],4.42,impact),undefined);
  assert.ok(worldResponse(notes,4.42,hits).accent>0);
  assert.deepEqual([2,3,3.88].map(t=>evolutionHint(notes[0],t)),['RAPPROCHE','MAINTIENS','DÉCHIRE']);
});

test('Les douze figures tracent des cibles finies à la position de jugement dans les deux orientations',()=>{
  let circles=[];
  const c=new Proxy({globalAlpha:1,createRadialGradient:()=>({addColorStop(){}}),
    arc(x,y,r){circles.push([x,y]);assert.ok(r>=0&&Number.isFinite(x+y+r))},
    translate(x,y){circles.push([x,y]);assert.ok(Number.isFinite(x+y))},
    lineTo(x,y){assert.ok(Number.isFinite(x+y))}},
    {get(o,k){return o[k]??(()=>{})}});
  for(const name of Object.keys(names))for(const span of [.63,.87,1.04]){
    const notes=exercise(name,span);
    if(notes[0].pair)notes[1].secondary=true;
    for(const [w,h] of [[320,690],[740,360]]){
      circles=[];
      drawEvolution(c,w,h,notes,1.8);
      for(const n of notes){
        if(n.time>1.8)continue;
        const p=evoTarget(w,h,n,1.8);
        assert.ok(circles.some(([x,y])=>Math.hypot(x-p.x,y-p.y)<.01),name);
      }
    }
  }
});
