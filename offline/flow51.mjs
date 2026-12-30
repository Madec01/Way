// Rebuild the relaxed arrangement from the stem-authored V49 book.
// Keep every musical reference and its envelope on the surviving gestures.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { validateNotes } from '../atelier.js';
const root = 'tracks/boss1/';
const book = JSON.parse(fs.readFileSync(root + 'polyphony.json'));
assert.equal(book.edition, 49);
book.edition = 51;
const round = n => +n.toFixed(6);
const axis = new Map([
  [4.4685, 'up'],
  [13.303, 'right'],
  [22.4839, 'down'],
  [23.3955, 'down'],
  [36.7343, 'left'],
  [39.7392, 'left'],
  [54.0001, 'up'],
  [80.1351, 'right'],
  [83.1559, 'right'],
  [98.1092, 'up'],
  [116.3387, 'down'],
  [123.997, 'left'],
  [133.2235, 'down'],
]);
function trace(n) {
  const direction = axis.get(n.time);
  assert.ok(direction);
  if (n.time === 4.4685) return { ...n, flowAxis: direction };
  const horizontal = ['left', 'right'].includes(direction);
  const sign = ['left', 'up'].includes(direction) ? -1 : 1;
  const scale = Math.min(1, (n.end - n.time) / 2.2);
  const path = n.path.map(p => {
    const u = (p.time - n.time) / (n.end - n.time);
    // One shallow bow, with a shared horizontal tangent and height at handoff.
    const bow =
      n.duet === 'pass'
        ? -0.042 * Math.cos(Math.PI * u)
        : n.duet === 'receive'
          ? 0.042 * Math.cos(Math.PI * u)
          : 0.034 * Math.sin(Math.PI * u);
    const linear = (u - 0.5) * scale * sign;
    return {
      ...p,
      x: round((n.side < 0 ? 0.25 : 0.75) + (horizontal ? 0.162 * linear : bow * 0.41 * scale)),
      y: round(0.575 + (horizontal ? bow * scale : 0.384 * linear)),
    };
  });
  return { ...n, flowAxis: direction, path };
}
for (const [difficulty, page] of Object.entries(book.charts)) {
  for (const key of ['notes', 'soloNotes']) {
    const source = page[key],
      flows = source.filter(n => n.kind === 'flow').map(trace);
    if (key === 'notes' && difficulty !== 'accessible') {
      for (const time of [22.4839, 98.1092, 133.2235]) {
        const right = flows.find(f => f.time === time && f.side === 1);
        right.duet = 'twin';
        if (!flows.some(f => f.time === time && f.side === -1)) flows.push(trace({ ...right, side: -1 }));
      }
    }
    // Reserve both hands from the approach through the release. Preserve
    // synchronized pairs outside the ribbon as a unit.
    const rests = source.filter(n => n.kind !== 'flow' && !flows.some(f => n.end > f.time - 0.55 && n.time < f.end + 0.55));
    const result = [...rests, ...flows].sort((a, b) => a.time - b.time || a.side - b.side);
    assert.equal(validateNotes(result, 147.4535, difficulty, 130), '');
    page[key] = result;
    console.log(difficulty, key, result.length, flows.length);
  }
}
fs.writeFileSync(root + 'flow51.json', JSON.stringify(book) + '\n');
