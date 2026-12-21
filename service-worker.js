'use strict';

// Bump the shell cache when the service-worker strategy or shell changes.
const CACHE_NAME = 'sweksha-shell-v5';
const SHELL_URLS = ['/', '/manifest.webmanifest', '/assets/sweksha-app-icon.svg', '/sweksha-mobile-growth.css', '/sweksha-mobile-growth.js'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL_URLS)).catch(() => undefined));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key.startsWith('sweksha-shell-') && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Keep navigation network-first so visitors receive current page content.
  // Retain the cached homepage as an offline fallback.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      }).catch(async () => (await caches.match(request)) || (await caches.match('/')) || Response.error())
    );
    return;
  }

  // Static assets: return a cached copy immediately, then refresh it in the
  // background. First-time requests use the network and populate the cache.
  if (/\.(?:css|js|svg|png|jpe?g|webp|woff2?)$/i.test(url.pathname)) {
    const refresh = fetch(request).then(response => {
      if (response && response.ok) {
        const copy = response.clone();
        return caches.open(CACHE_NAME).then(cache => cache.put(request, copy)).then(() => response);
      }
      return response;
    });

    event.waitUntil(refresh.then(() => undefined).catch(() => undefined));
    event.respondWith(
      caches.open(CACHE_NAME)
        .then(cache => cache.match(request))
        .then(cached => cached || refresh)
        .catch(() => refresh)
    );
  }
});
