// Hors ligne : à la première visite, tout le site est copié sur l'appareil. Une nouvelle version ne reprend que les fichiers changés,
// et ne remplace l'ancienne qu'une fois l'application fermée : une page ouverte garde ainsi des fichiers qui vont ensemble.
const CACHE = 'anatomie-3d-fichiers';
const FICHIERS = {}; // chemin → empreinte, rempli à la compilation par vite.config.ts
const cle = (f) => new URL(`${f}?v=${FICHIERS[f]}`, registration.scope).href;
const copier = async () => {
  const cache = await caches.open(CACHE);
  await Promise.all(Object.keys(FICHIERS).map(async (f) => {
    if (await cache.match(cle(f))) return;
    const r = await fetch(cle(f), { cache: 'no-cache' }); // l'empreinte dans l'adresse évite l'ancienne copie d'un cache intermédiaire
    if (!r.ok) throw new Error(`${f} : ${r.status}`);
    await cache.put(cle(f), new Response(r.body, { headers: r.headers })); // une réponse redirigée serait refusée pour ouvrir la page
  }));
};
const nettoyer = async () => {
  for (const c of await caches.keys()) if (c.startsWith('anatomie-3d-') && c !== CACHE) await caches.delete(c);
  const cache = await caches.open(CACHE), utiles = new Set(Object.keys(FICHIERS).map(cle));
  for (const r of await cache.keys()) if (!utiles.has(r.url)) await cache.delete(r);
};
self.addEventListener('install', (e) => e.waitUntil(copier()));
self.addEventListener('activate', (e) => e.waitUntil(nettoyer().then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const page = e.request.url.split(/[?#]/)[0], f = page.startsWith(registration.scope) ? page.slice(registration.scope.length) || 'index.html' : '';
  if (e.request.method !== 'GET' || !Object.hasOwn(FICHIERS, f)) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(cle(f))).then((r) => r ?? fetch(e.request)));
});
