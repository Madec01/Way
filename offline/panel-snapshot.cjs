// Bake one instrument frame for the editable Blender assembly only.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  try {
    const p = await b.newPage();
    await p.goto('http://127.0.0.1:4211/cockpit.js');
    const data = await p.evaluate(async () => {
      const { instruments } = await import('./cockpit.js');
      const T = await import('./three.js');
      const { mix } = await (await fetch('tracks/boss1/flight-mix.json')).json();
      const deck = instruments({ Dashboard: new T.Group(), Yoke: new T.Group() });
      let image;
      const renderer = {
        clearDepth() {},
        render(scene) {
          scene.traverse(o => {
            if (o.material?.map) image = o.material.map.image.toDataURL();
          });
        },
      };
      deck.draw(
        renderer,
        { cockpit: true, bank: 0.11, motion: 0.45, pitch: 0.06, hits: 2, chart: { mix, events: [] } },
        24.12,
        2
      );
      return image;
    });
    require('node:fs').writeFileSync('/tmp/rift-panel.png', Buffer.from(data.split(',')[1], 'base64'));
  } finally {
    await b.close();
  }
})();
