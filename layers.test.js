import test from 'node:test';
import assert from 'node:assert/strict';
import { active, archive, place, createStudio, snapshot, restore, mixNotes, verifyStudio, share } from './layers.js';
import { validateNotes } from './atelier.js';
const n = (time, side = -1) => ({ time, end: time, kind: 'tap', side });
const raw = notes => ({ take: { strokes: notes.map(v => ({ points: [{ ...v, x: 0.2, y: 0.6 }] })) }, notes });
test('V2 • archives, isolated variants, undo and reimport keep the original and both takes', () => {
  const s = createStudio({}, [n(1), n(3), n(5)]),
    initial = snapshot(s, []);
  const first = archive(s, raw([n(2), n(4)]));
  place(s, first, 'variant', [], 0, 6);
  assert.deepEqual(mixNotes(s), [n(1), n(3), n(5)]);
  active(s).notes[0].time = 1.8;
  assert.equal(first.notes[0].time, 2);
  const second = archive(s, raw([n(3, 1)]));
  place(s, second, 'add', [], 0, 6);
  const revert = restore(s, initial);
  assert.equal(revert.takes.length, 2);
  assert.equal(verifyStudio(JSON.parse(JSON.stringify(revert)), 6, validateNotes).layers.length, 1);
  assert.equal(share({ studio: s, notes: [], take: {} }).studio, undefined);
});
test('Layers • replace one hand only in A–B with protected bars', () => {
  const s = createStudio({}, [n(1), n(3), n(3, 1), n(4)]);
  const r = archive(s, raw([n(3.2), n(3.4, 1), n(4.1)]));
  place(s, r, 'left', [{ time: 4, end: 5 }], 2, 5);
  assert.deepEqual(
    active(s).notes.map(n => n.time),
    [1, 3, 3.2, 4]
  );
  active(s).locked = true;
  assert.throws(() => place(s, r, 'range', [], 0, 6));
});
