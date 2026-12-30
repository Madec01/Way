import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sacredScore } from './sacred-score.js';

const read = file => JSON.parse(readFileSync('tracks/finalbattle/' + file + '.json'));
const score = read('sacred');
const at = t => sacredScore(score, t);

test('Final Battle Drop • animated score stays bound to master and every instrument is present', () => {
  const { audio } = read('normal.rift');
  assert.equal(score.master, audio.sha256);
  assert.equal(score.duration, audio.duration);
  for (const curve of Object.values(score.channels)) {
    assert.equal(atob(curve).length, Math.ceil(score.hz * audio.duration));
  }
  assert.ok(at(11.24).brass > .8 && at(190).brass === 0);
  assert.ok(at(58.76).strings > .9 && at(58.76).piano === 0);
  assert.ok(at(148.24).woodwind > .55 && at(144).woodwind === 0);
  assert.ok(at(240.24).piano > .94 && at(240.24).synth === 0);
  assert.ok(at(150.64).bass > .8 && at(7.48).air > .8);
  assert.ok(at(190.04).synth > .95 && at(32.04).percussion > .95);
  assert.throws(() => sacredScore({...score,channels:{...score.channels,piano:''}}, 0));
});

test('Final Battle Drop • rotation preserves instrument rests, seeks and frame independence', () => {
  assert.deepEqual(at(-1), at(0));
  assert.deepEqual(at(300), at(score.duration));
  assert.equal(at(179).spin, at(183).spin);
  assert.equal(at(118).gear, at(123).gear);
  for (const fps of [30,60,120]) {
    let last = at(0);
    for (let frame=1; frame < score.duration * fps; frame++) {
      const now = at(frame / fps);
      assert.ok(now.spin >= last.spin && now.spin - last.spin <= .116 / fps);
      assert.ok(now.gear >= last.gear && now.gear - last.gear <= .181 / fps);
      last = now;
    }
    for (const t of [223.808, 194.248, 183.658, 134.66, 104.904, 63.658, 14.234]) {
      // Jump backwards and compare to an independently rebuilt cache.
      assert.deepEqual(at(t), sacredScore({...score},t));
    }
  }
});
