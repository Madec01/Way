import { geometry, target } from './orbs.js';
const canvas = document.querySelector('canvas'),
  c = canvas.getContext('2d', { alpha: false });
const colors = { tap: '#23eaff', cut: '#ff3959', hold: '#b665ff' };
const tau = Math.PI * 2,
  clamp = x => Math.min(1, Math.max(0, x));
const bg = new Image(),
  orb = new Image(),
  textures = {};
bg.src = 'rift.png';
orb.src = 'orb.png';
export const ready = Promise.all([bg.decode(), orb.decode()]).then(() => {
  // Bake three small textures once, keeping the white specular detail.
  for (const kind of Object.keys(colors)) {
    const a = document.createElement('canvas');
    a.width = a.height = 384;
    const g = a.getContext('2d');
    g.drawImage(orb, 55, 50, 1130, 1130, 0, 0, 384, 384);
    const pixels = g.getImageData(0, 0, 384, 384),
      data = pixels.data;
    for (let i = 0; i < data.length; i += 4) {
      const [r, b, u] = [data[i], data[i + 1], data[i + 2]];
      if (kind === 'cut') {
        data[i] = u;
        data[i + 1] = r;
        data[i + 2] = 0.23 * b + 0.77 * r;
      }
      if (kind === 'hold') {
        data[i] = 0.6 * b + 0.4 * r;
        data[i + 1] = r;
        data[i + 2] = u;
      }
    }
    g.putImageData(pixels, 0, 0);
    textures[kind] = a;
  }
});
let W, H, V, X, Y;
function line(x, y, a, b, color, width) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(a, b);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function ring(x, y, r, color, width = 1, part = 1) {
  c.beginPath();
  c.arc(x, y, r, -tau / 4, tau * (part - 0.25));
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function glow(x, y, r, color, power) {
  let g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color + '00');
  c.save();
  c.globalAlpha *= power;
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
function portal(t, beats) {
  let musicalBeat;
  if (beats?.length > 1) {
    let i = 1;
    while (i < beats.length - 1 && t > beats[i]) i++;
    musicalBeat = i - 1 + (t - beats[i - 1]) / Math.max(0.05, beats[i] - beats[i - 1]);
  }
  const strong = !beats && t >= 22.47,
    beat = musicalBeat ?? ((t - (t < 22.464 ? 0.384 : 0.31)) * 130) / 60,
    pulse = Math.pow(1 - ((beat + 100) % 1), 4);
  const width = Math.max(W, H * 1.35);
  c.drawImage(bg, (W - width) / 2, 0, width, H);
  const shade = c.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, '#00091ad9');
  shade.addColorStop(0.37, '#00061926');
  shade.addColorStop(1, '#01051aaf');
  c.fillStyle = shade;
  c.fillRect(0, 0, W, H);
  if (reduced) return;
  glow(X, Y, V * 0.44, strong ? '#ae62ff' : '#16bfff', pulse * 0.6);
  // Project successive portal edges and sparks from their depth.
  const travel = beat / 8 + (strong ? Math.max(0, t - 22.47) * 0.34 : 0);
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const z = ((i + 5 - (travel % 1)) % 5) + 0.16,
      k = 0.19 / z,
      rx = k * width,
      ry = k * H * 1.38;
    const a = [
      [X - rx * 0.82, Y],
      [X - rx * 0.44, Y - ry],
      [X + rx * 0.44, Y - ry],
      [X + rx * 0.82, Y],
    ];
    for (let j = 0; j < 3; j++) {
      const col = j === 1 ? '#ff3b48' : '#1edcff';
      c.globalAlpha = 0.12 + 0.13 * pulse;
      line(...a[j], ...a[j + 1], col, k * V * 0.042);
      c.globalAlpha = 0.45;
      line(...a[j], ...a[j + 1], col, Math.max(1, k * V * 0.006));
    }
  }
  for (let i = 0; i < 90; i++) {
    const p = (((i * 0.618 + travel * 0.7) % 1) + 1) % 1,
      angle = i * 4.12;
    const dx = Math.cos(angle) * W * 0.72,
      dy = Math.sin(angle) * H * 0.8;
    c.globalAlpha = p * 0.8;
    line(X + dx * p, Y + dy * p, X + dx * (p + p * p * 0.05), Y + dy * (p + p * p * 0.05), i % 3 ? '#75ddff' : '#ff7162', 1 + p);
  }
  c.restore();
}
function ball(n, t, preview) {
  const { x, y, r } = target(W, H, n, t),
    color = colors[n.kind];
  const d = n.time - t;
  const p = preview ? 1 : Math.pow(clamp(1 - d / 1.65), 1.65);
  const u = X + (x - X) * p,
    v = Y + (y - Y) * p,
    R = r * (0.08 + 0.92 * p) * (n.path ? 1 - 0.39 * clamp(-d * 6) : 1);
  c.save();
  c.globalAlpha = clamp(p * 6);
  if (n.path && d < 0.7) {
    c.save();
    c.globalAlpha = clamp((0.7 - d) * 4);
    const head = Math.min(n.end, t + 0.7);
    c.lineCap = c.lineJoin = 'round';
    function ribbon(from, to, width, ink) {
      if (to <= from) return;
      c.beginPath();
      for (let i = 0; i <= 60; i++) {
        const a = target(W, H, n, from + (i / 60) * (to - from));
        c.lineTo(a.x, a.y);
      }
      c.strokeStyle = ink;
      c.lineWidth = r * width;
      c.stroke();
    }
    const progress = Math.max(n.time, t);
    ribbon(n.time, progress, 0.26, '#34efe57a');
    ribbon(n.time, progress, 0.055, '#adfff2');
    ribbon(progress, head, 0.65, '#8e35fe91');
    ribbon(progress, head, 0.31, '#d088ffcc');
    ribbon(progress, head, 0.068, '#fff');
    const bead = target(W, H, n, head);
    glow(bead.x, bead.y, r * 0.9, color, 0.82);
    c.save();
    c.beginPath();
    c.arc(bead.x, bead.y, r * 0.3, 0, tau);
    c.clip();
    c.drawImage(textures.hold, bead.x - r * 0.31, bead.y - r * 0.31, r * 0.62, r * 0.62);
    c.restore();
    ring(bead.x, bead.y, r * 0.285, 'white', 1.5);
    c.restore();
    if (d <= 0) {
      ring(x, y, r * 0.54, n.outside != null ? '#ff8b38' : 'white', 3);
      ring(x, y, r * 0.64, '#64fff3', 4, clamp(-d / (n.end - n.time)));
      if (n.radius) {
        const g = geometry(W, H, n.side);
        glow(g.x + n.dx * r, g.y + n.dy * r, r * 0.52, '#65ffe1', 1);
      }
      c.restore();
      return;
    }
  }
  const trail = c.createLinearGradient(X, Y, u, v);
  trail.addColorStop(0, color + '00');
  trail.addColorStop(1, color);
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let j = 1; j <= (n.path && d < 0 ? 0 : 4); j++) {
    c.beginPath();
    c.moveTo(X, Y);
    c.quadraticCurveTo((X + u) * 0.5 + n.side * R * 0.32, Y + R * (0.1 * j), u, v);
    c.lineWidth = R * j * 0.13;
    c.strokeStyle = trail;
    c.globalAlpha *= 0.57;
    c.stroke();
  }
  c.restore();
  glow(u, v, R * 1.65, color, 0.85);
  c.save();
  c.translate(u, v + R * 1.09);
  c.scale(1, 0.26);
  glow(0, 0, R * 1.6, color, 0.65);
  c.restore();
  c.save();
  c.translate(u, v);
  c.rotate(reduced ? 0 : t * n.side * 0.58);
  c.beginPath();
  c.arc(0, 0, R, 0, tau);
  c.clip();
  c.drawImage(textures[n.kind], -R, -R, 2 * R, 2 * R);
  c.restore();
  ring(u, v, R, '#ffffffcc', Math.max(1, R * 0.022));
  if (p > 0.42) {
    c.save();
    c.globalAlpha = clamp((p - 0.42) * 3);
    const halo = R * (1.07 + Math.max(0, d) * 0.91);
    ring(u, v, halo, color, R * 0.065);
    ring(u, v, halo, 'white', R * 0.026);
    c.restore();
  }
  c.fillStyle = '#fff';
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (n.kind === 'tap') {
    c.beginPath();
    c.arc(u, v, R * 0.205, 0, tau);
    c.fill();
  }
  if (n.kind === 'cut') {
    c.translate(u, v);
    c.scale(n.side, 1);
    line(-R * 0.36, R * 0.36, R * 0.35, -R * 0.35, 'white', R * 0.135);
    c.beginPath();
    c.moveTo(-R * 0.04, -R * 0.35);
    c.lineTo(R * 0.35, -R * 0.35);
    c.lineTo(R * 0.35, R * 0.04);
    c.stroke();
  } else if (n.kind === 'hold') {
    if (n.path) {
      c.beginPath();
      c.moveTo(u - 0.42 * R, v + 0.15 * R);
      c.bezierCurveTo(u - 0.06 * R, v - 0.85 * R, u + 0.1 * R, v + 0.85 * R, u + 0.42 * R, v - 0.15 * R);
      c.strokeStyle = 'white';
      c.lineWidth = R * 0.125;
      c.stroke();
      if (n.outside != null) ring(u, v, R * 1.25, '#ff9944', 4);
    } else ring(u, v, R * 0.37, 'white', R * 0.095);
    if (!n.path) ring(u, v, R * 0.17, 'white', R * 0.08);
    if (n.id != null) ring(u, v, R * 1.18, '#fff', R * 0.12, clamp((t - n.down) / (n.end - n.down)));
  }
  c.restore();
}
function burst({ note: n, time, hit }, t) {
  const p = (t - time) / 0.43;
  if (p < 0 || p > 1) return;
  const { x, y, r } = target(W, H, n, time),
    color = hit ? colors[n.kind] : '#ff633a';
  c.save();
  c.globalAlpha = 1 - p;
  glow(x, y, r * 1.7, color, 0.65);
  ring(x, y, r * (1 + p * 0.8), color, r * 0.07 * (1 - p));
  if (hit && !reduced) {
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4,
        k = r * (0.65 + (1 - (1 - p) ** 3) * (1 + (i % 6) * 0.3)),
        dx = Math.cos(a) * k,
        dy = Math.sin(a) * k;
      line(x + dx, y + dy, x + dx * 1.16, y + dy * 1.16, i % 3 ? color : 'white', 2 + (i % 3));
    }
    if (n.kind === 'cut') {
      c.translate(x, y);
      c.rotate(n.angle);
      for (const sign of [-1, 1]) {
        c.save();
        c.translate(0, sign * p * r * 1.6);
        c.rotate(sign * p * 0.65);
        c.beginPath();
        c.rect(-r, 0, r * 2, r * sign);
        c.clip();
        c.drawImage(textures.cut, -r, -r, r * 2, r * 2);
        c.restore();
      }
      line(-r * 1.75, 0, r * 1.75, 0, 'white', r * 0.12);
    }
  }
  c.restore();
}
export function render(t, notes, bursts, preview = false, beats) {
  W = innerWidth;
  H = innerHeight;
  X = W / 2;
  Y = 0.366 * H;
  V = Math.min(W, H);
  const scale = Math.min(1.7, devicePixelRatio, 1800 / Math.max(W, H));
  if (canvas.width !== Math.round(W * scale) || canvas.height !== Math.round(H * scale)) {
    canvas.width = Math.round(W * scale);
    canvas.height = Math.round(H * scale);
  }
  c.setTransform(scale, 0, 0, scale, 0, 0);
  portal(t, beats);
  if (preview) {
    c.save();
    c.translate(0, H * (W < H ? -0.24 : W / H < 1.6 ? -0.29 : -0.075));
    for (const side of [-1, 1]) ball({ time: t, side, kind: side < 0 ? 'tap' : 'cut' }, t, true);
    c.restore();
    return;
  }
  for (const side of [-1, 1]) {
    const { x, y, r } = geometry(W, H, side);
    ring(x, y, r * 1.07, '#b1ebff60', 1.5);
  }
  for (let i = notes.length - 1; i >= 0; i--) {
    const n = notes[i];
    if (!n.done && n.time - t < 1.65) ball(n, t, false);
  }
  for (const b of bursts) burst(b, t);
}
