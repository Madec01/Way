import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { railwayDistance as dist, station, express } from './metropolis.js';
test('Un seul Maestro, franchi au même instant, trois fois plus de ville', () => {
  const heads = express.filter(p => p.kind === 'director');
  assert.equal(heads.length, 1);
  assert.equal(heads[0].z, dist(station(131.6)));
  assert.ok(dist(440) > 1320);
  let p = -1;
  for (let f = 0; f <= 147 * 120; f++) {
    const q = dist(station(f / 120));
    assert.ok(q > p);
    p = q;
  }
});
