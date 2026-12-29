import test from 'node:test';
import assert from 'node:assert/strict';
import { matrix, Gestures, neutral } from './resonance.js';

test('Resonance • identity, left and right balance, common mode rejection and side preservation', () => {
  const render = (pan, spread, l, r) => {
    const [a, b, c, d] = matrix(pan, spread);
    return [a * l + b * r, c * l + d * r];
  };
  assert.deepEqual(render(0, 0, 0.7, -0.3), [0.7, -0.3]);
  assert.deepEqual(render(0, 1, 0.6, 0.6), [0, 0]);
  assert.deepEqual(render(0, 1, 0.4, -0.4), [0.4, -0.4]);
  for (const side of [-1, 1]) {
    const [near, far] = side < 0 ? render(side, 0, 1, 1) : render(side, 0, 1, 1).reverse();
    assert.equal(near, 1);
    assert.ok(far < 0.15);
  }
});
test('Resonance • two fingertips spread then collapse, third ignored, release rebases the remaining thumb', () => {
  const g = new Gestures();
  g.input('down', 1, 0.4, 0.5, 0);
  g.input('down', 2, 0.6, 0.5, 0);
  g.input('down', 3, 0.8, 0.2, 0.3);
  assert.equal(g.points.size, 2);
  assert.equal(g.read(1.6).space, 1);
  g.input('move', 1, 0.1, 0.5, 2);
  g.input('move', 2, 0.9, 0.5, 2);
  assert.equal(g.read(2).spread, 1);
  assert.equal(g.read(2).pan, 0);
  g.input('move', 1, 0.4, 0.5, 2);
  g.input('move', 2, 0.6, 0.5, 2);
  assert.equal(g.read(2).spread, 0);
  g.input('up', 2, 0, 0, 3);
  assert.deepEqual(g.read(3), neutral());
  g.input('move', 1, 0.95, 0.1, 3);
  assert.equal(g.read(3).pan, 1);
  assert.equal(g.read(3).lift, 1);
  g.input('up', 1, 0, 0, 4);
  assert.deepEqual(g.read(4), neutral());
});
test('Resonance • rotation crosses the angle boundary continuously', () => {
  const g = new Gestures();
  g.input('down', 1, 0.5, 0.5, 0);
  g.input('down', 2, 0.1, 0.51, 0);
  g.input('move', 2, 0.1, 0.49, 1);
  assert.ok(Math.abs(g.read(1).turn) < 0.06);
  g.input('move', 2, 0.5, 0.1, 2);
  assert.ok(g.read(2).pan > 0.7);
});

test('Fusion • gestures retain their musical meaning and decay in audio time', async () => {
  const { Fusion } = await import('./resonance.js');
  const f = new Fusion({ clock: () => 1 });
  f.accent({ kind: 'tap', side: -1 }, false, 3);
  assert.ok(f.apply(neutral(), 3).pan < 0);
  assert.equal(f.apply(neutral(), 3.4).pan, 0);
  f.accent({ kind: 'cut', angle: Math.PI / 4 }, false, 4);
  assert.ok(f.apply(neutral(), 4).pan > 0);
  assert.ok(f.apply(neutral(), 4).lift > 0);
  f.accent({ kind: 'tap', side: -1 }, true, 5);
  assert.equal(f.apply(neutral(), 5).pan, 0);
  assert.ok(f.apply(neutral(), 5).spread > 0);
  f.holds.set(2, { down: 0.1, end: 3 });
  assert.ok(f.apply(neutral(), 6).space > 0);
  f.holds.get(2).done = true;
  assert.equal(f.apply(neutral(), 6.2).space, 0);
});

test('Fusion • automatic opening resolves on the drop even if fingers are still spread', async () => {
  const { Fusion } = await import('./resonance.js');
  let t = 9.8;
  const f = new Fusion({ clock: () => t, fx: [{ type: 'drop', time: 10 }] });
  assert.ok(f.apply(neutral(), t).spread > 0.2);
  t = 10;
  assert.deepEqual(f.apply({ ...neutral(), pan: 1, space: 1, lift: 1, spread: 1 }, t), neutral());
  t = 10.6;
  assert.equal(f.apply({ ...neutral(), spread: 0.6 }, t).spread, 0.6);
});
