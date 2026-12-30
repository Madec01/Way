// Feed two independent pointer streams to the canvas under a stepped Web Audio clock.
const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
  try {
    for (const id of ['boss1', 'attraction2', 'finalbattle']) {
      const p = await b.newPage({
        viewport: { width: id === 'boss1' ? 844 : 390, height: id === 'boss1' ? 390 : 844 },
        hasTouch: true,
        isMobile: true,
      });
      const errors = [];
      p.on('pageerror', e => {
        errors.push(e.message);
        console.log(e.message);
      });
      await p.addInitScript(() => {
        localStorage.riftGraphics = 'lite';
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
      await p.goto((process.argv[2] || 'http://127.0.0.1:4211/') + '#' + id);
      await p.waitForSelector('#start:enabled');
      await p.evaluate(async () => {
        const { Session, target } = await import('./orbs.js');
        const { Gestures } = await import('./resonance.js');
        const input = Gestures.prototype.input;
        Gestures.prototype.input = function (...args) {
          window.camera = this;
          return input.apply(this, args);
        };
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

      await p.evaluate(id => {
        const h = document.querySelector('#hand');
        h.value = id === 'finalbattle' ? 'quad' : '0';
        h.dispatchEvent(new Event('change'));
      }, id);
      await p.tap('#start');
      await p.waitForFunction(() => window.run);
      const report = await p.evaluate(async () => {
        const frame = async t => {
          window.clockStep = t;
          await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        };
        let f, a;
        for (f of run.notes.filter(n => n.kind === 'flow')) {
          a = run.notes.find(
            n => n.side !== f.side && n.kind === 'tap' && n.time > f.time + 0.3 && n.time < f.end - 0.25
          );
          if (a) break;
        }
        await frame(f.time);
        touch(f, f.time, 'down');
        for (let t = f.time + 0.02; t < a.time; t += 0.02) touch(f, t, 'move');
        touch(f, a.time, 'move');
        await frame(a.time);
        const before = camera.read(a.time);
        touch(a, a.time, 'down');
        const during = camera.read(a.time);
        await frame(a.time + 0.065);
        touch(a, a.time + 0.065, 'up');
        const after = camera.read(a.time + 0.065);
        for (let t = a.time + 0.07; t < f.end; t += 0.02) touch(f, t, 'move');
        await frame(f.end + 0.04);
        touch(f, f.end + 0.085, 'up');
        return { id: f.time, thumb: f.thumb, tap: a.time, hit: [a.value, f.value], before, during, after };
      });
      console.log(id, report);
      assert.deepEqual(report.before, report.during);
      assert.deepEqual(report.before, report.after);
      assert.deepEqual(report.hit, [1, 1]);
      assert.deepEqual(errors, []);
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
