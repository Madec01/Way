import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { worlds, flight, meshFor, choreography, passage } from './worlds.js';

for (const [name, world] of Object.entries(worlds)) {
  test(name + ' • fixed mesh budget and deterministic scenery', () => {
    const mesh = meshFor(world.id);
    assert.ok(mesh.every(Number.isFinite));
    assert.equal(mesh.length % 21, 0);
    assert.ok(mesh.length / 21 < 22000);
    assert.deepEqual(mesh, meshFor(world.id));
  });
  test(name + ' • seek, drop, reassembly and travel independent of refresh rate', () => {
    const { beats, fx } = JSON.parse(readFileSync('tracks/' + name + '/normal.rift.json'));
    const at = t => flight(t, beats, fx, world);
    for (const cue of fx.filter(c => c.type === 'drop')) {
      const t = cue.time;
      assert.equal(at(t + 0.8).open, 1);
      assert.equal(at(t + 0.4).burst, 1);
      assert.ok(at(t + 0.2).distance - at(t).distance > 0.2 * world.speed);
      const saved = at(t + 1);
      for (const fps of [30, 60, 120]) {
        for (let i = 0; i < fps; i++) at(t + i / fps);
        assert.deepEqual(at(t + 1), saved);
      }
    }
    const last = fx.filter(c => c.type === 'drop').at(-1);
    assert.equal(at(last.time + 10).burst, 0);
    assert.ok(at(last.time + 10).open < 1);
  });
}

for (const name of Object.keys(worlds)) {
  test(name + ' • automatic motion follows the score without input, seeks or frame-rate drift', () => {
    const { beats, fx } = JSON.parse(readFileSync('tracks/' + name + '/normal.rift.json'));
    const at = (t, mode) => choreography(t, beats, fx, name, mode);
    const route = beats.map(t => at(t));
    assert.ok(route.some(m => m.bank > 0.15) && route.some(m => m.bank < -0.15));
    assert.ok(route.some(m => m.opening > 0.35 && m.tint > 0.3));
    assert.ok(route.some(m => Math.abs(m.spin) > Math.PI));
    for (const t of beats) {
      const quiet = at(t, 'off');
      for (const field of ['bank', 'spin', 'dive', 'opening', 'twist', 'tint']) assert.ok(quiet[field] === 0);
      assert.equal(at(t, 'soft').spin, 0);
    }
    const drop = fx.find(c => c.type === 'drop').time;
    const checkpoint = at(drop + 2.5);
    for (const fps of [30, 60, 120]) {
      let angle = 0;
      for (let i = 0; i <= fps * 9; i++) {
        const m = at(drop + i / fps);
        const delta = m.spin - angle;
        assert.ok(Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta))) < 0.08);
        angle = m.spin;
      }
      assert.deepEqual(at(drop + 2.5), checkpoint);
    }
  });
}

test('Stable horizon keeps colour changes but removes turns, rolls and dives', () => {
  for (const id of Object.keys(worlds)) {
    const { beats, fx } = JSON.parse(readFileSync('tracks/' + id + '/normal.rift.json'));
    let tint = 0;
    for (const t of beats) {
      const m = choreography(t, beats, fx, id, 'stable');
      for (const key of ['spin', 'bank', 'dive', 'twist', 'opening']) assert.ok(m[key] === 0);
      tint = Math.max(tint, m.tint);
    }
    assert.ok(tint > 0.5);
  }
});
test('Desert 3 follows the same journey after a seek', () => {
  const { beats, fx } = JSON.parse(readFileSync('tracks/desert3/normal.rift.json'));
  const phase = t => passage(t, beats, fx);
  assert.deepEqual([193, 11, 49, 91, 163].map(phase), [4, 0, 1, 2, 3]);
  assert.ok(phase(161.332) > 2.5 && phase(161.332) < 3);
  for (let t = 0; t < 193; t++) assert.ok(phase(t + 1) >= phase(t));
});
