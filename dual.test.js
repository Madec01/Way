import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deckChart, MusicalDeck, point } from './deck.js';
const read = n => JSON.parse(readFileSync('tracks/boss1/' + n + '.json'));
const book = { ...read('deck'), dual: read('dual') };
function game(difficulty = 'normal', left = false) {
  const settings = { dual: true, difficulty, left, motion: 0.45 };
  return new MusicalDeck(deckChart({}, book, settings), settings);
}
for (const difficulty of Object.keys(book.dual.charts)) {
  const notes = book.dual.charts[difficulty];
  test('Dual • ' + difficulty + ' • roles and timing', () => {
    const until = {};
    for (const n of notes) {
      assert.equal(n.side, ['fire', 'bank'].includes(n.control) ? 1 : -1);
      assert.ok(n.time >= 0 && n.end <= 30 && n.time >= (until[n.side] ?? -2) + (n.path ? 1.8 : 0.28), n.id);
      until[n.side] = n.end;
      if (n.control === 'bank') assert.ok(n.path.every(p => p.y === 0));
      if (n.control === 'turbo') assert.equal(n.end, 22.49);
      if (difficulty === 'accessible') assert.ok(!notes.some(a => a !== n && a.time < n.end && a.end > n.time));
    }
    assert.deepEqual(new Set(notes.map(n => n.control)), new Set(['lift', 'fire', 'bank', 'turbo']));
  });
  for (const fps of [30, 60, 120])
    for (const left of [false, true])
      test('Dual ' + [difficulty, fps, left].join(' '), () => {
        const g = game(difficulty, left);
        const [w, h] = fps === 60 ? [390, 844] : [844, 390];
        g.layout(w, h);
        const events = [];
        for (const n of g.deck.notes) {
          const p = g.deck.pads[n.side];
          function event(t, type) {
            const { x, y } = point(p, n, t);
            assert.ok(y > 0 && y < h && x > 0 && x < w && (x - w / 2) * n.side > 0);
            events.push({ t, run: () => g.input(type, n.side, x, y, t, w, h) });
          }
          event(n.time, 'down');
          if (n.path) for (let t = n.time + 1 / fps; t < n.end; t += 1 / fps) event(t, 'move');
          event(n.end + 0.001, 'up');
        }
        events.sort((a, b) => a.t - b.t);
        let i = 0;
        for (let f = 0; f <= 30 * fps; f++) {
          const t = f / fps;
          while (i < events.length && events[i].t <= t) events[i++].run();
          g.advance(t);
        }
        assert.equal(g.hits, notes.length);
        assert.equal(g.feedback.accuracy, 1);
      });
}
test('Dual • free flight, combined axes and spring return', () => {
  const g = game();
  g.layout(844, 390);
  const a = g.deck.pads[-1],
    b = g.deck.pads[1];
  g.advance(0);
  g.input('down', 1, a.cx, a.cy, 0, 844, 390);
  g.input('down', 2, b.cx, b.cy, 0, 844, 390);
  g.input('move', 1, a.cx, a.cy - a.ry, 0.1, 844, 390);
  g.input('move', 2, b.cx + b.rx, b.cy, 0.1, 844, 390);
  g.advance(0.1);
  assert.ok(g.bank > 0.4 && g.pitch < -0.07);
  const bank = g.bank;
  g.input('up', 2, b.cx, b.cy, 0.11, 844, 390);
  g.advance(0.2);
  assert.ok(g.bank > 0 && g.bank < bank);
});
test('Dual • finger resting on the stick before launch', () => {
  const g = game();
  g.layout(844, 390);
  const p = g.deck.pads[-1];
  g.input('down', 1, p.cx, p.cy, 3, 844, 390);
  g.advance(4.47);
  assert.equal(g.active.get(1).control, 'lift');
});
