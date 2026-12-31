// Run from the repository root. Read only the original master and the supplied V2 score.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { validateNotes } from '../atelier.js';
const track = 'roboticdancebattle',
  edition = 110;
const read = file => readFileSync('tracks/' + track + '/' + file);
const hash = data => createHash('sha256').update(data).digest('hex');
const sync = read('sync.json');
if (hash(sync) !== '45ce09437f43e59966b7fc08cd996c2e1474b0bb7a05c6a435d1d17948ed15bc')
  throw Error('Conduite V2 inconnue');
const { master, alignment, envelopes, midi, kicks, title } = JSON.parse(sync);
const sha256 = hash(read('music.mp3'));
if (sha256 !== master.sha256 || !alignment.alreadyApplied) throw Error('Master incompatible');
const audio = { sha256, duration: master.durationMs / 1000 };
const bpm = alignment.tempoBpmMedian;
const { frames, hz, channels } = envelopes;
const col = name => {
  const i = channels.indexOf(name);
  if (i < 0) throw Error(name);
  return i;
};
const signal = (ms, channel) => {
  const f = (ms * hz) / 1000,
    i = Math.floor(f),
    c = col(channel);
  return (frames[i][c] + (f - i) * ((frames[i + 1] ?? frames[i])[c] - frames[i][c])) / 255;
};
const drops = [44968, 74730, 111928, 156492, 171319];
const fx = drops.map(ms => ({ time: ms / 1000, type: 'drop', value: 1 }));
const rgb = [];
for (const [i, frame] of frames.entries()) {
  const peak = (...names) => Math.max(...names.map(name => frame[col(name)]));
  rgb.push(
    peak('Bass', 'kickBand'),
    peak('Lead Vocals', 'Keyboard', 'Synth'),
    peak('snareBand', 'hatBand', 'Brass')
  );
  if (!(i % 8)) fx.push({ time: i / hz, type: 'intensity', value: Math.max(...frame) / 255 });
}

// Integrate the variable MIDI clock once from its aligned first event. The
// audio attacks replace nearby quarter notes on the rehearsal grid only.
const tempo = new Map(alignment.tempoTickAndMicrosecondsPerQuarter);
const supported = kicks.filter((k, i) => k[2] && (!i || !kicks[i - 1][2] || k[0] - kicks[i - 1][0] > 100));
const beats = [];
let ms = midi.Synth[0][0],
  us;
for (let tick = 0; ms < master.durationMs; tick += alignment.ppq) {
  us = tempo.get(tick) ?? us;
  const hit = supported.find(([t]) => Math.abs(t - ms) < 38);
  // Four beats before the release, during the last inspection.
  beats.push((tick === 236 * alignment.ppq ? 110068 : (hit?.[0] ?? Math.round(ms))) / 1000);
  ms += us / 1000;
}

