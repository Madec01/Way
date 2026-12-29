import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chart, Session } from './orbs.js';
const { beats } = JSON.parse(readFileSync('tracks/boss1.json'));
const make = () => new Session(chart(beats), () => {});
test('RIFT • same two-thumb score at independent frame rates', () => {
  for (const fps of [15, 30, 60, 120]) {
    const run = make(),
      actions = [];
    for (const n of run.notes) {
      actions.push([n.time, () => run.press(n.side, n.time, n.side, 0, 0)]);
      if (n.kind === 'cut') actions.push([n.time + 0.14, () => run.move(n.side, n.time + 0.14, 30 * n.side, -30, 18)]);
    }
    actions.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i <= 30 * fps; i++) {
      while (actions.length && actions[0][0] <= i / fps) actions.shift()[1]();
      run.tick(i / fps);
    }
    assert.equal(run.best, 44);
    assert.equal(run.points, 61250);
  }
});
test('RIFT • wrong diagonal, early release and missed note', () => {
  const run = make(),
    cut = run.notes.find(n => n.kind === 'cut'),
    hold = run.notes.find(n => n.kind === 'hold');
  run.press(cut.side, cut.time, 1, 0, 0);
  run.move(1, cut.time + 0.1, -cut.side * 20, 20, 16);
  run.press(hold.side, hold.time, 2, 0, 0);
  run.release(2, hold.time + 0.1);
  assert.ok(cut.done && hold.done);
  run.tick(30);
  assert.equal(run.credit, 0);
  assert.ok(run.notes.every(n => n.done));
});
