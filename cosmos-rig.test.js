import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { poseRig } from './rig.js';
import { motion, ballet } from './cosmos-motion.js';

const read = f => readFileSync('tracks/attraction2/' + f);
const score = JSON.parse(read('tides.json'));
const models = {};
const phases = [
  0, 15.644, 40.88977, 56.075, 56.076, 58.602, 89.7959, 97.86262, 103.863, 103.864, 104.776, 109.372, 134.4943, 144.06, 147.967, 147.968,
  148.884, 149.802, 151.64, 153.478, 159, 165.2,
];
const animation = phases.map(t => ballet(motion(score, t), 844 / 390).models);

function vertex(m, i, pose) {
  const offset = m.start + 12 * i,
    b = m.bytes;
  const j = b[offset + 10] * 12;
  const x = b.readInt16LE(offset) / 1000,
    y = b.readInt16LE(offset + 2) / 1000,
    z = b.readInt16LE(offset + 4) / 1000;
  const at = k => x * pose[k] + y * pose[k + 1] + z * pose[k + 2] + pose[k + 3];
  return [at(j), at(j + 4), at(j + 8)];
}
const dist = ([x, y, z], [u, v, w]) => Math.hypot(x - u, y - v, z - w);
const rigAt = (m, i) => m.rigs[m.bytes[m.start + 12 * i + 10]];

for (const stem of ['iris83', 'partners83']) {
  const table = JSON.parse(read(stem + '.json')),
    bytes = read(stem + '.bin');
  let end = 0;
  for (const [name, item] of Object.entries(table)) {
    const source = item.source ?? name;
    const m = (models[name] = { ...item, bytes, rigs: table[source].rigs });
    const start = end;
    end = m.start + m.count * 12 + 2 * m.length;
    test('Attraction • ' + name + ' indices, rigid weights and animated extent', () => {
      assert.equal(m.start, start);
      assert.ok(m.count > 0 && m.count <= 65535 && m.length > 0 && m.length % 3 === 0);
      assert.ok(m.rigs.length <= 48 && m.rigs.length > 0);
      m.rigs.forEach(({ parent, frames }, i) => {
        assert.ok(parent >= -1 && parent < i);
        assert.equal(frames.length, 25);
        assert.ok(frames.every(row => row.length === 12 && row.every(Number.isFinite)));
      });
      const used = new Set();
      for (let i = 0; i < m.length; i++) {
        const ix = bytes.readUInt16LE(m.start + 12 * m.count + 2 * i);
        assert.ok(ix < m.count);
        used.add(ix);
      }
      assert.equal(used.size, m.count);
      for (let i = 0; i < m.count; i++) {
        assert.ok(rigAt(m, i) && bytes[m.start + 12 * i + 9] < 10);
      }
      if (item.source) assert.ok(m.length < table[source].length);
      let radius = 0;
      for (const scene of animation) {
        const roots = scene.filter(o => o.stem === stem && o.name === source);
        assert.equal(roots.length, 1);
        const pose = poseRig(m.rigs, roots[0].channels);
        assert.ok(pose.every(Number.isFinite));
        for (let i = 0; i < m.count; i++) radius = Math.max(radius, Math.hypot(...vertex(m, i, pose)));
      }
      assert.ok(radius > 1 && radius < 8, name + ' radius ' + radius);
    });
  }
  test(stem + ' • complete binary coverage', () => assert.equal(end, bytes.length));
}

// Farthest vertex relative to each local pivot. Compare the same stored index
// throughout a motion, including the angular tip of each sail and petal.
function tips(m, pattern) {
  const indices = new Map();
  for (let i = 0; i < m.count; i++) {
    const r = rigAt(m, i);
    if (!pattern.test(r.name)) continue;
    const off = m.start + 12 * i;
    const d = Math.hypot(m.bytes.readInt16LE(off), m.bytes.readInt16LE(off + 2), m.bytes.readInt16LE(off + 4));
    if ((indices.get(r)?.d ?? -1) < d) indices.set(r, { i, d });
  }
  assert.ok(indices.size, pattern.source);
  return [...indices.values()].map(({ i }) => i);
}
function change(m, pattern, channel, base = {}) {
  const a = poseRig(m.rigs, { ...base, [channel]: 0 }),
    b = poseRig(m.rigs, { ...base, [channel]: 1 });
  return tips(m, pattern).map(i => dist(vertex(m, i, a), vertex(m, i, b)));
}

