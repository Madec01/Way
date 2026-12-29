const assert = require('node:assert/strict');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
  try {
    const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
    const errors = [];
    p.on('pageerror', e => {
      errors.push(e.message);
      console.error(e.message);
    });
    p.on('console', e => {
      if (e.text().includes('allégé')) errors.push(e.text());
    });
    const shot = async n => {
      if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE + '/' + n + '.jpg' });
    };
    await p.goto(process.argv[2] || 'http://127.0.0.1:4195/');
    await p.waitForSelector('#travel:enabled');
    await shot('home');
    await p.tap('#travel');
    const places = await p.locator('#stages strong').allTextContents();
    assert.equal(places.length, 5);
    assert.equal(places[2], 'Pont suspendu');
    await p.waitForTimeout(500);
    await shot('atlas');
    await p.setViewportSize({ width: 390, height: 844 });
    await shot('portrait');
    await p.setViewportSize({ width: 844, height: 390 });
    for (const [index, lite] of [
      [2, false],
      [4, true],
    ]) {
      if (lite) {
        await p.tap('#options');
        await p.selectOption('#quality', 'lite');
        await p.tap('#done');
        await p.tap('#travel');
      }
      await p.tap('#stages button:nth-child(' + (index + 1) + ')');
      await p.waitForSelector('#district', { timeout: 12000 });
      assert.equal(await p.textContent('#district'), '0' + (index + 1) + '　/　' + places[index]);
      assert.ok(await p.isHidden('#countdown'));
      await p.waitForTimeout(600);
      await shot('stage' + index);
      await p.tap('#pause');
      assert.equal(await p.textContent('#details'), places[index]);
      await p.tap('#exit');
      console.log('OK', places[index], lite ? 'lite' : '3D');
    }
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await p.context().setOffline(true);
    await p.reload();
    await p.waitForSelector('#travel:enabled');
    await p.tap('#travel');
    assert.equal(await p.locator('#stages button').count(), 5);
    assert.ok(
      await p.evaluate(async () => {
        for (let i = 0; i < 5; i++) {
          const img = new Image();
          img.src = 'tracks/boss1/scenes/' + i + '.webp';
          await img.decode();
        }
        return true;
      })
    );
    assert.deepEqual(errors, []);
    console.log('Offline OK');
  } finally {
    await b.close();
  }
})();
