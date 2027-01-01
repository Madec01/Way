// Freestyle uses the original buffer and transport. Only this branch processes the mix.
const clamp = (v, limit = 1) => Math.max(-limit, Math.min(limit, v));
export const neutral = () => ({ pan: 0, spread: 0, lift: 0, turn: 0, space: 0 });

export class Gestures {
  points = new Map();
  grab(id, kind) {
    const p = this.points.get(id);
    if (!p || !['tap', 'hold', 'flow'].includes(kind)) return;
    p.orb = { kind, x: p.x, y: p.y, angle: 0 };
  }
  input(type, id, x, y, now) {
    const points = this.points;
    if (type === 'down') {
      if (points.size === 2) return;
      points.set(id, { x, y });
    } else {
      const p = points.get(id);
      if (!p) return;
      if (type === 'move') {
        const orb = p.orb;
        if (orb && orb.kind !== 'flow') {
          const dx = x - orb.x,
            dy = y - orb.y;
          // Ignore finger jitter and crossing the centre of the virtual dial.
          if (Math.hypot(dx, dy) < 0.035) orb.last = null;
          else {
            const theta = Math.atan2(dy, dx);
            if (orb.last != null) {
              const d = theta - orb.last;
              const step = Math.atan2(Math.sin(d), Math.cos(d));
              if (Math.abs(step) < Math.PI / 2) orb.angle = clamp(orb.angle + step, Math.PI * 2);
            }
            orb.last = theta;
          }
        }
        Object.assign(p, { x, y });
        return;
      }
      points.delete(id);
    }
    // Changing the number of fingers defines a new neutral pose.
    for (const p of points.values()) Object.assign(p, { x0: p.x, y0: p.y });
    this.since = now;
    this.angle = 0;
    this.previous = null;
    if (points.size === 2) this.rotation();
  }
  rotation() {
    const [a, b] = this.points.values();
    if (Math.hypot(b.x - a.x, b.y - a.y) < 0.055) {
      this.previous = null;
      return this.angle;
    }
    const theta = Math.atan2(b.y - a.y, b.x - a.x);
    if (this.previous != null) {
      const d = theta - this.previous;
      this.angle += Math.atan2(Math.sin(d), Math.cos(d));
    }
    this.previous = theta;
    return this.angle;
  }
  read(t) {
    let [a, b] = this.points.values();
    // Keep a single ribbon in charge of the camera even if another pointer
    // touches first. Two ribbons still share their two-finger rotation.
    if (b?.orb?.kind === 'flow' && a.orb?.kind !== 'flow') [a, b] = [b, a];
    if (b?.orb?.kind === 'hold' && !['flow','hold'].includes(a.orb?.kind)) [a,b]=[b,a];
    const ribbon = ['flow','hold'].includes(a?.orb?.kind);
    if (ribbon && b?.orb?.kind !== a.orb.kind) b = null;
    const g = neutral();
    if (!a) return g;
    if (!b) {
      // x0/y0 are reset whenever a pointer arrives or leaves.
      g.pan = clamp((a.x - (ribbon ? a.orb.x : a.x0)) * 2.5);
      g.lift = clamp(((ribbon ? a.orb.y : a.y0) - a.y) * 2.9);
      if (a.orb) {
        const { angle, kind } = a.orb;
        const drag = clamp((a.x - a.orb.x) * (kind === 'hold' ? 7 : 3));
        g.turn = angle * 0.62 + drag * (kind === 'flow' ? 0.85 : 1.55);
        g.pan = clamp(g.pan + 0.38 * Math.sin(angle));
        g.spread = 0.32 * Math.min(1, Math.abs(angle) / Math.PI);
      }
      return g;
    }
    const distance = Math.hypot(a.x - b.x, a.y - b.y);
    const delta = distance - Math.hypot(a.x0 - b.x0, a.y0 - b.y0);
    g.spread = Math.max(0, clamp(delta * 2.15));
    g.turn = this.rotation();
    g.pan = 0.78 * Math.sin(g.turn);
    g.space = Math.max(0, clamp((t - this.since - 0.28) / 1.15)) * (1 - g.spread);
    return g;
  }
}

