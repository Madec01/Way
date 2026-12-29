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
