const { chromium } = require('playwright');
(async () => {
  const dir = process.env.CAPTURE || '/tmp',
    errors = [];
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    p.on('pageerror', e => {
      errors.push(e.message);
      console.error(e.stack);
    });
    p.on('console', m => {
      if (m.type() === 'error') console.log(m.text().slice(0, 200));
    });
    await p.addInitScript(() => (localStorage.riftGraphics = 'lite'));
    await p.goto((process.argv[2] || 'http://localhost:4211/') + '#chrono');
    await p.waitForSelector('#stageGo', { timeout: 45000 });
    await p.screenshot({ path: dir + '/menu.jpg' });
    await p.evaluate(async () => {
      const { Run } = await import('./chrono/run.js');
      const frame = Run.prototype.frame;
      Run.prototype.frame = function (...xs) {
        window.g = this;
        return frame.apply(this, xs);
      };
      const head = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'currentTime').get;
      Object.defineProperty(AudioContext.prototype, 'currentTime', {
        get() {
          return window.epoch && window.step != null ? epoch + step : head.call(this);
        },
      });
      window.step = 0;
      const orig = AudioContext.prototype.getOutputTimestamp;
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (when, from, ...args) {
        if (this.buffer.duration > 140) window.epoch = when - from;
        return start.call(this, when, from, ...args);
      };
      AudioContext.prototype.getOutputTimestamp = function () {
        return window.epoch && window.step != null
          ? { contextTime: epoch + step, performanceTime: performance.now() }
          : orig.call(this);
      };
    });
    await p.tap('#stageGo');
    await p.waitForFunction(() => window.g, null, { timeout: 15000 });
    await p.evaluate(() => {
      window.playTo = to => {
        const touch = (type, id, x, y) =>
          document.querySelector('#surface').dispatchEvent(
            new PointerEvent('pointer' + type, {
              pointerId: id,
              clientX: x * innerWidth,
              clientY: y * innerHeight,
              bubbles: true,
            })
          );
        for (const n of g.notes) {
          if (n.hold && step < n.time + n.hold && to >= n.time + n.hold && n.started != null) {
            window.step = n.time + n.hold;
            touch('up', 5, 0.23, 0.73);
          }
          if (n.time <= step || n.time > to) continue;
          window.step = n.time;
          const x = n.kind === 'jump' || n.kind === 'slide' ? 0.23 : 0.77;
          touch('down', 5, x, 0.73);
          if (n.kind === 'slide') touch('move', 5, x, 0.88);
          if (n.kind === 'dash') touch('move', 5, 0.91, 0.73);
          if (n.kind === 'rift') {
            touch('down', 6, 0.23, 0.73);
            touch('up', 6, 0.23, 0.73);
          }
          if (!n.hold) touch('up', 5, x, 0.73);
        }
        window.step = to;
      };
    });
    for (const t of [1.62, 2.52, 5.51, 6, 14, 17.6, 22.64, 24, 30.1]) {
      await p.evaluate(t => playTo(t), t);
      await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
      await p.screenshot({ path: dir + '/c' + t + '.jpg' });
      console.log(t, await p.evaluate(() => [g.hits, g.combo]));
      if (t === 6) {
        await p.tap('#stagePause');
        await p.tap('#stageResume');
      }
    }
    console.log(await p.innerText('#stageCard'));
    if (errors.length || !(await p.evaluate(() => g.hits === g.notes.length))) throw Error('Chronofall');
  } finally {
    await browser.close();
  }
})();
