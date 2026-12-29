import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Run } from './engine.js';
import { validate } from './analysis.js';

const chart = JSON.parse(readFileSync(new URL('./tracks/boss1.json', import.meta.url)));
for (const [difficulty, count] of Object.entries({ Accessible: 81, Normal: 123, Expert: 154 })) {
  test('Boss 1 · ' + difficulty, () => {
    const level = { ...chart, ...chart.variants[difficulty], difficulty };
    assert.deepEqual(validate(level, 147.45), []);
    const run = new Run(level);
    for (const event of level.events) assert.ok(run.gesture(event.type, event.time));
    run.tick(147.45);
    assert.equal(run.best, count);
    assert.equal(run.grade, 'S+');
  });
}
