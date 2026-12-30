// Inputs are private. Only publish gesture envelopes, timings and source references.
import fs from 'node:fs';
import { motifsFromStems } from './boss1.mjs';
import assert from 'node:assert/strict';
import { sweep } from '../long-flows.js';
import { interval } from '../recovery.js';
import { validateNotes } from '../atelier.js';
import { Session } from '../orbs.js';
const read = f => JSON.parse(fs.readFileSync(f));
const data = read(process.argv[2]),
  root = 'tracks/boss1/',
  base = motifsFromStems(data),
  world = read(root + 'voyage.rift.json');
const score = read('flow-lines.json').boss1;
for (const sha of [base.sha256, world.audio.sha256, score.sha]) assert.equal(data.audio.sha256, sha);
const out = { edition: 49, sha256: base.sha256, charts: {} };
const round = x => +x.toFixed(5);
const byTime = (a, b) => a.time - b.time;
const near = (a, b) => Math.abs(a.time - b.time);
const events = id => data.sources.find(s => s.id === id).events;
const hits = data.sources
  .filter(s => s.id.startsWith('mp3-'))
  .flatMap(s =>
    s.events.filter(e => e.type === 'onset').map(e => ({ ...e, time: round(e.time + s.offset), instrument: s.id.slice(4) }))
  )
  .sort(byTime);
