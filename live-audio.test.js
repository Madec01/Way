import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { automation, loadLive, verifyLive } from './live-audio.js';

const root = 'tracks/boss1/live/';
const pack = JSON.parse(readFileSync(root + 'manifest.json'));
const audio = JSON.parse(readFileSync('tracks/boss1/voyage.rift.json')).audio;
const digest = file => createHash('sha256').update(readFileSync(file)).digest('hex');

test('LIVE • six timed instrument groups are verified against the Boss 1 master', () => {
  assert.equal(audio.sha256, digest('tracks/boss1/music.mp3'));
  verifyLive(pack, audio);
  assert.deepEqual(
    pack.groups.map(g => g.id),
    ['drums', 'bass', 'lead', 'keys', 'strings', 'air']
  );
  for (const { clips } of pack.groups) {
    for (const c of clips) assert.equal(c.sha256, digest(root + c.file));
  }
  assert.throws(() => verifyLive({ ...pack, master: 'wrong' }, audio));
  const bad = structuredClone(pack);
  bad.groups[0].clips[0].start = -1;
  assert.throws(() => verifyLive(bad, audio));
});

test('LIVE • interrupted ramps are evaluated at audio times independent of frame rate', () => {
  const points = [
    { time: 0, value: 1 },
    { time: 2, value: 1 },
    { time: 3, value: 0, ramp: true },
    { time: 5, value: 0 },
    { time: 6, value: 0.5, ramp: true },
  ];
  assert.equal(automation(points, 1), 1);
  assert.equal(automation(points, 2.25), 0.75);
  assert.equal(automation(points, 4.4), 0);
  assert.equal(automation(points, 5.25), 0.125);
  assert.equal(automation(points, 200), 0.5);
});

function clock() {
  const gains = [],
    starts = [],
    stops = [];
  const node = () => ({ connect() {}, disconnect() {} });
  return {
    gains,
    starts,
    stops,
    currentTime: 0,
    createGain() {
      const gain = { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} };
      gains.push(gain);
      return { ...node(), gain };
    },
    createAnalyser() {
      return { ...node(), getFloatTimeDomainData() {} };
    },
    createBiquadFilter() {
      return { ...node(), frequency: {}, Q: {} };
    },
    createWaveShaper() {
      return node();
    },
    createBufferSource() {
      return { ...node(), start: (...args) => starts.push(args), stop: t => stops.push(t) };
    },
  };
}
test('LIVE • master bands use one voice and pause freezes active levels while cancelling future cues', async () => {
  const ctx = clock();
  const rack = await loadLive(ctx, { track: 'zen', audio }, { duration: 150 });
  assert.equal(rack.stems, false);
  rack.set([1, 0.5, 0.75], 0);
  rack.play(1, 30);
  assert.deepEqual(ctx.starts, [[1, 30]]);
  assert.deepEqual(
    ctx.gains.slice(2, 5).map(g => g.value),
    [1, 0.5, 0.75]
  );
  rack.set([0, 1, 0.75], 2, 2);
  rack.set([1, 0, 1], 0.2, 5);
  ctx.currentTime = 3;
  rack.stop();
  ctx.currentTime = 19;
  const before = ctx.gains.length;
  rack.play(19.2, 43.2);
  assert.deepEqual(ctx.starts, [
    [1, 30],
    [19.2, 43.2],
  ]);
  assert.deepEqual(
    ctx.gains.slice(before + 1, before + 4).map(g => g.value),
    [0.5, 0.75, 0.75]
  );
  assert.throws(() => rack.set([Infinity, 0, 0]));
  rack.dispose();
  assert.equal(ctx.stops.length, 2);
  assert.throws(() => rack.play(21));
});
