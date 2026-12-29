// One periodic mesh per world. Local z is relative to each object's centre,
// so whole objects recycle behind the camera without tearing at the horizon.
const TAU = Math.PI * 2;
export const worlds = {
  desert3: { id: 4, colors: ['#ff8842', '#ffdc74'], speed: 12 },
  attraction2: { id: 5, colors: ['#ac8aff', '#ffe3b5'], speed: 11 },
  evi6: { id: 6, colors: ['#ff453d', '#ffcd88'], speed: 14 },
  zen: { id: 7, colors: ['#46ffce', '#9baaff'], speed: 7 },
  boss1: { id: 0, colors: ['#22eaff', '#ff285b'], speed: 13 },
  boss3: { id: 1, colors: ['#ff4a19', '#ffbd4b'], speed: 10 },
  mywork: { id: 2, colors: ['#18ffe1', '#5aafff'], speed: 9 },
  28012022: { id: 3, colors: ['#a477ff', '#58eaff'], speed: 15 },
};
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};

// Evaluate on the song clock. A seek or a missed frame never changes the route.
export function flight(t, beats, fx, world) {
  let open = 0,
    thrust = 0,
    burst = 0;
  // Every 16 measures, reveal the landscape for the second half of a phrase.
  for (let i = 48; i < (beats?.length ?? 0); i += 64) {
    const start = beats[i],
      end = beats[i + 12] ?? start + 5;
    open = Math.max(open, 0.83 * ease((t - start) / 1.6) * ease((end - t) / 1.5));
  }
  for (const cue of fx) {
    if (cue.time > t) break;
    if (cue.type !== 'drop') continue;
    const age = t - cue.time;
    open = Math.max(open, ease(age / 0.65) * ease((9 - age) / 3));
    burst = Math.max(burst, ease(age / 0.4) * ease((3.5 - age) / 3));
    thrust += 17 * (1 - Math.exp(-age * 0.85));
  }
  return { open, burst, distance: t * world.speed + thrust };
}