const sources = h => ({ instrument: h.instrument, stemId: h.sourceId, sourceId: h.id });
function origin(n) {
  const exact = hits.find(h => h.id === n.sourceId.replace(/-line$/, ''));
  if (exact) return sources(exact);
  // Authored doubles refer to a moment rather than an individual source.
  const matches = hits.filter(h => near(n, h) < 0.043);
  const preferred =
    n.time === 2.235 ? ['synth'] : n.side < 0 ? ['drums', 'percussion'] : ['keyboard', 'strings', 'bass', 'synth'];
  const weight = h => (preferred.includes(h.instrument) ? 0.3 : 0) + h.importance * 0.06 - near(n, h) * 10;
  const h = matches.sort((a, b) => weight(b) - weight(a))[0];
  assert.ok(h);
  return { ...sources(h), cue: n.sourceId };
}
// Reserve the two voices before considering any movable accents.
const plan = ['strings', 'synth', 'strings', 'keyboard', 'strings', 'strings', 'synth', 'strings'];
const phrases = score.lines.map((l, i) => {
  const instrument = plan[i],
    p = events(instrument).find(e => e.type === 'phrase' && e.time === l.path[0][0]);
  assert.equal(p.end, l.path.at(-1)[0]);
  return { ...l, ...p, instrument, stemId: p.sourceId, sourceId: p.id };
});
function ribbon(p, start, end, opening) {
  const notes = p.contour.filter(n => n.time >= start && n.time < end);
  const attacks = hits.filter(h => h.instrument === p.instrument && h.time >= start - 0.05 && h.time < end);
  const length = end - start,
    steps = Math.ceil(length * 12);
  const samples = Array.from({ length: steps + 1 }, (_, i) => round(start + (length * i) / steps));
  if (p.split) samples[Math.round((steps * (p.path[p.split][0] - start)) / length)] = p.path[p.split][0];
  const envelope = t => Math.max(0, ...attacks.map(a => a.importance * Math.exp(-Math.abs(a.time - t) * 4)));
  const accents = [];
  for (const a of attacks.toSorted((a, b) => b.importance - a.importance)) {
    if (
      a.importance > 0.12 &&
      !accents.some(x => Math.abs(x - a.time) < 0.46) &&
      a.time > start + 0.25 &&
      a.time < end - 0.18
    )
      accents.push(a.time);
  }
  // Pitch and density are smoothed in seconds. Use a constant forward
  // component, integrate articulation to vary speed without reversing.
  const curve = samples.map(time => {
    let pitch = 0,
      density = 0;
    for (const n of notes) {
      const k = Math.exp(-0.5 * ((time - n.time) / 0.38) ** 2);
      pitch += k * n.pitch;
      density += k;
    }
    return { time, pitch: pitch / Math.max(1e-20, density), density, force: round(envelope(time)) };
  });
  const old = sweep(p.path);
  const direction = Math.sign(old.at(-1)[2] - old[0][2]);
  const speeds = curve.map(q => 0.78 + 0.12 * Math.min(6, q.density) + 0.35 * q.force);
  const progress = [0];
  for (let i = 1; i <= steps; i++)
    progress.push(progress.at(-1) + ((samples[i] - samples[i - 1]) * (speeds[i] + speeds[i - 1])) / 2);
  const pitches = curve.map(q => q.pitch),
    mid = (Math.max(...pitches) + Math.min(...pitches)) / 2;
  const range = Math.max(2, Math.max(...pitches) - Math.min(...pitches));
  let x = 0,
    v = 0;
  const path = curve.map((q, i) => {
    const f = progress[i] / progress.at(-1),
      dt = i ? q.time - samples[i - 1] : 0;
    const aim = (0.17 * (q.pitch - mid)) / range;
    const desired = 0.078 * Math.tanh((aim - x) * 30);
    v += (desired - v) * (1 - Math.exp(-dt * 5));
    x += v * dt;
    return { time: q.time, x, y: round(0.575 + direction * 0.408 * (f - 0.5)), force: q.force };
  });
  const xs = path.map(q => q.x),
    center = (Math.min(...xs) + Math.max(...xs)) / 2;
  for (const q of path) q.x = round(0.25 + q.x - center);
  return {
    path: opening ? old.map(([time, x, y]) => ({ time, x, y, force: round(envelope(time)) })) : path,
    accents: accents.sort((a, b) => a - b),
  };
}
for (const [rank, [difficulty, page]] of Object.entries(base.charts).entries()) {
  const chart = (out.charts[difficulty] = {});
  for (const solo of [false, true]) {
    const notes = [],
      key = solo ? 'soloNotes' : 'notes';
    function fits(n) {
      return notes.every(m => {
        const [a, b] = n.time < m.time ? [n, m] : [m, n],
          gap = b.time - a.end;
        const same = a.side === b.side,
          flow = a.kind === 'flow' || b.kind === 'flow';
        if (flow && (solo || !rank) && gap < (same ? 0.81 : 0.56)) return false;
        if (same) return gap >= interval(a, difficulty, world.bpm) - 0.0001 && (!flow || gap >= 0.44);
        if (!rank) return gap > 0.15;
        if (flow && gap < 0.25) return false;
        return gap < 0 || gap === 0 || gap >= [0, 0.19, 0.12, 0.085][rank];
      });
    }
    function strike(h, side, kind = 'tap', time = h.time) {
      return {
        time,
        end: time,
        side,
        kind,
        ...sources(h),
        ...(kind === 'cut' ? { direction: side < 0 ? 'up-left' : 'up-right' } : {}),
      };
    }
    // Fixed drop gestures take precedence over all opportunistic material.
    for (const drop of world.fx.filter(f => f.type === 'drop')) {
      const at = id => hits.find(h => h.instrument === id && near(drop, h) < 0.01);
      const beat = at('percussion');
      notes.push(strike(beat, -1, 'tap', drop.time));
      if (rank && (solo || drop.time > 100)) notes.push(strike(at('synth'), 1, 'tap', drop.time));
    }
    for (const [i, p] of phrases.entries()) {
      const start = i === 1 && (solo || !rank) ? p.contour[4].time : p.time;
      const end = i === 6 ? p.contour.findLast(n => n.time < 122.15 - 0.85).time : p.end;
      const { path, accents } = ribbon(p, start, end, i === 0);
      const hand = p.mode === 'left' || p.mode === 'relayRight' ? -1 : 1;
      function add(route, side, duet) {
        const time = route[0].time,
          end = route.at(-1).time;
        notes.push({
          time,
          end,
          side,
          kind: 'flow',
          duet,
          instrument: p.instrument,
          stemId: p.stemId,
          sourceId: p.sourceId,
          ribbonAccents: accents.filter(t => t >= time && t < end).map(t => round((t - time) / (end - time))),
          path: route.map(q => ({ ...q, x: side === 1 ? q.x + 0.5 : q.x })),
        });
      }
      if (!solo && rank && p.split) {
        const split = path.findIndex(q => q.time === p.path[p.split][0]);
        assert.ok(split > 0);
        add(path.slice(0, split + 1), hand, 'pass');
        add(path.slice(split), -hand, 'receive');
      } else if (!solo && rank && p.mode === 'twin' && i !== 1 && !(rank === 3 && i === 5)) {
        add(path, -1, 'twin');
        add(path, 1, 'twin');
      } else add(path, hand, 'single');
    }
    const flows = notes.filter(n => n.duet);
    // Pick the clearest attacks on the free hand per melodic segment.
    for (const f of flows) {
      if (!rank || solo || f.duet === 'twin' || f.time < 9) continue;
      const lead = [0, 0.66, 0.48, 0.36][rank],
        gap = [0, 0.82, 0.43, 0.255][rank];
      const weights = { drums: 1.55, percussion: 1.32, bass: 1.16, keyboard: 0.91, brass: 0.78, synth: 0.87, strings: 0.88 };
      const choices = hits.filter(
        h =>
          h.instrument !== f.instrument &&
          weights[h.instrument] &&
          h.time >= f.time + lead &&
          h.time < f.end - lead &&
          h.importance >= [0, 0.29, 0.2, 0.14][rank]
      );
      const strength = h => h.importance * weights[h.instrument];
      const selected = [];
      for (const h of choices.sort((a, b) => strength(b) - strength(a))) {
        if (selected.some(q => near(q, h) < gap)) continue;
        const cut =
          rank > 1 &&
          h.instrument === 'drums' &&
          h.importance > 0.54 &&
          events('drums').some(n => n.type === 'note' && [38, 39].includes(n.pitch) && near(h, n) < 0.043);
        const n = strike(h, -f.side, cut ? 'cut' : 'tap');
        if (notes.some(m => m.side === n.side && n.time > m.time - 0.48 && n.time < m.end + 0.48 && m.duet)) continue;
        selected.push(h);
        notes.push(n);
      }
    }
    // Restore authored motifs outside the reserved phrases as units.
    const motifs = new Map();
    for (const n of page[key]) {
      if (flows.some(f => n.time < f.end && n.end > f.time)) continue;
      if (!motifs.has(n.time)) motifs.set(n.time, []);
      const item = { ...n, ...origin(n) };
      if (n.kind === 'flow')
        item.path = sweep(n.path.map(q => [q.time, q.x, q.y])).map(([time, x, y]) => ({
          time,
          x: n.side > 0 ? x + 0.5 : x,
          y,
        }));
      motifs.get(n.time).push(item);
    }
    for (const group of motifs.values()) if (group.every(fits)) notes.push(...group);
    notes.sort(byTime);
    assert.equal(validateNotes(notes, world.audio.duration, difficulty, world.bpm), '');
    if (solo) assert.equal(new Session(notes, undefined, difficulty, true).notes.length, notes.length);
    chart[key] = notes;
    console.log(
      difficulty,
      key,
      notes.length,
      flows.map(f => notes.filter(n => n.kind !== 'flow' && n.time >= f.time && n.time < f.end).length).join(','),
      notes.filter(n => n.instrument === 'master').length
    );
  }
}
fs.writeFileSync(root + 'polyphony.json', JSON.stringify(out) + '\n');
