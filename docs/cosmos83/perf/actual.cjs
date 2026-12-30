const run = require('./common.cjs'),
  fs = require('fs'),
  assert = require('assert/strict');
const [dir, file] = process.argv.slice(2);
run(
  async (ctx, origin, _, errors) => {
    const p = await ctx.newPage();
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.addInitScript(() => {
      localStorage.riftGraphics = 'lite';
      localStorage.riftCamera26 = 'off';
    });
    await p.goto(origin + '#finalbattle');
    await p.waitForFunction(() => window.probe?.level?.track === 'finalbattle');
    const sets = [];
    for (const id of ['finalbattle', 'attraction2', 'boss1'])
      for (const mode of ['accessible', 'normal', 'expert', 'rift', 'voyage']) {
        const data = await p.evaluate(
          async ({ id, mode }) => {
            const r = window.probe;
            const hash = async o =>
              Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(o)))))
                .map(b => b.toString(16).padStart(2, '0'))
                .join('');
            r.select.value = mode;
            await r.choose(id);
            const l = r.level;
            const src = await hash(l),
              cases = [];
            for (const [hand, solo] of [
              ['0', false],
              ['0', true],
              ['quad', false],
              ['quad', true],
              ['-1', true],
              ['1', true],
            ])
              for (const span of ['short', 'normal', 'wide']) {
                document.querySelector('#thumbSpan').value = span;
                r.hand.value = hand;
                r.hand.onchange();
                r.solo.checked = solo;
                const key = r.record();
                localStorage.setItem(key, '123456');
                r.showBest();
                const shown = document.querySelector('#best').textContent.replace(/\D/g, '');
                if (shown !== '123456') throw Error('Record ' + key + ' : ' + shown);
                await r.start();
                const s = r.session;
                let replayTime = 0;
                s.energy.clock = () => replayTime;
                s.feedback = () => {};
                const raw = JSON.stringify(s.notes),
                  N = s.notes.length;
                for (const t of [14.0324, 37.23844, 56.076, 103.864, 147.968, 159])
                  r.render(t, s.notes, [], false, l.beats, l.fx, l.spectrum, id, { power: 0, extra: 0, cosmos: id === 'attraction2' });
                if (JSON.stringify(s.notes) !== raw) throw Error('Mutation au rendu ' + key);
                const actions = [];
                const vb = { w: 455, h: 265 };
                for (const [i, n] of s.notes.entries()) {
                  if (i % 11 === 5) continue;
                  const t = n.time + [-0.08, 0, 0.136, 0][i % 4];
                  const { x, y, r: radius } = r.target(455, 265, n, n.time);
                  actions.push([t, 'press', n.side, t, i, x, y, radius, vb]);
                  if (n.kind === 'cut') {
                    const a = r.directionAngle(n.direction);
                    actions.push([t + 0.02, 'move', i, t + 0.02, x + 42 * Math.cos(a), y + 42 * Math.sin(a)]);
                  }
                  if (n.kind === 'flow') {
                    for (let u = t + 0.06; u < n.end; u += 0.06) {
                      const v = r.target(455, 265, n, u);
                      actions.push([u, 'move', i, u, v.x, v.y]);
                    }
                  }
                  const end = Math.max(t + 0.035, n.end);
                  actions.push([end, 'release', i, end]);
                }
                actions.sort((a, b) => a[0] - b[0]);
                for (const [at, op, ...args] of actions) {
                  replayTime = at;
                  s.tick(at);
                  s[op](...args);
                }
                s.tick(l.audio.duration + 4);
                const outcome = JSON.stringify([
                  s.notes,
                  s.points,
                  s.best,
                  s.bestPerfect,
                  s.credit,
                  r.results(s.notes, 0, l.audio.duration),
                ]);
                r.report();
                const saved = localStorage.getItem(key);
                if (+saved !== Math.max(s.points, 123456)) throw Error(key);
                r.home();
                const [startHash, replayHash, eventsHash] = await Promise.all([hash(raw), hash(actions), hash(outcome)]);
                cases.push({ key, saved, shown, span, N, startHash, replayHash, eventsHash, points: s.points, combo: s.best });
              }
            if (src !== (await hash(l))) throw Error('Mutation de la partition');
            return {
              id,
              mode,
              edition: l.edition,
              src,
              audio: l.audio,
              notes: await hash(l.notes),
              soloNotes: await hash(l.soloNotes),
              fx: await hash(l.fx),
              cases,
            };
          },
          { id, mode }
        );
        sets.push(data);
        console.log(id, mode, data.cases[0].points);
        fs.writeFileSync(file, JSON.stringify({ sets, errors }, null, 1));
      }
    await p.reload();
    await p.waitForFunction(() => window.probe?.level?.track === 'boss1');
    const records = await p.evaluate(() =>
      Object.fromEntries(
        Object.keys(localStorage)
          .filter(k => k.startsWith('way.rift.v'))
          .sort()
          .map(k => [k, localStorage.getItem(k)])
      )
    );
    const expected = Object.fromEntries(sets.flatMap(s => s.cases.map(c => [c.key, c.saved])));
    for (const k in expected) assert.equal(records[k], expected[k]);
    fs.writeFileSync(file, JSON.stringify({ sets, records, errors }, null, 1));
    assert.deepEqual(errors, []);
  },
  dir,
  true
);