export function meshFor(id) {
  let seed = 12019 + id,
    origin = 0,
    tag = 0;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const out = [];
  function tri(a, b, c, k = 0, light = 1) {
    for (const p of [a, b, c]) out.push(...p, origin, k, light, tag);
  }
  function quad(a, b, c, d, k, l) {
    tri(a, b, c, k, l);
    tri(a, c, d, k, l);
  }
  // Bevelled segmented ribs with an inset luminous strip.
  function rib(a, b, w, depth, k) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const point = (p, u, z) => [p[0] + ((a[1] - b[1]) * u) / len, p[1] + ((b[0] - a[0]) * u) / len, z];
    const strip = (u, v, z, h, m, l) => quad(point(a, u, z), point(b, u, z), point(b, v, h), point(a, v, h), m, l);
    strip(-w, w, 0, 0, 0, 0.4);
    strip(-w, -w, 0, depth, 0, 0.78);
    strip(w, w, 0, depth, 0, 0.28);
    strip(-w, -w * 0.7, -0.01, -0.01, 0, 1.3);
    strip(-w * 0.54, -w * 0.07, -0.02, -0.02, k, 1);
    strip(w * 0.75, w, -0.02, -0.02, k, 0.4);
  }
  function rock(x, y, r, h, hot) {
    const sides = 6,
      top = [x + (random() - 0.5) * r, y + h, 0],
      base = [x, y - h * 0.85, 0];
    const points = Array.from({ length: sides }, (_, j) => {
      const a = (j * TAU) / sides,
        size = r * (0.78 + random() * 0.4);
      return [x + Math.cos(a) * size, y + random() * h * 0.35, Math.sin(a) * size];
    });
    for (let j = 0; j < sides; j++) {
      const a = points[j],
        b = points[(j + 1) % sides];
      tri(a, b, top, hot ? 4 : 0, 0.22 + random() * 0.8);
      tri(a, b, base, 0, 0.16 + random() * 0.48);
      if (random() < 0.39) {
        const sliver = a.map((v, i) => v * 0.94 + b[i] * 0.06);
        tri(a, sliver, top, hot ? 1 : 2, 0.8);
      }
    }
  }
  for (const side of [-1, 1]) {
    if (id === 4) {
      // Long wind-sculpted ridges, with a bright line on the crest.
      const ridge = (i, k) => {
        const a = (i * TAU) / 96;
        const x = 6 + k * 4 + 1.3 * Math.sin(a * 3 + k);
        return [
          side * x,
          -2.5 + k * (0.48 + 0.38 * Math.cos(2 * a + k * 0.92 + side)) + 1.8 * Math.sin(3 * a + k * 0.72 + side),
        ];
      };
      for (let i = 0; i < 96; i++) {
        origin = i * 1.5;
        for (let k = 0; k < 11; k++) {
          const a = [...ridge(i, k), 0],
            b = [...ridge(i + 1, k), 1.5],
            c = [...ridge(i + 1, k + 1), 1.5],
            d = [...ridge(i, k + 1), 0];
          quad(a, b, c, d, 5, 0.65 + 0.34 * Math.cos(k));
          if (k % 3 === 0) quad(a, b, [b[0], b[1] + 0.065, 1.5], [a[0], a[1] + 0.065, 0], 2, 0.7);
        }
      }
      tag = side;
      for (let i = 0; i < 18; i++) {
        origin = i * 8;
        const x = side * (5 + random() * 3);
        rib([x, -3], [x + side * 2, 2 + random() * 6], 0.23, 0.7, 1);
      }
    } else if (id === 5) {
      // Two intertwined chains of broken elliptical arcs.
      tag = side;
      for (let i = 0; i < 32; i++) {
        origin = i * 4.5;
        const point = k => {
          const a = (TAU * k) / 28;
          return [side * 6.6 * Math.cos(a), side * 4.55 * Math.sin(a)];
        };
        for (let j = -5; j < 6; j++) rib(point(j), point(j + 1), j === 0 ? 0.27 : 0.09, 0.32, i % 3 === 0 ? 2 : 1);
      }
    } else if (id === 6) {
      // A nave of paired pillars and pointed arches.
      tag = side;
      for (let i = 0; i < 24; i++) {
        origin = i * 6;
        const x = 4.8 + 0.65 * Math.sin((i * Math.PI) / 6);
        for (let k = 0; k < 4; k++) {
          const u = side * (x + k * 0.6);
          rib([u, -3], [u, 3 + k * 1.3], 0.22, 0.72, k === 0 ? 2 : 1);
        }
        rib([x * side, 3], [side * 2.7, 5.6], 0.26, 0.5, 1);
        rib([side * 2.7, 5.6], [0, 7.2], 0.16, 0.5, 2);
      }
    } else if (id === 7) {
      // Floating islands with layers of luminous leaves.
      for (let i = 0; i < 52; i++) {
        origin = random() * 144;
        rock(side * (8 + random() * 20), random() * 13 - 5, 1 + random() * 2, 0.45 + random() * 1.3, false);
      }
      tag = side;
      for (let i = 0; i < 48; i++) {
        origin = i * 3;
        const a = (i * TAU) / 12;
        const point = (k, w) => [
          side * (3.4 + 6 * k + Math.sin(a)),
          -2.6 + (4 + 3 * Math.cos(a)) * k + w * Math.sin(k * Math.PI),
          k * 3,
        ];
        for (let j = 0; j < 8; j++) {
          const f = j / 8,
            g = (j + 1) / 8;
          quad(point(f, -0.68), point(f, 0.68), point(g, 0.68), point(g, -0.68), 5, 0.72);
          quad(point(f, -0.045), point(f, 0.045), point(g, 0.045), point(g, -0.045), (i % 2) + 1, 0.9);
        }
      }
    } else if (id === 0) {
      for (let i = 0; i < 96; i++) {
        origin = i * 1.5;
        const x = side * (8 + random() * 22),
          w = 1 + random() * 3,
          h = 2 + random() * 21;
        quad([x, -3, 0], [x + w, -3, 0], [x + w, h, 0], [x, h, 0], 3, 0.85);
        quad([x, -3, 0], [x, -3, w], [x, h, w], [x, h, 0], 3, 0.55);
        quad([x + w, -3, 0], [x + w, -3, w], [x + w, h, w], [x + w, h, 0], 3, 0.42);
        quad([x, h - 0.14, -0.02], [x + w, h - 0.14, -0.02], [x + w, h, -0.02], [x, h, -0.02], 2, 0.93);
      }
      tag = side;
      for (let i = 0; i < 24; i++) {
        origin = i * 6;
        const pts = [
          [5, -2.5],
          [6, 0.2],
          [3.5, 3.8],
          [0.01, 3.8],
        ].map(([x, y]) => [x * side, y]);
        for (let j = 0; j < 3; j++) rib(pts[j], pts[j + 1], 0.26, 0.62, j === 2 ? 2 : 1);
        rib([5.42 * side, -0.55], [5.98 * side, 0.1], 0.42, 1.4, 2);
      }
    } else if (id === 1) {
      for (let i = 0; i < 115; i++) {
        origin = (i * 144) / 115;
        const x = 6 + random() * 26;
        rock(side * x, -2.8, Math.min(x - 3, 1 + random() * 6), 3 + random() * x * 0.78, true);
      }
      tag = side;
      for (let i = 0; i < 46; i++) {
        origin = (i * 144) / 46;
        rock(side * (3.7 + random() * 3.5), -2.7, 0.45 + random(), 1.2 + random() * 4.1, true);
      }
    } else if (id === 2) {
      tag = side;
      for (let i = 0; i < 180; i++) {
        origin = i * 0.8;
        // A rolling pair of translucent-looking fans, animated in vertex space.
        for (let j = 0; j < 12; j++) {
          const point = (k, z) => [side * (2.3 + k * 0.8), -2.18 + k * 0.23, z];
          quad(point(j, 0), point(j + 1, 0), point(j + 1, 0.81), point(j, 0.81), 5, 0.45 + j * 0.035);
          quad(point(j, -0.01), point(j + 1, -0.01), point(j + 1, 0.027), point(j, 0.027), 1, 0.74);
          if (j % 3 === 0) quad(point(j, 0), point(j + 0.064, 0), point(j + 0.064, 0.81), point(j, 0.81), 2, 0.86);
        }
      }
    } else {
      for (let i = 0; i < 148; i++) {
        origin = random() * 144;
        const r = 0.18 + random() ** 3 * 2.7;
        rock(side * (5 + r + random() * 22), random() * 30 - 14, r, r * (0.5 + random()), false);
      }
      tag = side;
      for (let i = 0; i < 12; i++) {
        origin = i * 12;
        for (let j = 0; j < 24; j++) {
          const point = k => {
            const a = (k / 24 - 0.5) * Math.PI;
            return [side * 6.4 * Math.cos(a), 6.4 * Math.sin(a)];
          };
          if (j % 6 !== 0) rib(point(j), point(j + 0.97), 0.12, 0.24, j % 6 === 1 ? 2 : 1);
        }
      }
    }
    tag = 0;
  }
  // The buried temple rises after the sandstorm. Separate tag keeps
  // its masonry out of the moving dunes and the gesture layer.
  if (id === 4) {
    for (const side of [-1, 1]) {
      tag = side * 2;
      for (let i = 0; i < 12; i++) {
        origin = i * 12;
        const x = side * 5.8;
        rib([x, -4], [x, 6], 0.72, 1.7, 2);
        for (let j = 0; j < 3; j++) {
          const y = 5.1 + j * 0.55;
          rib([side * (4.4 - j * 0.42), y], [side * 7.2, y], 0.24, 2, 1);
        }
        if (i % 3 !== 1) rib([x, 6.6], [0, 6.6], 0.45, 1.3, 2);
      }
    }
  }
  // Fragments drift apart at the drop and reform around the flight path.
  tag = 3;
  for (let i = 0; i < 380; i++) {
    origin = random() * 144;
    const a = TAU * random(),
      r = 2.8 + random() * 12,
      x = r * Math.cos(a),
      y = r * Math.sin(a),
      s = 0.012 + random() * 0.052;
    tri([x - s, y, 0], [x + s, y, 0], [x, y + s * 2, 0.24 + random() * 0.9], i % 3 === 0 ? 2 : 1, 1);
  }
  return new Float32Array(out);
}

