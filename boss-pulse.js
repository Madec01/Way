import { target } from './orbs.js';
const tau = 2 * Math.PI;
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => clamp(x) ** 2 * (3 - 2 * clamp(x));

// Session-local only. Never transform a map saved in the Atelier.
export function fitThumbs(notes, span) {
  for (const n of notes) if (n.kind === 'flow') n.thumb = span;
}

export class BossPulse {
  waves = [];
  last = null;
  bank = 0;
  dive = 0;
  charge = 0;
  hit(note, time) {
    const pair = this.waves.findLast(
      w =>
        !w.paired &&
        w.kind === note.kind &&
        w.side !== note.side &&
        Math.abs(w.beat - note.time) < 0.035 &&
        time - w.time < 0.4
    );
    if (pair) pair.paired = true;
    this.waves.push({
      note,
      time,
      kind: note.kind,
      beat: note.time,
      side: note.side,
      angle: note.angle,
      paired: !!pair,
      collision: !!pair,
      resonant: !!note.resonant,
    });
    if (this.waves.length > 12) this.waves.shift();
  }
  frame(t, notes, stage, amount, mode, reduced) {
    const dt = this.last === null ? 0 : Math.min(0.1, Math.max(0, t - this.last));
    this.last = t;
    const gain = 1 - Math.exp(-dt * 6);
    this.waves = this.waves.filter(w => t - w.time < 1.12);
    const still = reduced || mode === 'off' || mode === 'stable';
    const held = notes.filter(n => !n.done && n.id != null && (n.kind === 'flow' || n.kind === 'hold'));
    let charge = 0,
      dive = 0,
      angle = 0;
    for (const n of held) {
      if (n.kind === 'hold') {
        charge = Math.max(charge, ease((t - n.down) / Math.max(0.45, n.end - n.down)));
        continue;
      }
      if(n.evo==='breach')continue;
      const duration = n.end - n.time,
        progress = clamp((t - n.time) / duration);
      const arc = Math.sin(Math.PI * progress) ** 2;
      const start = n.path[0],
        end = n.path.at(-1);
      const sign = n.duet === 'twin' ? 1 : n.side;
      const lift = Math.sign(end.y - start.y);
      // A linked pair owns one rotation. A relay banks into its new side.
      if (n.duet === 'twin' && held.some(a => a.duet === 'twin' && a.side < n.side)) continue;
      const origin = n.w ? target(n.w, n.h, n, n.time).x / n.w : start.x;
      const finger = n.fingerX ?? origin;
      const lean = Math.max(-1, Math.min(1, (finger - origin) * 9));
      const roll = mode === 'immersive' && (duration >= 3.2 || n.figure==='orbit') && n.duet !== 'pass' && n.duet !== 'receive';
      const depth = stage.motion ?? 0.75;
      if(n.figure==='fusion'||n.figure==='mirror'){
        charge=Math.max(charge,n.figure==='fusion'?ease(progress):arc);
        dive=arc*.36*depth;
        continue;
      }
      if (roll && depth >= 0.5) {
        angle = sign * tau * ease(progress);
      } else angle = sign * arc * depth * (mode === 'soft' ? 0.56 : 1.55);
      angle += arc * lean * depth * 0.45;
      dive = lift * arc * depth * 0.83;
    }
    const turn = Math.atan2(Math.sin(angle - this.bank), Math.cos(angle - this.bank));
    this.bank += Math.max(-dt * 3.1, Math.min(dt * 3.1, turn * gain));
    this.dive += (dive - this.dive) * gain;
    this.charge += (charge - this.charge) * gain;
    const strength = mode === 'off' ? 0 : amount * (reduced ? 0.2 : 1);
    stage.boss = {
      mode,
      motionFx: this.motionFx,
      t,
      strength,
      held,
      waves: this.waves,
      charge: this.charge,
      roll: still ? 0 : this.bank,
      dive: still ? 0 : this.dive,
    };
    stage.opening = Math.max(stage.opening ?? 0, this.charge * 0.65 * strength);
  }
}

function streak(c, x, y, u, v, width, color) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.stroke();
}
function light(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function slash(c, x, y, size, angle, p, color) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  const reach = size * (0.05 + 0.77 * ease(p * 3));
  const gap = size * 0.046 * Math.sin(p * Math.PI);
  c.beginPath();
  c.moveTo(-reach, 0);
  c.lineTo(0, -gap);
  c.lineTo(reach, 0);
  c.lineTo(0, gap);
  c.closePath();
  c.save();
  c.clip();
  c.globalCompositeOperation = 'source-over';
  const g = c.createLinearGradient(0, -gap, 0, gap);
  g.addColorStop(0, '#ff4979');
  g.addColorStop(0.24, '#531e88');
  g.addColorStop(0.53, '#110f35');
  g.addColorStop(1, '#29eaff');
  c.fillStyle = g;
  c.fillRect(-reach, -gap, 2 * reach, 2 * gap);
  for (let i = 1; i <= 46; i++) {
    const u = (((i * 0.618) % 1) - 0.5) * reach * 1.72,
      v = Math.cos(i * 17 + p) * gap * 0.69;
    streak(c, u, v, u + size * 0.009, v, 1.3, '#ecffff');
  }
  c.restore();
  c.lineWidth = 1.6;
  c.strokeStyle = color;
  c.stroke();
  c.restore();
}

