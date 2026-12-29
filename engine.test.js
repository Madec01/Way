import test from 'node:test';
import assert from 'node:assert/strict';
import { Run } from './engine.js';
import { Clock, demo } from './audio.js';
import { bind } from './input.js';
import { validate } from './analysis.js';
const ctx = {
  createBuffer: (c, n, hz) => {
    const a = new Float32Array(n);
    return { duration: n / hz, getChannelData: () => a };
  },
};
const { chart, buffer } = demo(ctx);
test('metronome sample range, accents and absolute drop', () => {
  const pcm = buffer.getChannelData(0);
  assert(pcm.every(x => Math.abs(x) <= 1));
  assert(pcm.slice(16 * 44100, 16 * 44100 + 2000).some(x => x > 0.5));
  assert(chart.fx.some(e => e.type === 'particles' && e.time === 16 && e.value === 1));
});
for (const difficulty of ['Accessible', 'Normal', 'Expert']) {
  test(difficulty + ' · deterministic complete run at 15, 30, 60 and 120 fps', () => {
    const { chart } = demo(ctx, difficulty);
    assert.deepEqual(validate(chart, 32), []);
    const scores = new Set();
    for (const fps of [15, 30, 60, 120]) {
      const run = new Run(chart);
      let i = 0;
      for (let f = 0; f <= 32 * fps; f++) {
        const t = f / fps;
        while (chart.events[i]?.time <= t) {
          const e = chart.events[i++];
          assert(run.gesture(e.type, e.time));
        }
        run.tick(t);
      }
      assert.equal(run.combo, chart.events.length);
      assert.equal(run.grade, 'S+');
      assert.equal(run.accuracy, 100);
      assert(run.fever);
      scores.add(run.score);
    }
    assert.equal(scores.size, 1);
    assert(!chart.events.some(e => e.done));
  });
}
test('inclusive windows and early taps', () => {
  for (const [delta, label] of [
    [40, 'Parfait'],
    [41, 'Excellent'],
    [80, 'Excellent'],
    [81, 'Correct'],
    [120, 'Correct'],
    [121, 'Manqué'],
  ]) {
    for (const sign of [-1, 1]) {
      const r = new Run(chart);
      r.gesture('jump', 2 + (sign * delta) / 1000);
      assert.equal(r.feedback.label, label);
    }
  }
});
test('a late input does not debit an already expired note twice', () => {
  const r = new Run(chart);
  r.tick(2.121);
  const life = r.life;
  r.gesture('jump', 2.13);
  assert.equal(r.life, life);
  assert.equal(r.judged, 1);
});
test('missed turn recovers, practice never fails, fatal run stops', () => {
  const r = new Run(chart, 10, 16, true);
  const turn = r.events.find(e => e.type === 'right');
  r.tick(turn.time + 0.21);
  assert(r.lane > 1 && r.lane < 2);
  r.tick(turn.time + 0.4);
  assert.equal(r.lane, 2);
  assert(r.gesture('shoot', 12));
  r.tick(40);
  assert(!r.failed);
  const full = new Run(chart);
  full.tick(32);
  assert(full.failed);
  assert.equal(full.life, 0);
});
test('play, pause, resume, preroll and seek use AudioContext time only', () => {
  const c = {
    currentTime: 42,
    createGain: () => ({ gain: {}, connect() {} }),
    createBufferSource: () => ({ start() {}, stop() {}, connect() {}, disconnect() {} }),
  };
  const clock = new Clock(c);
  clock.play(buffer, -1);
  c.currentTime += 3;
  assert.equal(clock.pause(), 2);
  c.currentTime += 500;
  assert.equal(clock.time(), 2);
  clock.play(buffer, clock.time());
  c.currentTime += 4;
  assert.equal(clock.time(), 6);
  clock.play(buffer, 19);
  assert.equal(clock.time(), 19);
});
test('one swipe on threshold, no spurious tap, quick repeat and cancellation', () => {
  globalThis.window = new EventTarget();
  const el = Object.assign(new EventTarget(), { style: {}, setPointerCapture() {} });
  const received = [];
  const unbind = bind(el, (type, t) => received.push([type, t]));
  function send(type, x, t) {
    const e = Object.assign(new Event('pointer' + type), { pointerId: 1, button: 0, clientX: x, clientY: 100 });
    Object.defineProperty(e, 'timeStamp', { value: t });
    el.dispatchEvent(e);
  }
  send('down', 0, 0);
  send('move', 25, 24);
  send('move', 40, 45);
  send('up', 2, 80);
  send('down', 5, 90);
  send('up', 2, 120);
  send('down', 0, 130);
  send('move', 18, 150);
  send('up', 2, 160);
  send('down', 0, 170);
  send('cancel', 0, 175);
  send('up', 0, 180);
  unbind();
  delete globalThis.window;
  assert.deepEqual(received, [
    ['right', 24],
    ['shoot', 120],
  ]);
});

