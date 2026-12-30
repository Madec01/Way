import { interval } from './recovery.js';
import { directionAngle } from './orbs.js';
const clamp = v => Math.min(1, Math.max(0, v));
const round = v => Math.round(v * 100000) / 100000;
const directions = ['up', 'up-left', 'up-right', 'down-left', 'down-right'];

// Keep the original samples even when a gesture cannot fit in a playable chart.
export class Take {
  active = new Map();
  strokes = [];
  constructor(level, delayMs) {
    const { track, name, difficulty, bpm, audio } = level;
    this.base = { version: 2, track, name: name + ' · Live', difficulty, bpm, audio };
    this.delayMs = delayMs;
  }
  input(type, id, time, x, y, width, height) {
    const duration = this.base.audio.duration;
    const point = {
      time: Math.min(duration, round(Math.max(0, time))),
      x: round(clamp(x / width)),
      y: round(clamp(y / height)),
    };
    if (type === 'down') {
      if (time < -0.08 || time >= duration || this.active.has(id)) return;
      const stroke = { side: x < width / 2 ? -1 : 1, width, height, points: [point] };
      this.active.set(id, stroke);
      this.strokes.push(stroke);
      return stroke;
    }
    const stroke = this.active.get(id);
    if (!stroke) return;
    const last = stroke.points.at(-1);
    if (point.time > last.time) stroke.points.push(point);
    if (type === 'move') return;
    this.active.delete(id);
    if (type === 'cancel') stroke.interrupted = true;
    return stroke;
  }
  stop(time) {
    for (const [id, s] of this.active) {
      const p = s.points.at(-1);
      this.input('cancel', id, time, p.x * s.width, p.y * s.height, s.width, s.height);
    }
  }
  chart() {
    const notes = [],
      last = new Map();
    const candidates = this.strokes.map((s, i) => gesture(s, i)).sort((a, b) => a.time - b.time);
    for (const n of candidates) {
      const prev = last.get(n.side);
      if (prev && n.time - prev.end < interval(prev, this.base.difficulty, this.base.bpm)) continue;
      notes.push(n);
      last.set(n.side, n);
    }
    return { ...this.base, notes, take: { version: 1, delayMs: this.delayMs, strokes: this.strokes } };
  }
}
// Live feedback only needs the furthest displacement. Samples are append-only.
const motion = new WeakMap();
export function classify(stroke, now = 0) {
  const { width, height, points } = stroke;
  const first = points[0],
    end = points.at(-1).time,
    dt = Math.max(now, end) - first.time;
  let { distance, angle, count } = motion.get(stroke) ?? { distance: 0, angle: 0, count: 1 };
  for (; count < points.length; count++) {
    const p = points[count];
    const dx = (p.x - first.x) * width,
      dy = (p.y - first.y) * height,
      d = Math.hypot(dx, dy);
    if (d > distance) {
      distance = d;
      angle = Math.atan2(dy, dx);
    }
  }
  motion.set(stroke, { distance, angle, count });
  const moving = distance > Math.max(22, Math.min(width, height) * 0.075);
  const kind = moving ? (dt >= 0.45 ? 'flow' : 'cut') : dt >= 0.25 ? 'hold' : 'tap';
  return { kind, angle };
}
function gesture(stroke, index) {
  const { kind, angle } = classify(stroke);
  const { side, points } = stroke,
    first = points[0],
    end = points.at(-1).time;
  const n = {
    side,
    kind,
    time: first.time,
    end: ['hold', 'flow'].includes(kind) ? end : first.time,
    source: 'manual',
    sourceId: 'live-' + index,
    confidence: 1,
  };
  if (kind === 'cut') {
    const alignment = d => Math.cos(directionAngle(d) - angle);
    n.direction = directions.reduce((best, d) => (alignment(d) > alignment(best) ? d : best));
  }
  if (kind === 'flow')
    n.path = points.map(({ time, x, y }) => ({
      time,
      x: side < 0 ? Math.max(0.1, Math.min(0.4, x)) : Math.max(0.6, Math.min(0.9, x)),
      y: Math.max(0.16, Math.min(0.85, y)),
    }));
  return n;
}

export function paintTake(c, t, take, w, h) {
  c.save();
  c.setTransform(c.canvas.width / w, 0, 0, c.canvas.height / h, 0, 0);
  c.lineCap = c.lineJoin = 'round';
  const active = new Set(take.active.values());
  for (const s of new Set([...take.strokes.slice(-12), ...active])) {
    const p = s.points.at(-1),
      held = active.has(s);
    const age = held ? 0 : Math.max(0, t - p.time);
    if (age > 0.38) continue;
    const { kind } = classify(s, held ? t : 0);
    const color = { tap: '#4df5ff', cut: '#ff4866', hold: '#ffc547', flow: '#cd85ff' }[kind];
    c.strokeStyle = c.shadowColor = color;
    c.shadowBlur = 10;
    c.globalAlpha = 1 - age / 0.38;
    c.beginPath();
    for (const q of s.points.slice(-96)) c.lineTo(q.x * w, q.y * h);
    c.lineWidth = 7;
    c.stroke();
    c.strokeStyle = 'white';
    c.lineWidth = 2;
    c.stroke();
    c.beginPath();
    c.arc(p.x * w, p.y * h, 22 + age * 95, 0, Math.PI * 2);
    c.strokeStyle = color;
    c.lineWidth = 4;
    c.stroke();
  }
  c.restore();
}
