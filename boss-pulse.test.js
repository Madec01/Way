import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BossPulse, fitThumbs } from './boss-pulse.js';
import { target, Session } from './orbs.js';
import { bossArrangement } from './boss1.js';
import { withLongFlows } from './long-flows.js';
const json = p => JSON.parse(readFileSync(p));
const world = json('tracks/boss1/voyage.rift.json'),
  book = json('tracks/boss1/arrangements.json'),
  lines = json('flow-lines.json');
for (const difficulty of Object.keys(book.charts))
  test('Boss 1 thumb reach ' + difficulty, () => {
    const level = withLongFlows(bossArrangement(world, book, difficulty), lines);
    for (const hand of ['0', 'quad', '1', '-1'])
      for (const solo of [false, true]) {
        const source = solo ? level.soloNotes : level.notes;
        const s = new Session(source, undefined, difficulty, solo, null, hand);
        fitThumbs(s.notes, 1.04);
        assert.ok(!source.some(n => n.thumb));
        for (const n of s.notes.filter(n => n.thumb))
          for (const point of n.path)
            for (const [w, h] of [
              [844, 390],
              [360, 800],
              [768, 768],
            ]) {
              const { x, y } = target(w, h, n, point.time);
              assert.ok(
                y / h >= 0.55 && y / h <= 0.85 && x / w > 0.045 && x / w < 0.955 && (x - w / 2) * n.side > 0,
                JSON.stringify({ x, y, w, h, hand, t: n.time })
              );
            }
      }
  });
const flow = {
  time: 1,
  end: 5,
  side: 1,
  kind: 'flow',
  path: [
    { time: 1, x: 0.7, y: 0.77 },
    { time: 5, x: 0.8, y: 0.37 },
  ],
};
for (const gap of [0.14, 0.22])
  test('recontact ' + gap, () => {
    const s = new Session([flow]);
    fitThumbs(s.notes, 0.87);
    const n = s.notes[0],
      at = t => target(844, 390, n, t);
    function press(id, t) {
      const { x, y, r } = at(t);
      return s.press(1, t, id, x, y, r, { width: 844, height: 390 });
    }
    assert.equal(press(1, 1), n);
    s.release(1, 1.8);
    s.tick(1.8 + gap);
    if (gap > 0.2) return assert.equal(n.done, true);
    assert.equal(press(2, 1.8 + gap), n);
    for (let t = 2; t <= 5; t += 0.02) {
      const { x, y } = at(t);
      s.move(2, t, x, y);
    }
    s.release(2, 5);
    assert.ok(n.value > 0);
  });
for (const fps of [30, 60, 120])
  test('paired Flow single rotation ' + fps, () => {
    const b = new BossPulse(),
      stage = {};
    const twins = [1, -1].map(side => ({ ...flow, id: side, side, duet: 'twin' }));
    for (let i = 0; i < 6 * fps; i++) b.frame(i / fps, twins, stage, 1, 'immersive', false);
    assert.ok(Math.abs(stage.boss.roll - Math.PI * 2) < 0.01);
    b.frame(6, twins, stage, 1, 'stable', false);
    assert.equal(stage.boss.roll, 0);
  });
test('collision requires two hands on the same musical beat', () => {
  const b = new BossPulse();
  for (const [side, time] of [
    [1, 1],
    [-1, 1.1],
    [1, 1.1],
  ])
    b.hit({ side, time, kind: 'tap' }, time);
  assert.deepEqual(
    b.waves.map(w => w.collision),
    [false, false, true]
  );
});
