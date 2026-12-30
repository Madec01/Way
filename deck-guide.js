import { point } from './deck.js';
const tone = { tap: '#38cfff', cut: '#ff405b', hold: '#ffc346', flow: '#ba79ff' };
const unit = x => Math.min(1, Math.max(0, x));
export function drawDeck(c, g, t) {
  const { w, h, pads, notes, resonance } = g.deck;
  c.lineJoin = c.lineCap = 'round';
  const line = (col, width) => {
    c.strokeStyle = col;
    c.lineWidth = width;
    c.stroke();
  };
  const ring = (x, y, r, col, width, u = 1) => {
    c.beginPath();
    c.arc(x, y, r, -Math.PI / 2, Math.PI * (2 * u - 0.5));
    line(col, width);
  };
  function arrow(x, y, r, a) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.beginPath();
    c.moveTo(-r * 0.76, 0);
    c.lineTo(r * 0.72, 0);
    c.moveTo(0.05 * r, -0.6 * r);
    c.lineTo(0.72 * r, 0);
    c.lineTo(0.05 * r, 0.6 * r);
    line('#0a0a24', r * 0.37);
    line('#fff', r * 0.21);
    c.restore();
  }
  if (g.deck.dual) {
    for (const p of Object.values(pads)) {
      c.save();
      const r = p.r;
      c.font = 'bold ' + Math.max(11, r * 0.42) + 'px Barlow,sans-serif';
      c.textBaseline = 'middle';
      c.textAlign = 'center';
      function label(text, x, y, col) {
        c.lineWidth = 4;
        c.strokeStyle = '#09112a';
        c.strokeText(text, x, y);
        c.fillStyle = col;
        c.fillText(text, x, y);
      }
      if (!p.note || p.note.time - t > 1.85 || p.note.kind === 'flow') {
        label(p.bank ? 'TIR' : 'TURBO', p.x, p.y, p.bank ? tone.tap : tone.hold);
      }
      if (p.note?.kind !== 'flow' || p.note.time - t > 1.85) {
        label(p.bank ? 'VIRAGE' : 'ALTITUDE', p.cx, p.cy + 1.49 * r, '#ede6ff');
      }
      c.restore();
    }
  }
  for (const s of [-1, 1]) {
    const p = pads[s],
      n = p.note;
    if (!n || n.time - t > 1.9) continue;
    const lead = n.time - t,
      r = p.r,
      col = tone[n.kind];
    c.save();
    c.globalAlpha = unit((1.9 - lead) * 3);
    const flow = n.kind === 'flow',
      a = point(p, n, n.time);
    if (flow) {
      const ribbon = until => {
        c.beginPath();
        c.moveTo(a.x, a.y);
        for (const k of n.path) {
          if (k.time > until) break;
          const b = point(p, n, k.time);
          c.lineTo(b.x, b.y);
        }
        const b = point(p, n, until);
        c.lineTo(b.x, b.y);
      };
      ribbon(n.end);
      line('#100a22de', r * 0.74);
      line('#bd82ff', r * 0.57);
      line('#4a2398', r * 0.42);
      if (n.down != null) {
        ribbon(t);
        line('#e8bcff', r * 0.45);
        line('#ffffff', r * 0.16);
      }
      const end = point(p, n, n.end);
      arrow(end.x, end.y, r * 0.53, Math.atan2(end.y - a.y, end.x - a.x));
      if (lead <= 0 && n.down != null) {
        if (!n.touch || n.value < 0.32) {
          c.setLineDash([6, 6]);
          line('#ffbbcf', r * 0.25);
          c.setLineDash([]);
        }
        c.restore();
        continue;
      }
    }
    const radius = r * (flow ? 0.63 : 0.84);
    ring(a.x, a.y, radius, '#070d25', 5);
    ring(a.x, a.y, radius, col, 3);
    c.beginPath();
    c.arc(a.x, a.y, radius * 0.92, 0, Math.PI * 2);
    c.fillStyle = col + '99';
    c.fill();
    if (lead > 0) {
      const approach = radius + unit(lead / 1.55) * Math.min(r * 0.75, h - a.y - radius - 3);
      ring(a.x, a.y, approach, '#06091eaa', 5);
      ring(a.x, a.y, approach, '#ffffff', 2.2);
      ring(a.x, a.y, radius * 0.98, 'white', 3, unit(1 - lead / 0.56));
      if (g.settings.lesson && n.kind === 'cut') {
        const u = unit(1 - lead / 0.92);
        arrow(p.x + Math.cos(n.direction) * r * u, p.y + Math.sin(n.direction) * r * u, 0.42 * r, n.direction);
      }
    }
    if (n.kind === 'cut') arrow(p.x, p.y, r * 0.79, n.direction);
    if (g.deck.dual && n.kind === 'tap' && lead > 0) {
      const y = p.y - r * 2.35 * unit(lead / 0.68);
      const ball = c.createRadialGradient(p.x - r * 0.13, y - r * 0.14, 0, p.x, y, r * 0.49);
      ball.addColorStop(0, 'white');
      ball.addColorStop(0.52, '#67faff');
      ball.addColorStop(1, '#2362da');
      c.beginPath();
      c.arc(p.x, y, r * 0.47, 0, Math.PI * 2);
      c.fillStyle = ball;
      c.fill();
      line('#caefff', 1.8);
    } else if (n.kind === 'tap' || flow) {
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(a.x, a.y, radius * 0.29, 0, 7);
      c.fill();
    }
    if (n.kind === 'hold') {
      ring(p.x, p.y, radius * 1.14, '#ffeebc', 2.7, 1 - unit((t - n.time) / (n.end - n.time)));
      ring(p.x, p.y, radius * 0.82, '#fff', 4, p.charge);
      c.font = '900 ' + Math.max(11, r * 0.36) + 'px sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#180f15';
      c.fillText(g.deck.dual ? 'TURBO' : n.brake ? 'FREIN' : 'PUSH', p.x, p.y);
    }
    c.restore();
  }
  for (const n of notes) {
    const age = t - n.flash;
    if (!(age >= 0 && age < 0.38)) continue;
    const p = pads[n.side],
      q = point(p, n, n.end),
      u = age / 0.38;
    c.save();
    c.globalAlpha = 1 - u;
    ring(q.x, q.y, p.r * (0.75 + u * 0.88), n.result === 'miss' ? '#ff3651' : tone[n.kind], 4 * (1 - u) + 1);
    c.restore();
  }
  for (const at of resonance)
    if (t >= at && t - at < 0.65) {
      c.save();
      c.globalAlpha = (0.65 + at - t) * 0.6;
      ring(w / 2, h * 0.45, Math.max(w, h) * (t - at), '#fff4c4', 6);
      c.restore();
    }
}
