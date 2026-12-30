const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
  try {
    const p = await b.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    const errors = [];
    p.on('pageerror', e => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.on('dialog', d => d.accept());
    await p.addInitScript(() => (localStorage.riftGraphics = 'lite'));
    const download = async () => {
      const promise = p.waitForEvent('download');
      await p.tap('#export');
      return JSON.parse(fs.readFileSync(await (await promise).path()));
    };
    await p.goto(process.argv[2] || 'http://127.0.0.1:4211/');
    await p.waitForSelector('#start:enabled');
    await p.tap('#openStudio');
    await p.waitForSelector('#studio[open]');
    await p.waitForTimeout(800);
    const original = await download();
    await p.locator('#scrub').evaluate(node => {
      node.value = 1.55;
      node.dispatchEvent(new Event('input'));
    });
    await p.tap('#markB');
    await p.tap('#loop');
    await p.tap('#liveStudio');
    await p.check('#repeatPass');
    await p.tap('#takeStart');
    const wait = () => p.waitForFunction(() => document.querySelector('#hint').textContent.startsWith('REC'));
    await wait();
    await p.touchscreen.tap(155, 260);
    await p.waitForFunction(() => document.querySelector('#hint').textContent.includes('Prépare'));
    await wait();
    await p.touchscreen.tap(640, 265);
    await p.tap('#pause');
    await p.tap('#takeToStudio');
    await p.waitForSelector('#studio[open]');
    const next = await download();
    assert.equal(next.studio.takes.length, 2);
    assert.equal(next.studio.layers.length, 2);
    assert.deepEqual(next.studio.layers[0].notes, original.studio.layers[0].notes);
    await p.tap('#undoTop');
    const undone = await download();
    assert.equal(undone.studio.takes.length, 2);
    assert.equal(undone.studio.layers.length, 1);
    await p.tap('#redo');
    await p.tap('#versionPanel');
    const button = name => p.locator('#workbench').getByRole('button', { name, exact: true }).first();
    await button('Créer un point de restauration').tap();
    await button('Restaurer').waitFor();
    await button('Fermer').tap();
    await p.tap('#layerPanel');
    await button('+ Piste').tap();
    await button('Fermer').tap();
    assert.equal((await download()).studio.layers.length, 3);
    await p.tap('#versionPanel');
    await button('Restaurer').tap();
    await p.waitForSelector('#workbench[open]', { state: 'hidden' });
    const restored = await download();
    assert.equal(restored.studio.layers.length, 2);
    assert.equal(restored.studio.takes.length, 2);
    await p.reload();
    await p.waitForSelector('#start:enabled');
    await p.tap('#openStudio');
    await p.waitForFunction(() => document.querySelector('#projects').innerText.includes('Auto'));
    assert.deepEqual(errors, []);
    console.log('Live repeat, raw takes, undo, redo, snapshot, restore, autosave OK');
  } finally {
    await b.close();
  }
})();
