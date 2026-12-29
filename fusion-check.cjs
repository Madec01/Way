const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 }, hasTouch: true, isMobile: true });
    const errors = [];
    p.on('pageerror', e => {
      errors.push(e.message);
      console.log(e.message);
    });
    const shot = async n => {
      await p.waitForTimeout(550);
      if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE + '/' + n + '.png' });
    };
    await p.addInitScript(() => {
      window.calls = 0;
      const proto = WebGL2RenderingContext.prototype,
        draw = proto.drawArrays;
      proto.drawArrays = function (...args) {
        window.calls++;
        return draw.apply(this, args);
      };
      const set = AudioParam.prototype.setTargetAtTime;
      window.params = [];
      AudioParam.prototype.setTargetAtTime = function (...args) {
        window.params.push(args[0]);
        return set.apply(this, args);
      };
    });
    await p.goto(process.argv[2] || 'http://localhost:4149/');
    await p.waitForSelector('#fusion:enabled');
    await p.waitForTimeout(3350);
    assert.equal(await p.evaluate(() => calls), 0);
    console.log('Idle WebGL calls: 0');
    await p.setViewportSize({ width: 360, height: 780 });
    await shot('phone');
    await p.setViewportSize({ width: 844, height: 390 });
    await shot('menu');
    await p.tap('#sound');
    await p.waitForSelector('#wavelet i');
    await p.waitForTimeout(500);
    assert.equal(await p.evaluate(() => calls), 0);
    await p.tap('#fusion');
    await p.waitForSelector('#pause');
    await p.waitForFunction(() => window.calls > 0);
    const cdp = await p.context().newCDPSession(p);
    const touch = (type, ...points) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id: id + 1 })) });
    await touch('touchStart', [370, 150], [474, 150]);
    await touch('touchMove', [170, 190], [674, 190]);
    await shot('fusion');
    assert.ok(await p.evaluate(() => params.some(n => n < -0.3)));
    await touch('touchEnd');
    await p.tap('#pause');
    await p.waitForSelector('#mixControls');
    await shot('mix');
    await p.tap('#resume');
    await p.waitForSelector('#pause');
    await p.tap('#pause');
    await p.tap('#exit');
    await p.waitForSelector('#fusion:enabled');
    const idle = await p.evaluate(() => calls);
    await p.waitForTimeout(600);
    assert.equal(await p.evaluate(() => calls), idle);
    await p.tap('#start');
    await p.waitForSelector('#pause');
    await p.tap('#pause');
    assert.ok(await p.isHidden('#mixControls'));
    await p.tap('#exit');
    assert.deepEqual(errors, []);
    console.log('Fusion OK');
  } finally {
    await b.close();
  }
})();
