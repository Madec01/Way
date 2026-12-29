import test from 'node:test';
import assert from 'node:assert/strict';
import { chart, Session, position, target, incoming, normalizeNote, directionAngle } from './orbs.js';
const make = () => new Session(chart(), () => {});
const screen = { width: 844, height: 390 };
const point = (n, t) => target(screen.width, screen.height, n, t);
function start(run, n, shift = 0, time = n.time) {
  const { x, y, r } = point(n, n.time);
  return run.press(n.side, time, n.side, x + shift * r, y, r, screen);
}
function follow(run, n, t, shift = 0) {
  const { x, y, r } = point(n, t);
  run.move(n.side, t, x + shift * r, y, 18);
}
test('RIFT • same two-thumb score at independent frame rates', () => {
  for (const fps of [15, 30, 60, 120]) {
    const run = make(),
      actions = [];
    for (const n of run.notes) {
      actions.push([n.time, () => start(run, n)]);
      if (n.kind === 'cut') {
        const { x, y } = point(n, n.time);
        actions.push([n.time + 0.08, () => run.move(n.side, n.time + 0.08, x + 30 * n.side, y - 30, 18)]);
      }
      if (n.kind === 'flow') {
        for (let t = n.time; t < n.end; t += 1 / 60) {
          const sample = t;
          actions.push([sample, () => follow(run, n, sample)]);
        }
      }
      if (n.end > n.time) actions.push([n.end, () => run.release(n.side, n.end)]);
    }
    actions.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i <= 30 * fps; i++) {
      while (actions.length && actions[0][0] <= i / fps) actions.shift()[1]();
      run.tick(i / fps);
    }
    assert.equal(run.best, 40);
    assert.equal(run.points, 55250);
  }
});
test('RIFT • wrong diagonal, early release and missed note', () => {
  const run = make(),
    cut = run.notes.find(n => n.kind === 'cut'),
    hold = run.notes.find(n => n.kind === 'hold');
  run.press(cut.side, cut.time, 1, 0, 0);
  run.move(1, cut.time + 0.1, -cut.side * 20, 20, 16);
  run.press(hold.side, hold.time, 2, 0, 0);
  run.release(2, hold.time + 0.1);
  assert.ok(cut.done && hold.done);
  run.tick(30.2);
  assert.equal(run.credit, 0);
  assert.ok(run.notes.every(n => n.done));
});
test('Flow • stationary finger fails, following the arc passes', () => {
  for (const follow of [true, false]) {
    const run = make(),
      note = run.notes.find(n => n.path);
    start(run, note);
    for (let t = note.time; t < note.end; t += 0.02) {
      const p = point(note, t);
      if (follow) run.move(note.side, t, p.x, p.y, 18);
      run.tick(t);
    }
    run.tick(note.end);
    assert.equal(note.done, undefined);
    run.release(note.side, note.end);
    assert.equal(run.credit, follow ? 1 : 0);
  }
});
test('Flow • consecutive notes on each side leave time to lift', () => {
  for (const side of [-1, 1]) {
    let end = 0;
    for (const n of chart().filter(n => n.side === side)) {
      assert.ok(n.time - end > 0.35);
      end = n.end;
    }
  }
});
import { validateNotes } from './atelier.js';
test('Atelier • accepts the RIFT chart and flags overlapping fingers, impossible ribbons and late endings', () => {
  const notes = chart();
  assert.equal(validateNotes(notes, 30), '');
  assert.ok(validateNotes([notes[0], notes[0]], 30));
  assert.ok(validateNotes([{ ...notes[6], waves: 3 }], 30));
  assert.ok(validateNotes(notes, 29));
});
test('Ribbon • continuous path spans the play area and alternates lateral motion', () => {
  for (const n of chart().filter(x => x.path)) {
    const xy = Array.from({ length: 101 }, (_, i) => position(n, n.time + (i * (n.end - n.time)) / 100));
    assert.ok(xy.at(-1)[1] < -3);
    assert.ok(xy.some(([x], i) => i && x < xy[i - 1][0]));
    assert.ok(xy.some(([x], i) => i && x > xy[i - 1][0]));
  }
});

