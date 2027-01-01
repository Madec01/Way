import {evoTarget} from './evo.js';
import {figurePoint} from './final-flows.js';
// Boss 1, seconds in the decoded MP3. The left/right tokens are thumb assignments.
// A trace lasts until the finger reaches the end of the ribbon.
const score = [
  [2.23, 'l'],
  [3.876, 'r'],
  [4.081, 'l'],
  [5.438, 'r'],
  [5.877, 'L'],
  [7.283, 'l'],
  [7.742, 'r', 9.588, true],
  [9.588, 'l', 10.566],
  [11.404, 'R'],
  [12.821, 'l'],
  [13.29, 'r'],
  [13.739, 'l'],
  [14.337, 'r'],
  [14.876, 'L'],
  [15.136, 'r', 18.817, true],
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
  return score.flatMap(([time, token, end, path]) =>
    [...token].map(s => ({
      time,
      side: s.toLowerCase() === 'l' ? -1 : 1,
      kind: end ? 'hold' : s === s.toUpperCase() ? 'cut' : 'tap',
      end: end ?? time,
      path: !!path,
    }))
  );
}
// Trace coordinates are expressed in target radii. The guide draws ahead
// of the judgement cursor, so the player always follows a visible mark.
export function position(n, t) {
  if (!n.path) return [0, 0];
  const p = Math.min(1, Math.max(0, (t - n.time) / (n.end - n.time)));
  const waves = n.waves ?? (n.end - n.time > 2.6 ? 2 : 1);
  return [-n.side * (2.15 * p + (n.amplitude ?? 0.78) * Math.sin(2 * Math.PI * waves * p)), -3.48 * p];
}

export function geometry(w, h, side) {
  const v = Math.min(w, h);
  return { x: w * (0.5 + side * (w < h ? 0.28 : 0.3)), y: h * 0.69, r: v * 0.128 };
}

const angles = { 'up-left': -135, 'up-right': -45, up: -90, 'down-left': 135, 'down-right': 45 };
export function directionAngle(direction) {
  return (angles[direction] * Math.PI) / 180;
}

// V1 ribbons used target radii instead of screen coordinates. Bake their shape
// at the original 16:9 aspect ratio once. Never rewrite the source project.
export function normalizeNote(source) {
  const n = { ...source, end: source.end ?? source.time };
  delete n.sillage; // Reserved for the opt-in Final Battle session.
  if (n.kind === 'slice') n.kind = 'cut';
  if (n.kind === 'cut') n.direction ??= n.side === -1 ? 'up-left' : 'up-right';
  if (Array.isArray(source.path)) {
    n.path = source.path.map(point => ({ ...point }));
  } else if (source.path === true) {
    n.kind = 'flow';
    n.path = Array.from({ length: 49 }, (_, i) => {
      const time = i === 48 ? n.end : n.time + ((n.end - n.time) * i) / 48;
      const p = target(16, 9, source, time);
      return { time, x: p.x / 16, y: p.y / 9 };
    });
  }
  return n;
}

// Distances from the thumb edge, in units of the short screen dimension.
export function rail(w, h, hand, lane) {
  const v = Math.min(w, h);
  const reach = v * (0.18 + 0.29 * lane);
  return { x: hand > 0 ? w - reach : reach, y: h * 0.69, r: v * 0.12 };
}

// Each thumb owns a pair. Keep the inner pads apart in portrait and bound
// the reach from each edge on wide phones.
export function quadPad(w, h, side, lane) {
  const v = Math.min(w, h);
  const x = Math.min(w * 0.125, v * 0.29) + lane * Math.min(w * 0.25, v * 0.48);
  return { x: side < 0 ? x : w - x, y: h * 0.706 - lane * v * 0.092, r: Math.min(w * 0.098, v * 0.12) };
}

