import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { arrange, propose } from './arrange.js';
import { validateNotes } from './atelier.js';

const tap = (time, side = -1) => ({ time, end: time, kind: 'tap', side });
const onset = (time, opts = {}) => ({
  id: 'a' + time,
  time,
  end: time,
  type: 'onset',
  importance: 0.86,
  confidence: 0.92,
  ...opts,
});
const event = (time, end, type, opts = {}) => onset(time, { id: 'n' + time, type, end, ...opts });
const ctx = { start: 0, end: 12, duration: 12, bpm: 130, difficulty: 'normal' };
const sources = [
  { id: 'kit', role: 'kick', offset: -0.04, events: [onset(1.04), onset(2.04), onset(3.04), onset(4.04)] },
  { id: 'low', role: 'bass', events: [event(5, 6, 'note')] },
  {
    id: 'synth',
    role: 'lead',
    events: [
      event(2, 3.8, 'phrase', {
        contour: [
          { time: 2, pitch: 57 },
          { time: 2.6, pitch: 61 },
          { time: 3.2, pitch: 67 },
          { time: 3.8, pitch: 65 },
        ],
      }),
      onset(4.8),
    ],
  },
];
const options = { ...ctx, sources };

test('Live • source offset is used once, thresholds are selectable, no blind beat snapping', () => {
  const notes = [tap(0.96), tap(1.99), tap(2.88), tap(7)];
  const original = structuredClone(notes);
  assert.deepEqual(propose(notes, { ...options, mode: 'raw' }), []);
  const light = propose(notes, { ...options, mode: 'light', sourceId: 'kit' });
  assert.deepEqual(
    light.map(c => c.after.time),
    [1]
  );
  assert.equal(light[0].eventId, 'a1.04');
  assert.equal(light[0].before.time, 0.96);
  assert.equal(light[0].sourceId, 'kit');
  assert.equal(light[0].confidence, 0.92);
  assert.equal(light[0].conflict, '');
  assert.deepEqual(
    propose(notes, { ...options, mode: 'custom', limit: 0.015, sourceId: 'kit' }).map(c => c.after.time),
    [2]
  );
  assert.deepEqual(propose(notes, { ...ctx, marks: { beats: [1, 2, 3, 7] } }), []);
  assert.deepEqual(
    propose(notes, { ...options, start: 2.5, end: 3.5, mode: 'musical' }).map(c => c.after.time),
    [3]
  );
  assert.deepEqual(notes, original);
});

test('Live • selected sustained note and phrase define a hold and a smooth ergonomic Flow', () => {
  const notes = [
    { time: 4.96, end: 5.94, kind: 'hold', side: -1 },
    {
      time: 2.04,
      end: 3.77,
      kind: 'flow',
      side: 1,
      path: [
        { time: 2.04, x: 0.7, y: 0.73 },
        { time: 2.5, x: 0.73, y: 0.47 },
        { time: 2.51, x: 0.81, y: 0.58 },
        { time: 3.77, x: 0.84, y: 0.35 },
      ],
    },
  ];
  const [hold, flow] = propose(notes, { ...options, mode: 'musical' });
  assert.equal(hold.after.time, 5);
  assert.equal(hold.after.end, 6);
  assert.equal(flow.after.time, 2);
  assert.equal(flow.after.end, 3.8);
  assert.equal(flow.sourceId, 'synth');
  const p = flow.after.path;
  assert.ok(p[0].y > p.at(-1).y);
  assert.ok(p[0].x < p.at(-1).x);
  for (let i = 1; i < p.length; i++) {
    const dt = p[i].time - p[i - 1].time;
    assert.ok(Math.abs(p[i].y - p[i - 1].y) <= dt * 0.681);
    assert.ok(Math.abs(p[i].x - p[i - 1].x) <= dt * 0.361);
    assert.ok(p[i].x >= 0.6 && p[i].x <= 0.89);
  }
  assert.equal(validateNotes([flow.after, hold.after], 12), '');
});

test('Live • protected regions and simultaneous proposals cannot silently invalidate another thumb', () => {
  const notes = [tap(0.96), tap(1.26), tap(1.96)];
  const changes = propose(notes, { ...options, locks: [{ time: 1.9, end: 2.4 }] });
  assert.equal(changes.length, 1);
  assert.match(changes[0].conflict, /occupé/);
  assert.equal(propose([tap(1.95)], { ...options, otherNotes: [tap(2.01)] })[0].conflict.length > 0, true);
  assert.match(propose([tap(0.96)], { ...options, locks: [{ time: 0.99, end: 1.02 }] })[0].conflict, /verrou/);
});

