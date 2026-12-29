import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chart, Session, position } from './orbs.js';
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
    assert.equal(run.best, 40);
    assert.equal(run.points, 55250);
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
test('Flow • stationary finger fails, following the arc passes', () => {
  for (const follow of [true, false]) {
    const run = make(),
      note = run.notes.find(n => n.path);
    run.press(note.side, note.time, 8, 0, 0, 50);
    for (let t = note.time; t < note.end; t += 0.02) {
      if (follow) {
        const [x, y] = position(note, t);
        run.move(8, t, x * 50, y * 50, 18);
      }
      run.tick(t);
    }
    run.tick(note.end);
    assert.equal(run.credit, follow ? 1 : 0);
  }
});
test('Flow • consecutive notes on each side leave time to lift', () => {
  for (const side of [-1, 1]) {
    let end = 0;
    for (const n of chart().filter(n => n.side === side)) {
      assert.ok(n.time - end > 0.35);
      end = n.end;
    }
  }
});
import { validateNotes } from './atelier.js';
test('Atelier • accepts the RIFT chart and flags overlapping fingers, impossible ribbons and late endings', () => {
  const notes = chart();
  assert.equal(validateNotes(notes, 30), '');
  assert.ok(validateNotes([notes[0], notes[0]], 30));
  assert.ok(validateNotes([{ ...notes[6], waves: 3 }], 30));
  assert.ok(validateNotes(notes, 29));
});
test('Ribbon • continuous path spans the play area and alternates lateral motion', () => {
  for (const n of chart().filter(x => x.path)) {
    const xy = Array.from({ length: 101 }, (_, i) => position(n, n.time + (i * (n.end - n.time)) / 100));
    assert.ok(xy.at(-1)[1] < -3);
    assert.ok(xy.some(([x], i) => i && x < xy[i - 1][0]));
    assert.ok(xy.some(([x], i) => i && x > xy[i - 1][0]));
  }
});
