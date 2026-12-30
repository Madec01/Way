import { readFileSync } from 'node:fs';
import { arrange } from '../arrange.js';
import { validateNotes } from '../atelier.js';
import assert from 'node:assert/strict';
for (const id of ['boss1', 'boss3', 'mywork', '28012022', 'desert3', 'attraction2', 'evi6', 'zen']) {
  const read = path => JSON.parse(readFileSync(new URL('../tracks/' + id + '/' + path, import.meta.url)));
  const base = read('v30/normal.rift.json'),
    marks = read('analysis.json'),
    original = JSON.stringify(base);
  const result = [];
  for (const solo of [false, true]) {
    let previous = 0;
    for (const difficulty of ['accessible', 'normal', 'expert', 'rift']) {
      const start = performance.now();
      const { notes } = arrange(base.notes, { base, marks, duration: base.audio.duration, bpm: base.bpm, difficulty, solo });
      const dt = Math.round(performance.now() - start);
      assert.equal(validateNotes(notes, base.audio.duration, difficulty, base.bpm), '');
      assert.ok(notes.length > previous);
      previous = notes.length;
      result.push([notes.length, dt]);
    }
  }
  assert.equal(JSON.stringify(base), original);
  console.log(id, result.map(r => r[0]).join(' '), 'max', Math.max(...result.map(r => r[1])) + 'ms');
}
