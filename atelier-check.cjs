const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
(async () => {
  let b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  try {
    let p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
    p.setDefaultTimeout(30000);
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    p.on('console', m => {
      if (m.type() === 'error') console.log(m.text());
    });
    let snap = async n => process.env.CAPTURE && p.screenshot({ path: process.env.CAPTURE + '/' + n + '.png' });
    let tap = async n => p.tap('#' + n);
    await p.goto(process.argv[2] || 'http://localhost:4312/');
    await p.waitForSelector('#start:enabled');
    await snap('home');
    await tap('options');
    await snap('settings');
    await tap('done');
    await tap('openStudio');
    await p.waitForSelector('#wave');
    await p.waitForTimeout(300);
    await snap('studio');
    await p.fill('#at', '7.742');
    await p.locator('#at').blur();
    await tap('test');
    await p.waitForTimeout(2450);
    await snap('trail');
    await tap('pause');
    await tap('exit');
    await p.waitForSelector('#studio[open]');
    await p.setInputFiles('#audioInput', 'tracks/boss1/music.mp3');
    await p.waitForSelector('text=Audio prêt', { timeout: 15000 });
    await p.fill('#name', 'Test 9');
    await tap('playback');
    await p.waitForTimeout(750);
    await tap('leftPad');
    await p.waitForTimeout(350);
    await tap('rightPad');
    await tap('playback');
    console.log(await p.innerText('#meta'));
    await p.fill('#at', '4');
    await p.locator('#at').blur();
    assert.equal(Number(await p.inputValue('#at')), 4);
    await p.selectOption('#kind', 'trace');
    await tap('add');
    console.log(await p.innerText('#meta'), await p.innerText('#message'));
    await tap('save');
    await p.waitForSelector('text=Niveau enregistré');
    await p.reload();
    await tap('openStudio');
    await p.selectOption('#projects', 'Test 9');
    await p.waitForSelector('text=3 gestes');
    await p.setViewportSize({ width: 390, height: 844 });
    await snap('portrait');
    await tap('whole');
    await p.waitForTimeout(1000);
    await tap('pause');
    await tap('exit');
    console.log(await p.innerText('#meta'));
    assert.deepEqual(errors, []);
    console.log('Studio OK');
  } finally {
    await b.close();
  }
})();
