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
const flight = { version: 2, track: 'boss1', duration, sha256, resonance, charts: {}, mix: {} };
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
import { speedMap } from '../flight-physics.js';
const clips = [
  [15, 35],
  [115, 135],
];
// Each cell is an intention. Its actual edge is picked on an instrument,
// in a neighbourhood of a tracked beat, before computing the spatial spline.
// L/R short banks, U/D climb/dive, < > weave, T iris, G sung line.
const solos = [
  ['G...G...', 'L.D.U.R.', 'P.<>.<>.', 'D.U.T.T.', '<>.<>.G.', 'R.L.D.U.'],
  ['G.D.G.U.', 'T.T.L.R.', 'P.D.U.<>', '.<>.T.T.', 'R.L.<>.G', 'D.U.T.T.'],
];
const alternate = [
  ['G.D.U.G.', 'T.T.T.T.', 'P.D.U.R.', '<>.<>.G.', 'T.T.<>.G', 'R.L.D.U.'],
  ['G...G...', '<>.<>.T.', 'P.<>.<>.', 'T.T.D.U.', '<>.<>.G.', 'D.U.T.T.'],
];
const attacksByTime = attacks.sort(byTime);
function accent(t, code, rank) {
  const perc = 'LR<>'.includes(code);
  const candidates = attacksByTime.filter(e => Math.abs(e.time - t) < 0.15);
  const score = e =>
    e.importance +
    0.33 * Number(perc && ['mp3-drums', 'mp3-percussion'].includes(e.sourceId)) +
    0.22 * Number(!perc && e.sourceId === 'mp3-' + district(t)[2]) -
    Math.abs(e.time - t) * (4 - rank * 0.58);
  const best = candidates.sort((a, b) => score(b) - score(a))[0];
  return best && mark(best, 'pulse');
}
const beatIndex = t =>
  master.beats.indexOf(
    closest(
      master.beats.map(time => ({ time })),
      t
    ).time
  );
