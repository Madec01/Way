// Bake just the scenery, from the live renderer, for WebGL-free devices.
// Run from the repository root with a local HTTP server.
const { chromium } = require('playwright');
const fs = require('node:fs');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
  try {
    const p = await b.newPage({ viewport: { width: 960, height: 480 }, serviceWorkers: 'block' });
    await p.goto(process.argv[2] || 'http://127.0.0.1:4195/');
    await p.waitForSelector('#start:enabled');
    await p.exposeFunction('saveScene', (id, i, data) => {
      const folder = 'tracks/' + id + '/scenes';
      fs.mkdirSync(folder, { recursive: true });
      fs.writeFileSync(folder + '/' + i + '.webp', Buffer.from(data.split(',')[1], 'base64'));
    });
    await p.evaluate(async () => {
      const { prepareGame, render } = await import('./tunnel.js');
      const { routeTimes } = await import('./itinerary.js');
      const { worlds } = await import('./worlds.js');
      document.getElementById('autoMotion').value = 'stable';
      prepareGame();
      const scene = document.getElementById('voyage');
      const ctx = scene.getContext('webgl2');
      for (const id of Object.keys(worlds)) {
        const chart = await (await fetch('tracks/' + id + '/v30/normal.rift.json')).json();
        const times = routeTimes(id, chart.beats, chart.fx);
        for (const [i, t] of times.map(x => x + 7).entries()) {
          render(t, [], [], false, chart.beats, chart.fx, chart.spectrum, id, { power: 0, extra: 0, trance: 0 });
          if (!ctx || ctx.getError() || scene.width !== 960) throw Error('Missing 3D render for ' + id);
          await saveScene(id, i, scene.toDataURL('image/webp', 0.9));
        }
      }
    });
  } finally {
    await b.close();
  }
})();
