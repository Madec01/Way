// Test court, un seul navigateur, sans lecture audio. Distinct des lectures intégrales.
const run = require('./common.cjs'),
  fs = require('fs'),
  assert = require('assert/strict');
const [dir, file] = process.argv.slice(2);
run(
  async (ctx, origin, _, errors) => {
    const p = await ctx.newPage();
    p.setDefaultTimeout(155000);
    await p.setViewportSize({ width: 568, height: 320 });
    await p.addInitScript(() => {
      localStorage.riftCamera26 = 'soft';
      localStorage.riftMode = 'normal';
    });
    await p.goto(origin + '#attraction2');
    await p.waitForFunction(() => window.probe?.level?.track === 'attraction2');
    const windows = await p.evaluate(
      async ([candidate, duration]) => {
        probe.shelf.stop();
        const { render, prepareGame } = await import('./tunnel.js');
        if (candidate) await (await import('./cosmos.js')).loadCosmos();
        prepareGame();
        const l = probe.level;
        const gl = document.querySelector('#voyage').getContext('webgl2');
        const { Session } = await import('./orbs.js');
        const notes = new Session(l.notes, () => {}, 'normal', false, null, 'quad').notes;
        const results = [];
        for (const at of [56.076, 103.864, 147.968]) {
          const dt = [],
            cpu = [],
            queries = [],
            gpu = [],
            ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
          let start, now;
          do {
            await new Promise(requestAnimationFrame);
            const stamp = performance.now();
            if (now) dt.push(stamp - now);
            now = stamp;
            start ??= now;
            const t = at - 0.25 + (now - start) / 1000;
            if (ext) {
              const query = gl.createQuery();
              queries.push(query);
              gl.beginQuery(ext.TIME_ELAPSED_EXT, query);
            }
            render(t, notes, [], false, l.beats, l.fx, l.spectrum, l.track, { power: 0, extra: 0, cosmos: true });
            if (ext) gl.endQuery(ext.TIME_ELAPSED_EXT);
            cpu.push(performance.now() - stamp);
          } while (now - start < duration);
          const stats = a => [a.length, ...[0.5, 0.95, 0.99].map(q => a.sort((x, y) => x - y)[Math.ceil(q * a.length) - 1])];
          for (let n = 0; ext && n < 60 && !gl.getQueryParameter(queries.at(-1), gl.QUERY_RESULT_AVAILABLE); n++)
            await new Promise(requestAnimationFrame);
          const disjoint = ext && gl.getParameter(ext.GPU_DISJOINT_EXT);
          for (const query of queries) {
            if (!disjoint && gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE))
              gpu.push(gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6);
            gl.deleteQuery(query);
          }
          results.push({
            at,
            disjoint,
            gpu: stats(gpu),
            fps: (dt.length * 1000) / (now - start),
            interval: stats(dt),
            cpu: stats(cpu),
            w: gl.canvas.width,
            h: gl.canvas.height,
            err: gl.getError(),
          });
        }
        return results;
      },
      [fs.existsSync(dir + '/cosmos.js'), Number(process.argv[4] || 1800)]
    );
    fs.writeFileSync(file, JSON.stringify({ windows, errors }, null, 2));
    assert.deepEqual(errors, []);
    assert.ok(windows.every(x => !x.err));
    console.log('ok', file);
  },
  dir,
  true
);
