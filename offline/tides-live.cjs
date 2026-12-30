const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  fs = require('fs');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
    const errors = [];
    p.on('pageerror', e => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.on('dialog', async d => {
      console.log(d.message());
      await d.dismiss();
    });
    await p.goto((process.argv[2] || 'http://localhost:4211/') + '#attraction2');
    await p.waitForSelector('#start:enabled');
    assert.equal(await p.inputValue('#song'), 'attraction2');
    await p.tap('#config');
    for (const d of ['accessible', 'expert', 'rift', 'normal']) {
      await p.tap('[data-mode="' + d + '"]');
      await p.waitForSelector('#start:enabled');
      console.log(d, await p.innerText('#metadata'));
    }
    await p.tap('#trackSheet [data-close]');
    await p.tap('#atelierTab');
    await p.tap('#openStudio');
    await p.waitForSelector('#studio[open]');
    await p.waitForTimeout(1000);
    await p.tap('#sourcePanel');
    await p.waitForSelector('#sourceFiles', { state: 'attached' });
    console.log('sources', await p.evaluate(() => document.querySelector('#sourceFiles').closest('dialog').innerText.slice(0, 480)));
    assert.equal(await p.locator('#sourceFiles').evaluate(el => el.closest('dialog').innerText.match(/événements/g)?.length), 10);
    await p.keyboard.press('Escape');
    await p.tap('#back');
    await p.tap('#start');
    await p.waitForSelector('#pause');
    await p.waitForTimeout(3400);
    await p.tap('#pause');
    await p.tap('#exit');
    await p.tap('#config');
    await p.tap('[data-experience=live]');
    await p.tap('#free');
    if (process.env.ZIP) await p.setInputFiles('#localMix', process.env.ZIP);
    else if (process.env.STEMS) {
      const root = process.env.STEMS;
      await p.setInputFiles(
        '#localMix',
        fs
          .readdirSync(root)
          .filter(n => /^[0-4].*mp3$/.test(n))
          .map(n => root + '/' + n)
      );
    }
    await p.tap('#stageGo');
    await p.waitForSelector('#stagePause', { timeout: 60000 });
    await p.waitForTimeout(1400);
    await p.touchscreen.tap(141, 105);
    if (process.env.STEMS || process.env.ZIP) assert.match(await p.innerText('#stageInfo'), /5 groupes/i);
    await p.tap('#stagePause');
    await p.tap('#stageResume');
    assert.deepEqual(errors, []);
    console.log('OK');
  } finally {
    await b.close();
  }
})();
