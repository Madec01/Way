import * as T from './three.js';

// A painted architectural kit. Bake the highlights, shadows and rim into indexed
// vertex colours, so each rigid block of the city costs a single draw call.
const { sin, cos, PI } = Math;
const ink = 0x071822,
  night = 0x0c2834,
  tile = 0x10414b,
  jade = 0x3a8b8c;
const lacquer = 0x84291f,
  red = 0xd44221,
  gold = 0xe89f4c,
  lamp = 0xffdb8c,
  ember = 0xff581a;
const color = new T.Color();
const white = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, color: 0xd7dce5 });
function build() {
  const p = [],
    c = [],
    index = [];
  function pt(xyz, hex, k = 1) {
    p.push(...xyz);
    color.set(hex);
    c.push(color.r * k, color.g * k, color.b * k);
  }
  function face(a, b, d, e, h, k = 1, l = h) {
    const i = p.length / 3;
    pt(a, h, k);
    pt(b, h, k);
    pt(d, l, k);
    pt(e, l, k);
    index.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  // Side-lit timbers and panels, viewed from the left and above.
  function beam(x, y, z, w, h, d, hue, top = hue) {
    const a = x - w / 2,
      b = x + w / 2,
      t = y + h / 2,
      r = y - h / 2,
      f = z + d / 2,
      u = z - d / 2;
    face([a, r, f], [b, r, f], [b, t, f], [a, t, f], hue, 1, top);
    if (!d) return;
    face([a, r, u], [a, r, f], [a, t, f], [a, t, u], hue, 0.49, top);
    face([b, r, u], [b, r, f], [b, t, f], [b, t, u], hue, 0.68, top);
    face([a, t, u], [b, t, u], [b, t, f], [a, t, f], top, 1.36);
  }
  function cord(x, y, z, a, b, f, r, hue) {
    const d = r / Math.hypot(a - x, b - y),
      dx = (b - y) * d,
      dy = (x - a) * d;
    face([x + dx, y + dy, z], [x - dx, y - dy, z], [a - dx, b - dy, f], [a + dx, b + dy, f], hue);
  }
  function ring(x, y, z, r, d, hue, n = 40) {
    for (let j = 0; j < n; j++) {
      const v = (j * PI * 2) / n,
        u = ((j + 1) * PI * 2) / n;
      const a = (t, s) => [x + s * cos(t), y + s * sin(t), z];
      face(a(v, r), a(u, r), a(u, r - d), a(v, r - d), hue);
    }
  }
  function vase(x, y, z, r, h, hue, edge, n = 10) {
    for (let j = 0; j < n; j++) {
      const v = (j * PI * 2) / n,
        u = ((j + 1) * PI * 2) / n;
      const a = (t, s, b) => [x + r * cos(t) * s, y + h * b, z + r * sin(t) * s];
      const k = 0.68 + 0.32 * sin(v + 0.4);
      face(a(v, 0.65, -0.5), a(u, 0.65, -0.5), a(u, 1, -0.27), a(v, 1, -0.27), edge, k, hue);
      face(a(v, 1, -0.27), a(u, 1, -0.27), a(u, 1, 0.27), a(v, 1, 0.27), hue, k);
      face(a(v, 1, 0.27), a(u, 1, 0.27), a(u, 0.65, 0.5), a(v, 0.65, 0.5), hue, k, edge);
    }
  }
  function lantern(x, y, z, s = 1) {
    vase(x, y, z, 0.155 * s, 0.44 * s, 0xffbb46, ember, 8);
    for (const k of [-1, 1]) {
      beam(x, y + 0.23 * k * s, z + 0.124 * s, 0.206 * s, 0.055 * s, 0, ink);
      beam(x, y + 0.127 * k * s, z + 0.156 * s, 0.24 * s, 0.014 * s, 0, 0xcc5426);
    }
    beam(x, y - 0.35 * s, z, 0.036 * s, 0.2 * s, 0, red, gold);
    beam(x, y, z + 0.156 * s, 0.035 * s, 0.15 * s, 0, 0xfff2be);
  }
  // Hip roof. The corner flare accelerates at the ends. Tile seams follow
  // the profile of the curved pitched surface, including its outer return.
  function roof(x, y, z, w, rise, depth, rich = false) {
    const half = w / 2;
    const pt = (u, v, h = 0) => [
      x + u * half * (0.54 + 0.46 * v),
      y + rise * (Math.max(0, 1 - v) ** 1.72 + 0.32 * u ** 6 * v ** 2) + h,
      z + depth * v,
    ];
    const N = rich ? 24 : 12;
    for (let i = 0; i < N; i++) {
      const a = (i * 2) / N - 1,
        b = ((i + 1) * 2) / N - 1;
      for (let j = 0; j < 3; j++) {
        const q = j / 3,
          r = q + 1 / 3;
        face(pt(a, q), pt(b, q), pt(b, r), pt(a, r), tile, 0.8 + (i % 2) * 0.15, night);
        if (rich) face(pt(a, q, 0.011), pt(a + 0.007, q, 0.011), pt(a + 0.007, r, 0.011), pt(a, r, 0.011), jade, 0.48);
      }
      face(pt(a, 1, -0.135), pt(b, 1, -0.135), pt(b, 1), pt(a, 1), ink);
      face(pt(a, 1.002, -0.032), pt(b, 1.002, -0.032), pt(b, 1.002), pt(a, 1.002), rich ? gold : jade);
      if (i === 0 || i === N - 1) {
        const k = i === 0 ? a : b;
        face(pt(k, 0), pt(k, 1), pt(k, 1, -0.135), pt(k, 0, -0.135), night);
      }
      if (rich) beam(...pt(a, 1.005, -0.102), 0.046, 0.046, 0.027, gold);
    }
    beam(x, y + rise, z, half * 1.21, 0.09, 0.11, night, jade);
    for (const sign of [-1, 1]) {
      const a = x + sign * 0.59 * half;
      beam(a, y + rise + 0.077, z, 0.055, 0.16, 0.08, rich ? gold : jade);
      cord(x + 0.86 * half * sign, y - 0.19, z + depth - 0.05, x + sign * half, y + 0.28 * rise, z + depth - 0.05, 0.04, rich ? red : tile);
    }
  }
  function windows(x, y, z, w, h, bays, burning) {
    beam(x, y, z, w, h, 0.14, ink, night);
    const d = w / bays;
    for (let i = 0; i < bays; i++) {
      const mid = x - w / 2 + (i + 0.5) * d;
      const lit = burning || i % 3 === 0;
      beam(mid, y, z + 0.085, d * 0.76, h * 0.76, 0, lit ? (burning ? ember : red) : tile, lit ? (burning ? lamp : gold) : jade);
      for (let j = -1; j <= 1; j++) beam(mid + d * j * 0.205, y, z + 0.1, 0.023, h * 0.77, 0, ink);
    }
    for (const k of [-1, 1]) beam(x, y + h * 0.16 * k, z + 0.115, w, 0.032, 0.01, ink);
  }
  function house(x, y, z, w, stories, rich = false) {
    const r = w * 0.7;
    beam(x, y - 2, z, r, 4, 0.55, ink, night);
    for (let i = 0; i < stories; i++) {
      const level = y + i * 1.03,
        scale = 1 - i * 0.083,
        span = r * scale;
      windows(x, level + 0.31, z + 0.3, span, 0.79, rich ? 6 : 4, rich);
      for (const sign of [-1, 1]) {
        const side = x + sign * span * 0.486;
        beam(side, level + 0.33, z + 0.47, 0.102, 0.88, 0.17, rich ? lacquer : ink, rich ? red : tile);
        cord(side, level + 0.36, z + 0.51, side + sign * 0.35, level + 0.74, z + 0.51, 0.05, rich ? red : tile);
        if (rich) {
          beam(side, level + 0.585, z + 0.622, 0.145, 0.042, 0.05, gold);
          lantern(side + sign * 0.285, level + 0.28, z + 0.65, 0.87);
        }
      }
      beam(x, level + 0.688, z + 0.54, span + 0.43, 0.132, 0.25, rich ? lacquer : ink);
      beam(x, level + 0.62, z + 0.69, span + 0.48, 0.028, 0.095, rich ? gold : jade);
      roof(x, level + 0.86, z, w * scale, 0.62, 0.88, rich);
    }
    const peak = y + stories * 1.03 + 0.38;
    beam(x, peak + 0.39, z, 0.056, 0.94, 0.056, ink);
    for (let i = 0; i < 4; i++) beam(x, peak + 0.12 + i * 0.116, z, 0.3 - 0.042 * i, 0.055, 0.09, night, rich ? gold : jade);
    beam(x, peak + 0.88, z, 0.07, 0.07, 0.06, rich ? gold : ember);
  }
  function mesh(tint = 0, fog = 0) {
    if (fog) {
      color.set(tint);
      for (let i = 0; i < c.length; i += 3) {
        const mix = fog * T.MathUtils.clamp(1.5 - 0.4 * p[i + 1], 0.25, 1.6);
        c[i] += (color.r - c[i]) * mix;
        c[i + 1] += (color.g - c[i + 1]) * mix;
        c[i + 2] += (color.b - c[i + 2]) * mix;
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    g.setIndex(index);
    return new T.Mesh(g, white);
  }
  return { beam, face, cord, vase, lantern, ring, roof, windows, house, mesh };
}

function skyline() {
  const b = build();
  for (let i = 0; i < 4; i++) {
    const x = i * 6 - 9;
    b.house(x, -2, i % 2, 4.6, [4, 2, 3, 2][i]);
    b.beam(x + 1.42, 1.1, -0.6, 0.031, 2.6, 0.06, night);
    b.beam(x + 1.42, 2.43, -0.6, 0.078, 0.056, 0.07, ember);
    b.beam(x + 3, -0.15, 1.1, 6.1, 0.15, 0.24, night, jade);
    b.cord(x, 0.06, 1.1, x + 6, 0.06, 1.1, 0.028, tile);
    for (let j = 0; j < 16; j++) b.beam(x + j * 0.375, -0.02, 1.1, 0.034, 0.27, 0.06, night);
  }
  return b.mesh(0x5cb5b6, 0.31);
}

function roofs() {
  const b = build();
  b.house(-8, -2.52, -0.64, 5.9, 3);
  b.house(1, -2.1, -1, 5.8, 2);
  b.house(7, -2.69, 0, 6.7, 3);
  for (let i = 0; i < 4; i++) b.house(-9 + i * 6, -1.85, 0.78, 7.5, 1);
  return b.mesh(0x227886, 0.085);
}

function market() {
  const b = build();
  for (let i = 0; i < 4; i++) {
    const x = i * 6 - 9,
      y = [0.34, -0.2, 0.78, -0.52][i];
    b.house(x, y - 1.1, -0.5, 5.56, i % 2 ? 2 : 3, true);
    b.beam(x + 3, -0.8, -0.8, 1.8, 3.5, 0.4, night);
    b.windows(x + 3, 0.83, -0.5, 1.94, 0.86, 3, true);
    b.roof(x + 3, 1.34, -0.61, 3, 0.45, 0.8);
    b.beam(x + 1.12, y + 0.07, 0.49, 0.42, 1.52, 0.13, lacquer, red);
    for (const d of [-1, 1]) {
      b.beam(x + 1.12, y + 0.07 + d * 0.747, 0.5, 0.52, 0.08, 0.17, gold);
      b.ring(x + 1.12, y + 0.07 + d * 0.35, 0.57, 0.111, 0.022, lamp, 8);
    }
    b.cord(x + 1.12, y - 0.074, 0.58, x + 1.12, y + 0.214, 0.58, 0.025, lamp);
    b.beam(x - 1, 1.41, 0.74, 0.09, 3.62, 0.1, ink);
    b.beam(x - 1, 3.2, 0.74, 0.144, 0.1, 0.12, gold);
    const sag = t => 3.12 - 3.16 * t * (1 - t);
    for (let j = 0; j < 10; j++) {
      const v = j / 10,
        u = (j + 1) / 10,
        px = x - 1 + 6 * v;
      b.cord(px, sag(v), 0.74, px + 0.6, sag(u), 0.74, 0.018, ink);
      const h = j % 2 ? 0.135 : 0.32;
      b.beam(px, sag(v) - h / 2, 0.74, 0.017, h, 0, ink);
      b.lantern(px, sag(v) - h - 0.216, 0.74, j % 2 ? 0.73 : 1.17);
    }
  }
  return b.mesh();
}

function bridge() {
  const b = build();
  for (const x of [-12, 0]) {
    for (const sign of [-1, 1]) {
      const a = x + sign * 0.22;
      b.beam(a, 1.23, 0, 0.2, 5, 0.24, lacquer, red);
      b.beam(a + 0.07, 1.23, 0.13, 0.034, 5, 0, gold);
      b.beam(a, 2.7, 0.04, 0.3, 0.2, 0.32, ink, gold);
      b.beam(a, 3.43, 0.04, 0.34, 0.26, 0.32, ink, gold);
      b.lantern(x + sign * 0.59, 2.98, 0.12);
      b.cord(x + sign * 0.22, 1.42, 0, x + sign * 1.45, 0, 0, 0.078, lacquer);
    }
    b.beam(x, 3.31, 0, 1.45, 0.17, 0.28, red);
    b.roof(x, 3.7, -0.16, 1.92, 0.37, 0.46, true);
    const sag = t => 3.38 - 8.72 * t * (1 - t);
    for (let j = 0; j < 18; j++) {
      const u = j / 18,
        v = (j + 1) / 18,
        a = x + 12 * u,
        c = x + 12 * v;
      for (const k of [0, 0.14]) {
        b.cord(a, sag(u) - k, -0.16, c, sag(v) - k, -0.16, 0.045, k ? red : ink);
        b.cord(a, sag(u) - k + 0.034, -0.14, c, sag(v) - k + 0.034, -0.14, 0.012, k ? gold : jade);
      }
      b.beam(a, sag(u) / 2, -0.18, 0.026, sag(u), 0.033, night);
      b.beam(a, sag(u) - 0.07, -0.108, 0.102, 0.234, 0.065, ink, gold);
      b.beam(a, 0.52, -0.11, 0.083, 0.08, 0.05, lamp);
    }
    b.beam(x + 6, 0.43, 0, 12, 0.066, 0.09, lacquer, red);
  }
  return b.mesh();
}

function sanctuary() {
  const b = build();
  for (const k of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = k * (4.62 + i * 4.4);
      b.house(x, -1, -1, 5.86, i === 1 ? 4 : 3, true);
    }
    const x = k * 2.29;
    b.beam(x, 1.44, 0, 0.48, 5, 0.54, lacquer, red);
    b.beam(x + 0.112, 1.44, 0.28, 0.06, 5, 0, 0xf37526);
    for (const h of [0.45, 3.12, 3.72]) {
      b.beam(x, h, 0.0, 0.62, 0.24, 0.67, ink, tile);
      for (const n of [-1, 1]) b.beam(x, h + n * 0.127, 0.0, 0.66, 0.044, 0.7, gold);
      b.ring(x, h, 0.35, 0.082, 0.032, lamp, 8);
    }
    for (let j = 0; j < 3; j++) b.beam(x, 3.45 + 0.14 * j, 0.1, 0.91 + j * 0.3, 0.105, 0.52, j % 2 ? red : ink, gold);
    for (let j = 0; j < 3; j++) {
      const a = x + k * (0.62 + j * 0.48);
      b.cord(a, 3.91, 0.25, a, 3.44 + 0.15 * j, 0.25, 0.016, gold);
      b.lantern(a, 3.05 + 0.15 * j, 0.25, 1.4 - 0.18 * j);
    }
    b.cord(x, 2.87, 0.19, k * 3.45, 3.93, 0.16, 0.114, red);
    b.cord(x, 3.12, 0.19, k * 3.25, 3.92, 0.16, 0.045, gold);
  }
  b.beam(0, 3.36, 0.0, 6.64, 0.18, 0.41, lacquer, red);
  b.beam(0, 3.78, 0.0, 8.93, 0.26, 0.6, ink, red);
  b.beam(0, 3.94, 0.0, 8.93, 0.066, 0.63, gold);
  b.roof(0, 4.19, -0.83, 10.23, 0.89, 1.74, true);
  b.beam(0, 3.73, 0.41, 0.91, 0.95, 0.22, ink, tile);
  for (const k of [-1, 1]) {
    b.beam(0.45 * k, 3.73, 0.54, 0.04, 1.02, 0, gold);
    b.beam(0, 3.73 + 0.49 * k, 0.54, 0.94, 0.04, 0, gold);
  }
  b.ring(0, 3.73, 0.56, 0.329, 0.045, gold);
  b.ring(0, 3.73, 0.56, 0.241, 0.241, ember);
  const group = new T.Group();
  group.add(b.mesh());
  const doors = [];
  for (const k of [-1, 1]) {
    const d = build();
    d.beam(-k * 1.05, 1.3, 0.03, 2.1, 4.08, 0.164, ink, lacquer);
    for (let i = 0; i <= 10; i++) {
      const x = -k * i * 0.21;
      d.beam(x, 1.3, 0.123, 0.02, 4.08, 0, ink);
      for (const h of [0.43, 1.26, 2.3, 3.12]) {
        d.beam(x, h, 0.175, 0.053, 0.053, 0.02, gold);
      }
    }
    for (const h of [0.43, 1.26, 2.3, 3.12]) d.beam(-k * 1.05, h, 0.137, 2.1, 0.12, 0.05, ink);
    for (const x of [-k * 0.12, -k * 1.99]) {
      d.beam(x, 1.3, 0.154, 0.18, 4.08, 0.14, lacquer, red);
      d.beam(x, 1.3, 0.236, 0.026, 4.08, 0.02, gold);
    }
    for (let i = 0; i < 3; i++) {
      const radius = 0.53 + i * 0.21;
      for (let j = 0; j < 24; j++) {
        const a = (j / 24 - 0.5) * PI,
          b = a + PI / 24;
        d.cord(
          k * (-2.1 + radius * cos(a)),
          1.88 + radius * sin(a),
          0.28,
          k * (-2.1 + radius * cos(b)),
          1.88 + radius * sin(b),
          0.28,
          0.023,
          i === 1 ? red : gold
        );
      }
    }
    d.beam(-k * 2.076, 1.3, 0.26, 0.024, 4.08, 0.045, lamp);
    d.beam(-k * 1.05, 1.3, -0.044, 2.1, 4.08, 0, ink, lacquer);
    const door = d.mesh();
    group.add(door);
    door.position.set(k * 2.1, 0, -0.09);
    doors.push(door);
  }
  const mandala = build();
  mandala.ring(0, 0, -0.028, 1.43, 1.43, 0x812114, 64);
  for (const r of [0.5, 0.67, 1.08, 1.15, 1.47]) mandala.ring(0, 0, 0, r, 0.026, lamp, 64);
  mandala.ring(0, 0, 0, 0.46, 0.46, 0xffe6a1, 44);
  for (let i = 0; i < 32; i++) {
    const a = (i * PI) / 16,
      dx = cos(a),
      dy = sin(a);
    const len = i % 4 === 0 ? 2.26 : i % 2 === 0 ? 1.64 : 1.27;
    mandala.cord(dx * 0.75, dy * 0.75, 0, dx * len, dy * len, 0, 0.012, lamp);
    if (i % 2 === 0) mandala.ring(dx * 1.47, dy * 1.47, 0, 0.06, 0.048, lamp, 6);
  }
  const wheel = mandala.mesh();
  wheel.position.set(0, 1.85, -1.28);
  group.add(wheel);
  return { group, doors, wheel };
}

function foreground() {
  const b = build();
  for (let j = 0; j < 8; j++) {
    const x = -12 + j * 3;
    b.beam(x, 0.013, 0, 0.146, 0.55, 0.16, ink, tile);
    b.beam(x, 0.226, 0, 0.22, 0.059, 0.24, ink, gold);
    b.beam(x, 0, 0.082, 0.225, 0.12, 0.09, lacquer, red);
    b.beam(x, 0, 0.136, 0.048, 0.048, 0, lamp);
    if (j % 2 === 0) {
      b.vase(x, 0.329, 0, 0.089, 0.16, gold, ink, 6);
      b.lantern(x, -0.4, 0.23, 0.84);
    }
  }
  b.beam(0, 0.12, 0, 24, 0.065, 0.126, lacquer, red);
  b.beam(0, 0.149, 0, 24, 0.015, 0.144, gold);
  b.beam(0, -1.46, -0.12, 24, 1.43, 0.083, ink, night);
  return b.mesh();
}

// Ink silhouettes fly in a shallow V. Both wings hinge at the shoulder,
// updating a single tiny buffer instead of adding a draw call per bird.
function flock() {
  const n = 17,
    positions = new T.Float32BufferAttribute(new Float32Array(n * 42), 3);
  positions.setUsage(T.DynamicDrawUsage);
  const g = new T.BufferGeometry();
  g.setAttribute('position', positions);
  const ids = [];
  for (let i = 0; i < n; i++) {
    const k = i * 14;
    ids.push(k, k + 1, k + 2, k + 2, k + 3, k, k + 4, k + 5, k + 6, k + 6, k + 7, k + 4, k + 8, k + 9, k + 10, k + 11, k + 12, k + 13);
  }
  g.setIndex(ids);
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ color: ink, side: T.DoubleSide }));
  mesh.frustumCulled = false;
  function fly(t, clock, w, elevation) {
    const offset = (0.7 - (t - 24) * 0.238) * w;
    let j = 0;
    for (let i = 0; i < n; i++) {
      const sign = i % 2 ? 1 : -1;
      const x = offset + 0.61 * i + 0.23 * sin(i * 43.8);
      const y = elevation + sign * (0.112 * i + 0.37 * cos(i * 14)) + 0.21 * sin(t * 1.7 + 0.51 * i);
      const size = 0.22 + 0.045 * sin(i * 23);
      const flap = cos(clock * 5.7 + 0.84 * i);
      const a = (u, v, z = 0) => positions.setXYZ(j++, x + u * size, y + v * size, z * size);
      for (const side of [-1, 1]) {
        const m = 0.55 * side;
        a(-0.24, 0);
        a(0.22, 0);
        a(0.43, 0.16 + 0.42 * flap, m);
        a(-0.06, 0.21 + 0.42 * flap, m);
      }
      for (const side of [-1, 1]) {
        const v = 0.42 * flap;
        a(-0.06, 0.21 + v, 0.55 * side);
        a(0.43, 0.16 + v, 0.55 * side);
        a(0.86, 0.27 + 0.92 * cos(clock * 5.7 + 0.84 * i - 0.38), 1.38 * side);
      }
    }
    positions.needsUpdate = true;
  }
  return { mesh, fly };
}

