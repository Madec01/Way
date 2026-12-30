import { pilotTarget } from './pilot-chart.js';
import { paintPilot } from './pilot-art.js';

const clamp = (v, min = -1, max = 1) => Math.min(max, Math.max(min, v));
const digits = {
  ArrowRight: 'r',
  KeyD: 'r',
  ArrowLeft: 'l',
  KeyA: 'l',
  KeyQ: 'l',
  ArrowUp: 'u',
  KeyW: 'u',
  KeyZ: 'u',
  ArrowDown: 'd',
  KeyS: 'd',
};

export class Pilot {
  constructor(chart, { zen = false, sensitivity = 1, assist = false, color = '#50f7ff', vibrate = () => {} } = {}) {
    this.chart = chart;
    this.zen = zen;
    this.sensitivity = clamp(Number(sensitivity) || 1, 0.4, 3);
    this.assist = assist;
    this.color = /^#[0-9a-f]{6}$/i.test(color) ? color : '#50f7ff';
    this.vibrate = vibrate;
    this.resetInputs();
    this.x = this.y = this.bank = this.pitch = this.vx = this.vy = 0;
    this.index = this.total = this.power = this.peak = 0;
    this.samples = [{ t: -Infinity, x: 0, y: 0 }];
    this.prevTime = null;
    this.flowStep = this.flowSum = 0;
    this.pos = {};
    this.target = {};
    this.scratch = {};
    this.effects = [];
    this.feedback = { score: 0, combo: 0, accuracy: 0, power: 0, message: '' };
    this.hintEnd = -Infinity;
    this.clock = -Infinity;
  }
  resetInputs() {
    this.keys = {};
    this.pointer = null;
    this.prevTime = null;
  }
  key(code, down) {
    if (digits[code]) this.keys[digits[code]] = down;
  }
  input(type, id, x, y, t, w, h) {
    if (!w || !h || !Number.isFinite(t + x + y)) return;
    if (type === 'down' && this.pointer == null) {
      this.pointer = { id, x, y };
    } else if (this.pointer?.id === id) {
      const p = this.pointer;
      if (type === 'move' || type === 'up') {
        this.move(
          ((x - p.x) * this.sensitivity * 1.65) / Math.min(w * 0.32, h * 0.65),
          ((y - p.y) * this.sensitivity * 1.65) / Math.min(h * 0.267, w * 0.49),
          t
        );
        p.x = x;
        p.y = y;
      }
      if (type !== 'move') this.pointer = null;
    }
  }
  move(dx, dy, t) {
    this.x = clamp(this.x + dx);
    this.y = clamp(this.y + dy);
    const last = this.samples.at(-1);
    // Keep an ordered control history, so a rendered frame spanning a
    // crossing cannot retroactively credit motion made after the beat.
    const stamp = Math.max(last.t, t);
    if (last.t === stamp) {
      last.x = this.x;
      last.y = this.y;
    } else this.samples.push({ t: stamp, x: this.x, y: this.y });
  }
  at(t, event) {
    let i = this.samples.length - 1;
    while (i && this.samples[i].t > t + 1e-7) i--;
    const p = this.samples[i];
    this.pos.x = p.x;
    this.pos.y = p.y;
    if (this.assist && event) {
      const target = pilotTarget(event, t, this.target);
      const dx = target.x - p.x,
        dy = target.y - p.y;
      const weight =
        0.52 * clamp((1.45 * event.r - Math.hypot(dx, dy)) / event.r, 0, 1) * clamp(1.3 - (event.time - t), 0, 1);
      this.pos.x += weight * dx;
      this.pos.y += weight * dy;
    }
    return this.pos;
  }
  precision(e, t) {
    const p = this.at(t, e),
      q = pilotTarget(e, t, this.target);
    const d = Math.hypot(p.x - q.x, p.y - q.y) / e.r;
    return d <= 0.25 ? 1 : d <= 1 ? 1 - (d - 0.25) * 0.74 : 0;
  }
  judge(e, precision, t) {
    const f = this.feedback;
    const pass = precision >= 0.36;
    const perfect = precision >= 0.94;
    const mult = e.kind === 'flow' ? 2 : e.kind === 'portal' ? 1.5 : 1;
    const centre = pilotTarget(e, t);
    const p = this.at(t, e);
    const close = !pass && Math.hypot(p.x - centre.x, p.y - centre.y) < e.r * 1.3;
    if (!this.zen || pass) this.effects.push({ x: p.x, y: p.y, t, pass, perfect, portal: e.kind === 'portal' });
    this.power = clamp(this.power + (pass ? (perfect ? 0.14 : 0.067) * mult : -0.16), 0, 1);
    if (this.zen) return;
    const earned = pass ? precision : 0;
    this.total += earned;
    f.accuracy = this.total / (this.index + 1);
    f.combo = pass ? f.combo + 1 : 0;
    this.peak = Math.max(this.peak, f.combo);
    f.score += Math.round(1000 * mult * earned * (1 + Math.min(f.combo, 20) * 0.024));
    this.hintEnd = t + 0.46;
    f.message = perfect ? 'Parfait' : pass ? (precision > 0.72 ? 'Excellent' : 'Franchi') : close ? 'Frôlé' : 'Contact';
    if (pass && (perfect || e.importance > 0.7 || e.kind === 'portal'))
      this.vibrate(e.kind === 'portal' ? 26 : perfect ? 12 : 6);
  }
  advance(t) {
    const delta = this.prevTime == null ? 0 : Math.max(0, t - this.prevTime);
    this.prevTime = t;
    const { r, l, u, d } = this.keys;
    const dx = Number(!!r) - Number(!!l),
      dy = Number(!!d) - Number(!!u);
    if (delta && (dx || dy)) {
      const n = Math.ceil(delta * 120);
      for (let i = 1; i <= n; i++) this.move((dx * 3.2 * delta) / n, (dy * 3.2 * delta) / n, t - delta + (i * delta) / n);
    }
    const a = this.chart.events,
      f = this.feedback;
    while (this.index < a.length) {
      const e = a[this.index];
      if (t < e.time - 1e-7) break;
      if (e.kind === 'flow') {
        // Fixed musical samples, independent of RAF and rendering quality.
        while (e.time + this.flowStep / 60 <= Math.min(e.end, t) + 1e-7) {
          this.flowSum += this.precision(e, e.time + this.flowStep / 60);
          this.flowStep++;
        }
        if (t < e.end - 1e-7) break;
        this.judge(e, this.flowSum / this.flowStep, e.end);
        this.flowStep = this.flowSum = 0;
      } else this.judge(e, this.precision(e, e.time), e.time);
      this.index++;
    }
    if (this.clock < t) this.clock = t;
    if (this.samples.length > 1) {
      let i = 0;
      while (i + 1 < this.samples.length && this.samples[i + 1].t <= this.clock) i++;
      if (i) this.samples.splice(0, i);
    }
    while (this.effects.length && this.effects[0].t < t - 1.6) this.effects.shift();
    const e = a[this.index],
      p = this.at(t, e);
    const blend = 1 - Math.exp(-delta * 12);
    this.bank += (clamp(((p.x - this.vx) / Math.max(delta, 0.01)) * 0.17, -0.55, 0.55) - this.bank) * blend;
    this.pitch += (clamp(((p.y - this.vy) / Math.max(delta, 0.01)) * 0.047, -0.125, 0.125) - this.pitch) * blend;
    this.vx = p.x;
    this.vy = p.y;
    f.power += (this.power - f.power) * (1 - Math.exp(-delta * 3.5));
    if (t > this.hintEnd) f.message = '';
    return f;
  }
  frame(ctx, w, h, t, visual = t) {
    const result = this.advance(t);
    if (ctx) paintPilot(ctx, w, h, visual, t, this);
    return result;
  }
}
