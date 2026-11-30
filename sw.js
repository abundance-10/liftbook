/* Liftbook service worker: prefer fresh files, retain cached offline versions. */
const CACHE = 'liftbook-static-v35';
const ASSETS = [
  './', './index.html', './styles.css?v=20261130ad', './app.js?v=20261130ae', './cloud-sync.js?v=20261130ad', './plan.js?v=20261130ad', './manifest.webmanifest',
  './icons/icon.svg', './workout-plan.pdf?v=28aligned1'
];
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('liftbook-static-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  event.respondWith((async () => {
    try {
      const response = await fetch(event.request);
      if (response.ok) {
        const cache = await caches.open(CACHE);
        await cache.put(event.request, response.clone());
      }
      return response;
    } catch (error) {
      const cached = await caches.match(event.request);
      if (cached) return cached;
      if (event.request.mode === 'navigate') {
        const offline = await caches.match('./index.html');
        if (offline) return offline;
      }
      throw error;
    }
  })());
});