// Adapt a playable copy of the authored events. Preserve the musical hand,
// time and duration, including chords and syncopation.
function arrangeQuad(notes) {
  const last = new Map();
  for (const n of notes) {
    const prev = last.get(n.side);
    const gap = n.time - (prev?.end ?? -Infinity);
    n.quad = true;
    const chord = last.get(-n.side);
    const paired = chord && Math.abs(chord.time - n.time) < 0.035;
    let lane = ['melody', 'snare', 'instrument', 'phrase', 'hat'].includes(n.source) ? 1 : 0;
    if (n.kind === 'cut') lane = Number(Math.cos(directionAngle(n.direction)) * n.side > 0);
    if (prev && gap < 0.32) lane = prev.lane;
    else if (prev && gap < 1.2 && n.kind === 'tap' && prev.kind === 'tap') lane = 1 - prev.lane;
    if (paired) lane = chord.lane;
    n.lane = lane;
    if (prev && n.kind === 'tap' && prev.kind === 'tap' && prev.lane !== lane && gap >= 0.33 && gap <= 1.2) {
      prev.link = n;
    }
    last.set(n.side, n);
  }
}

export function silkPoint(w,h,side,kind,u){
  const g=geometry(w,h,side),v=Math.min(w,h);
  if(kind==='green')g.x-=side*Math.min(w*.215,v*.35)*u;
  if(kind==='violet')g.y-=v*.31*u;
  return g;
}
export function target(w, h, n, t) {
  if(n.sillage)return silkPoint(w,h,n.side,n.sillage,Math.min(1,Math.max(0,(t-n.time)/(n.end-n.time))));
  if (n.evo) return evoTarget(w,h,n,t);
  if (n.quad && !n.path) return quadPad(w, h, n.side, n.lane);
  if (n.hand && !n.path) return rail(w, h, n.hand, n.lane);
  const g = geometry(w, h, n.side);
  if (n.figure) return figurePoint(w,h,n,t,n.quad?quadPad(w,h,n.side,n.lane).r:n.hand?Math.min(w,h)*.12:g.r);
  const path = n.path;
  if (!Array.isArray(path) || !path.length) {
    const [dx, dy] = position(n, t);
    return { x: g.x + dx * g.r, y: g.y + dy * g.r, r: g.r };
  }
  // The renderer and judgement share exactly the same time interpolation.
  let lo = 0,
    hi = path.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (path[mid].time > t) hi = mid;
    else lo = mid;
  }
  const a = path[lo],
    b = path[hi];
  const f = Math.max(0, Math.min(1, (t - a.time) / (b.time - a.time || 1)));
  // The pads are for discrete gestures only. Follow the original two-axis
  // curve, including its initial height, in both Duo and Quad.
  const x = a.x + f * (b.x - a.x);
  const y = a.y + f * (b.y - a.y);
  if (n.thumb && n.kind === 'flow') {
    // Preserve the contour in physical pixels on tall displays. Move the
    // whole stroke into reach rather than clipping the tops of phrases.
    const short = Math.min(w,h);
    const reach = Math.min(.25*w, .48*short);
    const localX = x - (path[0].x < .5 ? .25 : .75);
    const amplitude = n.thumb * short;
    const dx = localX * amplitude * 1.64 * (n.hand && n.hand !== Math.sign(path[0].x-.5) ? -1 : 1);
    const dy = (y-.575)*.68*amplitude;
    return {
      x:(n.side<0?reach:w-reach)+dx,
      y:.70*h+dy,
      r:n.quad?quadPad(w,h,n.side,n.lane).r:n.hand?short*.12:g.r
    };
  }
  if (n.hand) {
    // Fold either authored hand onto the chosen thumb's reachable area.
    const inset = Math.min(1, Math.max(0, (Math.abs(x - 0.5) - 0.1) / 0.25));
    const pad = rail(w, h, n.hand, 0.45 + inset * 1.15);
    pad.y = h * (0.55 + (y - 0.55) * (w < h ? 0.6 : 0.86));
    return pad;
  }
  const r = n.quad ? quadPad(w, h, n.side, n.lane).r : g.r;
  return { x: w * x, y: n.quad ? Math.min(h - r - 1, h * y) : h * y, r };
}

