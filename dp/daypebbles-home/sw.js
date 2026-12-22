/* DayPebbles Home service worker: offline shell. Bump CACHE when a file changes. */
const CACHE = 'daypebbles-home-v4';
const SHELL = ['./fonts/fonts.css', './fonts/nunito_v32_XRXV3I6Li01BKofIO-aBTMnFcQIG.woff2', './fonts/nunito_v32_XRXV3I6Li01BKofINeaBTMnFcQ.woff2', './fonts/vazirmatn_v16_Dxxo8j6PP2D_kU2muijlGMWWIGroe7ll.woff2', './fonts/vazirmatn_v16_Dxxo8j6PP2D_kU2muijlE8WWIGroe7ll.woff2', './fonts/vazirmatn_v16_Dxxo8j6PP2D_kU2muijlHcWWIGroew.woff2', './', './index.html', './manifest.json', './icon.svg', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('daypebbles-home-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (url.origin !== self.location.origin && !isFont) return;
  if (url.origin === self.location.origin && !url.pathname.startsWith(new URL('./', self.location).pathname)) return; // other apps have their own workers
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { if (r.ok && !r.redirected) { const c = r.clone(); caches.open(CACHE).then(x => x.put('./index.html', c)); } return r; }).catch(() => caches.match('./index.html').then(plain)));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req);
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});

/* a saved page that came through a redirect is refused by browsers: hand over a plain copy */
function plain(r) { return r && r.redirected ? r.blob().then(b => new Response(b, { headers: r.headers })) : r; }
