const run = require('./common.cjs'),
  fs = require('fs'),
  assert = require('assert/strict');
const [dir, file] = process.argv.slice(2);
run(
  async (ctx, origin, _, errors) => {
    const p = await ctx.newPage();
    await p.setViewportSize({ width: 320, height: 568 });
    await p.addInitScript(() => {
      localStorage.riftCamera26 = 'soft';
    });
    await p.goto(origin + '#attraction2');
    await p.waitForFunction(() => window.probe?.level?.track === 'attraction2');
    const cases = await p.evaluate(async () => {
      const r = probe,
        out = [];
      const gl = document.querySelector('#voyage').getContext('webgl2');
      const hash = async raw =>
        Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(raw)))), b =>
          b.toString(16).padStart(2, '0')
        ).join('');
      const { paceFrame } = await import('./tunnel.js');
      const draw = gl.drawElementsInstanced;
      let calls = 0;
      gl.drawElementsInstanced = function (...args) {
        calls++;
        return draw.apply(this, args);
      };
      const times = [
        14.0324, 25.97949, 29.20349, 37.23844, 49, 56.076, 58.82946, 93, 103.864, 108.4555, 124.5615, 141, 147.968, 156, 164.5,
      ];
      for (const mode of ['accessible', 'normal', 'expert', 'rift', 'voyage']) {
        r.select.value = mode;
        await r.choose('attraction2');
        const l = r.level,
          before = JSON.stringify(l);
        for (const [hand, solo] of [
          ['0', false],
          ['0', true],
          ['quad', false],
          ['quad', true],
          ['-1', true],
          ['1', true],
        ])
          for (const span of ['short', 'normal', 'wide']) {
            const t = times[out.length % times.length];
            document.querySelector('#thumbSpan').value = span;
            r.hand.value = hand;
            r.hand.onchange();
            r.solo.checked = solo;
            await r.start();
            const s = r.session,
              raw = JSON.stringify(s.notes),
              samples = [];
            for (const w of [320, 568]) {
              if (w === 568) for (let i = 0; i < 5; i++) paceFrame(i * 0.22);
              calls = 0;
              r.render(t, s.notes, [], false, l.beats, l.fx, l.spectrum, l.track, {
                power: 0,
                extra: 0,
                cosmos: true,
                viewportWidth: w,
                viewportHeight: 888 - w,
              });
              if (JSON.stringify(s.notes) !== raw || !calls || gl.getError()) throw Error(mode + ' ' + s.notes.length + ' ' + t);
              samples.push(calls);
            }
            const key = r.record();
            r.home();
            out.push({ key, span, t, samples, startHash: await hash(raw) });
          }
        if (JSON.stringify(l) !== before) throw Error('Partition ' + mode);
      }
      return out;
    });
    const reference = JSON.parse(fs.readFileSync(__dirname + '/sessions82.json'))
      .sets.filter(l => l.id === 'attraction2')
      .flatMap(l => l.cases);
    assert.equal(cases.length, 90);
    for (const [i, row] of cases.entries()) for (const k of ['key', 'span', 'startHash']) assert.equal(row[k], reference[i][k]);
    assert.deepEqual(errors, []);
    fs.writeFileSync(file, JSON.stringify({ cases, errors }, null, 1));
    console.log('ok', file);
  },
  dir,
  true
);
