import { figures } from './flight-tricks.js';
import { clears, stroke, flightDistance, clearSection, depth } from './flight-physics.js';
import { samplePath } from './flight-path.js';

const bound = x => Math.max(-1, Math.min(1, x));
const rate = 120;

export class RhythmFlight {
  constructor(chart, settings = {}) {
    this.chart = chart;
    this.settings = settings;
    this.cockpit = settings.cockpit;
    this.motion = settings.motion ?? 1;
    this.start = settings.edit?.start ?? settings.labStart ?? 0;
    this.end = settings.edit?.end ?? settings.labEnd ?? chart.duration;
    this.figures = settings.figures ? figures(chart, this.start, this.end) : [];
    this.tricks = 0;
    this.tick = Math.ceil(this.start * rate);
    this.index = chart.gates.findIndex(g => g.time >= this.start);
    if (this.index < 0) this.index = chart.gates.length;
    this.first = this.index;
    const { x, y } = samplePath(chart.path, this.start);
    this.cameraX = x;
    this.cameraY = y;
    this.vx = x;
    this.vy = y;
    this.bank = this.pitch = this.peak = this.hits = this.perfect = this.tracking = this.samples = this.precision = 0;
    this.roll = this.lift = this.thrust = 0;
    this.segment = this.count = 0;
    this.effects = [];
    this.feedback = { accuracy: 0, combo: 0, power: 0, score: 0, fluidity: 0, progress: 0 };
    this.history = new Float64Array(128);
    for (let i = 0; i < 64; i++) {
      this.history[i * 2] = x;
      this.history[i * 2 + 1] = y;
    }
    this.keys = new Set();
    this.resetInputs();
  }
  resetInputs() {
    this.keys.clear();
    this.pointer = null;
    this.stickX = this.stickY = 0;
    this.speedX = this.speedY = 0;
    this.x = this.vx;
    this.y = this.vy;
  }
  get joystick() {
    return this.settings.profile === 'arcade' || this.settings.profile === 'assisted';
  }
  steer(dx, dy) {
    const distance = Math.hypot(dx, dy);
    // Keep the neutral point fixed, even when the thumb strays beyond full travel.
    const u = Math.min(1, Math.max(0, distance - 2) / 48);
    const gain = 4.25 * Math.pow((this.settings.sensitivity ?? 0.7) / 0.7, 0.45);
    const speed = gain * u * (0.45 + 0.55 * u);
    this.stickX = (speed * dx) / (distance || 1);
    this.stickY = ((speed * dy) / (distance || 1)) * (this.settings.invert ? -1 : 1);
  }
  integrateStick(next, inertia) {
    let x = this.stickX,
      y = this.stickY;
    const active = x !== 0 || y !== 0;
    if (active && this.settings.profile === 'assisted' && !this.settings.free) {
      // A small correction toward the approaching curve, never autopilot.
      const aim = samplePath(this.chart.path, next + 0.12);
      const dx = aim.x - this.vx,
        dy = aim.y - this.vy;
      const limit = Math.min(0.48, Math.hypot(x, y) * 0.28);
      const gain = Math.min(2.6, limit / (Math.hypot(dx, dy) || 1));
      x += dx * gain;
      y += dy * gain;
    }
    const tau = 0.009 + inertia * (active ? 0.034 : 0.052);
    const blend = 1 - Math.exp(-1 / (rate * tau));
    this.speedX += (x / rate - this.speedX) * blend;
    this.speedY += (y / rate - this.speedY) * blend;
    this.x = this.vx = bound(this.vx + this.speedX);
    this.y = this.vy = bound(this.vy + this.speedY);
  }
  perform(t) {
    const cue = this.figures.find(g => !g.played && Math.abs(g.time - t) <= 0.24);
    if (!cue) return;
    cue.played = true;
    const perfect = Math.abs(t - cue.time) <= 0.095;
    this.trick = { ...cue, start: t, perfect };
    this.tricks++;
    this.feedback.power = Math.min(1, this.feedback.power + (perfect ? 0.25 : 0.12));
    if (!this.settings.zen) this.settings.vibrate?.(cue.loop ? [10, 35, 16] : 12);
  }
  input(op, id, x, y, t, w, h) {
    if (op === 'down' && this.settings.figures && x < w * 0.4) {
      this.perform(t);
      return;
    }
    if (op === 'down' && this.pointer == null) {
      if (this.joystick) this.advance(t);
      this.pointer = id;
      this.lastX = x;
      this.lastY = y;
      return;
    }
    if (this.pointer !== id) return;
    this.advance(t);
    if (this.joystick) {
      if (op === 'move') this.steer(x - this.lastX, y - this.lastY);
      else if (op === 'up' || op === 'cancel') {
        this.pointer = null;
        this.steer(0, 0);
      }
      return;
    }
    if (op === 'move') {
      // Sliding dead zone. Move its centre only by the excess travel, so
      // tiny steps still accumulate into deliberate slow corrections.
      const size = Math.min(w, h);
      const dx = x - this.lastX,
        dy = y - this.lastY;
      const travel = Math.hypot(dx, dy);
      const damping = this.settings.inertia ?? (this.settings.assist ? 0.65 : 0);
      const radius = Math.min(6, size * 0.012) * damping;
      if (travel <= radius) return;
      const share = (travel - radius) / travel;
      const k = (this.settings.sensitivity ?? 1) / (0.206 * size);
      this.x = bound(this.x + dx * share * k);
      this.y = bound(this.y + dy * share * k * (this.settings.invert ? -1 : 1));
      this.lastX += dx * share;
      this.lastY += dy * share;
    } else if (op === 'up' || op === 'cancel') this.resetInputs();
  }
  key(code, down, t) {
    this.advance(t);
    if (down) this.keys.add(code);
    else this.keys.delete(code);
  }
  cross(gate) {
    const distance = Math.hypot(this.vx - gate.x, this.vy - gate.y) / gate.r;
    const timing = stroke(gate, this.history, Math.max(0, this.tick - 1), this.chart.difficulty);
    const safe = !this.contact && clears(gate, this.vx, this.vy);
    this.contact = false;
    const pass = safe && timing >= (this.chart.difficulty === 'accessible' ? 0.09 : 0.21);
    const perfect =
      pass && distance <= 0.41 && timing >= 0.78 && (gate.move !== 'glide' || this.segment >= this.count * 0.72);
    this.lastTiming = timing;
    const f = this.feedback;
    const line = this.count ? this.segment / this.count : 1;
    this.segment = this.count = 0;
    this.precision += perfect
      ? 1
      : pass
        ? Math.max(0.25, 1 - 0.56 * Math.max(0, distance - 0.41)) * (0.5 + 0.5 * timing)
        : 0;
    if (pass) this.hits++;
    if (perfect) this.perfect++;
    f.combo = pass ? f.combo + 1 : 0;
    this.peak = Math.max(f.combo, this.peak);
    f.power = Math.max(0, Math.min(1, f.power + (perfect ? 0.14 : pass ? 0.06 : -0.18)));
    f.score += Math.round(((perfect ? 750 : pass ? 450 : 0) + 250 * line) * (1 + 0.025 * Math.min(20, f.combo)));
    this.effects.push({ t: gate.time, x: this.vx, y: this.vy, pass, perfect, timing, safe, combo: f.combo, gate });
    if (!this.settings.zen)
      this.settings.vibrate?.(
        !pass ? 19 : !perfect ? 5 : ({ dash: 14, slalom: 8, dive: [8, 28, 12], glide: 4, thread: 17 }[gate.move] ?? 10)
      );
  }
  advance(songTime) {
    const t = Math.min(songTime, this.end);
    const { gates, path, radius, duration } = this.chart;
    const f = this.feedback;
    // Merge continuous tracking ticks and exact gate timestamps, including
    // during skipped frames. An input never changes a previous crossing.
    while (true) {
      const g = gates[this.index];
      const next = this.tick / rate;
      if (g && g.time <= t && g.time < next) {
        this.index++;
        this.cross(g);
        continue;
      }
      if (next > t) break;
      this.tick++;
      const priorX = this.vx,
        priorY = this.vy;
      const inertia = this.settings.inertia ?? (this.settings.assist ? 0.65 : 0);
      if (this.joystick) {
        if (this.keys.size || this.pointer === null)
          this.steer(
            50 * (this.keys.has('ArrowRight') - this.keys.has('ArrowLeft')),
            50 * (this.keys.has('ArrowDown') - this.keys.has('ArrowUp'))
          );
        this.integrateStick(next, inertia);
      } else {
        if (this.keys.size) {
          const k = (2.15 * (this.settings.sensitivity ?? 1)) / rate;
          this.x = bound(this.x + k * (this.keys.has('ArrowRight') - this.keys.has('ArrowLeft')));
          this.y = bound(
            this.y + k * (this.keys.has('ArrowDown') - this.keys.has('ArrowUp')) * (this.settings.invert ? -1 : 1)
          );
        }
        // Dampen fine steering more strongly than a sustained dash.
        // Response depends on distance, never on the pointer event rate.

        const errorToStick = Math.hypot(this.x - this.vx, this.y - this.vy);
        const quick = Math.min(1, errorToStick / 0.12);
        // A damped spring carries lateral momentum through a reversal.
        // Integrate in fixed audio ticks. No lingering drift after release.
        const tau = 0.01 + inertia * (0.046 - 0.026 * quick);
        const k = 1 / (rate * tau);
        const drag = Math.exp(-1.75 * k);
        const pull = ((1 - drag) * k) / 1.75;
        this.speedX = drag * this.speedX + pull * (this.x - this.vx);
        this.speedY = drag * this.speedY + pull * (this.y - this.vy);
        const dx = bound(this.vx + this.speedX) - this.vx,
          dy = bound(this.vy + this.speedY) - this.vy;
        this.vx += dx;
        this.vy += dy;
      }
      const dx = this.vx - priorX,
        dy = this.vy - priorY;
      // Follow in local flight coordinates, never delay longitudinal progress.
      const follow = 1 - Math.exp(-1 / (rate * 0.145));
      this.cameraX += (this.vx - this.cameraX) * follow;
      this.cameraY += (this.vy - this.cameraY) * follow;
      // Wings lead the lens. Build bank quickly, then ease out of a turn.
      // All three responses use the audio timeline, including between frames.
      const weight = 1 - inertia * Math.max(0, 1 - (Math.hypot(dx, dy) * rate) / 0.65);
      const lean = 0.68 * Math.tanh(dx * rate * 1.65 * weight);
      const climb = 0.38 * Math.tanh(-dy * rate * 1.35 * weight);
      this.bank += (lean - this.bank) * (Math.abs(lean) < Math.abs(this.bank) && lean * this.bank >= 0 ? 0.045 : 0.105);
      this.pitch += (climb - this.pitch) * 0.075;
      this.roll += (this.bank - this.roll) * 0.095;
      this.lift += (this.pitch - this.lift) * 0.085;
      const bass = (this.chart.mix?.bass?.[Math.floor(next * 20)] ?? 0) / 100;
      const push = Math.min(1, bass * 0.6 + Math.abs(this.roll) * 0.8 + Math.max(0, -this.lift) * 1.1 + f.power * 0.21);
      this.thrust += (push - this.thrust) * (push > this.thrust ? 0.065 : 0.032);
      const table = this.chart.distance;
      if (
        g &&
        table &&
        g.time - next < 0.13 &&
        flightDistance(table, g.time) - flightDistance(table, next) <= depth[g.kind]
      ) {
        if (!clearSection(g, this.vx, this.vy, next, table)) this.contact = true;
      }
      const slot = ((this.tick - 1) % 64) * 2;
      this.history[slot] = this.vx;
      this.history[slot + 1] = this.vy;
      const p = samplePath(path, next);
      const error = Math.hypot(p.x - this.vx, p.y - this.vy) / radius;
      const q = Math.max(0, Math.min(1, 1.3 - error));
      this.segment += q;
      this.count++;
      this.tracking += q;
      this.samples++;
    }
    while (this.effects.length && this.effects[0].t < t - 1.6) this.effects.shift();
    f.fluidity = this.tracking / Math.max(1, this.samples);
    f.accuracy =
      this.index > this.first ? (0.75 * this.precision) / (this.index - this.first) + 0.25 * f.fluidity : f.fluidity;
    f.progress = Math.max(0, t / duration);
    return f;
  }
  frame(t) {
    return this.advance(t);
  }
}
