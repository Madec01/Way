// Reuse WAY's linear attack / exponential release envelope on an independent FX bus.
function perc(param, t, peak, att, dec) {
  peak = Math.max(peak, 0.0002);
  param.cancelScheduledValues(t);
  param.setValueAtTime(0.0001, t);
  param.linearRampToValueAtTime(peak, t + att);
  param.exponentialRampToValueAtTime(0.0001, t + att + dec);
}

export class Clock {
  constructor(ctx) {
    this.ctx = ctx;
    this.music = ctx.createGain();
    this.music.connect(ctx.destination);
    this.volume = 0.85;
    this.effects = 0.45;
    this.offset = 0;
  }
  get volume() {
    return this.music.gain.value;
  }
  set volume(v) {
    this.music.gain.value = Math.max(0, Math.min(1, v));
  }

  play(buffer, start = 0) {
    this.pause();
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.music);
    const now = this.ctx.currentTime;
    this.origin = now - start;
    source.start(Math.max(now, this.origin), Math.max(0, start));
    this.source = source;
  }
  time(timestamp) {
    if (!this.source) return this.offset;
    const age = timestamp == null || this.ctx.state !== 'running' ? 0 : (performance.now() - timestamp) * 0.001;
    return this.ctx.currentTime - this.origin - age;
  }
  pause() {
    this.offset = this.time();
    if (this.source) {
      this.source.stop();
      this.source.disconnect();
      this.source = null;
    }
    return this.offset;
  }
  sfx(success) {
    if (this.effects <= 0) return;
    const c = this.ctx,
      t = c.currentTime;
    const osc = c.createOscillator(),
      amp = c.createGain();
    osc.connect(amp).connect(c.destination);
    osc.type = success ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(success ? 856 : 188, t);
    osc.frequency.exponentialRampToValueAtTime(success ? 1230 : 76, t + 0.046);
    perc(amp.gain, t, 0.19 * this.effects, 0.003, 0.13);
    osc.start(t);
    osc.stop(t + 0.14);
    osc.onended = () => {
      osc.disconnect();
      amp.disconnect();
    };
  }
}

// A fixed metronome with synthetic membrane, rim and noise accents.
// Pre-render once so that scheduling and playback are identical to imported files.
let metronome;
function renderClicks(ctx) {
  const hz = 44100;
  const buffer = ctx.createBuffer(1, 32 * hz, hz);
  const channel = buffer.getChannelData(0);
  let seed = 92;
  const noise = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2147483648 - 1;
  const pi = 2 * Math.PI;
  const exp = Math.exp,
    sin = Math.sin;
  for (let i = 0; i < 128; i++) {
    const start = (i * hz) / 4;
    const peak = i >= 64 && i < 96;
    const quiet = i < 16 || (i >= 96 && i < 112);
    const strength = quiet ? 0.68 : peak ? 1 : 0.86;
    const kick = i % 4 === 0 || (peak && i % 8 === 5);
    const snap = i % 4 === 2;
    const hat = i % 2 && (peak || (i >= 48 && i < 96) || i >= 112);
    if (!kick && !snap && !hat) continue;
    let last = 0;
    for (let j = 0; j < hz * 0.37 && start + j < channel.length; j++) {
      const t = j / hz;
      const n = noise();
      let v = 0;
      if (kick) {
        const phase = pi * (54 * t + 2.8 * (1 - exp(-62 * t)));
        v += (0.74 * sin(phase) + 0.21 * sin(2 * phase)) * exp(-14 * t) + 0.22 * n * exp(-190 * t);
      }
      if (snap) v += 0.4 * sin(pi * 210 * t) * exp(-37 * t) + 0.39 * n * exp(-23 * t);
      if (hat || i % 8 === 0) v += (n - last) * 0.12 * exp(-53 * t);
      last = n;
      channel[start + j] += 0.75 * strength * v * Math.min(1, 2000 * t);
    }
  }
  return buffer;
}

export function demo(ctx, difficulty = 'Normal') {
  metronome ??= renderClicks(ctx);
  // One symbol per beat. Four phrases, a peak, breathing space, then a short reprise.
  const patterns = {
    Accessible: '....J... S...D... J.S.D.S. J.R.S.L. J.D.J.S. L.S.R.D. ....S... J.R.L.S.',
    Normal: '....J... D...S.S. J.D.S.R. S.L.J.DS J.SDL.S. R.JSD.JS ....S.D. JL.SRJ.S',
    Expert: '....J.D. S.S.J.DS JRS.LD.S LSR.J.DS JDSRSLJS LJRSRJLS ..D.S.L. JSRSDRLS',
  };
  const names = { J: 'jump', D: 'slide', L: 'left', R: 'right', S: 'shoot' };
  const events = [];
  let lane = 1;
  [...patterns[difficulty].replaceAll(' ', '')].forEach((letter, i) => {
    if (letter === '.') return;
    lane += letter === 'L' ? -1 : letter === 'R' ? 1 : 0;
    events.push({
      time: i * 0.5,
      type: names[letter],
      lane,
      lead: 2,
      duration: letter === 'D' ? 0.34 : 0,
      window: { Accessible: 0.18, Normal: 0.12, Expert: 0.1 }[difficulty],
    });
  });
  const fx = [];
  for (const [time, speed, light, environment, camera, particles] of [
    [0, 0.85, 0.8, 0, 0, 0],
    [8, 1, 1, 0.2, 0.15, 0.12],
    [12, 1.1, 1.1, 0.35, 0.3, 0.25],
    [16, 1.32, 1.48, 1, 0.8, 1],
    [24, 0.8, 0.72, 0, 0, 0],
    [28, 1.15, 1.15, 0.55, 0.4, 0.45],
  ]) {
    for (const [type, value] of Object.entries({ speed, light, environment, camera, particles })) fx.push({ time, type, value });
  }
  return {
    buffer: metronome,
    chart: { name: 'Akatsuki', difficulty, bpm: 120, beats: Array.from({ length: 64 }, (_, i) => i * 0.5), events, fx },
  };
}
