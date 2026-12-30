import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildCourse, pilotModes, pilotTarget } from './pilot-chart.js';
import { Pilot } from './pilot.js';

const source = JSON.parse(readFileSync('tracks/boss1/pilot.json'));
const ring = (time, x) => ({ time, end: time, x, y: 0, kind: 'ring', r: 0.3 });

test('PILOT • full Boss 1 flights score equally at 30, 60 and 120 fps', () => {
  for (const name of Object.keys(pilotModes)) {
    const chart = buildCourse(source, name);
    const commands = [];
    for (const e of chart.events) {
      for (let i = 0; e.time + i / 120 < e.end; i++) {
        const t = e.time + i / 120;
        commands.push({ t, ...pilotTarget(e, t) });
      }
      commands.push({ t: e.end, ...pilotTarget(e, e.end) });
    }
    const scores = [];
    for (const hz of [30, 60, 120]) {
      let j = 0;
      const game = new Pilot(chart);
      for (let frame = 0; frame <= hz * chart.duration; frame++) {
        const t = frame / hz;
        while (j < commands.length && commands[j].t <= t + 1e-7) {
          const q = commands[j++];
          game.move(q.x - game.x, q.y - game.y, q.t);
        }
        game.frame(null, 0, 0, t, t + 0.067);
      }
      assert.equal(game.feedback.accuracy, 1);
      assert.equal(game.feedback.combo, chart.events.length);
      assert.equal(game.index, chart.events.length);
      scores.push(game.feedback.score);
    }
    assert.equal(new Set(scores).size, 1);
  }
});
test('PILOT • motion after the beat cannot undo a collision even on a skipped frame', () => {
  const game = new Pilot({ events: [ring(1, 0.6), ring(2, 0.6)] });
  game.advance(0.98);
  game.move(0.6, 0, 1.001);
  game.advance(1.1);
  assert.equal(game.feedback.score, 0);
  assert.equal(game.feedback.message, 'Contact');
  game.advance(2.07);
  assert.equal(game.feedback.combo, 1);
  assert.equal(game.feedback.accuracy, 0.5);
});
test('PILOT • relative one-finger input, screen limits, keyboard and pause', () => {
  const game = new Pilot({ events: [] });
  for (const [w, h] of [
    [360, 800],
    [844, 390],
  ]) {
    game.input('down', 1, 10, 20, 0, w, h);
    game.input('down', 2, 100, 20, 0, w, h);
    game.input('move', 2, 200, 30, 0, w, h);
    assert.equal(game.x, 0);
    game.input('move', 1, w, h, 0, w, h);
    assert.deepEqual([game.x, game.y], [1, 1]);
    game.input('up', 1, w, h, 0, w, h);
    game.move(-1, -1, 0);
  }
  game.advance(0);
  game.key('ArrowRight', true);
  game.advance(0.2);
  assert.ok(Math.abs(game.x - 0.64) < 1e-6);
  game.resetInputs();
  game.advance(0.2);
  game.advance(0.9);
  assert.ok(Math.abs(game.x - 0.64) < 1e-6);
});
test('PILOT • sustained corridor requires continuous tracking, ZEN keeps no records', () => {
  const path = [
    { time: 1, x: -0.6, y: 0 },
    { time: 3, x: 0.6, y: 0 },
  ];
  const chart = { events: [{ time: 1, end: 3, path, kind: 'flow', r: 0.22 }] };
  const game = new Pilot(chart);
  game.move(-0.6, 0, 1);
  game.move(1.2, 0, 3);
  game.advance(3);
  assert.equal(game.feedback.score, 0);
  const zen = new Pilot({ events: [ring(1, 0)] }, { zen: true });
  zen.advance(1);
  assert.equal(zen.feedback.score, 0);
  assert.equal(zen.feedback.combo, 0);
  assert.equal(zen.feedback.message, '');
});
