import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkLocks, followMelody } from './flight-editor.js';

function read(key) {
  return JSON.parse(readFileSync(new URL('./tracks/boss1/' + key + '.json', import.meta.url)));
}
const book = read('flight');
const bands = read('deck-bands');
const chart = book.charts.normal;

test('Les verrous de vol protègent le tracé interpolé, les passages et les effets', () => {
  for (const lane of ['path', 'gates', 'effects']) {
    const after = structuredClone(chart);
    const target = after[lane][3];
    target.instrument = 'manual';
    assert.ok(checkLocks(chart, after, [[target.time, target.time + 0.1]]));
    assert.equal(checkLocks(chart, after, [[135, 140]]), '');
    if (lane === 'path') {
      const t = after.path[4].time;
      assert.ok(checkLocks(chart, after, [[t + 0.01, t + 0.1]]));
    }
  }
});

test('Le suivi MIDI de vol remodèle uniquement la sélection avec sa provenance', () => {
  assert.equal(bands.sha256, book.sha256);
  const path = structuredClone(chart.path);
  assert.ok(followMelody(path, bands, 'brass', [0, 14]));
  assert.ok(path.some((p, i) => p.y !== chart.path[i].y && p.sourceId.startsWith('deck-bands/brass/')));
  assert.deepEqual(path.filter(p => p.time > 14), chart.path.filter(p => p.time > 14));
  assert.equal(followMelody(path, bands, 'synth', [0, 0.2]), false);
});
