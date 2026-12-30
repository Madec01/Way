import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Pilot } from './pilot.js';
import { buildCourse, pilotTarget, pilotModes } from './pilot-chart.js';
import { armCourse, flightLine, rollAt } from './aviation.js';
const read = p => JSON.parse(readFileSync('tracks/boss1/' + p + '.json'));
const score = read('pilot'),
  mix = read('flight-mix');
function build(mode, free = false) {
  const chart = buildCourse(score, mode);
  armCourse(chart, mix, free);
  return chart;
}
test('Flight mix matches master and free flight has no combat', () => {
  assert.throws(() => armCourse(buildCourse(score), { sha: 'other' }));
  for (const values of Object.values(mix.mix)) {
    assert.equal(values.length, 1201);
    assert.ok(Math.max(...values) > 0);
  }
  assert.equal(build('normal', true).events.length, 0);
});
test('3D loop, stable flight and camera-relative steering', () => {
  const peak = flightLine(49.22615, 1);
  assert.ok(Math.abs(peak.pitch - Math.PI) < 0.01);
  assert.ok(peak.y > flightLine(46.4581, 1).y + 23);
  assert.equal(rollAt(17, 0), 0);
  for (let t = 0; t <= 60; t += 0.01) {
    const a = flightLine(t, 1),
      b = flightLine(t + 0.01, 1);
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.34);
  }
  const pilot = new Pilot(build('rift'), { motion: 1 });
  pilot.move(0.5, 0, 17.9);
  assert.ok(pilot.x < -0.4);
});
test('Cockpit inertia drifts after release and brakes on reversal', () => {
  const p = new Pilot(build('normal'), { inertia: 0.75 });
  p.move(0.8, 0, 1);
  const early = p.at(1.02).x;
  assert.ok(early > 0 && early < 0.3);
  const late = p.at(1.13).x;
  assert.ok(late > early && late < 0.8);
  p.move(-1.6, 0, 1.13);
  assert.ok(p.at(1.36).x < -0.5);
});
test('Beam needs continuous pressure and destroys a system once', () => {
  for (const duration of [0.04, 0.38]) {
    const course = build('normal');
    const e = course.events.find(n => n.weapon === 'beam');
    course.events = [e];
    const p = new Pilot(course);
    p.move(e.x, e.y, e.time - 0.2);
    p.trigger(true, e.time, 2);
    p.advance(e.time + 0.02);
    assert.equal(p.hits, 0);
    p.trigger(false, e.time + duration, 2);
    p.advance(e.time + 0.4);
    assert.equal(p.hits, Number(duration > 0.3));
    assert.equal(p.broken.size, p.hits);
  }
});
for (const difficulty of Object.keys(pilotModes))
  test('Immersion • ' + difficulty + ' • timed flight at 30/60/120 Hz', () => {
    const chart = build(difficulty);
    const results = [];
    for (const fps of [30, 60, 120]) {
      const p = new Pilot(chart, { inertia: 0.42, motion: 1 });
      const commands = [];
      for (const e of chart.events) {
        for (let tick = 0; tick === 0 || e.time + tick / 60 < e.end; tick++) {
          const t = e.time + tick / 60;
          commands.push([t - (tick === 0 ? 0.19 : 0.05), pilotTarget(e, t)]);
        }
        if (e.weapon) {
          commands.push([e.time, true], [e.time + (e.hold || 0.02), false]);
        }
      }
      commands.sort((a, b) => a[0] - b[0]);
      for (let f = 0; f <= 60 * fps; f++) {
        const t = f / fps;
        while (commands.length && commands[0][0] <= t + 1e-8) {
          const [stamp, q] = commands.shift();
          if (typeof q === 'boolean') p.trigger(q, stamp, 2);
          else {
            const a = rollAt(stamp, 1),
              c = Math.cos(a),
              s = Math.sin(a),
              dx = q.x - p.x,
              dy = q.y - p.y;
            p.move(dx * c - dy * s, dx * s + dy * c, stamp);
          }
        }
        p.advance(t);
      }
      assert.ok(p.bossDown);
      assert.equal(p.peak, chart.events.length);
      results.push(p.feedback.score);
    }
    assert.equal(new Set(results).size, 1);
  });
test('A dropped frame cannot mask a valid shot behind the previous crossing', () => {
  const course = build('normal');
  const e = course.events.find(n => n.time === 23.3955);
  const p = new Pilot(course);
  p.move(e.x, e.y, e.time - 0.2);
  assert.equal(p.fire(e.time), true);
  p.advance(e.time + 0.1);
  assert.equal(p.hits, 1);
});
