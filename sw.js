// Bewaart Hikma op de telefoon, zodat hij ook zonder internet opent. Gedownloade soera's spelen ook offline.
const V = 'islam-app-a4f81e6bf4';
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
  if (u.hostname === 'everyayah.com' || u.hostname.endsWith('quranicaudio.com')) {
    e.respondWith(fromStore(r));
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

// een opgeslagen opname, met stukjes (range) zodat doorspoelen in een lange soera werkt
async function fromStore(r) {
  const c = await caches.open('hikma-audio'), m = await c.match(r.url, {ignoreVary: true, ignoreSearch: true});
  if (!m) return fetch(r);
  const rg = r.headers.get('range'), x = rg && /bytes=(\d*)-(\d*)/.exec(rg);
  if (!x || m.type === 'opaque') return m;
  const b = await m.blob();
  let s = x[1] === '' ? Math.max(0, b.size - +x[2]) : +x[1], e = x[1] !== '' && x[2] !== '' ? +x[2] : b.size - 1;
  e = Math.min(e, b.size - 1);
  if (s > e) return new Response(null, {status: 416, headers: {'Content-Range': `bytes */${b.size}`}});
  return new Response(b.slice(s, e + 1), {status: 206, headers: {'Content-Type': m.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${s}-${e}/${b.size}`, 'Content-Length': String(e - s + 1), 'Accept-Ranges': 'bytes'}});
}
