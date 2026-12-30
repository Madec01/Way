// node offline/deck.mjs /path/to/Boss1-stems-midi.analysis.json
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
const byTime = (a, b) => a.time - b.time || a.side - b.side;
const resonance = [22.49, 122.15];
const deck = { version: 1, track: 'boss1', duration, sha256, resonance, charts: {}, mix: {} };
for (const name of ['drums', 'bass', 'synth', 'strings', 'brass']) {
  const attacks = events('mp3-' + name, 'onset'),
    notes = events(name, 'note');
  deck.mix[name] = Array.from({ length: Math.ceil(duration * 20) + 1 }, (_, i) => {
    const t = i / 20;
    let power = 0;
    for (const n of notes) if (t >= n.time && t < n.end) power = Math.max(power, n.intensity * 0.78);
    for (const a of attacks)
      if (t >= a.time && t < a.time + 1)
        power = Math.max(power, a.importance * Math.exp(-(t - a.time) * (name === 'drums' ? 8 : 4)));
    return Math.round(100 * clamp(power * 1.6));
  });
}
function note(e, kind, side, visual, fields = {}) {
  const instrument = e.sourceId.replace('mp3-', '');
  const phrase = data[instrument]?.find(p => p.type === 'phrase' && p.time <= e.time + 0.02 && p.end > e.time);
  return {
    id: kind + ':' + e.id,
    time: e.time,
    end: ['hold', 'flow'].includes(kind) ? e.end : e.time,
    kind,
    side,
    instrument,
    sourceId: e.id,
    phrase: phrase?.id ?? 'section-' + master.sections.findIndex(s => e.time >= s.time && e.time < s.end),
    intensity: round(clamp(e.importance * 1.5, 0.15)),
    visual,
    ...fields,
  };
}
// The stick always travels forward along a principal axis. Gaussian-smoothed
// MIDI pitch bends its course, articulation alters its speed. The repeated
// strings motif uses the same bank in each district.
function flow(name, start, bank, rank, side = -1) {
  const line = { ...events(name, 'phrase').find(e => e.time === start) };
  // Release the arpeggio on its last complete subphrase before the drop.
  if (start === 116.3387) {
    line.end = 121.1517;
    line.contour = line.contour.filter(n => n.time < line.end);
  }
  if (start === 125.8432) {
    line.end = 131.1505;
    line.contour = line.contour.filter(n => n.time < line.end);
  }
  const duration = line.end - start,
    steps = Math.ceil(duration * 4);
  const span = [0.49, 0.62, 0.7, 0.76][rank],
    bend = [0.07, 0.15, 0.21, 0.24][rank];
  const samples = Array.from({ length: steps + 1 }, (_, i) => {
    const time = round(start + (duration * i) / steps);
    let pitch = 0,
      w = 0;
    for (const n of line.contour) {
      const k = Math.exp(-0.5 * ((time - n.time) / 0.56) ** 2);
      pitch += k * n.pitch;
      w += k;
    }
    return { time, pitch: pitch / w, w };
  });
  const mean = samples.reduce((s, n) => s + n.pitch, 0) / samples.length;
  const density = samples.reduce((s, n) => s + n.w, 0);
  const slope = samples.at(-1).pitch - samples[0].pitch;
  const climb = Math.abs(slope) >= 2 ? Math.sign(slope) : bank;
  const vertical = Math.abs(bank) === 1;
  let integral = 0,
    offset = 0;
  const path = samples.map(({ time, pitch, w }, i) => {
    if (i > 0) integral += w / (density - samples[0].w);
    const u = (i / steps) * 0.82 + integral * 0.18,
      progress = span * (2 * u - 1);
    const inflection = Math.tanh((pitch - mean) / 5);
    // Limit cross-axis velocity even across sudden octave jumps.
    const delta = bend * (0.44 * Math.sin(Math.PI * u) - 0.8 * inflection);
    offset = i === 0 ? delta : offset + clamp(delta - offset, (-0.84 * span) / steps, (0.84 * span) / steps);
    return {
      time,
      x: round(vertical ? offset : Math.sign(bank) * progress),
      y: round(vertical ? -climb * progress : offset),
    };
  });
  return note(line, 'flow', side, vertical ? 'ascent' : 'slalom', { path });
}
function hold(name, start, brake, side = 1) {
  const n = events(name, 'note')
    .filter(e => e.time === start)
    .sort((a, b) => b.end - a.end)[0];
  assert.ok(n && n.end - start >= 1);
  return note(n, 'hold', side, brake ? 'airbrake' : 'boost', { brake });
}
const shot = (name, at, side = 1, angle) => {
  const e = closest(events('mp3-' + name, 'onset'), at);
  assert.ok(Math.abs(e.time - at) < 0.01);
  return angle == null ? note(e, 'tap', side, 'drone') : note(e, 'cut', side, 'barrier', { direction: angle });
};
deck.lesson = [
  [shot('synth', 2.235), shot('brass', 4.067), shot('synth', 5.899)],
  [shot('brass', 7.801, 1, Math.PI)],
  [flow('strings', 9.5261, 2, 0)],
  [hold('bass', 14.9995, false)],
  [
    shot('percussion', 22.489),
    shot('keyboard', 23.621),
    flow('strings', 24.7288, -2, 0),
    shot('percussion', 26.153),
    shot('drums', 31.923, 1, Math.PI),
  ],
].flatMap((notes, i) => notes.map(n => ({ ...n, stage: i + 1 })));
deck.soloLesson = [
  ...deck.lesson.filter(n => n.stage < 5).map(n => ({ ...n, side: 1 })),
  ...[
    shot('percussion', 22.489),
    shot('keyboard', 23.621),
    hold('backing-vocals', 24.3175, true),
    shot('drums', 31.923, 1, Math.PI),
  ].map(n => ({ ...n, stage: 5 })),
];
deck.lessonEnd = 33;
// Confirm stem transients against the matching MIDI stream and master.
// Grid proximity changes priority, never the heard attack time.
const voices = ['drums', 'percussion', 'keyboard', 'synth', 'brass', 'bass', 'strings'];
const pool = voices.flatMap(name => {
  const notes = events(name, 'note');
  return events('mp3-' + name, 'onset')
    .filter(e => e.time >= 8.9 && e.time < 140.2)
    .map(e => {
      const t = e.time;
      const midi = closest(notes, t),
        attack = closest(master.accents, t);
      const confirmed = Math.abs(midi.time - t) < 0.045;
      const strong = Math.abs(attack.time - t) < 0.045;
      const beat =
        Math.abs(
          closest(
            master.beats.map(time => ({ time })),
            t
          ).time - t
        ) < 0.045;
      const drum = ['drums', 'percussion'].includes(name);
      const snare = confirmed && drum && [38, 39].includes(midi.pitch);
      const marked = strong && ['impact', 'snare'].includes(attack.type);
      const weight =
        e.importance * 0.53 +
        Number(confirmed) * 0.23 +
        (strong ? 0.26 * attack.importance : 0) +
        Number(beat) * 0.18 +
        Number(drum) * 0.075 +
        Number(snare || marked) * 0.07;
      return { e, name, weight, beat, confirmed, drum, snare, marked };
    });
});
function write(rank, solo) {
  const one = solo || !rank;
  // Plan sustained voices and the two drops together. In solo the piano
  // answers the violins; the right hand carries a different tension line.
  const notes = [
    shot('synth', 2.235, solo ? 1 : -1),
    shot('brass', 4.067),
    flow('strings', 4.4685, 1, rank),
    hold('bass', 14.9995, false),
    flow('strings', 36.7343, -2, rank),
    flow('keyboard', 54.0001, 1, rank),
    hold('strings', 61.2078, true),
    flow('strings', 80.1351, -2, rank),
    hold('bass', 96.0674, false),
    flow('strings', 98.1092, 2, rank),
    hold('bass', 111.0724, false),
    flow('strings', 133.2235, 1, rank),
    hold('bass', 140.6092, false),
  ];
  // Avoid an almost instantaneous handover in one-finger arrangements.
  if (one) {
    notes.splice(
      notes.findIndex(n => n.time === 4.067),
      1
    );
    notes.splice(
      notes.findIndex(n => n.time === 96.0674),
      1,
      hold('brass', 92.5832, true)
    );
  }
  for (const time of resonance) {
    const first = shot('percussion', time, 1);
    first.time = first.end = time;
    first.visual = 'resonance';
    notes.push(first);
    if (!one) {
      const other = shot('synth', time, -1);
      other.time = other.end = time;
      other.visual = 'resonance';
      notes.push(other);
    }
  }
  if (solo) {
    notes.push(
      hold('backing-vocals', 24.3175, true),
      flow('keyboard', 48.3076, 2, rank),
      flow('brass', 66.7657, 1, rank),
      hold('vocals', 118.4473, false)
    );
    if (rank >= 2) notes.push(flow('bass', 125.8432, -2, rank));
    for (const n of notes) n.side = 1;
  } else {
    notes.push(hold('synth', 46.4581, true), flow('brass', 66.7657, 1, rank));
    if (rank) notes.push(flow('strings', 24.7288, 2, rank), flow('synth', 116.3387, -2, rank));
    if (rank >= 2)
      notes.push(hold('synth', 39.0779, true), hold('vocals', 118.4473, false), flow('bass', 125.8432, -2, rank));
  }
  // Piano and kit strike as a single chord on these three landmarks.
  if (!solo && rank >= 2)
    for (const t of rank === 3 ? [44.615, 50.153, 76.459] : [44.615, 76.459]) {
      const chord = shot('keyboard', t, -1);
      chord.end = chord.time = t;
      notes.push(chord, shot('drums', t));
    }
  const minimum = [0.55, 0.405, 0.34, 0.29][rank];
  const rest = n => (n.kind === 'flow' ? 0.72 : n.kind === 'hold' ? 0.5 : n.kind === 'cut' ? 0.46 : minimum);
  const cuts = [];
  const hitCandidates = pool
    .map(p => {
      const secondary = p.name === 'percussion' || p.name === 'strings';
      const prominence =
        solo && !p.drum && p.confirmed ? 0.14 : rank === 3 && p.confirmed && !p.beat ? 0.12 : !rank && p.beat ? 0.11 : 0;
      const priority = p.weight + prominence - (secondary && rank < 2 ? 0.08 : 0);
      return { ...p, priority };
    })
    .sort((a, b) => b.priority - a.priority);
  for (const { e, name, beat, confirmed, priority, drum, snare, marked } of hitCandidates) {
    const t = e.time;
    if (priority < [0.64, 0.465, 0.34, 0.23][rank]) continue;
    if (!rank && !beat && !confirmed) continue;
    const inFlow = notes.some(n => n.kind === 'flow' && t >= n.time - 0.36 && t < n.end + 0.3);
    const overlap = notes.some(n => n.time <= t && t < n.end);
    if (overlap && rank === 1 && (!beat || (!drum && priority < 0.78))) continue;
    const spacing = inFlow ? [0.76, 1.3, 0.575, 0.38][rank] : [0.75, 0.39, 0.245, 0.18][rank];
    // Protect both the attack and release; a second thumb may voice
    // isolated accents inside a sustained gesture but never crowd its ends.
    if (notes.some(n => Math.abs(n.time - t) < spacing || Math.abs(n.end - t) < spacing)) continue;
    const canSlice =
      (!inFlow || rank >= 2) &&
      priority > 0.58 &&
      (snare || marked || (drum && e.importance > 0.56) || (name === 'brass' && e.importance > 0.53));
    const slice = canSlice && cuts.every(time => Math.abs(time - t) > [7, 4, 2, 1.18][rank]);
    const prefer = solo ? 1 : drum || name === 'bass' ? 1 : -1;
    const hands = solo ? [1] : [prefer, -prefer];
    const side = hands.find(side =>
      notes.every(n => {
        if (!one && side !== n.side) return true;
        const gap = Math.max(minimum, rest(n), slice ? 0.46 : 0);
        return t <= n.time - (n.kind === 'flow' ? 1.86 : gap) || t >= n.end + gap;
      })
    );
    if (!side) continue;
    if (slice) {
      cuts.push(t);
      const angle =
        rank >= 2 && marked
          ? ((side > 0 ? -3 : -1) * Math.PI) / 4
          : snare && rank > 0
            ? -Math.PI / 2
            : side > 0
              ? Math.PI
              : 0;
      notes.push(note(e, 'cut', side, 'barrier', { direction: angle }));
    } else notes.push(note(e, 'tap', side, 'drone'));
  }
  return notes.sort(byTime);
}
for (const [rank, key] of ['accessible', 'normal', 'expert', 'rift'].entries()) {
  const page = (deck.charts[key] = { duo: write(rank, false), solo: write(rank, true) });
  for (const [layout, row] of Object.entries(page)) {
    console.log(
      key,
      layout,
      row.length,
      ['tap', 'cut', 'hold', 'flow'].map(k => row.filter(n => n.kind === k).length),
      'layers',
      row.filter(n => row.some(f => f.kind === 'flow' && f.time < n.time && f.end > n.time)).length
    );
    for (const s of [-1, 1]) {
      const lane = row.filter(n => n.side === s);
      for (let i = 1; i < lane.length; i++) assert.ok(lane[i].time - lane[i - 1].end >= 0.285);
    }
  }
}
fs.writeFileSync(root + 'deck.json', JSON.stringify(deck) + '\n');

// Editor only. Aggregate MIDI into a pitch band per 100 ms. Neither individual
// MIDI messages nor isolated audio files belong in the public score.
const layers = {};
for (const name of Object.keys(deck.mix)) {
  const bins = Array.from({ length: Math.ceil(duration * 10) }, () => []);
  for (const n of events(name, 'note')) {
    for (let i = Math.max(0, Math.floor(n.time * 10)); i < Math.min(bins.length, Math.ceil(n.end * 10)); i++)
      bins[i].push(n.pitch);
  }
  layers[name] = bins.map(b => (b.length ? [Math.min(...b), Math.max(...b)] : null));
}
fs.writeFileSync(root + 'deck-bands.json', JSON.stringify({ sha256, layers }) + '\n');
