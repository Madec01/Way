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
    for (const mode of ['quad', '0']) {
      await p.selectOption('#hand', mode);
      await p.tap('#start');
      await p.waitForSelector('#pause');
      await p.waitForFunction(
        () => window.run && !!window.run.notes[0].quad === (document.querySelector('#hand').value === 'quad')
      );
      for (const step of [0, 'synth', 2, 3, 'drop', 1]) {
        if (typeof step === 'string') {
          const checks = await p.evaluate(async first => {
            const notes = run.notes.filter(n => (first ? n.time >= 22.48 && n.time < 26 : n.time === 122.15));
            const points = [];
            for (const n of notes) {
              points.push([n.time, n, 'down']);
              if (n.kind === 'flow') for (let t = n.time + 0.045; t < n.end; t += 0.045) points.push([t, n, 'move']);
              points.push([n.end, n, 'up']);
            }
            for (const [t, n, type] of points.sort((a, b) => a[0] - b[0])) {
              if (type === 'down') {
                window.clockStep = t;
                await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
              }
              touch(n, t, type);
            }
            return notes.map(n => [n.instrument, n.kind, n.reason]);
          }, step === 'synth');
          console.log(mode, step, checks);
          assert.equal(checks.length, step === 'synth' ? 4 : 2);
          assert.ok(checks.every(n => n[2] === 'hit'));
          continue;
        }
        const group = await p.evaluate(step => {
          const plan = run.notes.filter(n => n.duet);
          const notes =
            step === 0
              ? [plan[0]]
              : step === 1
                ? plan.filter(n => n.duet === 'twin').slice(-2)
                : plan.filter(n => ['pass', 'receive'].includes(n.duet)).slice(2 * (step - 2), 2 * (step - 1));
          window.g = notes;
          window.clockStep = notes[0].time - 0.65;
          return notes.map(n => [n.duet, n.side, n.time, n.end]);
        }, step);
        await p.waitForTimeout(170);
        if (step === 1) await shot(mode + '-pair');
        for (const stage of [0, 1]) {
          await p.evaluate(stage => {
            const begin = g[0].time,
              end = g.at(-1).end;
            const cut = g[0].duet === 'pass' ? g[0].end - 0.52 : (begin + end) / 2;
            const points = [];
            for (const n of g) {
              for (let i = 0; i <= 120; i++) {
                const t = n.time + ((n.end - n.time) * i) / 120;
                if (t <= cut !== (stage === 0)) continue;
                points.push([t, n, i === 0 ? 'down' : i === 120 ? 'up' : 'move']);
              }
            }
            for (const [t, n, type] of points.sort((a, b) => a[0] - b[0])) touch(n, t, type);
          }, stage);
          await p.waitForTimeout(180);
          if (!stage) await shot(mode + '-step' + step);
        }
        const result = await p.evaluate(() => g.map(n => n.reason));
        console.log(mode, group, result);
        assert.ok(result.every(v => v === 'hit'));
      }
      await p.tap('#pause');
      await p.tap('#exit');
      await p.waitForSelector('#start:enabled');
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
