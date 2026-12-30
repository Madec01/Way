// Run from the repository root with the private, aligned MP3 + MIDI analysis.
// Publish playable coordinates only. These landmarks are a composed departure,
// a climb, a release at the drop, a rolling slalom and a high final cadence.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { buildCourse, pilotModes } from '../pilot-chart.js';
const analysis = JSON.parse(fs.readFileSync(process.argv[2]));
const master = JSON.parse(fs.readFileSync('tracks/boss1/analysis.json'));
assert.equal(analysis.audio.sha256, master.audio.sha256);
const duration = 60;
const round = n => Math.round(n * 1e4) / 1e4;
const events = [];
const bank = new Map();
for (const stem of analysis.sources) {
  const midi = !stem.id.startsWith('mp3-');
  bank.set(
    stem.id,
    stem.events.filter(e => e.type === (midi ? 'note' : 'onset')).map(e => ({ ...e, time: round(e.time + stem.offset) }))
  );
}
bank.set('mix', master.accents);
bank.set(
  'drop',
  master.sections.filter(s => s.kind === 'drop')
);
function at(source, marker) {
  const pool = bank.get(source);
  const event = pool.reduce((a, b) => (Math.abs(a.time - marker) < Math.abs(b.time - marker) ? a : b));
  assert.ok(Math.abs(event.time - marker) < 0.05, source + ' introuvable à ' + marker);
  return event;
}
function add(source, marker, kind, x, y, minRank = 0, opening = 1) {
  const e = at(source, marker);
  const { time } = e;
  const id = kind + '-' + Math.round(time * 10000);
  const importance = e.importance ?? 1;
  const note = {
    id,
    kind,
    time,
    end: time,
    x,
    y,
    minRank,
    source: source === 'mix' ? 'master-' + e.type : source,
    importance: round(importance),
    amplitude: round(e.intensity ?? e.strength ?? importance),
    opening,
    preview: kind === 'portal' ? 0.72 : kind === 'flow' ? 0.46 : 0,
  };
  events.push(note);
  return note;
}
function arc(source, marker, x, markers) {
  const note = add(source, marker, 'flow', x, markers[0][2], 0, 1.03);
  note.path = markers.map(([time, x, y]) => ({ time: at(source, time).time, x, y }));
  note.end = note.path.at(-1).time;
}
// The first three notes teach altitude, a bank to port and the climb out.
add('mix', 2.23, 'ring', 0, 0, 0, 1.18);
add('mp3-brass', 4.07, 'gate', -0.38, 0.1, 0, 1.1);
add('strings', 4.93, 'ring', -0.4, -0.17, 2);
add('strings', 5.61, 'ring', -0.15, -0.43, 1);
add('mp3-strings', 6.635, 'ring', 0.14, -0.12, 2);
add('strings', 7.45, 'ring', 0.44, -0.34);
add('mp3-strings', 8.12, 'ring', 0.51, -0.14, 3);
// Two held string chords descend by six semitones; the player banks left.
const first = add('strings', 9.526, 'flow', 0.52, -0.3, 0, 1.08);
first.path = [
  { time: first.time, x: first.x, y: first.y },
  { time: at('strings', 11.37).time, x: 0.04, y: 0.18 },
  { time: at('strings', 13.224).time, x: -0.48, y: 0.18 },
];
first.end = first.path.at(-1).time;
add('mp3-strings', 14.25, 'ring', -0.58, -0.06, 2);
add('mp3-strings', 15.155, 'gate', -0.42, -0.34);
add('mp3-brass', 15.77, 'ring', -0.2, -0.37, 3);
add('strings', 16.91, 'ring', 0.16, -0.5, 1);
add('mp3-strings', 18.36, 'wall', 0.53, 0.08);
add('mp3-strings', 19.42, 'ring', 0.44, 0.34, 2);
add('mix', 20.65, 'gate', 0, 0.39, 1);
add('mp3-strings', 21.26, 'wave', -0.11, 0.28, 3);
// A clear approach to the portal and an arc traced by the synth line.
add('drop', 22.49, 'portal', -0.47, 0.04, 0, 1.16);
for (const [marker, x, tier] of [
  [22.94, -0.44, 3],
  [23.4, -0.33, 1],
  [24.08, 0, 0],
  [24.78, 0.31, 1],
  [25.46, 0.51, 2],
]) {
  const pitch = at('synth', marker).pitch;
  add('synth', marker, 'ring', x, round((62 - pitch) * 0.086), tier, 1.05);
}
add('mp3-percussion', 26.15, 'wall', 0.56, -0.11);
arc('strings', 27.27, 0.45, [
  [27.27, 0.45, 0.12],
  [28.19, -0.08, 0.38],
  [29.11, -0.56, 0.04],
  [30.5, -0.31, -0.42],
]);
add('mp3-backing-vocals', 31.73, 'gate', 0.11, -0.33);
add('mix', 32.61, 'wave', 0.52, 0.04, 1);
add('mp3-strings', 33.55, 'ring', 0.38, 0.33);
add('mix', 34.11, 'ring', 0.19, 0.35, 3);
add('mix', 34.69, 'wave', -0.07, 0.29, 2);
add('mp3-bass', 35.67, 'wall', -0.51, 0.05, 1);
add('mix', 36.54, 'ring', -0.5, -0.26, 2);
// Repeat the two-bar bass figure, then answer by reflecting it in X.
// Only high tiers require the syncopated half-beat between kick gates.
const kicks = master.accents.filter(e => e.type === 'kick' && e.time > 37 && e.time < 46);
for (const [bar, anchors] of [
  [0, [37.69, 38.61, 39.54, 40.46]],
  [1, [41.38, 42.3, 43.23, 44.15]],
]) {
  const sign = bar ? -1 : 1;
  const shape = [
    [-0.36, -0.37],
    [0.12, -0.22],
    [0.48, 0.24],
    [0.24, 0.46],
  ];
  anchors.forEach((time, i) => {
    const [x, y] = shape[i];
    assert.ok(kicks.some(k => Math.abs(k.time - time) < 0.02));
    add('mp3-drums', time, 'gate', round(sign * x), y, i % 2);
    const snare = at('mix', time + 0.46);
    const [nx, ny] = shape[(i + 1) % 4];
    add('mp3-drums', snare.time, i % 2 ? 'wall' : 'wave', round((sign * (x + nx)) / 2), round((y + ny) / 2), i % 2 ? 3 : 2);
  });
}
add('mp3-drums', 45.07, 'gate', 0.39, -0.27);
// The octave keyboard lift and sustained synth arrive together.
const lift = add('synth', 46.46, 'flow', 0.58, 0.26, 0, 1.05);
lift.path = [
  { time: lift.time, x: 0.58, y: 0.26 },
  { time: at('synth', 48.31).time, x: 0.12, y: -0.04 },
  { time: at('keyboard', 50.15).time, x: -0.55, y: -0.45 },
  { time: at('synth', 52).time, x: -0.34, y: 0.04 },
];
lift.end = lift.path.at(-1).time;
add('mp3-drums', 53.38, 'ring', 0.13, 0.37, 1);
add('mp3-drums', 53.84, 'wave', 0.33, 0.25, 3);
add('mp3-drums', 54.3, 'gate', 0.54, 0.07);
add('mp3-drums', 54.77, 'ring', 0.51, -0.19, 2);
add('mp3-drums', 55.23, 'wall', 0.3, -0.39, 3);
add('keyboard', 55.69, 'ring', 0.04, -0.43, 1);
add('mp3-drums', 56.15, 'ring', -0.14, -0.33, 2);
add('mp3-drums', 56.61, 'wave', -0.33, -0.15, 3);
add('mp3-drums', 57.07, 'gate', -0.56, 0.08);
add('mp3-drums', 57.54, 'wall', -0.49, 0.26, 2);
add('mp3-drums', 57.99, 'ring', -0.24, 0.37, 1);
add('mp3-drums', 58.46, 'ring', -0.04, 0.24, 3);
add('mp3-drums', 59.38, 'portal', 0, -0.18, 0, 1.12);
events.sort((a, b) => a.time - b.time);
const data = {
  version: 1,
  type: 'rift-pilot',
  track: 'boss1',
  name: 'Boss 1 · Altitude',
  audio: { sha256: analysis.audio.sha256, duration: analysis.audio.duration },
  duration,
  beats: master.beats.filter(t => t < duration),
  events,
};
for (const difficulty of Object.keys(pilotModes)) {
  const chart = buildCourse(data, difficulty);
  console.log(difficulty, chart.events.length);
}
fs.writeFileSync('tracks/boss1/pilot.json', JSON.stringify(data) + '\n');
