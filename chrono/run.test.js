import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Run, score } from './run.js';
for (const fps of [30, 60, 120])
  test('Chronofall • ' + fps + ' Hz • complete Boss 1 excerpt', () => {
    const g = new Run();
    let t = 0;
    for (const n of score) {
      while (t < n.time) {
        g.frame(t);
        t += 1 / fps;
      }
      const key = { jump: 'Space', blade: 'KeyJ', dash: 'ArrowRight', slide: 'ArrowDown', rift: 'KeyK' }[n.kind];
      g.key(key, true, n.time);
      g.key(key, false, n.time + n.hold);
      t = n.time + n.hold;
    }
    g.frame(30);
    assert.equal(g.perfect, 23);
    assert.equal(g.points, 30200);
  });
test('Late recovery, early release and simultaneous thumbs', () => {
  const g = new Run();
  g.frame(3);
  assert.equal(g.last.result, 'Manqué');
  g.input('down', 1, 20, 90, 4.2, 800, 400);
  assert.equal(g.last.result, 'Bien');
  g.key('Space', true, 16.991);
  g.key('Space', false, 17.4);
  assert.equal(g.last.result, 'Manqué');
  g.input('down', 1, 130, 300, 22.47, 800, 400);
  g.input('down', 2, 530, 300, 22.5, 800, 400);
  assert.equal(g.last.kind, 'rift');
  assert.equal(g.last.result, 'Parfait');
  g.frame(30);
  assert.equal(g.hits, 2);
});
test('Interrupted hold needs a new contact', () => {
  for (const resume of [true, false]) {
    const g = new Run();
    g.input('down', 1, 30, 200, 16.991, 840, 390);
    g.resetInputs();
    g.frame(17.2);
    if (resume) g.input('down', 2, 45, 200, 17.33, 840, 390);
    g.frame(18.41);
    assert.equal(g.hits, Number(resume));
  }
});
