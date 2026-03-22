// ─── SERVICE WORKER – Zeiterfassung PWA ───────────────────────────────────────
const CACHE_NAME = 'zeiterfassung-v1';
const ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&family=IBM+Plex+Sans:wght@300;400;600;700&display=swap'
];

// Installation: alle Assets cachen
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(ASSETS).catch(() => {
        // Fonts können scheitern wenn offline – kein Problem
      });
    })
  );
  self.skipWaiting();
});

// Aktivierung: alte Caches löschen
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

// Fetch: Cache-First für eigene Assets, Network-First für alles andere
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // Nur GET-Anfragen cachen
  if (event.request.method !== 'GET') return;

  // Supabase & externe APIs immer live
  if (url.hostname.includes('supabase') || url.hostname.includes('wa.me')) return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        // Erfolgreiche Antworten cachen
        if (response && response.status === 200 && response.type !== 'opaque') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => {
        // Offline-Fallback: index.html zurückgeben
        if (event.request.destination === 'document') {
          return caches.match('/index.html');
        }
      });
    })
  );
});
