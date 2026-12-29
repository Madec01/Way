import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Scene, Vector3 } from './three.js';

// Exercise the exact runtime skin and joint interpolation in Node.
const savedFetch = globalThis.fetch;
globalThis.fetch = async url => new Response(await readFile(url));
const { runner } = await import('./runner.js').finally(() => {
  globalThis.fetch = savedFetch;
});
const { root, pose } = runner(new Scene());
const body = root.children[0];
const foot = side => body.skeleton.getBoneByName('tabi' + side);

test('Kitsune • each planted toe matches the moving road, including toe-off', () => {
  for (const fps of [30, 60, 120]) {
    for (const [side, offset] of [
      ['R', 0],
      ['L', 0.3],
    ]) {
      for (let i = 0; i / fps <= 0.15; i++) {
        const t = i / fps;
        pose(0, '', 0, 0.44, false, t + offset);
        const toe = foot(side).localToWorld(new Vector3(0.248, -0.101, 0));
        assert.ok(Math.abs(toe.y) < 0.002, 'vertical toe error ' + toe.y);
        assert.ok(Math.abs(toe.x + t * 6 - 0.698) < 0.002, 'foot slip ' + toe.x);
      }
    }
  }
});

test('Kitsune • anticipation, takeoff, landing, slide, bank and recoil', () => {
  const at = (action, t) => {
    pose(0.2, action, t, 0.44);
    root.updateMatrixWorld(true);
    return root.userData.height;
  };
  assert.ok(at('jump', 0.05) < 0.8);
  assert.ok(at('jump', 0.22) > 2.1);
  assert.ok(at('jump', 0.41) < 0.9);
  assert.ok(at('slide', 0.22) < 0.25);
  const atJoint = (name, action, t) => {
    at(action, t);
    return body.skeleton.getBoneByName(name).getWorldPosition(new Vector3());
  };
  assert.ok(atJoint('mask', 'right', 0.13).z > atJoint('mask', 'left', 0.13).z + 0.24);
  assert.ok(atJoint('handR', 'shoot', 0.055).x > atJoint('handR', 'shoot', 0.09).x + 0.045);
});
