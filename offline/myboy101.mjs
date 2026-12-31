// Rebuild playable charts from the aligned, user-supplied performance.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { impacts, createScore } from '../score100.js';
const root = 'tracks/myboy/';
const data = JSON.parse(readFileSync(root + 'sync.json'));
const score = createScore(data),
  {
    master,
    midi,
    envelopes: { channels, frames },
  } = data;
const sha256 = createHash('sha256')
  .update(readFileSync(root + 'music.mp3'))
  .digest('hex');
if (sha256 !== master.sha256) throw Error('Master incompatible');
const save = (name, value) => writeFileSync(root + name + '.json', JSON.stringify(value) + '\n');
const fx = impacts.map(ms => ({ time: ms / 1000, type: 'drop', value: 1 }));
const rgb = [];
for (const [i, f] of frames.entries()) {
  rgb.push(Math.max(f[3], f[10]), Math.max(f[0], f[4], f[5]), Math.max(f[7], f[11], f[12]));
  if (i % 8 === 0) fx.push({ time: i / 40, type: 'intensity', value: Math.max(...f) / 255 });
}
const events = [];
for (const [instrument, rows] of Object.entries(midi)) {
  for (const [index, [ms, end, pitch, vel]] of rows.entries()) {
    if (instrument === 'FX' || ms < 1400 || ms > 198030) continue;
    const drums = instrument === 'Drums';
    if (drums && ![36, 38, 42].includes(pitch)) continue;
    const source = drums ? { 36: 'kick', 38: 'snare', 42: 'hat' }[pitch] : instrument;
    const col = drums
      ? { 36: 10, 38: 11, 42: 12 }[pitch]
      : channels.indexOf(instrument === 'Vocals' ? 'Lead Vocals' : instrument);
    const i = Math.round(ms / 25),
      peak = Math.max(frames[i][col], frames[i + 1][col], frames[i + 2][col]) / 255;
    if (peak < 0.075) continue;
    if (drums && pitch !== 42) fx.push({ time: ms / 1000, type: source, value: peak });
    const solo = ms >= 118900 && ms < 140430;
    const melody = instrument === 'Vocals' || (solo && instrument === 'Guitar');
    const weight = melody
      ? 1.26
      : source === 'hat'
        ? 0.22
        : drums
          ? 0.6
          : instrument === 'Guitar'
            ? 0.96
            : 0.81;
    events.push({
      ms,
      end,
      pitch,
      source,
      instrument,
      sourceId: instrument + ':' + index,
      priority: weight + peak * 0.72 + vel / 310 + Math.max(0, peak - frames[i - 2][col] / 255) * 0.45,
    });
  }
}
// Interpolate only the count-in grid between recorded downbeats. Gestures
// retain their original note starts, including offbeat vocal consonants.
const anchors = [200, ...impacts, 197569],
  beats = [];
