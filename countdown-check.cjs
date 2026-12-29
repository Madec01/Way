const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
  try {
    const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.addInitScript(() => {
      // Keep the actual audio source, currentTime, scheduling and animation frames.
      // Only the device output report is faulty on the second run.
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.buffer.duration > 140 && args.length === 2) {
          window.started = args[0];
          window.playback = this.context;
          if (window.stall) {
            const frozen = this.context.currentTime;
            this.context.getOutputTimestamp = () => ({ contextTime: frozen, performanceTime: performance.now() });
          }
        }
        return start.apply(this, args);
      };
    });
    await p.goto(process.argv[2] || 'http://127.0.0.1:4188/');
    await p.waitForSelector('#start:enabled');
    for (const stall of [false, true]) {
      await p.evaluate(value => (window.stall = value), stall);
      await p.tap('#start');
      await p.waitForSelector('#countdown', { state: 'visible', timeout: 5000 });
      await p.waitForFunction(
        () => {
          const count = document.querySelector('#countdown');
          return count.hidden && !count.textContent && parseFloat(document.querySelector('#fill').style.width) > 0;
        },
        null,
        { timeout: 5500 }
      );
      await p.waitForFunction(() => playback.currentTime >= started + 2.12);
      await p.touchscreen.tap(105, 275);
      await p.waitForFunction(() => parseInt(document.querySelector('#score').textContent.replace(/\s/g, '')) > 0, null, {
        timeout: 3000,
      });
      console.log(stall ? 'Frozen timestamp' : 'Native clock', await p.innerText('#score'));
      await p.tap('#pause');
      await p.tap('#resume');
      await p.waitForSelector('#pause');
      await p.waitForFunction(() => parseFloat(document.querySelector('#fill').style.width) > 2.1, null, { timeout: 7000 });
      assert.ok(await p.isHidden('#countdown'));
      await p.tap('#pause');
      await p.tap('#exit');
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
