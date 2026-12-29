// A waiting worker replaces the entire bundle after the last open game closes.
const version = 'way-run-06';
const files = [
  './',
  'tracks/boss1.json',
  'tracks/boss1.mp3',
  'index.html',
  'install.html',
  'audio.js',
  'analysis.js',
  'main.js',
  'app-actions.js',
  'input.js',
  'symbols.js',
  'editor.js',
  'engine.js',
  'library.js',
  'three.js',
  'scene.js',
  'renderer.js',
  'render-worker.js',
  'runner.js',
  'kitsune.json',
  'journey.js',
  'dawn.png',
  'style.css',
  'editor.css',
  'barlow.woff2',
  'horizon.png',
  'icon192.png',
  'icon512.png',
  'manifest.webmanifest',
];
self.addEventListener('install', e =>
  e.waitUntil(caches.open(version).then(cache => cache.addAll(files.map(path => new Request(path, { cache: 'reload' })))))
);
// Activate early only after the player asks from the home screen.
self.addEventListener('message', e => {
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
self.addEventListener('fetch', e => {
  if (e.request.method === 'GET' && e.request.url.startsWith(self.registration.scope))
    e.respondWith(
      caches
        .open(version)
        .then(cache => cache.match(e.request, { ignoreSearch: true }))
        .then(hit => hit || fetch(e.request))
    );
});