for (let i = 1; i < anchors.length; i++) {
  const a = anchors[i - 1],
    len = anchors[i] - a,
    n = Math.round((len * 178) / 60000);
  for (let j = 0; j < n; j++) beats.push(Math.round(a + (len * j) / n) / 1000);
}
function ribbon(n, group) {
  const lo = Math.min(...group.map(a => a.pitch)),
    hi = Math.max(...group.map(a => a.pitch));
  const rise = group.at(-1).pitch >= group[0].pitch;
  return Array.from({ length: 33 }, (_, i) => {
    const u = i / 32,
      time = n.time + (n.end - n.time) * u;
    let sum = 0,
      w = 0;
    for (const a of group) {
      const k = Math.exp(-(((a.ms / 1000 - time) / 0.55) ** 2));
      sum += k * (a.pitch - lo);
      w += k;
    }
    return {
      time,
      x: 0.5 + n.side * (0.234 + 0.105 * Math.sin(Math.PI * u) * (sum / (w * (hi - lo || 1)) - 0.5)),
      y: rise ? 0.772 - 0.342 * u : 0.43 + 0.342 * u,
    };
  });
}
function compose(mode, solo) {
  const rank = ['accessible', 'normal', 'expert', 'rift', 'voyage'].indexOf(mode);
  const gap = [0.76, 0.49, 0.32, 0.245, 0.44][rank],
    result = [];
  function reserve(n) {
    for (const a of result) {
      const same = a.side === n.side;
      const long = [a, n].some(b => b.end > b.time);
      const delay = long ? (same || solo ? 0.81 : 0.23) : same ? Math.max(0.39, gap) : gap;
      if (
        n.time < a.end + delay &&
        n.end > a.time - delay &&
        (same ||
          solo ||
          !long ||
          rank === 0 ||
          Math.abs(n.time - a.time) < 0.33 ||
          Math.min(a.end - a.time, n.end - n.time) > 0)
      )
        return false;
    }
    result.push(n);
    return true;
  }
  for (const [i, ms] of impacts.entries()) {
    const n = {
      time: ms / 1000,
      end: ms / 1000,
      side: i % 2 ? 1 : -1,
      kind: 'tap',
      resonant: true,
      instrument: 'Guitar',
      source: 'impact',
      sourceId: 'impact:' + ms,
    };
    reserve(n);
    if (!solo && rank > 0) result.push({ ...n, side: -n.side, instrument: 'Drums' });
  }
  // Lead, response, guitar solo, and closing vocal. Each line starts on
  // its instrument and resolves at the release of the final selected note.
  const lines = [
    ['Vocals', 15900, 19900],
    ['Vocals', 25900, 31300],
    ['Vocals', 47700, 52200],
    ['Vocals', 64100, 69900],
    ['Vocals', 85600, 90200],
    ['Keyboard', 97700, 103000],
    ['Guitar', 119000, 124500],
    ['Guitar', 130000, 135600],
    ['Vocals', 141000, 146500],
    ['Vocals', 172800, 178300],
    ['Vocals', 192000, 197600],
  ];
  for (const [i, [name, a, b]] of lines.entries()) {
    if (rank === 0 && i % 2) continue;
    const group = events
      .filter(e => e.instrument === name && e.ms >= a && e.end <= b)
      .sort((a, b) => a.ms - b.ms);
    if (!group.length) continue;
    const first = group[0],
      time = first.ms / 1000,
      end = Math.max(...group.map(e => e.end)) / 1000;
    if (end - time < 1.6) continue;
    const pair = !solo && rank > 0 && [3, 9].includes(i);
    const n = {
      time,
      end,
      side: i % 2 ? -1 : 1,
      kind: 'flow',
      duet: pair ? 'mirror' : 'single',
      instrument: name,
      source: name,
      sourceId: first.sourceId,
    };
    n.path = ribbon(n, group);
    if (reserve(n) && pair)
      result.push({ ...n, side: -n.side, path: n.path.map(p => ({ ...p, x: 1 - p.x })) });
  }
  for (const e of [...events].sort((a, b) => b.priority - a.priority)) {
    const { ms, end, pitch, instrument, source, sourceId } = e;
    if (source === 'hat' && rank !== 3) continue;
    const hold =
      end - ms >= 840 &&
      end - ms <= 3000 &&
      rank !== 0 &&
      ['Keyboard', 'Bass', 'Vocals', 'Strings'].includes(source);
    const cut =
      !hold &&
      rank > 0 &&
      (source === 'snare' || (instrument === 'Guitar' && score.accents.some(a => Math.abs(a.ms - ms) < 32)));
    const side =
      (['Bass', 'Drums', 'Keyboard'].includes(instrument) ? -1 : 1) * (Math.floor(ms / 10800) % 2 ? -1 : 1);
    for (const hand of [side, -side]) {
      const n = {
        time: ms / 1000,
        end: (hold ? end : ms) / 1000,
        side: hand,
        kind: hold ? 'hold' : cut ? 'cut' : 'tap',
        instrument,
        source,
        sourceId,
        pitch,
      };
      if (cut) n.direction = hand < 0 ? 'up-left' : 'up-right';
      if (reserve(n)) break;
    }
  }
  return result.sort((a, b) => a.time - b.time);
}
const charts = {};
for (const mode of ['accessible', 'normal', 'expert', 'rift', 'voyage']) {
  const notes = compose(mode, false),
    soloNotes = compose(mode, true);
  charts[mode] = { notes, soloNotes };
  console.log(
    mode,
    notes.length,
    soloNotes.length,
    ['flow', 'hold', 'cut'].map(k => notes.filter(n => n.kind === k).length)
  );
}
save('voices', { edition: 101, sha256, charts });
save('voyage.rift', {
  version: 2,
  track: 'myboy',
  variant: 'voyage',
  name: 'My Boy · Voyage',
  difficulty: 'normal',
  edition: 101,
  audio: { sha256, duration: master.durationMs / 1000 },
  bpm: master.nominalBpm,
  beats,
  fx: fx.sort((a, b) => a.time - b.time),
  spectrum: { step: 0.025, rgb },
  ...charts.voyage,
});
console.log(beats.filter(t => t > 138.9 && t < 140.7));
// Timeline for the shared Atelier. No stem audio or raw MIDI files.
save('analysis', {
  audio: { sha256, duration: master.durationMs / 1000 },
  bpm: master.nominalBpm,
  beats,
  measures: beats.filter((_, i) => i % 4 === 0),
  subdivisions: beats.slice(1).map((b, i) => (b + beats[i]) / 2),
  accents: fx
    .filter(f => f.type !== 'intensity')
    .map(f => ({ time: f.time, type: f.type, strength: f.value, id: f.type + ':' + f.time })),
  notes: events
    .filter(e => e.instrument !== 'Drums')
    .map(e => ({
      time: e.ms / 1000,
      end: e.end / 1000,
      pitch: e.pitch,
      instrument: e.instrument,
      id: e.sourceId,
      sustained: e.end - e.ms >= 840,
    })),
  phrases: charts.voyage.soloNotes
    .filter(n => n.kind === 'flow')
    .map(n => ({ time: n.time, end: n.end, id: n.sourceId, instrument: n.instrument })),
});