test('A–B • locks, crossing notes and external layers are preserved', () => {
  const notes = [
    tap(0.1),
    { ...tap(0.5), kind: 'hold', end: 1.3 },
    tap(2.05),
    { ...tap(3), locked: true },
    tap(4.8),
    tap(8),
  ];
  const original = structuredClone(notes);
  const result = arrange(notes, {
    ...options,
    start: 1,
    end: 5,
    regenerate: true,
    locks: [{ time: 2, end: 2.5 }],
    moments: [{ time: 4.7, end: 5, locked: true }],
    otherNotes: [tap(4)],
  });
  assert.deepEqual(notes, original);
  for (const note of notes) assert.ok(result.notes.some(n => JSON.stringify(n) === JSON.stringify(note)));
  assert.equal(result.notes.filter(n => n.time === 4 && n.side === -1).length, 0);
  assert.equal(validateNotes(result.notes, 12), '');
});

test('Composition • scoped hand profiles, deduplication, effects, rest and intentional double', () => {
  const profiles = [
    { sourceId: 'kit', side: -1, start: 1, end: 3.5 },
    { sourceId: 'synth', side: 1, start: 1, end: 3.9 },
  ];
  const moments = [
    { time: 3.9, end: 4.6, kind: 'calm' },
    { time: 5, end: 6.4, sourceId: 'low', gesture: 'hold', forbid: 'tap', effect: 'halo' },
    { time: 7, end: 7, kind: 'drop', gesture: 'double', effect: 'portal' },
  ];
  const result = arrange([], { ...options, profiles, moments, marks: { accents: [{ ...onset(1.015), type: 'kick' }] } });
  assert.equal(result.notes.filter(n => Math.abs(n.time - 1) < 0.04).length, 1);
  assert.deepEqual(
    result.notes.filter(n => n.time === 2).map(n => n.side),
    [-1, 1]
  );
  assert.equal(result.notes.find(n => n.time === 2 && n.side === 1).kind, 'flow');
  assert.ok(!result.notes.some(n => n.time >= 3.9 && n.time < 4.6));
  assert.deepEqual(
    result.notes.filter(n => n.time === 7).map(n => n.side),
    [-1, 1]
  );
  assert.equal(result.notes.find(n => n.time === 5).kind, 'hold');
  assert.equal(result.fx.filter(f => f.type === 'kick' && f.time < 1.1).length, 1);
  assert.ok(result.fx.some(f => f.type === 'portal' && f.time === 7));
  assert.equal(validateNotes(result.notes, 12), '');
});

test('Composition • isolated phrase reserves both hands and keeps the requested hand', () => {
  const { notes } = arrange([], {
    ...options,
    moments: [{ time: 2, end: 3.8, gesture: 'flow', sourceId: 'synth', side: -1, exclusive: true }],
  });
  const phrase = notes.filter(n => n.time >= 2 && n.time < 3.8);
  assert.equal(phrase.length, 1);
  assert.equal(phrase[0].side, -1);
  assert.equal(phrase[0].kind, 'flow');
  assert.ok(phrase[0].path[0].y > phrase[0].path.at(-1).y);
});
test('Master • full Boss 1, each arrangement is playable, layered and independent', () => {
  const marks = JSON.parse(readFileSync(new URL('./tracks/boss1/analysis.json', import.meta.url)));
  const original = JSON.parse(readFileSync(new URL('./tracks/boss1/v30/normal.rift.json', import.meta.url))).notes;
  const saved = JSON.stringify(original);
  for (const solo of [false, true]) {
    let previous = 0;
    for (const difficulty of ['accessible', 'normal', 'expert', 'rift']) {
      const { notes, report } = arrange(original, { difficulty, solo, marks, duration: marks.duration, bpm: marks.bpm });
      assert.equal(validateNotes(notes, marks.duration, difficulty, marks.bpm), '');
      assert.ok(notes.length > previous);
      previous = notes.length;
      assert.ok(report.length);
      assert.ok(notes.some(n => n.kind === 'flow'));
      if (solo)
        for (const flow of notes.filter(n => n.kind === 'flow')) {
          assert.ok(notes.every(n => n === flow || n.time >= flow.end + 0.55 - 0.001 || n.end <= flow.time - 0.55 + 0.001));
        }
    }
  }
  assert.equal(JSON.stringify(original), saved);
});
test('A–B • regenerating a kick layer uses the real kick stem, keeping other regions and layers intact', () => {
  const s = { active: 'x', layers: [{ id: 'x', role: 'kick' }] };
  const outside = tap(10);
  const result = arrange([outside], { ...options, s, regenerate: true, start: 1, end: 8 });
  assert.deepEqual(
    result.notes.map(n => n.time),
    [1, 2, 3, 4, 10]
  );
  assert.deepEqual(result.notes.at(-1), outside);
  assert.ok(result.notes.slice(0, -1).every(n => n.stemId === 'kit'));
});
test('FX • quiet auxiliary stems do not impose global silence, chart lighting is preserved', () => {
  const base = { fx: [{ type: 'intensity', value: 0.25, time: 2 }] };
  const result = arrange([], {
    ...ctx,
    base,
    sources: [{ id: 'sn', role: 'snare', events: [event(2, 7, 'section', { kind: 'silence' })] }],
  });
  assert.deepEqual(result.fx, base.fx);
});
