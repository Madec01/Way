const { chromium } = require('playwright');
(async () => {
  const dual = process.env.DUAL === '1';
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    p.on('pageerror', e => console.log(e.stack));
    p.on('console', m => {
      if (m.type() === 'error') console.log(m.text().slice(0, 200));
    });
    await p.addInitScript(() => (localStorage.riftGraphics = 'lite'));
    await p.goto((process.argv[2] || 'http://localhost:4211/') + (dual ? '#dual' : '#cockpit'));
    await p.waitForSelector('#stageGo', { timeout: 14000 });
    await p.screenshot({ path: '/tmp/menu52.jpg' });
    await p.evaluate(async () => {
      const { MusicalDeck } = await import('./deck.js');
      const frame = MusicalDeck.prototype.frame;
      MusicalDeck.prototype.frame = function (...xs) {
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
    await p.waitForSelector('#stagePause');
    await p.waitForFunction(() => window.g, null, { timeout: 25000 });
    await p.evaluate(async () => {
      const { point } = await import('./deck.js');
      window.playTo = to => {
        const events = [];
        const add = (n, t, type, dx = 0, dy = 0) => {
          if (t <= window.played || t > to) return;
          const q = point(g.deck.pads[n.side], n, t);
          events.push({
            t,
            run() {
              window.step = t;
              document.getElementById('surface').dispatchEvent(
                new PointerEvent('pointer' + type, {
                  clientX: q.x + dx,
                  clientY: q.y + dy,
                  pointerType: 'touch',
                  pointerId: n.side + 2,
                  bubbles: true,
                })
              );
            },
          });
        };
        for (const n of g.deck.notes) {
          add(n, n.time - (n.kind === 'cut' ? 0.045 : 0), 'down');
          if (n.kind === 'cut') add(n, n.time, 'move', 25 * Math.cos(n.direction), 25 * Math.sin(n.direction));
          if (n.path) for (let t = n.time; t < n.end; t += 1 / 45) add(n, t, 'move');
          add(n, n.end + 0.001, 'up');
        }
        for (const e of events.sort((a, b) => a.t - b.t)) {
          g.advance(e.t - 0.001);
          e.run();
        }
        window.step = window.played = to;
      };
    });
    for (const t of dual
      ? [1.9, 3.98, 6.1, 9.3, 10.6, 17, 19.9, 21, 22.58, 27, 29.3]
      : [3.98, 6.1, 17, 22.58, 27, 64, 122.25, 145]) {
      if (t === (dual ? 29.3 : 64)) {
        await p.setViewportSize({ width: 390, height: 844 });
        await p.waitForFunction(() => g.deck.w === 390);
        // As on a phone, re-contact the interrupted phrase after rotating.
        await p.evaluate(async () => {
          const { point } = await import('./deck.js');
          const n = g.deck.notes.find(n => n.time < step && n.end > step);
          const q = point(g.deck.pads[n.side], n, step);
          document
            .querySelector('#surface')
            .dispatchEvent(
              new PointerEvent('pointerdown', { clientX: q.x, clientY: q.y, pointerId: n.side + 2, bubbles: true })
            );
        });
      }
      await p.evaluate(t => playTo(t), t);
      await p.waitForFunction(t => g.prevTime >= t - 0.01, t);
      if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE + '/deck' + t + '.jpg', quality: 94 });
      console.log(await p.evaluate(() => [g.prevTime, g.hits, g.index, g.feedback.accuracy]));
      if (t === 27) {
        await p.tap('#stagePause');
        await p.tap('#stageResume');
      }
    }
    await p.evaluate(() => (window.step = g.chart.end + 0.1));
    await p.waitForSelector('.stageResult');
    const result = await p.evaluate(() => [
      g.hits,
      g.deck.notes.length,
      localStorage['stage.pilot.boss1.' + (g.deck.dual ? 'dual54' : 'deck52') + '.normal'],
    ]);
    console.log(result);
    require('node:assert/strict').equal(result[0], result[1]);
    require('node:assert/strict').ok(result[2]);
  } finally {
    await browser.close();
  }
})();
