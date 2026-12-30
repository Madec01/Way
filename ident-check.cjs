const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--autoplay-policy=user-gesture-required'],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const errors = [];
    p.on('pageerror', e => {
      errors.push(e.message);
      console.log(e.message);
    });
    await p.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        window.clip = this;
        return play.call(this);
      };
    });
    await p.goto(process.argv[2] || 'http://localhost:4142/', { waitUntil: 'commit' });
    await p.waitForSelector('#introSound:visible', { timeout: 6000 });
    await p.tap('#introSound');
    await p.waitForFunction(() => window.clip?.currentTime > 0.08 && !window.clip.paused);
    const duration = await p.evaluate(()=>clip.duration);
    assert.ok(Math.abs(duration-7.68)<.06);
    await p.waitForFunction(()=>clip.currentTime>7.05 && document.querySelector('#studioIdent').open);
    console.log('Audio enabled',duration);
    await p.waitForSelector('#studioIdent', { state: 'hidden' });
    await p.waitForSelector('#start:enabled');
    assert.equal(await p.locator('#replayIdent').count(),0);
    await p.waitForFunction(() => clip.paused);
    const box = await p.locator('#cover').boundingBox();
    const c = await p.context().newCDPSession(p);
    const touch = async (type, dx = 0) =>
      c.send('Input.dispatchTouchEvent', {
        type: 'touch' + type,
        touchPoints:
          type === 'End' || type === 'Cancel' ? [] : [{ x: box.x + box.width / 2 + dx, y: box.y + box.height / 2 }],
      });
    for (const end of ['End', 'Cancel']) {
      await touch('Start');
      await p.waitForSelector('#cover.audition', { timeout: 3000 });
      await touch(end);
      await p.waitForSelector('#cover.audition', { state: 'hidden' });
      assert.equal(await p.getAttribute('#sound', 'aria-pressed'), 'false');
      console.log(end, 'OK');
    }
    await touch('Start');
    await touch('Move', -60);
    await p.waitForTimeout(470);
    await touch('End');
    await p.waitForSelector('#start:enabled');
    assert.equal(await p.inputValue('#song'), 'attraction2');
    assert.equal(await p.getAttribute('#sound', 'aria-pressed'), 'false');
    await p.tap('#sound');
    await p.waitForSelector('#cover.audition');
    await p.tap('#sound');
    console.log('Swipe + button OK');
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await p.reload();
    await p.waitForSelector('#start:enabled');
    await p.context().setOffline(true);
    await p.evaluate(() => sessionStorage.removeItem('riftIdent'));
    await p.reload();
    await p.tap('#introSound');
    await p.waitForFunction(() => window.clip?.currentTime > 0.1 && !clip.paused);
    console.log('Offline OK');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
