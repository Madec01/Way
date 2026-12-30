// Rebuild from the private, drift-corrected analysis. Keep the V30 archive intact.
import fs from 'node:fs';
import { withLongFlows } from '../long-flows.js';
import { validateNotes, interval } from '../atelier.js';
const root = 'tracks/attraction2/',
  read = p => JSON.parse(fs.readFileSync(p)),
  report = read(process.argv[2]),
  lines = read('flow-lines.json');
const events = report.sources.flatMap(s =>
  s.events
    .filter(e => e.type === (s.midi ? 'note' : 'onset'))
    .map(e => ({ ...e, time: +(e.time + s.offset).toFixed(5), end: +(e.end + s.offset).toFixed(5) }))
);
const pitched = events.filter(e => e.sourceId === 'synth-midi' && e.pitch >= 48);
const sort = (a, b) => a.time - b.time || a.side - b.side;
function attach(n, e) {
  n.sourceId = e.id;
  n.stemId = e.sourceId;
  n.source = e.sourceId;
  n.confidence = e.confidence;
}
// Keep the four long phrases and their handovers. Pitch steers a low-pass
// lateral bend, preserving the original endpoints of each gesture.
function ribbon(n) {
  const melody = pitched.filter(e => e.time <= n.end + 0.24 && e.end >= n.time - 0.24);
  if (!melody.length) return;
  attach(n, melody[0]);
  const mean = melody.reduce((s, e) => s + e.pitch, 0) / melody.length;
  const old = n.path.map(p => p.x);
  for (let i = 1; i < n.path.length - 1; i++) {
    const p = n.path[i],
      u = (p.time - n.time) / (n.end - n.time);
    let total = 0,
      bend = 0;
    for (const e of melody) {
      const distance = Math.max(0, e.time - p.time, p.time - e.end);
      const weight = e.importance * Math.exp(-0.5 * (distance / 0.27) ** 2);
      total += weight;
      bend += weight * (e.pitch - mean);
    }
    p.x += 0.048 * Math.sin(Math.PI * u) * Math.tanh(bend / (5 * total + 0.001));
  }
  for (let i = 1; i < n.path.length; i++) {
    const a = n.path[i - 1],
      b = n.path[i];
    if (Math.hypot(a.x - b.x, a.y - b.y) > 0.54 * (b.time - a.time)) {
      n.path.forEach((p, j) => (p.x = old[j]));
      break;
    }
  }
}
function compose(chart, solo, d) {
  const notes = structuredClone(solo ? chart.soloNotes : chart.notes);
  const flows = notes.filter(n => n.kind === 'flow');
  const space = n => interval(n, chart.difficulty, chart.bpm);
  const free = (n, skip = []) =>
    notes.every(m => skip.includes(m) || m.side !== n.side || m.end + space(m) <= n.time || n.end + space(n) <= m.time);
  const drops = chart.fx.filter(e => e.type === 'drop');
  for (const n of flows) ribbon(n);
  // Move simultaneous attacks together. Prefer coincident stem transients,
  // distinguish MIDI drum accents and reserve melodic material for holds.
  for (let i = 0; i < notes.length; ) {
    const time = notes[i].time,
      group = [];
    while (i < notes.length && notes[i].time === time) group.push(notes[i++]);
    if (group.some(n => n.kind === 'flow') || drops.some(e => Math.abs(e.time - time) < 0.025)) continue;
    const n = group[0],
      melody = n.kind === 'hold' || n.source === 'melody';
    const rank = e =>
      e.importance * 0.28 -
      Math.abs(e.time - time) * 9 +
      (melody ? (['bass', 'lead'].includes(e.role) ? 0.5 : 0) : e.role === 'drums' ? 0.31 : 0) +
      (e.type === 'onset' ? 0.2 : 0);
    const pool = events.filter(e => Math.abs(e.time - time) < 0.074).sort((a, b) => rank(b) - rank(a));
    const best = pool.find(
      e =>
        group.every(q => free({ ...q, time: e.time, end: q.end + (e.time - time) }, group)) &&
        notes.every(m => group.includes(m) || Math.abs(m.time - e.time) > 0.115)
    );
    if (!best) continue;
    for (const q of group) {
      q.end = +(best.time + (q.end - time)).toFixed(5);
      q.time = best.time;
      attach(q, best);
    }
  }
  if (!solo && d > 0)
    for (const flow of flows.filter(n => n.duet === 'single' || !n.duet)) {
      const accents = events
        .filter(e => e.sourceId === 'drums' || e.sourceId === 'synth')
        .filter(e => e.time > flow.time + 0.55 && e.time < flow.end - 0.55)
        .sort((a, b) => b.importance - a.importance);
      for (const e of accents) {
        const n = { kind: 'tap', side: -flow.side, time: e.time, end: e.time };
        if (free(n) && !notes.some(m => m.side === n.side && Math.abs(m.time - n.time) < [1, 0.86, 0.44, 0.28][d])) {
          attach(n, e);
          notes.push(n);
        }
      }
    }
  notes.sort(sort);
  const err = validateNotes(notes, chart.audio.duration, chart.difficulty, chart.bpm);
  if (err) throw Error(err);
  console.log(chart.difficulty, solo, notes.length, notes.filter(n => report.sources.some(s => s.id === n.source)).length);
  return notes;
}
const pages = {};
for (const [d, mode] of ['accessible', 'normal', 'expert', 'rift'].entries()) {
  const base = read(root + 'v30/' + mode + '.rift.json');
  if (base.audio.sha256 !== report.audio.sha256) throw Error('Master incompatible');
  const c = withLongFlows({ ...base, soloNotes: read(root + 'solo/' + mode + '.rift.json').notes }, lines);
  pages[mode] = { notes: compose(c, false, d), soloNotes: compose(c, true, d) };
}
fs.writeFileSync(root + 'performance.json', JSON.stringify({ master: report.audio.sha256, pages }));
// Timeline-only data, no raw source files. Keep note pitches for the Atelier.
const sources = report.sources.map(s => ({
  id: s.id,
  role: s.role,
  instrument: s.instrument,
  sampleRate: s.sampleRate,
  sha256: s.sha256,
  originalSha256: s.originalSha256,
  offset: s.offset,
  duration: s.duration,
  midi: !!s.midi,
  events: s.events
    .filter(e => (s.midi ? ['note', 'phrase'].includes(e.type) : e.type === 'onset'))
    .map(({ id, type, time, end, pitch, importance, confidence, role, sourceId }) => ({
      id,
      type,
      time,
      end,
      pitch,
      importance,
      confidence,
      role,
      sourceId,
    })),
}));
fs.writeFileSync(root + 'instruments.json', JSON.stringify({ version: 1, audio: report.audio, sources }));
