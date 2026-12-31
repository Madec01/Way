import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createScore, impacts, MY_BOY_SHA} from './score100.js';

const asset=name=>readFileSync(new URL('./tracks/myboy/'+name,import.meta.url));
const data=JSON.parse(asset('sync.json'));
const score=createScore(data);

test('My Boy • exact master, aligned conducting guide and cue boundaries',()=>{
  const master=asset('music.mp3');
  assert.equal(master.length,4763536);
  assert.equal(createHash('sha256').update(master).digest('hex'),MY_BOY_SHA);
  assert.equal(data.format,'rift-myboy-visual-v2');
  assert.equal(data.cues.length,37);
  assert.equal(data.envelopes.frames.length,8103);
  assert.equal(Object.values(data.midi).flat().length,7001);
  assert.throws(()=>createScore({...data,alignment:{alreadyApplied:false}}));
  for (const cue of data.cues) assert.equal(score(cue.tMs/1000).cue,cue);
  assert.deepEqual([0,32.71,65.08,97.47,140.43,162.14,189.13].map(t=>score(t).act),[1,2,3,4,5,6,7]);
  assert.deepEqual(score(-1),score(0));
  assert.deepEqual(score(203),score(202.56));
});

test('My Boy • chord and kick are one accent on all four contacts, even after seeking',()=>{
  const targets=[];
  for(const ms of impacts) {
    assert.ok(data.midi.Guitar.some(([start])=>Math.abs(start-ms)<10));
    assert.ok(data.midi.Drums.some(([start,,pitch])=>pitch===36 && Math.abs(start-ms)<10));
    assert.equal(score.accents.filter(e=>Math.abs(e.ms-ms)<200).length,1);
    const contact=score(ms/1000);
    assert.equal(contact.hit,0);
    assert.equal(contact.force,1);
    assert.ok(contact.kick>.65);
    for(const delta of [-175,-1,0,1,80,200]) {
      const t=(ms+delta)/1000;
      assert.ok(Math.abs(score(t).hit-delta/1000)<1e-8);
      targets.push(t);
    }
  }
  for(const fps of [30,60,120]) {
    const continuous=createScore(data);
    let frame=0;
    for(const t of targets) {
      while(frame/fps<t) continuous(frame++/fps);
      assert.deepEqual(continuous(t),score(t));
    }
    for(const t of targets.toReversed()) assert.deepEqual(continuous(t),score(t));
  }
});

test('My Boy • isolated mouth controls, torso restraint and normalized visual tracks',()=>{
  assert.equal(score(8).lead,0);
  assert.ok(score(10.65).lead>.25);
  assert.equal(score(15.915).lead,0);
  assert.ok(score(16.03).lead>.25);
  assert.equal(score(16.21).lead,0);
  assert.ok(score(16.4).lead>.25);
  assert.equal(score(145.5).back,0);
  assert.ok(score(130).solo);
  assert.ok(score.accents.every(a=>a.ms<=119040 || a.ms>=151350));
  const channels='lead back guitar fine bass pressure kick snare hat keys synth strings air force'.split(' ');
  for(let i=0;i<8103;i++) {
    const s=score(i/40);
    for(const k of channels) assert.ok(s[k]>=0 && s[k]<=1,k);
  }
});

test('My Boy • held guitar remains audible over strums, six stage closures, single collective whip',()=>{
  assert.equal(score(122).pitch,71);
  assert.equal(score(125).pitch,72);
  for(const t of [15.915,16.210,26.730,27.075,145.395,145.715]){
    assert.equal(score(t).lead,0);
    assert.ok(score(t+.12).lead>.06);
  }
  assert.equal(score.accents.filter(({ms})=>Math.abs(ms-183750)<330).length,1);
  assert.ok(Math.abs(score(183.75).hit-.05)<1e-6);
});
