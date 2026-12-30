import test from 'node:test';
import assert from 'node:assert/strict';
import { musicMap, beatGrid, ms, tapFit, metronome, annotated, addMoment } from './music-map.js';
const level = {
  bpm: 130,
  beats: [0.2, 0.658, 1.127],
  audio: { duration: 150, sha256: 'example' },
  notes: [{ time: 1.123 }],
  take: { strokes: [] },
};
test('Tempo • recover a 130 BPM pulse and first downbeat with jitter and a missing tap', () => {
  const times = [0, 1, 2, 3, 5, 6, 7, 8, 9].map((n, i) => 2.56 + (n * 60) / 130 + (i === 2 ? 0.045 : i === 5 ? -0.015 : 0));
  const fit = tapFit(times, musicMap(level).grid);
  assert.equal(fit.bpm, 130);
  assert.equal(fit.anchor, 2.56);
  assert.equal(fit.method, 'tap');
  assert.equal(tapFit([1, 1.4], fit), null);
});
test('Measures • offset grid extends before anchor with no drift at the end', () => {
  const grid = beatGrid({ bpm: 130, anchor: 2.56, meter: 3 }, 150);
  assert.equal(grid.measures[0], ms(2.56 - (3 * 60) / 130));
  assert.ok(grid.measures.includes(2.56));
  assert.ok(grid.beats.includes(ms(2.56 + (310 * 60) / 130)));
  assert.ok(grid.subdivisions.includes(ms(2.56 + 15 / 130)));
  assert.ok(grid.beats.every(t => t >= 0 && t < 150));
});
test('Markers • preserve natural beats, audio and raw strokes. Clip regions, sort and round-trip JSON', () => {
  const map = musicMap(level);
  addMoment(map, 'calm', 146, 152, 150);
  addMoment(map, 'instrument', 3.44, 3.54, 150, 'Basse');
  const report = annotated(level, map);
  assert.deepEqual(report.beats, level.beats);
  assert.deepEqual(musicMap(JSON.parse(JSON.stringify(report))), map);
  assert.equal(map.moments[0].end, 3.44);
  assert.equal(map.moments[1].end, 150);
  map.grid = { method: 'manual', bpm: 119.5, anchor: 0.19, meter: 4 };
  const change = annotated(level, map);
  assert.equal(change.bpm, 119.5);
  assert.equal(change.beats[0], 0.19);
  assert.equal(level.bpm, 130);
  assert.deepEqual(change.take, level.take);
  assert.deepEqual(change.notes, level.notes);
});
test('Web Audio • metronome scheduled on clock origin and loop wrap, no click in pre-roll', () => {
  const calls = [];
  const audio = {
    currentTime: 12,
    createGain: () => ({ connect() {}, gain: {} }),
    createBuffer: () => ({ getChannelData: () => new Float32Array(800) }),
    createBufferSource: () => ({
      start(at) {
        calls.push(at);
      },
      stop() {},
      connect() {},
      disconnect() {},
    }),
  };
  const clock = { origin: 12.5 };
  const m = metronome(audio, clock);
  try {
    const grid = { bpm: 120, anchor: 0, meter: 4 };
    m.start(grid, 10, 50);
    assert.deepEqual(calls, []);
    clock.origin = 8.13;
    m.start(grid, 10, 50, { start: 2, end: 4 });
    assert.deepEqual(calls, [12.13]);
  } finally {
    m.stop();
  }
});