// Interpolate the actual beat grid, including tempo changes. No accumulated camera state.
function beatPosition(t, beats) {
  if (!beats?.length) return t * 2;
  let lo = 0,
    hi = beats.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (beats[mid] <= t) lo = mid + 1;
    else hi = mid;
  }
  const i = Math.max(0, lo - 1);
  const span = (beats[i + 1] ?? beats[i] + 0.5) - beats[i];
  return i + (t - beats[i]) / Math.max(0.1, span);
}

const styles = [
  { bank: 0.48, twist: 1.05, sky: [1, 0.32, 0.13], rim: [0.88, 0.2, 1] },
  { bank: -0.57, twist: -0.65, sky: [0.96, 0.14, 0.53], rim: [0.36, 0.63, 1] },
  { bank: 0.38, twist: 0.76, sky: [0.39, 0.45, 1], rim: [1, 0.68, 0.33] },
  { bank: -0.68, twist: -1.38, sky: [0.12, 0.96, 0.8], rim: [1, 0.34, 0.64] },
  { bank: 0.34, twist: 0.54, sky: [1, 0.34, 0.19], rim: [1, 0.85, 0.39] },
  { bank: -0.64, twist: -1.19, sky: [0.56, 0.23, 1], rim: [1, 0.79, 0.51] },
  { bank: 0.55, twist: 0.89, sky: [1, 0.15, 0.28], rim: [1, 0.71, 0.3] },
  { bank: -0.32, twist: 0.44, sky: [0.07, 0.92, 0.72], rim: [0.71, 0.66, 1] },
];

