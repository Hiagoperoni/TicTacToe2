/**
 * Service Worker PWA (SPEC-006 A2; SPEC-013 corrige atualização).
 * - Navegação / index.html: REDE PRIMEIRO (cache só offline) — antes era cache-first
 *   e o app ficava preso na versão antiga depois de cada deploy.
 * - /assets/* (nomes com hash, imutáveis) e ícones: cache primeiro.
 * - SPEC-022: durante uma publicação, o servidor pode responder a página no lugar de um
 *   arquivo que ainda não chegou. Essa resposta nunca é guardada nem reaproveitada.
 */
const CACHE_NAME = 'uttt-shell-v4';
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

/** Arquivo de verdade: chegou bem e não é a página inicial no lugar dele. */
function isAsset(response) {
  return response !== undefined && response.ok && !(response.headers.get('content-type') || '').includes('text/html');
}

function cacheFirst(request, url) {
  return caches.match(request).then((cached) => {
    if (isAsset(cached)) return cached;
    return fetch(request).then((response) => {
      if (isAsset(response) && (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/'))) {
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
