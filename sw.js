const CACHE = 'marquesina-v1.0.0';
const FILES = ['./', 'index.html', 'version.json', 'manifest.webmanifest', 'favicon.png',
  'fonts/unbounded.woff2', 'fonts/rubik.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  // Otras apps comparten este dominio: solo se borran las cachés de La Marquesina.
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('marquesina-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const fresh = e.request.mode === 'navigate' || /(index\.html|version\.json)$/.test(url.pathname);
  e.respondWith((async () => {
    const c = await caches.open(CACHE), key = fresh ? url.pathname : e.request;
    if (!fresh) { const hit = await c.match(key); if (hit) return hit; }
    try {
      const r = await fetch(e.request, fresh ? { cache: 'no-store' } : {});
      if (r.ok) e.waitUntil(c.put(key, r.clone()));
      return r;
    } catch (err) {
      const hit = await c.match(key) || (e.request.mode === 'navigate' && await c.match('index.html'));
      if (hit) return hit;
      throw err;
    }
  })());
});
