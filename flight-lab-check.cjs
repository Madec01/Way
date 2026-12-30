const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.addInitScript(() => (localStorage.riftGraphics = 'lite'));
    await p.goto((process.argv[2] || 'http://localhost:4211/') + '#flight');
    await p.waitForSelector('#flightProfile');
    await p.selectOption('#flightLab', 'drop');
    await p.screenshot({ path: '/tmp/menu60.jpg' });
    await p.evaluate(async () => {
      const { RhythmFlight } = await import('./rhythm-flight.js');
      const frame = RhythmFlight.prototype.frame;
      RhythmFlight.prototype.frame = function (t) {
        window.player = this;
        window.s = t;
        return frame.call(this, t);
      };
      const head = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'currentTime').get;
      Object.defineProperty(AudioContext.prototype, 'currentTime', {
        get() {
          return head.call(this) + (window.skip || 0);
        },
      });
      AudioContext.prototype.getOutputTimestamp = function () {
        return { contextTime: this.currentTime, performanceTime: performance.now() };
      };
    });
    for (const [i, profile] of ['arcade', 'direct', 'assisted', 'free'].entries()) {
      if (i === 3) {
        await p.tap('#stageAgain');
        await p.waitForSelector('#flightProfile');
        assert.equal(await p.inputValue('#flightProfile'), 'assisted');
        await p.setViewportSize({ width: 390, height: 844 });
        await p.selectOption('#flightLab', 'free');
        await p.screenshot({ path: '/tmp/portrait60.jpg' });
      }
      await p.tap(i === 0 || i === 3 ? '#stageGo' : '[data-try=' + profile + ']');
      await p.waitForFunction(() => window.player && window.s >= 15 && window.s < 32);
      const state = await p.evaluate(() => [
        player.settings.profile,
        player.start,
        player.end,
        player.chart.gates.length,
        player.settings.free,
        player.figures.length,
      ]);
      console.log(profile, state);
      assert.equal(state[0], i === 3 ? 'assisted' : profile);
      assert.equal(state[1], 15);
      assert.equal(state[2], 35);
      if (i === 3) assert.equal(state[3], 0);
      if (i === 0 || i === 3) {
        const start = await p.evaluate(() => {
          const surface = document.querySelector('#surface');
          const fire = (type, x) =>
            surface.dispatchEvent(
              new PointerEvent('pointer' + type, {
                clientX: x,
                clientY: innerHeight * 0.72,
                pointerId: 7,
                pointerType: 'touch',
                bubbles: true,
              })
            );
          const x = innerWidth * 0.7;
          fire('down', x);
          fire('move', x + 23);
          return player.vx;
        });
        await p.waitForFunction(x => player.vx > x + 0.2, start);
        await p.evaluate(() =>
          document.querySelector('#surface').dispatchEvent(new PointerEvent('pointerup', { pointerId: 7 }))
        );
        assert.equal(await p.evaluate(() => player.pointer), null);
      }
      await p.evaluate(() => {
        window.skip = (window.skip || 0) + 21;
      });
      await p.waitForSelector('[data-try]');
      if (i === 2) await p.screenshot({ path: '/tmp/results60.jpg' });
    }
    assert.equal(await p.evaluate(() => localStorage['stage.flight.boss1.v2.normal']), undefined);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
