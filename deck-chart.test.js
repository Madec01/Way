import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = file => JSON.parse(readFileSync('tracks/boss1/' + file + '.json'));
const book = read('deck'),
  analysis = read('analysis');
test('Cockpit • master fingerprint, light envelopes and both drops', () => {
  assert.equal(analysis.audio.sha256, book.sha256);
  assert.equal(analysis.duration, book.duration);
  for (const name of ['drums', 'bass', 'synth', 'strings', 'brass']) {
    const values = book.mix[name];
    assert.equal(values.length, Math.ceil(book.duration * 20) + 1);
    assert.ok(values.every(x => Number.isInteger(x) && x >= 0 && x <= 100));
    assert.deepEqual(values.slice(0, 1201), read('flight-mix').mix[name]);
  }
  assert.equal(book.resonance.length, 2);
  for (const t of book.resonance) assert.ok(analysis.sections.some(s => s.kind === 'drop' && Math.abs(t - s.time) < 0.06));
});
function check(rows, end, spacing) {
  assert.equal(new Set(rows.map(n => n.id)).size, rows.length);
  const last = {};
  let prev = 0;
  for (const n of rows) {
    assert.ok(n.time >= prev && n.time <= n.end && n.end <= end);
    prev = n.time;
    assert.ok(n.instrument && n.phrase && n.visual && n.sourceId.includes(n.instrument));
    assert.ok(n.intensity > 0 && n.intensity <= 1);
    assert.ok([1, -1].includes(n.side));
    const gap = n.time - (last[n.side]?.end ?? 0);
    assert.ok(gap >= spacing - 1e-6, n.id + ' thumb conflict');
    if (n.kind === 'flow') {
      assert.ok(gap >= 1.85, n.id + ' insufficient anticipation');
      assert.equal(n.path[0].time, n.time);
      assert.equal(n.path.at(-1).time, n.end);
      const dx = n.path.at(-1).x - n.path[0].x,
        dy = n.path.at(-1).y - n.path[0].y;
      for (const [i, p] of n.path.entries()) {
        assert.ok(Math.max(Math.abs(p.x), Math.abs(p.y)) < 0.85);
        if (!i) continue;
        const q = n.path[i - 1];
        assert.ok((p.x - q.x) * dx + (p.y - q.y) * dy > 0, 'reverse bend');
        assert.ok(Math.hypot(p.x - q.x, p.y - q.y) <= 0.55 * (p.time - q.time), 'abrupt turn');
      }
    } else if (n.kind === 'hold') {
      assert.equal(typeof n.brake, 'boolean');
      assert.ok(n.end > n.time + 1);
    } else {
      assert.equal(n.end, n.time);
      if (n.kind === 'cut') assert.ok(Number.isFinite(n.direction));
      else assert.equal(n.kind, 'tap');
    }
    last[n.side] = n;
  }
}
test('Cockpit • lesson demonstrates the four inputs then layers both hands', () => {
  check(book.lesson, book.lessonEnd, 0.45);
  for (const [i, k] of ['tap', 'cut', 'flow', 'hold'].entries())
    assert.equal(book.lesson.find(n => n.stage === i + 1).kind, k);
  assert.ok(book.lesson.some(n => n.stage === 5 && book.lesson.some(f => n.time > f.time && n.time < f.end)));
});
for (const [key, { solo, duo }] of Object.entries(book.charts)) {
  test('Cockpit • ' + key + ' • finger spacing, gesture provenance and Solo orchestration', () => {
    for (const rows of [solo, duo]) {
      check(rows, book.duration, { accessible: 0.55, normal: 0.405, expert: 0.34, rift: 0.29 }[key]);
      assert.ok(rows.at(-1).end > 144);
      assert.equal(new Set(rows.map(n => n.kind)).size, 4);
      assert.equal(new Set(rows.filter(n => n.kind === 'hold').map(n => n.brake)).size, 2);
      for (const t of book.resonance) {
        const impacts = rows.filter(n => n.time === t && n.visual === 'resonance');
        assert.equal(impacts.length, rows === solo || key === 'accessible' ? 1 : 2);
      }
    }
    assert.ok(solo.every(n => n.side === 1));
    assert.ok(solo.some(n => n.kind === 'flow' && !duo.some(m => m.id === n.id)));
    const layered = duo.filter(n => duo.some(f => f.kind === 'flow' && n.time > f.time && n.time < f.end));
    assert.equal(layered.length === 0, key === 'accessible');
    if (key === 'accessible') assert.ok(duo.every((n, i) => i === 0 || n.time > duo[i - 1].end + 0.45));
  });
}