// M=(L+R)/2, S=(L-R)/2. At full spread output S and -S.
// Attenuate the far channel for balance without summing the two channels.
export function matrix(pan, spread) {
  const l = 1 - Math.max(0, pan) * 0.86,
    r = 1 + Math.min(0, pan) * 0.86;
  const cross = -spread * 0.5;
  return [l * (1 + cross), l * cross, r * cross, r * (1 + cross)];
}

let room;
function impulse(ctx) {
  if (room?.sampleRate === ctx.sampleRate) return room;
  room = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 1.6), ctx.sampleRate);
  let seed = 777;
  for (let ch = 0; ch < 2; ch++) {
    const data = room.getChannelData(ch);
    for (let i = Math.floor(ctx.sampleRate * 0.022); i < data.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      data[i] = (seed / 2147483648 - 1) * (1 - i / data.length) ** 3;
    }
  }
  return room;
}
export function mixer(ctx, output) {
  const input = ctx.createGain(),
    low = ctx.createBiquadFilter(),
    high = ctx.createBiquadFilter(),
    filter = ctx.createBiquadFilter();
  input.channelCount = 2;
  input.channelCountMode = 'explicit';
  low.type = 'lowshelf';
  low.frequency.value = 170;
  high.type = 'highshelf';
  high.frequency.value = 3000;
  filter.type = 'lowpass';
  filter.frequency.value = ctx.sampleRate * 0.5;
  filter.Q.value = -4;
  const dry = ctx.createGain(),
    wet = ctx.createGain(),
    reverb = ctx.createConvolver();
  reverb.buffer = impulse(ctx);
  wet.gain.value = 0;
  const split = ctx.createChannelSplitter(2),
    join = ctx.createChannelMerger(2);
  input.connect(low).connect(high).connect(filter);
  filter.connect(dry).connect(split);
  filter.connect(reverb).connect(wet).connect(split);
  const routes = matrix(0, 0).map((value, i) => {
    const node = ctx.createGain();
    node.gain.value = value;
    split.connect(node, i % 2);
    node.connect(join, 0, i >> 1);
    return node;
  });
  join.connect(output);
  const previous = new Map();
  function update(g, depth) {
    const set = (param, value) => {
      if (previous.get(param) === value) return;
      previous.set(param, value);
      param.setTargetAtTime(value, ctx.currentTime, 0.028);
    };
    matrix(g.pan * depth, g.spread * depth).forEach((value, i) => set(routes[i].gain, value));
    const up = Math.max(g.lift, 0) * depth,
      down = Math.max(-g.lift, 0) * depth;
    set(low.gain, down * 3);
    set(high.gain, up * 4);
    set(filter.frequency, ctx.sampleRate * 0.5 * Math.pow(660 / (ctx.sampleRate * 0.5), down));
    const echo = g.space * depth;
    set(wet.gain, echo * 0.37);
    set(dry.gain, (1 - 0.24 * echo) * 10 ** (-(up * 3 + down * 2) / 20));
  }
  return {
    input,
    update,
    close() {
      join.disconnect();
      input.disconnect();
      reverb.disconnect();
    },
  };
}

// Short musical accents modulate the same mix as a free swipe. They never
// schedule notes or affect judgement. The first instant of a drop stays dry.
export class Fusion {
  holds = new Map();
  constructor({ clock, fx = [] }) {
    this.clock = clock;
    this.drops = fx.filter(c => c.type === 'drop').map(c => c.time);
  }
  accent(note, paired, now) {
    if (note.kind === 'cut' || note.sliced) return;
    this.last = {
      at: now,
      pan: paired ? 0 : note.kind === 'tap' ? 0.22 * note.side : 0,
      spread: paired ? 0.44 : note.kind === 'flow' ? 0.35 : 0,
    };
  }
  apply(raw, now) {
    const a = this.last;
    if (a) {
      const k = Math.max(0, 1 - (now - a.at) / 0.28) ** 2;
      raw.pan = clamp(raw.pan + a.pan * k);
      raw.spread = Math.max(raw.spread, a.spread * k);
    }
    const t = this.clock();
    for (const [id, n] of this.holds) {
      if (n.done || t > n.end) this.holds.delete(id);
      else raw.space = Math.max(raw.space, 0.8 * Math.max(0, clamp((t - n.down) / 0.6)));
    }
    for (const drop of this.drops) {
      const dt = t - drop;
      if (dt < -1.35 || dt > 0.45) continue;
      if (dt < 0) raw.spread = Math.max(raw.spread, 0.38 * (1 + dt / 1.35));
      const weight = dt < 0 ? Math.min(1, -dt / 0.09) : Math.max(0, (dt - 0.08) / 0.37);
      for (const key of ['pan', 'spread', 'lift', 'space']) raw[key] *= weight;
    }
    return raw;
  }
}

