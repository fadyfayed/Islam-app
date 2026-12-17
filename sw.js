// Bewaart Hikma op de telefoon, zodat hij ook zonder internet opent. Gedownloade soera's spelen ook offline.
const V = 'islam-app-b6d338ee60';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png',
  'fonts/figtree-latin-400-normal.woff2', 'fonts/figtree-latin-600-normal.woff2', 'fonts/figtree-latin-700-normal.woff2',
  'fonts/amiri-quran-arabic-400-normal.woff2', 'data/quran-ar.json', 'data/quran-nl.json'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('islam-app-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // voordrachten die op de telefoon staan, komen uit de opslag; de rest gewoon van internet
  if (u.hostname === 'everyayah.com') {
    e.respondWith(caches.open('hikma-audio').then(c => c.match(r.url, {ignoreVary: true, ignoreSearch: true})).then(m => m || fetch(r)));
    return;
  }
  if (u.origin !== self.location.origin) return;
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const c = res.clone(); caches.open(V).then(x => x.put('index.html', c)); }
      return res;
    }).catch(() => caches.match('index.html', {ignoreSearch: true}).then(m => m || caches.match('./'))));
    return;
  }
  e.respondWith(caches.match(r, {ignoreSearch: true}).then(m => m || fetch(r).then(res => {
    if (res.ok) { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); }
    return res;
  })));
});
