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

import {signals,ripple} from './spectra-voyage.js';
import {readFileSync} from 'node:fs';
test('Spectra • each world has separate musical inputs',()=>{
 assert.deepEqual(signals('boss1',{coil:.5,bass:.6,keyboard:.8,brass:.3,strings:.7,synth:.1}),[.5,.6,.8,.7]);
 assert.deepEqual(signals('attraction2',{kick:.4,wave0:.2,pitch:.6,echo:.8}),[.4,.2,.6,.8]);
 assert.deepEqual(signals('finalbattle',{kick:.9,synth:.4,lead:.3,chorus:.85}),[.9,.4,.3,.85]);
});
for(const track of ['boss1','attraction2','finalbattle']){
 test('Spectra • '+track+' uses master drops after a seek',()=>{
  const {fx}=JSON.parse(readFileSync('tracks/'+track+'/voyage.rift.json'));
  const drops=fx.filter(e=>e.type==='drop');
  assert.ok(drops.length>=2);
  for(const {time} of drops.reverse()){
   assert.equal(ripple(time+1.2,fx),2);
   assert.ok(Math.abs(ripple(time+.5,fx)-.46)<1e-10);
   assert.equal(ripple(time,fx),0);
   assert.equal(ripple(time-.001,fx),2);
  }
 });
}
