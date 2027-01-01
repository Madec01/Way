// Cue anchors in seconds for the eight masters. Snap to a nearby drop first,
// otherwise use the closest beat. Each row describes a different stretch of road.
const atlas = {
  roboticdancebattle: [
    [0,'Un seul cœur orange','city','68bbff','ff921c'],
    [30.082,'Le pas interdit','forge','ff8832','8abcff'],
    [44.968,'Le solo','bridge','ff8921','50ffea'],
    [72.8,'Hello ?','city','8fffec','ffc159'],
    [111.928,'La révolte','forge','ff5523','94ffed'],
    [139.56,'Adieux en cascade','bridge','ff6083','ffbf61'],
    [156.492,'La révolution du groove','city','ff5386','ffbf69'],
  ],
  myboy: [
    [0, 'L’appel', 'island', '7489be', 'ffc398'],
    [32.71, 'L’effondrement', 'lava', 'ff461c', 'ffbc70'],
    [65.08, 'La prison', 'teeth', 'ff9350', 'b99eff'],
    [97.47, 'Le cœur impossible', 'crystal', '879aff', 'ff98a4'],
    [140.43, 'La transmission', 'island', 'ef97ae', 'ffc78c'],
    [162.14, 'La renaissance', 'forge', 'ff5324', 'ffb86a'],
    [189.13, 'Les cendres', 'island', '7698c5', 'edb8a1'],
  ],
  boss1: [
    [0, 'Ville endormie', 'city', '1adfff', 'ff3458'],
    [22.5, 'Avenue des résonances', 'lantern', 'ff334e', 'ffb95d'],
    [51, 'Pont symphonique', 'bridge', '308bff', 'c4fcff'],
    [89, 'Cœur mécanique', 'torii', 'd32d5c', 'ffda83'],
    [122.2, 'Renaissance de la cité', 'pagoda', 'ff7556', 'ffe9a7'],
  ],
  boss3: [
    [0, 'Rivière de lave', 'lava', 'fd431d', 'ffae43'],
    [33, 'Mâchoires de basalte', 'teeth', 'cc3631', 'ff933c'],
    [81, 'Géodes de glace', 'crystal', '36baff', 'ea96ff'],
    [133, 'Forge des titans', 'forge', 'e32818', 'ffb323'],
    [177, 'Après les cendres', 'island', '8267ff', 'ffc5ac'],
  ],
  mywork: [
    [0, 'Houles de verre', 'waves', '24ffd9', '4690ff'],
    [35, 'Forêt de corail', 'coral', '00c5e0', 'ff508a'],
    [83, 'Profondeurs', 'jelly', '174ae9', '2effdd'],
    [129, 'Cathédrale engloutie', 'aqueduct', '39abae', 'ffe38a'],
    [166.1, 'Retour à la surface', 'sail', 'ffae69', 'fff3cf'],
  ],
  28012022: [
    [0, 'Champ de débris', 'orbit', '935aff', '89dfff'],
    [36.9, 'Chantier orbital', 'station', '5183ff', 'ffbf61'],
    [68, 'Voiles solaires', 'panels', 'f3784a', 'fff4a8'],
    [113.6, 'Saut gravitationnel', 'wormhole', '8c39ff', '37faff'],
    [166, 'Nouvelle lune', 'moons', '4276de', 'ffdbc5'],
  ],
  desert3: [
    [0, 'Mer de sable', 'sand', 'ff8937', 'ffdc74'],
    [43.5, 'Tempête rouge', 'flags', 'ee6722', 'ffbd7d'],
    [77, 'Cité ensevelie', 'temple', 'd67948', 'ffe595'],
    [161.3, 'Éclipse', 'pyramid', 'c66a34', 'ffdca0'],
    [187.1, 'Caravane des étoiles', 'beacons', '4350c3', '91edff'],
  ],
  attraction2: [
    [0, 'Entre deux mondes', 'helix', '965bfa', 'ffe3b5'],
    [29, 'Bal des satellites', 'binary', 'e24aab', '66ebff'],
    [56.1, 'Anneaux de Saturne', 'rings', 'ce8447', 'fff3be'],
    [103.9, 'Cœur magnétique', 'magnet', 'ff416c', '45cbff'],
    [148, 'Floraison astrale', 'flower', '9968ff', 'ffbfdf'],
  ],
  finalbattle: [
    [0, 'Sanctuaire endormi', 'nave', '452464', 'ff9e54'],
    [63.658, 'Nef des voix', 'organ', '9f3927', 'ffc554'],
    [104.904, 'Procession des titans', 'glass', '583489', 'ffc484'],
    [134.66, 'L’Éclipse', 'wings', '311451', '68edff'],
    [183.658, 'Cour solaire', 'rose', 'b24721', 'ffe477'],
  ],
  evi6: [
    [0, 'La nef', 'nave', 'ff453d', 'ffcd88'],
    [37, 'Orgues de cuivre', 'organ', 'ed6522', 'ffe8ae'],
    [104.6, 'Galerie des vitraux', 'glass', '643de5', 'ff4772'],
    [149.1, 'Rosace solaire', 'rose', 'e23431', 'ffbf47'],
    [193.4, 'Jardin des anges', 'wings', 'ffcaa2', 'ffffde'],
  ],
  zen: [
    [0, 'Îles flottantes', 'garden', '46ffce', '9baaff'],
    [57.3, 'Bambouseraie', 'bamboo', '40c599', 'd8ff94'],
    [103.1, 'Jardin des lotus', 'lotus', '41aebd', 'ffa0c9'],
    [150, 'Sentier des lucioles', 'shrine', '3e60da', 'ffe46a'],
    [183.9, 'Cerisiers dans la brume', 'sakura', 'ff89ac', 'ffe6db'],
  ],
};
const rgb = hex => hex.match(/../g).map(x => parseInt(x, 16) / 255);
for (const route of Object.values(atlas)) for (const stop of route) stop.push([rgb(stop[3]), rgb(stop[4])]);
export const itinerary = id => atlas[id] ?? atlas.boss1;
const cache = new WeakMap();
const noCues = [];
export function routeTimes(track, beats, fx = noCues) {
  if (!beats?.length || !Object.hasOwn(atlas, track)) return null;
  let entry = cache.get(beats);
  if (entry?.fx === fx && entry.track === track) return entry.times;
  const drops = fx.filter(c => c.type === 'drop').map(c => c.time);
  const times = itinerary(track).map(([time]) => {
    if (!time) return 0;
    const drop = drops.find(d => Math.abs(d - time) < 0.65);
    return drop ?? beats.reduce((best, v) => (Math.abs(time - v) < Math.abs(time - best) ? v : best), beats[0]);
  });
  cache.set(beats, { track, fx, times });
  return times;
}
export function chapterAt(track, t, beats, fx) {
  const times = routeTimes(track, beats, fx);
  if (!times) return 0;
  let chapter = 0;
  for (let i = 1; i < times.length; i++) {
    const x = Math.min(1, Math.max(0, (t - times[i] + 3.6) / 5.2));
    chapter += x * x * (3 - 2 * x);
  }
  return chapter;
}
export function hues(track, chapter) {
  const stops = itinerary(track),
    k = Math.floor(chapter),
    f = chapter - k;
  const a = stops[k][5],
    b = stops[Math.min(k + 1, stops.length - 1)][5];
  return a.map((v, j) => v.map((x, i) => x + (b[j][i] - x) * f));
}
