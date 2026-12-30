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
  // Recover at the second ring, then earn Perfect by following the full glide.
  assert.equal(run.perfect, 0);
  for (let t = g.time; t < chart.gates[2].time; t += 1 / 60) {
    const q = samplePath(chart.path, t);
    drag('move', 6, 300 + (q.x - before) * 74.16, 150 - (q.y + 1) * 74.16, t);
  }
  run.frame(chart.gates[2].time);
  assert.equal(run.perfect, 1);
});
test('Flight • loop counts only crossings inside the selection', () => {
  const chart = { ...book, ...book.charts.normal };
  const run = new RhythmFlight(chart, { edit: { start: 21, end: 23 } });
  run.frame(100);
  assert.equal(run.index - run.first, chart.gates.filter(g => g.time >= 21 && g.time <= 23).length);
});

import { flightAttitude } from './flight-world.js';
import { route } from './flight-course.js';

test('Flight • lean follows the finger, reverses and returns to level at every refresh rate', () => {
  function steer(fps) {
    const game = new RhythmFlight({ ...book, ...book.charts.normal }, { cockpit: true, assist: true });
    const frames = [];
    game.input('down', 1, 220, 220, 0, 800, 400);
    for (let i = 0; i < 120; i++) {
      const t = i / 60;
      const x = i < 24 ? 220 + i * 2 : i < 48 ? 268 - (i - 24) * 3 : 196;
      game.input('move', 1, x, 220 - Math.min(i, 24) * 1.5, t, 800, 400);
      if (i === 48) game.input('up', 1, x, 184, t, 800, 400);
      if (i % (60 / fps) === 0) game.frame(t);
      if (i % 2 === 0) frames.push(flightAttitude(game, t, route(t), route(t + 0.7), 10));
      if (fps === 120) game.frame(t + 1 / fps);
    }
    assert.ok(frames[11].roll < -0.29 && frames[11].pitch > 0.035);
    assert.ok(frames[23].roll > 0.29);
    assert.ok(Math.abs(game.roll) < 0.01 && Math.abs(game.lift) < 0.01);
    return frames;
  }
  assert.deepEqual(steer(30), steer(60));
  assert.deepEqual(steer(60), steer(120));
});
test('Flight • drop surge, chase damping and stable horizon', () => {
  const game = { roll: 0.5, bank: 0.55, lift: -0.21, thrust: 0.7, motion: 1, cockpit: true };
  const camera = age => flightAttitude(game, 22.49, route(22.49), route(23.19), age);
  const peak = camera(0.18);
  assert.ok(peak.widen > camera(0).widen + 10);
  game.cockpit = false;
  assert.ok(Math.abs(camera(0.18).roll) < Math.abs(peak.roll));
  game.motion = 0;
  for (const key of ['yaw', 'pitch', 'roll', 'widen']) assert.ok(camera(0.18)[key] === 0);
});
for (const [i, trial] of book.trials.entries())
  for (const start of [15, 115]) {
    test('Flight • drop ' + start + ' variant ' + i + ' rewards movement on the accent', () => {
      function play(lead) {
        const run = new RhythmFlight({ ...book, ...trial }, { assist: true, edit: { start, end: start + 20 } });
        const a = samplePath(trial.path, start);
        run.input('down', 1, 220, 220, start, 800, 400);
        for (let tick = 0; tick <= 1200; tick++) {
          const t = start + tick / 60;
          if (lead !== null) {
            const p = samplePath(trial.path, t + lead);
            run.input('move', 1, 220 + (p.x - a.x) * 82.4, 220 + (p.y - a.y) * 82.4, t, 800, 400);
          }
          run.frame(t);
        }
        return run;
      }
      const exact = play(0),
        early = play(0.28),
        still = play(null);
      assert.equal(exact.perfect, exact.index - exact.first);
      assert.ok(exact.feedback.score > early.feedback.score * 1.65);
      assert.ok(early.feedback.score > still.feedback.score);
    });
  }
test('Flight • arriving early and parking at a dash cannot earn a Perfect', () => {
  const chart = { ...book, ...book.charts.normal };
  const gate = chart.gates.find(g => g.move === 'dash');
  const run = new RhythmFlight(chart, { edit: { start: gate.time - 0.8, end: gate.time + 0.1 } });
  run.x = gate.x;
  run.y = gate.y;
  run.frame(gate.time);
  assert.equal(run.effects[0].safe, true);
  assert.equal(run.effects[0].pass, false);
});
test('Steering • suppress thumb jitter, accumulate slow strokes and settle on release', () => {
  const run = new RhythmFlight({ ...book, ...book.charts.normal }, { sensitivity: 0.7, inertia: 0.65 });
  const drag = (x, t) => run.input('move', 1, x, 250, t, 844, 390);
  run.input('down', 1, 220, 250, 0, 844, 390);
  for (let i = 1; i <= 60; i++) drag(220 + 2.9 * Math.sin(i), i / 60);
  run.frame(1);
  assert.equal(run.vx, 0);
  assert.equal(run.bank, 0);
  for (let i = 1; i <= 60; i++) drag(220 + i * 0.3, 1 + i / 60);
  assert.ok(run.vx > 0.1);
  run.input('up', 1, 238, 250, 2, 844, 390);
  const released = run.vx;
  run.frame(2.4);
  assert.equal(run.vx, released);
});
test('Steering • independent travel and damping on the same 20px input', () => {
  function response(sensitivity, inertia) {
    const run = new RhythmFlight({ ...book, ...book.charts.normal }, { sensitivity, inertia });
    run.input('down', 1, 220, 250, 0, 844, 390);
    run.input('move', 1, 240, 250, 0.1, 844, 390);
    run.frame(0.125);
    const initial = run.vx;
    run.frame(1);
    return [initial, run.vx];
  }
  const low = response(0.35, 0.65),
    high = response(0.7, 0.65),
    direct = response(0.7, 0);
  assert.ok(Math.abs(low[1] * 2 - high[1]) < 0.001);
  assert.ok(high[0] < direct[0] * 0.65);
  assert.ok(high[1] > 0.14 && high[1] < 0.16);
});