// Painted behind the touch plane. All sizes are relative to the short side.
export function pulseCity(c, w, h, t, b, depth, reduced) {
  if (!b.strength) return;
  const s = Math.min(w, h),
    cx = w * 0.5,
    cy = h * 0.366;
  c.save();
  c.globalCompositeOperation = 'lighter';
  const intensity = b.strength;
  if (depth > 0 && !reduced) {
    // Elevated traffic, then crystalline arches and an aurora at high mastery.
    c.globalAlpha = clamp(depth * 5) * intensity * 0.54;
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? 1 : -1,
        k = (t * 0.24 + i * 0.381) % 1;
      const x = cx + side * w * (0.06 + 0.54 * k * k),
        y = cy + h * Math.sin(i * 37) * 0.32 * k;
      streak(c, x, y, x - side * s * 0.084 * k, y - h * Math.sin(i * 37) * 0.025, 1.7, i % 3 ? '#5aefff' : '#ffb579');
    }
    if (depth > 0.6) {
      c.globalAlpha = clamp((depth - 0.6) * 5) * 0.34 * intensity;
      for (let j = 0; j < 3; j++) {
        const d = (t * 0.22 + j / 3) % 1;
        for (const side of [-1, 1]) {
          const x = cx + side * w * (0.11 + 0.54 * d * d);
          streak(c, x, cy - h * d * 0.44, x + side * s * d * 0.29, cy + h * d * 0.49, 1 + 3 * d, '#73ffe9');
        }
      }
    }
    if (depth > 0.8) {
      c.globalAlpha = clamp((depth - 0.8) * 5) * intensity * 0.48;
      for (let i = 0; i < 26; i++) {
        const x = (w * i) / 25;
        light(c, x, h * (0.12 + 0.05 * Math.sin(t * 0.8 + i * 0.38)), s * 0.17, i % 3 ? '#883aff51' : '#13ffef68');
      }
    }
  }
  for (const n of b.held) {
    if (n.kind !== 'hold') continue;
    const a = target(w, h, n, n.time);
    c.globalAlpha = 0.5 * intensity * b.charge;
    light(c, a.x, a.y, s * 0.52, '#ffa744be');
    if (!reduced)
      for (let i = 0; i < 21; i++) {
        const k = 1 - ((t * 0.83 + i * 0.373) % 1),
          theta = i * 2.4 + k * 0.7;
        const x = Math.cos(theta) * s * 0.53,
          y = Math.sin(theta) * s * 0.53;
        streak(c, a.x + x * k, a.y + y * k, a.x + x * (k + 0.043), a.y + y * (k + 0.043), 2, '#ffcd68');
      }
  }
  for (const a of b.waves) {
    const long = a.resonant || a.kind === 'flow' || a.kind === 'hold';
    const p = (t - a.time) / (long ? 1.1 : a.kind === 'cut' ? 0.54 : 0.64);
    if (p < 0 || p >= 1) continue;
    const pos = (!long && a.note.contact) || target(w, h, a.note, long ? a.note.end : a.beat);
    const col = a.resonant
      ? '#fff5b4'
      : a.kind === 'flow'
        ? '#bc85ff'
        : a.kind === 'hold'
          ? '#ffc861'
          : a.kind === 'cut'
            ? '#ff7186'
            : '#52edff';
    c.globalAlpha = clamp(intensity * (1 - p) ** 1.5 * (long ? 0.85 : 0.64));
    if (reduced) {
      light(c, pos.x, pos.y, s * 0.44, col);
      continue;
    }
    if (a.kind === 'cut') {
      slash(c, pos.x, pos.y, Math.hypot(w, h), a.angle ?? 0, p, col);
      if (a.collision) slash(c, cx, cy, h, -Math.PI / 2, p, '#ffaacc');
      continue;
    }
    const k = ease(Math.min(1, p * 1.8));
    const x = pos.x + (cx - pos.x) * k,
      y = pos.y + (cy - pos.y) * k;
    const radius = s * (0.08 + p * (long ? 1.45 : 0.66));
    c.beginPath();
    c.ellipse(x, y, radius * (1 + p), radius * 0.72, 0, 0, tau);
    c.strokeStyle = col + '35';
    c.lineWidth = s * 0.027;
    c.stroke();
    c.strokeStyle = col;
    c.lineWidth = 1.6;
    c.stroke();
    if (long || a.collision) {
      const f = clamp((p - (long ? 0.18 : 0.38)) * 5);
      c.globalAlpha *= f;
      light(c, cx, cy, s * 0.69, col);
      streak(c, 0, cy, w, cy, 2.4, col);
      if (a.resonant) {
        for (const side of [-1, 1]) {
          let x = cx,
            y = cy;
          for (let j = 1; j <= 12; j++) {
            const nx = cx + side * w * 0.044 * j * f,
              ny = cy - h * f * (0.026 * j + 0.045 * Math.sin(j * 13.4 + side));
            streak(c, x, y, nx, ny, 2, col);
            if (j % 3 === 0) streak(c, nx, ny, nx + side * s * 0.074 * f, ny + s * 0.035 * f, 1, '#c7eaff');
            x = nx;
            y = ny;
          }
        }
      }
      for (let i = 0; i < 15; i++) {
        const u = (((i * 0.618) % 1) - 0.5) * w * 1.45;
        streak(c, cx + u * f * 0.75, cy, cx + u * f * 0.78, cy - h * f * (0.03 + 0.23 * ((i * 0.31) % 1)), 1.6, col);
      }
    }
  }
  c.restore();
}
