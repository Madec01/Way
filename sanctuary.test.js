import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { poseRig, tableau } from './sanctuary.js';

const asset=name=>readFileSync('tracks/finalbattle/'+name);
const from=name=>JSON.parse(asset(name+'.json'));
const models=from('sanctuary'), score=from('sacred'), choir=from('choir');
const {fx}=from('normal.rift');
const at=t=>tableau(score,choir,t,fx,false);

test('Sanctuary • completed meshes, valid local joints and GPU budgets',()=>{
  const bytes=asset('sanctuary.bin');
  let cursor=0;
  for(const [name,m] of Object.entries(models)){
    const rig=models[m.source??name].rigs;
    assert.equal(cursor,m.start);
    assert.ok(rig.length<=48 && rig.length>0 && m.count>0 && m.length%3===0);
    for(const [i,r] of rig.entries()){
      assert.ok(r.parent<i && r.parent>=-1);
      assert.ok(r.frames.length===25 || r.frames.length===1);
      for(const row of r.frames)assert.ok(row.length===12 && row.every(Number.isFinite));
    }
    for(let i=0;i<m.count;i++,cursor+=12){
      assert.ok(bytes[cursor+9]<=8 && bytes[cursor+10]<rig.length);
    }
    for(let i=0;i<m.length;i++,cursor+=2)assert.ok(bytes.readUInt16LE(cursor)<m.count);
    if(m.source)assert.ok(m.length<models[m.source].length*.6);
  }
  assert.equal(bytes.length,cursor);
});

test('Sanctuary • musical reveals and independent instruments',()=>{
  assert.equal(at(0).wake,0);
  assert.ok(at(14.234).wake===1);
  assert.ok(at(115).order===0 && at(124).order===1);
  assert.ok(at(150).fracture>0 && at(183.658).fracture===0);
  assert.equal(at(220.48).reveal,0);
  assert.equal(at(227).reveal,1);
  for(const cue of fx.filter(c=>c.type==='drop')){
    const frames=t=>poseRig(models.door.rigs,at(t));
    assert.equal(at(cue.time).gate,1);
    assert.notDeepEqual(frames(cue.time-.4),frames(cue.time));
  }
  assert.notDeepEqual(poseRig(models.guardian.rigs,{sing:0}),poseRig(models.guardian.rigs,{sing:1}));
});

test('Sanctuary • repeatable articulated motion after scrub, frame skips and pause',()=>{
  const moments=[0,14.234,63.658,115.5,134.66,183.658,223.808,230,245.9];
  const sample=t=>Object.values(models).filter(m=>m.rigs).map(m=>poseRig(m.rigs,at(t)));
  const expected=moments.map(sample);
  for(const fps of [30,60,120]){
    for(let i=0;i<score.duration*fps;i++){
      const s=at(i/fps);
      assert.ok(Object.values(s).every(v=>typeof v!=='number'||Number.isFinite(v)));
      if(i%fps===0)assert.ok(poseRig(models.wheel.rigs,s).every(Number.isFinite));
    }
    for(let i=moments.length-1;i>=0;i--)assert.deepEqual(sample(moments[i]),expected[i]);
  }
});
