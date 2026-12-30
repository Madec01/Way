const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
  try {
    const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
    p.setDefaultTimeout(30000);
    const errors = [];
    p.on('pageerror', e => {
      errors.push(e.message);
      console.log(e.message);
    });
    await p.addInitScript(() => (localStorage.riftGraphics = 'lite'));
    await p.goto(process.argv[2] || 'http://127.0.0.1:4201/');
    await p.waitForSelector('#start:enabled');
    const snap = async n => {
      if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE + '/' + n + '.png' });
    };
    await snap('home38');
    await p.tap('#createTake');
    await snap('setup38');
    await p.tap('#takeStart');
    await p.waitForSelector('#pause');
    await p.waitForFunction(() => document.querySelector('#hint').textContent.startsWith('REC'));
    await p.touchscreen.tap(155, 256);
    await p.waitForTimeout(380);
    const touch = await p.context().newCDPSession(p);
    const send = (type, touchPoints) => touch.send('Input.dispatchTouchEvent', { type, touchPoints });
    const both = y => [
      { id: 1, x: 215, y },
      { id: 2, x: 675, y: 255 },
    ];
    await send('touchStart', both(250));
    for (let y = 245; y >= 110; y -= 15) {
      await send('touchMove', both(y));
      await p.waitForTimeout(50);
    }
    await snap('live38');
    await send('touchEnd', []);
    await p.tap('#pause');
    await snap('pause38');
    await p.tap('#takeResume');
    await p.waitForTimeout(450);
    await p.mouse.move(655, 260);
    await p.mouse.down();
    await p.mouse.move(732, 165);
    await p.mouse.up();
    await p.tap('#pause');
    const file = p.waitForEvent('download');
    await p.tap('#takeSave');
    const data = JSON.parse(fs.readFileSync(await (await file).path()));
    console.log(
      data.track,
      data.take.strokes.length,
      data.notes.map(n => [n.kind, n.time, n.side])
    );
    assert.equal(data.take.strokes.length, 4);
    assert.deepEqual(data.notes.map(n => n.kind).sort(), ['cut', 'flow', 'hold', 'tap']);
    await p.tap('#takePlay');
    await p.waitForSelector('#pause');
    await p.waitForSelector('#panel.result[open]');
    await p.tap('#exit');
    await p.tap('#takeResume');
    await p.waitForSelector('#pause');
    await p.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    await p.waitForSelector('#takeResume');
    await p.evaluate(() => {
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        start.apply(this, args);
        Object.defineProperty(this.context, 'currentTime', { configurable: true, value: this.context.currentTime + 160 });
      };
    });
    await p.tap('#takeResume');
    await p.waitForFunction(() => document.querySelector('#takeTitle').textContent === 'Fin de la prise');
    await p.tap('#takeClose');
    await p.reload();
    await p.waitForSelector('#start:enabled');
    await p.setViewportSize({ width: 390, height: 844 });
    await snap('portrait38');
    await p.tap('#createTake');
    await p.waitForSelector('#takeSave');
    await p.tap('#takeClose');
    await p.tap('#openStudio');
    await p.waitForSelector('#studio[open]');
    await p.setInputFiles('#jsonInput', {
      name: 'test.rift.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(data)),
    });
    await p.waitForFunction(() => document.getElementById('studio').innerText.includes('Empreinte audio vérifiée'));
    assert.deepEqual(errors, []);
    console.log('Take + preview + reload + import OK');
  } finally {
    await b.close();
  }
})();
