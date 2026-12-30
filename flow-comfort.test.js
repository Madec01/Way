import test from 'node:test';
import assert from 'node:assert/strict';
import { Gestures } from './resonance.js';
import { Session, target } from './orbs.js';
import { fitThumbs } from './boss-pulse.js';

for (const side of [-1, 1])
  for (const tapFirst of [true, false]) {
    test('Flow camera stays continuous through a second tap ' + [side, tapFirst], () => {
      const actual = new Gestures(),
        reference = new Gestures();
      const tap = () => {
        actual.input('down', 2, -side * 0.65, 0.6, 0.1);
        actual.grab(2, 'tap');
      };
      if (tapFirst) tap();
      for (const g of [reference, actual]) {
        g.input('down', 1, side * 0.4, 0.65, 0.1);
        g.grab(1, 'flow');
        g.input('move', 1, side * 0.58, 0.5, 0.5);
      }
      if (!tapFirst) tap();
      assert.deepEqual(actual.read(0.52), reference.read(0.52));
      actual.input('move', 2, -side * 0.71, 0.67, 0.55);
      for (const g of [reference, actual]) g.input('move', 1, side * 0.63, 0.49, 0.56);
      assert.deepEqual(actual.read(0.57), reference.read(0.57));
      actual.input('up', 2, 0, 0, 0.58);
      assert.deepEqual(actual.read(0.59), reference.read(0.59));
    });
  }

function play(hz, exit, miss = 0) {
  const size = { width: 390, height: 844 };
  const s = new Session([
    {
      kind: 'flow',
      side: 1,
      time: 1,
      end: 3,
      path: [
        { time: 1, x: 0.65, y: 0.8 },
        { time: 3, x: 0.85, y: 0.3 },
      ],
    },
    { kind: 'tap', side: -1, time: 2 },
  ]);
  fitThumbs(s.notes, 0.87);
  const [n, tap] = s.notes;
  for (let i = 0; i <= 2 * hz; i++) {
    const t = 1 + i / hz,
      p = target(size.width, size.height, n, t);
    if (!i) s.press(1, t, 1, p.x, p.y, p.r, size);
    else s.move(1, t, p.x + (miss && t >= 3 - miss ? 180 : 0), p.y);
    if (i === hz) {
      const a = target(size.width, size.height, tap, t);
      s.press(-1, t, 2, a.x, a.y, a.r, size);
      s.release(2, t + 0.07);
    }
    if (t >= exit) {
      s.release(1, t);
      break;
    }
    s.tick(t);
  }
  s.tick(3.5);
  assert.equal(tap.value, 1);
  return n.value;
}
for (const hz of [30, 60, 120])
  test('Thumb Flow + Tap, ' + hz + ' Hz', () => {
    assert.equal(play(hz, Infinity), 1);
    assert.ok(play(hz, 2.77) > 0 && play(hz, 2.77) < 1);
    assert.ok(play(hz, 3, 0.08) > 0 && play(hz, 3, 0.08) < 1);
    assert.equal(play(hz, 3, 0.7), 0);
    assert.equal(play(hz, 2.3), 0);
  });

test('Short mobile ribbons still need movement', () => {
  const size = { width: 390, height: 844 };
  const path = [{ time: 1, x: .72, y: .7 }, { time: 3, x: .78, y: .7 }];
  const s = new Session([{ kind: 'flow', path, time: 1, end: 3, side: 1 }]);
  fitThumbs(s.notes, .87);
  const n = s.notes[0], p = target(size.width, size.height, n, 1);
  s.press(1, 1, 1, p.x, p.y, p.r, size);
  s.tick(3);
  assert.equal(n.reason, 'outside');
});
