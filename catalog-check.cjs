const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
  try {
    const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
    const errors = [];
    p.on('console', msg => {
      if (msg.type() === 'error') console.log(msg.text());
    });
    p.on('pageerror', e => {
      errors.push(e.message);
      console.log(e.message);
    });
    const snap = async name => {
      if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE + '/' + name + '.png' });
    };
    await p.goto(process.argv[2] || 'http://localhost:4142/');
    await p.waitForSelector('#sample:enabled');
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await p.reload();
    await p.waitForSelector('#song:enabled');
    const titles = await p.locator('#song option').evaluateAll(options => options.map(o => o.value));
    assert.equal(titles.length, 9);
    const selection = process.env.NEW_ONLY ? titles.slice(4) : [...titles.slice(1), titles[0]];
    for (const id of selection) {
      await p.tap('#covers button:nth-child(' + (titles.indexOf(id) + 1) + ')');
      await p.waitForSelector('#start:enabled');
      assert.equal(await p.inputValue('#song'), id);
      console.log(id, await p.innerText('#metadata'));
      await snap(id + '-home');
      await p.tap('#openStudio');
      await p.waitForSelector('#studio[open]');
      await p.waitForTimeout(700);
      assert.equal(await p.inputValue('#name'), require('./tracks/' + id + '/normal.rift.json').name);
      await snap(id + '-studio');
      await p.tap('#back');
      await p.tap('#start');
      await p.waitForSelector('#pause');
      await p.waitForTimeout(5200);
      await snap(id);
      await p.tap('#pause');
      await p.tap('#exit');
    }
    await p.context().setOffline(true);
    await p.reload();
    await p.waitForSelector('#song:enabled');
    for (const id of selection) {
      await p.tap('#covers button:nth-child(' + (titles.indexOf(id) + 1) + ')');
      await p.waitForSelector('#start:enabled');
      assert.equal(await p.inputValue('#song'), id);
    }
    assert.deepEqual(errors, []);
    console.log('Offline OK');
  } finally {
    await b.close();
  }
})();
