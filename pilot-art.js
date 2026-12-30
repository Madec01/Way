import { paintShip } from './pilot-ship.js';
import { pilotTarget } from './pilot-chart.js';

const tau = Math.PI * 2;
const clamp = x => Math.min(1, Math.max(0, x));
const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
function arc(c, x, y, rx, ry, col, l, start = 0, end = tau) {
  c.strokeStyle = col;
  c.lineWidth = l;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, start, end);
  c.stroke();
}
function line(c, x, y, u, v, col, l) {
  c.strokeStyle = col;
  c.lineWidth = l;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.stroke();
}
function field(w, h) {
  return {
    x: w * 0.5,
    y: h * 0.58,
    z: h * 0.366,
    w,
    h,
    s: Math.min(w, h),
    sx: Math.min(w * 0.32, h * 0.65),
    sy: Math.min(h * 0.267, w * 0.49),
  };
}
function depth(dt, approach) {
  const d = Math.max(0, dt / approach);
  return 1 / (1 + 1.6 * d + 3.1 * d * d);
}
function poly(c, fill, ...points) {
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
function ribs(c, f, e, t, x, y, d, color) {
  const r = e.r * f.sx * d,
    l = f.s * d * 0.012;
  for (const sign of [-1, 1]) {
    c.save();
    c.translate(x, y);
    c.scale(sign, 1);
    const a = r * 1.17,
      b = a + l * 8,
      h = f.h * d * 0.82;
    if (e.kind === 'portal') {
      const glow = c.createLinearGradient(a, 0, b + 18 * l, 0);
      glow.addColorStop(0, '#ffb0fb9a');
      glow.addColorStop(0.4, '#c514ff5c');
      glow.addColorStop(1, '#9114ff00');
      c.fillStyle = glow;
      c.fillRect(a, -h, 26 * l, h * 2);
      poly(
        c,
        '#190f3f',
        b + l * 12,
        -h,
        a + l * 4,
        -h,
        a,
        -8 * l,
        a,
        6 * l,
        a + 8 * l,
        h,
        b + 13 * l,
        h,
        b,
        4 * l,
        b,
        -6 * l
      );
      for (let i = 0; i < 5; i++) {
        const q = a + 4 * i * l;
        line(c, q, -8 * l, q + (i + 1) * 5 * l, -h, i ? '#b963ffae' : color, l * (i ? 1 : 1.75));
        line(c, q, 8 * l, q + (i + 1) * 7 * l, h, i ? '#bf75ff9a' : color, l);
      }
      for (let i = -5; i < 6; i++) {
        const off = (i * 6 + ((t * 8) % 6)) * l,
          j = Math.max(0, Math.abs(off) - 8 * l) * 0.28;
        poly(c, i % 2 ? color : '#f9ffff', a + j + 1 * l, off, a + j + 4 * l, off - l, a + j + 2 * l, off + l * 2);
      }
    } else if (e.kind === 'gate') {
      const z = e.r * f.sy * d;
      poly(
        c,
        '#071332',
        a,
        -z * 0.47,
        b,
        -z * 1.5,
        b + l * 7,
        -z * 1.5,
        b + l * 2,
        -z * 0.8,
        b + l * 2,
        z * 0.8,
        b + l * 7,
        z * 1.5,
        b,
        z * 1.5,
        a,
        z * 0.47
      );
      for (const s of [-1, 1]) {
        line(c, a, s * z * 0.45, b, s * z * 1.5, color, l * 0.7);
        line(c, b, s * z * 1.5, b + 6 * l, s * z * 1.5, color, l * 0.65);
        line(c, b, s * z * 1.8, b + h, s * z * 1.8, '#54daff5f', l * 0.42);
        line(c, b, s * z * 0.62, a + l * 3, 0, '#fff', l * 0.79);
      }
    }
    c.restore();
  }
}
function hazard(c, f, e, x, y, d, t) {
  c.save();
  c.translate(x, y);
  const wave = e.kind === 'wave',
    vertical = wave || Math.abs(e.y) > Math.abs(e.x);
  if (vertical) c.rotate(Math.PI / 2);
  const r = (vertical ? f.sy : f.sx) * e.r * d;
  const span = Math.max(f.h, f.w) * d,
    l = f.s * d * 0.014;
  for (const sign of [-1, 1]) {
    if (!wave && sign * (vertical ? e.y : e.x) > 0) continue;
    c.save();
    c.scale(sign, 1);
    c.beginPath();
    for (let i = -40; i <= 40; i++) {
      const u = i / 40;
      const q = r + l * (1.7 + (wave ? 1.5 * (1 + Math.sin(u * 19 + t * 7)) : Math.abs(u) * 6));
      c.lineTo(q, u * span);
    }
    c.strokeStyle = '#ff255c';
    c.lineWidth = l * 1.8;
    c.stroke();
    c.strokeStyle = '#ffceb3';
    c.lineWidth = l * 0.62;
    c.stroke();
    c.lineTo(span, span);
    c.lineTo(span, -span);
    c.closePath();
    const g = c.createLinearGradient(r, 0, r + l * 24, 0);
    g.addColorStop(0, '#d41a58d4');
    g.addColorStop(1, '#840f4e3b');
    c.fillStyle = g;
    c.fill();
    if (!wave)
      for (let i = -8; i <= 8; i++) {
        line(c, r + 5 * l, i * l * 9, r + 13 * l, (i * 9 + 5) * l, '#ff6980a0', l * 1.6);
      }
    c.restore();
  }
  c.restore();
}
function rim(c, x, y, rx, ry, l, color, phase, first) {
  arc(c, x, y, rx, ry, '#061433', l * 3.1);
  arc(c, x, y, rx, ry, color, l * 1.34);
  arc(c, x, y, rx, ry, 'white', l * 0.41);
  if (!first) return;
  for (let i = 0; i < 4; i++) {
    const a = (i * tau) / 4 + phase;
    arc(c, x, y, rx + l * 2.35, ry + l * 2.35, color, l * 0.68, a - 0.43, a + 0.43);
    const u = Math.cos(a),
      v = Math.sin(a);
    line(c, x + u * (rx + l * 2), y + v * (ry + l * 2), x + u * (rx + l * 3.5), y + v * (ry + l * 3.5), '#fff', l * 0.82);
  }
  line(c, x - l, y, x + l, y, 'white', l * 0.45);
  line(c, x, y - l, x, y + l, 'white', l * 0.45);
}
function gate(c, f, e, t, game, first) {
  const dt = e.time - t;
  if (dt > e.approach || dt < -0.08) return;
  const d = depth(dt, e.approach),
    p = d + (1 - d) * clamp(1.48 - dt * 1.6);
  const rx = f.sx * e.r * d,
    ry = f.sy * e.r * d;
  const x = f.x + e.x * f.sx * p,
    y = f.z + (f.y + e.y * f.sy - f.z) * p;
  const ring = e.kind === 'ring',
    portal = e.kind === 'portal';
  const color = ring ? '#ffc348' : portal ? '#ffa0fc' : '#57faff';
  const l = Math.max(1, f.s * 0.012 * d);
  c.save();
  c.globalAlpha = clamp((e.approach - dt) * 3) * clamp(1 + dt / 0.08) * (first ? 1 : 0.24 + d * 0.42);
  if (e.kind === 'wall' || e.kind === 'wave') hazard(c, f, e, x, y, d, t);
  else if (!ring) ribs(c, f, e, t, x, y, d, color);
  if (portal) {
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12 + t * 0.3;
      arc(c, x, y, rx * 1.5, ry * 1.8, '#ffa0fc82', l * 1.64, a, a + 0.4);
      arc(c, x, y, rx * 1.72, ry * 2, '#fccbff92', l * 0.46, a, a + 0.44);
    }
  }
  rim(c, x, y, rx, ry, l, color, ring ? t * 0.85 : portal ? -t : 0, first);
  if (first && dt < 1) {
    const k = 1 + dt * 0.65;
    arc(c, x, y, rx * k, ry * k, color, l * 0.52);
  }
  c.restore();
}
function flow(c, f, e, t, game, first) {
  if (e.time - t > e.approach || t > e.end) return;
  const begin = Math.max(e.time, t),
    end = Math.min(t + e.approach, e.end);
  const color = '#74ffe6';
  c.save();
  c.globalAlpha = (first ? 1 : 0.42) * clamp((t + e.approach - e.time) * 3);
  // Sample rails in musical seconds. Hoops move past the ship rather
  // than being glued to the camera during the sustained passage.
  for (let side of [-1, 1]) {
    c.beginPath();
    for (let at = end; at >= begin - 0.06; at -= 0.06) {
      const u = Math.max(begin, at),
        d = depth(u - t, e.approach),
        p = pilotTarget(e, u, game.scratch);
      c.lineTo(f.x + (p.x + e.r * side) * f.sx * d, f.z + (f.y + p.y * f.sy - f.z) * d);
    }
    c.lineWidth = f.s * 0.024;
    c.strokeStyle = '#1cefff4a';
    c.stroke();
    c.lineWidth = f.s * 0.006;
    c.strokeStyle = color;
    c.stroke();
  }
  for (let at = e.end; at > begin + 0.08; at -= 0.31) {
    if (at > end) continue;
    const d = depth(at - t, e.approach),
      p = pilotTarget(e, at, game.scratch);
    const x = f.x + p.x * f.sx * d,
      y = f.z + (f.y + p.y * f.sy - f.z) * d;
    arc(c, x, y, f.sx * e.r * d, f.sy * e.r * d, '#6cffee75', Math.max(1, d * f.s * 0.006));
  }
  const d = depth(begin - t, e.approach),
    p = pilotTarget(e, begin, game.scratch);
  rim(
    c,
    f.x + p.x * f.sx * d,
    f.z + (f.y + p.y * f.sy - f.z) * d,
    f.sx * e.r * d,
    f.sy * e.r * d,
    f.s * 0.011 * d,
    t < e.time || game.zen || game.precision(e, game.clock) ? color : '#ff9c5d',
    0,
    first
  );
  c.restore();
}
function burst(c, f, fx, t) {
  const p = clamp((t - fx.t) / (fx.portal ? 1.3 : 0.56));
  if (p === 1) return;
  c.globalAlpha = (1 - p) ** 2;
  const x = f.x + fx.x * f.sx,
    y = f.y + fx.y * f.sy;
  const color = fx.portal ? '#ff8aff' : fx.perfect ? '#fff5b4' : fx.pass ? '#79fff8' : '#ff5362';
  arc(c, x, y, f.s * (0.11 + p * 0.62), f.s * (0.08 + p * 0.48), color, 3);
  if (reduced || (!fx.perfect && !fx.portal)) return;
  const n = fx.portal ? 52 : 16;
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n,
      r = f.s * (0.1 + p * (fx.portal ? 1.3 : 0.46) * (1 + Math.cos(i * 13.9) * 0.3));
    const u = r * Math.cos(a) * 1.6,
      v = r * Math.sin(a);
    line(c, x + u, y + v, x + u * 1.32, y + v * 1.32, i % 3 ? color : 'white', f.s * 0.006);
  }
}
export function paintPilot(c, w, h, t, heard, game) {
  const f = field(w, h),
    events = game.chart.events;
  c.save();
  c.lineCap = c.lineJoin = 'round';
  c.fillStyle = '#06102b36';
  c.fillRect(0, 0, w, h);
  // Visual lead and input compensation can differ. The render cursor
  // therefore advances separately from the scoring cursor.
  let first = game.index;
  while (first && events[first - 1].end >= t) first--;
  while (first < events.length && events[first].end < t) first++;
  for (let i = events.length - 1; i >= first; i--) {
    const e = events[i];
    if (e.kind === 'flow') flow(c, f, e, t, game, i === first);
    else gate(c, f, e, t, game, i === first);
  }
  const x = f.x + game.vx * f.sx,
    y = f.y + game.vy * f.sy;
  const beat = game.chart.beats?.findLast(b => b <= t) ?? -Infinity;
  const pulse = Math.exp(-8 * (t - beat));
  const span = f.s * (w > h ? 0.195 : 0.15);
  for (const fx of game.effects) burst(c, f, fx, heard);
  c.globalAlpha = 1;
  const last = game.effects.at(-1);
  paintShip(
    c,
    x,
    y,
    span,
    game.color,
    t,
    game.bank,
    game.pitch,
    pulse,
    game.feedback.power,
    last && !last.pass && heard - last.t < 0.18
  );
  c.restore();
}
