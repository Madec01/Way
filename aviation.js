export const ramp = (t, a, b) => {
  const u = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
const tau = 2 * Math.PI;
export function rollAt(t, motion) {
  if (!motion) return 0;
  const turn = ramp(t, 15.155, 20.6531);
  return (
    motion * (0.21 * Math.sin(t * 0.86) + 0.13 * Math.sin(t * 1.43)) +
    (motion === 1 ? tau * turn : 0.36 * Math.sin(tau * turn) * motion)
  );
}
export function flightLine(t, motion) {
  const entry = 46.4581,
    exit = 51.9942,
    dt = exit - entry;
  const loop = motion === 1;
  const f = Math.min(1, Math.max(0, (t - entry) / dt));
  const phase = f * tau;
  const u = Math.max(0, t - 53.381);
  const z = -14 * t - 1.08 * u * u + (loop ? 14 * dt * (f - Math.sin(phase) / tau) : 0);
  const y =
    -1.8 +
    1.8 * ramp(t, 0, 4) +
    26 * ramp(t, 8, 22.49) +
    motion * (7 * ramp(t, 18, 22.49) - 10 * ramp(t, 22.49, 26.153) - 16 * ramp(t, 30.5, 35.669) + 17 * ramp(t, 36, 44.615)) +
    (loop ? ((14 * dt) / tau) * (1 - Math.cos(phase)) : motion * 7 * (1 - Math.cos(phase)));
  const x = 3.6 * Math.sin(0.63 * t) + 1.6 * Math.sin(t * 1.03) + motion * 2.35 * Math.sin(1.37 * t);
  return { x, y, z, pitch: loop ? phase : 0 };
}
export function armCourse(chart, mix, free) {
  if (mix.sha !== chart.audio.sha256) throw Error('Partition de vol incompatible');
  chart.mix = mix.mix;
  if (free) {
    chart.events = [];
    return;
  }
  for (const e of chart.events) {
    if (e.time === 22.49) e.weapon = 'wave';
    if ([54.303, 55.6874].includes(e.time)) e.action = 'shot';
    if (e.action !== 'shot') continue;
    e.weapon = { 23.3955: 'burst', 39.537: 'beam', 43.229: 'burst', 54.303: 'burst', 55.6874: 'beam' }[e.time] || 'pulse';
    if (e.weapon === 'beam') e.hold = e.time === 39.537 ? 0.32 : 0.35;
    if (e.time >= 38)
      e.system = { 39.537: 'shield', 43.229: 'left', 45.075: 'right', 54.303: 'reactor', 55.6874: 'core' }[e.time];
  }
}
// Closed-form critically damped steering. State changes only at input timestamps.
export function position(sample, t, inertia) {
  if (!inertia || !Number.isFinite(sample.t)) return sample;
  const dt = Math.max(0, t - sample.t),
    k = 2 / (0.024 + 0.13 * inertia),
    decay = Math.exp(-k * dt);
  function axis(start, velocity, goal) {
    const offset = start - goal,
      b = velocity + k * offset;
    return [Math.max(-1, Math.min(1, goal + (offset + b * dt) * decay)), (velocity - k * b * dt) * decay];
  }
  const [x, dx] = axis(sample.sx, sample.dx, sample.x),
    [y, dy] = axis(sample.sy, sample.dy, sample.y);
  return { x, y, dx, dy };
}
