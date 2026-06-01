const CACHE = 'wm2026-v1';
const ASSETS = [
  './WM2026.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

// Install: cache app shell
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS))
  );
  self.skipWaiting();
});

// Activate: clean old caches
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch: network-first for ESPN API, cache-first for app shell
self.addEventListener('fetch', e => {
  const url = e.request.url;

  // ESPN API → immer Network (Live-Daten), kein Cache
  if (url.includes('espn.com')) {
    e.respondWith(
      fetch(e.request).catch(() =>
        new Response(JSON.stringify({events:[]}), {
          headers: {'Content-Type': 'application/json'}
        })
      )
    );
    return;
  }

  // App shell → Cache first, dann Network
  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(resp => {
        // Neue Assets dynamisch cachen
        if (resp.ok && e.request.method === 'GET') {
          const clone = resp.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return resp;
      });
    })
  );
});