export function choreography(t, beats, fx, track, mode = 'immersive') {
  const id = worlds[track]?.id ?? 0;
  const style = styles[id];
  const strength = mode === 'off' || mode === 'stable' ? 0 : mode === 'soft' ? 0.2 : 1;
  const b = beatPosition(t, beats);
  const phase = (TAU * b) / 16;
  const fade = ease(t / 2) * strength;
  let rise = 0,
    spin = 0,
    flare = 0,
    until = -Infinity,
    sign = Math.sign(style.bank);
  for (const cue of fx) {
    if (cue.time > t) break;
    const age = t - cue.time;
    if (cue.type === 'rise' && cue.end > cue.time) {
      rise = Math.max(rise, ease(age / 0.75) * ease((cue.end + 0.9 - t) / 0.9));
    }
    if (cue.type !== 'drop') continue;
    flare = Math.max(flare, ease(age / 0.65) * ease((8 - age) / 3));
    // Adjacent drops share a roll. Complete it before returning to regular banking.
    if (cue.time < until) continue;
    const start = beatPosition(cue.time, beats);
    const count = Math.max(12, Math.ceil(beatPosition(cue.time + 4.8, beats) - start));
    const finish = beats[Math.ceil(start + count)] ?? cue.time + count * 0.5;
    const duration = Math.max(4.8, finish - cue.time);
    until = cue.time + duration;
    if (age < duration && strength === 1 && cue.time >= 2) spin = sign * TAU * ease(age / duration);
    sign *= -1;
  }
  const swell = 0.5 - 0.5 * Math.cos(phase);
  const swing = Math.sin(phase) * 0.72 + 0.35 * Math.sin(phase * 0.5);
  return {
    bank: fade * style.bank * swing,
    spin,
    dive: fade * (0.46 * Math.sin(phase * 0.75) + 0.33 * rise - 0.28 * flare),
    opening: fade * Math.min(0.86, 0.43 * swell ** 2 + 0.32 * rise + 0.25 * flare),
    twist: fade * style.twist * Math.sin(phase * 0.5) * (0.6 + 0.4 * swell),
    tint:
      (mode === 'stable' ? ease(t / 2) : fade) *
      clamp((0.5 - 0.5 * Math.cos(phase * 0.5)) * 0.78 + 0.35 * rise + 0.7 * flare),
    palette: [style.sky, style.rim],
  };
}

// Anchor each transition in the actual beat map. Cache only the four boundaries.
const routes = new WeakMap();
export function passage(t, beats, fx) {
  if (!beats?.length) return 0;
  let route = routes.get(beats);
  if (!route || route.fx !== fx) {
    const at = f => beats[Math.floor((beats.length - 1) * f)];
    const peak = fx.find(e => e.type === 'drop' && e.time >= at(0.53) && e.time <= at(0.82))?.time ?? at(0.68);
    const times = [at(0.18), at(0.37), peak, at(0.91)];
    route = { fx, times };
    routes.set(beats, route);
  }
  let phase = 0;
  for (const time of route.times) phase += ease((t - time + 3) / 4);
  return phase;
}