test('Foley follows the judgement, scheduled landing and pause, independently of music', () => {
  const voices = [];
  const clock = new Clock({
    currentTime: 12,
    createGain: () => ({ gain: {}, connect() {} }),
    createBuffer: (_, n) => {
      const data = [new Float32Array(n), new Float32Array(n)];
      return { getChannelData: i => data[i] };
    },
    createBufferSource: () => ({
      playbackRate: {},
      connect() {},
      disconnect() {
        this.detached = true;
      },
      start(at) {
        this.at = at;
        voices.push(this);
      },
      stop() {
        this.stopped = true;
      },
    }),
  });
  const r = new Run(chart);
  r.gesture('jump', 2);
  const { type, duration, perfect } = r.feedback;
  assert.equal(type, 'jump');
  assert.equal(duration, 0.44);
  assert(perfect);
  clock.sfx(true, type, duration, perfect, 0.04);
  assert.deepEqual(
    voices.map(v => v.at),
    [12, 12.4, 12.008]
  );
  clock.pause();
  assert(voices.every(v => v.stopped && v.detached));
  clock.effects = 0;
  clock.sfx(false);
  assert.equal(voices.length, 3);
  assert.equal(clock.volume, 0.85);
  clock.effects = 0.5;
  clock.sfx(true, 'slide', 0.55);
  assert(Math.abs(voices.at(-1).playbackRate.value - 0.8) < 1e-6);
  clock.sfx(false);
  for (const kind of ['shoot', 'left', 'right']) clock.sfx(true, kind);
  assert.equal(clock.samples.size, 8);
  for (const sample of clock.samples.values()) {
    for (const channel of [0, 1]) {
      const pcm = sample.getChannelData(channel);
      assert(pcm.every(x => Math.abs(x) < 0.8));
      assert(pcm.some(x => Math.abs(x) > 0.02));
    }
  }
  assert.deepEqual(clock.samples.get('left').getChannelData(0), clock.samples.get('right').getChannelData(1));
  for (let i = 0; i < 60; i++) clock.sfx(true, 'jump', 0.45, true);
  assert.equal(voices.filter(v => !v.stopped).length, 12);
  clock.pause();
  assert.equal(clock.voices.size, 0);
});

test('two thumbs score on contact, without waiting for releases or repeating on click', () => {
  globalThis.window = new EventTarget();
  const el = Object.assign(new EventTarget(), { style: {} });
  const calls = [];
  const unbind = bind(
    el,
    (action, ts) => calls.push([action, ts]),
    () => false
  );
  function touch(id, type, time, action) {
    el.closest = () => action && { dataset: { action } };
    const e = Object.assign(new Event(type), { button: 0, pointerType: 'touch', pointerId: id });
    Object.defineProperty(e, 'timeStamp', { value: time });
    el.dispatchEvent(e);
  }
  touch(1, 'pointerdown', 111, 'shoot');
  touch(2, 'pointerdown', 155, 'left');
  assert.deepEqual(calls, [
    ['shoot', 111],
    ['left', 155],
  ]);
  touch(2, 'pointerup', 164, 'left');
  touch(1, 'pointerup', 251, 'shoot');
  touch(1, 'click', 260, 'shoot');
  touch(3, 'pointerdown', 340);
  touch(3, 'pointerup', 350);
  assert.equal(calls.length, 2);
  unbind();
  delete globalThis.window;
});
