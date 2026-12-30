// node offline/flight.mjs /path/to/Boss1-stems-midi.analysis.json
// Only the performance, selected source IDs and five light envelopes ship.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const read = p => JSON.parse(fs.readFileSync(p));
const root = 'tracks/boss1/';
const stems = read(process.argv[2]),
  master = read(root + 'analysis.json');
const { duration, sha256 } = stems.audio;
assert.equal(sha256, master.audio.sha256);
const round = t => +t.toFixed(5);
const clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x));
const data = Object.fromEntries(
  stems.sources.map(s => [s.id, s.events.map(e => ({ ...e, time: round(e.time + s.offset), end: round(e.end + s.offset) }))])
);
const events = (s, type) => data[s].filter(e => e.type === type);
const closest = (rows, time) => rows.reduce((a, b) => (Math.abs(a.time - time) < Math.abs(b.time - time) ? a : b));
const byTime = (a, b) => a.time - b.time;
const resonance = master.sections.filter(s => s.kind === 'drop').map(s => s.time);
const flight = { version: 1, track: 'boss1', duration, sha256, resonance, charts: {}, mix: {} };
for (const name of ['drums', 'bass', 'synth', 'strings', 'brass']) {
  const attacks = events('mp3-' + name, 'onset'),
    notes = events(name, 'note');
  flight.mix[name] = Array.from({ length: Math.ceil(duration * 20) + 1 }, (_, i) => {
    const t = i / 20;
    let power = 0;
    for (const n of notes) if (t >= n.time && t < n.end) power = Math.max(power, n.intensity * 0.78);
    for (const a of attacks)
      if (t >= a.time && t < a.time + 1)
        power = Math.max(power, a.importance * Math.exp(-(t - a.time) * (name === 'drums' ? 8 : 4)));
    return Math.round(100 * clamp(power * 1.6));
  });
}

// Editor only. Aggregate MIDI into a pitch band per 100 ms. Neither individual
// MIDI messages nor isolated audio files belong in the public score.
const layers = {};
for (const name of Object.keys(flight.mix)) {
  const bins = Array.from({ length: Math.ceil(duration * 10) }, () => []);
  for (const n of events(name, 'note')) {
    for (let i = Math.max(0, Math.floor(n.time * 10)); i < Math.min(bins.length, Math.ceil(n.end * 10)); i++)
      bins[i].push(n.pitch);
  }
  layers[name] = bins.map(b => (b.length ? [Math.min(...b), Math.max(...b)] : null));
}
fs.writeFileSync(root + 'deck-bands.json', JSON.stringify({ sha256, layers }) + '\n');
import { samplePath, validateFlight, motionBounds } from '../flight-path.js';
flight.beats = master.beats;
// Direction, register bias (negative = climb), recurring four-bar bank figures.
// Each phrase picks the most legible melodic layer rather than summing pitches.
const weave = [0, 0.94, 0, -0.94],
  orbit = [-0.85, -0.6, 0.72, 0.95],
  chicane = [-0.84, 0.42, -0.57, 0.96];
const score = [
  [0, 'skyline', 'brass', 0.17, weave],
  [9.5666, 'tunnel', 'strings', -0.22, orbit],
  [22.49, 'spires', 'backing-vocals', -0.31, chicane],
  [37.2304, 'bridges', 'keyboard', 0.31, weave],
  [51.998, 'canyon', 'synth', 0.26, orbit],
  [66.766, 'tunnel', 'brass', -0.12, chicane],
  [83.3805, 'skyline', 'strings', -0.3, orbit],
  [96.4092, 'bridges', 'brass', 0.19, weave],
  [111.072, 'tunnel', 'vocals', 0.29, orbit],
  [122.15, 'spires', 'bass', -0.31, chicane],
  [138.762, 'finale', 'synth', -0.4, weave],
];
const bars = master.sections;
flight.scenes = score.map(([time, kind, instrument]) => {
  const index = bars.findIndex(b => b.time === time);
  assert(index >= 0);
  return { time, kind, instrument, sourceId: 'master:section:' + index };
});
const district = t => score.findLast(row => row[0] <= t);
const phrases = stems.sources
  .filter(s => !s.id.startsWith('mp3-') && !['drums', 'percussion', 'fx'].includes(s.id))
  .flatMap(s => events(s.id, 'phrase'))
  .filter(p => p.contour.length >= 2);
