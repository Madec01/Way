// Integral of velocity in world units. The same table anchors the city,
// both cameras, the editor, the tunnel ribs and every collision plane.
export function flightDistance(table, t) {
  const u = t * 50,
    i = Math.max(0, Math.min(table.length - 2, Math.floor(u)));
  return table[i] + (u - i) * (table[i + 1] - table[i]);
}
export function flightTime(table, d) {
  let a = 0,
    b = table.length - 1;
  while (b - a > 1) {
    const i = (a + b) >> 1;
    if (table[i] < d) a = i;
    else b = i;
  }
  return (a + (d - table[a]) / (table[a + 1] - table[a])) / 50;
}
export function speedMap(book) {
  const samples = [0],
    events = book.charts.normal.effects;
  const bell = (a, w) => Math.exp(-((a / w) ** 2));
  for (let i = 1; i <= Math.ceil(book.duration * 50); i++) {
    const t = (i - 0.5) / 50;
    const scene = book.scenes.findLast(s => s.time <= t);
    let speed = scene?.kind === 'skyline' ? 12 : scene?.kind === 'finale' ? 26 : 17;
    speed += book.mix.bass[Math.floor(t * 20)] * 0.055;
    for (const drop of book.resonance) {
      speed -= 7 * bell(t - drop + 0.65, 0.6);
      speed += 19 * bell(t - drop - 1.6, 2.1) * Math.min(1, Math.max(0, (t - drop + 0.17) * 3));
    }
    for (const e of events)
      if (e.kind !== 'wave' && Math.abs(t - e.time) < 1.4)
        speed += e.intensity * (e.kind === 'boost' ? 6 * bell(t - e.time, 0.64) : 5 * bell(t - e.time, 0.105));
    samples.push(+(samples[i - 1] + Math.min(46, Math.max(10, speed)) / 50).toFixed(5));
  }
  return samples;
}
export const hull = 0.54; // world units, circumscribed wing radius
function smooth(value) {
  const x = Math.max(0, Math.min(1, value));
  return x * x * (3 - 2 * x);
}
export function opening(g, left) {
  const side = Math.sign(g.dx || g.x) || 1;
  const r = g.r * 3;
  const gap = r + hull;
  const shutter = (g.kind === 'portal' ? 2 : 0.82) * smooth(Math.abs(left) / 0.34);
  return {
    side,
    gap,
    slot: gap - shutter,
    angle: side * (Math.PI / 2 + 1.15 * smooth(left / 1.26)),
    offset: side * 2.35 * smooth(left / 1.1),
  };
}
// Clearance of the craft at the obstacle plane. Locations are
// measured in flight coordinates, mesh offsets in world units.
export function clears(g, x, y, left = 0) {
  const { side, gap, slot, angle, offset } = opening(g, left);
  const u = 3 * (x - g.x),
    v = 3 * (g.y - y);
  switch (g.kind) {
    case 'pillar':
      return u * side >= hull - gap;
    case 'bridge':
      return v <= gap - hull;
    case 'door':
      return Math.abs(u) <= slot - hull;
    case 'barrier':
      return Math.abs(u * Math.cos(angle) + v * Math.sin(angle)) <= gap - hull;
    case 'drone':
      return Math.abs(u - offset) <= gap - hull;
    case 'portal':
      return Math.abs(u) <= slot - hull && Math.hypot(u, v) <= gap - hull;
    default:
      return Math.hypot(u, v) <= gap - hull;
  }
}

// Compare recent directed travel with the expected terminal portion of
// the stroke. Old travel, waiting at the opening and reverse motion earn
// no timing credit. Samples are indexed on the audio clock at 120 Hz.
export function stroke(g, history, tick, difficulty) {
  const length = Math.hypot(g.dx, g.dy);
  if (!length || !['dash', 'slalom', 'dive'].includes(g.move)) return 1;
  const window = { accessible: 0.295, normal: 0.245, expert: 0.215, rift: 0.175 }[difficulty];
  const span = Math.min(window, g.span);
  const start = Math.max(0, tick - Math.round(120 * span));
  const a = (start % 64) * 2,
    b = (tick % 64) * 2;
  const forward = ((history[b] - history[a]) * g.dx + (history[b + 1] - history[a + 1]) * g.dy) / length;
  const expected = length * smooth(span / g.span);
  return Math.max(0, Math.min(1, forward / Math.max(0.05, expected * 0.8)));
}

// Urban backbone, in master seconds. Actual flight and openings use the
// very same local offsets relative to this swept cross section.
export function route(t, table) {
  const lift = (a, b) => smooth((t - a) / (b - a));
  const y =
    1 +
    6 * lift(0, 7.7322) +
    22 * lift(11.4126, 22.49) -
    24 * lift(28, 37.2304) +
    15 * lift(40.92, 50.15) -
    11 * lift(53.842, 59.382) +
    26 * lift(66.766, 81.5253) -
    31 * lift(88.92, 101.8659) +
    29 * lift(111.072, 122.15) -
    23 * lift(125.838, 133.224) +
    32 * lift(136.916, 144.7184);

  const x = 4.1 * Math.sin(0.51 * t) + 1.4 * Math.sin(0.87 * t);
  return { x, y, z: table ? -flightDistance(table, t) : 0 };
}
export const depth = { bridge: 0.92, pillar: 0.79, door: 0.78, barrier: 0.09, portal: 0.78, drone: 0.32, ring: 0.2 };
export function clearSection(g, x, y, t, table) {
  const at = route(g.time, table),
    here = route(t, table);
  return clears(g, x + (here.x - at.x) / 3, y - (here.y - at.y) / 3, g.time - t);
}
