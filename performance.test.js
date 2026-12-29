import test from 'node:test';
import assert from 'node:assert/strict';
import { Euphoria, results, Trance, Haptics, markResonance } from './performance.js';
import { Session, target } from './orbs.js';

test('Euphoria waits for drop, doubles only points and leaves no jump in the scenery', () => {
  const energy = new Euphoria({
    beats: [7.5, 8, 14],
    fx: [
      { type: 'kick', time: 7.6 },
      { type: 'drop', time: 8 },
    ],
  });
  const run = new Session(
    Array.from({ length: 14 }, (_, i) => ({ time: i + 1, kind: 'tap', side: 1 })),
    undefined,
    'normal',
    false,
    energy
  );
  for (let t = 1; t <= 14; t++) {
    const before = run.points;
    const note = run.press(1, t, 1, 0, 0);
    assert.equal(note.value, 1);
    assert.equal(run.points - before, (1000 + 25 * t) * (t >= 8 && t < 14 ? 2 : 1));
  }
  assert.equal(energy.state(7.7).ready, true);
  assert.equal(energy.state(10).power, 1);
  assert.equal(energy.state(14).active, false);
  assert.equal(run.best, 14);
  assert.equal(run.credit, 14);
  assert.ok(Math.abs(energy.state(14).extra - energy.state(13.999).extra) < 0.001);
  assert.equal(energy.state(19).extra, 42);
});
test('Charge drops on mistakes, accepts local charts with no grid', () => {
  const e = new Euphoria();
  e.score(1, 1);
  e.score(2, 0);
  assert.equal(e.charge, 0.5);
  for (let i = 3; i < 10; i++) e.score(i, 1);
  assert.ok(e.state(10).active);
});
test('Results separate hits from accuracy, avoid duplicate ranges and respect long holds', () => {
  const notes = [
    { kind: 'tap', time: 2, end: 2, value: 1 },
    { kind: 'tap', time: 3, end: 3, value: 0.2 },
    { kind: 'cut', time: 5, end: 5, value: 0 },
    { kind: 'hold', time: 10, end: 15, value: 1 },
    { kind: 'flow', time: 29, end: 32, value: 0 },
  ];
  const r = results(notes, 0, 36);
  assert.equal(r.grade, 'D');
  assert.equal(r.kinds.tap.hits, 2);
  assert.equal(r.practice.length, 2);
  assert.ok(r.practice[0].end >= 15.55);
  assert.equal(
    r.bins.reduce((sum, b) => sum + b.total, 0),
    5
  );
  const perfect = results(
    notes.map(n => ({ ...n, value: 1 })),
    0,
    36
  );
  assert.equal(perfect.grade, 'S+');
  assert.deepEqual(perfect.practice, []);
});
test('Solo Flow reconnects after a brief lift, never scores twice and expires after 200 ms', () => {
  const n = {
    kind: 'flow',
    side: 1,
    time: 1,
    end: 3,
    path: [
      { time: 1, x: 0.82, y: 0.5 },
      { time: 3, x: 0.62, y: 0.7 },
    ],
  };
  for (const gap of [0.14, 0.22]) {
    const session = new Session([n], undefined, 'normal', true);
    function press(t, id) {
      const p = target(800, 400, n, t);
      return session.press(1, t, id, p.x, p.y, p.r, { width: 800, height: 400 });
    }
    press(1, 1);
    for (let i = 1; i <= 200; i++) {
      const t = 1 + i * 0.01,
        p = target(800, 400, n, t);
      if (i === 90) session.release(1, t);
      if (i === 90 + Math.round(gap * 100)) press(t, 2);
      session.move(i < 90 ? 1 : 2, t, p.x, p.y);
      session.tick(t);
    }
    session.release(2, 3);
    assert.equal(session.combo, gap < 0.2 ? 1 : 0);
  }
});

test('Haptics pulse once per accent and skip old cues after a jump', () => {
  const h = new Haptics({
    beats: [1, 2],
    fx: [
      { type: 'drop', time: 3 },
      { type: 'drop', time: 5 },
    ],
  });
  const notes = [{ kind: 'hold', id: 0, time: 0.2, end: 2.5 }];
  assert.equal(h.tick(1.01, notes), 9);
  assert.equal(h.tick(1.02, notes), undefined);
  assert.equal(h.tick(2, []), undefined);
  assert.deepEqual(h.tick(3, []), [26, 35, 13]);
  assert.equal(h.tick(6, []), undefined);
});
test('Trance builds and fades identically at different frame rates', () => {
  const levels = [30, 60, 120].map(fps => {
    const s = new Trance();
    for (let i = 0; i <= fps; i++) s.state(i / fps, 100);
    assert.ok(s.level > 0.9);
    for (let i = 1; i <= fps; i++) s.state(1 + i / fps, 0);
    return s.level;
  });
  assert.ok(levels[0] > 0.65 && levels[0]<0.8 && Math.max(...levels) - Math.min(...levels) < 1e-6);
});
test('Trance grows by five milestones and fades after a miss', () => {
  const trance = new Trance();
  let t = 0;
  for (const combo of [0, 10, 25, 50, 75, 100]) {
    trance.state(t++, combo);
    assert.equal(trance.milestone, combo);
  }
  const before = trance.level;
  assert.ok(trance.state(t, 0) < before && trance.level > 0);
  assert.equal(trance.milestone, 0);
});
test('Resonance selects only spaced holds ending on accents, leaving chart data intact', () => {
  const notes = [4, 13, 16, 24, 51, 100, 145].map(time => ({ time, end: time + 1, kind: 'hold', side: -1 }));
  notes[1].kind = 'flow';
  const copy = structuredClone(notes);
  const session = new Session(notes, () => {}, 'normal');
  markResonance(
    session.notes,
    [5, 14, 17.05, 25, 52.12, 101, 146].map(time => ({ type: 'snare', time }))
  );
  assert.deepEqual(
    session.notes.filter(n => n.resonant).map(n => n.time),
    [16, 100, 145]
  );
  assert.deepEqual(notes, copy);
});
