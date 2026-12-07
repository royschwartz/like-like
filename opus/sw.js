// Fresh files on every load (December 3, "Yes, change it": a reload on his phone should always
// get the newest version). GitHub Pages lets a browser keep each file for ten minutes
// (max-age=600), so a phone that had the game open went on showing the version before. This
// worker asks the server about every file of the site, each time, whether it has changed: when
// it hasn't, the answer is short (304) and the browser's copy is used; when it has, the new one
// comes. Only when the server can't be reached does it fall back on what the browser kept.
// It keeps nothing of its own. To take it away, publish a worker that unregisters itself:
// deleting this file would leave phones running the last copy of it.

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  if (new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(fetch(new Request(req, { cache: 'no-cache' })).catch(() => fetch(req)));
});