const flow = {
  time: 1,
  end: 2,
  kind: 'flow',
  side: 1,
  path: [
    { time: 1, x: 0.75, y: 0.7 },
    { time: 1.2, x: 0.6, y: 0.4 },
    { time: 2, x: 0.85, y: 0.2 },
  ],
};
test('Flow • absolute coordinates, clamped playback and lossless legacy conversion', () => {
  const legacy = chart().find(n => n.path);
  const backup = structuredClone(legacy);
  const migrated = normalizeNote(legacy);
  assert.deepEqual(legacy, backup);
  assert.equal(migrated.kind, 'flow');
  assert.deepEqual(normalizeNote(migrated), migrated);
  assert.equal(target(1000, 500, flow, 0).x, 750);
  assert.equal(target(1000, 500, flow, 3).x, 850);
  const p = target(1000, 500, flow, 1.6);
  assert(Math.abs(p.x - 725) < 1e-6 && Math.abs(p.y - 150) < 1e-6);
});

function trace(shift, drift = () => 0, release = 2) {
  const run = new Session([flow]);
  const n = start(run, flow, shift);
  for (let i = 1; i <= 100; i++) {
    const t = 1 + i / 100;
    follow(run, n, t, drift(i));
    run.tick(t);
  }
  run.release(1, release);
  return n;
}

test('Flow • two different valid starters converge to identical absolute scoring', () => {
  const a = trace(-1),
    b = trace(0.9);
  assert.equal(a.value, 1);
  assert.equal(a.value, b.value);
  assert.equal(a.coverage, b.coverage);
  assert.equal(a.fingerX, b.fingerX);
  assert.equal(trace(1, () => 1).value, 0);
  assert.equal(start(new Session([flow]), flow, 1.5), undefined);
});

test('Flow • short excursion recovers, prolonged deviation and late release fail', () => {
  const n = trace(0, i => (i > 30 && i < 44 ? 2 : 0));
  assert(n.recovered && n.progress === 1 && n.value > 0 && n.value < 1);
  assert.equal(trace(0, i => (i > 10 && i < 88 ? 2 : 0)).value, 0);
  assert.equal(trace(0, undefined, 2.22).value, 0);
  assert(trace(0, undefined, 2.12).value < 1);
});

test('Hold • early, late, absent and accurate release', () => {
  for (const [t, grade] of [
    [1.7, 0],
    [2, 1],
    [2.2, 0],
    [null, 0],
  ]) {
    const run = new Session([{ side: -1, time: 1, end: 2, kind: 'hold' }]);
    start(run, run.notes[0]);
    if (t) run.release(-1, t);
    run.tick(2.3);
    assert.equal(run.credit, grade);
    assert(run.notes[0].done);
  }
});

test('Slice • five directions, crossing timestamp, angular error and difficulty', () => {
  function cut(direction, angle, difficulty, t = 1.06) {
    const run = new Session([{ side: 1, time: 1, kind: 'cut', direction }], undefined, difficulty);
    const p = point(run.notes[0], 1);
    const n = run.press(1, 0.94, 1, p.x, p.y, p.r, screen);
    run.move(1, t, p.x + 36 * Math.cos(angle), p.y + 36 * Math.sin(angle), 18);
    return n;
  }
  for (const dir of ['up', 'up-left', 'up-right', 'down-left', 'down-right']) {
    const a = directionAngle(dir);
    const n = cut(dir, a);
    assert.equal(n.value, 1);
    assert(Math.abs(n.crossing - 1) < 1e-6);
    assert.equal(cut(dir, a + Math.PI).value, 0);
    assert(cut(dir, a + 0.6, 'accessible').value > 0);
    assert.equal(cut(dir, a + 0.6, 'expert').value, 0);
    assert.equal(cut(dir, a, 'normal', 1.35).value, 0);
  }
});

test('Flow → Slice • explicit exit required, only correct final direction scores', () => {
  for (const sign of [1, 0, -1]) {
    const run = new Session([{ ...flow, finishDirection: 'up' }]);
    const n = start(run, flow);
    for (let i = 1; i <= 100; i++) follow(run, n, 1 + i / 100);
    const p = point(n, 2);
    run.move(1, 2.04, p.x, p.y - sign * 35, 18);
    run.release(1, 2.04);
    assert.equal(!!n.value, sign === 1);
  }
});

