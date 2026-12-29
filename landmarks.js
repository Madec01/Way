// Local coordinates are in metres relative to a 144 m repeating section.
// Geometry is baked once per track. Only the two districts at a boundary draw.
export function district(type, stage) {
  const out = [];
  const tau = 2 * Math.PI;
  let origin = 0,
    seed = stage + 53;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function tri(a, b, c, k = 0, l = 1) {
    for (const p of [a, b, c]) out.push(p[0], p[1], p[2] ?? 0, origin, k, l, 10 + stage);
  }
  function face(a, b, c, d, k, l) {
    tri(a, b, c, k, l);
    tri(c, d, a, k, l);
  }
  function strut(a, b, w, k = 0, l = 1) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      m = w / (Math.hypot(dx, dy) || 1);
    const edge = (p, s) => [p[0] - dy * m * s, p[1] + dx * m * s, p[2] ?? 0];
    face(edge(a, -1), edge(a, 1), edge(b, 1), edge(b, -1), k, l);
  }
  function beam(a, b, w, k = 1) {
    strut(a, b, w, 0, 0.62);
    strut([...a.slice(0, 2), -0.02], [...b.slice(0, 2), -0.02], w * 0.25, k);
    face([a[0], a[1], 0.01], [b[0], b[1], 0.01], [b[0], b[1], w * 3], [a[0], a[1], w * 3], 0, 1.3);
  }
  function loop(x, y, rx, ry, w, k = 1, n = 24, from = 0, to = tau, warp = 0) {
    const point = i => {
      const a = from + ((to - from) * i) / n;
      return [x + rx * Math.cos(a), y + ry * Math.sin(a), warp * Math.sin(2 * a)];
    };
    for (let i = 0; i < n; i++) strut(point(i), point(i + 1), w, k, 0.8);
  }
  function gem(x, y, w, h, k = 1, z = 0) {
    for (let j = 0; j < 8; j++) {
      const edge = a => [x + w * Math.cos(a), y + h * 0.16 * Math.sin(a), z + w * Math.sin(a)];
      const a = edge((j * tau) / 8),
        b = edge(((j + 1) * tau) / 8);
      tri([x, y + h, z], a, b, k, 0.34 + (0.64 * (j % 3)) / 2);
      tri([x, y - h, z], a, b, k, 0.19 + (0.27 * (j % 3)) / 2);
    }
  }
  function petals(x, y, r, n, k) {
    for (let j = 0; j < n; j++) {
      const a = (tau * j) / n;
      const p = (u, v, z) => [x + r * (u * Math.cos(a) - v * Math.sin(a)), y + r * (u * Math.sin(a) + v * Math.cos(a)), z];
      const tip = p(1, 0, 0),
        base = p(0.06, 0, 0),
        center = p(0.54, 0, -r * 0.28);
      for (const s of [-1, 1]) {
        const corner = p(0.55, (1.34 * s) / n, 0);
        tri(base, center, corner, k, s < 0 ? 0.39 : 0.18);
        tri(tip, center, corner, k, s < 0 ? 0.83 : 0.51);
        strut(corner, tip, 0.023, 2);
      }
    }
  }
  const count = ['bamboo', 'teeth', 'crystal', 'wormhole', 'flags', 'beacons'].includes(type)
    ? 26
    : ['rose', 'flower', 'sakura', 'rings', 'pagoda', 'moons', 'station'].includes(type)
      ? 6
      : 10;
  for (let i = 0; i < count; i++) {
    origin = (i * 144) / count;
    const gap = 144 / count;
    for (const s of [-1, 1]) {
      const x = s * (5 + random() * 3),
        h = 2 + random() * 5,
        k = i % 3 ? 1 : 2;
      switch (type) {
        case 'lantern':
        case 'shrine':
        case 'torii': {
          const shrine = type === 'shrine',
            gate = type === 'torii';
          const u = s * (gate ? 5.7 : 4.7);
          beam([u, -3], [u, 5.2], gate ? 0.39 : 0.22, 1);
          if (!shrine || i % 4 === 0) {
            beam([0, 4.7], [s * 7, 4.7], 0.25, 2);
            beam([s * 7, 4.7], [s * 8.6, 5.2], 0.24, 2);
            beam([0, 3.8], [s * 6, 3.8], 0.12);
            beam([s * 3.2, 3.8], [u, 1.95], 0.14);
          }
          if (!gate)
            for (let j = 0; j < 3; j++) {
              const z = (j * gap) / 3,
                y = 1.5 + Math.cos(i + j * 1.7);
              strut([u, 4.7, z], [u, y, z], 0.024, 2);
              gem(u, y, 0.58, 0.85, 6, z);
              for (const v of [-0.3, 0, 0.3]) strut([u - 0.48, y + v, z - 0.58], [u + 0.48, y + v, z - 0.58], 0.032, 0);
              strut([u, y - 0.6, z], [u, y - 1.2, z], 0.038, 1);
            }
          if (!shrine) for (const y of [-1, 3.9]) face([u, y], [u, y + 0.12], [u, y + 0.12, gap], [u, y, gap], 1, 0.8);
          break;
        }
        case 'bridge': {
          const u = s * 5,
            y = j => 1.1 + 7 * ((j % 4) / 2 - 1) ** 2;
          if (i % 4 === 0) {
            beam([u, -4], [u, 9], 0.41);
            beam([u, 7], [0, 6], 0.3, 2);
          }
          for (let j = 0; j < 5; j++) {
            const z = (j * gap) / 5,
              a = y(i + j / 5),
              b = y(i + (j + 1) / 5);
            strut([u, a, z], [u, b, z + gap / 5], 0.1, 2);
            strut([u, a, z], [u, -2, z], 0.031, 1);
          }
          for (const v of [-1.9, -1.5]) strut([u, v], [u, v + 0.001, gap], 0.085, 2);
          break;
        }
        case 'pagoda': {
          const u = s * (10 + random() * 8);
          for (let j = 0; j < 5; j++) {
            const y = -3 + j * 2 + h * 0.58,
              w = 4 - j * 0.47;
            face([u - w * 0.58, y], [u + w * 0.58, y], [u + w * 0.58, y - 4], [u - w * 0.58, y - 4], 3, 0.68);
            for (const sign of [-1, 1]) {
              tri([u, y + 1.6], [u + w * sign, y + 0.34], [u, y - 0.12], 0, 0.7);
              strut([u, y - 0.12], [u + w * sign, y + 0.34], 0.05, 2);
            }
          }
          strut([u, h * 0.58 + 5], [u, h * 0.58 + 9], 0.068, 1);
          break;
        }
        case 'teeth':
        case 'crystal':
        case 'beacons':
        case 'bamboo': {
          const bamboo = type === 'bamboo',
            u = x + s * random() * 4;
          if (bamboo) {
            for (let j = 0; j < 3; j++) {
              const cx = u + s * j * 3,
                skew = random() * 3 - 1.5;
              beam([cx, -4], [cx + skew, 12], 0.16, 1);
              for (let t = 0; t < 6; t++) {
                const v = cx + (skew * (t * 2 + 3)) / 16;
                strut([v - 0.24, t * 2 - 1], [v + 0.24, t * 2 - 1], 0.05, 2);
                tri([v, t * 2 - 1], [v + s * 2, t * 2 + 0.4], [v + s * 0.65, t * 2 - 0.25], 1, 0.55);
              }
            }
          } else if (type === 'beacons') {
            strut([u, -3], [u, h * 0.6], 0.018, 2);
            gem(u, h * 0.6, 0.22, 0.52, 2);
            loop(u, h * 0.6, 0.52, 0.52, 0.021, 1, 12);
          } else {
            const tooth = type === 'teeth';
            const shard = (y, v) => {
              const top = [u - s * 1.4, y + v, 0],
                left = [u - s * 2, y, 0],
                right = [u + s * 2, y, 0],
                mid = [u, y, -2];
              tri(top, mid, left, tooth ? 4 : 1, 0.68);
              tri(top, mid, right, tooth ? 0 : 2, 0.36);
              strut(mid, top, 0.048, 2);
            };
            shard(-3, h + 1);
            if (tooth) shard(10, -h);
          }
          break;
        }
        case 'forge':
        case 'station':
        case 'organ': {
          const pipes = type === 'organ';
          for (let j = 0; j < (pipes ? 7 : 3); j++) {
            const u = s * (4.9 + j * 0.75),
              y = pipes ? 3 + Math.sin(j * 0.7 + i) * 2 + j * 0.64 : 4 + j;
            beam([u, -4], [u, y], 0.32, (j % 2) + 1);
            if (pipes) loop(u, y, 0.33, 0.13, 0.06, 2, 10);
            else beam([u, y], [s * 2, y + 2], 0.25, 2);
          }
          if (!pipes) {
            const u = s * 5.7;
            loop(u, 1, 2, 2, 0.26, 0);
            loop(u, 1, 1.88, 1.88, 0.085, k);
            for (let j = 0; j < 12; j++) {
              const a = (tau * j) / 12;
              strut(
                [u + 1.8 * Math.cos(a), 1 + 1.8 * Math.sin(a)],
                [u + 2.35 * Math.cos(a), 1 + 2.35 * Math.sin(a)],
                0.13,
                2
              );
            }
            if (type === 'station') beam([0, 6], [s * 5, 6], 0.27);
          }
          break;
        }
        case 'coral':
        case 'sakura':
        case 'island': {
          const u = x * 1.56;
          gem(u, -2, 3.6, 1.5, 0);
          for (let j = -2; j <= 2; j++) {
            const b = [u + j * 0.9, h * 0.44 - 1],
              a = [b[0] + j * 0.82, h * 0.83 + random()];
            strut([u, -2], b, 0.17, 0);
            strut(b, a, 0.11, 1);
            if (type === 'coral') {
              for (let f = -1; f <= 1; f++) strut([b[0], b[1]], [b[0] + f * 0.88, b[1] + 1.6 + random()], 0.12, 2);
            } else
              for (let f = 0; f < 5; f++) {
                const v = a[0] + random() * 3 - 1.5,
                  w = a[1] + random() * 2;
                gem(v, w, 0.96 + random() * 0.78, random() * 0.98 + 0.65, f % 3 ? 1 : 2, random() * 2);
              }
          }
          break;
        }
        case 'jelly': {
          const u = x * 1.4,
            y = h * 0.74;
          for (let j = 0; j < 12; j++) {
            const a = (tau * j) / 24,
              b = a + tau / 24;
            tri(
              [u, y],
              [u + 2 * Math.cos(a), y + 1.6 * Math.sin(a)],
              [u + 2 * Math.cos(b), y + 1.6 * Math.sin(b)],
              k,
              0.32 + (j % 2) * 0.28
            );
            const point = l => [u + 1.76 * Math.cos(a) + 0.32 * Math.sin(l + j), y - l * 0.61, l * 0.26];
            for (let l = 0; l <= (j % 6) + 3; l++) strut(point(l), point(l + 1), 0.023, 2);
          }
          loop(u, y, 2, 0.32, 0.052, 2);
          break;
        }
        case 'aqueduct':
        case 'glass': {
          beam([x, -4], [x, 4], 0.48);
          for (let l = 0; l < 3; l++) loop(0, 2, Math.abs(x) + l * 0.35, 4 + l * 0.4, 0.12, l === 1 ? 2 : 0, 16, 0, Math.PI);
          if (type === 'glass') {
            for (let j = 0; j < 8; j++) {
              const u = s * (4 + j * 0.48);
              tri([x, 1, -1], [u, 5], [u + s * 0.45, 5], (j % 2) + 1, 0.65);
              tri([x, 1, -1], [u, -2], [u + s * 0.45, -2], (j % 2) + 1, 0.42);
            }
          } else loop(x * 1.7, 1, Math.abs(x) * 0.68, 4.2, 0.26, 2, 12, 0, Math.PI);
          break;
        }
        case 'flags':
        case 'sail': {
          const mast = type === 'sail';
          const y = mast ? h + 2 : h * 0.78;
          strut([x, -3], [x, y], 0.075, 0);
          if (mast) {
            tri([x, y], [x + s * 4, -1, -1], [x, -1], 2, 0.77);
            tri([x, y - 0.8], [x - s * 2, -1, 1], [x, -0.4], 1, 0.82);
            gem(x, -1.8, 3, 0.72, 0);
          } else
            for (let j = 0; j < 6; j++) {
              const p = (f, v) => [x + s * f * 0.55, y + Math.sin(f * 1.1 + i) * 0.37 - v * (1 - f / 8), f * 0.62];
              face(p(j, 0), p(j + 1, 0), p(j + 1, 1.38), p(j, 1.38), k, 0.69);
            }
          break;
        }
        case 'panels': {
          for (let j = 0; j < 8; j++) {
            const u = s * (4 + j * 1.5),
              y = (u * s - 4) * 0.5;
            face([u, y, 0], [u + s * 1.4, y + 0.7], [u + s * 1.4, y + 0.7, 8], [u, y, 8], (j % 2) + 1, 0.47);
            strut([u, y], [u, y + 0.01, 8], 0.046, 2);
          }
          break;
        }
        case 'pyramid': {
          const u = x * 2.15,
            w = 6,
            h = 6 + random() * 7;
          const apex = [u, h],
            corner = [u, -3, -5];
          tri([u - w, -3], corner, apex, 0, 0.4);
          tri([u + w, -3], corner, apex, 0, 1.4);
          strut(apex, corner, 0.065, 2);
          for (let j = 1; j <= 4; j++) {
            const f = j * 0.1;
            strut([u - f * w, h - f * (h + 3)], [u, h - f * (h + 3), -5 * f], 0.046, 1);
          }
          break;
        }
        case 'binary':
        case 'moons':
        case 'rings': {
          const u = x * 1.9,
            y = h * 0.75,
            r = 1.6 + random() * 2.2;
          for (let j = 0; j < 28; j++) {
            const edge = a => [u + r * Math.cos(a), y + r * Math.sin(a)];
            tri([u, y, -r], edge((tau * j) / 28), edge((tau * (j + 1)) / 28), 0, 0.76 + 0.62 * Math.sin((j * tau) / 28));
          }
          loop(u, y, r, r, 0.055, k, 28);
          if (type === 'rings')
            for (let j = 1; j <= 4; j++) loop(u, y, r * (1.3 + j * 0.26), r * 0.48 + j * 0.12, 0.07, 2, 32, 0, tau, r);
          if (type === 'binary') gem(u - s * r, y + r, 0.58, 0.58, 2);
          break;
        }
        case 'wormhole':
        case 'magnet': {
          const a = i * 0.35 + (s < 0 ? Math.PI : 0);
          const point = (j, w) => [w * Math.cos(a + j * 0.19), w * Math.sin(a + j * 0.19), j * 0.55];
          for (let j = 0; j < 14; j++) {
            face(point(j, 4), point(j, 6), point(j + 1, 6), point(j + 1, 4), 0, 0.75);
            strut(point(j, 4), point(j + 1, 4), 0.065, type === 'magnet' ? (s < 0 ? 1 : 2) : k);
            strut(point(j, 5.6), point(j + 1, 5.6), 0.14, 2);
          }
          break;
        }
        case 'flower':
        case 'rose':
        case 'lotus': {
          const u = type === 'lotus' ? x : s * 8,
            y = type === 'lotus' ? -1 : h * 0.72;
          petals(u, y, type === 'lotus' ? 1.9 : 4, type === 'flower' ? 7 : 12, k);
          if (type === 'rose') {
            loop(u, y, 4.2, 4.2, 0.16, 2, 32);
            loop(u, y, 3, 3, 0.09, 1);
            if (s === 1) petals(0, 7.2, 3, 16, 2);
          }
          if (type === 'flower' && s === 1) loop(0, 0, 6.6, 6.6, 0.06, 2, 36);
          break;
        }
        case 'wings': {
          for (let j = 0; j < 14; j++) {
            const a = j * 0.078;
            const end = [s * (4 + 7 * Math.cos(a)), 1 + 7 * Math.sin(a), -j * 0.36];
            tri([s * 4, -2], [s * 4, 1], end, (j % 2) + 1, 0.38 + j * 0.024);
            strut([s * 4, 1], end, 0.04, 2);
          }
          break;
        }
      }
    }
  }
  return new Float32Array(out);
}
