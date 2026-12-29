// Centisecond energy envelopes. Separate bass and broadband attacks via a 140 Hz lowpass.
export const actions = ['jump', 'slide', 'shoot', 'left', 'right'];
export const tracks = ['environment', 'light', 'particles', 'camera', 'speed'];
const mean = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const clamp = (x, l, h) => Math.max(l, Math.min(x, h));
const quantile = (a, q) => a.slice().sort((x, y) => x - y)[Math.floor(q * a.length)] || 1e-8;

// Find a local periodicity every 8 s, with a bias against octave jumps.
function grid(flux) {
  const beats = [],
    tempi = [];
  let period = 50,
    next = 0;
  for (let base = 0; base < flux.length; base += 800) {
    const start = Math.max(0, base - 150),
      end = Math.min(flux.length, base + 950);
    let best = 0,
      step = period;
    for (let d = 33; d <= 90; d++) {
      let sum = 0;
      for (let i = start + d; i < end; i++) sum += flux[i] * (flux[i - d] + (flux[i - d * 2] || 0) * 0.4);
      const score = sum * Math.exp(-0.32 * Math.abs(Math.log(d / period)));
      if (score > best) {
        best = score;
        step = d;
      }
    }
    period = step;
    let peak = -1,
      phase = 0;
    for (let j = 0; j < period; j++) {
      let weight = 0;
      for (let i = base + j; i < end; i += period) weight += flux[i] + 0.65 * ((flux[i - 1] || 0) + (flux[i + 1] || 0));
      if (weight > peak) {
        peak = weight;
        phase = j;
      }
    }
    if (!base) next = phase;
    else if (peak > 0) {
      const offset = base + phase - next;
      next += offset - Math.round(offset / period) * period;
      if (next <= beats.at(-1) * 100 + period * 0.55) next += period;
    }
    tempi.push({ time: base / 100, bpm: Math.round(6000 / period) });
    while (next < Math.min(base + 800, flux.length)) {
      let pos = next;
      for (let i = next - 5; i <= next + 5; i++) if (flux[i] > flux[pos]) pos = i;
      beats.push(pos / 100);
      // Pull the phase towards strong onsets to compensate for fractional periods.
      next += period + Math.round(0.6 * (pos - next));
    }
  }
  return { beats, tempi };
}

export function analyse(buffer) {
  const sr = buffer.sampleRate,
    n = Math.ceil(buffer.duration * 100);
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
  const low = new Float32Array(n),
    high = new Float32Array(n),
    flux = new Float32Array(n);
  const alpha = 1 - Math.exp(-880 / sr);
  for (const signal of channels) {
    let bass = 0,
      k = 0;
    for (let i = 0; i < n; i++) {
      const end = Math.min(signal.length, Math.round(((i + 1) * sr) / 100));
      let a = 0,
        b = 0;
      while (k < end) {
        const x = signal[k++];
        bass += alpha * (x - bass);
        a += bass * bass;
        b += (x - bass) ** 2;
      }
      low[i] += Math.sqrt(a);
      high[i] += Math.sqrt(b);
    }
  }
  const ceiling = quantile(
    low.map((x, i) => x + high[i]),
    0.97
  );
  for (let i = 0; i < n; i++) flux[i] = Math.max(0, low[i] - (low[i - 2] || 0)) + Math.max(0, high[i] - (high[i - 2] || 0));
  const cutoff = quantile(flux, 0.9);
  const accents = [];
  for (let i = 0; i < n; i++) {
    if (flux[i] < cutoff * 0.35) {
      flux[i] = 0;
      continue;
    }
    if (flux[i] > (flux[i - 1] || 0) && flux[i] >= (flux[i + 1] || 0) && i / 100 - (accents.at(-1)?.time ?? -1) > 0.075)
      accents.push({ time: i / 100, strength: Math.min(1, flux[i] / cutoff / 2), bass: low[i] > high[i] });
  }
  const { beats, tempi } = grid(flux);
  const energy = [];
  for (let i = 0; i < n; i += 100) energy.push(Math.min(1, (mean(low.subarray(i, i + 100)) + mean(high.subarray(i, i + 100))) / ceiling));
  const average = mean(energy);
  const sections = [];
  for (let i = 0; i < energy.length; i += 2) {
    const value = mean(energy.slice(i, i + 2)),
      prev = mean(energy.slice(Math.max(0, i - 4), i));
    const kind =
      i === 0
        ? 'Intro'
        : value < average * 0.62
          ? 'Calme'
          : value > prev * 1.55 && value > average * 1.1
            ? 'Drop'
            : value > prev * 1.14
              ? 'Montée'
              : 'Rythme';
    if (kind !== sections.at(-1)?.kind) sections.push({ time: i, kind });
  }
  return {
    accents,
    energy,
    beats,
    tempi,
    sections,
    bpm: quantile(
      tempi.map(t => t.bpm),
      0.5
    ),
  };
}

