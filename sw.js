/* Liftbook service worker: prefer fresh files, retain cached offline versions. */
const CACHE = 'liftbook-static-v69';
const ASSETS = [
  './', './index.html', './styles.css?v=20261201t', './app.js?v=20261219a', './cloud-sync.js?v=20261213b', './plan.js?v=20261218a', './female-plan.js?v=20261213c', './manifest.webmanifest',
  './icons/icon.svg'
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