// Run from repository root with the private Boss 1 analysis as argument.
// The two other aligned instrument maps are already in the repository.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { withLongFlows } from '../long-flows.js';
import { validateNotes, interval } from '../atelier.js';
const read = f => JSON.parse(fs.readFileSync(f));
const modes = ['accessible', 'normal', 'expert', 'rift', 'voyage'];
const byTime = (a, b) => a.time - b.time || a.side - b.side;
const drums = k => ['drums', 'percussion'].includes(k);
const support = k => drums(k) || k === 'bass';
const round = x => +x.toFixed(5);

// Cue in seconds, foreground, answering voice, lead hand, activity.
// Hand reversals happen at the phrase boundary, never in the middle of a run.
const cues = {
  attraction2: [
    [0, 'synth', 'drums', 1, 0.75],
    [14.78, 'synth', 'bass', 1, 1],
    [29.08, 'bass', 'synth', -1, 0.88],
    [41.38, 'synth', 'percussion', -1, 0.7],
    [56.076, 'synth', 'drums', 1, 1.15],
    [70.78, 'bass', 'synth', -1, 0.86],
    [88.3, 'synth', 'other', -1, 0.63],
    [103.864, 'synth', 'bass', 1, 1.12],
    [118.56, 'bass', 'drums', -1, 0.93],
    [124.65, 'synth', 'drums', 1, 1.21],
    [137.78, 'synth', 'other', -1, 0.68],
    [147.968, 'synth', 'bass', 1, 1.15],
    [159.57, 'synth', 'drums', 1, 0.7],
  ],
  finalbattle: [
    [0, 'strings', 'synth', 1, 0.7],
    [10.6, 'brass', 'synth', -1, 0.83],
    [16.9, 'vocals', 'backing-vocals', 1, 0.83],
    [28.85, 'strings', 'bass', -1, 0.94],
    [42.48, 'backing-vocals', 'vocals', 1, 0.83],
    [54.84, 'synth', 'drums', 1, 1],
    [63.658, 'synth', 'bass', 1, 1.2],
    [77.83, 'strings', 'percussion', -1, 1],
    [90.86, 'backing-vocals', 'strings', 1, 0.74],
    [104.904, 'synth', 'bass', 1, 1.15],
    [115.6, 'brass', 'strings', -1, 1],
    [127.9, 'strings', 'bass', 1, 0.92],
    [134.66, 'vocals', 'backing-vocals', 1, 0.63],
    [145.35, 'woodwinds', 'vocals', -1, 0.78],
    [153.2, 'backing-vocals', 'synth', 1, 0.83],
    [162.4, 'bass', 'strings', -1, 0.93],
    [177.7, 'strings', 'synth', 1, 1],
    [183.658, 'synth', 'drums', 1, 1.25],
    [194.248, 'synth', 'bass', 1, 1.12],
    [208.36, 'vocals', 'backing-vocals', -1, 0.92],
    [223.808, 'synth', 'drums', 1, 1.2],
    [235.53, 'keyboard', 'synth', 1, 0.72],
  ],
  boss1: [
    [0, 'brass', 'strings', -1, 0.78],
    [8.38, 'strings', 'brass', 1, 0.85],
    [15, 'strings', 'brass', 1, 1],
    [22.49, 'synth', 'strings', 1, 1.14],
    [25.94, 'backing-vocals', 'bass', -1, 1.1],
    [31.72, 'bass', 'strings', -1, 0.94],
    [36.73, 'keyboard', 'bass', 1, 1],
    [42.62, 'keyboard', 'brass', 1, 1.18],
    [48.55, 'synth', 'brass', -1, 1.1],
    [55.9, 'strings', 'keyboard', 1, 1.08],
    [61.1, 'bass', 'brass', -1, 1.06],
    [66, 'backing-vocals', 'keyboard', 1, 1.02],
    [71.88, 'brass', 'bass', 1, 0.78],
    [80.13, 'strings', 'percussion', -1, 0.82],
    [90.56, 'strings', 'brass', 1, 0.92],
    [96.3, 'percussion', 'brass', -1, .95],
    [103.96, 'strings', 'percussion', -1, 0.97],
    [110.7, 'vocals', 'backing-vocals', -1, 1],
    [122.15, 'synth', 'vocals', 1, 1.24],
    [128, 'synth', 'bass', 1, 1.18],
    [139.2, 'synth', 'strings', 1, 0.9],
  ],
};

