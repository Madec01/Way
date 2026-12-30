import { Pilot } from './pilot.js';
import { drawDeck } from './deck-guide.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(x, b));
export const windowOf = d => ({ accessible: 0.32, normal: 0.235, expert: 0.182, rift: 0.15 })[d];
export function controls(w, h, side, size = 1, raise = 0) {
  const portrait = h > w;
  const r = Math.min(w * 0.103, h * 0.09) * size;
  const x = Math.max(r * 1.52, Math.min(w * 0.21, portrait ? w * 0.19 : h * 0.33));
  return {
    x: side < 0 ? x : w - x,
    y: h - (portrait ? 0.19 : 0.157) * h - raise * r,
    r,
    rx: Math.min(w * 0.183, h * 0.29),
    ry: Math.min(h * 0.18, w * 0.31),
    cx: side < 0 ? w * 0.225 : w * 0.775,
    cy: h * (portrait ? 0.72 : 0.689) - raise * r,
  };
}
export function dualControls(w, h, side, size = 1, raise = 0) {
  const portrait = h > w;
  const r = Math.min(w * 0.073, h * 0.083) * size;
  const mirror = x => (side < 0 ? x : w - x);
  const cy = h * (portrait ? 0.72 : 0.787) - raise * r;
  return {
    r,
    x: mirror(w * (portrait ? 0.126 : 0.103)),
    y: h * (portrait ? 0.873 : 0.835) - raise * r,
    cx: mirror(w * (portrait ? 0.26 : 0.315)),
    cy,
    rx: Math.min(w * (portrait ? 0.167 : 0.126), h * 0.29),
    ry: Math.min(w * 0.32, h * (portrait ? 0.16 : 0.146)),
  };
}
export function local(n, t) {
  const a = n.path;
  let j = 1;
  while (j < a.length - 1 && t > a[j].time) j++;
  const p = a[j - 1],
    q = a[j],
    u = clamp((t - p.time) / (q.time - p.time || 1));
  return { x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u };
}
export function point(p, n, t) {
  if (n.kind !== 'flow') return p;
  const a = local(n, t);
  return { x: p.cx + a.x * p.rx, y: p.cy + a.y * p.ry };
}
export function deckChart(base, book, settings) {
  const { difficulty, solo, left, lesson, edit } = settings;
  if (settings.dual) {
    const flight = book.dual;
    if (flight.sha256 !== book.sha256) throw Error('Partition incompatible');
    const notes = flight.charts[difficulty].map(n => ({ ...n, side: left ? -n.side : n.side }));
    return {
      ...base,
      difficulty,
      events: [],
      duration: flight.duration,
      end: flight.duration,
      mix: book.mix,
      deck: { dual: true, left, notes, resonance: book.resonance.filter(t => t < flight.duration) },
    };
  }
  const raw =
    edit?.notes ?? (lesson ? (solo ? book.soloLesson : book.lesson) : book.charts[difficulty][solo ? 'solo' : 'duo']);
  const notes = raw
    .filter(n => !edit || (n.time >= edit.start && n.end <= edit.end))
    .map(n => ({ ...n, side: left ? -n.side : n.side }));
  const end = edit?.end ?? (lesson ? book.lessonEnd : book.duration);
  return { ...base, difficulty, events: [], duration: end, end, mix: book.mix, deck: { notes, resonance: book.resonance } };
}
export class MusicalDeck extends Pilot {
  constructor(chart, settings) {
    super(chart, settings);
    this.settings = settings;
    this.deck = chart.deck;
    this.deck.power = 0;
    this.deck.pads = {};
    this.active = new Map();
    this.window = windowOf(chart.difficulty);
    this.bySide = {};
    for (const n of this.deck.notes) {
      for (const k of ['result', 'hitAt', 'down', 'touch', 'released', 'last', 'value', 'flash', 'until']) delete n[k];
      n.samples = n.sum = n.streak = n.longest = 0;
    }
    for (const s of [-1, 1]) this.bySide[s] = this.deck.notes.filter(n => n.side === s);
  }
  resetInputs() {
    super.resetInputs();
    if (this.active) for (const n of this.active.values()) n.touch = null;
    this.active?.clear();
    if (this.deck?.dual) for (const p of Object.values(this.deck.pads)) p.steer = null;
  }
  layout(w, h) {
    const d = this.deck;
    if (w === d.w && h === d.h && d.pads[1]) return;
    d.w = w;
    d.h = h;
    for (const s of [-1, 1])
      d.pads[s] = {
        ...(d.dual ? dualControls : controls)(w, h, s, this.settings.size, this.settings.raise),
        bank: d.left ? s === -1 : s === 1,
        press: 0,
        dx: 0,
        dy: 0,
        lit: 0,
        charge: 0,
        kind: 'tap',
      };
  }
  sample(n, t) {
    if (!n.path && n.kind !== 'hold') return;
    const p = this.deck.pads[n.side];
    while (n.time + n.samples / 90 <= Math.min(t, n.end) + 1e-7) {
      const q = point(p, n, n.time + n.samples / 90);
      const tolerance = this.deck.dual && n.path ? Math.max(19, p.r * 0.78) : Math.max(28, p.r);
      const error = n.touch ? Math.hypot(n.touch.x - q.x, n.touch.y - q.y) / tolerance : Infinity;
      const value = clamp(1.6 - error / (n.kind === 'hold' ? 1.5 : this.settings.difficulty === 'accessible' ? 1.32 : 1));
      n.sum += value;
      n.samples++;
      n.streak = value > 0.35 ? n.streak + 1 : 0;
      n.longest = Math.max(n.longest, n.streak);
      n.value = value;
    }
  }
  finish(n, t, q) {
    if (n.result) return;
    const f = this.feedback;
    const ok = q >= 0.44;
    n.result = q >= 0.91 ? 'perfect' : ok ? 'good' : 'miss';
    if (ok) {
      n.hitAt = t;
      this.hits++;
    }
    n.flash = t;
    this.index++;
    this.total += ok ? q : 0;
    f.combo = ok ? f.combo + 1 : 0;
    this.peak = Math.max(this.peak, f.combo);
    f.accuracy = this.total / this.index;
    f.score += ok
      ? Math.round(q * (n.kind === 'flow' ? 2000 : n.kind === 'hold' ? 1500 : 1000) * (1 + Math.min(f.combo, 25) * 0.02))
      : 0;
    this.power = clamp(this.power + (ok ? 0.1 : -0.12));
    this.hintEnd = t + 0.4;
    f.message = { perfect: 'Parfait', good: 'Bien', miss: 'Manqué' }[n.result];
    if (ok) this.vibrate({ tap: 9, cut: 23, hold: 30, flow: 17 }[n.kind]);
    if (n.touch) this.active.delete(n.touch.id);
    n.touch = null;
  }
  input(type, id, x, y, t, w, h) {
    this.layout(w, h);
    let n = this.active.get(id);
    if (this.deck.dual && type !== 'down') {
      for (const p of Object.values(this.deck.pads)) {
        if (p.steer?.id === id) p.steer = type === 'move' ? { id, x, y } : null;
      }
    }
    if (type === 'down') {
      const side = x < w / 2 ? -1 : 1;
      const p = this.deck.pads[side];
      const recovering = this.deck.dual && this.bySide[side].find(a => a.path && !a.result && a.down != null && a.end > t);
      const stick = this.deck.dual && (!!recovering || Math.hypot(x - p.cx, y - p.cy) < Math.hypot(x - p.x, y - p.y));
      if (this.deck.dual) {
        if (p.steer || this.active.has(id) || [...this.active.values()].some(a => a.side === side)) return;
        if (stick) p.steer = { id, x, y };
      }
      const candidates = this.bySide[side].filter(
        a =>
          (!this.deck.dual || stick === (a.kind === 'flow')) &&
          !a.result &&
          !a.touch &&
          ((a.down != null && a.end > t && a.end > a.time) ||
            Math.abs(a.time - t) <= this.window + (a.kind === 'cut' ? 0.11 : 0))
      );
      n = candidates.sort((a, b) => Math.abs(a.time - t) - Math.abs(b.time - t))[0];
      if (!n) return;
      const q = point(p, n, n.down == null ? n.time : t);
      if (Math.hypot(x - q.x, y - q.y) > Math.max(53, p.r * 1.85)) return;
      n.down ??= t;
      n.released = null;
      n.touch = { x, y, id, startX: x, startY: y };
      this.active.set(id, n);
      if (n.kind === 'tap') this.finish(n, t, this.timing(n, t));
      else if (n.kind !== 'cut') this.vibrate(6);
      return;
    }
    if (!n || !n.touch) return;
    this.sample(n, t);
    const a = n.touch;
    a.x = x;
    a.y = y;
    if (n.kind === 'cut' && type !== 'cancel') {
      const dx = x - a.startX,
        dy = y - a.startY,
        len = Math.hypot(dx, dy);
      if (len >= Math.max(13, this.deck.pads[n.side].r * 0.42)) {
        const align = (dx * Math.cos(n.direction) + dy * Math.sin(n.direction)) / len;
        if (align > 0.55 && Math.abs(t - n.time) <= this.window) {
          this.finish(n, t, this.timing(n, t) * Math.min(1, align + 0.1));
          return;
        }
      }
    }
    if (type !== 'move') {
      this.active.delete(id);
      n.touch = null;
      n.released = t;
      if (n.kind === 'cut') delete n.down;
    }
  }
  timing(n, t) {
    return clamp(1.13 - (0.63 * Math.abs(n.time - t)) / this.window);
  }
  advance(t) {
    const d = this.deck,
      dt = clamp(t - (this.prevTime ?? t), 0, 0.1);
    this.prevTime = t;
    for (const n of d.notes) {
      if (n.time > t + this.window + 0.12) break;
      if (n.result) continue;
      // A thumb can rest on the gimbal between musical phrases.
      if (d.dual && n.path && n.down == null && t >= n.time && t <= n.time + this.window) {
        const p = d.pads[n.side],
          finger = p.steer;
        if (finger && !this.active.has(finger.id) && Math.hypot(finger.x - p.cx, finger.y - p.cy) < p.r * 1.35) {
          n.down = n.time;
          n.touch = { ...finger };
          this.active.set(finger.id, n);
          this.vibrate(6);
        }
      }
      if (n.down == null || n.kind === 'cut') {
        if (t > n.time + this.window) this.finish(n, n.time + this.window, 0);
        continue;
      }
      this.sample(n, t);
      if (t >= n.end) {
        const quality = n.sum / Math.max(1, n.samples);
        const release = n.touch ? 1 : clamp(1 - (n.end - (n.released ?? 0)) / 0.5);
        this.finish(
          n,
          n.end,
          quality * (0.65 + 0.14 * this.timing(n, n.down) + (0.1 * n.longest) / n.samples + 0.11 * release)
        );
      }
    }
    let px = 0,
      py = 0,
      power = 0;
    for (const side of [-1, 1]) {
      const p = d.pads[side],
        list = this.bySide[side];
      const n = list.find(a => !a.result);
      const hit = list.find(a => a.hitAt != null && t - a.hitAt < 0.17);
      const near = n && n.time - t < 1.85;
      p.note = n;
      p.lit = near ? clamp((t - n.time + 1.85) * 1.1) : 0;
      p.kind = hit?.kind ?? (near ? n.kind : 'tap');
      p.brake = !!n?.brake;
      p.press = n?.touch ? 1 : hit ? clamp(1 - (t - hit.hitAt) / 0.17) : 0;
      p.charge = 0;
      p.dx = p.dy = 0;
      if (d.dual && p.steer) {
        const x = clamp((p.steer.x - p.cx) / p.rx, -1, 1);
        const y = p.bank ? 0 : clamp((p.steer.y - p.cy) / p.ry, -1, 1);
        p.dx = x;
        p.dy = y;
      } else if (!d.dual && n?.touch && n.kind === 'flow') {
        p.dx = px = clamp((n.touch.x - p.cx) / p.rx, -1, 1);
        p.dy = py = clamp((n.touch.y - p.cy) / p.ry, -1, 1);
      } else if (n?.touch && n.kind === 'hold') {
        p.charge = clamp((t - n.time) / (n.end - n.time));
        power = (n.brake ? -1 : 1) * (0.3 + 0.7 * p.charge);
      }
    }
    if (d.dual) {
      const lift = d.pads[d.left ? 1 : -1],
        bank = d.pads[d.left ? -1 : 1];
      px = clamp(bank.dx * 0.74 + lift.dx * 0.54, -1, 1);
      py = lift.dy;
    }
    const blend = 1 - Math.exp(-dt * 9);
    d.power += (power - d.power) * blend;
    this.vx += (px - this.vx) * blend;
    this.vy += (py - this.vy) * blend;
    this.x = this.vx;
    this.y = this.vy;
    this.bank += ((d.dual ? d.pads[d.left ? -1 : 1].dx * 0.89 : px * 0.53) - this.bank) * blend;
    this.pitch += (py * 0.16 - this.pitch) * blend;
    this.feedback.power += (this.power - this.feedback.power) * blend;
    if (t > this.hintEnd) this.feedback.message = '';
    return this.feedback;
  }
  frame(ctx, w, h, t, v) {
    this.layout(w, h);
    const stats = this.advance(t);
    if (ctx) drawDeck(ctx, this, v);
    return stats;
  }
}
