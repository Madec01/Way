import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { expression, gateAt } from './sentinels.js';

const score = JSON.parse(readFileSync('tracks/finalbattle/choir.json'));

test('Final Battle Drop • independent lead, choir and drum envelopes on master time', () => {
  assert.deepEqual(expression(score,3),[0,0,0,0]);
  const solo = expression(score,185.6);
  assert.equal(solo[0],0);
  assert.ok(solo[1]>.6 && solo[2]>.19);
  const duet = expression(score,155.3);
  assert.ok(duet[0]>.8 && duet[1]>.55 && duet[2]===0);
  assert.deepEqual(expression(score,185.6),solo);
  assert.deepEqual(expression(score,185.6,[0,1,1,1,1,0]),[0,0,0,0]);
  assert.ok(score.lead.length>=247.76*25 && score.choir.length>=247.76*25);
  for(const [stamp] of score.kicks)assert.ok(expression(score,stamp/100+.04)[2]>.1);
});

test('Atlas • packed indices reference valid vertices and all nine articulation groups are present',()=>{
  const mesh=readFileSync('tracks/finalbattle/atlas.bin');
  const count=mesh.readUInt32LE(0),start=4+count*12;
  assert.equal((mesh.length-start)%6,0);
  const groups=new Set();
  for(let i=0;i<count;i++)groups.add(mesh[4+i*12+10]);
  assert.deepEqual(groups,new Set([0,1,2,3,4,5,6,7,8]));
  let previous=9;
  for(let i=start;i<mesh.length;i+=2){
    const index=mesh.readUInt16LE(i);
    assert.ok(index<count);
    const group=mesh[4+index*12+10];
    assert.ok(group<=previous);
    previous=group;
  }
});

test('Atlas • gates open on the five musical drops in both camera profiles',()=>{
  const {fx}=JSON.parse(readFileSync('tracks/finalbattle/normal.rift.json'));
  const drops=fx.filter(cue=>cue.type==='drop');
  assert.equal(drops.length,5);
  for(const steady of [true,false]){
    assert.equal(gateAt(0,fx,steady),null);
    for(const {time} of drops){
      assert.equal(gateAt(time-.65,fx,steady).open,0);
      assert.equal(gateAt(time,fx,steady).open,1);
      for(const fps of [30,60,120]){
        let previous=gateAt(time-.5,fx,steady);
        for(let i=fps/2-1;i>=0;i--){
          const now=gateAt(time-i/fps,fx,steady);
          assert.ok(now.open>=previous.open && now.z<previous.z);
          previous=now;
        }
      }
    }
  }
});
