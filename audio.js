import { schedule } from './setlist.js';
// Short deterministic Foley samples. Render once per sound, including stereo motion,
// so dense runs need only one playback node per layer and no live DSP graph.
const lengths = { jump: 0.23, land: 0.14, slide: 0.44, left: 0.18, right: 0.18, shoot: 0.32, error: 0.21, perfect: 0.16 };
const tau = Math.PI * 2;
const { sin, exp } = Math;

function renderEffect(ctx, kind) {
  const hz = 32000;
  const n = Math.round(hz * lengths[kind]);
  const buffer = ctx.createBuffer(2, n, hz);
  const l = buffer.getChannelData(0),
    r = buffer.getChannelData(1);
  let seed = 287,
    bass = 0,
    body = 0,
    air = 0,
    grain = 0;
  for (let i = 0; i < n; i++) {
    const t = i / hz,
      u = i / n;
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const noise = seed / 2147483648 - 1;
    // Differences of low-pass filters isolate soft air and rougher upper bands.
    bass += 0.05 * (noise - bass);
    body += (0.19 + 0.14 * u) * (noise - body);
    air += 0.64 * (noise - air);
    grain += 0.002 * (noise - grain);
    const wind = body - bass,
      rasp = air - body;
    let x,
      pan = 0;
    switch (kind) {
      case 'jump':
        x = 0.48 * wind * sin(Math.PI * Math.sqrt(u)) + 0.09 * sin(tau * t * (145 + 460 * t)) * exp(-21 * t);
        break;
      case 'land':
        x = 0.17 * sin(tau * (78 * t + 1.05 * (1 - exp(-90 * t)))) * exp(-27 * t) + 0.4 * air * exp(-54 * t);
        break;
      case 'slide':
        x = (0.23 * wind + 0.13 * rasp) * (0.48 + 17 * Math.abs(grain)) * (1 - u * 0.6) + 0.26 * body * exp(-48 * t);
        pan = 0.23 * sin(8 * u);
        break;
      case 'left':
      case 'right':
        x = (0.53 * wind + 0.14 * rasp) * sin(Math.PI * u);
        pan = (kind === 'right' ? 1 : -1) * (1.56 * u - 0.78);
        break;
      case 'shoot':
        // Brittle attack followed by three staggered, inharmonic glass fragments.
        x = 0.39 * rasp * exp(-69 * t) + 0.12 * sin(tau * 1090 * t) * exp(-19 * t);
        if (t > 0.014) x += 0.064 * sin(tau * 2465 * (t - 0.014)) * exp(-14 * (t - 0.014));
        if (t > 0.042) x += 0.06 * sin(tau * 1631 * (t - 0.042)) * exp(-19 * (t - 0.042));
        pan = 0.52 * sin(95 * t);
        break;
      case 'perfect':
        x = 0.068 * sin(tau * (1510 * t - 0.57 * exp(-85 * t))) * exp(-26 * t);
        break;
      case 'error':
        x = (0.17 * Math.tanh(2 * sin(tau * (94 * t + 2.1 * (1 - exp(-47 * t))))) + 0.19 * wind) * exp(-18 * t);
        break;
    }
    x *= Math.min(1, t / 0.002, (n - i - 1) / (hz * 0.018));
    l[i] = x * Math.sqrt((1 - pan) / 2);
    r[i] = x * Math.sqrt((1 + pan) / 2);
  }
  return buffer;
}

export class Clock {
  constructor(ctx) {
    this.ctx = ctx;
    this.music = ctx.createGain();
    this.music.connect(ctx.destination);
    this.volume = 0.85;
    this.fx = ctx.createGain();
    this.fx.connect(ctx.destination);
    this.samples = new Map();
    this.voices = new Set();
    this.effects = 0.45;
    this.offset = 0;
  }
  get effects() {
    return this.fx.gain.value;
  }
  set effects(v) {
    this.fx.gain.value = Math.max(0, Math.min(1, v));
  }
  get volume() {
    return this.music.gain.value;
  }
  set volume(v) {
    this.music.gain.value = Math.max(0, Math.min(1, v));
  }

  play(buffer, start = 0, destination = this.music, fadeIn = 0) {
    globalThis.pulseAudio?.silence();
    this.pause();
    if (buffer.clips) {
      this.origin = this.ctx.currentTime - start;
      this.source = schedule(this.ctx, destination, buffer.clips, this.origin, start);
      return;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const now = this.ctx.currentTime;
    if (fadeIn > 0) {
      const envelope = this.ctx.createGain();
      envelope.gain.setValueAtTime(0, now);
      envelope.gain.linearRampToValueAtTime(1, now + fadeIn);
      source.connect(envelope).connect(destination);
    } else source.connect(destination);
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
    // Includes scheduled landings that have not started yet.
    for (const voice of this.voices) this.stopVoice(voice);
    if (this.source) {
      this.source.stop();
      this.source.disconnect();
      this.source = null;
    }
    return this.offset;
  }
  stopVoice(voice) {
    voice.onended = null;
    voice.stop();
    voice.disconnect();
    this.voices.delete(voice);
  }
  sfx(success, action, duration = 0.44, perfect = false, elapsed = 0) {
    if (!this.effects) return;
    const now = this.ctx.currentTime;
    const play = (kind, delay = 0, rate = 1) => {
      if (!this.samples.has(kind)) this.samples.set(kind, renderEffect(this.ctx, kind));
      if (this.voices.size >= 12) this.stopVoice(this.voices.values().next().value);
      const voice = this.ctx.createBufferSource();
      voice.buffer = this.samples.get(kind);
      voice.playbackRate.value = rate;
      voice.connect(this.fx);
      this.voices.add(voice);
      voice.onended = () => {
        this.voices.delete(voice);
        voice.disconnect();
      };
      voice.start(now + delay);
    };
    if (!success) return play('error');
    const span = Math.max(0.28, duration) - Math.max(0, elapsed);
    if (action === 'jump') {
      play('jump');
      if (span > 0) play('land', span);
    } else if (action === 'slide') {
      play('slide', 0, 0.44 / Math.max(0.12, Math.min(span, 1.2)));
    } else if (action === 'shoot' || action === 'left' || action === 'right') {
      play(action);
    } else return play('perfect');
    if (perfect) play('perfect', 0.008);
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
    for (const [type, value] of Object.entries({ speed, light, environment, camera, particles }))
      fx.push({ time, type, value });
  }
  return {
    buffer: metronome,
    chart: { name: 'Akatsuki', difficulty, bpm: 120, beats: Array.from({ length: 64 }, (_, i) => i * 0.5), events, fx },
  };
}