export function generate(buffer, difficulty = 'Normal', name = 'Mix', analysis = analyse(buffer)) {
  const { beats, accents, energy, sections } = analysis;
  const level = ['Accessible', 'Normal', 'Expert'].indexOf(difficulty);
  const events = [],
    fx = [];
  let lane = 1,
    ai = 0,
    prev = -1,
    turn = 1;
  const average = mean(energy);
  const candidates = level === 2 ? beats.flatMap((b, i) => (beats[i + 1] ? [b, (b + beats[i + 1]) / 2] : [b])) : beats;
  for (const beat of candidates) {
    if (beat < 2 || beat > buffer.duration - 0.5) continue;
    while (ai + 1 < accents.length && Math.abs(accents[ai + 1].time - beat) < Math.abs(accents[ai].time - beat)) ai++;
    const accent = accents[ai],
      close = accent && Math.abs(accent.time - beat) < 0.075;
    const time = close ? accent.time : beat,
      intensity = (energy[Math.floor(time)] || 0) / (average || 1);
    if (intensity < 0.04 && !close) continue;
    const gap =
      [1.05, 0.72, 0.44][level] * (intensity < 0.7 ? 1.7 : intensity > 1.2 ? 0.84 : 1) * (close && accent.strength < 0.35 ? 1.1 : 1);
    if (time - prev < gap || (!close && time - prev < 1.6 * gap)) continue;
    const i = events.length;
    let type = i === 0 ? 'jump' : close && accent.bass ? 'jump' : 'shoot';
    if (i > 2 && i % [8, 5, 4][level] === 3) {
      if (lane === 2) turn = -1;
      if (lane === 0) turn = 1;
      lane += turn;
      type = turn === 1 ? 'right' : 'left';
    } else if (i % 5 === 2) type = 'slide';
    else if (type === events.at(-1)?.type && type === events.at(-2)?.type) type = type === 'jump' ? 'shoot' : 'jump';
    events.push({ time, type, lane, lead: 2, duration: 0, window: [0.18, 0.12, 0.1][level] });
    prev = time;
  }
  for (const { time, kind } of sections) {
    fx.push({ time, type: 'light', value: kind === 'Calme' ? 0.35 : kind === 'Drop' ? 1 : 0.65 });
    const drop = kind === 'Drop',
      build = kind === 'Montée',
      quiet = kind === 'Calme';
    fx.push(
      { time, type: 'particles', value: drop ? 1 : 0 },
      { time, type: 'environment', value: drop ? 1 : build ? 0.55 : quiet ? 0 : 0.18 },
      { time, type: 'speed', value: drop ? 1.27 : build ? 1.1 : quiet ? 0.83 : 1 },
      { time, type: 'camera', value: drop ? 0.8 : build ? 0.3 : 0 }
    );
  }
  return { ...analysis, name, difficulty, events, fx };
}

export function validate(chart, duration) {
  const errors = [];
  let lane = 1,
    prev;
  for (const e of [...chart.events].sort((a, b) => a.time - b.time)) {
    const check = msg => errors.push(e.time.toFixed(2) + ' s · ' + msg);
    if (e.time < 0.6 || e.time + (e.window ?? 0.12) > duration || e.time + (e.duration ?? 0) > duration) check('Trop près des limites');
    if (e.lead < 0.65) check('Apparition trop tardive');
    if (prev && e.time - prev.time < Math.max(0.32, (prev.window ?? 0.12) + (e.window ?? 0.12), prev.duration ?? 0) - 0.0001)
      check('Actions trop proches');
    const target = lane + (e.type === 'left' ? -1 : e.type === 'right' ? 1 : 0);
    if (e.lane !== target) check(target < 0 || target > 2 ? 'Sortie de piste' : 'Couloir attendu ' + (target + 1));
    lane = e.lane;
    prev = e;
  }
  return errors;
}
