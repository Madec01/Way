import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MusicalDeck, deckChart, point } from './deck.js';
import { checkDeck } from './deck-editor.js';
const book = JSON.parse(readFileSync('tracks/boss1/deck.json'));
function session(difficulty, solo, left, lesson = false) {
  const settings = { solo, difficulty, left, lesson, size: 1, raise: 0 };
  return new MusicalDeck(deckChart({}, book, settings), settings);
}
for (const difficulty of Object.keys(book.charts))
  for (const solo of [true, false])
    for (const fps of [30, 60, 120]) {
      test('Cabine ' + [difficulty, solo ? 'solo' : 'duo', fps].join(' '), () => {
        const g = session(difficulty, solo, fps === 30);
        const { notes } = g.deck;
        const [w, h] = fps === 60 ? [390, 844] : [844, 390];
        g.layout(w, h);
        assert.equal(checkDeck(notes, solo, book.duration), '');
        const events = [];
        for (const n of notes) {
          const p = g.deck.pads[n.side];
          function input(type, t, dx = 0, dy = 0) {
            const { x, y } = point(p, n, t);
            assert.ok(x > 0 && x < w && y > 0 && y < h);
            events.push({ t, play: () => g.input(type, n.side, x + dx, y + dy, t, w, h) });
          }
          input('down', n.time - (n.kind === 'cut' ? 0.045 : 0));
          if (n.kind === 'cut') input('move', n.time, 30 * Math.cos(n.direction), 30 * Math.sin(n.direction));
          if (n.path) for (let t = n.time; t < n.end; t += 1 / fps) input('move', t);
          input('up', n.end + 0.001);
        }
        events.sort((a, b) => a.t - b.t);
        let i = 0;
        for (let f = 0; f < (book.duration + 0.5) * fps; f++) {
          const t = f / fps;
          while (i < events.length && events[i].t <= t) events[i++].play();
          g.advance(t);
        }
        assert.equal(g.index, notes.length);
        assert.equal(g.peak, notes.length, JSON.stringify(notes.find(n => n.result === 'miss')));
        assert.ok(g.feedback.accuracy > 0.985);
      });
    }
test('Cabine • récupération, erreur et reprise sans effacer le score', () => {
  const g = session('normal', false, false);
  g.layout(844, 390);
  const n = g.deck.notes.find(n => n.path);
  const touch = (type, t) => {
    const a = point(g.deck.pads[n.side], n, t);
    g.input(type, 1, a.x, a.y, t, 844, 390);
  };
  touch('down', n.time);
  for (let t = n.time; t < n.end; t += 0.05) {
    if (t > n.time + 1 && t < n.time + 1.15) g.resetInputs();
    else touch(g.active.size ? 'move' : 'down', t);
    g.advance(t);
  }
  g.advance(n.end + 0.01);
  assert.equal(g.hits, 1);
  assert.ok(g.feedback.score > 0);
  assert.equal(g.feedback.combo, 1);
  g.advance(book.duration);
  assert.equal(g.feedback.combo, 0);
  assert.equal(g.index, g.deck.notes.length);
});
test('Cockpit • leçon un pouce, sans simultanéité', () => {
  const g = session('accessible', true, true, true);
  assert.ok(g.deck.notes.every((n, i, a) => n.side === -1 && (!i || n.time > a[i - 1].end + 0.4)));
  assert.equal(new Set(g.deck.notes.map(n => n.stage)).size, 5);
});
test('Cockpit • altitude and size controls keep both hands inside each half', () => {
  for (const [w, h] of [
    [320, 568],
    [740, 360],
    [360, 740],
    [1024, 768],
    [640, 640],
  ]) {
    for (const raise of [-0.12, 0.65]) {
      const g = session('rift', false, true);
      g.settings.raise = raise;
      g.settings.size = 1.12;
      g.layout(w, h);
      for (const n of g.deck.notes) {
        const p = g.deck.pads[n.side];
        assert.ok(p.y + p.r <= h && p.x - p.r > 0 && p.x + p.r < w);
        for (const k of n.path ?? []) {
          const q = point(p, n, k.time);
          assert.ok((q.x - w / 2) * n.side > 0 && q.x > 0 && q.x < w && q.y > 0 && q.y < h);
        }
      }
    }
  }
});
test('Cockpit • mauvais sens de coupe et toucher trop tôt', () => {
  const g = session('expert', false, false);
  g.layout(844, 390);
  const n = g.deck.notes.find(n => n.kind === 'cut');
  const { x, y } = g.deck.pads[n.side];
  g.input('down', 1, x, y, n.time - 1, 844, 390);
  assert.equal(g.active.size, 0);
  g.input('down', 1, x, y, n.time - 0.05, 844, 390);
  g.input('move', 1, x - 40 * Math.cos(n.direction), y - 40 * Math.sin(n.direction), n.time, 844, 390);
  g.advance(n.time + 0.3);
  assert.equal(n.result, 'miss');
});
