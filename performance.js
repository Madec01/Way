import { turning } from './ribbon.js';
// Pulses and score bonuses use absolute song seconds, never frame deltas.
export class Euphoria {
  constructor({ beats = [], fx = [] } = {}, clock) {
    this.clock = clock;
    this.beats = beats;
    this.accents = fx.filter(c => ['kick', 'snare', 'drop'].includes(c.type));
    this.charge = 0;
    this.windows = [];
  }

  score(t, value) {
    t = this.clock?.() ?? t;
    const last = this.windows.at(-1);
    if (last && t < last.end) return t >= last.start ? 2 : 1;
    this.charge = Math.max(0, this.charge + (value || -0.5));
    if (this.charge >= 7) {
      const after = t + 0.075;
      const upcoming = this.accents.filter(c => c.time >= after && c.time <= t + 2.4);
      const accent = upcoming.find(c => c.type === 'drop') || upcoming.find(c => c.time <= t + 1.15);
      const next = this.beats.find(b => b >= after && b <= t + 1.5);
      const start = accent?.time ?? next ?? after;
      const end = this.beats.find(b => b >= start + 6 && b < start + 7) ?? start + 6;
      this.windows.push({ start, end });
      this.charge = 0;
    }
    return 1;
  }

  state(t) {
    let extra = 0,
      power = 0,
      active = false;
    for (const { start, end } of this.windows) {
      if (t < start) return { extra, power, active, ready: true, fill: 1 };
      const duration = end - start;
      const age = Math.min(duration, t - start);
      // Integrate the speed boost so the scenery never jumps backwards.
      extra += 7 * (age - (Math.sin((2 * Math.PI * age) / duration) * duration) / (2 * Math.PI));
      if (t < end) {
        active = true;
        power = Math.min(1, age / 0.28, (end - t) / 0.55);
        return { extra, power, active, fill: 1 - age / duration };
      }
    }
    return { extra, power, active, fill: this.charge / 7 };
  }
}

export function results(notes, start, end) {
  const count = Math.max(1, Math.min(32, Math.ceil((end - start) / 2)));
  const bins = Array.from({ length: count }, (_, i) => ({ time: start + ((end - start) * i) / count, total: 0, sum: 0 }));
  const kinds = {};
  let credit = 0;
  for (const n of notes) {
    const group = (kinds[n.kind] ??= { total: 0, hits: 0 });
    group.total++;
    if (n.value > 0) group.hits++;
    const bin = bins[Math.max(0, Math.min(count - 1, Math.floor((count * (n.time - start)) / (end - start || 1))))];
    bin.total++;
    bin.sum += n.value || 0;
    credit += n.value || 0;
  }
  const accuracy = credit / (notes.length || 1);
  const grade = ['S+', 'S', 'A', 'B', 'C', 'D'][
    [0.98, 0.92, 0.83, 0.7, 0.5, 0].findIndex(x => Math.round(accuracy * 100) >= Math.round(x * 100))
  ];
  // Rank contiguous passages by lost credit, keeping separate sections.
  const ranges = [];
  for (const n of notes) {
    if (n.value === 1) continue;
    const from = Math.max(start, Math.min(n.time - 3, end - 12));
    const until = Math.min(from + 12, end);
    const group = notes.filter(q => q.time >= from && q.time < until);
    const loss = group.reduce((sum, q) => sum + 1 - (q.value || 0), 0);
    ranges.push({ start: from, end: Math.min(end, Math.max(until, ...group.map(q => q.end + 0.55))), until, loss });
  }
  const practice = [];
  for (const r of ranges.sort((a, b) => b.loss - a.loss)) {
    if (practice.every(q => q.end <= r.start || q.start >= r.end)) practice.push(r);
    if (practice.length === 2) break;
  }
  return { accuracy, grade, kinds, bins, practice };
}

// A streak builds up in stages. After a miss let the colour fade over two seconds.
export const thresholds = [10, 25, 50, 75, 100];
export class Trance {
  milestone = 0;
  level = 0;
  last = null;
  state(t, combo) {
    const stage = thresholds.filter(n => combo >= n).length;
    this.milestone = thresholds[stage - 1] ?? 0;
    const target = stage / thresholds.length;
    const elapsed = this.last == null ? 0 : Math.max(0, t - this.last);
    this.last = t;
    this.level += (target - this.level) * (1 - Math.exp(-elapsed / (target > this.level ? 0.24 : 3.2)));
    return this.level;
  }
}

// Cross an accent only once, even at 120 Hz. Skip stale cues on resume.
export class Haptics {
  constructor(level) {
    this.drops = level.fx?.filter(c => c.type === 'drop').map(c => c.time) ?? [];
    this.beats = level.beats ?? [];
    this.last = -Infinity;
  }
  tick(t, notes) {
    const from = Math.max(t - 0.09, this.last);
    this.last = t;
    if (this.drops.some(d => d > from && d <= t)) return [26, 35, 13];
    const held = notes.find(
      n => n.id != null && !n.done && !n.detached && n.time <= t && n.end > t && (n.kind === 'hold' || n.kind === 'flow')
    );
    if (
      held?.kind === 'flow' &&
      held.w &&
      held.h &&
      held.quality > 0.4 &&
      t - (this.lastTurn ?? -Infinity) > 0.35 &&
      turning(held.w, held.h, held, t)
    ) {
      this.lastTurn = t;
      return [9, 16, 6];
    }
    if (held?.kind === 'flow' && held.quality > .4 && Array.isArray(held.ribbonAccents)) {
      if (held.ribbonAccents.some(u => {
        const at = held.time + u * (held.end - held.time);
        return at > from && at <= t;
      })) return 14;
      if (held.ribbonAccents.length) return;
    }
    if (!held || !this.beats.some(b => b > from && b <= t)) return;
    if (held.kind === 'hold') return 9;
    if (held.quality > 0.4) return Math.round(5 + (11 * (t - held.time)) / (held.end - held.time));
  }
}

// Visual variant only. Mark session copies before excerpt filtering so practice
// and full runs always show the same pearls.
export function markResonance(notes, fx = []) {
  const accents = fx.filter(e => ['kick', 'snare', 'drop'].includes(e.type));
  let next = 12,
    count = 0;
  for (const n of notes) {
    if (n.kind !== 'hold' || n.time < next || !accents.some(e => Math.abs(e.time - n.end) <= 0.09)) continue;
    n.resonant = true;
    next = n.end + 35;
    if (++count === 3) break;
  }
}
