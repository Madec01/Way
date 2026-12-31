// The supplied data is already aligned to the decoded master, including the tempo map.
export const MY_BOY_SHA = '5920feec775b29df6835efac36be84c354efff9065046132bf02a9d038ac6b70';
export const impacts = [32710, 75850, 108210, 162140];
const clamp = x => Math.max(0, Math.min(1, x));
function ease(x) {
  x = clamp(x);
  return x * x * (3 - 2 * x);
}
function indexAt(events, ms) {
  let lo = 0,
    hi = events.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (events[mid].ms <= ms) lo = mid + 1;
    else hi = mid;
  }
  return lo - 1;
}
function nearest(events, ms) {
  const i = indexAt(events, ms);
  if (i < 0) return events[0];
  const a = events[i],
    b = events[i + 1];
  return b && b.ms - ms < ms - a.ms ? b : a;
}
function pulse(events, ms, span) {
  const event = events[indexAt(events, ms)];
  if (!event || ms - event.ms >= span) return 0;
  return event.force * (1 - (ms - event.ms) / span) ** 2;
}
// Mouth contacts inferred from minima and spectral shifts of the isolated vocal.
// Targets are approximate stage articulation, not a phonetic transcript.
const closures = [15915, 16210, 26730, 27075, 145395, 145715].map(ms => ({ ms }));
const channels = [
  'Lead Vocals',
  'Backing Vocals',
  'Drums',
  'Bass',
  'Guitar',
  'Keyboard',
  'Strings',
  'Synth',
  'Other',
  'Woodwinds',
  'kickBand',
  'snareBand',
  'cymbalBand',
];
const byTime = (a, b) => a.ms - b.ms;
export function createScore(data) {
  const { format, master, cues, envelopes, midi } = data;
  if (
    format !== 'rift-myboy-visual-v2' ||
    master.sha256 !== MY_BOY_SHA ||
    master.durationMs !== 202560 ||
    !data.alignment.alreadyApplied ||
    cues.length !== 37 ||
    envelopes.hz !== 40 ||
    envelopes.frames.length !== 8103 ||
    envelopes.frames.some(row => row.length !== 13) ||
    channels.some(k => !envelopes.channels.includes(k)) ||
    Object.values(midi).reduce((sum, rows) => sum + rows.length, 0) !== 7001
  )
    throw Error('My Boy • conduite incompatible avec le master');
  const { frames, referenceRms } = envelopes;
  const col = Object.fromEntries(envelopes.channels.map((name, i) => [name, i]));
  function env(key, ms) {
    const at = Math.min(frames.length - 1, Math.max(0, ms / 25)),
      i = at | 0;
    const c = col[key],
      a = frames[i][c],
      b = frames[Math.min(i + 1, frames.length - 1)][c];
    return (a + (b - a) * (at - i)) / 255;
  }
  const stems = (key, ms) => 0.25 * env(key, ms - 30) + 0.5 * env(key, ms) + 0.25 * env(key, ms + 30);
  function chords(name) {
    const out = [];
    const sorted = midi[name].slice().sort((a, b) => a[0] - b[0]);
    for (const [ms, end, pitch, vel] of sorted) {
      const prev = out.at(-1);
      if (prev && ms - prev.ms <= 32) {
        prev.end = Math.max(prev.end, end);
        prev.pitch = Math.max(prev.pitch, pitch);
        prev.force = Math.max(prev.force, vel / 127);
        prev.count++;
      } else out.push({ ms, end, pitch, force: vel / 127, count: 1 });
    }
    return out;
  }
  const guitar = chords('Guitar'),
    voice = chords('Vocals'),
    keys = chords('Keyboard'),
    synth = chords('Synth');
  // Keep the sustained upper line independent from rhythm-guitar strums.
  const melody=midi.Guitar.filter(([, ,key])=>key>=60)
    .map(([ms,end,key])=>({ms,end,key})).sort(byTime);
  const reach=melody.reduce((d,n)=>Math.max(d,n.end-n.ms),0);
  const drums = { 36: [], 38: [], 42: [] };
  for (const [ms, , note, velocity] of midi.Drums) {
    if (!drums[note]) continue;
    const band = note === 36 ? 'kickBand' : note === 38 ? 'snareBand' : 'cymbalBand';
    const peak = Math.max(env(band, ms - 15), env(band, ms), env(band, ms + 25));
    // Fuse the four nearly coincident kicks into the authored contacts.
    const impact = note === 36 && impacts.find(t => Math.abs(t - ms) < 10);
    if (peak > 0.08) drums[note].push({ ms: impact || ms, force: clamp(peak * (0.72 + (0.65 * velocity) / 127)) });
  }
  Object.values(drums).forEach(list => list.sort(byTime));
  const anchors = impacts.map(ms => ({ ms, force: 1 }));
  for (const [ms, force] of [
    [10080, 0.32],
    [33554, 0.62],
    [34059, 0.76],
    [54278, 0.93],
    [183700, 0.99],
  ])
    anchors.push({ ms, force });
  anchors.sort(byTime);
  // Keep the entire articulation line for hair. Reserve the torso for phrases
  // with enough space for anticipation, follow-through and recovery.
  const candidates = [];
  for (const g of guitar) {
    const t = g.ms,
      pre = env('Guitar', t - 50);
    const peak = Math.max(env('Guitar', t), env('Guitar', t + 30), env('Guitar', t + 60));
    const attack = clamp(peak - pre);
    g.force = clamp(peak * (0.4 + 0.22 * g.force + 0.085 * Math.min(g.count, 5)) + 0.55 * attack);
    if (
      t < 32710 ||
      t > 188700 ||
      (t > 118900 && t < 140430) ||
      (t >= 140430 && t < 151350) ||
      (t >= 97470 && t < 108210) ||
      peak < 0.35 ||
      Math.abs(nearest(anchors, t).ms - t) < 620
    )
      continue;
    if (g.force > 0.44 && (g.count > 1 || attack > 0.1))
      candidates.push({ ms: t, force: Math.min(0.83, g.force * 0.85) });
  }
  const body = anchors.slice();
  for (const g of candidates.sort((a, b) => b.force - a.force))
    if (body.every(b => Math.abs(g.ms - b.ms) > 735)) body.push(g);
  body.sort(byTime);
  const acts = [...new Set(cues.map(c => c.act))];
  const scenes = cues.map(cue => ({ ms: cue.tMs, act: acts.indexOf(cue.act) + 1, cue }));
  function sample(t) {
    const ms = Math.min(master.durationMs, Math.max(0, t * 1000));
    const i = Math.max(0, indexAt(scenes, ms));
    const { act, cue } = scenes[i],
      next = scenes[i + 1];
    let pressure = cue.pressure;
    if (next)
      pressure += (next.cue.pressure - pressure) * ease(1 - (next.ms - ms) / Math.min(1350, next.ms - cue.tMs));
    const j = indexAt(body, ms);
    const prev = body[j],
      after = body[j + 1];
    const gesture = nearest(body, ms);
    const solo = ms >= 119040 && ms < 140430;
    const sung = voice[indexAt(voice, ms)],
      played = guitar[indexAt(guitar, ms)];
    let upper=0, contour=0;
    if(solo)for(let k=indexAt(melody,ms+120);k>=0;k--){
      const n=melody[k];
      if(n.ms<ms-reach-120)break;
      if(ms>=n.ms&&ms<n.end)upper=Math.max(upper,n.key);
      const weight=ease((ms-n.ms+120)/190)*ease((n.end-ms+120)/190);
      contour=Math.max(contour,weight*clamp((n.key-60)/26));
    }
    const contact = ease((Math.abs(nearest(closures, ms).ms - ms) - 19) / 68);
    const soft = ms < 27100 || (ms >= 140430 && ms < 151350) || ms >= 189130;
    const lead = clamp((stems('Lead Vocals', ms) - 0.052) * 1.17) * contact * (soft ? 0.6 : 1);
    const back = clamp((stems('Backing Vocals', ms) - 0.12) * 1.05) * (ms >= 140430 && ms < 151350 ? 0 : 1);
    return {
      act,
      cue,
      pressure: pressure / 5,
      solo,
      lead,
      back,
      voicePitch: sung && ms < sung.end ? sung.pitch : 0,
      pitch: upper || (played && ms < played.end ? played.pitch : 0),
      contour,
      hit: (ms - gesture.ms) / 1000,
      force: gesture.force,
      // Adjacent accents allow long locks of hair to keep moving through
      // the midpoint where the nearest gesture changes.
      prevHit: prev ? (ms - prev.ms) / 1000 : 999,
      prevForce: prev?.force ?? 0,
      nextHit: after ? (ms - after.ms) / 1000 : -999,
      nextForce: after?.force ?? 0,
      guitar: stems('Guitar', ms),
      fine: pulse(guitar, ms, 185),
      bass: stems('Bass', ms),
      kick: pulse(drums[36], ms, 245),
      snare: pulse(drums[38], ms, 170),
      hat: pulse(drums[42], ms, 110),
      keys: env('Keyboard', ms) * (0.68 + 0.32 * pulse(keys, ms, 370)),
      synth: stems('Synth', ms) * (0.8 + 0.2 * pulse(synth, ms, 310)),
      strings: stems('Strings', ms) * Math.min(0.15, referenceRms.Strings / referenceRms.Guitar),
      air: stems('Other', ms) * 0.065 + stems('Woodwinds', ms) * Math.min(0.02, referenceRms.Woodwinds),
    };
  }
  sample.accents = body;
  return sample;
}
