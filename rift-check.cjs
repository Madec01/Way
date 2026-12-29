const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
(async () => {
  let b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
  try {
    let p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
    p.on('pageerror', console.error);
    p.on('console', m => {
      if (m.type() === 'error') console.log(m.text());
    });
    await p.addInitScript(() => {
      const play = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.buffer.duration > 140)
          window.time = () => {
            const stamp = this.context.getOutputTimestamp();
            return (
              (stamp.performanceTime ? stamp.contextTime + (performance.now() - stamp.performanceTime) / 1000 : this.context.currentTime) -
              args[0] +
              args[1]
            );
          };
        else window.extraSound = true;
        return play.apply(this, args);
      };
    });
    await p.goto(process.argv[2] || 'http://localhost:4312/');
    await p.waitForSelector('#start:enabled');
    await p.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await p.waitForTimeout(300);
    const snap = async name => {
      if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE + '/' + name + '.png' });
    };
    await snap('menu');
    await p.tap('#start');
    const count = await p.evaluate(async () => {
      const { chart, target } = await import('./orbs.js');
      const notes = chart();
      const emit = (n, type, shift = 0) => {
        const { x, y } = target(innerWidth, innerHeight, n, time());
        document.querySelector('canvas').dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            pointerType: 'touch',
            pointerId: n.side + 2,
            clientX: x + n.side * shift,
            clientY: y - shift,
          })
        );
      };
      setInterval(() => {
        if (document.querySelector('dialog[open]')) return;
        for (const n of notes) {
          if (n.sent && n.path && time() < n.end) emit(n, 'pointermove');
          if (!n.sent && time() >= n.time - 0.009) {
            n.sent = true;
            emit(n, 'pointerdown');
            setTimeout(() => emit(n, 'pointerup', n.kind === 'cut' ? 30 : 0), n.kind === 'hold' ? (n.end - n.time) * 1000 + 25 : 65);
          }
        }
      }, 5);
      return notes.length;
    });
    console.log('notes', count);
    await p.waitForTimeout(4750);
    await p.tap('#pause');
    await p.waitForTimeout(400);
    await p.tap('#resume');
    for (const [at, name] of [
      [8.51, 'flow'],
      [16.73, 'duo'],
      [22.41, 'pair'],
      [28.84, 'final'],
    ]) {
      await p.waitForFunction(t => time() >= t, at);
      await snap(name);
    }
    await p.waitForSelector('#panel[open]');
    console.log(await p.innerText('#panel'));
    await snap('result');
    assert.ok(!(await p.evaluate(() => window.extraSound)));
    assert.match(await p.innerText('#details'), new RegExp('×' + count));
    await p.tap('#exit');
    await p.context().setOffline(true);
    await p.reload();
    await p.waitForSelector('#start:enabled');
    assert.match(await p.innerText('#best'), /record/i);
    await p.tap('#start');
    await p.waitForSelector('#pause');
    console.log('Offline and best OK');
  } finally {
    await b.close();
  }
})();