// Separate launch points keep the four paths in their own columns.
export function origin(w, h, n) {
  if (!n.quad || n.path) return { x: w / 2, y: h * 0.366 };
  const pad = quadPad(w, h, n.side, n.lane);
  return { x: pad.x * 0.76 + w * 0.12, y: h * 0.19 };
}

// One queue across both hands. A held gesture has already been started.
// Late notes stay playable but stop competing for the timing signal.
export function priorities(notes, t) {
  const ranks = new Map();
  let time = -Infinity,
    rank = 0;
  for (const n of notes) {
    if (n.done || n.id != null || n.time - t < -0.105 || n.time - t > (n.approach ?? 1.65)) continue;
    if (n.time - time > 0.001) {
      if (++rank > 2) break;
      time = n.time;
    }
    ranks.set(n, rank);
  }
  return ranks;
}

// Shared projection for the incoming orb and the touch hitbox.
export function incoming(w, h, n, t, pinned = false) {
  const end = target(w, h, n, n.time);
  const start = origin(w, h, n);
  const p = pinned ? 1 : Math.pow(Math.min(1, Math.max(0, 1 + (t - n.time) / (n.approach ?? 1.65))), 1.65);
  return {
    x: start.x + (end.x - start.x) * p,
    y: start.y + (end.y - start.y) * p,
    r: end.r * (0.08 + 0.92 * p),
    p,
  };
}

const modes = {
  accessible: { catch: 0.28, window: 0.21, radius: 1.4, degrees: 54, coverage: 0.54 },
  normal: { catch: 0.235, window: windowSec, radius: 1.2, degrees: 38, coverage: 0.67 },
  expert: { perfect: .05, excellent: .1, catch: 0.175, window: 0.155, radius: 1.1, degrees: 32, coverage: 0.74 },
  rift: { catch: 0.135, window: 0.135, radius: 1, degrees: 26, coverage: 0.8 },
};
const eps = 1e-8;
// The fitted mobile ribbon can coast across its last fraction. Authored
// Slice exits and stationary Holds retain their explicit release judgement.
const thumbOffsets = [-.18, -.09, .09, .15], standardOffsets = [-.105, .075];
const assistedFlow = n => n.thumb && n.kind === 'flow' && !n.finishDirection;
const longNote = n => n.kind === 'hold' || n.kind === 'flow';

// Keep the authored chart intact. Only the playable copy gets breathing room.
function soloArrangement(notes) {
  const flows = [];
  for (const n of notes) {
    if (n.kind !== 'flow' || n.time < (flows.at(-1)?.end ?? -Infinity) + 0.8) continue;
    n.solo = true;
    delete n.finishDirection;
    flows.push(n);
  }
  return notes.filter(n => {
    if (n.kind === 'flow' && !n.solo) return false;
    for (const f of flows) {
      if (f === n) continue;
      const gap = n.side === f.side ? 0.8 : 0.55;
      if (n.end > f.time - gap && n.time < f.end + gap) return false;
      if (n.time >= f.end) n.approach = Math.min(1.65, n.time - f.end);
    }
    return true;
  });
}

