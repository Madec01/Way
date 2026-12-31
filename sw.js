// A waiting worker replaces the entire bundle after the last open game closes.
const version = 'way-run-93';
const files = [
  'barrel.js','rues93.js','arche93.js','couronne93.js','place93.js',
  'iris89.js','iris89-score.js','platforms89.js','theatre90.js','hands90.js','loges90.js','drape90.js','coulisses92.js','soleil92.js','roue92.js','ruban92.js','stations91.js','viaduc91.js','pont91.js','orch89.js','orch89-score.js',
  ...['place93','arche93','couronne93','rues93'].flatMap(n=>['json','bin'].map(e=>'tracks/boss1/'+n+'.'+e)),
  'resonators.js','tracks/attraction2/resonators.json','cosmos.js','cosmos-motion.js','tracks/attraction2/tides.json',
  ...['globe89','socket90','hands90','loges90','drape90','soleil92','roue92','ruban92','foyer92'].flatMap(n=>['json','bin'].map(e=>'tracks/attraction2/'+n+'.'+e)),
  'solar.js','tracks/finalbattle/solar.json','tracks/finalbattle/solar.bin',
  'ensemble.js','accents.js',
  'player.js','player.css', 'cards/chrono.webm','cards/chrono.webp','cards/live.webm','cards/live.webp','cards/classic.webm','cards/classic.webp','cards/zen.webm','cards/zen.webp',
  'chrono/city.js','chrono/run.js','chrono/hero.js','chrono/sculpt.js','chrono/enemies.js',
  'flight-tricks.js','flight-editor.js','tracks/boss1/deck-bands.json','flight-physics.js','flight-path.js','rhythm-flight.js','flight-course.js','tracks/boss1/flight.json',
  'boss-pulse.js',
  'flight-world.js','cockpit.js','three.js','pilot-city.js','pilot-fleet.js','assets/pilot/structures.json','assets/pilot/structures-lite.json',
  'stage.js','stage.css','pilot-ship.js','live-show.js','live-audio.js',
  './',
  'tracks/boss1.json',
  'tracks/boss1/music.mp3',
  'tracks/boss1/analysis.json',
  'long-flows.js', 'flow-lines.json',
  'boss1.js',
  'tracks/boss1/arrangements.json',
  'tracks/boss1/voices.json',
  'tracks/boss1/voyage.rift.json',
  'tracks/boss1/reference.rift.json',
  'atelier.css',
  'index.html',
  'install.html',
  'audio.js',
  'take.js',
  'arrange-worker.js', 'recovery.js',
  'attraction.js', 'layers.js', 'source-rack.js', 'workbench.js', 'workbench.css', 'midi-import.js', 'arrange.js',
  'music-map.js', 'conductor.js', 'conductor.css',
  'setlist.js', 'mixer.js',
  'biomes.js', 'ribbon.js', 'ghost.js', 'progression.js', 'progression.css','mix.css','mix-phrases.json',
  'release.js', 'app-actions.js', 'update.css',
  'rift.css',
  'covers.webp',
  'tracks/attraction2/cover.webp',
  'tracks/finalbattle/cover.webp',
  'orchestra.js','rig.js','city.js','metropolis.js','tracks/boss1/bays.bin','tracks/boss1/bays.json','city-score.js','tracks/boss1/city-motion.json','tracks/boss1/city.bin','tracks/boss1/city.json','tracks/boss1/orchestra.json',
  'precinct.js','sanctuary.js','sacred-score.js','tracks/finalbattle/sacred.json','tracks/finalbattle/sanctuary.bin','tracks/finalbattle/sanctuary.json',
  'sentinels.js','tracks/finalbattle/atlas.bin','tracks/finalbattle/choir.json',
  'sky-boss1.webp',

  'shelf.css',
  'shelf.js','ident.js','menu-piano.js','aria.mp3','guide.js','guide.css',
  'rift.js','lesson.js',
  'resonance.js',
  'atelier.js',
  'analysis.js',
  'sync.js',
  'orbs.js',
  'performance.js',
  'tunnel.js',
  'voyage.js',
  'itinerary.js',
  'landmarks.js',
  ...Array.from({ length: 5 }, (_, i) => 'tracks/boss1/scenes/' + i + '.webp'),
  'worlds.js',
  'spectrum.js',
  'rift.png',
  'orb.png',
  'barlow.woff2',

  'rift-192.png',
  'rift-512.png',
  'manifest.webmanifest',
];
// Count only files written to the new cache. The old bundle stays live until activation.
const listeners = new Set();
const progress = {type:'RIFT_PROGRESS', version, done:0, total:files.length};
async function download() {
  const cache = await caches.open(version);
  let index = 0, failure;
  const controller = new AbortController();
  async function lane() {
    while (!failure && index < files.length) {
      const file = files[index++];
      try {
        // Avoid reusing a previous deployment's cached script from a CDN edge.
        const url = /\.(js|css|html)$/.test(file) || file === './' ? file + '?build=' + version : file;
        const response = await fetch(url, {cache:'reload', signal:controller.signal});
        if (!response.ok) throw new Error('HTTP '+response.status+' '+file);
        await cache.put(file, response);
      } catch (error) {
        failure ??= error;
        controller.abort();
        return;
      }
      progress.done++;
      for (const client of listeners) client.postMessage(progress);
    }
  }
  await Promise.all(Array.from({length:6},lane));
  if (failure) {
    await caches.delete(version);
    throw failure;
  }
}
self.addEventListener('install', event => event.waitUntil(download()));
// Activate only after the startup or manual update check confirms a complete cache.
self.addEventListener('message', e => {
  if (e.data === 'RIFT_VERSION') e.source?.postMessage({type:'RIFT_VERSION',version});
  if (e.data === 'WATCH_UPDATE' && e.source) {
    listeners.add(e.source);
    e.source.postMessage(progress);
  }
  if (e.data === 'APPLY_UPDATE') e.waitUntil(self.skipWaiting());
});
self.addEventListener('activate', e =>
  e.waitUntil(
    caches
      .keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('way-run-') && k !== version).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  )
);
// Keep the default song available on first install. Cache the others on demand.
self.addEventListener('fetch', e => {
  const request = e.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(version);
      const hit = await cache.match(request, { ignoreSearch: true });
      if (hit) return hit;
      const response = await fetch(request);
      if (response.status === 200 && request.url.startsWith(self.registration.scope + 'tracks/')) {
        try {
          await cache.put(request, response.clone());
        } catch {
          /* Storage quota: keep playing online. */
        }
      }
      return response;
    })()
  );
});
