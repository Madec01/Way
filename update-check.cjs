// Exercise a real worker replacement on an isolated local origin.
const { chromium } = require('playwright');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const assert = require('node:assert/strict');
const path = require('node:path');
let version = 1,
  fail = false;
const server = createServer(async (req, res) => {
  const name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname.slice(1)) || 'index.html';
  const file = path.resolve(__dirname, name);
  if (!file.startsWith(__dirname + path.sep)) {
    res.writeHead(403).end();
    return;
  }
  try {
    let data = await readFile(file);
    if (name === 'sw.js') data = data.toString().replace(/way-run-\d+/, 'way-run-' + version);
    else if (name === 'release.js') data = "export const release='V" + version + "';";
    else if (version > 1) await new Promise(r => setTimeout(r, 90));
    if (fail && name === 'rift.css') throw Error();
    res.writeHead(200, {
      'Content-Type':
        { js: 'application/javascript', css: 'text/css', html: 'text/html' }[name.split('.').pop()] ||
        'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    res.end(data);
  } catch {
    res.writeHead(404).end();
  }
});
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const context = await b.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(15000);
    await page.goto('http://127.0.0.1:' + server.address().port + '/install.html');
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await page.evaluate(() => (localStorage.record = 'kept'));
    const other = await page.context().newPage();
    await other.goto(page.url());
    await other.waitForSelector('text=Version ouverte · V1');
    await page.bringToFront();
    version++;
    await page.tap('#update');
    await page.waitForFunction(() => document.querySelector('progress')?.value > 22);
    await page.screenshot({ path: '/tmp/update53.png' });
    console.log(await page.innerText('#app-dialog'));
    await page.waitForSelector('text=Mise à jour terminée');
    assert.equal(await page.evaluate(() => localStorage.record), 'kept');
    await other.bringToFront();
    await other.waitForSelector('#update.ready');
    await other.tap('#update');
    await other.tap('#app-dialog button:has-text("Recharger RIFT")');
    await other.waitForSelector('text=Version ouverte · V2');
    await other.close();
    await page.tap('text=Retour');
    await page.tap('#update');
    await page.waitForSelector('text=RIFT est à jour.');
    await page.tap('text=Retour');
    version++;
    fail = true;
    await page.tap('#update');
    await page.waitForSelector('text=Réessayer');
    assert.deepEqual(await page.evaluate(() => caches.keys()), ['way-run-2']);
    fail = false;
    await page.tap('text=Réessayer');
    await page.waitForFunction(() => document.querySelector('progress')?.value > 10);
    await page.tap('text=Retour');
    await page.waitForSelector('#update.ready');
    assert.deepEqual(await page.evaluate(() => caches.keys()), ['way-run-2', 'way-run-3']);
    await page.tap('#update');
    await page.waitForSelector('text=Mise à jour terminée');
    assert.deepEqual(await page.evaluate(() => caches.keys()), ['way-run-3']);
    await page.setViewportSize({ width: 740, height: 360 });
    await page.goto('http://127.0.0.1:' + server.address().port + '/#reglages');
    await page.waitForSelector('#settings[open]');
    version++;
    await page.tap('#update');
    await page.waitForFunction(() => document.querySelector('#app-dialog progress')?.value > 20);
    await page.screenshot({ path: '/tmp/update53-game.png' });
    await page.waitForSelector('text=Mise à jour terminée');
    assert.deepEqual(errors, []);
    console.log('Update, no change, failure, retry and deferred activation OK');
  } finally {
    await b.close();
    server.close();
  }
})();