function oneHand(notes, hand, difficulty) {
  const out = [];
  const interval = { accessible: 0.43, normal: 0.34, expert: 0.29, rift: 0.25 }[difficulty] ?? 0.34;
  // Retain the timing and accents of the original chart, give sustained gestures priority.
  const sorted = notes.sort(
    (a, b) => a.time - b.time || b.end - a.end || Number(b.kind === 'cut') - Number(a.kind === 'cut')
  );
  for (const n of sorted) {
    const prev = out.at(-1);
    const gap = n.time - (prev?.end ?? -Infinity);
    // A repeated pitched attack can stay under the same thumb. Allow a
    // short pair in RIFT, never a fast pad jump or a chain of three.
    const repeat = difficulty === 'rift' && gap >= .232 && gap < interval &&
      n.kind === 'tap' && prev?.kind === 'tap' && Number.isFinite(n.pitch) &&
      n.instrument && n.instrument === prev.instrument && !prev.repeatPad;
    if (prev && !repeat && gap < (longNote(prev) ? 0.55 : prev.kind === 'cut' ? interval + 0.07 : interval)) continue;
    const origin = n.side;
    n.hand = n.side = hand;
    n.lane = n.kind === 'hold' || n.source === 'kick' ? 1 : origin === 1 ? 0 : 2;
    if (repeat) {
      n.repeatPad = true;
      n.lane = prev.lane;
    }
    if (prev && gap < 0.7 && Math.abs(prev.lane - n.lane) > 1) n.lane = 1;
    if (n.kind === 'cut' && hand < 0)
      n.direction = n.direction.replace(/left|right/, d => (d === 'left' ? 'right' : 'left'));
    out.push(n);
  }
  return out;
}

export class Session {
  constructor(notes, feedback = () => {}, difficulty = 'normal', solo = false, energy = null, hand = 0) {
    this.quad = hand === 'quad';
    hand = this.quad ? 0 : Number(hand);
    this.hand = hand;
    this.energy = energy;
    this.notes = notes.map(normalizeNote).sort((a, b) => a.time - b.time);
    if (solo || hand) this.notes = soloArrangement(this.notes);
    this.checkRelays();
    if (this.quad) arrangeQuad(this.notes);
    if (hand) this.notes = oneHand(this.notes, hand, difficulty);
    // Retire lingering balls before the next one reaches the same pad.
    const next = new Map();
    for (let i = this.notes.length - 1; i >= 0; i--) {
      const n = this.notes[i];
      const upcoming = next.get(n.side) ?? Infinity;
      n.expires = Math.min(
        n.time + 0.55,
        upcoming - Math.min(.1, (upcoming - n.time) / 2),
        longNote(n) ? n.time + (n.end - n.time) * 0.55 : Infinity
      );
      next.set(n.side, n.time);
    }
    this.feedback = feedback;
    this.mode = modes[difficulty.toLowerCase()] || modes.normal;
    for (const n of this.notes) n.cueWindow = this.perfectWindow;
    this.precisionMode = this.mode === modes.expert || this.mode === modes.rift;
    this.perfectChain = this.bestPerfect = 0;
    this.points = this.combo = this.best = this.credit = 0;
  }

  checkRelays() {
    // A mix or an editor selection can cut the relay at its midpoint.
    for (const n of this.notes) {
      if (n.duet === 'pass' || n.duet === 'receive') {
        const sends = n.duet === 'pass';
        const paired = this.notes.some(other => other.side === -n.side &&
          other.duet === (sends ? 'receive' : 'pass') &&
          Math.abs(sends ? n.end - other.time : n.time - other.end) < .001);
        if (!paired) n.duet = 'single';
      }
    }
  }

  get perfectWindow() {
    return this.mode.perfect ?? (0.055 * this.mode.window) / windowSec;
  }

  timing(delta) {
    const d = Math.abs(delta);
    const excellent = this.mode.excellent ?? (0.105 * this.mode.window) / windowSec;
    return d <= this.perfectWindow + eps ? 1 : d <= excellent + eps ? .85 : d <= this.mode.window + eps ? .6 : 0;
  }

  attack(delta) {
    return this.timing(delta) || (Math.abs(delta) <= this.mode.catch + eps ? 0.45 : 0.2);
  }

