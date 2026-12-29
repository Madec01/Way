// Optional Playwright smoke test. Play through the published chart with synthetic
// swipes, using the browser's real AudioContext and an unmodified game clock.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
async function check(browser) {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer.duration === 32) window.trackTime = () => this.context.currentTime - args[0] + args[1];
      return start.apply(this, args);
    };
  });
  const url = new URL(process.argv[2] || 'http://localhost:4173/');
  url.searchParams.set('track', 'akatsuki');
  await page.goto(url.href);
  await page.waitForSelector('#install');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.tap('#update');
  await page.waitForSelector('text=WAY est à jour.');
  await page.click('text=Retour');
  await page.click('#options');
  await page.check('#low');
  await page.click('text=Retour');
  await page.tap('#play');
  await page.evaluate(async () => {
    const { demo } = await import('./audio.js');
    const events = demo(new OfflineAudioContext(1, 1, 44100), 'Normal').chart.events;
    const game = document.getElementById('game');
    let i = 0;
    const timer = setInterval(() => {
      if (document.querySelector('dialog').open) return;
      const e = events[i];
      if (!e) {
        clearInterval(timer);
        return;
      }
      if (window.trackTime() < e.time - 0.012) return;
      const dispatch = (type, x, y) =>
        game.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'touch', pointerId: 1, clientX: x, clientY: y }));
      dispatch('pointerdown', 240, 210);
      if (e.type !== 'shoot')
        dispatch(
          'pointermove',
          240 + (e.type === 'left' ? -40 : e.type === 'right' ? 40 : 0),
          210 + (e.type === 'jump' ? -40 : e.type === 'slide' ? 40 : 0)
        );
      dispatch('pointerup', 240, 210);
      i++;
    }, 6);
  });
  await page.waitForTimeout(4300);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(900);
  await page.click('text=Reprendre');
  if (process.env.CAPTURE) {
    await page.waitForTimeout(6400);
    await page.screenshot({ path: process.env.CAPTURE + '/course.png' });
  }
  await page.waitForSelector('dialog[open]', { timeout: 45000 });
  const result = await page.innerText('dialog');
  console.log(result);
  assert.match(result, /victoire/i);
  if (process.env.CAPTURE) await page.screenshot({ path: process.env.CAPTURE + '/victoire.png' });
  await page.click('text=Accueil');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.context().setOffline(true);
  await page.reload();
  await page.waitForFunction(
    () => document.querySelector('#record b')?.textContent !== '0' && document.querySelector('#info strong').textContent === 'Akatsuki'
  );
  url.searchParams.delete('track');
  await page.goto(url.href);
  await page.waitForFunction(() => document.querySelector('#info small').textContent.includes('2:27'));
  assert.equal(await page.locator('#info strong').textContent(), 'Boss 1');
  await page.tap('#play');
  await page.waitForSelector('#game');
  assert.deepEqual(errors, []);
  console.log('Offline restart and saved record OK');
}
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--enable-unsafe-swiftshader'] });
  try {
    await check(browser);
  } finally {
    await browser.close();
  }
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
