// End-to-end profile and ghost regression using real MP3 decoding with a stepped output clock.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
  try {
    const p = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
    const errors = [];
    p.on('pageerror', e => {
      errors.push(e.message);
      console.log(e.message);
    });
    const shot = name => process.env.CAPTURE && p.screenshot({ path: process.env.CAPTURE + '/' + name + '.png' });
    await p.addInitScript(() => {
      localStorage.riftGraphics = 'lite';
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.buffer.duration > 140) {
          window.beat = 0;
          Object.defineProperty(this.context, 'currentTime', { configurable: true, get: () => args[0] + beat });
          this.context.getOutputTimestamp = () => ({
            contextTime: this.context.currentTime,
            performanceTime: performance.now(),
          });
        }
        return start.apply(this, args);
      };
    });
    await p.goto(process.argv[2] || 'http://127.0.0.1:4198/');
    await p.waitForSelector('#start:enabled');
    await p.evaluate(async () => {
      const { Session } = await import('./orbs.js');
      const tick = Session.prototype.tick;
      Session.prototype.tick = function (...args) {
        window.run = this;
        return tick.apply(this, args);
      };
    });
    await p.tap('#start');
    await p.waitForSelector('#pause');
    const hitFirst = async () => {
      await p.evaluate(() => {
        window.beat = 2.2299;
      });
      await p.waitForFunction(() => parseFloat(document.getElementById('fill').style.width) > 1);
      await p.touchscreen.tap(111, 275);
      await p.waitForFunction(() => document.querySelector('#score').innerText !== '000 000');
    };
    await hitFirst();
    // Complete the chart in song-time order, including concurrent gestures.
    await p.evaluate(async () => {
      const { target, directionAngle } = await import('./orbs.js');
      const size = { width: innerWidth, height: innerHeight };
      const fps = 30;

      const actions = [];
      for (const n of run.notes) {
        if (n.done) continue;
        const point = t => target(size.width, size.height, n, t);
        const press = n.time - (n.kind === 'cut' ? 0.025 : 0);
        actions.push([
          press,
          () => {
            const { x, y, r } = point(n.time);
            run.press(n.side, press, n.side, x, y, r, size);
          },
        ]);
        if (n.kind === 'flow') {
          for (let t = n.time; t < n.end; t += 1 / fps) {
            const { x, y } = point(t);
            actions.push([t, () => run.move(n.side, t, x, y, 16)]);
          }
        }
        actions.push([
          n.end,
          () => {
            const { x, y } = point(n.end);
            if (n.kind === 'flow') run.move(n.side, n.end, x, y, 16);
            if (n.direction || n.finishDirection) {
              const a = directionAngle(n.direction || n.finishDirection);
              run.move(n.side, n.end, x + 40 * Math.cos(a), y + 40 * Math.sin(a), 16);
            }
            run.release(n.side, n.end);
          },
        ]);
      }
      actions.sort((a, b) => a[0] - b[0]);

      for (const [t, act] of actions) {
        window.beat = t;
        act();
        run.tick(t);
      }
      window.beat = 149;
    });
    await p.waitForSelector('#panel.result[open]');
    console.log(await p.innerText('#reward'));
    assert.match(await p.innerText('#reward'), /XP/);
    await shot('earn');
    await p.tap('#exit');
    await p.waitForSelector('#cover[data-rank]');
    await p.tap('#openProfile');
    await p.waitForSelector('#daily');
    await shot('profile');
    const skin = p.locator('#wardrobe button').nth(1);
    await skin.tap();
    assert.equal(await skin.getAttribute('aria-pressed'), 'true');
    await p.tap('#closeProfile');
    await p.tap('#start');
    await p.waitForSelector('#pause');
    await hitFirst();
    await p.waitForSelector('#ghost');
    console.log(await p.innerText('#ghost'));
    await shot('ghost');
    await p.tap('#pause');
    await p.tap('#exit');
    await p.tap('#openProfile');
    await p.tap('#daily');
    await p.waitForSelector('#pause');
    assert.deepEqual(errors, []);
    console.log('Progress, medal, skin, ghost and daily challenge OK');
  } finally {
    await browser.close();
  }
})();
