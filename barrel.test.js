import test from 'node:test';
import assert from 'node:assert/strict';
import {ribbonAngle,cameraMode,barrelWorld} from './barrel.js';
const note={time:2,end:6,kind:'flow',side:-1,down:2};
test('360° outranks the local comfort setting',()=>{
  assert.equal(barrelWorld('myboy'),true);
  assert.equal(barrelWorld('boss1'),true);
  assert.equal(barrelWorld('attraction2'),true);
  assert.equal(barrelWorld('finalbattle'),false);
  for(const local of ['auto','stable','soft','immersive'])assert.equal(cameraMode('immersive',local),'immersive');
});
test('Full turn with an upright landing, even on release or an extra tap',()=>{
  for(const fps of [30,60,120]){
    let sweep=0,last=0;
    for(let i=0;i<=fps*4;i++){
      const t=2+i/fps;
      const a=ribbonAngle([{...note,done:t>4},{time:3,kind:'tap'}],t);
      if(t===4)assert.equal(a,-Math.PI);
      const delta=Math.atan2(Math.sin(a-last),Math.cos(a-last));
      assert.ok(Math.abs(delta)<.081);
      sweep+=delta;last=a;
    }
    assert.ok(Math.abs(sweep+Math.PI*2)<1e-6);
  }
  assert.equal(ribbonAngle([{...note,down:undefined}],4),0);
  assert.ok(Math.abs(ribbonAngle([{...note,end:3}],2.5))<Math.PI/2);
});
test('Two thumbs launch one turn, frame sampling and seeking agree',()=>{
  const twins=[1,-1].map(side=>({...note,side,duet:'twin'}));
  for(const t of [4,2,5.9,3,4,4.7,6])assert.equal(ribbonAngle(twins,t),ribbonAngle(twins.slice(0,1),t));
});
import {ribbonCues} from './barrel.js';
test('Atelier and live playback reserve one rotation without writing to the original score',()=>{
  const fx=[{type:'drop',time:2},{type:'drop',time:15},{type:'accent',time:3}];
  const next=ribbonCues([note],fx);
  assert.equal(next[0].ribbonRoll,true);
  assert.strictEqual(next[1],fx[1]);
  assert.strictEqual(next[2],fx[2]);
  assert.equal(fx[0].ribbonRoll,undefined);
});
