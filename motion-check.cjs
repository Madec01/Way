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
        if (this.buffer.duration > 140) {
          Object.defineProperty(this.context, 'currentTime', { configurable: true, get: () => args[0] + beat });
          this.context.getOutputTimestamp = () => ({ contextTime: this.context.currentTime, performanceTime: performance.now() });
        }
        return start.apply(this, args);
      };
      const names = new WeakMap(),
        gl = WebGL2RenderingContext.prototype,
        loc = gl.getUniformLocation,
        set = gl.uniform2f;
      gl.getUniformLocation = function (program, key) {
        const u = loc.apply(this, arguments);
        if (u) names.set(u, key);
        return u;
      };
      gl.uniform2f = function (u, x, y) {
        if (names.get(u) === 'camera') window.camera = { x, y, t: beat };
        return set.apply(this, arguments);
      };
    });
    await p.goto(process.argv[2] || 'http://localhost:4152/');
    await p.waitForSelector('#start:enabled');
    await p.selectOption('#hand', '1');
    await p.tap('#start');
    await p.waitForSelector('#pause');
    const shot = async (name, t) => {
      await p.evaluate(t => {
        window.beat = t;
      }, t);
      await p.waitForFunction(t => window.camera?.t === t, t);
      const v = await p.evaluate(() => camera.x);
      console.log(name, v);
      if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE + '/' + name + '.png' });
      return v;
    };
    assert.equal(await p.inputValue('#autoMotion'), 'immersive');
    assert.equal(await p.inputValue('#pauseMotion'), 'immersive');
    const a = await shot('virage', 2.2);
    const d = await shot('ouverture', 4.45);
    const c = await shot('torsion', 6.3);
    const r = await shot('rotation', 24.45);
    const inv = await shot('inversion', 25.4);
    const end = await shot('retour', 29.5);
    assert.ok(a > 0.15 && c < -0.1 && r > 1 && inv > 2.5 && Math.abs(Math.sin(end)) < 0.6);
    await p.tap('#pause');
    await p.selectOption('#pauseMotion', 'stable');
    await p.tap('#again');
    await p.waitForSelector('#pause');
    assert.equal(await shot('stable', 24.45), 0);
    await p.tap('#pause');
    await p.tap('#exit');
    await p.reload();
    await p.waitForSelector('#start:enabled');
    assert.equal(await p.inputValue('#autoMotion'), 'stable');
    await p.tap('#options');
    await p.selectOption('#autoMotion', 'off');
    await p.tap('#done');
    await p.tap('#start');
    await p.waitForSelector('#pause');
    assert.equal(await shot('off', 2.25), 0);
    assert.deepEqual(errors, []);
    console.log('Motion OK');
  } finally {
    await b.close();
  }
})();
