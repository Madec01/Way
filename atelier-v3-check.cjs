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
    const shot = async n => {
      if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE + '/' + n + '.png' });
    };
    const download = async () => {
      const promise = p.waitForEvent('download');
      await p.tap('#export');
      return JSON.parse(fs.readFileSync(await (await promise).path()));
    };
    const bench = name => p.locator('#workbench').getByRole('button', { name, exact: true });
    const close = () => bench('Fermer').tap();
    await p.goto(process.argv[2] || 'http://127.0.0.1:4211/');
    await p.waitForSelector('#start:enabled');
    await p.tap('#openStudio');
    await p.waitForSelector('#studio[open]');
    await p.waitForTimeout(800);
    await p.tap('#layerPanel');
    await bench('+ Piste').tap();
    await shot('layers');
    await close();
    await p.tap('#undoTop');
    await p.tap('#redo');
    await p.selectOption('#activeLayer', { index: 0 });
    await p.tap('#arrangePanel');
    await bench('Décliner les 4 niveaux + Solo').tap();
    await bench('↓ Partition').first().waitFor();
    await shot('arrangements');
    await close();
    const project = await download();
    assert.equal(Object.keys(project.studio.finals).length, 8);
    assert.equal(project.studio.layers.length, 2);
    console.log(
      'Boss 1',
      Object.values(project.studio.finals).map(f => f.notes.length)
    );
    await p.tap('#fixPanel');
    await shot('fixes');
    await bench('Aucun').tap();
    await p.locator('#workbench input[type=checkbox]:enabled').first().check();
    await bench('Accepter la sélection').tap();
    const corrected = await download();
    assert.equal(corrected.notes.filter(n => n.correction).length, 1);
    await p.tap('#undoTop');
    if (process.env.FIXTURE) {
      const root = process.env.FIXTURE + '/';
      await p.setInputFiles('#audioInput', root + 'music.wav');
      await p.waitForFunction(() => document.querySelector('#message').textContent.includes('Audio prêt'));
      await p.tap('#sourcePanel');
      await p.setInputFiles(
        '#sourceFiles',
        ['stems/kick.wav', 'stems/drums.wav', 'stems/lead.wav', 'midi/lead.mid', 'stems.analysis.json'].map(f => root + f)
      );
      await p.waitForFunction(() => document.querySelector('#benchInfo').innerText.includes('4 sources'));
      await shot('sources');
      const offset = p
        .locator('#workbench button')
        .filter({ hasText: /Appliquer -12/ })
        .first();
      await offset.tap();
      await bench('Écouter').first().tap();
      await close();
      await p.tap('#toggleMonitor');
      await p.tap('#playback');
      await p.waitForTimeout(800);
      await p.tap('#playback');
      await p.evaluate(() => document.querySelector('#layerWave').scrollIntoView({ block: 'center' }));
      await shot('tracks');
      await p.tap('#arrangePanel');
      await bench('Régénérer la piste A–B').tap();
      await bench('Appliquer A–B').tap();
      const result = await download();
      console.log(
        result.studio.sources.map(s => [s.instrument, s.events.length, s.offset]),
        result.notes.length
      );
      assert.ok(result.notes.length);
      assert.ok(result.studio.sources.some(s => s.adjusted));
      await p.setInputFiles('#jsonInput', {
        name: 'v3.rift.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(result)),
      });
      await p.waitForFunction(() => document.querySelector('#message').textContent.includes('Empreinte audio vérifiée'));
      const again = await download();
      assert.equal(again.studio.sources.length, 4);
      assert.deepEqual(again.notes, result.notes);
    }
    await p.setViewportSize({ width: 390, height: 844 });
    await shot('phone');
    await p.tap('#versionPanel');
    await bench('Créer un point de restauration').tap();
    await bench('Restaurer').first().waitFor();
    await shot('versions');
    await close();
    assert.deepEqual(errors, []);
    console.log('Atelier V3 OK');
  } finally {
    await b.close();
  }
})();
