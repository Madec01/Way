const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const isLong = n => ['flow', 'hold'].includes(n.kind);
export const interval = (n, difficulty, bpm) => {
  // A hold occupies the thumb until release. Leave extra travel after a ribbon
  // or a slash, and more recovery beats on the introductory chart.
  const beats = { accessible: 0.82, normal: 0.66, expert: 0.48, rift: 0.42 }[difficulty] ?? 0.66;
  const minimum = { accessible: 0.32, normal: 0.24, expert: 0.18, rift: 0.18 }[difficulty] ?? 0.24;
  return clamp((beats * 60) / (bpm || 120), minimum, 0.47) + (n.kind === 'cut' ? 0.035 : isLong(n) ? 0.055 : 0);
};
