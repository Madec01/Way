import test from 'node:test';
import assert from 'node:assert/strict';
import { musicMap, beatGrid, measureLoop, tempoAt, ms, tapFit, metronome, annotated, addMoment } from './music-map.js';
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

test('Tempo V3 • changed meters truncate partial bars and reset downbeats without shifting master time', () => {
  const map = musicMap(level, {
    grid: {
      bpm: 120,
      anchor: 0,
      meter: 4,
      segments: [
        { time: 5.25, bpm: 150, meter: 6, unit: 8 },
        { time: 2, bpm: 90, meter: 3, unit: 4 },
      ],
    },
  });
  const result = beatGrid(map.grid, 10);
  assert.deepEqual(result.measures, [0, 2, 4, 5.25, 7.65]);
  assert.deepEqual(result.beats.slice(0, 7), [0, 0.5, 1, 1.5, 2, 2.667, 3.333]);
  assert.equal(tempoAt(map.grid, 5.25).unit, 8);
  assert.equal(tempoAt(map.grid, 5.24).meter, 3);
  assert.deepEqual(measureLoop(map.grid, 10, 2.3, 2), { start: 2, end: 5.25 });
  assert.equal(measureLoop(map.grid, 10, 7.8, 2).end, 10);
  const chart = annotated(level, map);
  assert.deepEqual(chart.detectedBeats, level.beats);
  assert.deepEqual(chart.notes, level.notes);
  assert.deepEqual(musicMap(JSON.parse(JSON.stringify(chart))), map);
});
test('Tempo V3 • detected beats preserve microtiming across subdivisions, loops and meter changes', () => {
  const real = [0.11992, 0.61012, 1.11288, 1.50341, 2.01231, 2.48001];
  const base = { ...level, beats: real };
  const map = musicMap(base, { grid: { method: 'detected', meter: 3, anchor: 0.62 } });
  const grid = beatGrid(map.grid, 4);
  assert.deepEqual(grid.beats, real);
  assert.deepEqual(grid.measures, [real[1], real[4]]);
  assert.ok(grid.subdivisions.includes(ms((real[1] + real[2]) / 2)));
  assert.deepEqual(measureLoop(map.grid, 4, 1.25, 1), { start: real[1], end: real[4] });
  assert.ok(Math.abs(tempoAt(map.grid, 1.24).bpm - 60 / (real[3] - real[2])) < 0.001);
  const chart = annotated(base, map);
  assert.deepEqual(musicMap(JSON.parse(JSON.stringify(chart))), map);
});
test('Intentions V3 • preserve optional constraints and upgrade older markers without inventing intensity', () => {
  const old = { kind: 'instrument', time: 4, end: 7, label: 'Guitare', importance: 3 };
  const m = {
    ...old,
    time: 12,
    end: 14,
    sourceId: 'stem-gtr',
    side: -1,
    gesture: 'flow',
    forbid: 'tap',
    intensity: 0,
    effect: 'portal',
    locked: true,
    exclusive: true,
  };
  const map = musicMap(level, { version: 1, moments: [m, old] });
  assert.deepEqual(map.moments[1], m);
  assert.equal(map.moments[0].intensity, undefined);
  assert.equal(map.moments[0].locked, false);
  assert.equal(map.moments[0].side, 0);
  assert.deepEqual(musicMap(annotated(level, map)), map);
});
test('Tempo V3 • schedule detected beats and segment changes with sample-independent Web Audio starts', () => {
  const calls = [],
    buffers = [];
  const audio = {
    currentTime: 3,
    createGain: () => ({ connect() {}, gain: {} }),
    createBuffer: () => {
      const b = { getChannelData: () => new Float32Array(800) };
      buffers.push(b);
      return b;
    },
    createBufferSource: () => ({
      start(at) {
        calls.push([at, buffers.indexOf(this.buffer)]);
      },
      stop() {},
      connect() {},
      disconnect() {},
    }),
  };
  const m = metronome(audio, { origin: 3 });
  try {
    m.start({ method: 'detected', meter: 3, detected: [0.0093, 0.23459, 0.964], anchor: 0.23 }, 10, 45);
    assert.deepEqual(calls, [
      [3.0093, 0],
      [3.23459, 1],
    ]);
    calls.length = 0;
    m.start(
      { method: 'manual', meter: 4, bpm: 120, anchor: 0.02, segments: [{ time: 0.22, bpm: 90, meter: 3, unit: 4 }] },
      10,
      45
    );
    assert.deepEqual(calls, [
      [3.02, 1],
      [3.22, 1],
    ]);
  } finally {
    m.stop();
  }
});
