import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ballet, motion, passages, travel } from './cosmos-motion.js';

const read = f => readFileSync('tracks/attraction2/' + f);
const score = JSON.parse(read('tides.json'));
const models = JSON.parse(read('reefs83.json'));
const bytes = read('reefs83.bin');
const ids = passages.map(([name]) => name);

function inspect(name) {
  const m = models[name];
  const rigs = models[m.source ?? name].rigs;
  const portal = ids.includes(m.source ?? name);
  assert.ok(m.count > 0 && m.count <= 65535 && m.length % 3 === 0 && rigs.length <= 48);
  assert.ok(m.start + 12 * m.count + 2 * m.length <= bytes.length);
  const pivot = i => bytes[m.start + 12 * i + 10];
  for (let i = 0; i < m.length; i += 3) {
    const at = m.start + 12 * m.count + 2 * i;
    const a = bytes.readUInt16LE(at),
      b = bytes.readUInt16LE(at + 2),
      c = bytes.readUInt16LE(at + 4);
    assert.ok(Math.max(a, b, c) < m.count);
    assert.equal(pivot(a), pivot(b));
    assert.equal(pivot(b), pivot(c));
  }
  let minZ = Infinity,
    maxZ = -Infinity,
    clearance = Infinity,
    radius = 0;
  for (let i = 0; i < m.count; i++) {
    const at = m.start + 12 * i;
    const x = bytes.readInt16LE(at) / 1000,
      y = bytes.readInt16LE(at + 2) / 1000,
      z = bytes.readInt16LE(at + 4) / 1000;
    assert.ok(bytes[at + 9] < 10);
    const { frames, parent } = rigs[pivot(i)];
    assert.equal(parent, -1);
    assert.equal(frames.length, 25);
    const nx = frames[0][3],
      ny = frames[0][7];
    // Same half-space for all corners and all samples of each rigid triangle.
    // The bound survives barycentric interpolation AND linear clip interpolation.
    for (const f of frames) {
      const row = j => f[j] * x + f[j + 1] * y + f[j + 2] * z + f[j + 3];
      const X = row(0),
        Y = row(4),
        Z = row(8);
      radius = Math.max(radius, Math.hypot(X, Y));
      minZ = Math.min(minZ, Z);
      maxZ = Math.max(maxZ, Z);
      if (portal) clearance = Math.min(clearance, (nx * X + ny * Y) / Math.hypot(nx, ny));
    }
  }
  assert.ok(Number.isFinite(radius + minZ + maxZ) && radius < 8);
  if (portal) assert.ok(clearance > 3.2 && minZ >= -2 && maxZ <= 2, JSON.stringify({ name, clearance, minZ, maxZ }));
  return { triangles: m.length / 3, radius, minZ, maxZ, clearance: portal ? clearance : null };
}

test('Attraction • reefs, continuous clearance through every clip and both LODs', () => {
  const geometry = {};
  for (const name of Object.keys(models)) {
    geometry[name] = inspect(name);
    if (!models[name].source) assert.ok(models[name + 'Low'].length < models[name].length);
  }
  const crossings = [];
  for (const stable of [false, true])
    for (const aspect of [390 / 844, 844 / 390]) {
      const speed = travel(1, stable);
      for (const [name, ...times] of passages) {
        const tiers = [geometry[name], geometry[name + 'Low']];
        const mount = (n, t) => ballet(motion(score, t), aspect, stable).models.filter(m => m.name === name)[n];
        for (const [n, t] of times.entries()) {
          const { x, y, z, scale, yaw, mirror } = mount(n, t);
          assert.ok(Math.abs(z) < 1e-5 && yaw === 0 && Math.abs(mirror) === 1);
          const guard = scale * Math.min(...tiers.map(v => v.clearance)) - Math.hypot(x, y);
          const entry = t - (scale * Math.max(...tiers.map(v => v.maxZ))) / speed;
          const exit = t - (scale * Math.min(...tiers.map(v => v.minZ))) / speed;
          for (const u of [entry - 0.01, entry, exit, exit + 0.01]) {
            const m = mount(n, u);
            assert.deepEqual([m.x, m.y, m.yaw, m.mirror, m.scale], [x, y, yaw, mirror, scale]);
            assert.ok(Math.abs(m.z - speed * (t - u)) < 1e-5);
          }
          assert.ok(guard > 2.7 && entry < t && exit > t);
          crossings.push({ name, stable, aspect, entry, centre: t, exit, guard });
        }
      }
    }
  if (process.env.REEF_AUDIT) console.log(JSON.stringify({ geometry, crossings }, null, 2));
});
