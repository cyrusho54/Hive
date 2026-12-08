const CACHE_NAME = 'hive-offline-v4';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.png',
  './bgm1.mp3',
  './bgm2.mp3',
  './bgm3.mp3',
  './bgm4.mp3',
  './bgm5.mp3'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (!event.request.url.startsWith(self.location.origin)) return;

  if (event.request.method === 'HEAD') {
    event.respondWith(
      caches.match(event.request.url).then((cached) => {
        if (cached) return new Response(null, { status: 200, headers: cached.headers });
        return fetch(event.request).catch(() => new Response(null, { status: 404 }));
      })
    );
    return;
  }

  if (event.request.method !== 'GET') return;

  const fetchAndCache = fetch(event.request)
    .then((res) => {
      if (res && res.status === 200 && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
      }
      return res;
    })
    .catch(() => null);

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) {
        event.waitUntil(fetchAndCache);
        return cached;
      }
      return fetchAndCache.then((res) => res || caches.match('./index.html'));
    })
  );
});