const hits = resonance.map(beatIndex);
const names = ['accessible', 'normal', 'expert', 'rift'];
// Outside the A/B excerpts, assign a movement phrase to each pair of
// measures. The figure reserves space before its attacks are selected.
const movement = [
  [0, 'G...G...', 'G...G...', 'G...G...'],
  [9.5666, 'G...T.T.', 'G.T.T.U.', 'G.T.U.LR'],
  [35, 'G.D...U.', 'L.D.U.R.', 'LRD.U.R.'],
  [37.2304, 'D...U.T.', 'D.U.T.T.', 'D.U.TT<>'],
  [44.615, 'L.R.G...', '<>.<>.G.', '<><>G.R.'],
  [51.998, 'D...G.U.', 'D.G.U.<>', 'D.G.U.<>'],
  [59.382, 'G.L.R...', '<>.D.U.G', '<><>D.U.'],
  [66.766, 'T.T.U...', 'T.T.D.U.', 'T.TTDU<>'],
  [70.46, 'L.R.G.T.', '<>.<>.T.', '<><>T.LR'],
  [77.84, 'D.U.L.R.', 'D.U.L.R.', 'D.U.LR<>'],
  [83.3805, 'G...G...', 'G...G...', 'G...G...'],
  [88.92, 'G...T.T.', 'G.U.T.T.', 'G.U.TT<>'],
  [96.4092, 'D.U.G...', 'D.U.G.<>', 'D.UG<><>'],
  [101.94, 'G...G...', 'G...D.U.', 'G.D.U.T.'],
  [111.072, 'T.T.G...', 'T.T.<>.G', 'TT<>.G.U'],
  [135, 'G...T.U.', 'U.T.<>.G', 'U.TT<>.G'],
  [138.762, 'L.R.U...', '<>.<>.U.', '<><>D.U.'],
].map(([time, ...motifs]) => ({ time, index: beatIndex(time), motifs }));
function outside(i, t, rank) {
  const row = movement.findLast(r => r.time <= t);
  const motif = row.motifs[Math.min(rank, 2)];
  return motif[(i - row.index + 8) % 8];
}
function arrange(rank, variant, trial) {
  const difficulty = names[rank],
    radius = [0.49, 0.39, 0.33, 0.29][rank];
  const plan = [];
  const spacing = [0.76, 0.413, 0.386, 0.34][rank];
  for (const [i, t] of master.beats.entries()) {
    if (t < 2 || t > 144) continue;
    const section = clips.findIndex(([a, b]) => t >= a && t < b);
    if (section < 0 && trial) continue;
    let code;
    if (section >= 0) {
      const j = i - hits[section] + 16;
      const motif = ((trial ? variant : section === 1) ? alternate : solos)[section].join('');
      code = motif[j] ?? '.';
      if (rank >= 2 && code === '.' && j >= 16 && motif[j - 1] !== 'P' && 'LR<>'.includes(motif[j - 1]))
        code = '<L'.includes(motif[j - 1]) ? '>' : '<';
    } else code = outside(i, t, rank);
    if (!code || code === '.' || code === 'P') continue;
    const e = accent(t, code, rank);
    if (!e || resonance.some(r => Math.abs(r - e.time) < spacing) || e.time - (plan.at(-1)?.time ?? 0) < spacing) continue;
    plan.push({ ...e, code });
  }
  for (const e of effects.filter(e => e.kind === 'wave')) plan.push({ ...e, code: 'P' });
  if (!trial) plan.push({ ...mark(closest(attacks, 144.7184), 'portal'), code: 'P' });
  // RIFT adds detached syncopated responses in open spaces.
  if (rank === 3) {
    for (const hit of [...attacks].sort((a, b) => b.importance - a.importance)) {
      if (hit.importance < 0.41 || hit.time < 12 || hit.time > 143 || district(hit.time)[1] === 'skyline') continue;
      if (plan.some(g => Math.abs(g.time - hit.time) < 0.36)) continue;
      if (Math.abs(master.beats[beatIndex(hit.time)] - hit.time) < 0.065) continue;
      plan.push({ ...mark(hit, 'pulse'), code: hit.sourceId === 'mp3-drums' ? 'R' : 'T' });
    }
  }
  plan.sort(byTime);
  const path = [{ time: 0, x: 0, y: 0, instrument: 'master', sourceId: 'master:section:0' }],
    gates = [];
  let run = 0;
  for (const [i, e] of plan.entries()) {
    const { code, ...a } = e,
      p = phraseAt(e.time);
    const bend = contour(p, e.time, 0.34);
    const prev = path.at(-1),
      dt = e.time - prev.time;
    let x = prev.x,
      y = prev.y,
      kind = 'ring',
      move = 'glide';
    const strong = ['<', '>', 'L', 'R'].includes(code);
    if (strong) {
      const slalom =
        '<>'.includes(code) &&
        [plan[i - 1], plan[i + 1]].some(q => q && '<>'.includes(q.code) && Math.abs(q.time - e.time) < 1.12);
      move = slalom ? 'slalom' : 'dash';
      let s = '<L'.includes(code) ? -1 : 1;
      if (s * x > 0.09) s = -s;
      x = s * (0.25 + 0.038 * rank);
      y = clamp(-bend * 0.23, -0.24, 0.24);
      kind = slalom ? 'pillar' : ['percussion', 'drums'].includes(e.instrument) ? 'drone' : 'pillar';
    } else if (code === 'U' || code === 'D') {
      move = 'dive';
      y = (code === 'D' ? 1 : -1) * (rank === 0 ? 0.52 : 0.36 + 0.055 * rank);
      if (Math.abs(y - prev.y) < 0.22) y *= -1;
      x = 0.52 * prev.x + 0.15 * bend;
      kind = y > 0 ? 'bridge' : 'barrier';
    } else if (code === 'P' || code === 'T') {
      move = 'thread';
      kind = code === 'P' ? 'portal' : 'door';
      x = code === 'P' ? 0 : prev.x > 0 ? -0.19 : 0.19;
      y = code === 'P' ? -0.28 : -0.3 * bend;
    } else {
      const [, , , altitude, figure] = district(e.time);
      x = figure[bars.findLastIndex(b => b.time <= e.time) % 4] * 0.54;
      y = altitude * 0.6 - 0.45 * bend;
    }
    if (move === 'slalom' && run >= 6) {
      move = 'dash';
      kind = 'drone';
    }
    run = move === 'slalom' ? run + 1 : 0;
    // Short, late cut into the accent. Retain the prior lane for the wind-up.
    const span = strong ? [0.43, 0.34, 0.31, 0.285][rank] : move === 'glide' ? dt : move === 'dive' ? 0.54 : 0.48;
    const travel = dt - span >= 0.21 ? span : dt;
    if (travel < dt) path.push({ ...prev, time: round(e.time - travel) });
    const length = Math.hypot(x - prev.x, y - prev.y);
    const gain = Math.min(1, ([1.34, 1.88, 2.1, 2.34][rank] * travel) / Math.max(0.001, length));
    x = round(prev.x + (x - prev.x) * gain);
    y = round(prev.y + (y - prev.y) * gain);
    const dx = round(x - prev.x),
      dy = round(y - prev.y);
    path.push({ time: e.time, x, y, instrument: p.sourceId, sourceId: p.id });
    gates.push({
      ...a,
      id: kind + ':' + e.sourceId,
      kind,
      move,
      x,
      y,
      dx,
      dy,
      span: round(travel),
      phrase: p.id,
      r: round(radius * (code === 'P' ? 1.16 : 1)),
    });
  }
  path.push({ time: duration, x: 0, y: -0.43, instrument: 'master', sourceId: 'master:section:' + (bars.length - 1) });
  // Scattered singles use the short dash cue. Alternations are reserved for series.
  for (let i = 0; i < gates.length; i++) {
    const g = gates[i];
    if (g.move === 'slalom' && ![gates[i - 1], gates[i + 1]].some(q => q?.move === 'slalom')) g.move = 'dash';
  }
  const chart = { difficulty, path, gates, effects, radius, lookahead: [3, 2.85, 2.7, 2.55][rank] };
  assert.equal(validateFlight(chart, duration), '');
  return chart;
}
flight.trials = [arrange(1, false, true), arrange(1, true, true)];
for (const [i, n] of names.entries()) flight.charts[n] = arrange(i, false, false);
flight.distance = speedMap(flight);
for (const c of [...Object.values(flight.charts), ...flight.trials])
  assert.equal(validateFlight(c, duration, flight.distance), '');
fs.writeFileSync(root + 'flight.json', JSON.stringify(flight) + '\n');