  judge(n, t, value, reason) {
    if (n.done) return;
    n.done = true;
    n.reason = value ? 'hit' : reason;
    n.value = value;
    // Always activate a caught orb. Outside the timing window a rescue
    // earns partial credit, but no combo or Euphoria charge in precision modes.
    const rescued =
      this.precisionMode &&
      value &&
      (value < 0.6 ||
        (longNote(n) && Math.abs(n.down - n.time) > this.mode.window + eps) ||
        Math.abs(n.offset) > this.mode.window + eps);
    this.perfectChain = value === 1 ? this.perfectChain + 1 : 0;
    this.bestPerfect = Math.max(this.bestPerfect, this.perfectChain);
    this.combo = value && !rescued ? this.combo + 1 : 0;
    this.best = Math.max(this.best, this.combo);
    this.credit += value;
    n.multiplier = this.energy?.score(t, rescued ? 0 : value) ?? 1;
    const precisionBonus = this.precisionMode ? Math.min(200, 10 * Math.max(0, this.perfectChain - 1)) : 0;
    if (!this.zen) this.points += n.multiplier * Math.round(value * (1000 + 25 * Math.min(20, this.combo) + precisionBonus));
    this.feedback(n, t, value);
  }

  press(side, t, id, x, y, radius, viewport, visualTime = t) {
    if (this.hand) {
      side = this.hand;
      if (this.notes.some(a => !a.done && a.id != null && a.detached == null)) return;
    }
    if (this.notes.some(a => !a.done && a.id === id)) return;
    const { width: w, height: h } = viewport || {};
    const resume = this.notes.find(
      a => !a.done && a.side === side && a.detached != null && t >= a.detached && t - a.detached <= 0.2
    );
    if (resume && this.quality(resume, t, x, y) > 0) {
      this.integrate(resume, t, x, y);
      Object.assign(resume, { id, detached: null, last: t, px: x, py: y, recovered: true });
      this.track(resume, t);
      return resume;
    }
    let n,
      distance = Infinity;
    for (const a of this.notes) {
      if (a.done || a.id != null || a.side !== side) continue;
      const d = t - a.time;
      if (t > a.expires + eps) continue;
      let rank = Math.abs(d);
      if (w && h) {
        const approach = a.approach ?? 1.65;
        if (visualTime < a.time - approach) continue;
        const pad = target(w, h, a, a.time);
        const orb = incoming(w, h, a, visualTime);
        const gap = Math.hypot(x - orb.x, y - orb.y);
        const direct = gap <= Math.max(12, orb.r * 1.25) && orb.p > 0;
        const onPad = Math.hypot(x - pad.x, y - pad.y) <= pad.r * (longNote(a) ? Math.max(1.3, this.mode.radius) : 1.8);
        if (!direct && !(onPad && d >= -0.5)) continue;
        // A visible future orb can overlap the pad. Reserve its strike zone
        // for the closest musical event, even with a stale rendered frame.
        // Away from the pad, keep deliberate direct catches in flight.
        const padGap = Math.hypot(x - pad.x, y - pad.y) / pad.r;
        const timed = Math.abs(d) <= this.mode.catch && onPad;
        rank = timed
          ? -1 + Math.abs(d) + padGap * 0.012
          : direct
            ? gap / Math.max(12, orb.r) + Math.abs(d) * 0.24
            : 3 + Math.abs(d);
      } else if (a.kind === 'flow' || d < -0.5) continue;
      if (rank >= distance) continue;
      n = a;
      distance = rank;
    }
    if (!n) return;
    if (w && h) {
      n.contact = incoming(w, h, n, visualTime);
      radius = target(w, h, n, n.time).r;
    }
    Object.assign(n, {
      id,
      down: t,
      offset: t - n.time,
      x,
      y,
      radius,
      w,
      h,
      last: t,
      px: x,
      py: y,
      outside: null,
      recovered: false,
      detached: null,
      progress: 0,
      quality: 1,
      coverage: 1,
      total: 0,
      count: 0,
      releaseWindow: assistedFlow(n)
        ? Math.max(this.mode.window, Math.min(this.mode.window + .085, (n.end - n.time) * .2))
        : this.mode.window,
      sliced: false,
      stroke: null,
    });
    if (n.kind === 'tap') this.judge(n, t, this.attack(n.offset));
    if (longNote(n)) this.track(n, t);
    return n;
  }