function attacks(data, boss) {
  const pool = [];
  for (const stem of data.sources) {
    const k = stem.id.replace(/^mp3-/, '').replace('lead-vocals', 'vocals');
    if (stem.midi || k === 'fx' || (boss && !stem.id.startsWith('mp3-'))) continue;
    const midi = data.sources.find(s => s.id === k + (boss ? '' : '-midi'));
    const line = midi?.events.filter(e => e.type === 'note') ?? [];
    let prior;
    for (const a of stem.events.filter(e => e.type === 'onset')) {
      const time = round(a.time + stem.offset);
      // Collapse chords onto the highest sounding note, keep actual MP3 attacks.
      const chord = line.filter(n => Math.abs(n.time + midi.offset - time) < 0.055);
      const note = chord.sort((a, b) => b.pitch - a.pitch || b.importance - a.importance)[0];
      const leap = note && prior && time - prior.time < 1.1 ? note.pitch - prior.pitch : 0;
      const entry = {
        time,
        k,
        id: a.id,
        stem: stem.id,
        weight: a.importance,
        confidence: a.confidence,
        pitch: note?.pitch,
        midiId: note?.id,
        leap,
        attack: !prior || time - prior.time > 0.44,
      };
      pool.push(entry);
      if (note) prior = entry;
    }
  }
  return pool.sort(byTime);
}

// Reprises repeat the same fingering over the actual recorded attacks.
// A slot is silent when no matching instrumental attack exists.
function signatures(id, pool, d) {
  const slots = [];
  function motif(origin, period, count, k, figure) {
    for (let i = 0; i < count; i++)
      for (const [offset, from, hand, kind] of figure) {
        if (d < from) continue;
        const t = origin + i * period + offset;
        const e = pool
          .filter(x => x.k === k && x.midiId && Math.abs(x.time - t) < 0.055)
          .sort((a, b) => Math.abs(a.time - t) - Math.abs(b.time - t))[0];
        if (e) slots.push({ e, hand, kind, from });
      }
  }
  if (id === 'attraction2') {
    // Chord, two high answers, returning chord, anticipation.
    motif(125.218, 1.838, 7, 'synth', [
      [0, 2, -1],
      [0.116, 0, 1],
      [0.346, 2, -1],
      [0.46, 3, 1],
      [0.918, 0, d ? 1 : -1],
      [1.263, 1, -1, 'cut'],
    ]);
  } else if (id === 'finalbattle') {
    // Four-note tremolo cells: keep the rising upper voice at the end.
    for (const origin of [63.658, 183.658, 223.808])
      motif(origin, 1.765, 4, 'synth', [
        [0.218, 2, -1],
        [0.66, 0, d ? 1 : -1],
        [0.99, 1, -1],
        [1.21, 3, 1],
        [1.54, 0, 1, 'cut'],
      ]);
  } else {
    // Exposed horn calls, the falling answer at the bridge and the last
    // three attacks before the choir. Keep the recorded off-grid releases.
    for (const [time,from,hand,kind] of [
      [2.873,0,-1],[5.899,1,1],[11.431,0,-1,'cut'],[15.367,1,1],[15.929,2,-1],
      [49.397,1,-1],[49.837,2,1],[61.477,1,-1],[66.119,2,1],[68.261,1,-1],
      [71.709,2,-1],[72.043,0,1,'cut'],[75.459,1,-1],[77.135,1,1],[79.431,0,-1],
      [96.481,1,-1],[105.623,1,1],[109.277,0,-1],[109.759,2,1],[110.175,1,-1,'cut']
    ]) {
      const e=pool.find(x=>x.k==='brass'&&Math.abs(x.time-time)<.001);
      if(e&&d>=from)slots.push({e,hand,kind,from});
    }
    // Answer the second drop with syncopated bass between the regular kicks.
    for (const [time,from,hand] of [[127.049,0,-1],[127.513,1,1],[128.437,0,-1],[129.359,2,1]]) {
      const e=pool.find(x=>x.k==='bass'&&Math.abs(x.time-time)<.001);
      if(e&&d>=from)slots.push({e,hand,from});
    }
    motif(42.997, 1.846, 6, 'keyboard', [
      [0, 1, 1],
      [0.462, 0, 1],
      [0.924, 2, -1],
      [1.386, 1, 1],
      [1.616, 0, -1, 'cut'],
    ]);
  }
  return slots.sort((a, b) => a.from - b.from);
}

