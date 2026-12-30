// Read only the released analyses. The scene needs no MIDI reader or private audio.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { mergeAnalysis } from '../source-rack.js';

const path = name => new URL('../tracks/attraction2/' + name, import.meta.url);
const read = name => JSON.parse(readFileSync(path(name + '.json')));
export const channels = ['drums', 'bass', 'percussion', 'synth', 'other'];
export const rate = 20;

export function loadSources() {
  const sha256 = createHash('sha256')
    .update(readFileSync(path('music.mp3')))
    .digest('hex');
  const chart = read('voyage.rift');
  const { master, lights } = read('performance');
  if (chart.audio.sha256 !== sha256 || master !== sha256) throw Error('Master incompatible');
  const sources = mergeAnalysis([], read('instruments'), sha256);
  const lanes = Object.fromEntries(
    sources.map(({ id, events, offset }) => [id, events.map(e => ({ ...e, time: e.time + offset, end: e.end + offset }))])
  );
  return { sha256, chart, lights, lanes };
}

// Prefer the salient upper voice used by offline/attraction.mjs. Average overlapping
// phrases over a soft window and drift back to neutral in gaps between phrases.
function gaze(events, count) {
  const total = new Float64Array(count);
  const weight = new Float64Array(count);
  for (const { time, end, pitch, importance } of events) {
    if (pitch < 48) continue;
    const strength = importance ** 2 * Math.min(1, (end - time) / 0.18);
    const start = Math.max(0, Math.floor((time - 1.2) * rate));
    const stop = Math.min(count, Math.ceil((end + 1.2) * rate));
    for (let i = start; i < stop; i++) {
      const dt = Math.max(0, time - i / rate, i / rate - end);
      const w = strength * Math.max(0, 1 - (dt / 1.2) ** 2) ** 3;
      weight[i] += w;
      total[i] += w * Math.tanh((pitch - 65) / 6);
    }
  }
  return Array.from(total, (v, i) => +(0.5 + (0.5 * v) / (0.12 + weight[i])).toFixed(4));
}

export function tides({ sha256, lights, chart, lanes }) {
  const synth = lights[channels.indexOf('synth')];
  let angle = 0;
  const phase = synth.map((value, i) => {
    if (i) angle += (0.84 * (value + synth[i - 1])) / (2 * 255 * rate);
    return +angle.toFixed(5);
  });
  const marks = type => chart.fx.filter(e => e.type === type).map(e => e.time);
  return {
    sha256,
    lights,
    kicks: marks('kick'),
    percussion: lanes.percussion.map(e => e.time),
    melody: gaze(lanes['synth-midi'], synth.length),
    phase,
    drops: marks('drop'),
    rises: marks('rise'),
    silence: marks('silence'),
  };
}

if (import.meta.main) writeFileSync(path('tides.json'), JSON.stringify(tides(loadSources())));