  // Optional slide between connected blue pads. It scores the normal tap
  // at contact and cannot consume another note or repeat the first one.
  slide(from, id, t, x, y) {
    const n = from?.link;
    if (
      !n ||
      n.done ||
      n.id != null ||
      !from.value ||
      from.id !== id ||
      !from.w ||
      t < n.time - this.mode.window ||
      t - from.down < .12 ||
      t > n.expires ||
      !this.notes.includes(n)
    )
      return;
    const p = target(from.w, from.h, n, n.time);
    const start = target(from.w, from.h, from, from.time);
    // A linked tap needs a real traversal, not a slight drift on the shared edge.
    if (Math.hypot(from.x-start.x, from.y-start.y) > start.r * 1.25 ||
        Math.hypot(x-p.x, y-p.y) > p.r ||
        (x-from.x)*Math.sign(p.x-start.x) < Math.abs(p.x-start.x)*.55) return;
    Object.assign(n, { id, x, y, w: from.w, h: from.h, contact: p, down: t, offset: t - n.time });
    this.judge(n, t, this.attack(n.offset));
    return n;
  }

  // Always compare with the authored position, never with a path translated
  // to the initial finger. Include an inner plateau for small tracking noise.
  quality(n, t, x, y) {
    if(n.sillage==='orange')return 1;
    if (!n.w) {
      // With no viewport a stationary Hold can still measure drift from contact.
      return n.radius && Math.hypot(x - n.x, y - n.y) > n.radius * this.mode.radius ? 0 : 1;
    }
    const p = target(n.w, n.h, n, t);
    // Allow the thumb to settle after catching the moving ball.
    if (n.kind === 'hold' && Math.hypot(n.x - x, n.y - y) <= p.r * 0.7) return 1;
    const settle = Math.min(1, Math.max(0, 1 - (t - Math.max(n.time, n.down)) / 0.24));
    let gap = Math.hypot(x - p.x, y - p.y);
    // A soft corridor follows the same authored curve, never the initial touch.
    if (n.kind === 'flow' && gap > p.r * 0.4) {
      for (const dt of n.thumb ? thumbOffsets : standardOffsets) {
        const nearby = target(n.w, n.h, n, t + dt);
        gap = Math.min(gap, Math.hypot(x - nearby.x, y - nearby.y) + 0.16 * p.r);
      }
    }
    const d = Math.min(gap, Math.hypot(x - n.x, y - n.y) + (1 - settle) * gap) / (p.r * (n.solo ? 1.65 : this.mode.radius) * (n.thumb ? 1.28 : 1));
    return Math.max(0, Math.min(1, (1 - d) / 0.65));
  }

  track(n, t) {
    n.quality = this.quality(n, t, n.px, n.py);
    if (n.w) {
      n.fingerX = n.px / n.w;
      n.fingerY = n.py / n.h;
    }
    if (!n.quality) n.outside ??= t;
    else {
      if (n.outside != null) n.recovered = true;
      n.outside = null;
      n.progress = Math.max(n.progress, Math.min(1, (t - n.time) / (n.end - n.time)));
    }
  }

  // Integrate the pointer stream on a fixed song-time grid, never on RAF.
  // Beyond a normal event gap, hold the last sample until motion resumes.
  integrate(n, t, x, y) {
    const start = Math.max(n.down, n.time) + 0.065;
    const until = Math.min(t, n.end);
    const span = Math.min(0.08, t - n.last);
    for (let at = start + n.count / 120; at < until; at = start + n.count / 120) {
      const f = span > 0 ? Math.max(0, 1 - (t - at) / span) : 0;
      const sample = this.quality(n, at, n.px + f * (x - n.px), n.py + f * (y - n.py));
      if (sample >= .5) n.lastOnPath = at;
      if (n.figure && n.accents.length) {
        const index=n.pulseIndex??0;
        if (at>=n.accents[index]) {
          n.pulseIndex=index+1;
          n.pulseSum=(n.pulseSum??0)+sample;
        }
      }
      n.total += sample;
      n.count++;
    }
    if (n.count) n.coverage = n.total / n.count;
  }

