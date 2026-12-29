// A waiting worker replaces the entire bundle after the last open game closes.
const version = 'way-run-11';
const files = [
  './',
  'tracks/boss1.json',
  'tracks/boss1/music.mp3',
  'tracks/boss1/analysis.json',
  'tracks/boss1/accessible.rift.json',
  'tracks/boss1/normal.rift.json',
  'tracks/boss1/expert.rift.json',
  'tracks/boss1/reference.rift.json',
  'atelier.css',
  'index.html',
  'install.html',
  'audio.js',
  'app-actions.js',
  'rift.css',
  'rift.js',
  'atelier.js',
  'analysis.js',
  'sync.js',
  'orbs.js',
  'tunnel.js',
  'rift.png',
  'orb.png',
  'barlow.woff2',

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
