import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RhythmFlight } from './rhythm-flight.js';
import { samplePath } from './flight-path.js';
const book = JSON.parse(readFileSync('tracks/boss1/flight.json'));
function fly(difficulty, fps, cockpit, portrait) {
  const chart = { ...book, ...book.charts[difficulty] };
  const run = new RhythmFlight(chart, { assist: true, cockpit });
  const { x, y } = samplePath(chart.path, 0);
  const w = portrait ? 390 : 844,
    h = portrait ? 844 : 390;
  run.input('down', 1, 200, 270, 0, w, h);
  for (let tick = 0; tick < chart.duration * 120; tick++) {
    const t = tick / 120;
    if (tick % 2 === 0) {
      const p = samplePath(chart.path, t);
      run.input('move', 1, 200 + (p.x - x) * 80.34, 270 + (p.y - y) * 80.34, t, w, h);
    }
    if (tick % (120 / fps) === 0 && !(t > 21 && t < 24)) run.frame(t);
  }
  run.frame(chart.duration);
  assert.equal(run.peak, chart.gates.length);
  assert.ok(run.feedback.accuracy > 0.985);
  return run.feedback;
}
for (const diff of Object.keys(book.charts))
  test('Flight • ' + diff + ' • same finger at 30, 60 and 120 fps, across camera, resize and missed frames', () => {
    const score = fly(diff, 30, false, true);
    assert.deepEqual(fly(diff, 60, true, false), score);
    assert.deepEqual(fly(diff, 120, false, false), score);
  });
test('Flight • relative, inverted, single pointer, hold after release, recovery', () => {
  const chart = { ...book, ...book.charts.normal };
  const run = new RhythmFlight(chart, { invert: true });
  const drag = (type, id, x, y, t) => run.input(type, id, x, y, t, 740, 360);
  drag('down', 9, 210, 262, 0);
  drag('move', 5, 400, 0, 0);
  assert.equal(run.x, run.vx);
  drag('move', 9, 400, 400, 0.5);
  run.frame(4.5);
  assert.equal(run.hits, 0);
  assert.ok(run.vy < -0.95);
  drag('up', 9, 400, 400, 5);
  const before = run.vx;
  drag('down', 7, 98, 150, 5.1);
  run.frame(5.2);
  assert.equal(run.vx, before);
  run.resetInputs();
  const g = chart.gates[1];
  drag('down', 6, 300, 150, 5.22);
  drag('move', 6, 300 + (g.x - run.vx) * 74.16, 150 - (g.y - run.vy) * 74.16, 5.23);
  run.frame(g.time);
  assert.equal(run.feedback.combo, 1);
  assert.equal(run.perfect, 1);
});
test('Flight • loop counts only crossings inside the selection', () => {
  const chart = { ...book, ...book.charts.normal };
  const run = new RhythmFlight(chart, { edit: { start: 21, end: 23 } });
  run.frame(100);
  assert.equal(run.index - run.first, chart.gates.filter(g => g.time >= 21 && g.time <= 23).length);
});
