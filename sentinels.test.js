import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { expression } from './sentinels.js';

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

test('Atlas • packed indices reference valid vertices and all seven articulation groups are present',()=>{
  const mesh=readFileSync('tracks/finalbattle/atlas.bin');
  const count=mesh.readUInt32LE(0),start=4+count*12;
  assert.equal((mesh.length-start)%6,0);
  const groups=new Set();
  for(let i=0;i<count;i++)groups.add(mesh[4+i*12+10]);
  assert.deepEqual(groups,new Set([0,1,2,3,4,5,6]));
  for(let i=start;i<mesh.length;i+=2)assert.ok(mesh.readUInt16LE(i)<count);
});
