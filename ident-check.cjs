const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--autoplay-policy=document-user-activation-required'],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const errors = [];
    p.on('pageerror', e => {
      errors.push(e.message);
      console.log(e.message);
    });
    await p.addInitScript(() => {
      window.contexts=[];
      window.AudioContext=class extends AudioContext {
        constructor(...args){super(...args);contexts.push(this)}
      };
    });
    await p.goto(process.argv[2] || 'http://localhost:4142/', { waitUntil: 'commit' });
    await p.waitForSelector('#studioIdent[data-phase=studio]');
    if(await p.isVisible('#introSound'))await p.tap('#introSound');
    await p.waitForFunction(()=>contexts.some(c=>c.state==='running'));
    await p.waitForSelector('#studioIdent[data-phase=loading] #loadingR:visible');
    assert.ok(await p.isVisible('#preparing'));
    await p.waitForSelector('#enterRift:visible');
    await p.waitForFunction(()=>contexts[0].state==='closed');
    await p.setViewportSize({width:844,height:390});
    await p.waitForTimeout(1700);
    await p.tap('#enterRift');
    await p.tap('#headphones');
    await p.setViewportSize({width:390,height:844});
    await p.waitForSelector('#start:enabled');
    console.log('Title + advice OK');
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
    await p.tap('#introSkip');
    await p.waitForSelector('#loadingR:visible');
    await p.tap('#enterRift');
    await p.tap('#headphones');
    console.log('Offline OK');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
