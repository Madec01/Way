import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Session, directionAngle, target } from './orbs.js';
import { validateNotes } from './atelier.js';
import { fitThumbs } from './boss-pulse.js';
import { instrumentalArrangement } from './boss1.js';
import { finales } from './formats.js';

const read = file => readFileSync('tracks/roboticdancebattle/' + file);
const world = JSON.parse(read('voyage.rift.json'));
const book = JSON.parse(read('voices.json'));
const analysis = JSON.parse(read('analysis.json'));
const refs = new Map([...analysis.notes, ...analysis.accents].map(e => [e.id, e.time]));
const modes = ['accessible', 'normal', 'expert', 'rift', 'voyage'];

test('Robotic Dance Battle • master, timeline and chart identity', () => {
  assert.equal(createHash('sha256').update(read('music.mp3')).digest('hex'), world.audio.sha256);
  assert.equal(world.track, 'roboticdancebattle');
  assert.equal(world.spectrum.rgb.length, 7552 * 3);
  assert.deepEqual(book.charts.voyage.notes, world.notes);
  assert.deepEqual(book.charts.voyage.soloNotes, world.soloNotes);
  assert.deepEqual(
    world.fx.filter(e => e.type === 'drop').map(e => e.time),
    [44.968, 74.73, 111.928, 156.492, 171.319]
  );
  assert.ok(!world.fx.some(e => e.type === 'kick' && Math.abs(e.time - 74.262) < 0.1));
  assert.equal(world.beats[world.beats.indexOf(finales[world.track].intro) + 4], 111.928);
  for (const key of ['notes', 'soloNotes']) {
    const counts = modes.slice(0, 4).map(mode => book.charts[mode][key].length);
    assert.ok(counts.every((n, i) => !i || counts[i - 1] < n));
  }
});

// Replay ideal inputs with the actual thumb mapper, pad assignment, timing
// windows and per-frame judgement. No rendering or device performance inferred.
function play(notes, difficulty, solo, hand, width, height, hz, span) {
  const run = new Session(notes, undefined, difficulty, solo, null, hand);
  if (!Number(hand)) assert.equal(run.notes.length, notes.length);
  if (span) fitThumbs(run.notes, span);
  const size = { width, height },
    actions = [];
  for (const n of run.notes) {
    const press = n.time - (n.kind === 'cut' ? 0.025 : 0);
    const { x, y, r } = target(width, height, n, n.time);
    actions.push([press, () => run.press(n.side, press, n.side, x, y, r, size)]);
    if (n.kind === 'flow') {
      for (let t = n.time; t < n.end; t += 1 / hz) {
        const p = target(width, height, n, t);
        assert.ok(p.x > 0 && p.x < width && p.y > 0 && p.y < height);
        actions.push([t, () => run.move(n.side, t, p.x, p.y, 16)]);
      }
    }
    actions.push([
      n.end,
      () => {
        const p = target(width, height, n, n.end);
        if (n.kind === 'flow') run.move(n.side, n.end, p.x, p.y, 16);
        if (n.direction) {
          const angle = directionAngle(n.direction);
          run.move(n.side, n.end, x + 40 * Math.cos(angle), y + 40 * Math.sin(angle), 16);
        }
        run.release(n.side, n.end);
      },
    ]);
  }
  actions.sort((a, b) => a[0] - b[0]);
  let j = 0;
  for (let i = 0; i <= Math.ceil(world.audio.duration * hz); i++) {
    while (j < actions.length && actions[j][0] <= i / hz) actions[j++][1]();
    run.tick(i / hz);
  }
  assert.deepEqual(
    run.notes.filter(n => n.reason !== 'hit').map(n => [n.time, n.reason]),
    []
  );
  assert.equal(run.best, run.notes.length);
}

for (const mode of modes)
  for (const solo of [false, true]) {
    const level = instrumentalArrangement(world, book, mode);
    const notes = solo ? level.soloNotes : level.notes;
    test('Robotic Dance Battle • ' + mode + ' ' + (solo ? 'Flow Solo' : 'Duo'), () => {
      assert.equal(validateNotes(notes, world.audio.duration, level.difficulty, world.bpm), '');
      for (const n of notes) {
        assert.equal(refs.get(n.sourceId), n.time);
        for (const [a, b] of [
          [72, 74.73],
          [109.62, 111.928],
          [137.5, 141.65],
          [170.48, 171.319],
          [185.56, 188.8],
        ])
          assert.ok(n.end < a || n.time >= b);
        if (n.kind !== 'flow') continue;
        for (const [i, p] of n.path.entries()) {
          assert.ok((p.x - 0.5) * n.side > 0.08 && p.x > 0.08 && p.x < 0.92 && p.y > 0.15 && p.y < 0.89);
          if (!i) continue;
          const prev = n.path[i - 1];
          assert.ok(Math.hypot(p.x - prev.x, p.y - prev.y) / (p.time - prev.time) < 0.56);
        }
      }
      for (const e of world.fx.filter(f => f.type === 'drop')) assert.ok(notes.some(n => n.time === e.time));
      for (const config of [
        [0, 390, 844, 30, 0.63],
        ['quad', 844, 390, 60, 0.87],
        ['quad', 390, 844, 30, 1.04],
        [0, 844, 390, 120, 0],
      ])
        play(notes, level.difficulty, solo, ...config);
      if (solo) for (const hand of [-1, 1]) play(notes, level.difficulty, true, hand, 390, 844, 60, 0.87);
    });
  }
