// Çevrimdışı kullanım: önce ağ (yeni sürüm hemen gelsin), ağ yoksa ya da yavaşsa kayıtlı kopya.
const DEPO = 'piyano-2';
const ONEK = 'piyano-';

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const liste = await (await fetch('dosyalar.json', { cache: 'no-store' })).json();
    const depo = await caches.open(DEPO);
    await depo.addAll(liste.map((y) => new Request(y, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith(ONEK) && k !== DEPO) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const depo = await caches.open(DEPO), kayitli = await depo.match(e.request, { ignoreSearch: true });
    const ag = fetch(e.request, { cache: 'no-cache' }).then((y) => { if (y.ok) depo.put(e.request, y.clone()); return y; });
    if (!kayitli) return ag;
    ag.catch(() => {});
    return Promise.race([ag.then((y) => (y.ok ? y : kayitli)).catch(() => kayitli), new Promise((t) => setTimeout(() => t(kayitli), 2500))]);
  })());
});
