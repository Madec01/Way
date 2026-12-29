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
      const edges = new Map(),
        connect = AudioNode.prototype.connect,
        start = AudioBufferSourceNode.prototype.start;
      AudioNode.prototype.connect = function (node, ...args) {
        if (!edges.has(this)) edges.set(this, []);
        edges.get(this).push(node);
        return connect.call(this, node, ...args);
      };
      window.direct = [];
      window.beat = 2.2299;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.buffer.duration > 140 && args.length === 2) {
          const out = edges.get(this);
          direct.push(
            out.length === 1 &&
              out[0] instanceof GainNode &&
              edges.get(out[0]).length === 1 &&
              edges.get(out[0])[0] === this.context.destination
          );
          Object.defineProperty(this.context, 'currentTime', { configurable: true, get: () => args[0] + beat });
          this.context.getOutputTimestamp = () => ({ contextTime: this.context.currentTime, performanceTime: performance.now() });
        }
        return start.apply(this, args);
      };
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
    await p.waitForSelector('#zen:enabled');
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
    await p.tap('#zen');
    await p.waitForSelector('#pause');
    await p.waitForFunction(() => window.calls > 0);
    const cdp = await p.context().newCDPSession(p);
    const touch = (type, ...points) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id: id + 1 })) });
    const seek = async t => {
      await p.evaluate(t => (window.beat = t), t);
      await p.waitForTimeout(360);
    };
    assert.ok(await p.isHidden('#score'));
    await shot('zen');
    await p.touchscreen.tap(105, 275);
    await seek(151);
    await p.waitForSelector('#panel[open]');
    assert.ok(await p.isHidden('#report'));
    await p.tap('#exit');
    await seek(4.4599);
    await p.tap('#start');
    await p.waitForSelector('#pause');
    await shot('quad');
    await touch('touchStart', [551, 239]);
    await p.waitForFunction(() => document.querySelector('#combo').textContent === '1 ×');
    await seek(5.5637);
    await touch('touchMove', [739, 275]);
    await p.waitForFunction(() => document.querySelector('#combo').textContent === '2 ×', null, { timeout: 3500 });
    await touch('touchEnd');
    await p.tap('#pause');
    await p.waitForSelector('#mixControls');
    assert.ok(await p.isHidden('#audioEffects'));
    await shot('mix');
    assert.deepEqual(await p.evaluate(() => direct), [true, true]);
    await p.tap('#exit');
    await p.waitForSelector('#zen:enabled');
    const idle = await p.evaluate(() => calls);
    await p.waitForTimeout(600);
    assert.equal(await p.evaluate(() => calls), idle);
    await p.tap('#free');
    await p.waitForSelector('#pause');
    await touch('touchStart', [370, 150], [474, 150]);
    await touch('touchMove', [170, 190], [674, 190]);
    await shot('free');
    assert.ok(await p.evaluate(() => params.some(n => n < -0.3)));
    assert.deepEqual(await p.evaluate(() => direct), [true, true, false]);
    await touch('touchEnd');
    await p.tap('#pause');
    await p.waitForSelector('#audioEffects');
    await p.tap('#exit');
    assert.deepEqual(errors, []);
    console.log('Zen, Quad slide, clean audio and Freestyle OK');
  } finally {
    await b.close();
  }
})();
