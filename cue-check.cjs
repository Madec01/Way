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
    await p.addInitScript(() => {
      if (location.search.includes('lite')) localStorage.riftGraphics = 'lite';
      const start = AudioBufferSourceNode.prototype.start;
      window.beat = 1.72;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.buffer.duration > 140) {
          Object.defineProperty(this.context, 'currentTime', { configurable: true, get: () => args[0] + beat });
          this.context.getOutputTimestamp = () => ({ contextTime: this.context.currentTime, performanceTime: performance.now() });
        }
        return start.apply(this, args);
      };
      const update = WebGL2RenderingContext.prototype.uniform2f;
      window.roll = 0;
      WebGL2RenderingContext.prototype.uniform2f = function (loc, x, y) {
        if (Math.abs(x) < 2) window.roll = x;
        return update.apply(this, arguments);
      };
    });
    await p.goto(process.argv[2] || 'http://localhost:4151/');
    await p.waitForSelector('#start:enabled');
    await p.selectOption('#hand', '0');
    await p.tap('#start');
    await p.waitForSelector('#pause');
    const shot = async (name, t) => {
      await p.evaluate(t => {
        window.beat = t;
      }, t);
      await p.waitForTimeout(380);
      if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE + '/' + name + '.png' });
    };
    await shot('approche', 1.72);
    await shot('impact', 2.2299);
    const cdp = await p.context().newCDPSession(p);
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y, id: 1 }] : [] });
    await touch('touchStart', 169, 269);
    await p.waitForFunction(() => parseInt(document.querySelector('#score').textContent.replace(/\s/g, '')) > 0);
    const score = await p.innerText('#score');
    await touch('touchMove', 236, 269);
    await touch('touchMove', 220, 319);
    await touch('touchMove', 169, 337);
    await shot('spin', 2.74);
    const roll = await p.evaluate(() => window.roll);
    console.log('score', score, 'roll', roll);
    if (!p.url().includes('lite')) assert.equal(roll,0);
    await touch('touchEnd');
    await shot('release', 3.3);
    assert.equal(await p.innerText('#score'), score);
    await p.tap('#pause');
    await p.tap('#exit');
    assert.deepEqual(errors, []);
    console.log('Cue + spin OK');
  } finally {
    await b.close();
  }
})();
