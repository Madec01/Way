import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { instrumentalArrangement } from './boss1.js';
import { routeTimes } from './itinerary.js';
import { loadSources, tides, channels } from './offline/tides.mjs';

const read = file => readFileSync('tracks/attraction2/' + file);
const data = loadSources();
const { chart, lights, lanes, sha256 } = data;
const score = JSON.parse(read('tides.json'));

test('Attraction • master, released analyses and full visual export', () => {
  assert.equal(sha256, '534f0413bb523e3d3b63fc6d070c16793d99698a545afee877d75c81dbf5b75c');
  for (const [file, hash] of Object.entries({
    'voices.json': '5ca278299345f16b1a0567a79c46644c1bc5ba2c98dbdb2d108555e196d8db2c',
    'instruments.json': '498d5303eb519f14d80ace3291f70329f3611a5be69c47a6cbe5b389b68690a6',
    'voyage.rift.json': 'da2563c5de6da8dd6a1b785c1f99798568f47bd5863fd62d2438ea4838548a14',
    'performance.json': '1dd65e8cc7854330c7bc355521805a90da23dde596cecd639fe76e5c044992f6',
  }))
    assert.equal(createHash('sha256').update(read(file)).digest('hex'), hash, file);
  assert.equal(chart.audio.duration, 166.25351473922902);
  assert.equal(chart.bpm, 130.5767);
  assert.deepEqual(tides(data), score);
  assert.deepEqual(score.lights, lights);
  assert.equal(lights.length, 5);
  for (const lane of lights) {
    assert.equal(lane.length, 3326);
    assert.ok(lane.every(v => Number.isInteger(v) && v >= 0 && v <= 255));
  }
  assert.equal(score.phase.length, 3326);
  assert.equal(score.melody.length, 3326);
  assert.equal(score.phase[0], 0);
  for (let i = 1; i < score.phase.length; i++) {
    const distance = score.phase[i] - score.phase[i - 1];
    assert.ok(Math.abs(distance - (0.84 * (lights[3][i] + lights[3][i - 1])) / 10200) < 0.000011);
    assert.ok(Math.abs(score.melody[i] - score.melody[i - 1]) < 0.1);
  }
  assert.ok(Math.min(...score.melody) < 0.3 && Math.max(...score.melody) > 0.7);
});

test('Attraction • ten sources and alignment of every onset and release', () => {
  const sources = JSON.parse(read('instruments.json')).sources;
  assert.equal(sources.length, 10);
  const midi = { 'bass-midi': 0.04, 'drums-midi': 0.033, 'fx-midi': 0.035, 'percussion-midi': 0.036, 'synth-midi': 0.037 };
  assert.deepEqual(Object.keys(lanes), [...channels, ...Object.keys(midi)]);
  for (const { id, offset, events } of sources) {
    assert.equal(offset, midi[id] ?? 0);
    assert.equal(lanes[id].length, events.length);
    events.forEach((e, i) => {
      assert.equal(lanes[id][i].time, e.time + offset);
      assert.equal(lanes[id][i].end, e.end + offset);
    });
  }
  assert.deepEqual(channels, ['drums', 'bass', 'percussion', 'synth', 'other']);
  assert.deepEqual(
    channels.map(id => lanes[id].length),
    [527, 354, 11, 632, 85]
  );
  for (const [k, id] of channels.entries()) {
    const rises = lights.map(row =>
      lanes[id].reduce((sum, { time }) => {
        const i = Math.floor(time * 20);
        return sum + (i > 0 && i < row.length - 1 ? row[i + 1] - row[i - 1] : 0);
      }, 0)
    );
    assert.equal(rises.indexOf(Math.max(...rises)), k);
  }
  assert.equal(lights[1].findIndex(Boolean), 299);
  assert.equal(lights[2].findIndex(Boolean), 817);
  assert.equal(lights[3].findIndex(Boolean), 0);
});

test('Attraction • exact route, kicks and two separate runs of peripheral onsets', () => {
  assert.deepEqual(routeTimes(chart.track, chart.beats, chart.fx), [0, 28.9342, ...score.drops]);
  assert.deepEqual(score.drops, [56.076, 103.864, 147.968]);
  assert.equal(new Set(score.kicks).size, 53);
  assert.deepEqual(
    score.kicks,
    chart.fx.filter(e => e.type === 'kick').map(e => e.time)
  );
  assert.deepEqual(
    score.kicks.filter(t => t >= 96.9585 && t <= 109.372),
    [104.776, 107.532, 108.452]
  );
  assert.deepEqual(
    score.percussion,
    [40.88977, 41.80862, 42.72346, 43.64432, 97.86262, 98.78147, 99.70233, 100.62319, 101.54204, 102.4629, 103.38175]
  );
});

test('Attraction • all five voices pages in original Duo and Solo order', () => {
  const book = JSON.parse(read('voices.json'));
  assert.equal(book.edition, 69);
  const lengths = { accessible: [140, 135], normal: [265, 243], expert: [343, 309], rift: [476, 426], voyage: [201, 151] };
  for (const [mode, counts] of Object.entries(lengths)) {
    const arranged = instrumentalArrangement(chart, book, mode);
    assert.deepEqual([arranged.notes.length, arranged.soloNotes.length], counts);
    assert.deepEqual(arranged.notes, book.charts[mode].notes);
    assert.deepEqual(arranged.soloNotes, book.charts[mode].soloNotes);
    assert.equal(arranged.fx, chart.fx);
  }
  const { notes } = book.charts.normal;
  for (const t of score.drops)
    assert.deepEqual(
      notes.filter(n => n.time === t).map(n => n.kind),
      ['tap', 'tap']
    );
  const { kind, time, end } = notes.at(-1);
  assert.deepEqual([kind, time, end], ['hold', 164.282, 165.1192]);
});
