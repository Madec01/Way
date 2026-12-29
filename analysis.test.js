import test from 'node:test';
import assert from 'node:assert/strict';
import { analyse, generate, validate } from './analysis.js';

function clicks() {
  const sampleRate = 22050,
    duration = 32;
  const samples = new Float32Array(sampleRate * duration);
  for (let i = 0; i < 32; i++) {
    for (let j = 0; j < 800; j++) {
      samples[i * sampleRate * 0.5 + j] = Math.sin(j * 0.022) * Math.exp(-j / 100);
      samples[Math.round((i * 0.4 + 16) * sampleRate) + j] = Math.sin(j * 0.1) * Math.exp(-j / 100);
    }
  }
  return { sampleRate, duration, numberOfChannels: 1, getChannelData: () => samples };
}

test('Tracks a local tempo change and a silent outro', () => {
  const analysis = analyse(clicks());
  assert.equal(analysis.tempi[0].bpm, 120);
  assert.equal(analysis.tempi.at(-1).bpm, 150);
  assert.equal(analysis.sections.at(-1).kind, 'Calme');
  assert.ok(analysis.accents.length >= 60);
  assert.ok(analysis.beats.every((t, i, beats) => i === 0 || t > beats[i - 1]));
});

test('All generated charts are playable and become denser', () => {
  let count = 0;
  for (const d of ['Accessible', 'Normal', 'Expert']) {
    const chart = generate(clicks(), d);
    assert.deepEqual(validate(chart, 32), []);
    assert.ok(chart.events.length > count);
    count = chart.events.length;
    assert.ok(chart.events.at(-1).time < 29);
  }
});

test('Rejects overlapping gestures, insufficient lead and impossible lanes', () => {
  const bad = { time: 1, lane: 1, type: 'jump', window: 0.12, lead: 2, duration: 0.6 };
  const chart = { events: [bad, { ...bad, time: 1.5, lead: 0.3, type: 'left' }] };
  assert.equal(validate(chart, 3).length, 3);
});