test('Slice • entering from outside the core judges the actual spatial crossing', () => {
  const run = new Session([{ side: -1, time: 1, kind: 'cut', direction: 'up' }]);
  const p = point(run.notes[0], 1);
  const n = run.press(-1, 0.8, 1, p.x, p.y + 60, p.r, screen);
  run.move(1, 0.9, p.x, p.y + 30, 18);
  assert(!n.done);
  run.move(1, 1.1, p.x, p.y - 30, 18);
  assert.equal(n.crossing, 1);
  assert.equal(n.value, 1);
});

test('Hold • late press immediately followed by early release cannot simulate a sustain', () => {
  const run = new Session([{ side: -1, time: 1, end: 1.25, kind: 'hold' }]);
  start(run, run.notes[0], 0, 1.15);
  run.release(-1, 1.16);
  assert.equal(run.credit, 0);
});

test('Touch • alternating thumbs catch visible edges and late hits without perfect credit', () => {
  for (const [width, height] of [
    [915, 360],
    [390, 844],
  ]) {
    const notes = Array.from({ length: 16 }, (_, i) => ({ side: i % 2 ? 1 : -1, kind: 'tap', time: 1 + i * 0.46 }));
    const run = new Session(notes);
    for (const [i, n] of notes.entries()) {
      const t = n.time + (i % 2 ? -0.21 : 0.21);
      const ball = incoming(width, height, n, t - 0.05);
      run.tick(t);
      const hit = run.press(n.side, t, i, ball.x - n.side * ball.r * 0.8, ball.y, ball.r, { width, height }, t - 0.05);
      assert.equal(hit.value, 0.45);
    }
    assert.equal(run.best, 16);
  }
});

test('Touch • no wrong thumb, distant, unspawned or duplicate taps', () => {
  const run = new Session([{ side: 1, kind: 'tap', time: 1 }]);
  const p = point(run.notes[0], 1);
  assert.equal(run.press(-1, 1, 1, p.x, p.y, p.r, screen), undefined);
  assert.equal(run.press(1, 1, 1, 443, 70, p.r, screen), undefined);
  assert.equal(run.press(1, -0.75, 1, p.x, p.y, p.r, screen), undefined);
  for (const id of [1, 2]) run.press(1, 1, id, p.x, p.y, p.r, screen);
  assert.equal(run.credit, 1);
});
test('Touch • a stationary off-centre hold stays valid', () => {
  const run = new Session([{ side: 1, kind: 'hold', time: 1, end: 2 }]);
  start(run, run.notes[0], -0.9);
  run.release(1, 2);
  assert.equal(run.credit, 1);
});

test('Visible orbs • direct early and lingering late contacts give partial credit exactly once', () => {
  for (const delta of [-1.2, -0.62, -0.25, 0.32, 0.52]) {
    const run = new Session([{ side: 1, kind: 'tap', time: 2 }]);
    const t = 2 + delta;
    const p = incoming(screen.width, screen.height, run.notes[0], t);
    run.tick(t);
    const n = run.press(1, t, 3, p.x, p.y, p.r, screen);
    assert.equal(n.value, 0.2);
    assert.equal(run.combo, 1);
    assert.equal(run.press(1, t, 4, p.x, p.y, p.r, screen), undefined);
  }
});

test('Two balls on the same side • the one under the finger takes priority', () => {
  const run = new Session([1, 1.49].map(time => ({ time, side: 1, kind: 'tap' })));
  const p = incoming(screen.width, screen.height, run.notes[1], 1.13);
  assert.equal(run.press(1, 1.13, 1, p.x, p.y, p.r, screen), run.notes[1]);
  assert.equal(start(run, run.notes[0], 0, 1.16), run.notes[0]);
});

test('Flow solo • no distractions, comfortable exit, automatic finish, unchanged source', () => {
  const notes = [{ ...flow, finishDirection: 'up' }, ...[1.4, 2.1, 2.6, 3].map(time => ({ time, side: -1, kind: 'tap' }))];
  const saved = structuredClone(notes);
  const run = new Session(notes, undefined, 'normal', true);
  assert.deepEqual(
    run.notes.map(n => n.time),
    [1, 2.6, 3]
  );
  assert.ok(run.notes[1].approach <= 0.61);
  const n = start(run, flow);
  for (let i = 1; i <= 60; i++) follow(run, n, 1 + i / 60);
  run.tick(2.005);
  assert.equal(n.value, 1);
  assert.deepEqual(notes, saved);
  assert.equal(new Session(notes).notes.length, 5);
});

