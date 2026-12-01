/**
 * EduQuest Service Worker (GitHub Pages Subpath Compatible)
 * Caches core app shell & curriculum JSON files (Grades 1-6) using relative paths.
 */

const CACHE_NAME = 'eduquest-cache-v7';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './css/components.css',
  './js/app.js',
  './js/router.js',
  './js/storage.js',
  './js/sound.js',
  './js/visuals.js',
  './js/progress.js',
  './js/gamification.js',
  './js/learning-engine.js',
  './js/quiz-engine.js',
  './data/catalog.json',
  './data/grade-1/mathematics.json',
  './data/grade-1/bahasa-indonesia.json',
  './data/grade-1/ipas.json',
  './data/grade-2/mathematics.json',
  './data/grade-2/bahasa-indonesia.json',
  './data/grade-2/ipas.json',
  './data/grade-3/mathematics.json',
  './data/grade-3/bahasa-indonesia.json',
  './data/grade-3/ipas.json',
  './data/grade-4/mathematics.json',
  './data/grade-4/bahasa-indonesia.json',
  './data/grade-4/ipas.json',
  './data/grade-5/mathematics.json',
  './data/grade-5/bahasa-indonesia.json',
  './data/grade-5/ipas.json',
  './data/grade-6/mathematics.json',
  './data/grade-6/bahasa-indonesia.json',
  './data/grade-6/ipas.json',
  './assets/icons/favicon.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/images/mascot-kiko.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((oldKey) => caches.delete(oldKey))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') {
    return;
  }

  const requestUrl = new URL(event.request.url);
  if (requestUrl.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        // Refresh cache in background for fresh curriculum data
        fetch(event.request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.ok) {
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, networkResponse.clone()));
            }
          })
          .catch(() => {});
        return cachedResponse;
      }

      return fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return networkResponse;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
