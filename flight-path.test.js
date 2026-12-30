import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { samplePath, validateFlight, motionBounds } from './flight-path.js';
const read = name => readFileSync('tracks/boss1/' + name);
const book = JSON.parse(read('flight.json'));
test('Flight • master and edited MIDI envelopes share one time reference', () => {
  assert.equal(createHash('sha256').update(read('music.mp3')).digest('hex'), book.sha256);
  assert.equal(JSON.parse(read('deck-bands.json')).sha256, book.sha256);
  assert.deepEqual(book.resonance, [22.49, 122.15]);
  for (const band of Object.values(book.mix)) {
    assert.ok(band.length >= book.duration * 20 && band.every(v => v >= 0 && v <= 100));
  }
});
for (const [i, c] of Object.values(book.charts).entries()) {
  test('Flight • ' + c.difficulty + ' • continuous track, source-linked openings and both drops', () => {
    assert.equal(validateFlight(c, book.duration), '');
    assert.equal(new Set(c.gates.map(g => g.id)).size, c.gates.length);
    for (const e of [...c.effects, ...c.gates, ...c.path, ...book.scenes]) assert.ok(e.sourceId && e.instrument);
    for (const t of book.resonance) {
      assert.ok(c.gates.some(g => g.kind === 'portal' && g.time === t));
      assert.ok(c.effects.some(g => g.kind === 'wave' && g.time === t));
    }
    assert.ok(c.gates.filter(g => Math.hypot(g.x, g.y) > g.r).length > c.gates.length * 0.2);
    for (let j = 1; j < c.path.length; j++) {
      const { speed, acceleration } = motionBounds(c.path, j - 1);
      assert.ok(speed <= [2.1, 2.9, 3.25, 3.6][i]);
      assert.ok(acceleration <= [20, 34, 42, 51][i]);
    }
    for (const g of c.gates) {
      for (const hz of [30, 60, 120]) {
        const pos = samplePath(c.path, Math.floor(g.time * hz) / hz);
        assert.ok(Math.hypot(g.x - pos.x, g.y - pos.y) < g.r * 0.41);
      }
    }
  });
}
test('Flight • reject knots, gates or effects that would break playback', () => {
  for (const edit of [
    c => (c.path[2].time = c.path[1].time),
    c => Object.assign(c.path[2], { time: c.path[1].time + 0.26, x: -0.92, y: -0.92 }),
    c => (c.gates[0].x = -0.91),
    c => (c.gates[1].time = c.gates[0].time),
    c => (c.effects[0].time = Infinity),
    c => (c.gates[0].r = 0.01),
  ]) {
    const chart = structuredClone(book.charts.normal);
    edit(chart);
    assert.ok(validateFlight(chart, book.duration));
  }
});
