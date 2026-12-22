/* DayPebbles – Talk service worker: offline app shell + cached fonts + natural voice clips */
const CACHE = 'daypebbles-talk-v11';
const VCACHE = 'daypebbles-talk-voice-1';   // natural voice clips (voice/en/); bump only when the clips change
const HCACHE = 'daypebbles-talk-help-1';    // the how-to video (help/); bump only when the video changes
const SHELL = ['./fonts/fonts.css', './fonts/andika_v27_mem_Ya6iyW-LwqgwZLYQeL8WVfBt.woff2', './fonts/andika_v27_mem_Ya6iyW-LwqgwarYQeL8WVQ.woff2', './fonts/andika_v27_mem8Ya6iyW-Lwqg40ZMFW50bf8pkAp6a.woff2', './fonts/andika_v27_mem8Ya6iyW-Lwqg40ZMFVZ0bf8pkAg.woff2', './', './index.html', './manifest.json', './icon.svg', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './voice/en/index.json', './help/how-it-works.jpg'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
/* the natural voice (voice/en/pack.json + pack.mp3, ~17 MB) is kept in its own cache, so app updates
   don't download it again; fetched after install, and again on start if it was cut off */
const VOICE = ['./voice/en/pack.json', './voice/en/pack.mp3'];
let voiceRun = null;
function cacheVoice() {
  if (!voiceRun) voiceRun = caches.open(VCACHE).then(async c => {
    for (const u of VOICE) if (!(await c.match(u))) { const r = await fetch(u); if (r.ok) await c.put(u, r); }
    const h = await caches.open(HCACHE), v = './help/how-it-works.mp4';
    if (!(await h.match(v))) { const r = await fetch(v); if (r.ok) await h.put(v, r); }
  }).catch(() => {}).finally(() => { voiceRun = null; });
  return voiceRun;
}
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('daypebbles-talk-') && k !== CACHE && k !== VCACHE && k !== HCACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()).then(() => cacheVoice()));
});
self.addEventListener('message', e => { if (e.data === 'cache-voice') e.waitUntil(cacheVoice()); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;   // pieces of a video can't be kept
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameOrigin && !isFont) return;
  if (req.mode === 'navigate') {
    // network first so updates arrive, cached page when offline
    e.respondWith(fetch(req).then(r => { if (r.ok && !r.redirected) { const c = r.clone(); caches.open(CACHE).then(x => x.put('./index.html', c)); } return r; })
      .catch(() => caches.match('./index.html').then(plain)));
    return;
  }
  // natural voice: cache first (bump VCACHE when the clips change)
  if (sameOrigin && /\/voice\/en\/pack\.(json|mp3)$/.test(url.pathname)) {
    e.respondWith(caches.open(VCACHE).then(async c => (await c.match(req, { ignoreSearch: true })) || fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; })));
    return;
  }
  if (sameOrigin && /\/help\/how-it-works\.mp4$/.test(url.pathname)) {
    e.respondWith(caches.open(HCACHE).then(async c => (await c.match(req, { ignoreSearch: true })) || fetch(req)));
    return;
  }
  // stale-while-revalidate for everything else
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req);
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
/* reminder notifications: open or focus the app */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) if ('focus' in c) return c.focus();
    return self.clients.openWindow('./index.html#day');
  }));
});

/* a saved page that came through a redirect is refused by browsers: hand over a plain copy */
function plain(r) { return r && r.redirected ? r.blob().then(b => new Response(b, { headers: r.headers })) : r; }
