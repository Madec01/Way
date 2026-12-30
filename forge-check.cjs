const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage({
      viewport: { width: 844, height: 390 },
      isMobile: true,
      hasTouch: true,
      acceptDownloads: true,
    });
    p.on('pageerror', console.error);
    p.on('dialog', async d => {
      console.log(d.message());
      await d.dismiss();
    });
    await p.addInitScript(() => (localStorage.riftGraphics = 'lite'));
    await p.goto((process.argv[2] || 'http://localhost:4211/') + '#forge');
    await p.waitForSelector('#fgcast');
    await p.screenshot({ path: '/tmp/forgeMenu.jpg' });
    await p.evaluate(async () => {
      const { Casting } = await import('./forge/score.js');
      const original = Casting.prototype.update;
      Casting.prototype.update = function (t) {
        window.player = this;
        return original.call(this, t);
      };
      const head = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'currentTime').get;
      Object.defineProperty(AudioContext.prototype, 'currentTime', {
        get() {
          return window.epoch != null ? epoch + step : head.call(this);
        },
      });
      AudioContext.prototype.getOutputTimestamp = function () {
        return { contextTime: this.currentTime, performanceTime: performance.now() };
      };
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (when, from, ...args) {
        if (this.buffer.duration > 145) {
          window.epoch = when - from;
          window.step = from;
        }
        return start.call(this, when, from, ...args);
      };
      window.playTo = to => {
        const shoot = (type, x = 0.45, y = 0.62) =>
          document
            .querySelector('#foundry canvas')
            .dispatchEvent(
              new PointerEvent('pointer' + type, {
                pointerId: 6,
                clientX: x * innerWidth,
                clientY: y * innerHeight,
                bubbles: true,
              })
            );
        for (const n of player.notes) {
          if (n.time > step && n.time <= to) {
            window.step = n.time;
            shoot('down');
            if (n.kind === 'turn') shoot('move', 0.45 + 0.12 * n.dir);
            if (n.kind === 'open') shoot('move', 0.45, 0.32);
            if (n.kind !== 'weld') shoot('up');
          }
          if (n.kind === 'weld' && n.end > step && n.end <= to) {
            window.step = n.end;
            shoot('up');
          }
        }
        window.step = to;
      };
    });
    await p.tap('#fgcast');
    await p.waitForFunction(() => window.player);
    for (const t of [3.7, 10, 22.64, 34.4, 65, 84.8, 100.3, 124, 145, 148]) {
      await p.evaluate(t => playTo(t), t);
      await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
      if (t === 34.4 || t === 84.8)
        await p.evaluate(() => {
          const canvas = document.querySelector('#foundry canvas');
          for (const [type, clientX] of [
            ['down', 410],
            ['move', 550],
            ['up', 560],
          ])
            canvas.dispatchEvent(new PointerEvent('pointer' + type, { clientX, clientY: 205, pointerId: 10 }));
        });
      if (t === 10) {
        await p.tap('#fgfreeze');
        await p.tap('#fgresume');
      }
      await p.screenshot({ path: '/tmp/fg' + t + '.jpg' });
      console.log(t, await p.evaluate(() => player.notes.filter(n => n.quality === 2).length));
    }
    await p.tap('#fgsee');
    await p.tap('#fgphoto');
    const work = await p.evaluate(() => JSON.parse(localStorage['rift.titan.1'])[0]);
    console.log(work.prefs, work.grades.length);
    assert(work.grades.every(g => g === 2));
    assert.deepEqual(work.prefs, { metal: 1, gem: 1 });
    await p.setViewportSize({ width: 390, height: 844 });
    await p.screenshot({ path: '/tmp/fgGallery.jpg' });
    await p.tap('#fglisten');
    await p.waitForSelector('#fgfreeze');
    await p.evaluate(() => (window.step = 148));
    await p.waitForSelector('#fgworks');
    await p.tap('#fgreturn');
    await p.tap('#fgcast');
    await p.waitForSelector('#fgfreeze');
    await p.evaluate(() => (window.step = 148));
    await p.tap('#fgsee');
    await p.tap('#fgcompare');
    await p.waitForSelector('#fgcompare:has-text("Solo")');
    await p.screenshot({ path: '/tmp/fgCompare.jpg' });
    await p.tap('#fgreturn');
    await p.tap('#fgback');
    await p.screenshot({ path: '/tmp/fgHome.jpg' });
  } finally {
    await b.close();
  }
})();
