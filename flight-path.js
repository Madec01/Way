import { clearSection, depth, flightTime, flightDistance } from './flight-physics.js';
// Centred flight coordinates. Y grows downwards. Shared by editor, scoring and 3D.
export const gateKinds = ['ring', 'door', 'pillar', 'bridge', 'barrier', 'drone', 'portal'];
function tangent(path, i, k) {
  const p = path[i],
    a = path[i - 1],
    b = path[i + 1];
  if (!a || !b) return 0;
  const u = (p[k] - a[k]) / (p.time - a.time),
    v = (b[k] - p[k]) / (b.time - p.time);
  // Harmonic mean prevents overshoot, including across unequal beat lengths.
  return u * v <= 0 ? 0 : (2 * u * v) / (u + v);
}
function interpolate(path, i, k, u) {
  const a = path[i],
    b = path[i + 1],
    dt = b.time - a.time;
  return (
    a[k] +
    (b[k] - a[k]) * u * u * (3 - 2 * u) +
    dt * u * (1 - u) * ((1 - u) * tangent(path, i, k) - u * tangent(path, i + 1, k))
  );
}
export function samplePath(path, t) {
  let i = 0,
    j = path.length - 1;
  while (j - i > 1) {
    const m = (i + j) >> 1;
    if (t < path[m].time) j = m;
    else i = m;
  }
  const u = Math.max(0, Math.min(1, (t - path[i].time) / (path[j].time - path[i].time)));
  return { x: interpolate(path, i, 'x', u), y: interpolate(path, i, 'y', u) };
}
// The derivative of a cubic is quadratic. Bound speed by the convex hull
// of both half-curves, acceleration by its endpoint values (linear).
export function motionBounds(path, i) {
  const a = path[i],
    b = path[i + 1],
    dt = b.time - a.time;
  const [x, y] = ['x', 'y'].map(k => {
    const p = tangent(path, i, k),
      q = tangent(path, i + 1, k),
      m = (3 * (b[k] - a[k])) / dt - p - q;
    return [p, (p + m) / 2, (q + m) / 2, q, (2 * (m - p)) / dt, (2 * (q - m)) / dt];
  });
  const v = x.map((n, j) => Math.hypot(n, y[j]));
  return { speed: Math.max(...v.slice(0, 4)), acceleration: Math.max(v[4], v[5]) };
}
export function validateFlight(chart, duration, table = chart.distance) {
  const { path, gates } = chart;
  if (!Array.isArray(path) || path.length < 2 || path[0].time !== 0 || Math.abs(path.at(-1).time - duration) > 0.001)
    return 'Couvrir toute la durée du master.';
  const valid = p => [p.time, p.x, p.y].every(Number.isFinite) && Math.max(Math.abs(p.x), Math.abs(p.y)) <= 0.92;
  for (const [i, p] of path.entries()) {
    if (!valid(p)) return 'Coordonnées hors champ.';
    if (!i) continue;
    if (p.time - path[i - 1].time < 0.2) return 'Points trop rapprochés à ' + p.time + ' s.';
    const { speed, acceleration } = motionBounds(path, i - 1);
    if (speed > 4.3 || acceleration > 64) return 'Virage trop brusque avant ' + p.time + ' s.';
  }
  if (!Array.isArray(gates) || !gates.length) return 'Aucun passage.';
  for (const [i, g] of gates.entries()) {
    if (
      !valid(g) ||
      !Number.isFinite(g.intensity) ||
      g.intensity < 0 ||
      g.intensity > 1 ||
      !gateKinds.includes(g.kind) ||
      !(g.r >= 0.2 && g.r <= 0.75)
    )
      return 'Ouverture invalide à ' + g.time + ' s.';
    if (g.time - (gates[i - 1]?.time ?? 0) < 0.339 || g.time >= duration)
      return 'Passages trop proches ou hors musique à ' + g.time + ' s.';
    const p = samplePath(path, g.time);
    if (Math.hypot(g.x - p.x, g.y - p.y) > 0.35 * g.r) return 'Passage éloigné du tracé à ' + g.time + ' s.';
    if (['dash', 'slalom', 'dive'].includes(g.move) && (!(g.span > 0) || !(Math.hypot(g.dx, g.dy) >= 0.14)))
      return 'Déplacement trop court pour cette figure à ' + g.time + ' s.';
    if (table) {
      const d = flightDistance(table, g.time);
      for (let j = -10; j <= 10; j++) {
        const t = flightTime(table, d + (j * depth[g.kind]) / 10);
        const pos = samplePath(path, t);
        if (!clearSection(g, pos.x, pos.y, t, table)) return 'Structure sur le trajet à ' + g.time + ' s.';
      }
    }
    // Permit a 65 ms timing error crossing the thickest gate.
    for (const shift of [-0.065, 0.065]) {
      const q = samplePath(path, g.time + shift);
      if (Math.hypot(g.x - q.x, g.y - q.y) > 0.8 * g.r) return 'Marge insuffisante à ' + g.time + ' s.';
    }
  }
  for (const e of chart.effects ?? []) {
    if (
      !Number.isFinite(e.time) ||
      e.time < 0 ||
      e.time > duration ||
      !['pulse', 'boost', 'wave'].includes(e.kind) ||
      !Number.isFinite(e.intensity) ||
      e.intensity < 0 ||
      e.intensity > 1
    )
      return 'Effet hors limites.';
  }
  return '';
}
