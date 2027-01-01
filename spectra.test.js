import test from 'node:test';
import assert from 'node:assert/strict';
import {governor} from './spectra-quality.js';

test('Spectra • fixed settings survive frame drops and rewinds',()=>{
 for(const [i,preset] of ['lite','standard','ultra'].entries()){
  const level=governor(preset,false);
  for(let iFrame=0;iFrame<500;iFrame++)assert.equal(level(iFrame%90/15),i);
 }
});
test('Spectra • adaptive recovery, seeks and mobile frame cap',()=>{
 for(const small of [true,false]){
  const level=governor('auto',small);
  for(let i=0;i<100;i++)assert.equal(level(i%40),1);
  for(let i=0;i<20;i++)level(i/20);
  assert.equal(level(1),0);
  let result;
  for(let i=0;i<540;i++)result=level(1+i/(small?30:60));
  assert.equal(result,small?1:2);
 }
});
