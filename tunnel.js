import { geometry, target, directionAngle } from './orbs.js';
const canvas = document.querySelector('canvas'),
  c = canvas.getContext('2d', { alpha: false });
const colors = { tap: '#23eaff', cut: '#ff3959', hold: '#ffb830', flow: '#b665ff' };
const tau = Math.PI * 2,
  clamp = x => Math.min(1, Math.max(0, x));
const bg = new Image(),
  orb = new Image(),
  textures = {};
bg.src = 'rift.png';
orb.src = 'orb.png';
export const ready = Promise.all([bg.decode(), orb.decode()]).then(() => {
  // Bake three small textures once, keeping the white specular detail.
  for (const kind of ['tap', 'cut', 'hold']) {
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
        data[i] = u;
        data[i + 1] = 0.59 * b + 0.41 * r;
        data[i + 2] = r;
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
const durations = { drop: 5, rise: 1.5, halo: 1, silence: 0.7 };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Cues live on the song timeline. All envelopes are evaluated at t, including
// when auditioning a passage backwards. No frame counters or tempo fallback.
function music(t, beats, fx) {
  const m = { impact: 0, pulse: 0, bass: 0, kick: 0, snare: 0, intensity: 0, rise: 0, drop: 0, halo: 0, silence: 0 };
  if (beats?.length) {
    let l = 0,
      r = beats.length;
    while (l < r) {
      const mid = (l + r) >>> 1;
      if (beats[mid] <= t) l = mid + 1;
      else r = mid;
    }
    if (l) m.pulse = Math.exp(-9 * (t - beats[l - 1]));
  }
  for (const cue of fx) {
    if (cue.time > t) break;
    const age = t - cue.time,
      strength = clamp(cue.value ?? 1);
    const duration = cue.end > cue.time ? cue.end - cue.time : (durations[cue.type] ?? 1);
    const p = age / duration;
    switch (cue.type) {
      case 'intensity':
        m.intensity = cue.end > cue.time && cue.end < t ? 0 : strength;
        break;
      case 'kick':
        if (age < 0.36) {
          m.kick = strength * (1 - age / 0.36) ** 2;
          m.step = age / 0.36;
        }
        break;
      case 'snare':
        if (age < 0.18) {
          m.snare = strength * (1 - age / 0.18) ** 2;
          m.side = Math.round(cue.time * 10) % 2 ? 1 : -1;
        }
        break;
      case 'bass':
        if (cue.end > t || age < 1) m.bass = Math.max(m.bass, strength * Math.exp(-5 * age), cue.end > t ? strength * 0.48 : 0);
        break;
      case 'rise':
        if (p < 1) {
          m.rise = strength * Math.sin(Math.PI * p);
          m.climb = p;
        }
        break;
      case 'drop':
        if (p < 1) {
          m.drop = strength * clamp((1 - p) * 6);
          m.impact = m.drop * Math.exp(-3 * age);
        }
        break;
      case 'halo':
        if (p < 1) m.halo = Math.max(m.halo, strength * clamp((1 - p) * 8));
        break;
      case 'silence':
        if (p < 1) m.silence = Math.max(m.silence, strength);
        break;
    }
  }
  for (const k of ['impact', 'pulse', 'bass', 'kick', 'snare', 'rise', 'drop', 'intensity', 'halo']) m[k] *= 1 - m.silence;
  return m;
}

function portal(t, beats, fx, preview) {
  const m = music(t, beats, fx);
  const width = Math.max(W, H * 1.35);
  const pulse = m.pulse * 0.36 + m.bass * 0.56 + m.kick * 0.18;
  c.save();
  if (!reduced) {
    // Scale only the backdrop around its vanishing point, never touch cues.
    const k = 1 + 0.035 * m.bass + 0.062 * m.impact;
    c.translate(X, Y);
    c.scale(k, k);
    c.translate(-X, -Y);
  }
  c.drawImage(bg, (W - width) / 2, 0, width, H);
  c.restore();
  const shade = c.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, '#00091ad9');
  shade.addColorStop(0.37, '#00061926');
  shade.addColorStop(1, '#01051aaf');
  c.fillStyle = shade;
  c.fillRect(0, 0, W, H);
  if (m.drop) {
    // Warm horizon and violet architecture switch the passage's palette.
    c.save();
    const wash = c.createLinearGradient(0, 0, 0, H);
    wash.addColorStop(0, '#5f1489');
    wash.addColorStop(0.37, '#ff5734');
    wash.addColorStop(0.55, '#be2eff');
    wash.addColorStop(1, '#202379');
    c.globalCompositeOperation = 'color';
    c.globalAlpha = m.drop * 0.79;
    c.fillStyle = wash;
    c.fillRect(0, 0, W, H);
    c.restore();
  }
  if (m.silence) {
    c.save();
    c.globalAlpha = 0.38 * m.silence;
    c.fillStyle = '#060c20';
    c.fillRect(0, 0, W, H);
    c.restore();
  }
  if (m.halo) glow(X, Y, V * 0.62, '#ac66ff', 0.52 * m.halo);
  if (reduced) return;

  const walls = m.drop > 0.45 ? '#bf7dff' : '#1edcff';
  const edge = m.drop > 0.45 ? '#ff9859' : '#ff3b48';
  glow(X, Y, V * (0.41 + m.bass * 0.19), m.drop > 0.45 ? '#ff9d6a' : '#16bfff', pulse * 0.47 + 0.29 * m.drop);
  // Continuous travel is in seconds. Beat and analysis data drive accents.
  const travel = t * 0.24;
  c.save();
  c.globalCompositeOperation = 'lighter';
  const bright = 1 - m.silence;
  for (let i = 0; i < 5; i++) {
    const z = ((i + 5 - (((travel % 1) + 1) % 1)) % 5) + 0.16;
    const k = 0.19 / z;
    const rx = k * width,
      ry = k * H * 1.38;
    const a = [
      [X - rx * 0.82, Y],
      [X - rx * 0.44, Y - ry],
      [X + rx * 0.44, Y - ry],
      [X + rx * 0.82, Y],
    ];
    for (let j = 0; j < 3; j++) {
      const col = j === 1 ? edge : walls;
      c.globalAlpha = bright * (0.12 + 0.18 * pulse);
      line(...a[j], ...a[j + 1], col, k * V * 0.042);
      c.globalAlpha = bright * (0.45 + 0.27 * m.drop);
      line(...a[j], ...a[j + 1], col, Math.max(1, k * V * 0.006));
    }
  }

  if (m.kick) {
    // A floor reflection fans out towards the player on each kick.
    const step = Math.sqrt(m.step);
    c.save();
    c.translate(X, Y + step * (H - Y));
    c.scale(1, 0.135);
    c.globalAlpha = 0.82 * m.kick;
    glow(0, 0, V * (0.35 + step), walls, 0.9);
    for (const s of [-1, 1]) {
      line(0, 0, s * W * 0.62 * step, 0, '#e3fcff', V * 0.036);
      line(0, -V * 0.12, s * W * 0.53 * step, -V * 0.12, walls, V * 0.024);
    }
    c.restore();
  }
  if (m.snare) {
    c.globalAlpha = m.snare;
    const x = X + m.side * W * 0.345,
      y = 0.29 * H;
    glow(x, y, V * 0.21, edge, 0.91);
    line(x, y, x - 0.072 * V * m.side, y - 0.129 * V, '#ffe5f2', V * 0.009);
    line(x, y, x + 0.03 * V * m.side, y + 0.053 * V, edge, V * 0.016);
  }
  if (m.rise) {
    c.globalAlpha = m.rise;
    for (const s of [-1, 1]) {
      const x = X + s * W * (0.155 + 0.18 * m.climb);
      const y = H * (0.68 - 0.62 * m.climb);
      glow(x, y, 0.16 * V, '#81eaff', 0.6);
      for (let j = 0; j < 6; j++) line(x + j * s * V * 0.028, y, x + j * s * V * 0.028, y + (0.05 + j * 0.032) * V, walls, 2);
    }
  }
  const density = preview ? 0.49 : m.intensity;
  const count = bright * (24 + 85 * density + 37 * m.drop);
  for (let i = 0; i < count; i++) {
    const p = (((i * 0.618 + travel * 0.7) % 1) + 1) % 1,
      angle = i * 4.12;
    const dx = Math.cos(angle) * W * 0.72,
      dy = Math.sin(angle) * H * 0.8;
    const tip = p + p * p * (0.035 + 0.035 * density + 0.09 * m.drop);
    c.globalAlpha = p * 0.78 * Math.min(1, count - i) * bright;
    line(X + dx * p, Y + dy * p, X + dx * tip, Y + dy * tip, i % 3 ? walls : edge, 1 + p);
  }
  c.restore();
}
// A slice is drawn in the very same screen-space direction the judge tests.
function arrow(x, y, r, direction, side) {
  c.save();
  c.translate(x, y);
  c.rotate(directionAngle(direction ?? (side < 0 ? 'up-left' : 'up-right')));
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-r * 0.48, 0);
  c.lineTo(r * 0.48, 0);
  c.moveTo(r * 0.086, -r * 0.394);
  c.lineTo(r * 0.48, 0);
  c.lineTo(r * 0.086, r * 0.394);
  c.strokeStyle = '#570423b0';
  c.lineWidth = r * 0.24;
  c.stroke();
  c.strokeStyle = 'white';
  c.lineWidth = r * 0.146;
  c.stroke();
  c.restore();
}

function label(x, y, r, text, ink, lit = false, path) {
  c.save();
  const size = Math.max(12, Math.min(20, r * 0.282));
  c.font = 'italic 700 ' + size + 'px Barlow, sans-serif';
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  const width = c.measureText(text).width + size * 1.5;
  // Keep prompts outside the gesture and below the HUD when a ribbon ends high.
  if (path) {
    const shift = width * 0.5 + r * (text === 'POSE' ? 1.25 : 0.86);
    const dx = x < X ? shift : -shift;
    const dy = 1.05 * r;
    const placements = [
      [x, y - dy],
      [x + dx, y],
      [x - dx, y],
      [x, y + dy],
    ];
    const clear = placements.find(
      ([a, b]) =>
        a > width / 2 &&
        a < W - width / 2 &&
        b > Math.max(0.135 * H, 60) &&
        b < H - size &&
        !path.some(p => Math.abs(p.x - a) < width / 2 + r * 0.49 && Math.abs(p.y - b) < r * 0.49 + size * 0.76)
    );
    [x, y] = clear ?? placements[1];
  }
  x = Math.max(width / 2 + 4, Math.min(W - width / 2 - 4, x));
  y = Math.max(size, Math.min(H - size, y));
  c.beginPath();
  c.roundRect(x - width / 2, y - size * 0.765, width, size * 1.53, size * 0.28);
  c.fillStyle = lit ? ink : '#06081eec';
  c.fill();
  c.lineWidth = 1.35;
  c.strokeStyle = ink;
  c.stroke();
  c.fillStyle = lit ? '#161432' : 'white';
  c.fillText(text, x, y);
  c.restore();
}

function sustain(n, t, p, u, v, R) {
  const active = n.id != null;
  const total = n.end - n.time;
  const progress = clamp((t - n.time) / total);
  const release = active && n.end - t <= (n.releaseWindow ?? 0.1);
  const amber = colors.hold;
  ring(u, v, R * 0.35, 'white', R * 0.098);
  ring(u, v, R * 0.145, 'white', R * 0.074);
  if (active) {
    // Let the circumference finish exactly at the release beat.
    ring(u, v, R * 1.21, '#190b29', R * 0.175);
    ring(u, v, R * 1.21, amber + '80', R * 0.109);
    ring(u, v, R * 1.21, release ? '#8affe4' : amber, R * 0.127, progress);
    ring(u, v, R * 1.21, 'white', R * 0.046, progress);
    line(u, v - R * 1.35, u, v - R * 1.06, 'white', R * 0.065);
    if (release) ring(u, v, R * 1.36, '#bbfff6', R * 0.049);
  }
  if (p > 0.29) {
    const seconds = active ? Math.max(0, n.end - t) : total;
    const text = n.outside != null && active ? 'REVIENS' : release ? 'RELÂCHE' : seconds.toFixed(1).replace('.', ',') + ' s';
    label(u, v - R * 1.49 - Math.max(9, R * 0.2), R, text, release ? '#94ffe7' : amber, release);
  }
}

// Reuse every authored corner and its absolute timestamp. Small direction
// marks are spaced by arc length, even across sparsely sampled segments.
const ribbons = new WeakMap();
function sample(n) {
  const old = ribbons.get(n);
  if (old?.W === W && old.H === H) return old;
  const total = n.end - n.time;
  const r = geometry(W, H, n.side).r;
  const points = n.path.map(p => ({ x: W * p.x, y: H * p.y, u: (p.time - n.time) / total }));
  const marks = [];
  let length = 0,
    next = r * 0.93;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i];
    const dx = b.x - a.x,
      dy = b.y - a.y,
      d = Math.hypot(dx, dy);
    while (d > 0 && length + d > next) {
      const p = (next - length) / d;
      marks.push({ x: a.x + p * dx, y: a.y + p * dy, u: a.u + p * (b.u - a.u), angle: Math.atan2(dy, dx) });
      next += r * 0.83;
    }
    length += d;
  }
  const last = points.at(-1);
  const visible = marks.filter((m, i) => {
    const before = i ? marks[i - 1] : points[0];
    return (
      Math.hypot(before.x - m.x, before.y - m.y) > r * 0.48 &&
      Math.hypot(last.x - m.x, last.y - m.y) > r * (n.finishDirection ? 0.79 : 0.56)
    );
  });
  const data = { W, H, points, r, marks: visible };

  ribbons.set(n, data);
  return data;
}

