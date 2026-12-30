import test from 'node:test';
import assert from 'node:assert/strict';
import { LiveShow, scoreLive } from './live-show.js';

const mix = { time: 0, duration: 0, values: [1, 1, 1], action: 'preset', group: -1 };
const down = { time: 1, duration: 0.5, values: [0, 0.5, 1], action: 'drag', group: 0 };
const up = { time: 1.25, duration: 0.2, values: [1, 1, 1], action: 'release', group: 0 };
const pack = { version: 1, signature: 'master.pack', commands: [mix, down, up] };

test('LIVE • command replay interpolates interrupted ramps, checks mix and excludes unknown fields', () => {
  const rows = scoreLive({ ...pack, commands: [mix, { ...down, files: 'ignored' }, up] }, pack.signature, 3, 160);
  assert.deepEqual(rows[2].from, [0.5, 0.75, 1]);
  assert.ok(!('files' in rows[1]));
  assert.throws(() => scoreLive(pack, 'other', 3, 160));
  for (const bad of [
    { time: -1 },
    { time: 161 },
    { values: [0, 0, 10] },
    { values: [{}, 0, 0] },
    { group: 3 },
    { action: 'unknown' },
    { duration: Infinity },
  ]) {
    assert.throws(() => scoreLive({ ...pack, commands: [mix, { ...down, ...bad }] }, pack.signature, 3, 160));
  }
});

function demo() {
  const calls = [];
  const audio = { currentTime: 3 };
  const mixer = {
    signature: pack.signature,
    groups: [{}, {}, {}],
    play: (...args) => calls.push(['play', ...args]),
    set: (...args) => calls.push(['set', ...args]),
  };
  const show = new LiveShow(mixer, { audio: { duration: 160 }, beats: [1, 2, 3, 3.4, 4] }, { replay: pack }, audio);
  show.events = show.take.slice();
  show.base = show.ones;
  show.sync = true;
  show.origin = 0;
  return { show, calls };
}

test('LIVE • seek into a ramp restores the exact state and schedules the remaining audio', () => {
  const { show, calls } = demo();
  show.play(2, 1.125);
  assert.deepEqual(calls[0], ['set', [0.75, 0.875, 1], 0]);
  assert.deepEqual(calls[1], ['play', 3.125, 1.125]);
  assert.deepEqual(calls[2], ['set', down.values, 0.375, 3.125]);
  assert.deepEqual(calls[3], ['set', up.values, 0.2, 3.25]);
});

test('LIVE • pinch, spread and beat-synchronised swipe from two actual control zones', () => {
  const { show, calls } = demo();
  const touch = (op, id, x) => show.input(op, id, x, 190, show.audio.currentTime, 844, 390);
  touch('down', 1, 145);
  touch('down', 2, 700);
  touch('move', 2, 560);
  assert.ok(show.base.every(v => v < 0.4));
  show.audio.currentTime += 0.1;
  touch('move', 2, 785);
  assert.ok(show.base.every(v => v > 1));
  touch('up', 2, 785);
  touch('up', 1, 145);
  touch('down', 3, 140);
  touch('up', 3, 340);
  assert.deepEqual(calls.at(-1), ['set', [1, 1, 1], 0.12, 3.4]);
  assert.equal(show.hands.size, 0);
});
