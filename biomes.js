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
    const curve = t => [
      base[0] + dx * len * t,
      base[1] + dy * len * t + curl * t * t,
      base[2] + len * 0.19 * Math.sin(Math.PI * t),
    ];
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
      for (let i = 0; i < 8; i++) {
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
          const kelp = t => [
            side * (x + j * 0.39 + 0.55 * Math.sin(t * 7 + shift)),
            -2.5 + size * t,
            0.23 * Math.cos(shift + t * 9),
          ];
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
  return new Float32Array(mesh);
}
