import test from 'node:test';
import assert from 'node:assert/strict';
import { evolve } from './evolution-score.js';
import { scores } from './evolution-data.js';
import { names } from './evo.js';
import { target } from './orbs.js';
import { makeSession,variants } from './offline/evolution-matrix.js';

test('Evolution • catalogue complet, relais protégés, durées et occupation des pouces',()=>{
  let count=0;
  const seen=new Set();
  for(const options of variants()){
    const report=[];
    const {notes}=makeSession({...options,report});
    count++;
    assert.ok(report.length && report.every(row=>!row.skip));
    const groups = new Set(),last=new Map();
    for(const n of notes){
      assert.ok(n.time>=options.start);
      assert.ok(n.time-(last.get(n.side)??-1)>=.12);
      last.set(n.side,n.end);
      if(Number(options.hand))assert.equal(n.side,options.hand);
      if(!n.evo)continue;
      if(options.solo && n.kind==='flow')assert.ok(!n.pair);
      if(n.pair)assert.equal(notes.filter(o=>o.group===n.group && o.side!==n.side && o.pair && o.end===n.end && o.time===n.time).length,1);
      if(n.evo==='breach')groups.add(n.group);
      if(options.difficulty==='accessible')assert.ok(['flowPulse','pulse','impact','charge','free','breach'].includes(n.evo));
      if(['normal','voyage'].includes(options.difficulty))assert.ok(!['vibrato','wave'].includes(n.evo));
      const cue=scores[options.track][Number(n.group.split(':')[1])];
      assert.equal(cue.evo,n.evo);
      assert.ok(cue.reason.length);
      assert.equal(cue.attacks[n.index??0][0],n.time);
      if(n.end>n.time)assert.equal(cue.attacks.at(-1)[0],n.drop??n.end);
      if(n.marks)assert.deepEqual(n.marks,cue.attacks.slice(1).map(a=>a[0]));
      seen.add(n.evo);
    }
    assert.ok(groups.size<=2);
    assert.ok(notes.some(n=>!n.evo));
  }
  assert.equal(count,300);
  assert.deepEqual(seen,new Set(Object.keys(names)));
});

test('Evolution • géométrie des deux orientations et des trois portées',()=>{
  const checked=new Set();
  for(const options of variants()){
    if(options.short || options.difficulty!=='rift' || options.hand==='quad')continue;
    const {notes}=makeSession(options);
    for(const n of notes.filter(n=>n.evo)){
      const key=[n.group,n.side,n.index,n.turns].join('/');
      if(checked.has(key))continue;
      checked.add(key);
      for(const span of [.63,.87,1.04]){
        n.thumb=span;
        for(const [w,h] of [[320,690],[840,360]]){
          const count=Math.ceil((n.end-n.time)*30);
          for(let i=0;i<=count;i++){
            const t=n.time+(n.end-n.time)*i/(count||1);
            const {x,y}=target(w,h,n,t), margin=.07*Math.min(w,h);
            assert.ok(x>=margin && x<=w-margin && y>=margin && y<=h-margin);
            assert.ok(n.side*(x-w/2)>=margin);
          }
        }
      }
    }
  }
});

test('Evolution • aucun partage mutable, phrase indivisible et priorité au relais',()=>{
  const opts={track:'finalbattle',difficulty:'normal'};
  const n={time:1,end:1.75,kind:'flow',side:-1,path:[{time:1,x:.5,y:.5}],ribbonAccents:[.3]};
  const a=evolve([n],opts),b=evolve([n],opts);
  assert.deepEqual(a,b);
  a[0].path[0].x=0;
  assert.equal(n.path[0].x,.5);
  assert.notEqual(a[0].ribbonAccents,n.ribbonAccents);
  const clipped=evolve([n],{...opts,start:62,end:80});
  assert.ok(clipped.some(m=>m.evo==='magnetic'));
  assert.ok(!clipped.some(m=>['breach','flowPulse'].includes(m.evo)));
  const relay={time:61,end:62,side:-1,duet:'pass',kind:'flow'};
  const guarded=evolve([relay],opts);
  assert.ok(guarded.some(m=>m.duet==='pass'));
  assert.ok(!guarded.some(m=>m.drop===63.658));
});
