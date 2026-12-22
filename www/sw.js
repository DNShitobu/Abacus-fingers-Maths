/* Offline cache for the web version. The Android app bundles these files and does not need it. */
const V = 'af-v3';
const TONES = ['honey', 'caramel', 'chestnut', 'cocoa', 'espresso', 'ebony'];
const FILES = ['./', 'index.html', 'css/app.css', 'js/app.js', 'content/lessons.json', 'locales/en.json', 'locales/fr.json', 'locales/dag.json', 'manifest.webmanifest', 'assets/icon.svg'];
TONES.forEach((t) => { for (let v = 0; v <= 9; v++) FILES.push('assets/hands/' + t + '/' + v + '.webp'); });
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => { e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request))); });
