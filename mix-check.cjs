// Run on a clean mobile viewport. Wait for the first real Fusion transition,
// then seek the reported output clock to verify every subsequent world.
const shot = (p, name) =>
  process.env.CAPTURE ? p.screenshot({ path: process.env.CAPTURE + '/' + name + '.png' }) : Promise.resolve();
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  try {
    const p = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
    const errors = [];
    p.on('pageerror', e => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.on('console', e => {
      if (e.text().includes('RIFT')) console.log(e.text().slice(0, 200));
    });
    await p.addInitScript(() => {
      const orig = AudioBufferSourceNode.prototype.start;
      window.starts = [];
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.buffer.duration > 140 && args.length === 3) {
          if (!window.starts.length) {
            window.ctx = this.context;
            window.origin = args[0];
          }

          window.starts.push(args);
        }
        return orig.apply(this, args);
      };
    });
    await p.goto(process.argv[2] || 'http://127.0.0.1:4197/');
    await p.waitForSelector('#openMix:enabled');
    await shot(p, 'menu');
    for (const mode of ['fusion', 'voyage']) {
      await p.tap('#openMix');
      await p.selectOption('#lineup label:nth-child(2) select', 'boss1');
      assert.ok(await p.isDisabled('#launchSet'));
      await p.selectOption('#lineup label:nth-child(2) select', 'mywork');
      await p.tap('[data-set=' + mode + ']');
      await shot(p, mode);
      await p.evaluate(() => (window.starts = []));
      await p.tap('#launchSet');
      await p.waitForFunction(() => window.starts.length >= 3, null, { timeout: 45000 });
      assert.equal(await p.evaluate(() => starts.length), mode === 'fusion' ? 9 : 3);
      const total = await p.evaluate(() => starts.at(-1)[0] + starts.at(-1)[2] - origin);
      if (mode === 'fusion') {
        await p.waitForFunction(() => ctx.currentTime >= starts[1][0] + 0.26);
        await shot(p, 'gate');
        await p.tap('#pause');
        await p.tap('#resume');
        await p.waitForSelector('#pause');
        await p.evaluate(() => {
          const replay = starts.at(-1),
            last = starts[8];
          const delta = replay[0] - last[0];
          origin += delta;
          starts.slice(0, 9).forEach(s => (s[0] += delta));
        });
      }
      await p.evaluate(() => {
        window.jump = 0;
        Object.defineProperty(ctx, 'currentTime', { configurable: true, get: () => origin + jump });
        ctx.getOutputTimestamp = () => ({ contextTime: ctx.currentTime, performanceTime: performance.now() });
      });
      for (let i = 1; i < (mode === 'fusion' ? 9 : 3); i++) {
        await p.evaluate(i => (window.jump = starts[i][0] - origin + 2.5), i);
        await p.waitForFunction(i => document.querySelector('#district').textContent.startsWith('0' + (i + 1)), i, {
          timeout: 5000,
        });
      }
      await p.evaluate(t => (window.jump = t + 0.2), total);
      await p.waitForSelector('#panel.result[open]', { timeout: 5000 });
      assert.match(await p.innerText('#title'), new RegExp(mode + ' · résultat', 'i'));
      console.log(mode, Math.round(total), 's, portals and results OK');
      await p.tap('#exit');
      await p.evaluate(() => {
        delete ctx.currentTime;
        delete ctx.getOutputTimestamp;
      });
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
