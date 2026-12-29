// Freestyle uses the original buffer and transport. Only this branch processes the mix.
const clamp = (v, limit = 1) => Math.max(-limit, Math.min(limit, v));
export const neutral = () => ({ pan: 0, spread: 0, lift: 0, turn: 0, space: 0 });

export class Gestures {
  points = new Map();
  input(type, id, x, y, now) {
    const points = this.points;
    if (type === 'down') {
      if (points.size === 2) return;
      points.set(id, { x, y });
    } else {
      const p = points.get(id);
      if (!p) return;
      if (type === 'move') {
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
    const [a, b] = this.points.values();
    const g = neutral();
    if (!a) return g;
    if (!b) {
      g.pan = clamp((a.x - a.x0) * 2.5);
      g.lift = clamp((a.y0 - a.y) * 2.9);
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

export function freestyle(ctx, output) {
  const gestures = new Gestures(),
    bus = mixer(ctx, output);
  const view = neutral();
  let last = ctx.currentTime;
  const $ = id => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function input(type, e) {
    const v = Math.min(innerWidth, innerHeight);
    gestures.input(type, e.pointerId, e.clientX / v, e.clientY / v, ctx.currentTime);
    // Apply the touch immediately, even when the GPU misses a frame.
    bus.update(gestures.read(ctx.currentTime), Number($('soundDepth').value) / 100);
  }
  function frame() {
    const now = ctx.currentTime,
      raw = gestures.read(now);
    const alpha = 1 - Math.exp(-Math.max(0, now - last) / (gestures.points.size ? 0.045 : 0.135));
    last = now;
    for (const k in view) view[k] += (raw[k] - view[k]) * alpha;
    const depth = Number($('soundDepth').value) / 100;
    const motion = reduced ? 0 : Number($('motionDepth').value) / 100;
    if (gestures.points.size === 2) bus.update(raw, depth);
    if (gestures.points.size < 2 && Math.abs(view.turn) > Math.PI)
      view.turn = Math.atan2(Math.sin(view.turn), Math.cos(view.turn));
    const { pan, turn, lift, spread, space } = view;
    const amount = Math.max(Math.abs(pan), Math.abs(lift), spread, space);
    const points = Array.from(gestures.points.values());
    const pct = v => Math.round(v * depth * 100) + ' %';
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
      power: amount * motion,
      extra: 0,
      opening: spread * motion,
      roll: reduced ? 0 : motion * (-pan * 0.29 - turn),
      dive: reduced ? 0 : motion * lift,
      spread,
      space,
      pan,
      lift,
      motion,
    };
  }
  function reset() {
    gestures.points.clear();
    bus.update(neutral(), 0);
  }
  return { frame, input, bus, reset };
}
