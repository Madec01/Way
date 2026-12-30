const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  try {
    const p = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
    const errors = [];
    p.on('pageerror', e => {
      errors.push(e.message);
      console.log(e.stack);
    });
    p.on('console', m => {
      if (m.type() === 'error') console.log(m.text().slice(0, 500));
    });
    p.on('request', r => {
      if (r.url().includes('/live/')) errors.push(r.url());
    });
    await p.addInitScript(() => {
      localStorage.riftGraphics = 'lite';
    });
    const url = process.argv[2] || 'http://127.0.0.1:4211/';
    await p.goto(url + '#pilot');
    await p.waitForSelector('#stageGo');
    await p.evaluate(async () => {
      const { Pilot } = await import('./pilot.js'),
        { pilotTarget } = await import('./pilot-chart.js'),
        frame = Pilot.prototype.frame;
      window.framesSeen = 0;
      Pilot.prototype.frame = function (c, w, h, t, v) {
        window.position = t;
        window.framesSeen++;
        const e = this.chart.events[this.index];
        if (e && t > 0) {
          const a = pilotTarget(e, t);
          this.input('down', 1, 420, 290, t, w, h);
          this.input(
            'move',
            1,
            420 + ((a.x - this.x) * Math.min(w * 0.32, h * 0.65)) / 1.65,
            290 + ((a.y - this.y) * Math.min(h * 0.267, w * 0.49)) / 1.65,
            t,
            w,
            h
          );
          if (e.weapon && Math.abs(t - e.time) < 0.13 && !this.shots.has(e))
            document.getElementById('cannon').dispatchEvent(new PointerEvent('pointerdown', { pointerId: 2 }));
          if (this.weaponDown && !this.shots.has(e))
            document.getElementById('cannon').dispatchEvent(new PointerEvent('pointerup', { pointerId: 2 }));
          this.input('up', 1, this.pointer.x, this.pointer.y, t, w, h);
        }
        return frame.call(this, c, w, h, t, v);
      };
    });
    await p.tap('[data-flight=normal]');
    await p.tap('#stageGo');
    for (const [time, name] of [
      [3.5, 'flight'],
      [9, 'flow'],
      [20.85, 'portal'],
      [23.06, 'drone'],
      [26.8, 'sky'],
      [40, 'city'],
      [44.35, 'boss'],
      [58.4, 'final'],
    ]) {
      await p.waitForFunction(t => window.position >= t, time, { timeout: 35000 });
      if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE + '/' + name + '.jpg', quality: 94 });
    }
    await p.waitForSelector('.stageResult', { timeout: 35000 });
    const result = await p.evaluate(() => ({
      frames: window.framesSeen,
      record: JSON.parse(localStorage['stage.pilot.boss1.3.normal']),
      summary: document.querySelector('.stageResult').innerText,
    }));
    console.log(result);
    assert.ok(result.record.score > 0);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
