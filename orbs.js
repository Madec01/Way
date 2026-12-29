// Boss 1, seconds in the decoded MP3. The left/right tokens are thumb assignments.
// Capitals are cuts. Each path knot is [audio time, inward distance, vertical
// distance], with distances in target radii, independent of screen density.
const score = [
  [2.23, 'l'],
  [3.876, 'r'],
  [4.081, 'l'],
  [5.438, 'r'],
  [5.877, 'L'],
  [7.283, 'l'],
  [
    7.742,
    'r',
    [
      [8.072, 0.45, -0.35],
      [8.97, 1.45, -1.62],
      [9.588, 1.64, -0.51],
    ],
  ],
  [9.588, 'l', 10.566],
  [11.404, 'R'],
  [12.821, 'l'],
  [13.29, 'r'],
  [13.739, 'l'],
  [14.337, 'r'],
  [14.876, 'L'],
  [
    15.136,
    'r',
    [
      [15.744, 0.57, -1.35],
      [16.961, 1.62, -0.91],
      [17.61, 1.51, -0.47],
      [18.817, 0.32, 0.05],
    ],
  ],
  [16.961, 'l'],
  [18.817, 'L'],
  [19.765, 'r'],
  [20.663, 'l', 21.591],
  [21.91, 'r'],
  // First percussion entrance, followed by offbeats and a two-thumb cadence.
  [22.464, 'lr'],
  [22.928, 'R'],
  [23.392, 'l'],
  [23.621, 'r'],
  [24.08, 'L'],
  [24.769, 'r'],
  [25.457, 'l'],
  [25.921, 'r'],
  [26.151, 'L'],
  [26.385, 'r'],
  [26.844, 'l'],
  [27.303, 'R'],
  [27.767, 'l'],
  [28.226, 'r'],
  [28.455, 'l'],
  [28.69, 'R'],
  [29.149, 'l'],
  [29.613, 'LR'],
];
export const windowSec = 0.175;
export function chart() {
  return score.flatMap(([time, token, tail]) =>
    [...token].map(s => ({
      time,
      side: s.toLowerCase() === 'l' ? -1 : 1,
      kind: tail ? 'hold' : s === s.toUpperCase() ? 'cut' : 'tap',
      end: Array.isArray(tail) ? tail.at(-1)[0] : tail || time,
      path: Array.isArray(tail) ? [[time, 0, 0], ...tail] : null,
    }))
  );
}
export function position(n, t) {
  if (!n.path) return [0, 0];
  const path = n.path;
  let i = 1;
  while (i < path.length - 1 && t > path[i][0]) i++;
  const a = path[i - 1],
    b = path[i],
    p = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
  const k = p * p * (3 - 2 * p);
  return [-n.side * (a[1] + (b[1] - a[1]) * k), a[2] + (b[2] - a[2]) * k];
}
export function target(w, h, n, t) {
  const g = geometry(w, h, n.side),
    [dx, dy] = position(n, t);
  return { x: g.x + dx * g.r, y: g.y + dy * g.r, r: g.r };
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
  press(side, t, id, x, y, radius) {
    const n = this.notes.find(a => !a.done && a.id == null && a.side === side && Math.abs(t - a.time) <= windowSec);
    if (!n) return;
    Object.assign(n, { id, down: t, x, y, radius, dx: 0, dy: 0, outside: null });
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
    if (n.path && n.radius) {
      n.dx = (x - n.x) / n.radius;
      n.dy = (y - n.y) / n.radius;
      this.track(n, t);
    } else if (n.kind === 'hold' && d > threshold * 5) this.judge(n, t, false);
  }
  track(n, t) {
    if (!n.path || !n.radius) return;
    const [x, y] = position(n, t);
    if (Math.hypot(n.dx - x, n.dy - y) < 1.02) n.outside = null;
    else if (n.outside == null) n.outside = t;
    else if (t - n.outside > 0.17) this.judge(n, t, false);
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
        this.track(n, t);
        if (t >= n.end) this.judge(n, t, true);
      } else if (t > n.down + 0.32) this.judge(n, t, false);
    }
  }
}