test('One hand • mirrored pads, no overlap, original timing and playable paths on every chart', async () => {
  const { readFileSync } = await import('node:fs');
  for (const id of ['boss1', 'boss3', 'mywork', '28012022', 'desert3', 'attraction2', 'evi6', 'zen'])
    for (const difficulty of ['accessible', 'normal', 'expert', 'rift']) {
      const { notes } = JSON.parse(
        readFileSync(new URL('./tracks/' + id + '/v30/' + difficulty + '.rift.json', import.meta.url))
      );
      const copy = JSON.stringify(notes);
      const [left, right] = [-1, 1].map(hand => new Session(notes, undefined, difficulty, false, null, hand));
      assert.equal(JSON.stringify(notes), copy);
      assert.equal(left.notes.length, right.notes.length);
      for (const [i, n] of left.notes.entries()) {
        assert.ok(notes.some(a => a.time === n.time && a.end === n.end));
        if (i) assert.ok(n.time - left.notes[i - 1].end >= 0.25);
        for (const [w, h] of [
          [390, 844],
          [844, 390],
        ]) {
          for (const t of n.path?.map(p => p.time) ?? [n.time]) {
            const a = target(w, h, n, t),
              b = target(w, h, right.notes[i], t);
            assert.ok(Math.abs(a.x + b.x - w) < 1e-6);
            assert.ok(a.x >= a.r && b.x >= b.r && a.y === b.y);
          }
        }
      }
    }
});

test('One hand • cross screen centre, catch the horizontal Flow after a short break', () => {
  const notes = [
    {
      kind: 'flow',
      side: -1,
      time: 1,
      end: 3,
      path: [
        { time: 1, x: 0.2, y: 0.2 },
        { time: 3, x: 0.4, y: 0.7 },
      ],
    },
  ];
  const run = new Session(notes, undefined, 'normal', false, null, 1);
  const n = run.notes[0],
    w = 390,
    h = 844;
  const press = (t, id) => {
    const p = target(w, h, n, t);
    return run.press(p.x < w / 2 ? -1 : 1, t, id, p.x, p.y, p.r, { width: w, height: h });
  };
  assert.ok(target(w, h, n, 1).x < w / 2 && target(w, h, n, 3).x > w / 2);
  assert.equal(press(1, 1), n);
  run.release(1, 1.05);
  assert.equal(press(1.15, 2), n);
  for (let t = 1.16; t < 3; t += 0.02) {
    const p = target(w, h, n, t);
    run.move(2, t, p.x, p.y, 16);
  }
  run.tick(3);
  assert.ok(n.value > 0.9);
});

test('RIFT • fixed countdown closes on the note at every refresh rate and matches perfect timing', async () => {
  const { cueState } = await import('./orbs.js');
  for (const difficulty of ['accessible', 'normal', 'expert', 'rift']) {
    const session = new Session([{ side: -1, time: 5, kind: 'tap' }], undefined, difficulty);
    const [n] = session.notes;
    for (const fps of [30, 60, 120]) {
      let previous = 2;
      for (let i = fps; i >= 0; i--) {
        const t = n.time - i / fps;
        const cue = cueState(n, t);
        assert.ok(cue.radius <= previous);
        assert.equal(cue.perfect, session.timing(t - n.time) === 1);
        previous = cue.radius;
      }
      assert.equal(previous, 1.12);
      assert.equal(cueState(n, 5).alpha, 1);
      assert.equal(cueState(n, 5.25).perfect, false);
    }
  }
});

