import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ribbon, turning } from './ribbon.js';
import { Session, target } from './orbs.js';
import { Haptics } from './performance.js';
import { Ghost } from './ghost.js';
const note = {
  time: 1,
  end: 3,
  side: 1,
  kind: 'flow',
  path: [
    { time: 1, x: 0.65, y: 0.7 },
    { time: 2, x: 0.85, y: 0.45 },
    { time: 3, x: 0.7, y: 0.72 },
  ],
};
test('Flow • the next second is visible, the finger does not translate the path', () => {
  for (const hand of [0, 1, 'quad'])
    for (const [w, h] of [
      [844, 390],
      [390, 844],
    ]) {
      const n = new Session([note], undefined, 'normal', false, null, hand).notes[0];
      for (const t of [1, 1.3, 1.8, 2.1, 2.7, 3]) {
        const { head, future, cue } = ribbon(w, h, n, t);
        assert.deepEqual(head, target(w, h, n, t));
        assert.deepEqual(future.at(-1), target(w, h, n, Math.min(n.end, t + 1.12)));
        if (cue) {
          assert.ok(Math.hypot(cue.x - head.x, cue.y - head.y) > head.r * 1.25);
          assert.ok(cue.x > 0 && cue.x < w && cue.y > 0 && cue.y < h);
        }
        assert.deepEqual(future, ribbon(w, h, { ...n, px: head.x + 32, py: head.y - 20 }, t).future);
      }
    }
});
test('Flow • one vibration per turn even between beats', () => {
  const h = new Haptics({});
  const held = { ...note, id: 1, w: 844, h: 390, quality: 1 };
  assert.ok(turning(844, 390, held, 2));
  assert.deepEqual(h.tick(2, [held]), [9, 16, 6]);
  assert.equal(h.tick(2.01, [held]), undefined);
});
test('Ghost • compare the same gestures when a chord resolves in reverse order', () => {
  const map = new Map();
  const storage = { getItem: k => map.get(k), setItem: (k, v) => map.set(k, v) };
  const notes = [note, { time: 2, side: -1, kind: 'tap' }];
  let ghost = new Ghost(notes, 'duo', storage);
  ghost.compare(notes[1], 1050);
  ghost.compare(notes[0], 1850);
  ghost.finish();
  ghost = new Ghost(notes, 'duo', storage);
  assert.equal(ghost.compare(notes[0], 900), 100);
  assert.equal(ghost.compare(notes[1], 1700), -150);
  ghost.finish();
  assert.equal(new Ghost(notes, 'duo', storage).best.points, 1850);
  assert.equal(new Ghost(notes, 'quad', storage).best, undefined);
  assert.equal(new Ghost(notes.slice(1), 'duo', storage).best, undefined);
});

test('Boss 1 • the first Flow keeps its melodic height in Quad and under either thumb', async () => {
  const { readFileSync } = await import('node:fs');
  const chart = JSON.parse(readFileSync(new URL('./tracks/boss1/solo/rift.rift.json', import.meta.url)));
  const flow = chart.notes.find(n => n.kind === 'flow');
  for (const mode of ['quad', -1, 1]) {
    const [n] = new Session([flow], undefined, 'rift', true, null, mode).notes;
    for (const [w, h] of [
      [844, 390],
      [390, 844],
    ]) {
      const heights = flow.path.map(p => {
        const head = ribbon(w, h, n, p.time).head;
        if (mode === 'quad') {
          assert.ok(Math.abs(head.x / w - p.x) < 1e-5);
          assert.ok(Math.abs(head.y / h - p.y) < 0.01);
        }
        return head.y / h;
      });
      assert.ok(Math.max(...heights) - Math.min(...heights) > 0.24);
    }
  }
});
