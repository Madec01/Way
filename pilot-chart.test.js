import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildCourse, pilotModes, pilotTarget, validateCourse } from './pilot-chart.js';
const source = JSON.parse(readFileSync('tracks/boss1/pilot.json'));
const analysis = JSON.parse(readFileSync('tracks/boss1/analysis.json'));
const editions = Object.keys(pilotModes);
test('PILOT • shared master, independent timings and drop', () => {
  const initial = JSON.stringify(source);
  assert.equal(source.audio.sha256, analysis.audio.sha256);
  assert.equal(source.duration, 60);
  assert.equal(source.type, 'rift-pilot');
  assert.equal(source.events.find(e => e.kind === 'portal').time, analysis.sections.find(e => e.kind === 'drop').time);
  assert.deepEqual(
    source.beats,
    analysis.beats.filter(t => t < source.duration)
  );
  assert.doesNotMatch(initial, /pitch|midi\/|stems\/|\.mid|\.mp3|velocity|chroma|studio/);
  let previous = [];
  for (const name of editions) {
    const c = buildCourse(source, name);
    assert.ok(c.events.length > previous.length);
    for (const e of previous) {
      const current = c.events.find(q => q.id === e.id);
      assert.equal(current.time, e.time);
      assert.ok(current.r <= e.r);
      assert.ok(current.approach <= e.approach);
    }
    previous = c.events;
  }
  assert.equal(JSON.stringify(source), initial);
});
for (const name of editions) {
  test('PILOT • ' + name + ' • a bounded trajectory passes through every centre', () => {
    const course = buildCourse(source, name),
      events = course.events;
    assert.deepEqual(validateCourse(course), []);
    assert.ok(events[0].time > 2);
    assert.ok(events.at(-1).time < course.duration - 0.5);
    assert.equal(events.filter(e => e.kind === 'portal').length, 2);
    assert.equal(events.filter(e => e.kind === 'flow').length, 3);
    assert.ok(events.filter(e => Math.hypot(e.x, e.y) > e.r).length >= events.length * 0.4);
    let last = { time: 0, x: 0, y: 0 };
    for (const e of events) {
      assert.ok(
        e.source && e.approach >= 2.6 && e.amplitude >= 0 && e.amplitude <= 1 && e.importance >= 0 && e.importance <= 1
      );
      const points = e.path ?? [e];
      // Velocity and acceleration extrema of the cosine segments are analytic.
      // Permit 100 ms reaction delay for each independent change of target.
      for (const [i, p] of points.entries()) {
        const delta = p.time - last.time - (i ? 0 : 0.1),
          distance = Math.hypot(p.x - last.x, p.y - last.y);
        assert.ok(delta > 0 && (distance * Math.PI) / (2 * delta) < 3, e.id);
        assert.ok((distance * Math.PI ** 2) / (2 * delta * delta) < 14, e.id);
        assert.ok(Math.max(Math.abs(p.x), Math.abs(p.y)) < 0.8);
        last = p;
      }
    }
  });
  test('PILOT • ' + name + ' • flow at 30, 60 and 120 fps', () => {
    for (const e of buildCourse(source, name).events.filter(e => e.path)) {
      const sample = {};
      for (const key of e.path) {
        assert.equal(pilotTarget(e, key.time, sample), sample);
        assert.ok(Math.hypot(key.x - sample.x, key.y - sample.y) < 1e-8);
      }
      for (const fps of [30, 60, 120]) {
        for (let i = 0; i <= (e.end - e.time) * fps; i++) {
          const t = e.time + i / fps;
          const now = pilotTarget(e, t),
            next = pilotTarget(e, t + 1 / fps);
          assert.ok(Math.hypot(now.x - next.x, now.y - next.y) < e.r * 0.25);
        }
      }
    }
  });
}
test('PILOT • editor rejects impossible transitions and malformed paths', () => {
  const valid = buildCourse(source, 'rift');
  const malformed = structuredClone(valid);
  malformed.events.find(e => e.path).path[1].time = 0;
  assert.ok(validateCourse(malformed).length);
  const conflict = structuredClone(valid);
  conflict.events[1].time = conflict.events[1].end = conflict.events[0].time;
  assert.ok(validateCourse(conflict).length);
  const impossible = structuredClone(valid);
  const i = impossible.events.findIndex((e, i, a) => i && e.time - a[i - 1].end < 0.47);
  impossible.events[i].x = 0.8;
  impossible.events[i - 1].x = -0.8;
  assert.ok(validateCourse(impossible).length);
  assert.throws(() => buildCourse({ ...source, type: 'rift' }));
  assert.throws(() => buildCourse(source, '__proto__'));
});
