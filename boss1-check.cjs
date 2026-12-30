const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  try {
    const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
    const errors = [];
    p.on('pageerror', e => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.setDefaultTimeout(20000);
    await p.addInitScript(() => {
      localStorage.riftGraphics = 'lite';
      localStorage.setItem('way.rift.v32.boss1.normal.quad.solo', '654321');
    });
    await p.goto((process.argv[2] || 'http://127.0.0.1:4211/') + '#boss1');
    await p.waitForSelector('#start:enabled');
    assert.equal(await p.textContent('#best'), '');
    const book = require('./tracks/boss1/flow51.json');
    const { withLongFlows } = await import('./long-flows.js');
    for (const [difficulty, page] of Object.entries(book.charts)) {
      book.charts[difficulty] = withLongFlows(
        { ...page, edition: book.edition, track: 'boss1', difficulty, audio: { sha256: book.sha256 } },
        require('./flow-lines.json')
      );
    }
    async function chart(key, solo) {
      await p.tap('[data-mode=' + key + ']');
      await p.waitForSelector('#start:enabled');
      if ((await p.isChecked('#solo')) !== solo) await p.tap('#solo');
      const expected = book.charts[key][solo ? 'soloNotes' : 'notes'];
      assert.equal(await p.textContent('#amount'), expected.length + ' gestes');
      console.log(key, solo, expected.length);
    }
    for (const key of Object.keys(book.charts)) for (const solo of [false, true]) await chart(key, solo);
    const observe = () =>
      p.evaluate(async () => {
        const { Session } = await import('./orbs.js');
        const tick = Session.prototype.tick;
        Session.prototype.tick = function (...args) {
          window.run = this;
          return tick.apply(this, args);
        };
      });
    await observe();
    async function check(id, len) {
      await p.evaluate(() => (window.run = null));
      await p.tap('#' + id);
      await p.waitForSelector('#pause');
      await p.waitForFunction(() => window.run);
      assert.equal(await p.evaluate(() => run.notes.length), len);
      console.log(id, len);
      await p.tap('#pause');
      await p.tap('#exit');
      await p.waitForSelector('#start:enabled');
    }
    await check('sample', book.charts.rift.soloNotes.filter(n => n.end <= 30).length);
    await check('learn', 22);
    await check('zen', book.charts.rift.soloNotes.length);
    const version = require('node:fs').readFileSync(require.resolve('./sw.js'), 'utf8').match(/way-run-\d+/)[0];
    await p.waitForFunction(() => !!navigator.serviceWorker.controller);
    assert.ok((await p.evaluate(() => caches.keys())).includes(version), 'Cache attendu ' + version);
    await p.context().setOffline(true);
    await p.reload();
    await p.waitForSelector('#start:enabled');
    await observe();
    await chart('normal', false);
    await check('start', book.charts.normal.notes.length);
    assert.deepEqual(errors, []);
    console.log('Boss 1 V51 online/offline OK');
  } finally {
    await b.close();
  }
})();