  move(id, t, x, y, threshold = 16) {
    const n = this.notes.find(a => !a.done && a.id === id);
    if (!n || t < n.last) return;
    if (longNote(n)) {
      this.integrate(n, t, x, y);
      if (n.thumb && !n.traced && Math.hypot(x - n.x, y - n.y) >= n.radius * .2) n.traced = true;
      n.px = x;
      n.py = y;
      this.track(n, t);
      if (n.finishDirection && t >= n.end - n.releaseWindow) {
        const p = target(n.w, n.h, n, n.end);
        // Only arm the outgoing stroke once the finger reaches the final bead.
        if (!n.stroke && Math.hypot(x - p.x, y - p.y) < threshold * 0.75) n.stroke = { x, y, t };
        if (n.stroke) this.slice(n, t, x, y, threshold, n.stroke);
      }
    } else this.slice(n, t, x, y, threshold, { x: n.x, y: n.y, t: n.down });
    n.last = t;
    n.px = x;
    n.py = y;
  }

  slice(n, t, x, y, threshold, start) {
    const dx = x - start.x,
      dy = y - start.y;
    const d = Math.hypot(dx, dy);
    if (d < threshold) return;
    n.angle = Math.atan2(dy, dx);
    const expected = directionAngle(n.finishDirection || n.direction);
    n.angleError = (Math.acos(Math.cos(n.angle - expected)) * 180) / Math.PI;
    if (!(n.angleError <= this.mode.degrees + eps)) return this.judge(n, t, 0, 'direction');
    // If starting away from center, the stroke must cross its perpendicular
    // plane inside the target. From center use the first threshold crossing.
    let crossing = threshold;
    if (n.w && !n.finishDirection) {
      const pad = target(n.w, n.h, n, n.time);
      const p =
        Math.hypot(start.x - pad.x, start.y - pad.y) > pad.r &&
        Math.hypot(start.x - n.contact.x, start.y - n.contact.y) < n.contact.r
          ? n.contact
          : pad;
      const cx = p.x - start.x,
        cy = p.y - start.y;
      const along = (cx * dx + cy * dy) / d;
      if (Math.abs(cx * dy - cy * dx) / d > p.r || along < -p.r) return this.judge(n, t, 0, 'outside');
      crossing = Math.max(crossing, along);
      if (d < crossing) return;
    }
    const prev = Math.hypot(n.px - start.x, n.py - start.y);
    const f = Math.min(1, Math.max(0, (crossing - prev) / (d - prev || 1)));
    n.crossing = n.last + (t - n.last) * f;
    n.offset = n.crossing - (n.finishDirection ? n.end : n.time);
    const angleScore = n.angleError <= this.mode.degrees * 0.55 ? 1 : 0.85;
    const grade =
      t - start.t <= 0.32 ? Math.min(angleScore, n.finishDirection ? this.timing(n.offset) : this.attack(n.offset)) : 0;
    if (n.finishDirection && grade) {
      n.sliced = true;
      this.finish(n, t, grade);
    } else this.judge(n, t, grade, 'timing');
  }