const events = [];
for (const [instrument, rows] of Object.entries(midi)) {
  if (instrument === 'FX') continue;
  const drum = instrument === 'Drums';
  const seen = new Set();
  for (const [index, [start, end, pitch, velocity]] of rows.entries()) {
    const source = drum ? { 36: 'kick', 38: 'snare', 42: 'hat' }[pitch] : instrument;
    if (!source || (!drum && end - start < 35)) continue;
    const kick = source === 'kick';
    const hit = kick && supported.find(([t]) => Math.abs(start - t) < 30);
    if (kick && !hit) continue;
    const t = hit ? hit[0] : start;
    const key = t + ':' + pitch;
    if (seen.has(key)) continue;
    seen.add(key);
    const channel = drum ? source + 'Band' : instrument === 'Vocals' ? 'Lead Vocals' : instrument;
    const strength = Math.max(...[0, 25, 50].map(d => signal(t + d, channel)));
    if (strength < 0.1) continue;
    const attack = Math.max(0, strength - signal(t - 50, channel));
    const weight =
      {
        Vocals: 1.55,
        Brass: 1.25,
        kick: 1.28,
        snare: 1.16,
        hat: 0.25,
        Synth: 0.99,
        Keyboard: 1.08,
        Bass: 1.02,
      }[source] ?? 0.88;
    events.push({
      time: t / 1000,
      end: Math.max(t, end) / 1000,
      pitch,
      source,
      instrument,
      sourceId: instrument + ':' + index,
      priority: weight + 0.62 * strength + 0.58 * attack + velocity / 320,
      strength,
    });
    if (drum && source !== 'hat') fx.push({ time: t / 1000, type: source, value: strength });
  }
}
fx.sort((a, b) => a.time - b.time);
events.sort((a, b) => a.time - b.time || b.priority - a.priority);
const phrases = [
  // voice, arm of the press, solo, staircase, winding down
  ['Vocals', 6.6, 10],
  ['Synth', 18.89, 22.64],
  ['Vocals', 37.8, 40.5],
  ['Synth', 46, 48.4],
  ['Synth', 58.8, 62.9],
  ['Keyboard', 69, 71.9],
  // reflected walls, relay, final searchlight
  ['Keyboard', 81.35, 85.15, true],
  ['Keyboard', 89.3, 93],
  ['Synth', 103.5, 108.7],
  // wave, duel, brake, procession, two crowns and encore
  ['Vocals', 116.2, 119.4],
  ['Vocals', 126.8, 130.9],
  ['Brass', 134.2, 137.5],
  ['Vocals', 146.8, 151],
  ['Synth', 159, 163.8, true],
  ['Synth', 164.5, 168.5],
  ['Synth', 175, 178.6, true],
  ['Keyboard', 182, 185.55],
];
const lines = phrases.map(([name, a, b, pair]) => {
  const group = events.filter(e => e.instrument === name && e.time >= a && e.end <= b);
  if (!group.length) throw Error('Phrase muette ' + a);
  const end = Math.max(...group.map(e => e.end));
  if (end - group[0].time < 1.6) throw Error('Phrase brève ' + a + ' → ' + end);
  return { group, end, pair };
});
// Smoothed pitch contour on a half-screen arch. Mirror the second
// dancer at the wall and on the two counter-rotating crowns.
function trace({ time, end, side }, group, rise) {
  return Array.from({ length: 33 }, (_, i) => {
    const u = i / 32,
      t = time + (end - time) * u;
    let sum = 0,
      total = 0;
    for (const e of group) {
      const w = Math.exp(-(((t - e.time) / 0.48) ** 2));
      sum += w * e.pitch;
      total += w;
    }
    const bend = 0.065 + 0.03 * Math.tanh((sum / total - group[0].pitch) / 8);
    return {
      time: t,
      x: 0.5 + side * (0.22 + bend * Math.sin(Math.PI * u)),
      y: 0.43 + 0.34 * (rise ? 1 - u : u),
    };
  });
}
const modes = ['accessible', 'normal', 'expert', 'rift', 'voyage'];
const rests = [
  [0, 2],
  [13.31, 14.95],
  [21.5, 22.5],
  [36.42, 37.54],
  [66, 67.26],
  [72, 74.73],
  [101.24, 102.2],
  [109.62, 111.928],
  [137.5, 141.65],
  [155.5, 156.492],
  [170.48, 171.319],
  [185.56, 189],
];
function compose(mode, solo) {
  const rank = modes.indexOf(mode),
    notes = [];
  const gap = [0.75, 0.43, 0.27, 0.204, 0.405][rank];
  function reserve(n) {
    if (rests.some(([a, b]) => n.time < b && n.end >= a)) return false;
    for (const other of notes) {
      const same = other.side === n.side;
      const long = n.time < n.end || other.time < other.end;
      const delay = long ? 0.815 : same ? Math.max(gap, rank === 3 ? 0.38 : 0.47) : gap;
      if (n.time >= other.end + delay || n.end <= other.time - delay) continue;
      if (
        !same &&
        !solo &&
        rank >= 2 &&
        long &&
        n.time === n.end &&
        other.end > other.time &&
        n.time >= other.time + 0.48 &&
        n.time <= other.end - 0.45
      )
        continue;
      return false;
    }
    notes.push(n);
    return true;
  }
  function note(e, side, kind = 'tap', end = e.time) {
    const { time, source, sourceId, instrument, pitch } = e;
    const n = { time, end, side, kind, source, sourceId, instrument, pitch };
    if (kind === 'cut') n.direction = side < 0 ? 'up-left' : 'up-right';
    return n;
  }
  for (const [i, t] of drops.entries()) {
    const n = note(
      events.find(e => e.source === 'kick' && e.time === t / 1000),
      i % 2 ? 1 : -1
    );
    n.resonant = true;
    reserve(n);
    if (!solo && rank) notes.push({ ...n, side: -n.side });
  }
  // Two fingers, shoulder, slide. Teach the syllables, then echo them
  // on the synth at the opening of the disco and the controller's encore.
  for (const phrase of [
    [30.436, 30.78, 31.129, 31.477, 31.826, 32.175, 32.524],
    [157.076, 157.425, 157.768, 158.118],
    [171.67, 172.019, 172.363, 172.712],
  ]) {
    for (const [i, t] of phrase.entries()) {
      if ((!rank && i % 3) || ((rank === 1 || rank === 4) && i % 2)) continue;
      const e = events.find(
        a => Math.abs(a.time - t) < 0.04 && a.instrument === (t < 33 ? 'Vocals' : 'Synth')
      );
      if (e)
        reserve(
          note(e, (rank === 1 || rank === 4 ? i / 2 : i) % 2 ? 1 : -1, rank && i === 2 ? 'cut' : 'tap')
        );
    }
  }
  for (const t of [15.17, 30.081, 67.29, 141.667]) {
    const e = events.find(a => a.time === t);
    if (e) reserve(note(e, t < 30 ? -1 : 1));
  }
  for (const [i, { group, end, pair }] of lines.entries()) {
    if (!rank && i % 2) continue;
    if (mode === 'normal' && [3, 7, 10, 15].includes(i)) continue;
    const mirror = pair && !solo && (rank > 0 || i === 6);
    const n = note(group[0], i % 2 ? -1 : 1, 'flow', end);
    n.duet = mirror ? 'mirror' : 'single';
    n.path = trace(n, group, i % 2);
    if (reserve(n) && mirror)
      notes.push({ ...n, side: -n.side, path: n.path.map(p => ({ ...p, x: 1 - p.x })) });
  }
  // Give selected sustained chords priority over ornamental attacks.
  for (const [i, t] of [12.133, 26.358, 33.8, 41.243, 99.847, 113.331, 120.3, 143.055, 152.555].entries()) {
    const e = events.find(a => a.time === t && a.end - a.time >= 0.82);
    if (e) reserve(note(e, i % 2 ? 1 : -1, 'hold', e.end));
  }
  for (const e of [...events].sort((a, b) => b.priority - a.priority)) {
    if (e.source === 'hat' && rank !== 3) continue;
    const hold =
      e.end - e.time >= 0.82 && e.end - e.time <= 2.4 && !['Drums', 'Backing Vocals'].includes(e.instrument);
    const side =
      (['Bass', 'kick', 'Keyboard'].includes(e.source) ? -1 : 1) *
      (Math.floor(beats.findIndex(t => t >= e.time) / 16) % 2 ? 1 : -1);
    for (const hand of [side, -side]) {
      const kind = hold ? 'hold' : rank && e.source === 'snare' ? 'cut' : 'tap';
      if (reserve(note(e, hand, kind, hold ? e.end : e.time))) break;
    }
  }
  notes.sort((a, b) => a.time - b.time);
  const error = validateNotes(notes, audio.duration, mode === 'voyage' ? 'normal' : mode, bpm);
  if (error) throw Error(mode + ' ' + error);
  console.log(
    mode,
    solo ? 'Solo' : 'Duo',
    notes.length,
    ...['tap', 'cut', 'hold', 'flow'].map(k => k + ' ' + notes.filter(n => n.kind === k).length)
  );
  return notes;
}
const charts = Object.fromEntries(
  modes.map(mode => [mode, { notes: compose(mode, false), soloNotes: compose(mode, true) }])
);
const save = (name, data) =>
  writeFileSync('tracks/' + track + '/' + name + '.json', JSON.stringify(data) + '\n');
save('voices', { edition, sha256, charts });
save('voyage.rift', {
  version: 2,
  track,
  variant: 'voyage',
  name: title + ' · Voyage',
  difficulty: 'normal',
  edition,
  audio,
  bpm,
  beats,
  fx,
  spectrum: { step: 1 / hz, rgb },
  ...charts.voyage,
});
save('analysis', {
  audio,
  bpm,
  beats,
  measures: beats.filter((_, i) => !(i % 4)),
  subdivisions: beats.slice(1).map((b, i) => (b + beats[i]) / 2),
  accents: events
    .filter(e => e.instrument === 'Drums')
    .map(({ time, source: type, strength, sourceId: id }) => ({ time, type, strength, id })),
  notes: events
    .filter(e => e.instrument !== 'Drums')
    .map(({ time, end, pitch, instrument, sourceId: id }) => ({
      time,
      end,
      pitch,
      instrument,
      id,
      sustained: end - time >= 0.82,
    })),
  phrases: lines.map(({ group, end }) => ({
    time: group[0].time,
    end,
    instrument: group[0].instrument,
    id: 'phrase:' + group[0].sourceId,
  })),
});