function glowMap() {
  const canvas = typeof document === 'undefined' ? new OffscreenCanvas(96,96) : document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [r, a] of [
    [0, 1],
    [0.11, 0.85],
    [0.23, 0.45],
    [0.48, 0.14],
    [1, 0],
  ])
    gradient.addColorStop(r, 'rgba(255,255,255,' + a + ')');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 96, 96);
  return new T.CanvasTexture(canvas);
}

const ease = (a, b, t) => {
  const f = T.MathUtils.clamp((t - a) / (b - a), 0, 1);
  return f * f * (3 - 2 * f);
};
export function journey(scene) {
  const root = new T.Group();
  scene.add(root);
  // Reuse one 24-unit tile, with its own world-space scroll per depth.
  function layer(mesh, z) {
    const strip = new T.Group();
    strip.position.z = z;
    const left = mesh.clone(),
      right = mesh.clone();
    strip.add(left, mesh, right);
    left.position.x = -24;
    right.position.x = 24;
    root.add(strip);
    return (scroll, y, width) => {
      strip.visible = y > -19;
      if (!strip.visible) return;
      const offset = (strip.position.x = 24 * Math.round(scroll / 24) - scroll);
      left.visible = offset + width / 2 > 7.6;
      right.visible = width / 2 - offset > 7.6;
      strip.position.y = y;
    };
  }
  const mountains = layer(skyline(), -18);
  const city = layer(roofs(), -8.6);
  const street = layer(market(), -6.3);
  const crossing = layer(bridge(), -4.3);
  const rail = layer(foreground(), 3.69);
  const { group: shrine, doors, wheel } = sanctuary();
  root.add(shrine);
  const birds = flock();
  root.add(birds.mesh);
  birds.mesh.position.z = -15;
  const map = glowMap();
  const light = new T.Sprite(new T.SpriteMaterial({ map, color: 0xff9223, blending: T.AdditiveBlending, depthWrite: false }));
  shrine.add(light);
  light.position.set(0, 1.85, -0.8);
  const b = build();
  b.lantern(0, 0, 0);
  const floating = new T.InstancedMesh(b.mesh().geometry, white, 52);
  const halos = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      color: 0xff7824,
      map,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    52
  );
  root.add(floating, halos);
  halos.frustumCulled = floating.frustumCulled = false;
  const matrix = new T.Matrix4();
  const frac = n => n - Math.floor(n);
  return function update({ time, roadTime = time, width, height, alpha, pulse = 0, dim, low, reduced, menu }) {
    root.visible = !menu;
    if (menu) return;
    const t = time,
      road = roadTime * 6;
    const evening = ease(3.2, 5.9, t) - ease(9.03, 11.42, t);
    const span = ease(9.75, 11.45, t) - ease(14.08, 15.5, t);
    const dawn = ease(22.4, 25.7, t);
    const temple = ease(13.25, 15.65, t) - ease(22.45, 25, t);
    // Compensate for camera pitch at the base of each layer. Silhouettes
    // stay within the same part of the horizon when changing orientation.
    const tan = Math.tan(alpha);
    const lift = (z, v) => (v * height) / 6.7 - z * tan;
    mountains(road * 0.105, low ? -20 : lift(18, 1.06 - 0.68 * evening - 1.28 * dawn - 0.85 * span - 1.57 * temple), width);
    city(road * 0.36, temple > 0.93 ? -20 : lift(8.6, 0.88 - 1.26 * span - 1.35 * dawn - 2.33 * temple - 1.6 * evening), width);
    street(road * 0.55, evening > 0 ? lift(6.3, 0.72 - 5.24 * (1 - evening)) : -20, width);
    crossing(road, span > 0 ? lift(0.9, -4.24 * (1 - span)) : -20, width);
    rail(road, -0.154, width);
    shrine.visible = temple > 0;
    if (shrine.visible) {
      shrine.position.set(0.83 + (16.81 - t) * 0.95, lift(10, 0.41 - 5.6 * (1 - temple)), -10);
      const open = ease(16, 16.84, t);
      doors[0].rotation.y = -1.51 * open;
      doors[1].rotation.y = 1.51 * open;
      wheel.rotation.z = reduced ? 0 : 0.2 * (t - 16);
      wheel.scale.setScalar(reduced ? 1 : 0.54 + 0.46 * open + 0.03 * pulse);
      light.material.opacity = (dim ? 0.32 : 0.94) * open;
      light.scale.setScalar(5 + (dim ? 0 : 1.45 * pulse));
    }
    birds.mesh.visible = t > 23 && !reduced && !low;
    if (birds.mesh.visible) birds.fly(t, roadTime, width, lift(15, 3.14));
    const festival = Math.max(evening * 0.92, temple * 0.74, dawn);
    floating.visible = festival > 0;
    halos.visible = festival > 0 && !low && !dim;
    if (festival > 0) {
      const n = low ? 15 : 42;
      floating.count = halos.count = n;
      for (let i = 0; i < n; i++) {
        const depth = frac(0.61803 * i),
          size = 0.31 + 0.62 * depth,
          z = -13.8 + depth * 9.2;
        const x = (frac(i * 0.473 - (road * (0.035 + 0.165 * depth)) / width) - 0.5) * (width + 2);
        const y = lift(-z, frac(i * 0.274 + time * (0.048 + (i % 3) * 0.016)) * 5.8 - 0.24 - 6 * (1 - festival));
        matrix.makeScale(size, size, size).setPosition(x, y, z);
        floating.setMatrixAt(i, matrix);
        const r = size * (2.4 + 0.52 * pulse);
        matrix.makeScale(r, r, r).setPosition(x, y, z + 0.22);
        halos.setMatrixAt(i, matrix);
      }
      floating.instanceMatrix.needsUpdate = true;
      halos.instanceMatrix.needsUpdate = true;
    }
  };
}
