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
    await p.goto((process.argv[2] || 'http://localhost:4211/') + '#flight');
    await p.waitForSelector('#stageGo', { timeout: 45000 });
    await p.screenshot({ path: dir + '/menu.jpg' });
    await p.evaluate(async () => {
      const { RhythmFlight } = await import('./rhythm-flight.js');
      const frame = RhythmFlight.prototype.frame;
      RhythmFlight.prototype.frame = function (...xs) {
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
    await p.selectOption('#flightProfile', 'direct');
    await p.tap('#stageGo');
    await p.waitForSelector('#stagePause');
    await p.waitForFunction(() => window.g, null, { timeout: 25000 });
    await p.evaluate(async () => {
      const { samplePath } = await import('./flight-path.js');
      window.playTo = to => {
        const start = samplePath(g.chart.path, 0);
        const fire = type => {
          const pos = samplePath(g.chart.path, step);
          const k = (0.206 * Math.min(innerWidth, innerHeight)) / g.settings.sensitivity;
          document.querySelector('#surface').dispatchEvent(
            new PointerEvent('pointer' + type, {
              clientX: innerWidth * 0.69 + k * (pos.x - start.x),
              clientY: innerHeight * 0.72 + k * (pos.y - start.y),
              pointerId: 5,
              pointerType: 'touch',
              bubbles: true,
            })
          );
        };
        if (g.pointer == null) fire('down');
        while (step < to) {
          window.step = Math.min(to, step + 1 / 60);
          fire('move');
          if (g.figures.some(q => !q.played && step >= q.time && step - q.time < 0.02)) {
            for (const type of ['down', 'up'])
              document.querySelector('#surface').dispatchEvent(
                new PointerEvent('pointer' + type, {
                  clientX: 75,
                  clientY: innerHeight * 0.72,
                  pointerId: 6,
                  pointerType: 'touch',
                  bubbles: true,
                })
              );
            if (g.pointer !== 5) throw Error('Pilotage interrompu');
          }
        }
      };
    });
    for (const [t, name] of [
      [3.5, 'cue'],
      [4.34, 'roll'],
      [5, 'start'],
      [16, 'tunnel'],
      [22.85, 'drop'],
      [30, 'spires'],
      [59, 'canyon'],
      [117, 'portrait'],
      [122.39, 'city'],
      [144, 'final'],
      [148, 'results'],
    ]) {
      if (t === 30 || t === 122.39) await p.tap('#switchView');
      if (t === 117) await p.setViewportSize({ width: 390, height: 844 });
      await p.evaluate(t => playTo(t), t);
      await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
      await p.screenshot({ path: dir + '/' + name + '.jpg', quality: 94 });
      console.log(name, await p.evaluate(() => [g.index, g.hits, g.feedback.score]));
      if (t === 30) {
        await p.tap('#stagePause');
        await p.tap('#stageResume');
      }
    }
    await p.waitForSelector('#stageExit');
    console.log(await p.innerText('#stageCard'));
    if (
      errors.length ||
      !(await p.evaluate(
        () =>
          g.tricks === g.figures.length &&
          g.tricks > 0 &&
          g.hits > 0.94 * g.chart.gates.length &&
          !!localStorage['stage.flight.boss1.v2.' + g.chart.difficulty]
      ))
    )
      throw Error('Contrôle de vol');
    await p.tap('#stageExit');
  } finally {
    await browser.close();
  }
})();
