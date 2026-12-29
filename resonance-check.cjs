const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
  try {
    const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
    const errors = [];
    p.on('pageerror', e => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.on('console', e => {
      if (['warning', 'error'].includes(e.type())) console.log(e.text());
    });
    const shot = async n => {
      await p.waitForTimeout(500);
      if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE + '/' + n + '.png' });
    };
    await p.goto(process.argv[2] || 'http://localhost:4148/');
    await p.waitForSelector('#free:enabled');
    await shot('menu');
    const result = await p.evaluate(async () => {
      const { mixer, neutral } = await import('./resonance.js');
      async function test(l, r, params) {
        const ctx = new OfflineAudioContext(2, 24000, 48000);
        const buf = ctx.createBuffer(2, 24000, 48000);
        for (const [ch, g] of [l, r].entries()) {
          const a = buf.getChannelData(ch);
          for (let i = 0; i < a.length; i++) a[i] = g * Math.sin((2 * Math.PI * 1000 * i) / 48000);
        }
        const bus = mixer(ctx, ctx.destination);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(bus.input);
        bus.update({ ...neutral(), ...params }, 1);
        src.start();
        const out = await ctx.startRendering();
        return [0, 1].map(ch => Math.max(...out.getChannelData(ch).slice(-4096).map(Math.abs)));
      }
      return {
        dry: await test(0.5, 0.2, {}),
        center: await test(0.5, 0.5, { spread: 1 }),
        side: await test(0.5, -0.5, { spread: 1 }),
        right: await test(0.5, 0.5, { pan: 1 }),
        dark: await test(0.5, 0.5, { lift: -1 }),
      };
    });
    console.log('Audio', result);
    assert.ok(result.center.every(x => x < 0.0001));
    assert.ok(result.side.every(x => Math.abs(x - 0.5) < 0.001));
    assert.ok(result.right[0] < 0.08 && result.right[1] > 0.49);
    assert.ok(result.dark[1] < 0.3 && Math.abs(result.dry[1] - 0.2) < 0.001);
    const cdp = await p.context().newCDPSession(p);
    const touch = (type, ...points) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id: id + 1 })) });
    await p.tap('#free');
    await p.waitForSelector('#pause');
    await p.waitForTimeout(1200);
    await touch('touchStart', [360, 190], [484, 190]);
    await touch('touchMove', [158, 208], [686, 208]);
    await p.waitForFunction(() => document.querySelector('#hint').textContent.includes('Centre retiré'));
    await shot('wide');
    await touch('touchEnd');
    await touch('touchStart', [246, 195], [598, 195]);
    await touch('touchMove', [276, 97], [568, 293]);
    await p.waitForFunction(() => document.querySelector('#hint').textContent.includes('Rotation'));
    await shot('rotate');
    await touch('touchEnd');
    await touch('touchStart', [395, 205]);
    await touch('touchMove', [565, 153]);
    await shot('pan');
    await touch('touchEnd');
    await p.tap('#pause');
    await p.waitForSelector('#mixControls');
    await shot('controls');
    await p.locator('#soundDepth').fill('100');
    await p.tap('#resume');
    await p.waitForSelector('#pause');
    await p.tap('#pause');
    await p.tap('#exit');
    await p.waitForSelector('#free');
    assert.equal(await p.evaluate(() => localStorage.getItem('way.rift.profile.16')), null);
    await p.setViewportSize({ width: 390, height: 844 });
    await shot('portrait');
    await p.tap('#start');
    await p.waitForSelector('#pause');
    assert.ok(await p.isVisible('#power'));
    await p.tap('#pause');
    assert.ok(await p.isHidden('#audioEffects'));
    await p.tap('#exit');
    await p.setViewportSize({ width: 844, height: 390 });
    for (const track of ['boss3', 'mywork', '28012022']) {
      await p.selectOption('#song', track);
      await p.waitForSelector('#free:enabled');
      assert.equal(await p.inputValue('#song'), track);
      await p.tap('#free');
      await p.waitForSelector('#pause');
      await touch('touchStart', [180, 185], [664, 185]);
      await p.waitForFunction(() => document.querySelector('#hint').textContent.includes('Réverbération'));
      await shot(track);
      await touch('touchEnd');
      await p.evaluate(() => window.dispatchEvent(new Event('pagehide')));
      await p.waitForSelector('#mixControls');
      await p.tap('#exit');
      await p.waitForSelector('#free');
      console.log(track, 'OK');
    }
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await p.context().setOffline(true);
    await p.reload();
    await p.waitForSelector('#free:enabled');
    await p.tap('#free');
    await p.waitForSelector('#pause');
    await p.tap('#pause');
    await p.waitForSelector('#mixControls');
    assert.equal(await p.inputValue('#soundDepth'), '100');
    assert.deepEqual(errors, []);
    console.log('Freestyle + offline OK');
  } finally {
    await b.close();
  }
})();
