// Run from the repository root with the private, aligned MP3 + MIDI analysis.
// Publish only playable gestures. Voyage already carries the master lighting.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { arrange } from '../arrange.js';
import { validateNotes } from '../atelier.js';
const read = f => JSON.parse(fs.readFileSync(f));
const root = 'tracks/boss1/',
  master = read(root + 'voyage.rift.json');
export function motifsFromStems(analysis, preserveSources = true) {
assert.equal(analysis.audio.sha256, master.audio.sha256);
const modes = ['accessible', 'normal', 'expert', 'rift'];
const byTime = (a, b) => a.time - b.time;
const near = (a, b) => Math.abs(a.time - b.time);

const pitchRoles = ['strings', 'synth', 'keyboard'];
const hits = [];
for (const s of analysis.sources.filter(s => s.id.startsWith('mp3-'))) {
  const name = s.id.slice(4);
  const midi = analysis.sources.find(m => m.id === (name === 'lead-vocals' ? 'vocals' : name));
  const notes = midi?.events.filter(e => e.type === 'note') ?? [];
  for (const a of s.events.filter(e => e.type === 'onset')) {
    const time = +(a.time + s.offset).toFixed(5);
    if (time < 2 || time > 144) continue;
    const note = notes.reduce((best, n) => (!best || Math.abs(n.time - time) < Math.abs(best.time - time) ? n : best), null);
    const match = note && Math.abs(note.time - time) < 0.043 ? note : null;
    hits.push({ name, time, match, weight: a.importance, role: s.role, id: a.id });
  }
}
hits.sort(byTime);
const phrases = [];
for (const name of pitchRoles) {
  const line = hits.filter(h => h.name === name && h.match);
  for (const h of line) {
    const g = line.filter(p => p.time >= h.time && p.time < h.time + 1.85);
    const pitches = g.map(p => p.match.pitch),
      range = Math.max(...pitches) - Math.min(...pitches);
    if (
      g.length < 3 ||
      range < 2 ||
      range > 15 ||
      g.at(-1).time - h.time < 0.72 ||
      g.some((p, i) => i && p.time - g[i - 1].time > 0.78)
    )
      continue;
    phrases.push({
      time: h.time,
      end: g.at(-1).time,
      role: 'lead',
      type: 'phrase',
      id: h.id + '-line',
      importance: 1,
      confidence: 0.96,
      contour: g.map(p => ({ time: p.time, pitch: p.match.pitch })),
      value: g.reduce((v, p) => v + p.weight, 0) / g.length,
    });
  }
}
const out = { edition: 42, sha256: master.audio.sha256, charts: {} };
for (const [rank, difficulty] of modes.entries()) {
  const pool = [],
    moments = [];
  const lastCut = {};
  for (const h of hits) {
    const { name, time, weight, match, id, role } = h;
    const drum = name === 'drums',
      secondary = ['percussion', 'lead-vocals', 'other', 'backing-vocals'].includes(name);
    if (secondary && rank < 2 && !match) continue;
    if (!match && weight < [0.51, 0.39, 0.29, 0.19][rank]) continue;
    const e = {
      time,
      end: time,
      id,
      role,
      type: 'onset',
      importance: Math.min(1, weight * 1.25 + 0.06),
      confidence: match ? 0.96 : 0.63,
    };
    if (
      drum &&
      match &&
      [38, 39].includes(match.pitch) &&
      weight > 0.55 &&
      time - (lastCut[role] ?? -5) > [4, 2, 1.1, 0.68][rank]
    ) {
      e.kind = 'snare';
      lastCut[role] = time;
    }
    if (match && ['bass', 'brass', 'backing-vocals'].includes(name) && match.end - time > 0.48 && match.end - time < 1.95) {
      e.type = 'note';
      e.end = match.end;
      e.importance = Math.max(e.importance, 0.8);
    }
    pool.push(e);
  }
  // Place echoes at section boundaries and reserve collinear accents for both hands.
  for (const drop of master.fx.filter(e => e.type === 'drop')) {
    moments.push({ time: drop.time, gesture: rank ? 'double' : 'tap', importance: 3 });
  }
  const selected = [];
  for (const p of [...phrases].sort((a, b) => b.value - a.value)) {
    if (selected.some(q => near(q, p) < [18, 12, 8, 6][rank])) continue;
    selected.push(p);
    pool.push(p);
  }
  if (rank >= 2) {
    let last = 0;
    for (const h of hits.filter(h => h.name === 'drums' && h.weight > 0.55)) {
      if (
        h.time - last < (rank === 2 ? 9 : 4) ||
        !hits.some(p => ['keyboard', 'strings', 'bass', 'synth'].includes(p.name) && p.weight > 0.25 && near(p, h) < 0.038)
      )
        continue;
      moments.push({ time: h.time, gesture: 'double', importance: 3 });
      last = h.time;
    }
  }
  // The synth pickup is a consistent first cue across difficulties.
  moments.push({ time: 2.235, gesture: 'tap', side: -1 });
  // Cluster competing attacks by perceptual weight before assigning thumbs.
  const candidates = [];
  for (const a of pool.sort((a, b) => strength(b) - strength(a))) {
    if (a.type === 'onset' && a.kind !== 'snare' && candidates.some(p => near(a, p) < [0.47, 0.278, 0.211, 0.144][rank]))
      continue;
    if (!rank && a.type === 'onset' && a.kind !== 'snare' && a.importance < 0.66) continue;
    candidates.push(a);
  }
  function strength(e) {
    return e.importance + 0.5 * e.confidence + (e.type === 'onset' ? (e.kind === 'snare' ? 1 : 0) : 2);
  }
  const chart = (out.charts[difficulty] = {});
  for (const solo of [false, true]) {
    const sources = [...new Set(candidates.map(e => e.role))].map(role => ({
      id: role,
      role,
      events: candidates.filter(e => e.role === role),
    }));
    let { notes } = arrange([], { sources, moments, difficulty, solo, bpm: master.bpm, duration: master.audio.duration });
    if (rank < 2) {
      const sustained = notes.filter(n => n.end > n.time);
      notes = notes.filter(
        (n, i) =>
          (rank || n.time !== notes[i - 1]?.time) &&
          !sustained.some(
            s =>
              s !== n &&
              (!rank || s.kind === 'flow') &&
              n.time < s.end + 0.31 &&
              n.end > s.time - 0.31 &&
              (n.time === n.end || (n.kind === 'hold' && (s.kind === 'flow' || s.time < n.time)))
          )
      );
    }
    for (const n of notes) {
      if (
        rank === 3 &&
        n.double &&
        hits.some(h => h.name === 'keyboard' && near(h, n) < 0.04) &&
        !master.fx.some(e => e.type === 'drop' && near(e, n) < 0.05) &&
        !notes.some(m => m.side === n.side && m.time > n.time && m.time < n.time + 0.26)
      ) {
        n.kind = 'cut';
        n.direction = n.side < 0 ? 'up-left' : 'up-right';
      }
      if (n.kind === 'cut' && !n.double && rank >= 2 && hits.some(h => h.name === 'keyboard' && near(h, n) < 0.055))
        n.direction = n.side < 0 ? 'down-left' : 'down-right';
      for (const k of Object.keys(n)) if (!(preserveSources && k === 'sourceId') && !['time', 'end', 'kind', 'path', 'direction', 'side'].includes(k)) delete n[k];
    }
    assert.equal(validateNotes(notes, master.audio.duration, difficulty, master.bpm), '');
    chart[solo ? 'soloNotes' : 'notes'] = notes;
    if (!preserveSources) console.log(
      difficulty,
      solo,
      notes.length,
      ['cut', 'hold', 'flow'].map(k => notes.filter(n => n.kind === k).length),
      notes.filter((n, i) => n.time === notes[i - 1]?.time).length,
      notes.filter(n => n.kind === 'flow' && notes.some(m => m.time > n.time && m.time < n.end)).length
    );
  }
}
return out;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const clean = motifsFromStems(read(process.argv[2]), false);
  fs.writeFileSync(root + 'arrangements.json', JSON.stringify(clean) + '\n');
}
