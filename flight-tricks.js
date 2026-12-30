// Pick real accents, reserving both drops before filling quieter phrases.
export function figures(chart, start, end) {
  const events = [];
  let last = -Infinity;
  const drops = chart.resonance ?? [];
  for (const g of chart.gates) {
    const drop = drops.includes(g.time);
    if (!drop && (g.time - last < 4.6 || g.intensity < 0.72 || drops.some(t => Math.abs(g.time - t) < 3.7))) continue;
    const loop = drop || (g.dy < -0.32 && g.move !== 'slalom');
    last = g.time;
    if (g.time >= start + 0.4 && g.time + (loop ? 1.25 : 0.96) < end)
      events.push({ time: g.time, source: g.sourceId, loop, sign: g.dx > 0 ? -1 : 1, duration: loop ? 1.25 : 0.96 });
  }
  return events;
}

export function drawFigure(c, game, t, w, h) {
  c.clearRect(0, 0, w, h);
  const hit = game.trick;
  const age = t - (hit?.start ?? -10);
  const active = age >= 0 && age < 0.6;
  const cue = active ? hit : game.figures.find(g => g.time >= t - 0.24 && !g.played);
  if (!cue || cue.time - t > 1.55) return;
  const r = Math.min(43, Math.max(28, Math.min(w, h) * 0.081));
  const color = cue.loop ? '#ffbd50' : '#49caff';
  const remaining = Math.max(0, Math.min(1, (cue.time - t) / 1.55));
  const flash = active ? age / 0.6 : 0;
  c.save();
  c.translate(Math.min(w * 0.2, 128), h * 0.74);
  c.globalAlpha = active ? 1 - flash : Math.min(1, (1 - remaining) * 8);
  c.shadowColor = '#030820';
  c.shadowBlur = 6;
  const arc = (radius, fill, line, width) => {
    c.beginPath();
    c.arc(0, 0, radius, 0, Math.PI * 2);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (line) {
      c.lineWidth = width;
      c.strokeStyle = line;
      c.stroke();
    }
  };
  arc(r, '#070d2bd9', color, 2);
  c.shadowColor = color;
  c.shadowBlur = 10;
  arc(r * (1 + flash * 1.15 + remaining * 0.58), null, '#fff', 2);
  if (!active) {
    c.save();
    c.translate(0, -remaining * Math.min(148, h * 0.34));
    const a = r * 0.79;
    const light = c.createRadialGradient(-a * 0.3, -a * 0.4, 0, 0, 0, a);
    light.addColorStop(0, 'white');
    light.addColorStop(0.38, color);
    light.addColorStop(0.88, cue.loop ? '#b6450d' : '#173eac');
    light.addColorStop(1, color);
    arc(a, light, 'white', 1);
    c.restore();
  }
  c.shadowColor = '#02071e';
  c.shadowBlur = 4;
  c.fillStyle = '#fff';
  c.textAlign = 'center';
  c.font = 'italic 800 ' + Math.round(r * 0.47) + 'px Barlow,sans-serif';
  c.strokeStyle = '#060820';
  c.lineWidth = 3;
  const label = active ? (hit.perfect ? 'PERFECT' : 'BIEN') : cue.loop ? 'LOOPING' : 'TONNEAU';
  c.strokeText(label, 0, r + 19);
  c.fillText(label, 0, r + 19);
  c.restore();
}