test('Quad preserves all scores, projection and reachable hand zones', async () => {
  const { readFileSync } = await import('node:fs');
  for (const id of ['boss1', 'boss3', 'mywork', '28012022', 'desert3', 'attraction2', 'evi6', 'zen'])
    for (const difficulty of ['accessible', 'normal', 'expert', 'rift']) {
      const { notes } = JSON.parse(
        readFileSync(new URL('./tracks/' + id + '/v30/' + difficulty + '.rift.json', import.meta.url))
      );
      const copy = JSON.stringify(notes);
      const run = new Session(notes, undefined, difficulty, false, null, 'quad');
      assert.equal(JSON.stringify(notes), copy);
      const timing = a => a.map(({ time, end, side }) => [time, end, side]);
      assert.deepEqual(timing(run.notes), timing(notes));
      assert.equal(new Set(run.notes.map(n => n.side * (1 + n.lane))).size, 4);
      for (const n of run.notes)
        for (const [w, h] of [
          [390, 844],
          [844, 390],
        ]) {
          const a = target(w, h, n, n.time),
            b = incoming(w, h, n, n.time);
          assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-6);
          for (const t of n.path?.map(p => p.time) ?? [n.time]) {
            const p = target(w, h, n, t);
            assert.ok((p.x - w / 2) * n.side >= p.r && p.x >= p.r && p.x <= w - p.r && p.y < h - p.r);
          }
        }
    }
});
test('Quad linked blues score once per pad, by slide or individual taps', () => {
  for (const slide of [true, false]) {
    const run = new Session(
      [1, 1.5].map(time => ({ kind: 'tap', side: 1, time, end: time })),
      () => {},
      'normal',
      false,
      null,
      'quad'
    );
    const [a, b] = run.notes;
    assert.equal(a.link, b);
    start(run, a);
    const p = point(b, b.time);
    assert.equal(run.slide(a, 2, b.time, p.x, p.y), undefined);
    assert.equal(run.slide(a, 1, 1.1, p.x, p.y), undefined);
    if (slide) assert.equal(run.slide(a, 1, b.time, p.x, p.y), b);
    else {
      run.release(1, 1.05);
      start(run, b);
    }
    assert.equal(run.slide(a, 1, b.time, p.x, p.y), undefined);
    assert.equal(run.combo, 2);
  }
});

test('Shared order across hands, simultaneous actions and late recovery', async () => {
  const { priorities } = await import('./orbs.js');
  const notes = [
    { time: 1, side: 1 },
    { time: 1.28, side: -1 },
    { time: 1.28, side: 1 },
    { time: 1.9, side: 1 },
  ];
  const order = t => [...priorities(notes, t).values()];
  assert.deepEqual(order(0.6), [1, 2, 2]);
  assert.deepEqual(order(1.11), [1, 1, 2]);
  notes[0].done = true;
  notes[1].id = 0;
  assert.deepEqual(order(1), [1, 2]);
  notes[2].done = true;
  assert.deepEqual(order(1.3), [1]);
  assert.deepEqual(order(0), []);
});
test('Quad keeps adjacent arrivals separate on phones and tablets', async () => {
  const { quadPad } = await import('./orbs.js');
  for (const [w, h] of [
    [844, 390],
    [390, 844],
    [1024, 768],
    [640, 360],
  ]) {
    const tracks = [
      [-1, 0],
      [-1, 1],
      [1, 1],
      [1, 0],
    ];
    for (let i = 0; i < 3; i++)
      for (let j = 0; j <= 30; j++)
        for (let k = 0; k <= 30; k++) {
          const at = (index, t) =>
            incoming(w, h, { time: 1.65, quad: true, side: tracks[index][0], lane: tracks[index][1] }, (1.65 * t) / 30);
          const a = at(i, j),
            b = at(i + 1, k);
          assert.ok(b.x - a.x > a.r + b.r);
        }
    for (const [side, lane] of tracks) {
      const { x, y, r } = quadPad(w, h, side, lane);
      assert.ok(x >= r && x <= w - r && y + r < h);
    }
  }
});
test('Precision modes activate early catches without preserving combo or perfect chain', () => {
  for (const mode of ['accessible', 'normal', 'expert', 'rift']) {
    const run = new Session(
      [1, 3, 5].map(time => ({ time, kind: 'tap', side: -1 })),
      undefined,
      mode
    );
    for (const [i, t] of [1, 3, 3.9].entries()) {
      const p = incoming(844, 390, run.notes[i], t);
      run.press(-1, t, i, p.x, p.y, p.r, { width: 844, height: 390 });
    }
    assert.equal(run.notes[2].value, 0.2);
    assert.equal(run.bestPerfect, 2);
    assert.equal(run.perfectChain, 0);
    assert.equal(run.combo, run.precisionMode ? 0 : 3);
  }
});
