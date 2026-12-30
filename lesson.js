// Named attacks from Boss 1 Normal. Leave room to read each instruction.
const sequence = [
  [0, 'Touche la sphère au centre du cercle', 2.2299, 4.4599, 5.2231],
  [5.65, 'Pose le doigt puis suis le ruban', 7.411],
  [11.65, 'Garde le doigt sur l’anneau doré', 15.1484],
  [17.12, 'Touche la sphère bleue', 18.8081],
  [19.08, 'Perle blanche · maintiens puis relâche', 20.934],
  [22.45, 'Maintiens jusqu’au dernier anneau', 25.0465],
  [26.38, 'Tranche dans le sens de la flèche', 29.154],
  [29.32, 'Touche les deux sphères ensemble', 30.54],
  [30.74, 'Suis le ruban sans lever le doigt', 31.696],
  [35.66, 'À toi de jouer', 37.688, 38.612, 39.536, 40.92, 42.415, 43.69],
];
const stems = [
  [0, 'Touche la sphère au centre du cercle', 2.235, 2.873],
  [3.1, 'Garde le doigt sur l’anneau doré', 4.067],
  [5.95, 'Pose le doigt puis suis le ruban', 7.303],
  [9, 'Touche les sphères sur les accents', 11.539, 12.619, 14.255, 15.367, 16.771, 18.361],
  [19.25, 'Touche les deux sphères ensemble', 22.489],
  [23, 'Touche les sphères bleues', 25.463, 26.613, 27.997, 29.157],
  [30, 'Perle blanche · maintiens puis relâche', 31.735],
  [34, 'Tranche dans le sens de la flèche', 37.691, 39.999],
  [40.3, 'À toi de jouer', 41.383, 42.307, 43.691],
];
export function lesson(chart, music) {
  const times = new Set((chart.edition === 42 ? stems : sequence).flatMap(([, , ...notes]) => notes));
  const notes = chart.notes.filter(n => times.has(n.time)).map(({ finishDirection, finalAccent, ...n }) => n);
  return {
    ...chart,
    notes,
    music,
    name: 'Tutoriel',
    start: 0,
    end: 45,
    sample: true,
    lesson: true,
    difficulty: 'accessible',
  };
}
export function instruction(t, edition) {
  return (edition === 42 ? stems : sequence).findLast(([start]) => t >= start)?.[1] ?? '';
}
