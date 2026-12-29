const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  try {
    const p = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
    const errors = [];
    p.on('pageerror', e => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.on('console', e => {
      if (e.type() === 'error') console.log(e.text());
    });
    const shot = async n => {
      await p.waitForTimeout(500);
      if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE + '/' + n + '.png' });
    };
    await p.addInitScript(() => {
      localStorage.setItem('way.rift.v2.boss1.normal.solo', '4321');
      window.clips = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (args.length === 3) window.clips.push(args.slice(1));
        return start.apply(this, args);
      };
    });
    await p.goto(process.argv[2] || 'http://localhost:4146/');
    await p.waitForSelector('#start:enabled');
    await shot('land');
    await p.tap('#sound');
    await p.waitForSelector('#wavelet i');
    const box = await p.locator('#cover').boundingBox();
    const cdp = await p.context().newCDPSession(p);
    for (const [type, f] of [
      ['touchStart', 0.8],
      ['touchMove', 0.5],
      ['touchMove', 0.2],
      ['touchEnd', 0],
    ]) {
      await cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: f ? [{ x: box.x + box.width * f, y: box.y + box.height / 2 }] : [],
      });
    }
    await p.waitForFunction(() => document.querySelector('#song').value === 'boss3');
    await p.waitForSelector('#start:enabled');
    assert.equal(await p.inputValue('#song'), 'boss3');
    assert.deepEqual(await p.evaluate(() => window.clips), [
      [18, 15],
      [48, 15],
    ]);
    await shot('preview');
    await p.tap('[data-mode=expert]');
    await p.waitForSelector('#start:enabled');
    assert.equal(await p.inputValue('#difficulty'), 'expert');
    await p.setViewportSize({ width: 390, height: 844 });
    await shot('portrait');
    await p.tap('#openProfile');
    await shot('profile');
    assert.match((await p.innerText('#history')).replace(/\s/g, ''), /4321/);
    assert.equal(await p.locator('#wavelet i').count(), 0);
    await p.tap('#closeProfile');
    await p.evaluate(async () => {
      const { saveRun } = await import('./shelf.js');
      saveRun('way.rift.v2.boss3.expert.solo', 'A', 2, [{ value: 1 }, { value: 1 }, { value: 0 }]);
    });
    await p.tap('#openProfile');
    assert.deepEqual(await p.locator('#totals b').allTextContents(), ['1', '2', '2']);
    await p.tap('#closeProfile');
    await p.tap('#options');
    await shot('settings');
    await p.tap('#done');
    await p.tap('#covers button:nth-child(4)');
    await p.waitForSelector('#start:enabled');
    await shot('remaster');
    await p.setViewportSize({ width: 1440, height: 840 });
    await shot('large');
    await p.setViewportSize({ width: 844, height: 390 });
    await p.tap('#start');
    await p.waitForSelector('#pause');
    await shot('launch');
    await p.waitForTimeout(3000);
    await shot('play');
    await p.tap('#pause');
    await p.tap('#exit');
    await p.tap('#openStudio');
    await p.waitForSelector('#studio[open]');
    await p.waitForTimeout(400);
    assert.equal(await p.inputValue('#name'), '28012022 · Remastered');
    assert.deepEqual(errors, []);
    console.log('Library OK');
  } finally {
    await browser.close();
  }
})();
