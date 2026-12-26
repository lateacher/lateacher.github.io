/* La Teacher App: offline support.
   The page and the user list are fetched from the network first (so updates
   and access changes arrive), with the cached copy used when offline. */
const CACHE = 'lateacher-v27';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
/* dictionaries for the writing corrector: kept between versions */
const DICC = 'lateacher-dic-1';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
  caches.open(DICC).then(c => c.match('./diccionarios.js').then(h => h || c.add('./diccionarios.js'))).catch(() => {});
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== DICC).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === location.origin;
  // Firebase (login and user list) always goes straight to the network.
  if (!same && url.hostname !== 'www.gstatic.com') return;
  if (same && url.pathname.endsWith('users.json')) {
    e.respondWith(fetch(req, {cache: 'no-store'}).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./users.json', copy)); return res; })
      .catch(() => caches.match('./users.json')));
    return;
  }
  if (req.mode === 'navigate' || (same && url.pathname.endsWith('.html'))) {
    e.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); return res; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
