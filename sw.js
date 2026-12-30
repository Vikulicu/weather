// Reely offline support. Pages and data are always fetched fresh when there is a connection.
const V = 'reely-1', LEAF = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/', FONT = 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';
const CORE = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'], EXTRA = [LEAF + 'leaflet.min.css', LEAF + 'leaflet.min.js', FONT];
const put = async (k, r) => { if (r && r.ok && r.type !== 'opaque') { const c = await caches.open(V); await c.put(k, r.clone()); } return r; };
self.addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(V); await c.addAll(CORE.map(u => new Request(u, { cache: 'reload' }))); await Promise.allSettled(EXTRA.map(async u => put(u, await fetch(u, { mode: 'cors' })))); await self.skipWaiting(); })()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== V && k.startsWith('reely-')) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  if (q.mode === 'navigate' && u.origin === location.origin) { // newest page first, saved copy after 4 seconds or offline
    const net = fetch(q).then(r => put('./', r)); e.waitUntil(net.catch(() => {}));
    e.respondWith((async () => { const slow = new Promise(r => setTimeout(r, 4000)); try { const r = await Promise.race([net, slow]); if (r) return r; } catch {} return (await caches.match('./')) || net; })()); return;
  }
  const fixed = u.origin === location.origin || u.hostname === 'cdnjs.cloudflare.com' || u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com'; if (!fixed) return; // forecasts are saved by the app; the feed is never stored
  e.respondWith((async () => { const hit = await caches.match(q.url), net = fetch(u.origin === location.origin ? q : new Request(q.url, { mode: 'cors', credentials: 'omit' })).then(r => put(q.url, r)); if (hit) { e.waitUntil(net.catch(() => {})); return hit; } return net; })());
});
