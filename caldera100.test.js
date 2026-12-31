import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera } from './three.js';
import { impacts } from './score100.js';
import { calderaCue, frameCamera } from './caldera100.js';

test('My Boy • propagation relative aux quatre impacts sans réactivation finale', () => {
  for (const ms of impacts) {
    const t = ms / 1000;
    assert.equal(calderaCue(t).age, 0);
    assert.equal(calderaCue(t - .01).front, 0);
    assert.equal(calderaCue(t + .2).front, 1);
    assert.equal(calderaCue(t + 2.26).front, 0);
  }
  assert.equal(calderaCue(145).aurora, 0);
  assert.equal(calderaCue(198.02).blast, 0);
  assert.equal(calderaCue(166).blast, 1);
  assert.equal(calderaCue(198.8).blast, 0);
  assert.equal(calderaCue(202.56).blast, 0);
});

test('My Boy • mêmes plans après recherche et en lecture à 30, 60 ou 120 Hz', () => {
  for (const aspect of [390/844,844/390]) {
    const camera=new PerspectiveCamera();
    const at = (t,mode='immersive') => {
      frameCamera(camera,t,aspect,mode);
      return [camera.position.toArray(),camera.quaternion.toArray(),camera.fov];
    };
    const peak=at(199.4);
    for(const hz of [30,60,120]){
      for(let f=0;f<3*hz;f++)at(197+f/hz);
      assert.deepEqual(at(199.4),peak);
    }
    assert.deepEqual(at(165,'off'),at(199.4,'off'));
  }
});
