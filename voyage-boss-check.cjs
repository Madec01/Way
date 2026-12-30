const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
    const errors = [];
    p.on('pageerror', e => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.setDefaultTimeout(25000);
    const url = process.argv[2] || 'http://127.0.0.1:4211/';
    await p.goto(url + '#voyage');
    const ready = async count => {
      await p.waitForSelector('#start:enabled');
      console.log(await p.innerText('#trackTitle'), await p.textContent('#amount'));
      assert.equal(await p.textContent('#amount'), count + ' gestes');
    };
    await ready(201);
    const shot = async n => p.screenshot({ path: (process.env.CAPTURE || '/tmp') + '/v44-' + n + '.png' });
    await shot('menu');
    await p.setViewportSize({ width: 375, height: 812 });
    await shot('phone');
    await p.setViewportSize({ width: 844, height: 390 });
    await p.tap('[data-mode=normal]');
    await ready(require('./tracks/boss1/flow51.json').charts.normal.notes.length);
    await p.tap('[data-mode=voyage]');
    await ready(201);
    await p.tap('#start');
    await p.waitForSelector('#pause');
    await p.waitForTimeout(5400);
    await shot('game');
    await p.tap('#pause');
    await p.tap('#exit');
    await p.tap('#openStudio');
    await p.waitForSelector('#studio[open]');
    console.log(await p.inputValue('#name'));
    await p.tap('#back');
    const version = require('node:fs').readFileSync(require.resolve('./sw.js'), 'utf8').match(/way-run-\d+/)[0];
    await p.waitForFunction(() => !!navigator.serviceWorker.controller);
    assert.ok((await p.evaluate(() => caches.keys())).includes(version), 'Cache attendu ' + version);
    await p.context().setOffline(true);
    await p.reload();
    await ready(201);
    assert.deepEqual(errors, []);
    console.log('Voyage online/offline OK');
  } finally {
    await b.close();
  }
})();
