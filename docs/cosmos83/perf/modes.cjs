const run = require('./common.cjs'),
  fs = require('fs'),
  assert = require('assert/strict');
const [dir, file] = process.argv.slice(2);
run(
  async (ctx, origin, _, errors) => {
    const p = await ctx.newPage();
    p.setDefaultTimeout(155000);
    await p.setViewportSize({ width: 844, height: 390 });
    const assets = [];
    await p.route('**/tracks/attraction2/iris83.bin', async route => {
      await new Promise(r => setTimeout(r, 500));
      await route.continue();
    });
    p.on('request', req => {
      if (/tracks\/attraction2\/(?:.*83|tides|cosmos)/.test(req.url())) assets.push(new URL(req.url()).pathname);
    });
    await p.addInitScript(() => {
      localStorage.riftCamera26 = 'soft';
      window.indexed = 0;
      const proto = WebGL2RenderingContext.prototype,
        draw = proto.drawElementsInstanced;
      proto.drawElementsInstanced = function (...args) {
        if (this.canvas.id === 'voyage') indexed++;
        return draw.apply(this, args);
      };
    });
    await p.goto(origin + '#attraction2');
    await p.waitForFunction(() => window.probe?.level?.track === 'attraction2');
    const log = [];
    const save = async label => {
      const info = await p.evaluate(() => ({
        id: probe.level.track,
        state: probe.state,
        elapsed: document.querySelector('#fill').style.width,
        indexed,
      }));
      log.push({ label, ...info, requests: assets.slice() });
      fs.writeFileSync(file, JSON.stringify({ log, errors }, null, 1));
      console.log(label, info);
    };
    const click = async selector => {
      await p.waitForSelector(selector, { state: 'attached' });
      await p.evaluate(s => document.querySelector(s).click(), selector);
    };
    const launched = async () =>
      p.waitForFunction(() => probe.state === 'play' && parseFloat(document.querySelector('#fill').style.width) > 0);
    const leave = async () => {
      await click('#pause');
      await p.waitForSelector('#panel[open]');
      await click('#exit');
    };
    const stage = async id => {
      await p.evaluate(id => probe.openExperience(id), id);
      await click('#stageGo');
      await p.waitForSelector('#stagePause');
      await p.waitForTimeout(1000);
      await click('#stagePause');
      await p.waitForSelector('#stageExit');
      await save(id);
      await click('#stageExit');
    };
    await save('menu');
    await click('#zen');
    await launched();
    await save('zen');
    await leave();
    await stage('live');
    assert.equal(indexedCount(), 0);
    function indexedCount() {
      return log.at(-1).indexed;
    }
    assert.equal(assets.length, 0);
    await click('#openStudio');
    await p.waitForSelector('#studio[open]');
    await p.waitForFunction(() => Number(document.querySelector('#scrub').max) > 165);
    for (const t of [156, 56.076, 147.968, 103.864, 56.076]) {
      const item = await p.evaluate(async t => {
        const el = document.querySelector('#scrub');
        el.value = t;
        el.dispatchEvent(new Event('input'));
        await (await import('./cosmos.js')).loadCosmos();
        const last = indexed;
        el.dispatchEvent(new Event('input'));
        const c = document.querySelector('#monitor');
        const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)), b => b.toString(16).padStart(2, '0')).join('');
        return { t, hash, w: c.width, h: c.height, calls: indexed - last };
      }, t);
      console.log(item);
      log.push(item);
      assert.ok(item.calls > 0);
    }
    assert.equal(log.at(-1).hash, log.find(x => x.t === 56.076).hash);
    await save('atelier');
    await click('#back');
    await click('#start');
    await launched();
    await click('#pause');
    await p.waitForSelector('#panel[open]');
    await save('pause');
    await p.selectOption('#pauseMotion', 'stable');
    const current = await p.evaluate(() => indexed);
    await click('#resume');
    await launched();
    await p.waitForFunction(n => indexed > n, current);
    await save('reprise');
    await leave();
    await stage('chrono');
    await stage('pilot');
    await save('retour');
    assert.deepEqual(errors, []);
  },
  dir,
  true
);
