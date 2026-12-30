import test from 'node:test';
import assert from 'node:assert/strict';
import { Casting, modes, choices } from './score.js';
import { readFileSync } from 'node:fs';
for (const [mode, label] of modes.entries())
  test('Forge • ' + label + ' • left weld, right accents, drops and frames', () => {
    function play(fps) {
      const g = new Casting(mode);
      const events = [];
      g.notes.forEach(n => {
        const touch = (t, type, id, x = 0.25, y = 0.6) => events.push({ t, type, id, x, y });
        const id = n.kind === 'weld' ? 1 : 2;
        touch(n.time, 'down', id);
        if (n.kind === 'twin') {
          touch(n.time + 0.01, 'down', 3, 0.75);
          touch(n.time + 0.08, 'up', 3, 0.75);
        }
        if (n.kind === 'turn') touch(n.time + 0.01, 'move', id, 0.25 + 0.14 * n.dir);
        if (n.kind === 'open') touch(n.time + 0.01, 'move', id, 0.25, 0.4);
        touch(n.end + 0.024, 'up', id);
      });
      for (const c of choices)
        events.push(
          { type: 'down', t: c.time + 0.1, id: 4, x: 0.45, y: 0.6 },
          { type: 'move', t: c.time + 0.2, id: 4, x: 0.75, y: 0.6 }
        );
      let t = 0;
      for (const event of events.sort((a, b) => a.t - b.t)) {
        while (t < event.t) {
          g.update(t);
          t += 1 / fps;
        }
        g.input(event.type, event.id, event.x, event.y, event.t);
      }
      g.update(147);
      assert.equal(g.notes.filter(n => n.quality === 2).length, g.notes.length);
      assert.deepEqual(g.prefs, { metal: 1, gem: 1 });
      return g.save().grades;
    }
    assert.deepEqual(play(30), play(120));
  });
test('Forge • missed part and early release stay on the sculpture', () => {
  const g = new Casting(1);
  g.input('down', 1, 0.4, 0.5, 31.735);
  g.input('up', 1, 0.4, 0.5, 32);
  g.update(147);
  assert.ok(g.notes.every(n => n.quality === 0));
});
test('Forge • Blender mesh and animation library', () => {
  const { geometry, motion } = JSON.parse(readFileSync('forge/titan.json'));
  for (const [v, i] of Object.values(geometry)) {
    assert.ok(i.length % 3 === 0 && v.every(Number.isFinite) && Math.max(...i) < v.length / 3);
  }
  for (const v of Object.values(motion)) assert.ok(v.length === 121 && v.every(Number.isFinite));
});
test('Forge • pause during a weld, resume and unlock finishes', () => {
  const g = new Casting(1);
  g.input('down', 1, 0.5, 0.5, 31.735);
  g.pause();
  g.update(32);
  g.input('down', 2, 0.4, 0.7, 32.2);
  g.input('up', 2, 0.4, 0.7, 33.52);
  assert.equal(g.last.quality, 2);
  g.unlocked = true;
  g.input('down', 3, 0.5, 0.7, 34);
  g.input('move', 3, 0.5, 0.4, 34.2);
  assert.equal(g.save().prefs.metal, 2);
});
