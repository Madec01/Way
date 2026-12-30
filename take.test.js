import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Take } from './take.js';
import { validateNotes } from './atelier.js';
const level = { track: 'boss1', name: 'Boss 1', bpm: 130, difficulty: 'normal', audio: { duration: 6, sha256: 'example' } };
test('Live • overlapping thumbs, calibration metadata and precise unquantized samples', () => {
  const t = new Take(level, 75);
  const hit = (type, id, time, x, y) => t.input(type, id, time, x, y, 800, 400);
  hit('down', 1, 0.12345, 100, 280);
  hit('down', 2, 0.12345, 600, 270);
  hit('move', 1, 0.45, 170, 130);
  hit('up', 2, 0.66, 600, 270);
  hit('up', 1, 0.72, 160, 240);
  const chart = JSON.parse(JSON.stringify(t.chart()));
  assert.deepEqual(
    chart.notes.map(n => [n.kind, n.side, n.time, n.end]),
    [
      ['flow', -1, 0.12345, 0.72],
      ['hold', 1, 0.12345, 0.66],
    ]
  );
  assert.equal(chart.take.delayMs, 75);
  assert.deepEqual(chart.take.strokes[0].points[1], { time: 0.45, x: 0.2125, y: 0.325 });
  assert.deepEqual(chart.audio, level.audio);
  assert.ok(!validateNotes(chart.notes, 6));
});
test('Live • retain fast strokes in the take while respecting recovery in the chart', () => {
  const t = new Take(level, 0);
  for (const time of [1, 1.08, 1.45]) {
    t.input('down', 1, time, 130, 220, 800, 400);
    t.input('up', 1, time + 0.05, time === 1.45 ? 240 : 130, 220, 800, 400);
  }
  const chart = t.chart();
  assert.equal(chart.take.strokes.length, 3);
  assert.deepEqual(
    chart.notes.map(n => n.kind),
    ['tap', 'cut']
  );
  assert.equal(chart.notes[1].sourceId, 'live-2');
  assert.ok(!validateNotes(chart.notes, 6));
});
test('Live • ignore count-in, stop held touches at interruption and at end of audio', () => {
  const t = new Take(level, 0);
  for (const time of [-0.6, 2, 5.5, 6]) {
    t.input('down', 1, time, 300, 200, 800, 400);
    t.stop(time + 0.8);
  }
  const c = t.chart();
  assert.deepEqual(
    c.notes.map(n => [n.time, n.end]),
    [
      [2, 2.8],
      [5.5, 6],
    ]
  );
  assert.ok(c.take.strokes.every(s => s.interrupted));
  assert.equal(t.active.size, 0);
  assert.ok(!validateNotes(c.notes, 6));
});
