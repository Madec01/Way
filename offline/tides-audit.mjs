import { loadSources, channels } from './tides.mjs';
import { routeTimes } from '../itinerary.js';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const { sha256, lights, chart, lanes } = loadSources();
const boundaries = [...routeTimes(chart.track, chart.beats, chart.fx), chart.audio.duration];
const range = (start, end) =>
  channels.map(id => {
    const events = lanes[id].filter(({ time }) => time >= start && time < end);
    const mean = values => (values.length ? +(values.reduce((a, b) => a + b, 0) / values.length).toFixed(2) : null);
    const rows = lights.map(row => {
      const indices = events.map(e => Math.floor(e.time * 20)).filter(i => i > 0 && i < row.length - 1);
      const values = row.slice(Math.ceil(start * 20), Math.ceil(end * 20));
      return {
        before: mean(indices.map(i => row[i - 1])),
        after: mean(indices.map(i => row[i + 1])),
        rise: mean(indices.map(i => row[i + 1] - row[i - 1])),
        zeroSamples: values.filter(v => !v).length,
        mean: mean(values),
      };
    });
    return { id, attacks: events.length, rows };
  });
const overlap = (a, b) => a.filter(t => b.some(u => Math.abs(t - u) <= 0.03)).length;
const times = (id, pitch) => lanes[id].filter(e => !pitch || e.pitch === pitch).map(e => e.time);
const cues = kind => chart.fx.filter(e => e.type === kind).map(e => e.time);
const matches = {};
for (const [kind, pitch] of [
  ['kick', 36],
  ['snare', 38],
]) {
  const fx = cues(kind),
    audio = times('drums'),
    midi = times('drums-midi', pitch);
  matches[kind] = {
    fx: fx.length,
    audio: overlap(fx, audio),
    midi: overlap(fx, midi),
    midiTotal: midi.length,
    midiWithAudioOutsideFx: overlap(
      midi.filter(t => !overlap([t], fx)),
      audio
    ),
    percussion: overlap(fx, times('percussion')),
  };
}
matches.percussionMidi = overlap(times('percussion'), times('percussion-midi'));
const verified = [];
if (process.env.STEMS) {
  const { sources } = JSON.parse(readFileSync('tracks/attraction2/instruments.json'));
  for (const [i, id] of channels.entries()) {
    const s = sources.find(item => item.id === id);
    for (const [sub, expected] of [
      ['', s.originalSha256],
      ['aligned', s.sha256],
    ]) {
      const dir = join(process.env.STEMS, sub);
      const file = readdirSync(dir).find(f => f.startsWith(String(i)) && f.endsWith('.mp3'));
      assert.equal(
        createHash('sha256')
          .update(readFileSync(join(dir, file)))
          .digest('hex'),
        expected
      );
    }
    verified.push(id);
  }
}
console.log(
  JSON.stringify(
    {
      sha256,
      verified,
      channels,
      matches,
      all: range(0, boundaries.at(-1)),
      windows: boundaries.slice(1).map((end, i) => ({ start: boundaries[i], end, sources: range(boundaries[i], end) })),
    },
    null,
    2
  )
);
