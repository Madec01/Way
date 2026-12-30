const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
  try {
    const p = await b.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    const errors = [];
    p.on('pageerror', e => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.on('dialog', d => d.accept());
    await p.addInitScript(() => {
      localStorage.riftGraphics = 'lite';
      window.clicks = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (at, ...args) {
        if (this.buffer.duration === 0.05) window.clicks.push(at);
        return start.call(this, at, ...args);
      };
    });
    const shot = async n => {
      if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE + '/' + n + '.png' });
    };
    const download = async sel => {
      const promise = p.waitForEvent('download');
      await p.tap(sel);
      return JSON.parse(fs.readFileSync(await (await promise).path()));
    };
    await p.goto(process.argv[2] || 'http://127.0.0.1:4210/');
    await p.waitForSelector('#start:enabled');
    await p.tap('#openStudio');
    await p.waitForSelector('#studio[open]');
    await p.waitForTimeout(600);
    for (const time of [8.6, 72, 131, 1.8]) {
      await p.locator('#scrub').evaluate((node, t) => {
        node.value = t;
        node.dispatchEvent(new Event('input'));
      }, time);
    }
    await shot('desk');
    await p.locator('#scrub').evaluate(node => {
      node.value = 0;
      node.dispatchEvent(new Event('input'));
    });

    await p.tap('#editMap');
    await shot('tempo');
    await p.tap('#mapClick');
    await p.fill('#mapBpm', '124.5');
    await p.fill('#mapAnchor', '0.245');
    await p.tap('#mapLate');
    await p.tap('#mapPlay');
    await p.waitForTimeout(1550);
    console.log('clicks', await p.evaluate(() => clicks));
    const times = await p.evaluate(() => clicks);
    assert.ok(times.length >= 3);
    assert.ok(Math.abs(times[2] - times[1] - 60 / 124.5) < 0.0001);
    await p.tap('#momentsTab');
    await p.tap('#mapPads [data-kind=instrument]');
    await p.fill('#markerText', 'Piano • main gauche');
    await p.selectOption('#markerPower', '3');
    const calm = p.locator('#mapPads [data-kind=calm]');
    await calm.scrollIntoViewIfNeeded();
    const box = await calm.boundingBox();
    await p.mouse.move(box.x + 10, box.y + 10);
    await p.mouse.down();
    await p.waitForTimeout(530);
    await p.mouse.up();
    await p.tap('#mapPlay');
    await shot('markers');
    await p.tap('#mapApply');
    const a = await download('#export');
    console.log(a.musicMap);
    assert.equal(a.musicMap.grid.anchor, 0.255);
    assert.equal(a.bpm, 124.5);
    assert.equal(a.musicMap.moments[0].label, 'Piano • main gauche');
    assert.equal(a.musicMap.moments[0].importance, 3);
    assert.ok(a.musicMap.moments[1].end > a.musicMap.moments[1].time);
    await p.tap('#liveStudio');
    await p.tap('#takeStart');
    await p.waitForFunction(() => document.getElementById('hint').textContent.startsWith('REC'));
    await p.tap('#quickMarks [data-kind=drop]');
    await p.touchscreen.tap(200, 265);
    await shot('tunnel');
    await p.tap('#pause');
    const result = await download('#takeSave');
    assert.equal(result.take.strokes.length, 1);
    assert.equal(result.musicMap.moments.length, 3);
    assert.equal(result.bpm, 124.5);
    await p.tap('#takeToStudio');
    await p.waitForSelector('#studio[open]');
    const updated = await download('#export');
    assert.equal(updated.notes.length, 1);
    assert.equal(updated.musicMap.moments.length, 3);
    await p.setInputFiles('#jsonInput', {
      name: 'v2.rift.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(updated)),
    });
    await p.waitForFunction(() => document.querySelector('#message').textContent.includes('Empreinte audio vérifiée'));
    const again = await download('#export');
    assert.deepEqual(again.musicMap, updated.musicMap);
    await p.tap('#back');
    await p.setViewportSize({ width: 390, height: 844 });
    await p.tap('#createTake');
    await p.tap('#takeMap');
    await shot('phone');
    await p.tap('#momentsTab');
    await shot('phone-moments');
    assert.deepEqual(errors, []);
    console.log('Atelier V2 OK');
  } finally {
    await b.close();
  }
})();
