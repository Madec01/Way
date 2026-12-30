import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateNotes } from './atelier.js';
import { Session } from './orbs.js';
import { mergeAnalysis } from './source-rack.js';
const read = name => JSON.parse(readFileSync('tracks/attraction2/' + name + '.json'));
const { master, pages, lights } = read('performance');
const sources = mergeAnalysis([], read('instruments'), master);
const events = new Map(sources.flatMap(s => s.events.map(e => [e.id, e.time + s.offset])));
test('Attraction 2 • five audio envelopes and ten analysis lanes', () => {
  assert.equal(sources.length, 10);
  assert.equal(lights.length, 5);
  for (const lane of lights) assert.ok(lane.length === 3326 && lane.some(v => v > 100));
});
for (const [mode, page] of Object.entries(pages)) {
  const chart = read('v30/' + mode + '.rift');
  for (const solo of [false, true])
    test('Attraction 2 • ' + mode + (solo ? ' solo' : ' duo'), () => {
      const notes = solo ? page.soloNotes : page.notes;
      assert.equal(chart.audio.sha256, master);
      assert.equal(validateNotes(notes, chart.audio.duration, mode, chart.bpm), '');
      assert.equal(new Session(notes, undefined, mode, solo).notes.length, notes.length);
      assert.ok(notes.filter(n => events.has(n.sourceId)).length > notes.length * 0.95);
      for (const n of notes) {
        if (n.stemId && n.kind !== 'flow') assert.ok(Math.abs(events.get(n.sourceId) - n.time) < 0.001);
        if (n.kind === 'flow') {
          assert.equal(n.stemId, 'synth-midi');
          for (const p of n.path) assert.ok((p.x - 0.5) * n.side > 0.06 && p.y < 0.85 && p.y > 0.25);
        }
      }
    });
}
