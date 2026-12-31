import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beatPhase, nod, vowels } from './acting105.js';
import diction from './diction107.js';
import { PerspectiveCamera } from './three.js';
import { frameCamera } from './route105.js';

test('My Boy • pulse follows every chart beat and leaves breathing space between accents',()=>{
  const {beats}=JSON.parse(readFileSync('tracks/myboy/voyage.rift.json'));
  for(const [k,t] of beats.entries()){
    assert.ok(Math.abs(beatPhase(t)-k)<1e-6);
    if(k%2===0)for(let i=0;i<3;i++)assert.ok(nod(k,i)>nod(k+.5,i));
  }
  assert.notEqual(nod(42,1),nod(42,2));
});

test('My Boy • vocal shapes are independent, bounded and stable on seek',()=>{
  assert.equal(diction.lead.length,8103);
  assert.equal(diction.choir.length,8103);
  const a=vowels(16.42,false);
  let distinct=0;
  for(let f=0;f<=202.56*60;f++){
    const t=f/60;
    const {open,round}=vowels(t,false);
    assert.ok(open>=0&&open<=1&&round>=0&&round<=1);
    if(Math.abs(open-vowels(t,true).open)>.2)distinct++;
  }
  assert.ok(distinct>1000);
  assert.deepEqual(vowels(16.42,false),a);
});

test('My Boy • retain the first portrait and open the later shots in both orientations',()=>{
  for(const aspect of [844/390,390/844]){
    const c=new PerspectiveCamera();
    const span=t=>{
      frameCamera(c,t,aspect,'stable');
      return Math.tan(c.fov*Math.PI/360);
    };
    const close=span(10.65);
    for(const t of [50,54.278,71.3,86.67,140.43,145.55,172.97,198.03])assert.ok(span(t)>close);
  }
});
