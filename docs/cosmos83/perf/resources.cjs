const run = require('./common.cjs'),
  fs = require('fs'),
  assert = require('assert/strict');
const [dir, file] = process.argv.slice(2);
run(
  async (ctx, origin, swap, errors) => {
    const p = await ctx.newPage();
    p.setDefaultTimeout(155000);
    await p.addInitScript(() => {
      localStorage.riftMode = 'normal';
      localStorage.riftCamera26 = 'soft';
      const proto = WebGL2RenderingContext.prototype;
      window.counts = {};
      for (const name of ['Buffer', 'VertexArray', 'Program', 'Texture', 'Framebuffer', 'Renderbuffer']) {
        counts[name] = 0;
        for (const verb of ['create', 'delete']) {
          const k = verb + name,
            fn = proto[k];
          proto[k] = function (...args) {
            const result = fn.apply(this, args);
            if (verb === 'create' ? result : args[0]) counts[name] += verb === 'create' ? 1 : -1;
            return result;
          };
        }
      }
      window.draws = [];
      for (const fn of ['drawElementsInstanced', 'drawArrays', 'drawArraysInstanced', 'drawElements']) {
        const draw = proto[fn];
        proto[fn] = function (mode, count, type, offset, n) {
          if (this.canvas.id === 'voyage') {
            const [size, instances] = fn.startsWith('drawElements') ? [count, n ?? 1] : [type, offset ?? 1];
            window.draws.push([
              mode === this.TRIANGLES ? size : mode === this.TRIANGLE_STRIP || mode === this.TRIANGLE_FAN ? Math.max(size - 2, 0) * 3 : 0,
              instances,
            ]);
          }
          return draw.apply(this, arguments);
        };
      }
    });
    await p.goto(origin + '#finalbattle');
    await p.waitForFunction(() => window.probe?.level?.track === 'finalbattle');
    const results = await p.evaluate(
      async candidate => {
        const { render, prepareGame, previewWorld, paceFrame } = await import('./tunnel.js');
        const levels = { finalbattle: probe.level };
        for (const id of ['boss1', 'attraction2']) {
          await probe.choose(id);
          if (probe.level.track !== id) throw Error(id);
          levels[id] = probe.level;
        }
        levels.mywork = await fetch('tracks/mywork/v30/normal.rift.json').then(r => r.json());
        probe.shelf.stop();
        const before = JSON.stringify(levels);
        const gl = document.querySelector('#voyage').getContext('webgl2');
        if (candidate) await (await import('./cosmos.js')).loadCosmos();
        prepareGame();
        const camera = document.querySelector('#autoMotion');
        const hex = async data =>
          Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)), v => v.toString(16).padStart(2, '0')).join('');
        async function paint(id, t, mode = 'soft', context = 'game') {
          const l = levels[id];
          camera.value = mode;
          draws.length = 0;
          const start = performance.now();
          if (context === 'menu') previewWorld(l, t);
          else
            render(t, l.notes, [], false, l.beats, l.fx, l.spectrum, id, {
              viewportWidth: innerWidth,
              viewportHeight: innerHeight,
              solarChoir: id === 'finalbattle',
              cosmos: id === 'attraction2' && context === 'game',
              symphony: id === 'boss1',
              power: 0,
              extra: 0,
            });
          const ms = performance.now() - start;
          const data = new Uint8Array(gl.canvas.width * gl.canvas.height * 4);
          gl.readPixels(0, 0, gl.canvas.width, gl.canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, data);
          return {
            id,
            t,
            context,
            mode,
            w: gl.canvas.width,
            h: gl.canvas.height,
            ms,
            live: { ...counts },
            tri: draws.reduce((n, [x, y]) => n + (x * y) / 3, 0),
            calls: draws.length,
            err: gl.getError(),
            heap: performance.memory?.usedJSHeapSize,
            hash: await hex(data),
          };
        }
        const responses = [],
          sequence = ['boss1', 'attraction2', 'finalbattle', 'attraction2', 'mywork'];
        for (let i = 0; i < 3; i++)
          for (const id of sequence) responses.push(await paint(id, id === 'finalbattle' ? 233 : id === 'attraction2' ? 156 : 88));
        const pre = [],
          cameras = [];
        for (const t of [14.0324, 37.23844, 56.076, 65, 103.864, 115, 147.968, 156, 165.2]) pre.push(await paint('attraction2', t));
        for (const mode of ['soft', 'off', 'stable', 'immersive', 'soft']) {
          await paint('attraction2', 125);
          cameras.push(await paint('attraction2', 103.864, mode));
        }
        const lights = [];
        if (candidate) {
          const input = document.querySelector('#cosmicLight');
          for (const value of [20, 85, 100, 85]) {
            input.value = value;
            input.dispatchEvent(new Event('input'));
            lights.push({ value, ...(await paint('attraction2', 147.968)) });
          }
        }
        const menu = await paint('attraction2', 56.076, 'soft', 'menu');
        const other = await paint('attraction2', 103.864, 'soft', 'generic');
        const restored = await paint('attraction2', 147.968);
        const compact = [];
        for (let i = 0; i < 5; i++) paceFrame(i * 0.22);
        for (const t of [56.076, 103.864, 147.968]) compact.push(await paint('attraction2', t));
        return {
          responses,
          pre,
          lights,
          cameras,
          menu,
          other,
          restored,
          compact,
          immutable: before === JSON.stringify(levels),
          timer: !!gl.getExtension('EXT_disjoint_timer_query_webgl2'),
        };
      },
      fs.existsSync(dir + '/cosmos.js')
    );
    fs.writeFileSync(file, JSON.stringify({ ...results, errors }, null, 2));
    assert.deepEqual(errors, []);
    assert.ok(results.immutable);
    for (const [i, r] of results.responses.entries()) {
      assert.ok(!r.err && r.calls > 0);
      if (i >= 5) assert.deepEqual(r.live, results.responses[i - 5].live);
    }
    for (const item of [...results.cameras, ...results.pre, ...results.compact, results.menu, results.other, results.restored])
      assert.ok(!item.err);
    assert.equal(results.cameras[0].hash, results.cameras.at(-1).hash);
    assert.equal(results.restored.hash, results.pre[6].hash);
    if (results.lights.length) {
      assert.equal(new Set(results.lights.map(r => r.hash)).size, 3);
      assert.equal(results.lights[1].hash, results.lights[3].hash);
    }
    console.log('ok', file);
  },
  dir,
  true
);