function phraseAt(t) {
  const lead = district(t)[2];
  const weight = p =>
    Math.max(0, p.time - t, t - p.end) + (p.sourceId === lead ? 0 : p.sourceId === 'strings' ? 1.25 : 1.75);
  return phrases.reduce((a, b) => (weight(a) <= weight(b) ? a : b));
}
function contour(p, t, width) {
  let sum = 0,
    w = 0,
    mean = 0;
  const at = clamp(t, p.time, p.end);
  for (const n of p.contour) {
    const k = Math.exp(-0.5 * ((n.time - at) / width) ** 2);
    sum += k * n.pitch;
    w += k;
    mean += n.pitch;
  }
  return Math.tanh((sum / w - mean / p.contour.length) / 6);
}
function fly(rank) {
  const amp = [0.81, 0.86, 0.96, 1][rank],
    contourWidth = [0.84, 0.64, 0.48, 0.36][rank];
  const path = [{ time: 0, x: 0, y: 0, instrument: 'master', sourceId: 'master:section:0' }];
  for (const [i, b] of bars.entries()) {
    if (b.time < 1 || b.time > duration - 1) continue;
    const [start, , , height, figure] = district(b.time);
    const bar = i - bars.findIndex(s => s.time === start);
    const mid = master.beats.filter(t => t > b.time + 0.2 && t < b.end - 0.2)[1];
    const times = rank > 0 && mid && b.end - mid > 0.64 && mid - b.time > 0.64 ? [b.time, mid] : [b.time];
    for (const [j, time] of times.entries()) {
      const p = phraseAt(time);
      const note = events(p.sourceId, 'note').find(n => n.time <= time + 0.06 && n.end > time && n.end - n.time >= 1.8);
      // Sustained chords glide at a fixed altitude until the harmony changes.
      const bend = contour(p, note?.time ?? time, contourWidth);
      const anchor = figure[bar % 4],
        next = figure[(bar + 1) % 4];
      const pressure = clamp(b.intensity * 1.6);
      const roll = j ? (anchor + next) * 0.5 + (rank >= 2 ? 0.28 : 0.12) * bend : anchor;
      const x = amp * (0.57 + 0.26 * pressure) * roll;
      const y = amp * (height - (0.45 + 0.06 * rank) * bend);
      path.push({
        time,
        x: round(clamp(x, -0.86, 0.86)),
        y: round(clamp(y, -0.84, 0.84)),
        instrument: p.sourceId,
        sourceId: p.id,
        ...(note ? { sustain: note.id } : {}),
      });
    }
  }
  path.push({ time: duration, x: 0, y: -0.43, instrument: 'master', sourceId: 'master:section:' + (bars.length - 1) });
  // Local low-pass only on turns exceeding the difficulty's speed budget.
  for (let pass = 0; pass < 15; pass++) {
    const prev = path.map(p => ({ ...p }));
    for (let i = 1; i < path.length - 1; i++) {
      const a = motionBounds(prev, i - 1),
        b = motionBounds(prev, i);
      if (
        Math.max(a.speed, b.speed) > [0.84, 1.31, 1.72, 2.1][rank] ||
        Math.max(a.acceleration, b.acceleration) > [4, 6, 8, 9.4][rank]
      ) {
        for (const k of ['x', 'y']) path[i][k] = round(0.68 * prev[i][k] + 0.16 * (prev[i - 1][k] + prev[i + 1][k]));
      }
    }
  }
  return path;
}
const attacks = ['drums', 'percussion', 'brass', 'strings', 'keyboard', 'synth', 'bass']
  .flatMap(s => events('mp3-' + s, 'onset'))
  .filter(e => e.time > 2 && e.time < duration - 0.8 && e.importance > 0.14);
