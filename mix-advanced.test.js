import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { arrange, melodicPhrases, schedule, addEntrances } from './setlist.js';
const json = path => JSON.parse(readFileSync(path));
const table = json('mix-phrases.json');
const load = (id, difficulty = 'normal') => {
  const level = json('tracks/' + id + '/v30/' + difficulty + '.rift.json');
  level.music = level.audio;
  level.phrases = melodicPhrases(level, table);
  return level;
};
test('Fusion · matches analyzed phrases and never replays a passage', () => {
  for (const mode of ['accessible', 'normal', 'expert', 'rift']) {
    const tracks = Object.keys(table).map(id => load(id, mode));
    let matched = 0;
    for (let i = 0; i < tracks.length; i++) {
      const level = tracks[i];
      assert.ok(level.phrases.length);
      const mix = arrange([level, tracks[(i + 1) % tracks.length], tracks[(i + 2) % tracks.length]], 'fusion');
      let previousEnd = 0;
      for (const c of mix.clips.filter(c => c.index === 0)) {
        assert.ok(c.from >= previousEnd);
        assert.ok(c.to + c.out <= level.music.duration);
        assert.ok(c.from >= c.fade);
        previousEnd = c.to;
        if (level.phrases.some(p => p.time === c.from) && level.phrases.some(p => p.end === c.to)) matched++;
        assert.ok(mix.notes.some(n => n.time >= c.at && n.end < c.until));
      }
    }
    assert.ok(matched >= tracks.length * 2.5, mode + ' · ' + matched);
  }
});
test('Fusion · stale metadata cannot drive phrase selection', () => {
  const level = load('mywork');
  assert.deepEqual(melodicPhrases(level, {}), []);
  assert.deepEqual(melodicPhrases({ ...level, audio: { sha256: 'mismatched' } }, table), []);
});
test('Fusion · instrumental excerpt is aligned, complementary and resumes at the exact offset', () => {
  const mix = arrange(
    ['boss1', 'mywork', 'evi6'].map(id => load(id)),
    'fusion'
  );
  const clip = mix.clips[1],
    hz = 1000,
    duration = clip.level.music.duration;
  const pcm = Float32Array.from({ length: Math.ceil(hz * duration) }, (_, i) => i);
  const local = { duration, sampleRate: hz, numberOfChannels: 1, getChannelData: () => pcm };
  let nodes = [];
  const ctx = {
    createBuffer: (n, l, h) => ({
      duration: l / h,
      length: l,
      copyToChannel(samples) {
        this.first = samples[0];
      },
    }),
    createGain: () => ({
      connect() {},
      disconnect() {},
      gain: {
        setValueAtTime(v) {
          this.initial ??= v;
        },
        linearRampToValueAtTime(v) {
          this.target = v;
        },
      },
    }),
    createBufferSource() {
      const node = {
        connect(output) {
          this.gain = output.gain;
        },
        disconnect() {},
        start(t, offset) {
          Object.assign(this, { t, offset });
        },
        stop() {
          this.stopped = true;
        },
      };
      nodes.push(node);
      return node;
    },
  };
  assert.throws(() => addEntrances(ctx, mix, 'mywork', { ...local, duration: 10 }), RangeError);
  addEntrances(ctx, mix, 'mywork', local);
  assert.ok(mix.clips.every(c => !!c.intro === (c.index === 1)));
  assert.equal(clip.intro.first, Math.round((clip.from - clip.fade) * hz));
  const begin = clip.at - clip.fade;
  const elapsed = 0.81 * clip.intro.duration;
  const live = schedule(ctx, {}, mix.clips, 4, begin + elapsed);
  const stem = nodes.find(n => n.buffer === clip.intro);
  const master = nodes.find(n => n.buffer === clip.level.music);
  assert.equal(stem.t, master.t);
  assert.ok(Math.abs(stem.offset - elapsed) < 1e-8);
  assert.ok(Math.abs(master.offset - (clip.from - clip.fade + stem.offset)) < 1e-8);
  assert.ok(stem.gain.initial > 0 && stem.gain.initial < 1);
  assert.equal(stem.gain.initial + master.gain.initial, 1);
  assert.equal(stem.gain.target, 0);
  assert.equal(master.gain.target, 1);
  live.stop();
  live.disconnect();
  assert.ok(nodes.every(n => n.stopped));
});
