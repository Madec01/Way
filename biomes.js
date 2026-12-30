// A 144 m repeating garden. Each cluster wraps around its own root.
// Surface 7 is shaded bark, 8 living tissue, 9 a luminous vein.
export function garden(world) {
  let seed = 8731 + world;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const mesh = [];
  let root;
  function tri(a, b, c, material, light, tag = 4) {
    for (const p of [a, b, c]) mesh.push(...p, root, material, light, tag);
  }
  function ribbon(at, w, material, brightness, steps = 6, tag = 4) {
    let l, r;
    for (let j = 0; j <= steps; j++) {
      const t = j / steps,
        p = at(t);
      const [x, y, z] = w(t);
      const a = [p[0] - x, p[1] - y, p[2] - z],
        b = [p[0] + x, p[1] + y, p[2] + z];
      if (j) {
        tri(l, r, a, material, brightness * (0.48 + 0.45 * t), tag);
        tri(r, b, a, material, brightness * (0.58 + 0.42 * t), tag);
      }
      l = a;
      r = b;
    }
  }
  function leaf(base, angle, len, width, curl, color = 1) {
    const dx = Math.cos(angle),
      dy = Math.sin(angle);
    const curve = t => [base[0] + dx * len * t, base[1] + dy * len * t + curl * t * t, base[2] + len * 0.19 * Math.sin(Math.PI * t)];
    const normal = w => [-dy * w, dx * w, 0.31 * w];
    ribbon(curve, t => normal(width * Math.sin(Math.PI * t) ** 0.73), 8, color, 5);
    ribbon(
      t => {
        const p = curve(t);
        p[2] -= 0.04;
        return p;
      },
      t => normal(width * 0.089 * (1 - t)),
      9,
      color,
      4
    );
  }
  function tree(side, x, h) {
    const shape = t => [side * (x - 0.85 * Math.sin(t * 5) + 0.6 * t), -2.5 + h * t, 0.54 * Math.sin(t * 6)];
    ribbon(shape, t => [0.33 * (1 - t) + 0.041, 0, 0.12 * (1 - t)], 7, 1, 11);
    for (let j = 0; j < 6; j++) {
      const b = shape(0.34 + j * 0.12),
        sign = j % 2 ? side : -side;
      const span = 1.6 + random() * 1.75;
      const stem = t => [b[0] + sign * t * span, b[1] + t * h * 0.23 + 0.32 * Math.sin(6 * t), b[2] + t * ((j % 3) - 1)];
      ribbon(stem, t => [0.046, 0.14 * (1 - t), 0.07], 7, 0.85);
      for (let i = 0; i < (world === 0 ? 3 : 6); i++) {
        const p = stem(0.24 + 0.76 * random());
        leaf(p, random() * 6.28, 0.43 + random() * 0.68, 0.16 + random() * 0.21, 0.19, 0.4 + random() * 0.68);
      }
    }
  }
  function manta(x, y, size) {
    for (const s of [-1, 1]) {
      const wing = t => [x + size * s * t, y + size * (0.15 * Math.sin(5 * t) + 0.21 * t), size * 0.55 * t];
      ribbon(wing, t => [0, size * 0.14 * (1 - t), size * 0.48 * (1 - t)], 8, 0.9, 9, 6);
      ribbon(
        t => {
          const p = wing(t);
          p[1] += size * 0.14 * (1 - t);
          p[2] -= size * 0.48 * (1 - t);
          return p;
        },
        t => [0, 0.025, 0],
        9,
        0.94,
        9,
        6
      );
    }
    ribbon(
      t => [x + 0.12 * Math.sin(6 * t), y - 0.35 * t, t * size * 2],
      t => [0.08 * (1 - t), 0.03, 0],
      8,
      0.78,
      9,
      6
    );
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 9; i++) {
      root = i * 16 + random() * 6 + (side === 1 ? 6 : 0);
      const x = 5.1 + random() * 4;
      if (world === 7 || world === 0) {
        if (i % 2 === 0) tree(side, x + 1, 5 + random() * 5);
        else for (let j = 0; j < 8; j++) leaf([side * x, -2.36, 0], random() * Math.PI, 1 + random() * 2, 0.14, 0.18);
      } else if (world === 2) {
        for (let j = 0; j < 6; j++) {
          const size = 2 + random() * 4,
            shift = random() * 6;
          const kelp = t => [side * (x + j * 0.39 + 0.55 * Math.sin(t * 7 + shift)), -2.5 + size * t, 0.23 * Math.cos(shift + t * 9)];
          ribbon(kelp, t => [0.24 * Math.sin(t * 3), 0, 0.1], 8, 0.55 + j * 0.06, 10);
          ribbon(kelp, t => [0.019, 0, 0.015], 9, 0.8, 10);
        }
        if (i % 2 === 1) manta(side * (3 + random() * 4), 1.8 + random() * 4, 1.3 + random() * 1.55);
      } else if (world === 3 || world === 5) {
        const petals = world === 5 ? 9 : 5;
        const y = (random() - 0.34) * 12;
        for (let j = 0; j < petals; j++) {
          const angle = (Math.PI * 2 * j) / petals + i;
          const k = world === 5 ? 2.45 : 3.3;
          const plume = t => [side * x + k * t * Math.cos(angle + t), y + k * t * Math.sin(angle + t), t * t * 6];
          ribbon(
            plume,
            t => [0.33 * Math.sin(t * 3) * Math.sin(angle + t), -0.33 * Math.sin(t * 3) * Math.cos(angle + t), 0.09],
            8,
            0.74,
            8,
            5
          );
          ribbon(plume, t => [0.029, 0.026, 0], 9, 1, 8, 5);
        }
      } else {
        const basalt = world === 1,
          sand = world === 4;
        const y = world === 6 ? 5 + random() * 4 : -2.44;
        for (let j = 0; j < 11; j++) {
          const angle = 0.13 + (2.86 * j) / 10;
          const len = (sand ? 1.9 : 3.9) * (0.39 + 0.66 * random());
          leaf(
            [x * side, y, (random() - 0.5) * 1.3],
            world === 6 ? -angle : angle,
            len,
            sand ? 0.19 : 0.25,
            basalt ? 1.2 * random() : -0.4,
            0.57 + 0.48 * random()
          );
        }
      }
    }
  // A ridged leviathan, facing along +X. The tail bends continuously in the
  // vertex shader. In its frame, the waterline is y=0 and the back faces -Z.
  function leviathan() {
    root = 0;
    const first = mesh.length;
    const pi = Math.PI;
    const patch = (a, b, c, d, k, l) => {
      tri(a, b, c, k, l, 7);
      tri(c, d, a, k, l, 7);
    };
    // Cross-sections from flukes to forehead, with the belly hanging lower.
    const stations = [
      [-6.8, 0.15, 0.19, 0.21],
      [-6, 0.31, 0.29, 0.17],
      [-4.5, 0.41, 0.44, 0.04],
      [-2.9, 0.66, 0.78, 0.05],
      [-1.5, 1.01, 0.99, 0.09],
      [0, 1.35, 1.31, 0.08],
      [1.4, 1.43, 1.54, 0.02],
      [2.6, 1.34, 1.42, 0],
      [3.8, 1.15, 1.31, -0.03],
      [4.86, 0.91, 0.99, -0.02],
      [5.45, 0.61, 0.75, -0.049],
      [5.7, 0.31, 0.35, 0.006],
      [5.78, 0.011, 0.02, 0.02],
    ];
    const point = (i, a, w = 1) => {
      const [x, h, r, y] = stations[i];
      return [x, y + w * h * Math.sin(a), -w * r * Math.cos(a)];
    };
    const N = 16;
    for (let i = 0; i < stations.length - 1; i++) {
      for (let j = 0; j < N; j++) {
        const a = (2 * pi * j) / N,
          b = (2 * pi * (j + 1)) / N;
        const upper = j < N / 2;
        patch(
          point(i, a),
          point(i, b),
          point(i + 1, b),
          point(i + 1, a),
          10,
          upper ? 0.93 - 0.43 * Math.sin(a) : 0.95 - 0.24 * Math.sin(a)
        );
      }
      for (const a of [0.31, 0.87, -0.84, -1.19, -1.53]) {
        const w = a === 0.31 ? 0.079 : 0.022;
        patch(point(i, a, 1.015), point(i, a + w, 1.015), point(i + 1, a + w, 1.015), point(i + 1, a, 1.015), 11, a > 0 ? 1 : 0.68);
      }
      if (i > 1 && i < 9)
        for (let j = 0; j < 5; j++) {
          const a = 0.53 + random() * 0.64;
          const f = random();
          const p = point(i, a, 1.026).map((x, d) => x * (1 - f) + point(i + 1, a, 1.026)[d] * f);
          const [x, y, z] = p;
          tri([x - 0.07, y, z], [x + 0.07, y, z], [x, y + 0.072, z], 11, 1.46, 7);
        }
    }
    // Pectoral fins, swept flukes and dorsal. Each fin has a leading edge,
    // a dark membrane with luminous ribs and a tapered trailing edge.
    function fin(base, tip, bulge) {
      const at = (t, k = 0) => base.map((v, i) => v + (tip[i] - v) * t + bulge[i] * Math.sin(t * pi) * (k + 0.27));
      for (let j = 0; j < 12; j++) {
        const a = j / 12,
          b = (j + 1) / 12;
        patch(at(a, -0.7), at(a, 0.6), at(b, 0.6), at(b, -0.7), 10, 0.52 + 0.35 * a);
        patch(at(a, 0.6), at(a, 0.69), at(b, 0.69), at(b, 0.6), 11, 1);
        if (j % 2) patch(at(a, -0.72), at(a, 0.59), at(a + 0.014, 0.58), at(a + 0.014, -0.72), 11, 0.79);
      }
    }
    fin([-2, 0.53, 0.04], [-2.7, 1.84, 0], [0.62, 0, 0]);
    for (const s of [-1, 1]) {
      fin([1.62, -0.19, s * 0.79], [-1.44, -2.68, s * 2.82], [0.48, -0.31, s * 0.27]);
      fin([-6.31, 0.22, 0], [-8.88, 0.25 + s * 1.63, s * 2.42], [0.91, 0.16, 0]);
    }
    // Broad brow, narrow luminous eye and its dark socket.
    for (const [w, k] of [
      [0.36, 10],
      [0.19, 11],
    ]) {
      for (let i = 0; i < 12; i++) {
        const at = a => [3.64 + w * Math.cos(a), 0.081 + w * 0.58 * Math.sin(a), -1.45 + w * 0.24];
        tri(at((i * pi) / 6), at(((i + 1) * pi) / 6), [3.64, 0.081, -1.5], k, k === 10 ? 0.1 : 2.4, 7);
      }
    }
    // Astral, sun-wing and koi variants have different fins and silhouettes.
    if (world === 3) {
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++) {
          const ring = t => [1.25 + 2.42 * Math.cos(2 * pi * t), s * (0.52 + i * 0.54) * Math.sin(2 * pi * t), 2.79 * Math.sin(2 * pi * t)];
          ribbon(ring, t => [0.038, 0.068, 0], 11, 1.8, 40, 7);
        }
      fin([1, 0.34, 0], [-3.6, 3.96, 0], [0.78, 0.18, 0.06]);
    }
    if (world === 5) {
      for (const s of [-1, 1])
        for (let j = 0; j < 4; j++) {
          const x = 1.34 - 1.46 * j;
          fin([x, 0.21, -0.89], [x - 3.9, s * (3.1 - 0.26 * j), -1.77], [0.56, s * 0.48, 0.2]);
        }
    }
    if (world === 7) {
      for (let j = 0; j < 7; j++) fin([2 - j * 0.88, 1.16 - j * 0.09, 0], [0.9 - j * 0.88, 2.56 - j * 0.14, 0], [0.55, 0, 0]);
      for (const s of [-1, 1]) {
        const whisker = t => [5.32 + 2.52 * t + 0.22 * Math.sin(t * 8), 0.16 + s * t * 1.39 + 0.32 * Math.sin(t * 6), -0.38];
        ribbon(whisker, t => [0.033, 0.08 - 0.042 * t, 0], 11, 1.9, 20, 7);
      }
    }
    for (let j = 0; j < 4; j++) {
      const at = t => [-7.39 - 5.2 * t, 0.31 * j - 0.44 + 0.19 * Math.sin(6 * t + j), j * 0.28];
      ribbon(at, t => [0, 0.044 * (1 - t), 0.025], 11, 0.91, 14, 7);
    }
    for (let i = first; i < mesh.length; i += 7) {
      // Cobalt whale, streamlined orbital fish, broad sun wings and long koi.
      if (world === 2) {
        mesh[i] -= 4.35;
        mesh[i + 1] -= 0.43;
      }
      if (world === 3) {
        mesh[i] *= 0.82;
        mesh[i + 1] *= 0.91;
      }
      if (world === 5) {
        mesh[i] *= 0.92;
        mesh[i + 1] *= 0.95;
      }
      if (world === 7) {
        mesh[i] *= 1.31;
        mesh[i + 1] *= 0.75;
      }
    }
  }

  // Each tower is assembled from individually animated, chamfered storeys.
  // The fractional part of the tag identifies a floor, shared by every face.
  function skyline() {
    for (const s of [-1, 1])
      for (let j = 0; j < 12; j++) {
        root = j * 12 + 3 * s + 4;
        const x = s * (7.9 + random() * 3.7);
        const floors = 4 + Math.floor(random() * 6);
        for (let h = 0; h < floors; h++) {
          const w = 2.12 * (1 - h / (floors * 3));
          const y = -2.5 + 2.24 * h,
            tag = 8 + h / 16;
          const corners = [
            [-1, -0.68],
            [-0.7, -1],
            [0.7, -1],
            [1, -0.68],
            [1, 0.72],
            [0.68, 1],
            [-0.68, 1],
            [-1, 0.72],
          ];
          // The eye always stays in the central lane. Omit the rear and outward faces.
          for (const k of (s === 1 ? [0, 1, 2, 7] : [0, 1, 2, 3])) {
            const p = (j, dy, d = 1) => [x + w * corners[j % 8][0] * d, y + dy, w * corners[j % 8][1] * d];
            function wall(a, b, d, e, kind, power) {
              tri(a, b, d, kind, power, tag);
              tri(b, d, e, kind, power, tag);
            }
            wall(p(k, 0), p(k + 1, 0), p(k, 1.98), p(k + 1, 1.98), 3, k % 2 ? 0.86 : 0.46);
            wall(p(k, 1.98), p(k + 1, 1.98), p(k, 2.23, 0.91), p(k + 1, 2.23, 0.91), 0, 0.41);
            wall(p(k, 1.85, 1.01), p(k + 1, 1.85, 1.01), p(k, 1.94, 1.01), p(k + 1, 1.94, 1.01), h % 3 === 0 ? 2 : 1, 0.75);
            tri(p(k, 2.23, 0.91), p(k + 1, 2.23, 0.91), [x, y + 2.23, 0], 0, 0.42, tag);
          }
        }
      }
  }
  if (world === 0) skyline();
  if ([2, 3, 5, 7].includes(world)) leviathan();
  return new Float32Array(mesh);
}
