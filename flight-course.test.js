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
      const center = route(t);
      for (let d = -0.21; d <= 0.21; d += 1 / 120) {
        const p = route(t + d);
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
    let clearance = Infinity;
    for (const gate of chart.gates) {
      const pos = point(gate.time, gate.x, gate.y);
      const solidDepth = { bridge: 0.92, pillar: 1.52, door: 0.78, barrier: 0.09, portal: 0.78, drone: 0, ring: 0.2 }[
        gate.kind
      ];
      const extra = { bridge: 0.72, pillar: 0.71, door: 0.55, barrier: 0.6, portal: 0.55, drone: 0.4, ring: 0.08 }[
        gate.kind
      ];
      for (let offset = -solidDepth; offset <= solidDepth; offset += 0.01) {
        const t = gate.time + offset / 14;
        const q = samplePath(chart.path, t);
        const p = point(t, q.x, q.y);
        const margin = gate.r * scale + extra - Math.hypot(p.x - pos.x, p.y - pos.y) - 0.57;
        clearance = Math.min(clearance, margin);
        assert.ok(margin > 0, gate.id + ' • ' + margin);
      }
    }
    assert.ok(Number.isFinite(clearance));
  });
