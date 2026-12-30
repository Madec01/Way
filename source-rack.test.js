import test from 'node:test';
import assert from 'node:assert/strict';
import { alignment, mergeAnalysis } from './source-rack.js';
test('Two equally long signals with 125 ms lag need negative offset', () => {
  function buffer(offset) {
    const d = new Float32Array(40000);
    for (const t of [0.4, 1.1, 2.4, 3.8, 5.6, 6.1])
      d.fill(0.8, Math.round((t + offset) * 6000), Math.round((t + offset) * 6000) + 35);
    return { duration: 40 / 6, sampleRate: 6000, getChannelData: () => d };
  }
  assert.equal(alignment(buffer(0), buffer(0.125)).offset, -0.125);
  assert.equal(alignment(buffer(0), buffer(0)).offset, 0);
});
test('Reject conflicting fingerprints and preserve user corrections', () => {
  const s = { id: 'a', sha256: 'stem', offset: -0.125, adjusted: true, events: [] };
  const json = { version: 1, audio: { sha256: 'master' }, sources: [{ ...s, offset: 0 }] };
  assert.throws(() => mergeAnalysis([s], json, 'other'));
  assert.throws(() => mergeAnalysis([{ ...s, sha256: 'x' }], json, 'master'));
  assert.equal(mergeAnalysis([s], json, 'master')[0].offset, -0.125);
});
