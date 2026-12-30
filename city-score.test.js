import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cityScore, strokes } from './city-score.js';

const read = file=>JSON.parse(readFileSync('tracks/boss1/'+file+'.json'));
const score = read('city-motion');
const at = t=>cityScore(score,t);

test('City • V75 master and isolated signals, independent bridge and vocal sections',()=>{
  const { audio } = read('normal.rift');
  assert.equal(score.master,audio.sha256);
  assert.equal(score.master,read('orchestra').master);
  assert.equal(score.duration,audio.duration);
  for (const encoded of Object.values(score.channels)) {
    assert.equal(atob(encoded).length,Math.ceil(score.duration*score.hz));
  }
  assert.ok(at(55).keyboard>.3 && at(55).strings>.3 && at(55).voice===0);
  assert.ok(at(61).deploy>.7 && at(61).pitch>.6);
  assert.deepEqual([at(55).answer,at(61).answer,at(68).answer],[0,1,0]);
  assert.ok(at(113).voice>.4 && at(113).keyboard===0 && at(113).synth===0);
  assert.ok(at(125).synth>.4 && at(125).voice>.4);
  const mute = cityScore(score,55,[1,1,0,0,0,0]);
  for (const channel of ['strings','keyboard','voice','synth','deploy']) assert.equal(mute[channel],0);
});

test('City • phrases and both drops coincide with authored arm poses',()=>{
  assert.equal(at(0).wake,0);
  assert.equal(at(50).wake,0);
  assert.equal(at(98).wake,1);
  for (const t of strokes) {
    assert.equal(at(t).conduct,.8);
    assert.ok(at(t-.2).conduct<.8 && at(t+.2).conduct>.8);
    assert.equal(at(t+.69).conduct,0);
  }
  const drops=read('normal.rift').fx.filter(f=>f.type==='drop');
  assert.equal(drops.length,2);
  for (const {time} of drops) {
    assert.equal(at(time).conduct,.8);
    assert.equal(at(time).reveal,1);
    assert.ok(at(time-.7).reveal<1);
  }
});

test('City • seek, pause and 30/60/120 Hz sampling preserve every joint phase',()=>{
  const stamps = [22.49,55,61,72,92.5832,111.0724,122.15,128.353];
  const poses = stamps.map(at);
  for(const fps of [30,60,120]){
    let last=at(0);
    for(let i=1;i<score.duration*fps;i++){
      const pose=at(i/fps);
      assert.ok(Object.values(pose).every(x=>x>=0 && x<=1));
      assert.ok((pose.spin-last.spin+1)%1<.273/fps);
      last=pose;
    }
    for(let i=stamps.length-1;i>=0;i--){
      assert.deepEqual(at(stamps[i]),poses[i]);
      assert.deepEqual(cityScore({...score},stamps[i]),poses[i]);
    }
  }
});
