// Hält die App offline bereit. Eine neue Nummer in version.js lädt alles frisch.
importScripts('version.js');
const NAME = 'ironman-' + self.APP_VERSION;
const FILES = ['./', 'index.html', 'version.js', 'data.js', 'plan.js', 'coach.js', 'food.js', 'pwa.js', 'views.js', 'more.js', 'app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('ironman-') && n !== NAME && n !== 'ironman-fonts').map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (u.origin !== location.origin && !font) return;
  e.respondWith((async () => {
    const hit = await caches.match(e.request, { ignoreSearch: !font }) || (e.request.mode === 'navigate' && await caches.match('index.html'));
    if (hit) return hit;
    const r = await fetch(e.request);
    if (font && (r.ok || r.type === 'opaque')) (await caches.open('ironman-fonts')).put(e.request, r.clone());
    return r;
  })());
});
