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
export function musicMap(base, input = base.musicMap) {
  const grid = input?.grid;
  const first = base.beats?.find(Number.isFinite) ?? 0;
  const duration = base.audio.duration;
  const moments = (Array.isArray(input?.moments) ? input.moments : [])
    .filter(m => m && Object.hasOwn(kinds, m.kind) && Number.isFinite(m.time) && m.time >= 0 && m.time <= duration)
    .map(m => ({
      kind: m.kind,
      time: m.time,
      end: Number.isFinite(m.end) ? clamp(m.end, m.time, duration) : m.time,
      label: String(m.label ?? '').slice(0, 120),
      importance: [1, 2, 3].includes(m.importance) ? m.importance : 2,
    }))
    .sort((a, b) => a.time - b.time);
  return {
    version: 1,
    grid: {
      bpm: clamp(Number(grid?.bpm) || Number(base.bpm) || 120, 30, 300),
      anchor: clamp(Number.isFinite(grid?.anchor) ? grid.anchor : first, 0, duration),
      meter: clamp(Math.round(Number(grid?.meter) || 4), 2, 12),
      method: ['manual', 'tap'].includes(grid?.method) ? grid.method : 'estimate',
    },
    moments,
  };
}
export function beatGrid(grid, duration) {
  const { bpm, meter, anchor } = grid;
  const period = 60 / bpm,
    beats = [],
    subdivisions = [],
    measures = [];
  for (let i = Math.ceil((-anchor / period) * 4 - 1e-8); ; i++) {
    const t = anchor + (i * period) / 4;
    if (t >= duration) break;
    if (t < -0.00001) continue;
    subdivisions.push(ms(t));
    if (i % 4 === 0) beats.push(ms(t));
    if (i % (meter * 4) === 0) measures.push(ms(t));
  }
  return { bpm, beats, subdivisions, measures };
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
  return { ...previous, bpm, anchor, method: 'tap' };
}
export function annotated(base, map) {
  if (!map) return base;
  const manual = map.grid.method !== 'estimate';
  return { ...base, ...(manual ? beatGrid(map.grid, base.audio.duration) : {}), musicMap: structuredClone(map) };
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
  const m = { kind, time, end: end - start >= 0.32 ? clamp(ms(end), time, duration) : time, label, importance: 2 };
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
    const step = 60 / grid.bpm;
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
        for (let i = Math.ceil((from - shift - grid.anchor) / step - 1e-8); ; i++) {
          const at = grid.anchor + i * step + shift;
          if (at >= limit - 1e-8) break;
          const s = audio.createBufferSource();
          s.buffer = clicks[i % grid.meter === 0 ? 1 : 0];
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