export function freestyle(ctx, output, chart = null) {
  const fusion = chart ? new Fusion(chart) : null;
  function read(now) {
    const raw = gestures.read(now);
    return fusion ? fusion.apply(raw, now) : raw;
  }
  const gestures = new Gestures(),
    bus = fusion ? null : mixer(ctx, output);
  const view = neutral();
  let last = ctx.currentTime;
  const $ = id => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function input(type, e) {
    const v = Math.min(innerWidth, innerHeight);
    gestures.input(type, e.pointerId, e.clientX / v, e.clientY / v, ctx.currentTime);
    // Apply the touch immediately, even when the GPU misses a frame.
    if (type === 'up') fusion?.holds.delete(e.pointerId);
    bus?.update(read(ctx.currentTime), Number($('soundDepth').value) / 100);
  }
  function frame() {
    const now = ctx.currentTime,
      raw = read(now);
    const alpha = 1 - Math.exp(-Math.max(0, now - last) / (gestures.points.size ? 0.045 : 0.135));
    last = now;
    for (const k in view) view[k] += (raw[k] - view[k]) * alpha;
    const depth = Number($('soundDepth').value) / 100;
    const motion = reduced ? 0 : Number($('motionDepth').value) / 100;
    if (gestures.points.size === 2) bus?.update(raw, depth);
    if (!fusion && gestures.points.size < 2 && Math.abs(view.turn) > Math.PI)
      view.turn = Math.atan2(Math.sin(view.turn), Math.cos(view.turn));
    const { pan, turn, lift, spread, space } = view;
    const amount = Math.max(Math.abs(pan), Math.abs(lift), spread, space);
    const contacts = Array.from(gestures.points.values());
    // Don't draw a two-finger lightning bridge across a one-thumb ribbon.
    const points = fusion && contacts.length === 2 && contacts.some(p => ['flow','hold'].includes(p.orb?.kind))
      ? contacts.filter(p => ['flow','hold'].includes(p.orb?.kind))
      : contacts;
    const pct = v => Math.round(v * depth * 100) + ' %';
    if (!fusion)
      $('hint').textContent =
        points.length === 2
          ? Math.abs(turn) > 0.15
            ? 'Rotation · ' +
              Math.round((turn * 180) / Math.PI) +
              '°' +
              (spread > 0.06 ? '  /  Centre retiré · ' + pct(spread) : '')
            : spread > 0.06
              ? 'Centre retiré · ' + pct(spread)
              : 'Réverbération · ' + pct(space)
          : points.length
            ? Math.abs(lift) > Math.abs(pan)
              ? (lift > 0 ? 'Aigus · ' : 'Filtre grave · ') + pct(Math.abs(lift))
              : (pan < 0 ? 'Gauche · ' : 'Droite · ') + pct(Math.abs(pan))
            : 'Glisse pour mixer  ·  Écarte deux doigts pour ouvrir le son';
    return {
      points,
      fusion: !!fusion,
      power: amount * motion,
      extra: 0,
      opening: spread * motion,
      roll: motion * (fusion ? clamp(-pan * 0.16 - turn, Math.PI * 2) : -pan * 0.29 - turn),
      dive: motion * lift * (fusion ? 0.52 : 1),
      spread,
      space,
      pan,
      lift,
      motion,
    };
  }
  function reset() {
    gestures.points.clear();
    fusion?.holds.clear();
    bus?.update(neutral(), 0);
  }
  return {
    frame,
    input,
    bus,
    reset,
    grab(id, n) {
      gestures.grab(id, n.kind);
      if (n.kind === 'hold') fusion.holds.set(id, n);
    },
    accent(n, paired) {
      fusion.accent(n, paired, ctx.currentTime);
    },
  };
}
