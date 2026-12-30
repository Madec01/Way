const run = require('./common.cjs'),
  fs = require('fs'),
  assert = require('assert/strict'),
  crypto = require('crypto');
const [dir, file] = process.argv.slice(2);
const version = fs.readFileSync(dir + '/release.js', 'utf8').match(/V\d+/)[0],
  cache = 'way-run-' + version.slice(1);
const result = [];
async function exercise(update) {
  await run(
    async (ctx, origin, swap, errors) => {
      ctx.setDefaultTimeout(175000);
      let p = await ctx.newPage();
      const installed = async p => {
        await p.goto(origin + 'install.html');
        await p.evaluate(async () => {
          await navigator.serviceWorker.register('./sw.js');
          await navigator.serviceWorker.ready;
        });
        await p.waitForFunction(() => navigator.serviceWorker.controller);
        return p.evaluate(() => caches.keys());
      };
      let initial = await installed(p);
      console.log('install', update, initial);
      assert.deepEqual(initial, [update ? 'way-run-82' : cache]);
      const key = 'way.rift.v69.attraction2.normal.quad';
      await p.evaluate(key => {
        localStorage.setItem(key, '123456');
        localStorage.setItem('rift.sacredLight', '40');
        localStorage.setItem('rift.cosmicLight', '60');
        localStorage.setItem('riftCamera26', 'stable');
        localStorage.setItem('riftGraphics', 'auto');
        localStorage.setItem('riftMode', 'normal');
        localStorage.setItem('riftHand', 'quad');
      }, key);
      let waiting, activeDuringGame;
      if (update) {
        await p.goto(origin + '#attraction2');
        await p.waitForSelector('#start:enabled');
        await p.evaluate(() => document.querySelector('#start').click());
        await p.waitForFunction(() => parseFloat(document.querySelector('#fill').style.width) > 0);
        swap(dir);
        await p.evaluate(async () => {
          const reg = await navigator.serviceWorker.ready;
          await reg.update();
        });
        await p.waitForFunction(async () => !!(await navigator.serviceWorker.ready).waiting);
        waiting = await p.evaluate(() => caches.keys());
        assert.ok(waiting.includes(cache));
        assert.ok(waiting.includes('way-run-82'));
        activeDuringGame = await p.evaluate(
          () =>
            new Promise(resolve => {
              navigator.serviceWorker.addEventListener('message', e => {
                if (e.data.type === 'RIFT_VERSION') resolve(e.data.version);
              });
              navigator.serviceWorker.controller.postMessage('RIFT_VERSION');
            })
        );
        assert.equal(activeDuringGame, 'way-run-82');
        await p.close();
        p = await ctx.newPage();
        for (let i = 0; i < 100; i++) {
          const keys = await ctx
            .serviceWorkers()
            .at(-1)
            .evaluate(() => caches.keys())
            .catch(() => []);
          if (keys.length === 1 && keys[0] === cache) break;
          await new Promise(r => setTimeout(r, 500));
        }
      }
      const current = await installed(p);
      assert.deepEqual(current, [cache]);
      assert.equal(
        await p.evaluate(
          () =>
            new Promise(resolve => {
              navigator.serviceWorker.addEventListener('message', e => {
                if (e.data.type === 'RIFT_VERSION') resolve(e.data.version);
              });
              navigator.serviceWorker.controller.postMessage('RIFT_VERSION');
            })
        ),
        'way-run-' + version.slice(1)
      );
      const files = await p.evaluate(async key => {
        const cache = await caches.open(key),
          list = [];
        for (const req of await cache.keys()) {
          const response = await cache.match(req);
          const arr = new Uint8Array(await crypto.subtle.digest('SHA-256', await response.arrayBuffer()));
          list.push([new URL(req.url).pathname.slice(1) || 'index.html', Array.from(arr, b => b.toString(16).padStart(2, '0')).join('')]);
        }
        return list;
      }, cache);
      for (const [path, sum] of files)
        assert.equal(
          crypto
            .createHash('sha256')
            .update(fs.readFileSync(dir + '/' + path))
            .digest('hex'),
          sum,
          path
        );
      const read = async p => {
        await p.goto(origin + '#attraction2');
        await p.waitForFunction(() => document.querySelector('#start:enabled') && document.querySelector('#song').value === 'attraction2');
        return p.evaluate(async () => ({
          version: (await import('./release.js')).release,
          attraction: document.querySelector('#cosmicLight').value,
          score: document.querySelector('#best').textContent.replace(/\D/g, ''),
          light: document.querySelector('#sacredLight').value,
          cam: document.querySelector('#autoMotion').value,
        }));
      };
      const online = await read(p);
      console.log('online', update, online);
      assert.ok(files.every(([path]) => !path.startsWith('docs/')));
      await p.waitForFunction(async () => !!(await caches.match('tracks/attraction2/music.mp3')));
      assert.deepEqual(online, { version, attraction: '60', score: '123456', light: '40', cam: 'stable' });
      await p.evaluate(() => document.querySelector('#start').click());
      await p.waitForFunction(() => parseFloat(document.querySelector('#fill').style.width) > 0);
      await p.waitForFunction(async () => !!(await caches.match('tracks/attraction2/iris83.bin')));
      await p.close();
      await ctx.setOffline(true);
      p = await ctx.newPage();
      const offline = await read(p);
      assert.deepEqual(online, offline);
      await p.evaluate(() => document.querySelector('#start').click());
      await p.waitForSelector('#pause');
      await p.waitForFunction(() => parseFloat(document.querySelector('#fill').style.width) > 0, null, { timeout: 175000 });
      const assets = await p.evaluate(async () => {
        const cache = await caches.open((await caches.keys())[0]);
        const out = [];
        for (const req of await cache.keys())
          if (req.url.includes('tracks/attraction2/')) {
            const resp = await cache.match(req);
            const hex = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await resp.arrayBuffer())), b =>
              b.toString(16).padStart(2, '0')
            ).join('');
            out.push([new URL(req.url).pathname.slice(1), hex]);
          }
        return out;
      });
      for (const [path, sum] of assets)
        assert.equal(
          crypto
            .createHash('sha256')
            .update(fs.readFileSync(dir + '/' + path))
            .digest('hex'),
          sum,
          path
        );
      assert.ok(assets.some(([path]) => path.endsWith('.bin')));
      const playing = await p.evaluate(() => document.querySelector('#fill').style.width);
      assert.ok(parseFloat(playing) > 0);
      result.push({
        update,
        assets,
        activeDuringGame,
        initial,
        waiting,
        current,
        scripts: files.filter(([p]) =>
          ['cosmos.js', 'cosmos-motion.js', 'rift.js', 'tunnel.js', 'voyage.js', 'index.html', 'release.js'].includes(p)
        ),
        filesChecked: files.length,
        online,
        offline,
        playing,
        errors,
      });
      console.log(result.at(-1));
      fs.writeFileSync(file, JSON.stringify(result, null, 2));
    },
    update ? process.argv[4] : dir,
    false,
    true
  );
}
(async () => {
  await Promise.all([exercise(true), exercise(false)]);
})();
