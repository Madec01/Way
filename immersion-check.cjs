const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  try {
    const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
    p.setDefaultTimeout(60000);
    const errors = [];
    p.on('pageerror', e => {
      errors.push(e.message);
      console.log(e.message);
    });
    await p.addInitScript(() => {
      localStorage.riftGraphics = 'lite';
    });
    await p.goto((process.argv[2] || 'http://127.0.0.1:4211/') + '#pilot');
    await p.waitForSelector('#stageGo');
    const shot = async n => {
      if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE + '/' + n + '.jpg', quality: 94 });
    };
    await p.selectOption('#motion50', '1');
    await shot('menu');
    await p.evaluate(async () => {
      const { Pilot } = await import('./pilot.js'),
        frame = Pilot.prototype.frame;
      Pilot.prototype.frame = function (...args) {
        window.run = this;
        window.rendered = args[3];
        return frame.apply(this, args);
      };
      const trigger = Pilot.prototype.trigger;
      window.calls = [];
      Pilot.prototype.trigger = function (...args) {
        const result = trigger.apply(this, args);
        calls.push([args, this.chart.events[this.index]?.time, result]);
        return result;
      };
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.buffer.duration > 140) {
          window.cue = 0;
          Object.defineProperty(this.context, 'currentTime', { configurable: true, get: () => args[0] + window.cue });
          this.context.getOutputTimestamp = () => ({
            contextTime: this.context.currentTime,
            performanceTime: performance.now(),
          });
        }
        return start.apply(this, args);
      };
    });
    await p.tap('#stageGo');
    await p.waitForSelector('#switchView');
    const step = async t => {
      await p.evaluate(t => {
        window.cue = t;
      }, t);
      await p.waitForFunction(t => Math.abs(window.rendered - t) < 0.03, t);
    };
    await step(5);
    await shot('canopy');
    await p.tap('#switchView');
    assert.equal(await p.evaluate(() => run.cockpit), false);
    await step(12.1);
    await shot('chase');
    await p.tap('#switchView');
    await step(17.94);
    await shot('roll');
    await step(22.49);
    await p.dispatchEvent('#cannon', 'pointerdown', { pointerId: 5 });
    await p.dispatchEvent('#cannon', 'pointerup', { pointerId: 5 });
    console.log(await p.evaluate(() => calls));
    assert.ok(await p.evaluate(() => [...run.shots.keys()].some(e => e.weapon === 'wave')));
    await step(32.614);
    await shot('train');
    await step(39.537);
    await shot('fire');
    await p.dispatchEvent('#cannon', 'pointerdown', { pointerId: 6 });
    await step(39.72);
    assert.ok(await p.evaluate(() => run.weaponDown));
    await step(39.9);
    await p.dispatchEvent('#cannon', 'pointerup', { pointerId: 6 });
    await step(43.11);
    await shot('combat');
    await step(49.2);
    await shot('loop');
    await p.tap('#stagePause');
    await p.tap('#stageExit');
    await p.tap('#pilot');
    await p.waitForSelector('#freeFly');
    await p.tap('#freeFly');
    await p.waitForSelector('#switchView');
    await step(38);
    assert.equal(await p.evaluate(() => run.chart.events.length), 0);
    await p.tap('#stagePause');
    await p.tap('#stageExit');
    assert.deepEqual(errors, []);
    console.log('Cockpit, chase, controls, wave, beam, 360°, free flight OK');
  } finally {
    await b.close();
  }
})();
