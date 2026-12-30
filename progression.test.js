import test from 'node:test';
import assert from 'node:assert/strict';
import { summary, cosmetics, daily, award, equip, medal } from './progression.js';
const tracks = ['boss1', 'boss3', 'a', 'b', 'c', 'd', 'e', 'f'];
function storage() {
  const values = new Map();
  return { getItem: k => values.get(k), setItem: (k, v) => values.set(k, v) };
}
test('Challenge is stable throughout a UTC day and rotates over all tracks', () => {
  const day = 86400000;
  assert.deepEqual(daily(tracks, day), daily(tracks, 2 * day - 1));
  assert.equal(new Set(tracks.map((_, i) => daily(tracks, i * day).track)).size, tracks.length);
});
test('Daily reward requires the correct chart and is earned once', () => {
  const s = storage(),
    challenge = daily(tracks, 86400000);
  const key = 'way.rift.v32.' + challenge.track + '.' + challenge.mode + '.quad.solo';
  const stats = { [key]: { grade: 'B', hits: 22, combo: 19 } };
  const p = summary(stats, {});
  assert.equal(award(p, stats, { key: key.replace('.normal.', '.expert.'), combo: 40 }, challenge, s), '+0 XP');
  assert.equal(award(p, stats, { key, combo: 1 }, challenge, s), '+0 XP');
  assert.match(award(p, stats, { key, combo: 19 }, challenge, s), /140 XP/);
  assert.equal(award(summary(stats, { days: 1 }), stats, { key, combo: 19 }, challenge, s), '+0 XP');
});
test('Prior grades and hit totals carry over, unlocks are cosmetic and retained', () => {
  const s = storage(),
    stats = {
      'way.rift.v30.boss1.normal': { hits: 500, grade: 'B', combo: 28 },
      'way.rift.v32.boss1.normal.quad': { hits: 580, grade: 'S', combo: 12 },
    };
  assert.equal(medal(stats, 'boss1', 'normal'), 'S');
  assert.equal(medal(stats, 'boss1', 'expert'), '');
  assert.equal(equip('skin', 'solar', summary({}, {}), s), false);
  assert.deepEqual(cosmetics(s), { skin: 'classic', trail: 'classic' });
  const p = summary(stats, {});
  assert.equal(p.unlocked.filter(Boolean).length, 4);
  assert(equip('skin', 'prism', p, s));
  assert(equip('trail', 'comet', p, s));
  assert.deepEqual(cosmetics(s), { skin: 'prism', trail: 'comet' });
});
test('A complete Mix counts towards XP and the three-track badge but cannot earn a single-track medal', () => {
  const stats = { 'rift.mix37.fusion.boss1.mywork.zen.normal.quad.true': { hits: 180, combo: 36, grade: 'A' } };
  assert.equal(summary(stats, {}).xp, 300);
  assert.equal(medal(stats, 'boss1', 'normal'), '');
});
