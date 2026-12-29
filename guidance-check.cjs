const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
  try {
    const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
    const errors = [];
    p.on('pageerror', e => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.on('console', e => {
      if (e.text().includes('allégé')) console.log(e.text());
    });
    await p.addInitScript(() => {
      window.beat = 0;
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.buffer.duration > 140 && args.length === 2) {
          Object.defineProperty(this.context, 'currentTime', {
            configurable: true,
            get: () => args[0] + beat - (args[1] || 0),
          });
          this.context.getOutputTimestamp = () => ({
            contextTime: this.context.currentTime,
            performanceTime: performance.now(),
          });
        }
        return start.apply(this, args);
      };
      const proto = CanvasRenderingContext2D.prototype;
      window.badges = 0;
      const fill = proto.fillText;
      proto.fillText = function (text, ...args) {
        if (this.canvas.id === 'field' && /^[12]/.test(text)) window.badges++;
        return fill.call(this, text, ...args);
      };
    });
    await p.goto(process.argv[2] || 'http://127.0.0.1:4189/');
    await p.waitForSelector('#start:enabled');
    assert.equal(await p.inputValue('#guidance'), 'numbers');
    await p.tap('#start');
    await p.waitForSelector('#pause');
    await p.evaluate(() => (window.beat = 23.37));
    for (const mode of ['numbers', 'rings', 'pulse']) {
      if (mode !== 'numbers') {
        await p.selectOption('#pauseGuide', mode);
        await p.tap('#resume');
      }
      await p.waitForSelector('#countdown', { state: 'hidden', timeout: 6000 });
      await p.evaluate(() => (window.badges = 0));
      await p.evaluate(
        () =>
          new Promise(resolve =>
            requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
          )
      );
      assert.equal(await p.evaluate(() => window.badges > 0), mode === 'numbers');
      if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE + '/' + mode + '.jpg' });
      console.log(mode, 'ok');
      await p.tap('#pause');
    }
    await p.tap('#exit');
    await p.reload();
    await p.waitForSelector('#start:enabled');
    assert.equal(await p.inputValue('#guidance'), 'pulse');
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
