const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
  try {
    const p = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    p.on('dialog', d => d.accept());
    const shot = async n => process.env.CAPTURE && p.screenshot({ path: process.env.CAPTURE + '/' + n + '.png' });
    const tap = id => p.tap('#' + id);
    const choose = (i, k) => p.selectOption('#lineup label:nth-child(' + i + ') select', k);
    await p.goto(process.argv[2] || 'http://localhost:4197/');
    await tap('openMix');
    await p.tap('[data-set=fusion]');
    await choose(1, 'zen');
    await choose(2, 'boss1');
    await choose(3, 'mywork');
    await p.fill('#mixName', 'Nuit 37');
    await tap('saveMix');
    await p.waitForSelector('#savedMixes:enabled');
    await p.waitForFunction(() => document.querySelector('#savedMixes').value === 'Nuit 37');
    await shot('mix-saved');
    await p.reload();
    await tap('openMix');
    await p.selectOption('#savedMixes', 'Nuit 37');
    await p.waitForSelector('[data-set=fusion][aria-pressed=true]');
    assert.deepEqual(await p.locator('#lineup select').evaluateAll(els => els.map(s => s.value)), ['zen', 'boss1', 'mywork']);
    assert.equal(await p.inputValue('#mixName'), 'Nuit 37');
    await p.setViewportSize({ width: 390, height: 844 });
    await p.tap('#mixStems summary');
    await shot('mix-portrait');
    await tap('deleteMix');
    await p.waitForSelector('#savedMixes:disabled');
    assert.equal(await p.locator('#savedMixes option').count(), 1);
    assert.deepEqual(errors, []);
    console.log('Named mixes, recall after reload, mode, order, deletion OK');
  } finally {
    await browser.close();
  }
})();