// Phrase windows start at instrumental entries. Pick a contiguous run of
// real attacks first, leaving room for the opposite hand to answer.
function playLines(pool, sections, d, voyage, insert, notes) {
  const spacing = voyage ? .36 : [.64,.32,.231,.175][d];
  for (const [i,[from,lead,answer,hand,energy]] of sections.entries()) {
    const until = sections[i+1]?.[0] ?? 146.35;
    const line = pool.filter(e=>e.time>=Math.max(1.65,from)&&e.time<until&&e.k===lead);
    const floor=spacing/energy;
    let last=-Infinity,previous,count=0;
    for(const [j,e] of line.entries()){
      if(e.time-last<floor || (!e.midiId && e.weight<.68))continue;
      // Preserve articulation, including a pickup before a louder downbeat.
      if(!e.midiId && line.slice(j+1,j+4).some(a=>a.midiId&&a.time-e.time<floor))continue;
      if(notes.some(n=>Math.abs(n.time-e.time)<floor || (n.end>n.time&&e.time>n.time&&e.time<n.end)))continue;
      if(e.time-last>1.3)count=0;
      const change=previous && Math.abs(e.pitch-previous.pitch)>=4;
      const side=count>=2 && (change||count>=3) ? -hand : hand;
      const cut=d>0 && (lead==='brass'||lead==='percussion'||change) && e.time-last>.56 &&
        !notes.some(n=>n.kind==='cut'&&Math.abs(n.time-e.time)<1.45);
      if(insert(e,side,cut?'cut':'tap',true)||insert(e,-side,'tap',true)){
        last=e.time;previous=e;count=side===hand?count+1:0;
      }
    }
    // Reserve answering phrases, not isolated ticks of a metronome.
    last=-Infinity;
    for(const e of pool){
      if(e.time<Math.max(1.65,from)||e.time>=until||e.k!==answer||e.time-last<floor*1.65)continue;
      if(!e.midiId&&e.weight<.7)continue;
      if(notes.some(n=>Math.abs(n.time-e.time)<floor||n.time<e.time&&n.end>e.time))continue;
      if(insert(e,-hand,'tap',true))last=e.time;
    }
  }
}

