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
