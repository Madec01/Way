import { flightDistance, flightTime, depth, clearSection, clears } from './flight-physics.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { point, route, scale, tunnels } from './flight-course.js';
import { samplePath } from './flight-path.js';
const book = JSON.parse(readFileSync('tracks/boss1/flight.json'));

test('The cabin, chase lens and wings clear the entire tunnel even at the flight limits', () => {
  let margin = Infinity;
  for (const [a, b] of tunnels(book.scenes)) {
    const count = Math.ceil((b - a) * 4);
    for (let i = 0; i < count; i++) {
      const t = a + ((b - a) * (i + 0.5)) / count;
      const center = route(t, book.distance);
      for (let d = -0.21; d <= 0.21; d += 1 / 120) {
        const p = route(t + d, book.distance);
        // The chase lens is 1.12 m higher. The fuselage half-span is 57 cm.
        const bounds = Math.hypot(scale + Math.abs(p.x - center.x), scale + 1.12 + Math.abs(p.y - center.y));
        margin = Math.min(margin, (Math.abs(d) < 0.13 ? 6.32 : 7) - bounds);
      }
    }
  }
  assert.ok(margin > 0.23, String(margin));
});

for (const chart of Object.values(book.charts))
  test('3D chord through gate volumes • ' + chart.difficulty, () => {
    for (const g of chart.gates) {
      const along = flightDistance(book.distance, g.time);
      assert.ok(Math.abs(flightTime(book.distance, along) - g.time) < 1e-6);
      for (let j = -20; j <= 20; j++) {
        const t = flightTime(book.distance, along + (j * depth[g.kind]) / 20);
        const q = samplePath(chart.path, t);
        assert.ok(clearSection(g, q.x, q.y, t, book.distance), g.id + ' @ ' + t);
      }
    }
  });
test('Distance • propulsion and braking have real depth at both drops', () => {
  const d = t => flightDistance(book.distance, t);
  for (const t of book.resonance) {
    assert.ok(d(t + 1) - d(t) > (d(t) - d(t - 1)) * 1.55);
  }
  assert.ok(book.distance.slice(1).every((s, i) => s > book.distance[i]));
});
test('Collision • pylon, bridge, shutter and rotating beam have different free space', () => {
  const g = { x: 0, y: 0, dx: 1, r: 0.32 };
  assert.ok(clears({ ...g, kind: 'pillar' }, 0.9, 0.8));
  assert.ok(!clears({ ...g, kind: 'pillar' }, -0.5, 0));
  assert.ok(clears({ ...g, kind: 'bridge' }, 0.7, 0.7));
  assert.ok(!clears({ ...g, kind: 'bridge' }, 0, -0.7));
  assert.ok(clears({ ...g, kind: 'door' }, 0.28, 0));
  assert.ok(!clears({ ...g, kind: 'door' }, 0.28, 0, 0.4));
  assert.ok(clears({ ...g, kind: 'barrier' }, 0.61, 0));
  assert.ok(!clears({ ...g, kind: 'barrier' }, 0, 0.61));
});