function arrange(id, world, base, pool, mode, solo) {
  const voyage = mode === 'voyage',
    difficulty = voyage ? 'normal' : mode,
    d = modes.indexOf(difficulty);
  const { audio, bpm } = world;
  const drops = world.fx.filter(e => e.type === 'drop');
  const notes = [];
  const flowGap = solo ? 0.815 : 0.44;
  // Reserve the movement first. The opening orbit and hand-offs stay intact.
  for (let n of base.filter(x => ['hold', 'flow'].includes(x.kind))) {
    if (id === 'boss1' && n.kind === 'flow' && n.time === 116.3387 && n.end > 122) {
      const end = 121.1508;
      n = {
        ...n,
        end,
        path: n.path.map(p => ({ ...p, time: n.time + ((p.time - n.time) * (end - n.time)) / (n.end - n.time) })),
      };
    }
    if (id === 'attraction2' && n.kind === 'flow' && drops.some(x => x.time > n.time && x.time < n.end + 0.82))
      continue;
    notes.push(n);
  }
  const locked = [...notes];
  function fits(n, force = false) {
    return !notes.some(m => {
      const same = m.side === n.side;
      const gap = Math.max(n.time - m.end, m.time - n.end);
      if (m.kind === 'flow' || m.kind === 'hold') {
        if (gap < 0 && !same && !solo && d > 0 && n.kind === 'tap' && gap < -0.52) {
          return locked.some(o => o !== m && o.time < n.time + 0.38 && o.end > n.time - 0.38);
        }
        return gap < (m.kind === 'flow' ? flowGap : 0.39);
      }
      if (same) return gap < interval(n.time < m.time ? n : m, difficulty, bpm) + 0.009;
      if (force && gap === 0) return false;
      return gap < [0.44, 0.24, 0.18, 0.142][d];
    });
  }
  for (const drop of drops) {
    if (notes.some(n => Math.abs(n.time - drop.time) < 0.04)) continue;
    for (const side of solo || !d ? [1] : [-1, 1]) {
      const n = {
        time: drop.time,
        end: drop.time,
        side,
        kind: 'tap',
        source: 'drop',
        sourceId: 'drop:' + drop.time,
        confidence: 1,
      };
      if (fits(n, true)) notes.push(n);
    }
  }
  const sections = cues[id];
  const phrase = t => sections.findLastIndex(c => c[0] <= t);
  function insert(e, side, kind, motif = false, dual = false) {
    const n = {
      time: e.time,
      end: e.time,
      side,
      kind,
      source: e.k,
      instrument: e.k,
      stemId: e.stem,
      sourceId: e.id,
      confidence: e.confidence,
      midiId: e.midiId,
      pitch: e.pitch,
      phrase: phrase(e.time),
    };
    if (motif) n.motif = true;
    if (kind === 'cut') n.direction = (e.leap < 0 && d > 1 ? 'down' : 'up') + (side > 0 ? '-right' : '-left');
    if (!fits(n, dual)) return false;
    notes.push(n);
    return true;
  }
  for (const { e, hand, kind } of signatures(id, pool, d)) insert(e, hand, d ? kind || 'tap' : 'tap', true);
  if(id==='boss1')playLines(pool,sections,d,voyage,insert,notes);
  // Rank within each phrase. Intervals shape density, never the timestamps.
  const candidates = [];
  for (const e of pool) {
    if (e.time < 1.65 || e.time > audio.duration - 1.1) continue;
    const [, lead, answer, hand, energy] = sections[phrase(e.time)];
    const foreground = e.k === lead,
      response = e.k === answer;
    const melody = !support(e.k);
    const score =
      (id==='boss1' ? (e.k==='drums'?-.14:e.k==="other"?-.16:melody?.09:0) : 0) +
      e.weight * 0.86 +
      (foreground ? 0.49 : response ? 0.26 : 0) +
      (e.midiId ? (id==="boss1"?.42:.22) : 0) +
      (melody ? 0.09 : 0) +
      (e.attack ? 0.1 : 0) +
      Math.min(0.27, Math.abs(e.leap) * 0.044);
    if (!e.midiId && !drums(e.k) && e.weight < 0.47) continue;
    const side = foreground ? hand : response ? -hand : support(e.k) === support(lead) ? hand : -hand;
    candidates.push({ e, score, energy, side });
  }
  // Anchor the countervoice on isolated strong attacks. Let the lead run
  // through the gap. In the exposed melodic cells, leave the first answer alone.
  const exposed = t =>
    id === 'attraction2' ? t > 124.65 && t < 137.78 : id === 'boss1' ? t > 42.62 && t < 54 : t > 183.65 && t < 191;
  const anchors = id==='boss1' ? [] : candidates
    .filter(({ e, energy }) => drums(e.k) && energy >= 0.85 && e.weight > 0.46)
    .sort((a, b) => b.e.weight - a.e.weight);
  const pulse = [];
  for (const { e, side, energy } of anchors) {
    if (exposed(e.time) && d < 2) continue;
    const spacing = ((voyage ? 1.95 : [2.6, 1.67, 1.27, 1.06][d]) * (id === 'boss1' ? 1.8 : 1)) / energy;
    if (
      pulse.some(t => Math.abs(t - e.time) < spacing) ||
      notes.some(n => Math.abs(e.time - n.time) < (d === 0 ? 0.62 : 0.32))
    )
      continue;
    if (d < 2 && locked.some(n => n.time < e.time && e.time < n.end)) continue;
    if (insert(e, side, 'tap')) pulse.push(e.time);
  }
  const ranked = candidates.sort((a, b) => b.score - a.score);
  for (const { e, energy, score, side } of ranked) {
    const inside = locked.some(n => e.time > n.time && e.time < n.end);
    const gap = ((voyage ? 0.46 : [0.67, 0.37, 0.265, 0.195][d]) * (id === 'boss1' ? 0.88 : 1)) / energy;
    const rest = inside ? [9, 0.82, 0.59, 0.43][d] : gap;
    if (notes.some(n => Math.abs(n.time - e.time) < rest)) continue;
    if (score < [0.65, 0.53, 0.44, 0.36][d] - (energy - 1) * 0.36) continue;
    const cut =
      !inside &&
      d > 0 &&
      (Math.abs(e.leap) >= 5 || e.k === 'brass' || e.k === 'percussion' || e.weight > 0.82) &&
      !notes.some(n => n.kind === 'cut' && Math.abs(n.time - e.time) < [3, 1.6, 0.96, 0.78][d]);
    if (!insert(e, side, cut ? 'cut' : 'tap')) insert(e, -side, cut ? 'cut' : 'tap');
  }
  // Unisons require two distinct audible sources on one transient.
  if (!solo && d >= 2) {
    let last = -10;
    for (const n of [...notes].sort(byTime)) {
      if (n.kind !== 'tap' || !n.instrument || n.time - last < (d === 2 ? 6 : 3) || sections[phrase(n.time)][4] < 1)
        continue;
      if (notes.some(m => m !== n && n.time > m.time - 0.215 && n.time < m.end + 0.215)) continue;
      const hit = pool.find(
        e =>
          e.weight > 0.4 && e.midiId && support(e.k) !== support(n.instrument) && Math.abs(e.time - n.time) < 0.024
      );
      if (hit && insert({ ...hit, time: n.time }, -n.side, 'tap', false, true)) last = n.time;
    }
  }
  // Pass a repeated figure to the other thumb at a pitch change or a
  // breathing point. Never move a relay, double, drop or authored response.
  notes.sort(byTime);
  let run = 0,
    previous;
  for (const n of notes) {
    const turn =
      previous && n.side === previous.side && (run >= 4 || (run >= 2 && Math.abs(n.pitch - previous.pitch) >= 5));
    if (turn && n.instrument && !n.motif && ['tap', 'cut'].includes(n.kind)) {
      const flipped = { ...n, side: -n.side };
      if (fits(flipped, true)) {
        n.side = flipped.side;
        if (n.direction) n.direction = n.direction.split('-')[0] + (n.side === 1 ? '-right' : '-left');
      }
    }
    run = n.side === previous?.side ? run + 1 : 1;
    previous = n;
  }
  return notes;
}

