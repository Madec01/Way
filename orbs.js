// Each token is one beat. Capitals are cuts, + extends a note to the next beat.
const phrases = [
  '- - - - l - r -',
  'l - r - l r l -',
  'R - L - l r R -',
  'l+ - r - r+ - l -',
  'l r L - r l R -',
  'l+ r - L r+ l - R',
  'lr - L r l R l r',
  'l+ r l R r l LR -',
];
export const windowSec = 0.175;
export function chart(beats) {
  return phrases
    .join(' ')
    .split(' ')
    .flatMap((token, i) =>
      [...token]
        .filter(s => /[lr]/i.test(s))
        .map(s => ({
          time: beats[i],
          side: s.toLowerCase() === 'l' ? -1 : 1,
          kind: token.includes('+') ? 'hold' : s === s.toUpperCase() ? 'cut' : 'tap',
          end: beats[i + (token.includes('+') ? 1 : 0)],
        }))
    );
}
export function geometry(w, h, side) {
  const v = Math.min(w, h);
  return { x: w * (0.5 + side * (w < h ? 0.28 : 0.3)), y: h * 0.69, r: v * 0.128 };
}
export class Session {
  constructor(notes, feedback) {
    this.notes = notes;
    this.feedback = feedback;
    this.points = this.combo = this.best = this.credit = 0;
  }
  judge(n, t, hit) {
    if (n.done) return;
    n.done = true;
    const d = Math.abs(n.down - n.time);
    const value = !hit ? 0 : d <= 0.055 ? 1 : d <= 0.105 ? 0.85 : 0.6;
    this.combo = hit ? this.combo + 1 : 0;
    this.best = Math.max(this.best, this.combo);
    this.credit += value;
    this.points += Math.round(value * (1000 + 25 * Math.min(20, this.combo)));
    this.feedback(n, t, value);
  }
  press(side, t, id, x, y) {
    const n = this.notes.find(a => !a.done && a.id == null && a.side === side && Math.abs(t - a.time) <= windowSec);
    if (!n) return;
    Object.assign(n, { id, down: t, x, y });
    if (n.kind === 'tap') this.judge(n, t, true);
    return n;
  }
  move(id, t, x, y, threshold) {
    const n = this.notes.find(n => !n.done && n.id === id);
    if (!n) return;
    const dx = (x - n.x) * n.side,
      dy = n.y - y,
      d = Math.hypot(dx, dy);
    if (n.kind === 'cut' && d >= threshold) {
      n.angle = Math.atan2(-dy, dx * n.side);
      this.judge(n, t, t - n.down <= 0.32 && (dx + dy) / d > 1.02);
    }
    if (n.kind === 'hold' && d > threshold * 5) this.judge(n, t, false);
  }
  release(id, t) {
    for (const n of this.notes) if (n.id === id && !n.done) this.judge(n, t, n.kind === 'hold' && t >= n.end - 0.08);
  }
  tick(t) {
    for (const n of this.notes) {
      if (n.done) continue;
      if (n.id == null) {
        if (t > n.time + windowSec) this.judge(n, t, false);
      } else if (n.kind === 'hold') {
        if (t >= n.end) this.judge(n, t, true);
      } else if (t > n.down + 0.32) this.judge(n, t, false);
    }
  }
}
