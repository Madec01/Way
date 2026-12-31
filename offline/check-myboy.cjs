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
    await p.locator('#albums .album').filter({ hasText: 'My Boy' }).tap();
    await p.waitForFunction(() => song.value === 'myboy' && !document.getElementById('sheetPlay').disabled);
    await p.tap('#sheetPlay');
    await p.waitForSelector('#pause:visible');
    await p.waitForSelector('#calderaScene:visible');
    await p.waitForTimeout(5000);
    for (let i = 0; i < 14; i++) {
      await p.touchscreen.tap(i % 2 ? 95 : 295, 580);
      await p.waitForTimeout(200);
    }
    assert.ok(Number((await p.locator('#score').textContent()).replace(/\D/g, '')) > 0);
    await p.goto(new URL('myboy.html?check', p.url()).href);
    await p.waitForSelector('#play:enabled');
    await p.tap('#play');
    await p.waitForFunction(() => Number(seek.value) > 0.25);
    console.log('Playing');
    if (await p.locator('body.hide').count()) await p.tap('#film');
    await p.tap('#play');
    console.log('Paused');
    const at = await p.locator('#seek').inputValue();
    await p.waitForTimeout(500);
    assert.equal(await p.locator('#seek').inputValue(), at);
    await p.tap('#play');
    await p.waitForFunction(t => Number(seek.value) > Number(t) + 0.3, at);
    console.log('Resumed');
    await p.evaluate(() => {
      if (play.textContent === 'Pause') play.click();
    });
    for (const t of [32.71, 75.85, 108.21, 162.14]) {
      for (const delta of [-0.025, 0.025]) {
        const value = (t + delta).toFixed(2);
        await p.evaluate(v => {
          seek.value = v;
          seek.dispatchEvent(new Event('input'));
          seek.dispatchEvent(new Event('change'));
        }, value);
        assert.ok(Math.abs(Number(await p.locator('#seek').inputValue()) - Number(value)) < 0.011);
      }
    }
    console.log('Master pause, resume & 8 seeks OK');
    await p.context().setOffline(true);
    await p.reload();
    await p.waitForSelector('#play:enabled');
    await p.selectOption('#chap', '162.14');
    await p.tap('#play');
    await p.waitForFunction(() => Number(seek.value) > 162.5);
    console.log('Offline at', await p.locator('#seek').inputValue());
    await p.tap('header a');
    await p.waitForSelector('#start:enabled');
    console.log(
      'Back to',
      await p.locator('#trackTitle').textContent(),
      await p.locator('#buildLabel').textContent()
    );
    assert.equal(await p.locator('#song').inputValue(), 'myboy');
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