for (const id of (process.argv.includes('--boss-only')?['boss1']:['attraction2', 'finalbattle', 'boss1'])) {
  const root = 'tracks/' + id + '/';
  const world = read(root + 'voyage.rift.json');
  const data = read(id === 'boss1' ? process.argv[2] : root + 'instruments.json');
  assert.equal(world.audio.sha256, data.audio.sha256);
  const pool = attacks(data, id === 'boss1');
  if(id==='boss1'){
    // Compact master-time cues, no raw audio or MIDI files in the client.
    const cues={};
    for(const e of pool){
      if(e.time<0||(!e.midiId&&e.weight<.39))continue;
      (cues[e.k]??=[]).push([Math.round(1000*e.time),Math.round(100*Math.min(1,e.weight+.15)),e.pitch??0]);
    }
    fs.writeFileSync('ensemble.js','// Boss 1 · stem attacks in master ms, strength, confirmed MIDI pitch (0 if unknown).\nexport const ensemble='+JSON.stringify(cues)+';\n');
  }
  const charts = {};
  const attraction = id === 'attraction2' ? read(root + 'performance.json') : null;
  const boss = id === 'boss1' ? read(root + 'flow51.json') : null;
  for (const mode of modes) {
    const original =
      mode === 'voyage'
        ? boss
          ? withLongFlows({ ...world, soloNotes: world.notes }, read('flow-lines.json'))
          : world
        : (boss?.charts[mode] ?? attraction?.pages[mode] ?? read(root + 'v30/' + mode + '.rift.json'));
    const chart = (charts[mode] = {});
    for (const key of ['notes', 'soloNotes']) {
      const notes = (chart[key] = arrange(id, world, original[key], pool, mode, key === 'soloNotes'));
      const problem = validateNotes(notes, world.audio.duration, mode === 'voyage' ? 'normal' : mode, world.bpm);
      const basic = notes.filter(x => x.kind === 'tap' || x.kind === 'cut');
      const perc = basic.filter(x => drums(x.instrument));
      const hits = basic.filter(x => world.beats.some(t => Math.abs(t - x.time) < 0.06));
      const ratio = x => Math.round((x.length * 100) / basic.length);
      const missing = world.fx.filter(x => x.type === 'drop' && !notes.some(n => Math.abs(n.time - x.time) < 0.04));
      assert.equal(problem, '', id + ' ' + mode + ' ' + key + ' ' + problem);
      assert.deepEqual(missing, [], 'Accent majeur absent');
      if (id === 'boss1') {
        assert.deepEqual(notes.find(n => n.kind === 'flow'), original[key].find(n => n.kind === 'flow'));
      }
      console.log(
        id,
        mode,
        key,
        notes.length,
        'drum%',
        ratio(perc),
        'beat%',
        ratio(hits),
        'midi%',
        ratio(basic.filter(x => x.midiId)),
        'motifs',
        notes.filter(x => x.motif).length,
        problem,
        missing.map(x => x.time).join(',')
      );
    }
  }
  fs.writeFileSync(
    root + 'voices.json',
    JSON.stringify({ edition: id==='boss1'?80:69, sha256: world.audio.sha256, charts }) + '\n'
  );
}
