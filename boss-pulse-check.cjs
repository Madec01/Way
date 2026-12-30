// Feed two independent pointer streams to the canvas under a stepped Web Audio clock.
const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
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
      window.shaders = [];
      const proto = WebGL2RenderingContext.prototype,
        compile = proto.compileShader;
      proto.compileShader = function (shader) {
        compile.call(this, shader);
        shaders.push(this.getShaderParameter(shader, this.COMPILE_STATUS) ? 'ok' : this.getShaderInfoLog(shader));
      };
      const play = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.buffer.duration > 140) {
          window.clockStep = 0;
          Object.defineProperty(this.context, 'currentTime', { configurable: true, get: () => args[0] + clockStep });
          this.context.getOutputTimestamp = () => ({
            contextTime: this.context.currentTime,
            performanceTime: performance.now(),
          });
        }
        return play.apply(this, args);
      };
    });
    await p.goto((process.argv[2] || 'http://127.0.0.1:4211/') + '#boss1');
    await p.waitForSelector('#start:enabled');
    const shot = async n => {
      if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE + '/' + n + '.png' });
    };
    await shot('menu');
    await p.evaluate(async () => {
      const { Session, target } = await import('./orbs.js');
      const orig = Session.prototype.tick;
      Session.prototype.tick = function (...args) {
        window.run = this;
        return orig.apply(this, args);
      };
      window.touch = (n, time, type) => {
        window.clockStep = time;
        const { x, y } = target(innerWidth, innerHeight, n, time);
        document.getElementById('field').dispatchEvent(
          new PointerEvent('pointer' + type, {
            clientX: x,
            clientY: y,
            button: 0,
            pointerId: n.side + 2,
            pointerType: 'touch',
            bubbles: true,
          })
        );
      };
    });
    await p.tap('#options');
    await p.tap('#bossSettings summary');
    await p.selectOption('#thumbSpan', 'short');
    await p.selectOption('#cityGain', 'full');
    await shot('reglages');
    await p.tap('#done');
    await p.selectOption('#hand', 'quad');
    await p.tap('#start');
    await p.waitForFunction(() => window.run?.notes.length > 0);
    await p.evaluate(() => {
      window.clockStep = run.notes.find(n => n.thumb).time - 0.25;
    });
    await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    const result = await p.evaluate(() => {
      const n = (window.ribbon = run.notes.find(n => n.thumb));
      touch(n, n.time, 'down');
      for (let t = n.time + 0.02; t < n.time + 0.6; t += 0.02) touch(n, t, 'move');
      touch(n, n.time + 0.6, 'cancel');
      touch(n, n.time + 0.74, 'down');
      return [n.thumb, n.recovered];
    });
    assert.deepEqual(result, [0.63, true]);
    await p.waitForTimeout(600);
    await shot('reprise');
    const shaders = await p.evaluate(() => window.shaders);
    console.log(shaders);
    assert.ok(shaders.length >= 6 && shaders.every(v => v === 'ok'));
    await p.evaluate(() => {
      const n = ribbon;
      for (let t = n.time + 0.76; t < n.end; t += 0.02) touch(n, t, 'move');
      touch(n, n.end, 'up');
      window.clockStep += 0.35;
    });
    await p.waitForTimeout(400);
    await shot('onde');
    assert.equal(await p.evaluate(() => ribbon.reason), 'hit');
    await p.tap('#pause');
    await p.tap('#exit');
    await p.waitForSelector('#start:enabled');
    await p.selectOption('#song', 'boss3');
    await p.waitForFunction(() => document.querySelector('#bossSettings').hidden);
    assert.deepEqual(errors, []);
    console.log('Boss 1, WebGL, recontact, other song OK');
  } finally {
    await b.close();
  }
})();
