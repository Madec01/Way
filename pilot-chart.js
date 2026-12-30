// PILOT v1. Positions are in logical flight units, positive Y down.
// The same passage, with additional secondary accents, in all four editions.
export const pilotModes = {
  accessible: { rank: 0, reach: 0.82, r: 0.405, approach: 3.65, minGap: 1.05 },
  normal: { rank: 1, reach: 0.89, r: 0.335, approach: 3.2, minGap: 0.665 },
  expert: { rank: 2, reach: 1, r: 0.276, approach: 2.95, minGap: 0.405 },
  rift: { rank: 3, reach: 1.1, r: 0.226, approach: 2.65, minGap: 0.38 },
};
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const round = x => Math.round(x * 1e5) / 1e5;

// A raised cosine joins every two control points at rest. The opening
// stays in the convex hull of its endpoints and cannot run away on a bend.
function interpolate(a, b, t, out) {
  const phase = clamp((t - a.time) / (b.time - a.time), 0, 1);
  const u = 0.5 - 0.5 * Math.cos(Math.PI * phase);
  out.x = a.x + (b.x - a.x) * u;
  out.y = a.y + (b.y - a.y) * u;
  return out;
}
export function pilotTarget(event, t, out = {}) {
  const points = event.path;
  if (!points?.length) {
    out.x = event.x;
    out.y = event.y;
    return out;
  }
  let i = 1;
  while (i < points.length - 1 && t > points[i].time) i++;
  return interpolate(points[i - 1], points[i], t, out);
}

// Keep a safety margin beneath keyboard speed 3.2 and leave at least
// 100 ms of transition time for a slow response between individual cues.
const maxSpeed = 2.95,
  maxAcceleration = 13.8;
function available(dt) {
  return Math.min((2 * maxSpeed * dt) / Math.PI, (2 * maxAcceleration * dt * dt) / Math.PI ** 2);
}
function bridge(prev, p, reserve) {
  const dt = p.time - prev.time - reserve;
  if (dt <= 0) throw Error('Temps de transition insuffisant à ' + p.time);
  const dx = p.x - prev.x,
    dy = p.y - prev.y;
  const scale = Math.min(1, available(dt) / Math.max(1e-8, Math.hypot(dx, dy)));
  return { time: p.time, x: round(prev.x + dx * scale), y: round(prev.y + dy * scale) };
}

export function validateCourse(chart) {
  const mode = pilotModes[chart.difficulty];
  const issues = [],
    ids = new Set();
  if (!mode || !Number.isFinite(chart.duration) || chart.duration <= 0 || !chart.events?.length)
    return ['Parcours absent ou invalide'];
  let last = { time: 0, x: 0, y: 0 };
  for (const e of chart.events) {
    if (ids.has(e.id) || !e.id || !['gate', 'ring', 'wave', 'wall', 'portal', 'flow'].includes(e.kind))
      issues.push('Repère invalide ' + e.id);
    ids.add(e.id);
    if (
      !(
        e.time - last.time >= mode.minGap - 1e-6 &&
        e.end >= e.time &&
        e.end <= chart.duration &&
        e.approach >= 2 &&
        e.r >= 0.2 &&
        e.r <= 0.43
      )
    )
      issues.push('Durée ou ouverture invalide ' + e.id);
    if (e.kind === 'flow') {
      if (
        !e.path?.length ||
        e.path.length < 2 ||
        e.path[0].time !== e.time ||
        e.path.at(-1).time !== e.end ||
        e.path[0].x !== e.x ||
        e.path[0].y !== e.y
      )
        issues.push('Courbe discontinue ' + e.id);
    } else if (e.end !== e.time || e.path) issues.push('Durée inattendue ' + e.id);
    for (const [i, p] of (e.path ?? [e]).entries()) {
      const dt = p.time - last.time - (i ? 0 : 0.1);
      if (
        !(
          Math.abs(p.x) <= 0.82 &&
          Math.abs(p.y) <= 0.82 &&
          dt > 0 &&
          Math.hypot(p.x - last.x, p.y - last.y) <= available(dt) + 0.00003
        )
      )
        issues.push('Trajectoire impossible ' + e.id);
      last = p;
    }
  }
  return issues;
}

// Named musical crossings, in seconds of the Boss 1 master. Keep the
// source chart intact so timing and reach validation stay independent.
const volleys = new Set([23.3955, 24.7758, 33.553, 39.537, 43.229, 45.075]);
function mission(e, rank) {
  if (volleys.has(e.time) || (rank === 0 && e.time === 24.0835) || (rank >= 2 && e.time === 55.6874)) return 'shot';
  if (e.kind === 'portal') return 'portal';
  if (e.kind === 'flow') return 'flow';
  if (e.kind === 'wall' || e.kind === 'wave') return 'fence';
  if ([2.2299, 16.9061, 31.735, 40.461, 44.153, 53.381].includes(e.time)) return 'bridge';
  if (e.kind === 'gate') return 'lock';
  return 'pylon';
}

export function buildCourse(data, difficulty = 'normal') {
  if (data.version !== 1 || data.type !== 'rift-pilot' || !Object.hasOwn(pilotModes, difficulty))
    throw Error('Édition PILOT incompatible');
  const mode = pilotModes[difficulty],
    events = [];
  const project = p => ({ time: p.time, x: p.x * mode.reach, y: p.y * mode.reach });
  let last = { time: 0, x: 0, y: 0 };
  for (const raw of data.events) {
    if (raw.minRank > mode.rank) continue;
    const node = bridge(last, project(raw), 0.1);
    const e = {
      ...raw,
      ...node,
      action: mission(raw, mode.rank),
      r: round(clamp(mode.r * raw.opening, 0.2, 0.42)),
      approach: round(mode.approach + raw.preview),
    };
    last = node;
    if (raw.kind === 'flow') {
      e.path = [node];
      for (const p of raw.path.slice(1)) {
        last = bridge(last, project(p), 0);
        e.path.push(last);
      }
    }
    events.push(e);
  }
  const course = { ...data, difficulty, events };
  const problems = validateCourse(course);
  if (problems.length) throw Error(problems.join(', '));
  return course;
}
