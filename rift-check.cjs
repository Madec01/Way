const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
  try {
    const page = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
    const errors = [];
    page.on('pageerror', e => {
      errors.push(e.message);
      console.log(e.message);
    });
    await page.addInitScript(() => {
      const original = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.buffer.duration > 140)
          window.musicTime = () => {
            const stamp = this.context.getOutputTimestamp();
            return (
              (stamp.performanceTime
                ? stamp.contextTime + (performance.now() - stamp.performanceTime) / 1000
                : this.context.currentTime) -
              args[0] +
              args[1]
            );
          };
        return original.apply(this, args);
      };
    });
    const snap = async name => {
      if (process.env.CAPTURE) await page.screenshot({ path: process.env.CAPTURE + '/' + name + '.png' });
    };
    await page.goto(process.argv[2] || 'http://localhost:4312/');
    await page.waitForSelector('#sample:enabled');
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    if (process.env.LITE) {
      await page.tap('#options');
      await page.selectOption('#quality', 'lite');
      await page.tap('#done');
    }
    if (process.env.HAND) await page.selectOption('#hand', process.env.HAND);
    const mode = process.env.MODE || 'normal';
    await page.tap('[data-mode="' + mode + '"]');
    await page.waitForSelector('#start:enabled');
    assert.equal(await page.inputValue('#difficulty'), mode);
    const sample = !!process.env.SAMPLE;
    if (!process.env.SOLO && !process.env.HAND) await page.uncheck('#solo');
    await snap('home');
    await page.tap(sample ? '#sample' : '#start');
    await page.waitForSelector('#pause');
    const count = await page.evaluate(
      async ({ mode, practice }) => {
        const { Session, target, directionAngle } = await import('./orbs.js');
        const level = await (
          await fetch('tracks/boss1/' + (mode === 'reference' ? '' : 'v30/') + mode + '.rift.json')
        ).json();
        const assisted = document.querySelector('#solo').checked && mode !== 'reference';
        const chart = assisted ? await (await fetch('tracks/boss1/solo/' + mode + '.rift.json')).json() : level;
        const { notes } = new Session(
          chart.notes,
          undefined,
          level.difficulty,
          document.querySelector('#solo').checked,
          null,
          document.querySelector('#hand').value
        );
        function send(n, type, at, stroke) {
          let { x, y } = target(innerWidth, innerHeight, n, at);
          if (stroke) {
            const a = directionAngle(n.direction || n.finishDirection);
            x += 45 * Math.cos(a);
            y += 45 * Math.sin(a);
          }
          document
            .querySelector('#field')
            .dispatchEvent(
              new PointerEvent(type, { bubbles: true, pointerType: 'touch', pointerId: n.side + 2, clientX: x, clientY: y })
            );
        }
        const timer = setInterval(() => {
          if (document.querySelector('dialog[open]')) return;
          const t = musicTime();
          for (const n of notes) {
            if (n.done || t < n.time - 0.008 || (practice && n.time > 23 && n.time < 25)) continue;
            if (!n.started) {
              send(n, 'pointerdown', n.time);
              n.started = true;
            }
            if (n.kind === 'flow') send(n, 'pointermove', Math.min(n.end, t));
            if (t >= n.end) {
              send(n, 'pointerup', n.end, n.kind === 'cut' || n.finishDirection);
              n.done = true;
            }
          }
          if (t > notes.at(-1).end + 0.25) clearInterval(timer);
        }, 6);
        return notes.length;
      },
      { mode: sample ? 'reference' : mode, practice: !!process.env.PRACTICE }
    );
    console.log('Chart', count);
    await page.waitForFunction(() => musicTime() > 4.92);
    await page.tap('#pause');
    await page.waitForTimeout(380);
    await page.tap('#resume');
    for (const [at, name] of [
      [8.9, 'start'],
      [17.45, 'flow'],
      [23.18, 'drums'],
      ...(sample
        ? []
        : [
            [73, 'middle'],
            [137, 'last'],
          ]),
    ]) {
      await page.waitForFunction(x => musicTime() >= x, at, { timeout: 100000 });
      console.log(name, await page.innerText('#score'));
      await snap(name);
    }
    await page.waitForSelector('#panel[open]', { timeout: 40000 });
    console.log(await page.innerText('#panel'));
    await snap('result');
    if (process.env.PRACTICE) {
      const first = page.locator('#practice button').first();
      console.log(await first.innerText());
      await first.tap();
      await page.waitForSelector('#pause');
      await page.waitForSelector('#panel[open]', { timeout: 60000 });
      assert.match(await page.innerText('#title'), /entraînement/i);
      await snap('practice');
      console.log('Practice OK');
    }
    await page.tap('#exit');
    await page.tap('#openStudio');
    await page.waitForSelector('#studio[open]');
    await page.waitForTimeout(600);
    await snap('studio');
    await page.tap('#back');
    await page.context().setOffline(true);
    await page.reload();
    await page.waitForSelector('#sample:enabled');
    if (!sample) assert.match(await page.innerText('#best'), /record/i);
    assert.deepEqual(errors, []);
    console.log('Offline OK');
  } finally {
    await b.close();
  }
})();
