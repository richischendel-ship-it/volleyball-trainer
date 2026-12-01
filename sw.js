// Bei jeder Änderung an der App VERSION hochzählen.
const VERSION = 'v46';
const SPEICHER = `volleyball-${VERSION}`;
const DATEIEN = ['./', 'index.html', 'style.css', 'app.js', 'logik.js', 'uebungen.js', 'animationen.js', 'orga.js', 'drei_d.js', 'rollen.js', 'szenen3d.js', 'aufwaermen3d.js', 'verteilen3d.js', 'skelett.js', 'technik-angriff.js', 'technik-abwehr.js', 'manifest.json', 'logo.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SPEICHER).then((c) => c.addAll(DATEIEN.map((d) => new Request(d, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  // Nur eigene alte Speicher löschen: Auf github.io teilen sich alle Projekte eine Adresse
  e.waitUntil(caches.keys()
    .then((k) => Promise.all(k.filter((n) => n !== SPEICHER && /^(volleyball-)?v\d+$/.test(n)).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});
// Erst der Speicher: startet auch bei schlechtem Empfang sofort und mischt keine Versionen.
// Updates kommen über eine neue VERSION, die App zeigt dann "Neu laden".
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // Auf dem eigenen PC (Test) immer frisch laden, der Speicher ist nur Reserve
  if (['localhost', '127.0.0.1'].includes(self.location?.hostname)) {
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request, { ignoreSearch: true })));
    return;
  }
  e.respondWith(
    caches.open(SPEICHER)
      .then((c) => c.match(e.request, { ignoreSearch: true }))
      .then((treffer) => treffer || fetch(e.request)),
  );
});