for (const difficulty of Object.keys(book.charts)) {
  test('Figures • independent thumbs and drop loops • ' + difficulty, () => {
    const game = new RhythmFlight({ ...book, ...book.charts[difficulty] }, { figures: true });
    const first = game.figures[0];
    assert.ok(game.figures.length > 10);
    for (const time of book.resonance) assert.ok(game.figures.some(q => q.time === time && q.loop));
    const tap = t => {
      game.input('down', 2, 100, 300, t, 800, 400);
      game.input('up', 2, 100, 300, t + 0.02, 800, 400);
    };
    tap(first.time - 0.4);
    assert.equal(game.pointer, null);
    assert.equal(game.tricks, 0);
    game.input('down', 1, 620, 300, first.time - 0.3, 800, 400);
    game.input('move', 1, 645, 300, first.time - 0.1, 800, 400);
    const target = game.x;
    tap(first.time);
    tap(first.time + 0.12);
    assert.equal(game.x, target);
    assert.equal(game.tricks, 1);
    assert.equal(game.trick.perfect, true);
    assert.equal(game.pointer, 1);
    game.input('move', 1, 510, 260, first.time + 0.2, 800, 400);
    assert.ok(game.x < target);
    game.resetInputs();
    assert.equal(game.pointer, null);
  });
}

function joystick(profile = 'arcade', difficulty = 'normal') {
  return new RhythmFlight(
    { ...book, ...book.charts[difficulty] },
    { profile, sensitivity: 0.7, inertia: 0.65, figures: true }
  );
}
test('Joystick • held deflection, camera lag, braking, new neutral and inversion', () => {
  const g = joystick();
  const send = (op, x, y, t) => g.input(op, 4, x, y, t, 390, 844);
  send('down', 260, 650, 0);
  send('move', 283, 650, 0.05);
  g.frame(0.2);
  const first = g.vx;
  assert.ok(first > 0 && g.cameraX < first);
  g.frame(0.4);
  assert.ok(g.vx > first * 2);
  send('move', 260, 650, 0.4);
  const before = g.vx;
  g.frame(0.8);
  assert.ok(g.vx > before && g.vx - before < 0.08);
  send('up', 260, 650, 0.8);
  send('down', 290, 700, 1);
  g.settings.invert = true;
  send('move', 290, 650, 1);
  g.frame(1.1);
  assert.ok(g.vy > 0.2);
  send('up', 290, 650, 1.1);
  g.frame(1.6);
  const y = g.vy;
  g.frame(2);
  assert.ok(Math.abs(g.vy - y) < 0.00001);
  assert.ok(Math.abs(g.cameraY - y) < 0.005);
});
test('Joystick • assisted neutral never flies alone, free flight never corrects', () => {
  const a = joystick('assisted'),
    b = joystick(),
    c = joystick('assisted');
  c.settings.free = true;
  for (const g of [a, b, c]) {
    g.input('down', 3, 300, 600, 0, 390, 844);
    g.frame(15);
    assert.equal(g.vx, 0);
    assert.equal(g.vy, 0);
    g.input('move', 3, 320, 600, 15, 390, 844);
    g.frame(15.4);
  }
  assert.deepEqual([b.vx, b.vy], [c.vx, c.vy]);
  assert.ok(Math.hypot(a.vx - b.vx, a.vy - b.vy) > 0.01);
});
for (const profile of ['arcade', 'assisted']) {
  for (const difficulty of Object.keys(book.charts)) {
    test('Stick • ' + profile + ' • ' + difficulty + ' • Boss 1, 50px at 30/60/120Hz', () => {
      function run(fps) {
        const g = joystick(profile, difficulty);
        g.input('down', 1, 290, 630, 0, 390, 844);
        for (let i = 0; i < g.end * 120; i++) {
          const t = i / 120;
          if (i % 2 === 0) {
            g.advance(t); // Read the same physics tick before computing each synthetic thumb input.
            const p = samplePath(g.chart.path, t + 0.067);
            const dx = p.x - g.vx,
              dy = p.y - g.vy;
            const d = Math.hypot(dx, dy);
            const travel = Math.min(50, d * 225);
            g.input('move', 1, 290 + (travel * dx) / (d || 1), 630 + (travel * dy) / (d || 1), t, 390, 844);
          }
          if (i % (120 / fps) === 0) g.frame(t);
        }
        g.frame(g.end);
        assert.ok(g.hits >= g.chart.gates.length * 0.97, g.hits + '/' + g.chart.gates.length);
        return g.feedback;
      }
      assert.deepEqual(run(30), run(60));
      assert.deepEqual(run(60), run(120));
    });
  }
}
