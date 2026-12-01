/* Service worker: cache everything on install so the game works fully offline. */
const CACHE = 'zork-pwa-v12';
const ASSETS = [
  './fonts/DejaVuSansMono.ttf',
  './fonts/DejaVuSansMono-Bold.ttf',
  './',
  './index.html',
  './app.css',
  './app.js',
  './zmachine.js',
  './rooms1.js',
  './routes1.js',
  './rooms2.js',
  './routes2.js',
  './rooms3.js',
  './routes3.js',
  './rooms4.js',
  './routes4.js',
  './map.jpg',
  './zork1.z3',
  './zork2.z3',
  './zork3.z3',
  './zork4.z5',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png',
];

self.addEventListener('install', (event) => {
  // cache: 'reload' bypasses the browser's HTTP cache so a new version never installs stale files
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(event.request).then((res) => {
        if (res.ok && new URL(event.request.url).origin === self.location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(event.request, copy));
        }
        return res;
      });
    })
  );
});