for (const suffix of ['', 'Low']) {
  test('Attraction • isolated controls reach exported vertices ' + suffix, () => {
    const combined = { ...motion(score, 103.38175), kick: 0.73, bass: 0.58, gyro: 0.83 };
    const core = models['core' + suffix],
      crown = models['crown' + suffix];
    const aligned = { gazeX: 0.5, gazeY: 0.5 };
    const lip = tips(core, /Diaphragme/)[0];
    const radius = kick => {
      const [x, y] = vertex(core, lip, poseRig(core.rigs, { ...aligned, kick }));
      return Math.hypot(x, y);
    };
    assert.ok(radius(1) < 0.7 * radius(0));
    for (const state of [aligned, combined, { ...combined, split: 1 }, { ...combined, bloom: 1, branch: 1 }]) {
      assert.ok(change(core, /Enfoncement/, 'kick', state)[0] > 0.25);
      assert.ok(change(core, /Enfoncement/, 'bass', state)[0] > 0.05);
      assert.ok(change(core, /Diaphragme/, 'gazeY', state)[0] > 0.3);
      assert.ok(change(models['orbits' + suffix], /Support/, 'gyro', state).every(x => x > 0.1));
      assert.ok(change(models['blades' + suffix], /Impact/, 'kick', state).every(x => x > 0.1));
      for (let i = 0; i < 7; i++) {
        const off = poseRig(crown.rigs, { ...state, ['sector' + i]: 0 });
        const on = poseRig(crown.rigs, { ...state, ['sector' + i]: 1 });
        for (const ix of tips(crown, /Secteur/)) {
          const d = dist(vertex(crown, ix, off), vertex(crown, ix, on));
          if (rigAt(crown, ix).channel === 'sector' + i) assert.ok(d > 0.3);
          else assert.equal(d, 0);
        }
      }
    }
  });
  test('Attraction • membrane, wing and tail deformation ' + suffix, () => {
    const am = models['amethyst' + suffix],
      au = models['aureole' + suffix];
    for (const [m, pattern] of [
      [am, /Rayon/],
      [au, /Dentelle/],
    ]) {
      for (const c of ['wing', 'glide']) assert.ok(change(m, pattern, c).every(x => x > 0.08));
      assert.ok(change(m, pattern, 'fan').some(x => x > 0.4));
    }
    assert.ok(change(au, /Ombrelle/, 'fan').every(x => x > 0.2));
    assert.ok(change(am, /Rachis/, 'bend').some(x => x > 0.25));
    assert.ok(change(models['lids' + suffix], /Ourlet/, 'branch', { bloom: 1 }).every(x => x > 0.1));
    assert.ok(change(models['lids' + suffix], /Pétale|Ourlet/, 'bloom', { bud: 1 }).every(x => x > 0.4));
  });
}

test('Attraction • suppress one visual source at a time in the real timing evaluator', () => {
  const zero = score.phase.map(() => 0);
  const muteLane = index => score.lights.map((row, i) => (i === index ? zero : row));
  const cases = [
    [104.776, { kicks: [] }, 'kick', 'core', /Enfoncement/],
    [97.86262, { percussion: [] }, 'sector0', 'crown', /Secteur 0/],
    [107.532, { lights: muteLane(1) }, 'bass', 'core', /Enfoncement/],
    [107.532, { melody: score.melody.map(() => 0.5) }, 'gazeY', 'blades', /Impact/],
    [107.532, { lights: muteLane(3), phase: zero }, 'gyro', 'orbits', /Support/],
  ];
  for (const [t, muted, channel, model, pattern] of cases) {
    const original = motion(score, t),
      off = motion({ ...score, ...muted }, t);
    for (const c of ['kick', 'sector0', 'bass', 'gazeY', 'gyro', 'split', 'bloom']) {
      if (c === channel) assert.notEqual(original[c], off[c], channel);
      else assert.equal(original[c], off[c], channel + ' affects ' + c);
    }
    for (const suffix of ['', 'Low']) {
      const m = models[model + suffix];
      const a = poseRig(m.rigs, original),
        b = poseRig(m.rigs, off);
      assert.ok(
        tips(m, pattern).some(i => dist(vertex(m, i, a), vertex(m, i, b)) > 0.01),
        channel
      );
    }
  }
});
