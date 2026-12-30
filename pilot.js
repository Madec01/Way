import { position, rollAt } from './aviation.js';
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
  constructor(
    chart,
    {
      zen = false,
      inertia = 0,
      motion = 0,
      cockpit = false,
      sensitivity = 1,
      assist = false,
      color = '#50f7ff',
      vibrate = () => {},
    } = {}
  ) {
    this.chart = chart;
    this.inertia = inertia;
    this.cockpit = cockpit;
    this.motion = motion;
    this.broken = new Set();
    this.weaponDown = false;
    this.zen = zen;
    this.auto = zen || chart.difficulty === 'accessible';
    this.window = { rift: 0.115, expert: 0.145, normal: 0.19 }[chart.difficulty] ?? 0.2;
    this.hits = 0;
    this.shots = new Map();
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
  get bossDown() {
    return this.broken.size >= 3 && this.broken.has(this.chart.difficulty === 'accessible' ? 'reactor' : 'core');
  }
  resetInputs() {
    this.keys = {};
    this.weaponDown = false;
    this.pointer = null;
    this.prevTime = null;
  }
  key(code, down) {
    if (digits[code]) this.keys[digits[code]] = down;
  }
  input(type, id, x, y, t, w, h) {
    if (!w || !h || !Number.isFinite(t + x + y)) return;
    if (type === 'down' && this.pointer && this.pointer.id !== id) return this.trigger(true, t, id);
    if (type === 'up' && this.weaponId === id) return this.trigger(false, t, id);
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
    const roll = rollAt(t, this.motion),
      c = Math.cos(roll),
      s = Math.sin(roll);
    [dx, dy] = [c * dx + s * dy, c * dy - s * dx];
    this.x = clamp(this.x + dx);
    this.y = clamp(this.y + dy);
    const last = this.samples.at(-1);
    // Keep an ordered control history, so a rendered frame spanning a
    // crossing cannot retroactively credit motion made after the beat.
    const stamp = Math.max(last.t, t);
    if (this.inertia && stamp !== last.t) {
      const p = position(last, stamp, this.inertia);
      this.samples.push({ t: stamp, x: this.x, y: this.y, sx: p.x, sy: p.y, dx: p.dx || 0, dy: p.dy || 0 });
    } else if (last.t === stamp) {
      last.x = this.x;
      last.y = this.y;
    } else this.samples.push({ t: stamp, x: this.x, y: this.y });
  }
  at(t, event) {
    let i = this.samples.length - 1;
    while (i && this.samples[i].t > t + 1e-7) i--;
    const p = position(this.samples[i], t, this.inertia);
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
  trigger(down, t, id) {
    if (down) {
      this.weaponDown = true;
      this.weaponId = id;
      return this.fire(t);
    }
    if (this.weaponId !== id) return;
    this.weaponDown = false;
    const shot = this.shots.get(this.activeWeapon);
    if (shot && shot.release == null) shot.release = t;
  }
  fire(t) {
    // During a long frame a steering cue can still be waiting for judgement.
    // Look up the shot on the input clock, without consuming that earlier cue.
    let index = this.index;
    while (this.chart.events[index]?.end < t - this.window) index++;
    const e = this.chart.events[index];
    if (
      !e ||
      this.auto ||
      (e.action !== 'shot' && e.weapon !== 'wave') ||
      Math.abs(t - e.time) > this.window ||
      this.shots.has(e)
    )
      return false;
    const aim = this.precision(e, t);
    const rhythm = clamp(1.25 - (0.84 * Math.abs(t - e.time)) / this.window, 0, 1);
    this.activeWeapon = e;
    this.shots.set(e, { t, quality: Math.min(aim, rhythm) });
    return true;
  }
  precision(e, t) {
    const p = this.at(t, e),
      q = pilotTarget(e, t, this.target);
    const dx = p.x - q.x,
      dy = p.y - q.y;
    const side = e.x < 0 ? -1 : 1;
    // The safe side of an obstruction is open. A centre-line pass still
    // earns the strongest precision bonus, but either flank can work.
    let d = Math.hypot(dx, dy) / e.r;
    if (e.action === 'fence' || e.action === 'pylon') {
      const along = side * dx;
      const clear = along >= -e.r || (e.action === 'pylon' && along <= -e.r - 0.52);
      if (clear) return Math.max(0.68, 1 - Math.abs(dx) * 0.38);
      return 0;
    }
    if (e.action === 'bridge') return dy >= -e.r ? Math.max(0.68, 1 - Math.abs(dy) * 0.38) : 0;
    if (e.action === 'lock') d = Math.abs(dx) / e.r;
    if (e.action === 'portal') d = Math.max(Math.abs(dx), Math.abs(dy)) / e.r;
    if (e.action === 'shot') d *= 0.78;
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
    if (e.action === 'shot' && pass) this.hits++;
    if (pass && e.system) this.broken.add(e.system);
    if (!this.zen && (close || (pass && precision < 0.74))) this.vibrate(7);
    if (this.zen) return;
    const earned = pass ? precision : 0;
    this.total += earned;
    f.accuracy = this.total / (this.index + 1);
    f.combo = pass ? f.combo + 1 : 0;
    this.peak = Math.max(this.peak, f.combo);
    f.score += Math.round(1000 * mult * earned * (1 + Math.min(f.combo, 20) * 0.024));
    this.hintEnd = t + 0.46;
    f.message = perfect ? 'Parfait' : pass ? (precision > 0.72 ? 'Excellent' : 'Franchi') : close ? 'Frôlé' : 'Contact';
    if (e.system && pass) f.message = this.bossDown ? 'Vaisseau détruit' : perfect ? 'Système détruit' : 'Impact confirmé';
    else if (e.action === 'shot') f.message = pass ? (perfect ? 'Tir parfait' : 'Drone touché') : 'Tir manqué';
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
      if (e.action === 'shot') {
        if (this.auto && !this.shots.has(e)) this.shots.set(e, { t: e.time, quality: this.precision(e, e.time) });
        const shot = this.shots.get(e);
        if (!shot && t < e.time + this.window) break;
        if (shot && e.hold && !this.auto) {
          const until = shot.t + e.hold;
          if (t < until && this.weaponDown && shot.release == null) break;
          if ((shot.release ?? (this.weaponDown ? until : t)) < until - 0.035) shot.quality *= 0.3;
        }
        this.judge(e, shot?.quality ?? 0, Math.max(e.time, shot?.t ?? e.time + this.window));
      } else if (e.kind === 'flow') {
        // Fixed musical samples, independent of RAF and rendering quality.
        while (e.time + this.flowStep / 60 <= Math.min(e.end, t) + 1e-7) {
          this.flowSum += this.precision(e, e.time + this.flowStep / 60);
          this.flowStep++;
        }
        if (t < e.end - 1e-7) break;
        this.judge(e, this.flowSum / this.flowStep, e.end);
        this.flowStep = this.flowSum = 0;
      } else {
        const q = this.precision(e, e.time);
        if (e.weapon === 'wave' && this.auto) this.shots.set(e, { t: e.time, quality: q });
        if (e.weapon === 'wave' && !this.auto && !this.shots.has(e) && t < e.time + this.window) break;
        this.judge(e, q, e.time);
        if (e.weapon === 'wave' && !this.zen && this.shots.get(e)?.quality >= 0.36) f.score += 500;
      }
      this.index++;
    }
    if (this.clock < t) this.clock = t;
    if (this.samples.length > 1) {
      let i = 0;
      while (i + 1 < this.samples.length && this.samples[i + 1].t <= this.clock - (this.chart.mix ? 0.65 : 0)) i++;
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
