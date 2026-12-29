import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { worlds, flight, meshFor } from './worlds.js';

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
