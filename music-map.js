const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export const ms = v => Math.round(v * 1000) / 1000;
export const kinds = {
  highlight: 'Temps fort',
  instrument: 'Instrument',
  calm: 'Calme',
  rise: 'Montée',
  drop: 'Drop',
  break: 'Rupture',
  theme: 'Mélodie',
  other: 'Autre',
};
export const colors = {
  highlight: '#ffc773',
  instrument: '#5fe7ff',
  calm: '#67edbe',
  rise: '#c48aff',
  drop: '#ff6287',
  break: '#ff9463',
  theme: '#979bff',
  other: '#c3cfec',
};
const byTime = (a, b) => a.time - b.time;
const safeBpm = (bpm, fallback = 120) => clamp(Number(bpm) || fallback, 30, 300);
const unitOf = n => ([2, 4, 8, 16].includes(+n) ? +n : 4);
const meterOf = n => clamp(Math.round(Number(n) || 4), 1, 16);
export const gestures = { tap: 'Tap', cut: 'Slice', hold: 'Hold', flow: 'Flow', double: 'Double', rest: 'Respiration' };
export const effects = {
  intensity: 'Intensité',
  bass: 'Pulsation',
  kick: 'Impact',
  snare: 'Éclat',
  rise: 'Montée',
  drop: 'Drop',
  halo: 'Halo',
  silence: 'Silence',
  portal: 'Portail',
};
function intent(m) {
  return {
    sourceId: String(m.sourceId ?? '').slice(0, 160),
    side: [1, -1].includes(+m.side) ? +m.side : 0,
    gesture: Object.hasOwn(gestures, m.gesture) ? m.gesture : '',
    forbid: Object.hasOwn(gestures, m.forbid) ? m.forbid : '',
    ...(Number.isFinite(m.intensity) ? { intensity: clamp(m.intensity, 0, 1) } : {}),
    effect: Object.hasOwn(effects, m.effect) ? m.effect : '',
    locked: m.locked === true,
    exclusive: m.exclusive === true,
  };
}
// Keep the measured timestamps independent of any later constant-BPM export.
export function detectedBeats(base) {
  const values = base.detectedBeats ?? base.beats;
  return Array.isArray(values)
    ? values
        .filter(t => Number.isFinite(t) && t >= 0 && t < base.audio.duration)
        .sort((a, b) => a - b)
        .filter((t, i, arr) => !i || t - arr[i - 1] > 0.005)
    : [];
}
export function musicMap(base, input = base.musicMap) {
  const grid = input?.grid;
  const duration = base.audio.duration;
  const initial = detectedBeats(base);
  const detected =
    grid?.method === 'detected' && Array.isArray(grid.detected)
      ? detectedBeats({ ...base, detectedBeats: grid.detected })
      : initial;
  const moments = (Array.isArray(input?.moments) ? input.moments : [])
    .filter(m => m && Object.hasOwn(kinds, m.kind) && Number.isFinite(m.time) && m.time >= 0 && m.time <= duration)
    .map(m => ({
      kind: m.kind,
      time: m.time,
      end: Number.isFinite(m.end) ? clamp(m.end, m.time, duration) : m.time,
      label: String(m.label ?? '').slice(0, 120),
      importance: [1, 2, 3].includes(m.importance) ? m.importance : 2,
      ...intent(m),
    }))
    .sort(byTime);
  const segments = (Array.isArray(grid?.segments) ? grid.segments : [])
    .filter(s => s && Number.isFinite(s.time) && s.time > 0 && s.time < duration)
    .map(s => ({ time: s.time, bpm: safeBpm(s.bpm), meter: meterOf(s.meter), unit: unitOf(s.unit) }))
    .sort(byTime)
    .filter((s, i, a) => !i || s.time - a[i - 1].time >= 0.001);
  const method =
    grid?.method === 'detected' && detected.length >= 2
      ? 'detected'
      : ['manual', 'tap'].includes(grid?.method)
        ? grid.method
        : segments.length
          ? 'manual'
          : 'estimate';
  return {
    version: 2,
    grid: {
      bpm: safeBpm(grid?.bpm, Number(base.bpm) || 120),
      anchor: clamp(Number.isFinite(grid?.anchor) ? grid.anchor : (initial[0] ?? 0), 0, duration),
      meter: meterOf(grid?.meter),
      unit: unitOf(grid?.unit),
      method,
      ...(segments.length ? { segments } : {}),
      ...(method === 'detected' ? { detected } : {}),
    },
    moments,
  };
}
export function lowerBound(values, time) {
  let a = 0,
    b = values.length;
  while (a < b) {
    const m = (a + b) >> 1;
    if (values[m] < time) a = m + 1;
    else b = m;
  }
  return a;
}
export function tempoAt(grid, time) {
  if (grid.method === 'detected' && grid.detected?.length > 1) {
    const i = clamp(lowerBound(grid.detected, time + 1e-8), 1, grid.detected.length - 1);
    return { ...grid, bpm: 60 / (grid.detected[i] - grid.detected[i - 1]) };
  }
  const segment = grid.segments?.findLast(s => s.time <= time);
  return segment ? { ...segment, anchor: segment.time } : grid;
}
// A segment begins on a downbeat, truncating a preceding partial measure.
// BPM counts the selected pulse (e.g. eighth notes in 6/8).
function pulses(grid, duration) {
  const events = [];
  if (grid.method === 'detected' && grid.detected?.length) {
    const beats = grid.detected;
    const i = lowerBound(beats, grid.anchor);
    const anchor = i > 0 && (i === beats.length || grid.anchor - beats[i - 1] < beats[i] - grid.anchor) ? i - 1 : i;
    for (let j = 0; j < beats.length && beats[j] < duration; j++)
      events.push({ time: beats[j], strong: (j - anchor) % grid.meter === 0 });
    return events;
  }
  const segments = [{ ...grid, time: 0 }, ...(grid.segments ?? [])];
  for (let j = 0; j < segments.length; j++) {
    const { time, bpm, meter } = segments[j];
    const anchor = j ? time : grid.anchor;
    const end = Math.min(duration, segments[j + 1]?.time ?? duration),
      period = 60 / safeBpm(bpm);
    for (let i = Math.ceil((time - anchor) / period - 1e-8); ; i++) {
      const at = anchor + i * period;
      if (at >= end - 1e-8) break;
      events.push({ time: Math.max(time, at), strong: i % meter === 0 });
    }
  }
  return events;
}
export function beatGrid(grid, duration) {
  const beats = [],
    measures = [],
    subdivisions = [];
  const events = pulses(grid, duration);
  for (let i = 0; i < events.length; i++) {
    const { time, strong } = events[i];
    const measured = grid.method === 'detected';
    const next = events[i + 1]?.time;
    const dt = measured ? (next ?? time) - time : 60 / tempoAt(grid, time).bpm;
    const beat = measured ? time : ms(time);
    beats.push(beat);
    if (strong) measures.push(beat);
    subdivisions.push(beat);
    for (let k = 1; dt > 0 && k < 4; k++) {
      const t = time + (dt * k) / 4;
      if (t >= duration || t >= next - 1e-8) break;
      subdivisions.push(ms(t));
    }
  }
  return { bpm: grid.bpm, beats, subdivisions, measures };
}
export function measureLoop(grid, duration, position, count = 4) {
  const measures = pulses(grid, duration)
    .filter(p => p.strong)
    .map(p => p.time);
  if (!measures.length || measures[0] > 0.0001) measures.unshift(0);
  const first = Math.max(0, lowerBound(measures, Math.min(position + 0.00001, duration)) - 1);
  return { start: measures[first], end: measures[first + Math.max(1, Math.floor(count))] ?? duration };
}
// Fit a straight line to successive taps. A skipped beat counts as two intervals.
export function tapFit(times, previous) {
  if (times.length < 3) return null;
  const gaps = times.slice(1).map((t, i) => t - times[i]);
  const median = a => a.sort((x, y) => x - y)[Math.floor((a.length - 1) / 2)];
  const step = median([...gaps]);
  if (step < 0.19 || step > 2.05) return null;
  let index = 0;
  const ticks = times.map((_, i) => (i ? (index += Math.round(gaps[i - 1] / step)) : 0));
  const slopes = [];
  for (let i = 0; i < times.length; i++)
    for (let j = 0; j < i; j++) if (ticks[i] > ticks[j]) slopes.push((times[i] - times[j]) / (ticks[i] - ticks[j]));
  const period = median(slopes);
  const bpm = clamp(Math.round(6000 / period) / 100, 30, 300);
  const anchor = ms(Math.max(0, median(times.map((t, i) => t - (ticks[i] * 60) / bpm))));
  const { detected, ...settings } = previous;
  return { ...settings, bpm, anchor, method: 'tap' };
}
export function annotated(base, map) {
  if (!map) return base;
  const manual = map.grid.method !== 'estimate';
  return {
    ...base,
    ...(manual ? { detectedBeats: base.detectedBeats ?? base.beats, ...beatGrid(map.grid, base.audio.duration) } : {}),
    musicMap: structuredClone(map),
  };
}
const cache = new Map();
export function loadMap(base) {
  const key = 'rift.map.' + base.audio.sha256;
  try {
    return musicMap(base, cache.get(key) ?? JSON.parse(localStorage.getItem(key)) ?? base.musicMap);
  } catch {
    return musicMap(base, cache.get(key));
  }
}
export function storeMap(base, map) {
  const key = 'rift.map.' + base.audio.sha256;
  cache.set(key, structuredClone(map));
  try {
    localStorage.setItem(key, JSON.stringify(map));
    return true;
  } catch {
    return false;
  }
}
export function addMoment(map, kind, start, end, duration, label = '') {
  const time = clamp(ms(start), 0, duration);
  const m = {
    kind,
    time,
    end: end - start >= 0.32 ? clamp(ms(end), time, duration) : time,
    label,
    importance: 2,
    ...intent({}),
  };
  map.moments.push(m);
  map.moments.sort((a, b) => a.time - b.time);
  return m;
}
// Schedule clicks on the source's AudioContext timeline, never animation frames.
export function metronome(audio, clock) {
  const gain = audio.createGain();
  gain.connect(audio.destination);
  let sources = [],
    timer;
  const clicks = [900, 1480].map(hz => {
    const b = audio.createBuffer(1, 800, 16000),
      pcm = b.getChannelData(0);
    for (let i = 0; i < pcm.length; i++) pcm[i] = Math.sin((i * 2 * Math.PI * hz) / 16000) * Math.exp(-i / 145);
    return b;
  });
  function stop() {
    clearInterval(timer);
    for (const s of sources) {
      s.stop();
      s.disconnect();
    }
    sources = [];
  }
  function volume(v) {
    gain.gain.value = (v / 100) * 0.65;
  }
  function start(grid, duration, level, loop) {
    stop();
    volume(level);
    const events = pulses(grid, duration);
    const times = events.map(p => p.time);
    if (loop && !(loop.end > loop.start && loop.start >= 0)) loop = null;
    const origin = clock.origin;
    let last = audio.currentTime - origin - 0.008;
    function schedule() {
      const now = audio.currentTime - origin;
      sources = sources.filter(s => s.at > now - 0.06);
      let from = Math.max(0, last, now - 0.008);
      const until = now + 0.25;
      while (from < until) {
        const span = loop ? loop.end - loop.start : 0;
        const shift = loop ? Math.floor(Math.max(0, from - loop.start) / span + 1e-9) * span : 0;
        const limit = Math.min(until, (loop?.end ?? duration) + shift);
        for (let i = lowerBound(times, from - shift - 1e-8); i < events.length; i++) {
          const at = times[i] + shift;
          if (at >= limit - 1e-8) break;
          const s = audio.createBufferSource();
          s.buffer = clicks[events[i].strong ? 1 : 0];
          s.at = at;
          s.connect(gain);
          s.start(Math.max(0, origin + at));
          sources.push(s);
        }
        if (!loop || limit <= from) break;
        from = limit;
      }
      last = until;
    }
    schedule();
    timer = setInterval(schedule, 60);
  }
  return { start, stop, volume };
}