const mark = (e, kind) => ({
  time: e.time,
  sourceId: e.id,
  instrument: e.sourceId.replace('mp3-', ''),
  intensity: round(clamp(e.importance * 1.5)),
  kind,
});
const effects = attacks.filter(e => e.sourceId === 'mp3-drums' && e.importance > 0.29).map(e => mark(e, 'pulse'));
for (const [i, b] of bars.entries())
  if (['drop', 'build'].includes(b.kind))
    effects.push({
      time: b.time,
      kind: b.kind === 'drop' ? 'wave' : 'boost',
      intensity: b.kind === 'drop' ? 1 : round(clamp(b.intensity * 1.55)),
      instrument: 'master',
      sourceId: 'master:section:' + i,
    });
effects.sort(byTime);
const drums = events('drums', 'note');
function obstacle(e, rank) {
  const scene = district(e.time)[1];
  const drum = e.sourceId === 'mp3-drums' ? closest(drums, e.time) : null;
  if (scene === 'bridges' && (!drum || drum.pitch === 36)) return 'bridge';
  if (scene === 'tunnel') return drum && rank ? 'barrier' : 'door';
  if (drum && [38, 40].includes(drum.pitch)) return rank > 1 ? 'drone' : 'ring';
  if (scene === 'canyon' || (scene === 'spires' && !drum)) return 'pillar';
  return 'ring';
}
for (const [rank, difficulty] of ['accessible', 'normal', 'expert', 'rift'].entries()) {
  const path = fly(rank);
  const radius = [0.5, 0.45, 0.36, 0.3][rank];
  const gates = [];
  const add = (e, kind) => {
    const { x, y } = samplePath(path, e.time);
    gates.push({
      ...e,
      id: kind + ':' + e.sourceId,
      kind,
      x: round(x),
      y: round(y),
      r: round(radius * (kind === 'portal' ? 1.15 : kind === 'ring' ? 1 : 1.09)),
    });
  };
  for (const e of effects.filter(e => e.kind === 'wave')) add(e, 'portal');
  const finish = closest(attacks, 144.7184);
  add(mark(finish, 'portal'), 'portal');
  // Preserve the most audible downbeats; expose offbeat fills at higher ranks.
  const pool = attacks
    .map(e => {
      const beat = Math.abs(
        closest(
          master.beats.map(time => ({ time })),
          e.time
        ).time - e.time
      );
      const bar = bars.findLast(b => b.time <= e.time);
      const primary = e.sourceId === 'mp3-' + district(e.time)[2];
      const percussion = e.sourceId === 'mp3-drums';
      const weight =
        e.importance +
        (0.18 - 0.045 * rank) * Number(beat < 0.06) +
        0.32 * Number(e.time - bar.time < 0.08) +
        0.15 * Number(primary) +
        0.22 * Number(percussion);
      return { e, weight, bar };
    })
    .sort((a, b) => b.weight - a.weight);
  for (const { e, weight, bar } of pool) {
    const gap = [1.81, 1.13, 0.81, 0.56][rank] * (['intro', 'calm', 'outro'].includes(bar.kind) ? 1.35 : 1);
    if (weight < [0.52, 0.46, 0.39, 0.33][rank] || gates.some(g => Math.abs(g.time - e.time) < gap) || e.time > finish.time)
      continue;
    const kind = obstacle(e, rank);
    add(mark(e, kind), kind);
  }
  gates.sort(byTime);
  const chart = { difficulty, path, gates, effects, radius, lookahead: [3, 2.85, 2.7, 2.55][rank] };
  assert.equal(validateFlight(chart, duration), '');
  flight.charts[difficulty] = chart;
  console.log(difficulty, path.length, gates.length, [...new Set(gates.map(g => g.kind))], gates.at(-1));
}
fs.writeFileSync(root + 'flight.json', JSON.stringify(flight) + '\n');
