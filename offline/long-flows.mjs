// Build compact, non-audio paths from the private Boss 1 MIDI analysis and
// the master phrases already available for the other seven tracks.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const read = f => JSON.parse(fs.readFileSync(f));
const midi = read(process.argv[2]);
const tracks = ['boss1', 'boss3', 'mywork', '28012022', 'desert3', 'attraction2', 'evi6', 'zen'];
const round = x => +x.toFixed(5);
function draw(start, end, notes, mode) {
  const events = notes.filter(n => n.time >= start - 0.001 && n.time < end);
  const pitch = events.map(n => n.pitch);
  const center = (Math.max(...pitch) + Math.min(...pitch)) / 2;
  const range = Math.max(3, Math.max(...pitch) - Math.min(...pitch));
  // Time-domain smoothing suppresses repeated octave jumps and preserves
  // the contour across sustained notes. Lateral turns fall on phrase accents.
  const tone = t => {
    const note = events.findLast(n => n.time <= t) ?? events[0];
    return (note.pitch - center) / range;
  };
  const steps = Math.ceil((end - start) * 12);
  const smooth = t => {
    let v = 0,
      w = 0;
    for (let j = -12; j <= 12; j++) {
      const k = 13 - Math.abs(j);
      v += tone(t + j * 0.04) * k;
      w += k;
    }
    return v / w;
  };
  const knots = [start];
  for (const p of events) if (p.time - knots.at(-1) >= 0.86 && end - p.time > 0.64) knots.push(p.time);
  knots.push(end);
  const path = [];
  for (let i = 0; i <= steps; i++) {
    const t = start + ((end - start) * i) / steps;
    const j = Math.max(
      0,
      knots.findLastIndex(x => x < t)
    );
    const f = (t - knots[j]) / (knots[j + 1] - knots[j]);
    const x = 0.25 + (j % 2 ? 1 : -1) * 0.075 * (1 - 2 * f * f * (3 - 2 * f));
    const y = 0.58 - 0.42 * smooth(t);
    const prev = path.at(-1);
    const speed = prev ? Math.hypot(x - prev[1], y - prev[2]) / (t - prev[0]) : 0;
    const k = speed > 0.46 ? 0.46 / speed : 1;
    path.push([round(t), round(prev ? prev[1] + (x - prev[1]) * k : x), round(prev ? prev[2] + (y - prev[2]) * k : y)]);
  }
  // Split on the note attack nearest the middle. Paths share the split point.
  let split;
  if (mode.startsWith('relay')) {
    const choices = events.filter(n => n.time - start > 1.3 && end - n.time > 1.3);
    const mid = (start + end) / 2;
    const beat = choices.sort((a, b) => Math.abs(a.time - mid) - Math.abs(b.time - mid))[0]?.time ?? mid;
    split = path.findIndex(n => n[0] >= beat);
    const a = path[split - 1],
      b = path[split];
    const k = (beat - a[0]) / (b[0] - a[0]);
    b[1] = round(a[1] + (b[1] - a[1]) * k);
    b[2] = round(a[2] + (b[2] - a[2]) * k);
    b[0] = round(beat);
    if (b[0] - a[0] < 0.02) {
      path.splice(split - 1, 1);
      split--;
    }
  }
  return { mode, split, path };
}
function boss() {
  const plan = [
    ['strings', 4.47, 'left'],
    ['synth', 22.48, 'twin'],
    ['strings', 36.73, 'relayLeft'],
    ['keyboard', 54, 'right'],
    ['strings', 80.14, 'relayRight'],
    ['strings', 98.11, 'twin'],
    ['synth', 116.34, 'left'],
    ['strings', 133.22, 'twin'],
  ];
  return plan.map(([id, t, mode]) => {
    const p = midi.sources.find(s => s.id === id).events.find(e => e.type === 'phrase' && Math.abs(e.time - t) < 0.03);
    return draw(p.time, p.end, p.contour, mode);
  });
}
function phrases(a) {
  const all = a.phrases.flatMap(p => p.segments).sort((a, b) => a.time - b.time);
  const candidates = [];
  for (let i = 0; i < all.length; i++) {
    let last = all[i];
    for (let j = i + 1; j < all.length; j++) {
      const n = all[j];
      if (n.time - last.end > 0.8 || n.end - all[i].time > 6.2) break;
      last = n;
      if (j - i < 3 || last.end - all[i].time < 3.45 || all[i].time < 4) continue;
      const run = all.slice(i, j + 1);
      const variety = new Set(run.map(s => s.pitch)).size;
      if (variety < 2) continue;
      const quality = last.end - all[i].time + 0.15 * Math.min(variety, 7) + 0.08 * Math.min(15, run.length);
      candidates.push({ time: all[i].time, end: last.end, run, quality });
    }
  }
  const chosen = [];
  for (const a of candidates.sort((a, b) => b.quality - a.quality)) {
    if (chosen.every(b => Math.abs(a.time - b.time) > 15)) chosen.push(a);
    if (chosen.length >= 7) break;
  }
  return chosen
    .sort((a, b) => a.time - b.time)
    .map((p, i) => draw(p.time, p.end, p.run, ['left', 'twin', 'relayLeft', 'relayRight', 'right', 'twin', 'left'][i]));
}
const book = {};
for (const track of tracks) {
  const a = read('tracks/' + track + '/analysis.json');
  if (track === 'boss1') assert.equal(midi.audio.sha256, a.audio.sha256);
  const lines = track === 'boss1' ? boss() : phrases(a);
  console.log(track, lines.map(l => l.mode + ' ' + l.path[0][0].toFixed(1) + '–' + l.path.at(-1)[0].toFixed(1)).join(' '));
  book[track] = { sha: a.audio.sha256, lines };
}
fs.writeFileSync('flow-lines.json', JSON.stringify(book) + '\n');
