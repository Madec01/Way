// Run with Playwright & Chromium against localhost or the published Pages URL.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({
    headless: !process.env.MESA,
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: process.env.MESA
      ? ['--use-gl=angle', '--use-angle=gl', '--disable-gpu-sandbox', '--ignore-gpu-blocklist']
      : ['--enable-unsafe-swiftshader'],
  });
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const errors = [];
    p.setDefaultTimeout(90000);
    p.on('pageerror', err => {
      errors.push(err.message);
      console.error(err.message);
    });
    p.on('console', m => {
      if (m.text().includes('Shader Error')) errors.push(m.text());
    });
    await p.addInitScript(() => {
      sessionStorage.riftIdent = '1';
      localStorage.riftPiano = 'off';
      localStorage.riftGraphics = 'lite';
    });
    await p.goto(process.argv[2] || 'http://localhost:4798/');
    await p.waitForFunction(
      () => navigator.serviceWorker.controller && !document.querySelector('#bootUpdate').open
    );
    await p.waitForSelector('#start:enabled');
    await p.evaluate(() => {
      if (headphones.open) headphones.close();
    });
    await p.tap('#musics');
    const list = await p.locator('#albums b').allTextContents();
    console.log('Library', list);
    assert.deepEqual(list, ['Boss 1', 'Attraction 2', 'Final Battle Drop', 'My Boy', 'Robotic Dance Battle']);
    await p.locator('#albums .album').filter({ hasText: 'Robotic Dance Battle' }).tap();
    await p.waitForFunction(() => song.value === 'roboticdancebattle' && !document.getElementById('sheetPlay').disabled);
    await p.tap('#sheetPlay');
    await p.waitForSelector('#pause:visible');
    await p.waitForSelector('#factoryScene:visible');
    await p.waitForTimeout(5000);
    for (let i = 0; i < 14; i++) {
      await p.touchscreen.tap(i % 2 ? 95 : 295, 580);
      await p.waitForTimeout(200);
    }
    assert.ok(Number((await p.locator('#score').textContent()).replace(/\D/g, '')) > 0);
    console.log('Touches',await p.locator('#score').textContent());
    await p.tap('#pause');await p.waitForSelector('#resume:visible');
    await p.tap('#resume');await p.waitForSelector('#pause:visible');
    console.log('Pause et reprise');
    await p.waitForTimeout(1400);
    await p.context().setOffline(true);
    await p.goto(new URL('./#roboticdancebattle',p.url()).href);
    await p.reload();
    await p.waitForSelector('#start:enabled');
    await p.evaluate(()=>{if(headphones.open)headphones.close()});
    assert.equal(await p.locator('#song').inputValue(),'roboticdancebattle');
    await p.tap('#start');await p.waitForSelector('#factoryScene:visible');
    console.log('Hors ligne',await p.locator('#buildLabel').textContent());
    assert.deepEqual(errors,[]);
  } finally {await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
