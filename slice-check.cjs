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
      window.beat = 0;
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.buffer.duration > 140) {
          Object.defineProperty(this.context, 'currentTime', { configurable: true, get: () => args[0] + beat });
          this.context.getOutputTimestamp = () => ({
            contextTime: this.context.currentTime,
            performanceTime: performance.now(),
          });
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
    await p.goto(process.argv[2] || 'http://127.0.0.1:4194/');
    await p.waitForSelector('#start:enabled');
    await p.tap('[data-mode=rift]');
    await p.waitForSelector('#start:enabled');
    await p.uncheck('#solo');
    assert.equal(await p.textContent('#amount'), '403 gestes');
    await p.evaluate(async () => {
      // Exercise the real two-pointer route. Neither the raw movement nor
      // its judgement should add any angular or vertical camera impulse.
      const { Fusion } = await import('./resonance.js');
      const apply = Fusion.prototype.apply;
      window.impulses = [];
      Fusion.prototype.apply = function (raw, now) {
        const { turn, lift, pan } = apply.call(this, raw, now);
        impulses.push([turn, lift, pan]);
        return raw;
      };
      window.beat = 30.51;
    });
    await p.tap('#start');
    await p.waitForFunction(() => window.camera?.t === 30.51);
    const fingers = (type, offset) =>
      p.evaluate(
        ([type, offset]) => {
          for (const side of [-1, 1]) {
            document.querySelector('#field').dispatchEvent(
              new PointerEvent(type, {
                bubbles: true,
                pointerType: 'touch',
                pointerId: side + 2,
                clientX: 422 + side * (129 + offset),
                clientY: 239 - offset,
              })
            );
          }
        },
        [type, offset]
      );
    await fingers('pointerdown', 0);
    await p.evaluate(() => (window.beat = 30.54));
    await fingers('pointermove', 44);
    await p.waitForFunction(() => document.querySelector('#combo').textContent === '2 ×', null, { timeout: 4000 });
    await p.evaluate(() => (window.beat = 30.621));
    await p.waitForFunction(() => window.camera?.t === 30.621);
    if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE + '/double.png' });
    await fingers('pointerup', 44);
    await p.evaluate(() => (window.beat = 30.75));
    await p.waitForFunction(() => window.camera?.t === 30.75);
    assert.ok(await p.evaluate(() => impulses.length >= 3 && impulses.flat().every(x => x === 0)));
    await p.tap('#pause');
    await p.tap('#exit');
    await p.tap('#openStudio');
    await p.waitForSelector('#studio[open]');
    assert.equal(await p.inputValue('#studioLevel'), 'rift');
    assert.deepEqual(errors, []);
    console.log('RIFT · Double Slice, camera, Atelier OK');
  } finally {
    await b.close();
  }
})();
