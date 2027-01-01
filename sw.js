// Funciona sem rede: guarda tudo na instalação; com rede, atualiza em segundo plano.
const CACHE = 'talao-v1';
const FILES = ['./', 'style.css', 'icons.js', 'motion.js', 'fatura.js', 'app.js', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'vendor/zxing.js', 'vendor/zxing_reader.wasm', 'vendor/jsqr.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), key = e.request.mode === 'navigate' ? './' : e.request, hit = await c.match(key);
    const net = fetch(e.request).then(r => { if (r.ok) c.put(key, r.clone()); return r; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  })());
});
