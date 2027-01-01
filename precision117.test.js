import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { outputTime } from './sync.js';
import { Session, target } from './orbs.js';

test('La frappe au bord de la cible reste sur la note musicale malgré le chevauchement', () => {
  for (const [track, hand, time, delta, angle] of [
    ['boss1', 1, 88.935, 0, 7],
    ['attraction2', 1, 59.75032, -.03, 6],
    ['myboy', 'quad', 130.356, .03, 6],
    ['finalbattle', 'quad', 186.304, .03, 6],
    ['roboticdancebattle', 1, 3.982, .03, 5],
  ]) {
    const { notes } = JSON.parse(readFileSync(new URL('./tracks/' + track + '/voyage.rift.json', import.meta.url)));
    const s = new Session(notes, undefined, 'normal', false, null, hand);
    const n = s.notes.find(a => a.time === time && a.kind === 'tap');
    for (const a of s.notes) if (a.time < time) a.done = true;
    const {x,y,r} = target(844,390,n,time);
    const t = time + delta;
    const hit = s.press(n.side,t,1,x+1.1*r*Math.cos(angle*Math.PI/4),y+1.1*r*Math.sin(angle*Math.PI/4),
      r,{width:844,height:390},t-.065);
    assert.equal(hit?.time,time,track);
    assert.equal(hit.value,1);
  }
});

for (const fps of [30,60,120]) test('Horloge de sortie et contacts différés à '+fps+' Hz',()=>{
  let t = 0, jitter = 0;
  const audio = {
    state:'running', outputLatency:.18,
    get currentTime(){ return t + .18; },
    getOutputTimestamp(){ return {contextTime:t+jitter,performanceTime:1000+t*1000}; },
  };
  let last = -1;
  for(let i=0;i<fps*5;i++){
    t = i/fps;
    const now = 1000+t*1000;
    jitter = i===0 ? 0 : i===fps ? -.14 : i%2 ? .027 : -.027;
    const frame = outputTime(audio,now,now);
    assert.ok(frame>last);
    last = frame;
    assert.ok(Math.abs(frame-t)<.006);
    assert.ok(Math.abs(outputTime(audio,now-83,now)-(frame-.083))<1e-8);
  }
  audio.state='suspended';
  assert.equal(outputTime(audio),audio.currentTime);
  audio.state='running';
  t=17; jitter=0;
  assert.equal(outputTime(audio,18000,18000),17);
});
