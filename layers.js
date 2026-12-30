const clone = structuredClone;
export const uid = () => crypto.randomUUID();
export const byTime = (a, b) => a.time - b.time || a.side - b.side;
export const roles = {
  master: 'Master',
  drums: 'Batterie',
  kick: 'Kick',
  snare: 'Caisse claire',
  hat: 'Charleston',
  bass: 'Basse',
  lead: 'Mélodie principale',
  secondary: 'Mélodie secondaire',
  chords: 'Accords',
  pads: 'Nappes',
  flow: 'Flow',
  fx: 'Effets et accents',
  left: 'Main gauche',
  right: 'Main droite',
};
export function layer(role = 'master', name = roles[role], notes = []) {
  return { id: uid(), role, name, notes, enabled: true, hidden: false, solo: false, locked: false, profiles: [] };
}
export function createStudio(chart, notes) {
  const first = layer('master', 'Partition originale', notes);
  const s = { version: 3, id: uid(), layers: [first], active: first.id, sources: [], profiles: [], takes: [], finals: {} };
  if (chart.take) {
    const id = uid();
    s.takes.push({ id, name: 'Prise V2', take: clone(chart.take), notes: clone(notes) });
    first.takeId = id;
  }
  return s;
}
export function active(s) {
  return s.layers.find(l => l.id === s.active);
}
export function audible(s) {
  const solo = s.layers.some(l => l.enabled && l.solo);
  return s.layers.filter(l => l.enabled && (!solo || l.solo));
}
export function mixNotes(s, omit) {
  return audible(s)
    .filter(l => l !== omit)
    .flatMap(l => l.notes.map(n => (l.locked ? { ...n, locked: true } : n)))
    .sort(byTime);
}
export function barriers(locks, moments = []) {
  return [
    ...locks,
    ...moments.filter(m => m.locked).map(m => ({ time: m.time, end: m.end > m.time ? m.end : m.time + 0.12 })),
  ];
}
export const protectedNote = (n, locks) =>
  n.locked || locks.some(l => n.time < l.end && (n.end > l.time || n.time >= l.time));
export function archive(s, result) {
  const id = result.take.id ?? uid();
  const copy = { id, name: 'Prise ' + (s.takes.length + 1), take: clone(result.take), notes: clone(result.notes) };
  const old = s.takes.find(t => t.id === id);
  if (old) {
    if (old.take.strokes.length <= copy.take.strokes.length) Object.assign(old, { take: copy.take, notes: copy.notes });
    return old;
  }
  s.takes.push(copy);
  return copy;
}
export function place(s, raw, mode, locks, start, end) {
  const dest = active(s);
  if (mode !== 'variant' && dest.locked) throw Error('Piste verrouillée. Choisis une variante.');
  const side = mode === 'left' ? -1 : mode === 'right' ? 1 : 0;
  const fits = n =>
    n.time >= start && n.time < end && n.end <= end + 0.001 && (!side || side === n.side) && !protectedNote(n, locks);
  const incoming = raw.notes.filter(fits).map(n => ({ ...clone(n), takeId: raw.id }));
  if (!incoming.length) throw Error('Aucun geste compatible dans la zone libre. La prise brute reste disponible.');
  if (mode === 'variant') {
    const copy = layer(dest.role, raw.name, clone(dest.notes.filter(n => !fits(n))));
    copy.notes.push(...incoming);
    copy.notes.sort(byTime);
    copy.profiles = clone(dest.profiles);
    copy.takeId = raw.id;
    copy.enabled = false;
    s.layers.push(copy);
    s.active = copy.id;
  } else {
    dest.notes = [...dest.notes.filter(n => mode === 'add' || !fits(n)), ...incoming].sort(byTime);
    dest.takeId = raw.id;
  }
  return incoming.length;
}
export function verifyStudio(s, duration, validate) {
  if (
    !s ||
    !Array.isArray(s.takes) ||
    !s.finals ||
    typeof s.id !== 'string' ||
    s.version !== 3 ||
    !Array.isArray(s.layers) ||
    s.layers.length < 1 ||
    !active(s) ||
    new Set(s.layers.map(l => l.id)).size !== s.layers.length
  )
    throw Error('Pistes du projet invalides.');
  if (s.layers.some(l => !l.id || !Array.isArray(l.profiles) || typeof l.name !== 'string'))
    throw Error('Métadonnées de piste invalides.');
  for (const l of [...s.layers, ...s.takes, ...Object.values(s.finals)]) {
    if (!Array.isArray(l.notes) || validate(l.notes, duration, 'normal', 130, false))
      throw Error('Partition de piste invalide.');
  }
  for (const r of s.takes)
    if (
      !Array.isArray(r.take?.strokes) ||
      r.take.strokes.some(
        stroke =>
          !Array.isArray(stroke.points) ||
          !stroke.points.length ||
          stroke.points.some(p => ![p.x, p.y, p.time].every(Number.isFinite))
      )
    )
      throw Error('Prise invalide.');
  if (
    !Array.isArray(s.profiles) ||
    !Array.isArray(s.sources) ||
    s.sources.some(src => !src.id || !src.sha256 || !Array.isArray(src.events) || !Number.isFinite(src.offset))
  )
    throw Error('Sources incompatibles.');
  return s;
}
// Immutable source events, original takes and generated versions are shared
// between undo frames. Only editable layers and controls are copied.
export function snapshot(s, locks, map) {
  const { sources, takes, finals, ...editable } = s;
  return { ...clone({ editable, locks, map }), sources: sources.map(src => ({ ...src })), finals: { ...finals } };
}
export function restore(s, frame) {
  return { ...frame.editable, takes: s.takes, sources: frame.sources, finals: frame.finals };
}
export function share(chart) {
  const { track, version, name, difficulty, audio, bpm, beats, fx, notes, edition } = chart;
  return { track, version, name, difficulty, audio, bpm, beats, fx, notes, edition };
}
