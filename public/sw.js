// Service worker do Agente Sem Shell (baseline A29).
// Shell network-first (bateria adversarial corrigida aparece na mesma
// visita; cache so reserva offline), asset com hash cache-first, resto
// sem cache. isShell exato por caminho relativo ao scope: './' virando
// '' fazia endsWith('') sempre verdadeiro (quintupla 17/12).
const CACHE_NAME = 'agente-sem-shell-v1';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './frame-buster.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
];
const SHELL_PATHS = new Set(SHELL.map((p) => p.replace('./', '')));

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const scopePath = new URL(self.registration.scope).pathname;
  const rel = url.pathname.startsWith(scopePath) ? url.pathname.slice(scopePath.length) : null;
  if (rel === null) return;
  const isShell = SHELL_PATHS.has(rel);
  const isAsset = /^assets\/[^/]+\.(js|css|png|woff2?)$/.test(rel);
  if (!isShell && !isAsset) return;
  if (isAsset) {
    event.respondWith(
      caches.match(request).then((cached) => cached ?? fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })),
    );
    return;
  }
  event.respondWith(
    fetch(request).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
      }
      return response;
    }).catch(() => caches.match(request, { ignoreSearch: true })
      .then((cached) => cached ?? Promise.reject(new Error('offline')))),
  );
});
