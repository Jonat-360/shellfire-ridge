// Shellfire Ridge offline cache. Bump VERSION when the game changes.
// This origin (jonat-360.github.io) is shared with other apps, so only ever touch caches named sfr-*.
const VERSION = 'sfr-v5';
const CORE = ['./', 'index.html', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sfr-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Never cache the app's settings file: the browser must always see the latest one.
  if (url.pathname.endsWith('.webmanifest')) { e.respondWith(fetch(req, {cache: 'no-store'})); return; }
  // The page itself: try the network first so updates arrive, fall back to cache offline.
  if (req.mode === 'navigate' || url.pathname.endsWith('index.html')) {
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(VERSION).then(c => c.put('index.html', cp)); return r; })
      .catch(() => caches.open(VERSION).then(c => c.match('index.html'))));
    return;
  }
  // Everything else (icons, fonts): cache first.
  e.respondWith(caches.open(VERSION).then(c => c.match(req)).then(hit => hit || fetch(req).then(r => {
    if (r.ok || r.type === 'opaque') { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); }
    return r;
  })));
});
