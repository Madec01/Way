import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { arrange, sceneAt, schedule } from './setlist.js';
import { garden } from './biomes.js';
import { worlds } from './worlds.js';
import { Session } from './orbs.js';
function level(id, mode, solo) {
  const read = path => JSON.parse(readFileSync('tracks/' + id + '/' + path + '/' + mode + '.rift.json'));
  const chart = read('v30');
  if (solo) chart.notes = chart.soloNotes ?? read('solo').notes;
  chart.music = chart.audio;
  return chart;
}
for (const [id, world] of Object.entries(worlds))
  test('Organic meshes · ' + id, () => {
    const mesh = garden(world.id);
    assert.ok(mesh.every(Number.isFinite));
    assert.equal(mesh.length % 21, 0);
    assert.ok(mesh.length / 21 < 11000);
    assert.deepEqual(mesh, garden(world.id));
  });
for (const difficulty of ['accessible', 'normal', 'expert', 'rift'])
  for (const solo of [false, true])
    test('Mix · ' + difficulty + ' · solo ' + solo, () => {
      const all = Object.keys(worlds).map(id => level(id, difficulty, solo));
      for (let i = 0; i < all.length; i++) {
        const trio = [all[i], all[(i + 1) % all.length], all[(i + 2) % all.length]];
        for (const mode of ['voyage', 'fusion']) {
          const set = arrange(trio, mode);
          assert.equal(set.clips.length, mode === 'voyage' ? 3 : 9);
          if (mode === 'voyage') assert.equal(set.notes.length, trio.flatMap(c => c.notes).length);
          assert.ok(set.notes.every((n, i) => n.time >= 0 && n.end <= set.end && (!i || set.notes[i - 1].time <= n.time)));
          assert.ok(set.beats.every((b, i) => !i || set.beats[i - 1] <= b));
          const run = new Session(set.notes, undefined, difficulty, solo, null, 'quad');
          assert.equal(run.notes.length, set.notes.length);
          for (const clip of set.clips) {
            const scene = sceneAt(set.clips, clip.at);
            assert.equal(scene.local, clip.from);
            if (clip.at) assert.equal(scene.gate, clip);
            assert.ok(clip.from >= clip.fade);
            assert.ok(clip.from + clip.until - clip.at + clip.out <= clip.level.music.duration + 1e-6);
            const notes = set.notes.filter(n => n.time >= clip.at && n.time < clip.until);
            assert.ok(notes.length);
            for (const n of notes) {
              assert.ok(n.end <= clip.until);
              const t = n.time - clip.at + clip.from;
              const orig = clip.level.notes.find(o => Math.abs(o.time - t) < 1e-6 && n.side === o.side);
              assert.equal(orig.kind, n.kind);
              if (n.path)
                n.path.forEach((p, j) => assert.ok(Math.abs(p.time - n.time - (orig.path[j].time - orig.time)) < 1e-6));
            }
          }
        }
      }
    });
test('Fusion · resume in a crossfade preserves positions, complementary gains and silence on stop', () => {
  const set = arrange(
    ['boss1', 'mywork', 'evi6'].map(id => level(id, 'normal', true)),
    'fusion'
  );
  const { at, from } = set.clips[1];
  const actions = [],
    values = [];
  let stopped = 0;
  const ctx = {
    createBufferSource: () => ({
      connect() {},
      disconnect() {},
      stop() {
        stopped++;
      },
      start(...args) {
        actions.push(args);
      },
    }),
    createGain: () => ({
      connect() {},
      disconnect() {},
      gain: { setValueAtTime: (v, t) => values.push([v, t]), linearRampToValueAtTime() {} },
    }),
  };
  const live = schedule(ctx, {}, set.clips, 10, at);
  assert.equal(actions[1][0], at + 10);
  assert.ok(Math.abs(actions[1][1] - from) < 1e-6);
  assert.ok(Math.abs(values.filter(([, t]) => Math.abs(t - at - 10) < 1e-6).reduce((sum, [v]) => sum + v, 0) - 1) < 1e-6);
  live.stop();
  live.disconnect();
  assert.equal(stopped, 9);
});
