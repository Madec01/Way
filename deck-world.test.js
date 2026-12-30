import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deckRoute, TUNNELS, fleetCapacity } from './deck-world.js';
const book = JSON.parse(readFileSync('tracks/boss1/deck.json'));

const dual = JSON.parse(readFileSync('tracks/boss1/dual.json'));
for (const mode of Object.keys(book.charts)) book.charts[mode].dual = dual.charts[mode];
for (const [mode, versions] of Object.entries(book.charts)) {
  for (const [layout, notes] of Object.entries(versions)) {
    test('Cockpit world • ' + mode + ' ' + layout + ' • tunnel clearance and fleet capacity', () => {
      const route = deckRoute(notes);
      // The depth of each rib is 61 cm, plates overlap by a metre on
      // either end. Include every possible camera position and near plane.
      for (const [a, b] of TUNNELS) {
        const count = Math.ceil((b - a) * 4);
        const duration = (b - a) / count;
        for (let i = 0; i < count; i++) {
          const t = a + duration * (i + 0.5);
          const center = route(t);
          for (let dt = -0.21; dt <= 0.21; dt += 1 / 120) {
            const p = route(t + dt);
            const clearance = 6.3 - Math.hypot(p.x - center.x, p.y - center.y) - Math.hypot(6 * 0.37, 3.3 * 0.48);
            assert.ok(clearance > 0.3);
          }
        }
      }
      // A seek or lost frame must have no influence on route sampling.
      assert.deepEqual(route(book.duration), deckRoute(notes)(book.duration));
      const targets = notes.filter(n => n.kind === 'tap' || n.kind === 'cut');
      for (const n of targets) {
        const active = targets.filter(m => m.time >= n.time && m.time <= n.time + 0.86 + 1.92);
        assert.ok(active.length <= fleetCapacity);
      }
    });
  }
}
