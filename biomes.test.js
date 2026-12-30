import { test } from 'node:test';
import assert from 'node:assert/strict';
import { garden } from './biomes.js';
import { worlds } from './worlds.js';

for (const [name, { id }] of Object.entries(worlds)) {
  test(name + ' • deterministic animated mesh, finite vertices and fixed triangle budget', () => {
    const vertices = garden(id);
    assert.equal(vertices.length % 21, 0);
    assert.ok(vertices.length / 21 < 11000);
    assert.ok(vertices.every(Number.isFinite));
    assert.deepEqual(vertices, garden(id));
    const skins = new Set(),
      levels = new Map();
    for (let i = 0; i < vertices.length; i += 21) {
      const tag = vertices[i + 6],
        root = vertices[i + 3],
        kind = vertices[i + 4];
      // All three corners wrap at the same root and share the same animation.
      for (const k of [7, 14]) {
        assert.equal(vertices[i + 3 + k], root);
        assert.equal(vertices[i + 6 + k], tag);
      }
      if (tag === 7) skins.add(kind);
      if (tag >= 8 && tag < 9) {
        const floor = (tag - 8) * 16;
        assert.ok(Number.isInteger(floor));
        if (!levels.has(root)) levels.set(root, new Set());
        levels.get(root).add(floor);
      }
    }
    if ([2, 3, 5, 7].includes(id)) assert.deepEqual([...skins].sort(), [10, 11]);
    else assert.equal(skins.size, 0);
    if (id === 0) {
      assert.equal(levels.size, 24);
      for (const floors of levels.values()) {
        assert.ok(floors.size >= 4);
        assert.equal(Math.max(...floors) + 1, floors.size);
      }
    } else assert.equal(levels.size, 0);
  });
}
