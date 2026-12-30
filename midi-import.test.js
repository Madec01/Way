import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMidi } from './midi-import.js';

const smf = (...chunks) =>
  Uint8Array.from([
    77,
    84,
    104,
    100,
    0,
    0,
    0,
    6,
    0,
    chunks.length > 1 ? 1 : 0,
    0,
    chunks.length,
    0,
    96,
    ...chunks.flatMap(a => [77, 84, 114, 107, 0, 0, 0, a.length, ...a]),
  ]).buffer;
test('MIDI • merge tracks, integrate tempo changes and preserve bends, leading silence and running status', () => {
  const bytes = smf(
    [0, 255, 88, 4, 3, 2, 24, 8, 96, 255, 81, 3, 15, 66, 64, 96, 255, 47, 0],
    [48, 144, 65, 112, 0, 72, 86, 48, 224, 0, 96, 48, 144, 65, 0, 0, 72, 0, 0, 255, 47, 0]
  );
  const result = parseMidi(bytes, 'piano', 'lead');
  assert.equal(result.duration, 1.5);
  assert.deepEqual(result.tempo, [{ time: 0.5, bpm: 60 }]);
  assert.deepEqual(result.signatures, [{ time: 0, meter: 3, denominator: 4 }]);
  const notes = result.events.filter(e => e.type === 'note');
  assert.equal(new Set(result.events.map(e => e.id)).size, 4);
  assert.deepEqual(
    notes.map(e => [e.pitch, e.time, e.end, e.contour.at(-1).pitch]),
    [
      [65, 0.25, 1, 66],
      [72, 0.25, 1, 73],
    ]
  );
});
test('MIDI • refuse incomplete data, missing running status and independent clocks', () => {
  assert.throws(() => parseMidi(new ArrayBuffer(1)));
  assert.throws(() => parseMidi(smf([0, 72, 0])));
  assert.throws(() => parseMidi(smf([0, 255, 81, 3, 1])));
  const b = smf([0, 144, 60, 127, 96, 128, 60, 0]);
  assert.equal(parseMidi(b, 'bass', 'bass').events.find(e => e.type === 'note').end, 0.5);
  new Uint8Array(b)[7] = 2;
  assert.throws(() => parseMidi(b));
});