  finish(n, t, exit) {
    n.releaseTime = t;
    if (t - n.down < 0.4 * (n.end - n.time)) return this.judge(n, t, 0, 'early');
    if (!exit) return this.judge(n, t, 0, t < n.end ? 'early' : 'late');
    // A forgiving corridor should not turn a moving ribbon into a Hold.
    // Exempt stationary or tiny authored contours.
    if (assistedFlow(n) && !n.traced && n.w) {
      const start = target(n.w, n.h, n, n.time);
      for (const point of n.path) {
        const p = target(n.w, n.h, n, point.time);
        if (Math.hypot(p.x - start.x, p.y - start.y) > start.r * .5)
          return this.judge(n, t, 0, 'outside');
      }
    }
    // A thumb can slip off the luminous tip while the other hand strikes.
    // Look at the last good audio-time sample, independent of render cadence.
    const slip = assistedFlow(n) && !n.quality && n.coverage >= .75 && t - n.lastOnPath <= .15;
    if (n.coverage < (n.solo ? 0.5 : this.mode.coverage) || (!n.quality && !n.sliced && !slip))
      return this.judge(n, t, 0, 'outside');
    if (slip) exit = Math.min(exit, .6);
    const trace = n.coverage > 0.965 ? 1 : n.coverage;
    let value = 0.25 * this.attack(n.down - n.time) + 0.5 * trace + 0.25 * exit;
    if (n.figure && n.w) {
      const end=target(n.w,n.h,n,n.end);
      const close=Math.hypot(n.px-end.x,n.py-end.y)<end.r*.9;
      const accents=n.accents.length ? (n.pulseSum??0)/n.accents.length : trace;
      value=.2*this.attack(n.down-n.time)+.55*trace+.15*accents+.1*exit;
      if (n.figure==='fusion') {
        const start=target(n.w,n.h,n,n.time);
        n.joined=close && (start.x-n.px)*n.side>Math.abs(start.x-end.x)*.5;
        if (!n.joined) value=Math.min(.6,value);
        const partner=this.notes.find(a=>a!==n && a.figure==='fusion' && a.time===n.time);
        n.merged=!!(partner?.joined && n.joined && partner.value>0);
      }
      if(n.figure==='release') {
        n.launched=close && n.y-n.py>end.r*.6;
        if(!n.launched)value=Math.min(.6,value);
      }
    }
    this.judge(n, t, value);
  }

  release(id, t) {
    const n = this.notes.find(a => !a.done && a.id === id);
    if (!n) return;
    if (assistedFlow(n)) t = Math.min(t, n.end);
    const releaseLead = n.solo ? .30 : n.duet === 'pass' ? .18 : n.releaseWindow;
    const reconnect = n.thumb && t < n.end - releaseLead;
    if (!longNote(n) || (n.finishDirection && !reconnect)) return this.judge(n, t, 0, 'slice');
    this.integrate(n, t, n.px, n.py);
    this.track(n, t);
    if ((reconnect || ((n.solo || n.duet) && t < n.end - 0.3)) && n.detached == null) {
      n.detached = t;
      n.outside = t;
      n.id = Symbol('reconnect');
      n.last = t;
      return;
    }
    n.offset = t - n.end;
    // The sending thumb can lift just before the handoff or stay down.
    // The receiving thumb must still land independently on its own beat.
    const forgiving = (n.solo && t >= n.end - .3) || (n.duet === 'pass' && t >= n.end - .18);
    const grace = assistedFlow(n) && t >= n.end - n.releaseWindow ? .45 : 0;
    this.finish(n, t, forgiving ? 1 : this.timing(n.offset) || grace);
  }

  tick(t) {
    for (const n of this.notes) {
      if (n.done) continue;
      if (n.id == null) {
        if (t > n.expires + eps) this.judge(n, t, 0, 'miss');
      } else if (longNote(n)) {
        if (n.detached != null) {
          if (t > n.detached + 0.2) this.judge(n, t, 0, 'early');
          continue;
        }
        if ((assistedFlow(n) || n.solo || n.duet === 'pass') && t >= n.end) {
          this.release(n.id, n.end);
          continue;
        }
        this.track(n, t);
        if (t > n.end + n.releaseWindow + eps) this.judge(n, t, 0, 'late');
      } else if (t > n.down + 0.32 + eps) this.judge(n, t, 0, 'timing');
    }
  }
}

// Absolute song time, with the same visual calibration as the incoming orb.
export function cueState(n, t) {
  const remaining = n.time - t;
  const lead = Math.min(0.85, n.approach ?? 1.65);
  const fraction = Math.max(0, Math.min(1, remaining / lead));
  return {
    remaining,
    radius: 1.12 + 0.78 * fraction,
    perfect: Math.abs(remaining) <= (n.cueWindow ?? 0.055) + eps,
    alpha: Math.min(1, Math.max(0, (1 - fraction) * 6)),
  };
}
