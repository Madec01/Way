const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  try {
    const p = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
    const errors = [],
      requests = [];
    p.on('pageerror', e => {
      errors.push(e.message);
      console.log(e.stack);
    });
    p.on('request', r => {
      if (r.url().includes('/live/')) requests.push(r.url());
    });
    p.on('console', m => {
      if (m.type() === 'error') console.log(m.text().slice(0, 160));
    });
    p.setDefaultTimeout(45000);
    await p.addInitScript(() => {
      localStorage.riftGraphics = 'lite';
    });
    const url = process.argv[2] || 'http://127.0.0.1:4211/';
    const snap = async n => {
      if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE + '/' + n + '.jpg', quality: 92 });
    };
    const tap = id => p.tap('#' + id);
    await p.goto(url + '#boss1');
    await p.waitForSelector('#start:enabled');
    await snap('home');
    await tap('pilot');
    await snap('vol');
    await tap('stageGo');
    await p.waitForTimeout(3300);
    await snap('start');
    console.log(await p.locator('#stage').innerText());
    await p.mouse.move(350, 200);
    await p.mouse.down();
    await p.mouse.move(410, 170, { steps: 10 });
    await p.mouse.up();
    await snap('pilot');
    await tap('stagePause');
    await tap('stageResume');
    await tap('stagePause');
    await tap('stageExit');
    assert.equal(requests.length, 0);
    await tap('free');
    await tap('liveRec');
    await snap('mix');
    await tap('stageGo');

    await p.waitForSelector('#liveTime', { timeout: 90000 });
    await p.waitForTimeout(450);
    await snap('live');
    await p.mouse.move(140, 106);
    await p.mouse.down();
    await p.waitForTimeout(550);
    await snap('solo');
    await p.mouse.up();
    await p.locator('#liveTime').evaluate(el => {
      el.value = 40;
      el.dispatchEvent(new Event('change'));
    });
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForTimeout(500);
    await snap('portrait');
    await tap('stagePause');
    await tap('saveLive');
    const [file] = await Promise.all([p.waitForEvent('download'), tap('exportLive')]);
    const json = JSON.parse(require('node:fs').readFileSync(await file.path(), 'utf8'));
    assert.ok(json.commands.some(e => e.action === 'solo'));
    assert.deepEqual(Object.keys(json), ['version', 'signature', 'commands']);
    await tap('stageResume');
    await tap('stagePause');
    await tap('stageExit');
    await tap('free');
    assert.equal(await p.locator('#livePreset option').count(), 4);
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await p.context().setOffline(true);
    await p.setInputFiles('#liveImport', await file.path());
    await p.waitForFunction(() => document.querySelector('#livePreset').value === 'import');
    await tap('stageGo');
    await p.waitForSelector('#liveTime', { timeout: 90000 });
    await p.waitForTimeout(350);
    assert.match(await p.innerText('#stageInfo'), /Lecture/i);
    await tap('stagePause');
    await tap('stageExit');
    assert.ok(requests.length);
    await p.context().setOffline(false);
    await p.selectOption('#song', 'boss3');
    await p.waitForSelector('#free:enabled', { timeout: 45000 });
    const count = requests.length;
    await tap('free');
    await tap('stageGo');
    await p.waitForSelector('#liveTime');
    assert.match(await p.innerText('#stageInfo'), /Master filtré/i);
    assert.equal(requests.length, count);
    await tap('stagePause');
    await tap('stageExit');
    assert.deepEqual(errors, []);
    console.log('OK');
  } finally {
    await browser.close();
  }
})();
