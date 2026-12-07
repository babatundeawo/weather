const V = 'harmattan-v1';
const SHELL = ['./', 'index.html', 'styles.css', 'theme.js', 'app.js', 'config.js', 'offline.html', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(SHELL))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(x => { if (x.ok) { const cp = x.clone(); caches.open(V).then(c => c.put('index.html', cp)); } return x; })
      .catch(() => caches.match('index.html').then(m => m || caches.match('offline.html'))));
    return;
  }
  if (u.pathname.endsWith('/config.js')) {
    e.respondWith(fetch(r).then(x => { if (x.ok) { const cp = x.clone(); caches.open(V).then(c => c.put(r, cp)); } return x; }).catch(() => caches.match(r)));
    return;
  }
  e.respondWith(caches.open(V).then(async c => {
    const m = await c.match(r);
    const n = fetch(r).then(x => { if (x.ok) c.put(r, x.clone()); return x; }).catch(() => m);
    return m || n;
  }));
});