// Project the finger within the accepted time neighbourhood. On a loop this
// avoids lighting the wrong branch. A missed contact freezes the earned trail.
function traced(n, points) {
  const valid = clamp(n.progress ?? 0);
  if (!valid || n.outside != null || !Number.isFinite(n.fingerX) || !Number.isFinite(n.fingerY)) return valid;
  const min = Math.max(0, valid - 0.26 / (n.end - n.time));
  const tip = target(W, H, n, n.time + valid * (n.end - n.time));
  let nearest = valid,
    error = (n.fingerX * W - tip.x) ** 2 + (n.fingerY * H - tip.y) ** 2;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i];
    if (a.u > valid) break;
    if (b.u < min) continue;
    const x = n.fingerX * W - a.x,
      y = n.fingerY * H - a.y;
    const dx = b.x - a.x,
      dy = b.y - a.y;
    const u = clamp((x * dx + y * dy) / (dx * dx + dy * dy || 1));
    const onPath = a.u + u * (b.u - a.u);
    if (onPath < min || onPath > valid) continue;
    const d = (x - u * dx) ** 2 + (y - u * dy) ** 2;
    if (d < error) {
      error = d;
      nearest = onPath;
    }
  }
  return nearest;
}

function flow(n, t) {
  const cache = sample(n);
  const { points, r, marks } = cache;
  const start = points[0],
    end = points.at(-1);
  const total = n.end - n.time;
  const clock = clamp((t - n.time) / total);
  const active = n.id != null,
    crossed = active ? traced(n, points) : 0;
  const lost = active && n.outside != null;
  const zone = lost ? '#ff794c' : '#c787ff';
  const release = active && n.end - t <= (n.releaseWindow ?? 0.1);
  const ink = active ? '#63ffe2' : '#dbacff';
  c.save();
  c.globalAlpha = clamp((t - n.time + 1.65) * 6.8);
  c.lineJoin = 'round';
  c.lineCap = 'butt';

  function point(u) {
    const p = target(W, H, n, n.time + total * u);
    return [p.x, p.y];
  }
  function path(from, to) {
    const segment = new Path2D();
    segment.moveTo(...point(from));
    for (const p of points) {
      if (p.u >= to) break;
      if (p.u > from) segment.lineTo(p.x, p.y);
    }
    segment.lineTo(...point(to));
    return segment;
  }
  function track(segment, width, color) {
    c.strokeStyle = color;
    c.lineWidth = r * width;
    c.stroke(segment);
  }

  const ribbon = (cache.ribbon ??= path(0, 1));
  // A dark inset isolates the path even over the tunnel's white vanishing point.
  track(ribbon, 0.86, '#8f49ff47');
  track(ribbon, 0.636, '#160a35');
  track(ribbon, 0.55, '#dcafff');
  track(ribbon, 0.498, '#512491');
  track(ribbon, 0.368, '#8530d0');
  track(ribbon, 0.22, '#b74ef6');

  // The tail is earned by contact. Time alone can never fill the ribbon.
  if (crossed) {
    const lit = path(0, crossed);
    track(lit, 0.693, '#27ffd066');
    track(lit, 0.532, '#9affef');
    track(lit, 0.425, '#07868e');
    track(lit, 0.241, '#14efd7');
    track(lit, 0.097, '#effffe');
  }

  // A wide illuminated interval in musical time, with flat ends, not a cursor.
  const span = Math.min(0.35, Math.max(0.108, 0.275 / total));
  if (t >= n.time || active) {
    const a = Math.max(0, clock - span),
      b = Math.min(1, clock + span);
    const band = path(a, b);
    track(band, 1.11, zone + '3b');
    track(band, 0.92, zone + '94');
    track(band, 0.715, zone);
    track(band, 0.51, lost ? '#ffba7a' : '#e9d0ff');
    track(band, 0.233, '#fff');
  }
  // Direction marks remain locked to the drawing. They don't chase the beat.
  for (const mark of marks) {
    c.save();
    c.translate(mark.x, mark.y);
    c.rotate(mark.angle);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-0.068 * r, -0.132 * r);
    c.lineTo(0.071 * r, 0);
    c.lineTo(-0.068 * r, 0.132 * r);
    const highlight = mark.u <= crossed || (active && Math.abs(mark.u - clock) < span);
    c.strokeStyle = highlight ? '#25235b' : '#fff';
    c.lineWidth = r * 0.069;
    c.stroke();
    c.restore();
  }
  function diamond(x, y, w, edge, fill) {
    c.beginPath();
    c.moveTo(x - w, y);
    c.lineTo(x, y - w);
    c.lineTo(x + w, y);
    c.lineTo(x, y + w);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    c.lineWidth = 0.056 * r;
    c.strokeStyle = edge;
    c.stroke();
  }
  // A fixed launch pad. Opposing brackets meet on the first note.
  const pad = (active ? 0.33 : 0.64) * r;
  diamond(start.x, start.y, pad, ink, active ? '#165c67' : '#381278');
  if (!active) {
    c.save();
    c.translate(start.x, start.y);
    c.beginPath();
    c.moveTo(-0.33 * r, 0.12 * r);
    c.bezierCurveTo(-0.095 * r, -0.561 * r, 0.095 * r, 0.561 * r, 0.33 * r, -0.12 * r);
    c.lineWidth = r * 0.094;
    c.lineCap = 'round';
    c.strokeStyle = 'white';
    c.stroke();
    const gap = r * (0.755 + 0.595 * clamp((n.time - t) / 1.65));
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo((gap + r * 0.21) * s, -r * 0.21);
      c.lineTo(gap * s, 0);
      c.lineTo((gap + r * 0.21) * s, r * 0.21);
      c.strokeStyle = n.time - t < 0.15 ? '#fff' : '#dfbfff';
      c.lineWidth = r * 0.07;
      c.stroke();
    }
    c.restore();
    if (n.time - t < 0.16) label(start.x, start.y, r, 'POSE', '#dfbaff', true, points);
  }
  if (n.finishDirection) {
    diamond(end.x, end.y, 0.626 * r, release ? '#fff' : '#ff7098', release ? '#ff294e' : '#981538');
    arrow(end.x, end.y, r * 0.815, n.finishDirection, n.side);
  } else {
    diamond(end.x, end.y, r * 0.42, release ? '#fff' : '#f3d5ff', release ? '#1dead2' : '#320f67');
    diamond(end.x, end.y, r * 0.126, '#fff', '#fff');
  }
  if (lost || release) {
    const [x, y] = lost ? point(clock) : [end.x, end.y];
    label(x, y, r, lost ? 'REVIENS' : n.finishDirection ? 'TRANCHE' : 'RELÂCHE', lost ? '#ff9761' : '#84ffea', true, points);
  }
  c.restore();
}
function ball(n, t, preview) {
  const { x, y, r } = target(W, H, n, t),
    color = colors[n.kind];
  const d = n.time - t;
  const p = preview || n.id != null ? 1 : Math.pow(clamp(1 - d / 1.65), 1.65);
  const u = X + (x - X) * p,
    v = Y + (y - Y) * p,
    R = r * (0.08 + 0.92 * p);
  c.save();
  c.globalAlpha = clamp(p * 6);
  const trail = c.createLinearGradient(X, Y, u, v);
  trail.addColorStop(0, color + '00');
  trail.addColorStop(1, color);
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let j = 1; j <= 4; j++) {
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
  if (p > 0.42 && n.id == null) {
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

  if (n.kind === 'cut') arrow(u, v, R, n.direction, n.side);
  if (n.kind === 'hold') sustain(n, t, p, u, v, R);
  c.restore();
}
function burst({ note: n, time, hit }, t) {
  const p = (t - time) / 0.43;
  if (p < 0 || p > 1) return;
  const { x, y, r } = target(W, H, n, n.kind === 'flow' && hit ? n.end : time),
    color = hit ? (n.kind === 'flow' ? '#72ffea' : colors[n.kind]) : '#ff633a';
  c.save();
  c.globalAlpha = 1 - p;
  glow(x, y, r * 1.7, color, 0.65);
  if (n.kind !== 'flow') ring(x, y, r * (1 + p * 0.8), color, r * 0.07 * (1 - p));
  if (hit && !reduced) {
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4,
        k = r * (0.65 + (1 - (1 - p) ** 3) * (1 + (i % 6) * 0.3)),
        dx = Math.cos(a) * k,
        dy = Math.sin(a) * k;
      line(x + dx, y + dy, x + dx * 1.16, y + dy * 1.16, i % 3 ? color : 'white', 2 + (i % 3));
    }
    if (n.kind === 'cut' || n.sliced) {
      c.translate(x, y);
      c.rotate(n.angle);
      if (!n.sliced)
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
export function render(t, notes, bursts, preview = false, beats, fx = []) {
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
  portal(t, beats, fx, preview);
  if (preview) {
    c.save();
    c.translate(0, H * (W < H ? -0.24 : W / H < 1.6 ? -0.29 : -0.075));
    for (const side of [-1, 1]) ball({ time: t, side, kind: side < 0 ? 'tap' : 'cut' }, t, true);
    c.restore();
    return;
  }
  for (const side of [-1, 1]) {
    if (notes.some(n => n.side === side && !n.done && n.kind === 'flow' && n.time - t < 1.65)) continue;
    const { x, y, r } = geometry(W, H, side);
    ring(x, y, r * 1.07, '#b1ebff60', 1.5);
  }
  for (let i = notes.length - 1; i >= 0; i--) {
    const n = notes[i];
    if (n.done || n.time - t > 1.65) continue;
    if (n.kind === 'flow') flow(n, t);
    else ball(n, t, false);
  }
  for (const b of bursts) burst(b, t);
}
