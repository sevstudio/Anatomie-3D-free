// Hors ligne : le réseau d'abord pour la page, le cache d'abord pour les fichiers versionnés, cache rafraîchi en arrière-plan pour les modèles.
const CACHE = 'anatomie-3d-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((c) => c.startsWith('anatomie-3d-') && c !== CACHE).map((c) => caches.delete(c)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const reseau = () => fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(CACHE).then((x) => x.put(e.request, c))); } return r; });
  if (e.request.mode === 'navigate') { e.respondWith(reseau().catch(() => caches.match(e.request, { ignoreSearch: true }))); return; }
  e.respondWith(caches.match(e.request).then((c) => { if (!c) return reseau(); if (!u.pathname.includes('/assets/')) e.waitUntil(reseau().catch(() => {})); return c; }));
});
