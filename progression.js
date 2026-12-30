// Never store gameplay modifiers. Appearance only changes the drawing pass.
const storageKey = 'way.rift.progression.36';
export const styles = {
  skin: [
    ['classic', 'Origine', 1, '#73f4ff'],
    ['solar', 'Soleil', 2, '#ffb552'],
    ['prism', 'Prisme', 4, '#ca99ff'],
    ['nova', 'Nova', 7, '#ff7599'],
  ],
  trail: [
    ['classic', 'Écho', 1, '#73f4ff'],
    ['comet', 'Comète', 2, '#ffc873'],
    ['aurora', 'Aurore', 3, '#63ffd4'],
    ['plasma', 'Plasma', 5, '#ed7aff'],
  ],
};
export const achievements = [
  ['Départ', 'Réussir un geste', 'M8 5l11 7-11 7z'],
  ['Cadence', 'Combo de 25', 'M2 13h4l3-8 5 14 3-9 2 3h3'],
  ['Constellation', 'Jouer 3 morceaux', 'M3 18L9 5l7 11 5-12M1 18h4M7 5h4m3 11h4m1-12h4'],
  ['Virtuose', 'Obtenir S ou S+', 'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z'],
  ['Éphéméride', 'Réussir un défi du jour', 'M5 6h14v14H5zM8 3v5m8-5v5M8 14l3 3 5-6'],
  ['Pulsar', 'Réussir 1 000 gestes', 'M12 2v20M2 12h20M5 5l14 14M5 19L19 5M12 4l8 8-8 8-8-8z'],
];

export function daily(tracks, now = Date.now()) {
  // Same UTC day everywhere. A full cycle visits each track once.
  const day = Math.floor(now / 86400000);
  const cycle = Math.floor(day / tracks.length);
  const track = tracks[(day + cycle) % tracks.length];
  const mode = (day + cycle) % 3 === 0 ? 'accessible' : 'normal';
  const target = [8, 12, 16, 20, 10][day % 5];
  return { day, track, mode, target };
}

export function readProgress(storage = localStorage) {
  return JSON.parse(storage.getItem(storageKey) || '{}');
}
export function summary(stats, state) {
  const entries = Object.entries(stats).filter(([, r]) => r.hits);
  const hits = entries.reduce((n, [, r]) => n + r.hits, 0);
  const unlocked = [
    hits > 0,
    entries.some(([, r]) => r.combo >= 25),
    new Set(entries.flatMap(([key]) => (key.startsWith('rift.mix') ? key.split('.').slice(3, 6) : [key.split('.')[3]])))
      .size >= 3,
    entries.some(([, r]) => r.grade.startsWith('S')),
    !!state.days,
    hits >= 1000,
  ];
  // Derive lifetime totals from the previous profile, including pre-V36 runs.
  const xp = hits + (state.days || 0) * 100 + unlocked.filter(Boolean).length * 40;
  const level = 1 + Math.floor(Math.sqrt(xp / 40));
  return { ...state, xp, level, base: 40 * (level - 1) ** 2, next: 40 * level ** 2, unlocked };
}

export function award(before, stats, run, challenge, storage = localStorage) {
  const state = readProgress(storage);
  const [, , , track, mode] = run.key.split('.');
  const won =
    challenge.track === track &&
    challenge.mode === mode &&
    run.combo >= challenge.target &&
    challenge.day > (state.lastDay ?? -1);
  if (won) {
    state.lastDay = challenge.day;
    state.days = (state.days || 0) + 1;
  }
  const after = summary(stats, state);
  storage.setItem(storageKey, JSON.stringify({ ...state, level: after.level }));
  const badges = achievements.filter((_, i) => after.unlocked[i] && !before.unlocked[i]).map(([name]) => name);
  return [
    '+' + (after.xp - before.xp) + ' XP',
    after.level > before.level && 'Niveau ' + after.level,
    won && 'Défi réussi',
    ...badges,
  ]
    .filter(Boolean)
    .join(' · ');
}

export function equip(kind, id, progress, storage = localStorage) {
  if (!styles[kind]?.some(([key, , level]) => id === key && progress.level >= level)) return false;
  storage.setItem(storageKey, JSON.stringify({ ...readProgress(storage), level: progress.level, [kind]: id }));
  return true;
}
export function cosmetics(storage = localStorage) {
  const state = readProgress(storage);
  return Object.fromEntries(
    Object.entries(styles).map(([kind, choices]) => [
      kind,
      choices.find(([id, , level]) => state[kind] === id && state.level >= level)?.[0] || 'classic',
    ])
  );
}

export function medal(stats, track, mode) {
  const grades = ['D', 'C', 'B', 'A', 'S', 'S+'];
  let rank = 0;
  for (const [key, record] of Object.entries(stats)) {
    const parts = key.split('.');
    if (parts[3] === track && parts[4] === mode) rank = Math.max(rank, grades.indexOf(record.grade));
  }
  return rank ? grades[rank] : '';
}
