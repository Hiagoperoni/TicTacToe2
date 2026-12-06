/**
 * Service Worker PWA (SPEC-006 A2; SPEC-013 corrige atualização).
 * - Navegação / index.html: REDE PRIMEIRO (cache só offline) — antes era cache-first
 *   e o app ficava preso na versão antiga depois de cada deploy.
 * - /assets/* (nomes com hash, imutáveis) e ícones: cache primeiro.
 */
const CACHE_NAME = 'uttt-shell-v2';
const SHELL_ASSETS = ['/', '/index.html', '/manifest.webmanifest', '/icons/icon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function networkFirst(request) {
  return fetch(request)
    .then((response) => {
      if (response.ok) {
        const clone = response.clone();
        void caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', clone));
      }
      return response;
    })
    .catch(() => caches.match('/index.html').then((cached) => cached || caches.match('/')));
}

function cacheFirst(request, url) {
  return caches.match(request).then((cached) => {
    if (cached) return cached;
    return fetch(request).then((response) => {
      if (response.ok && (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/'))) {
        const clone = response.clone();
        void caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
      }
      return response;
    });
  });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const isPage = request.mode === 'navigate' || url.pathname === '/' || url.pathname === '/index.html';
  event.respondWith(isPage ? networkFirst(request) : cacheFirst(request, url));
});
