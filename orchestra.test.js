import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {playParts} from './orchestra.js';

const read=file=>readFileSync('tracks/boss1/'+file);
const score=JSON.parse(read('orchestra.json'));
test('Boss 1 • articulation follows isolated stems, including after seek',()=>{
  assert.equal(score.master,JSON.parse(read('analysis.json')).audio.sha256);
  const at=t=>playParts(score,t).pose;
  for(const [tick] of score.kicks){
    assert.ok(at(tick/100)[0]>0);
    assert.ok(score.drums.every(([d])=>Math.abs(tick-d)>=7));
  }
  for(const [tick] of score.drums){
    const t=tick/100;
    assert.equal(at(t)[1],1);
    assert.ok(at(t)[2]>0);
    assert.ok(at(t-.06)[1]<1 && at(t+.06)[1]<1);
  }
  assert.ok(at(1)[3]>.1 && playParts(score,1).pipes[0]>0);
  assert.equal(at(27)[3],0);
  for(const t of [1,22.47,50,73,125]){
    const before=at(t);
    at(t+13);
    assert.deepEqual(at(t),before);
    assert.ok(playParts(score,t,[0,0,0,0,0,0]).pose.every(x=>x===0));
  }
});
test('Boss 1 • complete Blender rig, cabinet range first for the two drops',()=>{
  const mesh=read('orchestra.bin'),count=mesh.readUInt32LE(0);
  const groups=new Set();
  for(let i=4+count*12;i<mesh.length;i+=2){
    const v=mesh.readUInt16LE(i);
    assert.ok(v<count);
    const part=mesh[4+12*v+10];
    if(part<2)assert.ok(!groups.has(2));
    groups.add(part);
  }
  assert.equal(groups.size,10);
});
