/* DayPebbles – My Day service worker: offline app shell + natural-voice clips + cached fonts */
const CACHE = 'daypebbles-routine-v17';
const SHELL = ['./fonts/fonts.css', './fonts/andika_v27_mem_Ya6iyW-LwqgwZLYQeL8WVfBt.woff2', './fonts/andika_v27_mem_Ya6iyW-LwqgwarYQeL8WVQ.woff2', './fonts/andika_v27_mem8Ya6iyW-Lwqg40ZMFW50bf8pkAp6a.woff2', './fonts/andika_v27_mem8Ya6iyW-Lwqg40ZMFVZ0bf8pkAg.woff2', './', './index.html', './manifest.json', './icon.svg', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(SHELL);
    /* the built-in voice pack: index.json lists every clip */
    try {
      const r = await fetch('./voice/en/index.json'); if (!r.ok) return;
      await c.put('./voice/en/index.json', r.clone());
      const j = await r.json(), files = Object.values(j.clips || j).filter(f => typeof f === 'string');
      for (let i = 0; i < files.length; i += 40) await c.addAll(files.slice(i, i + 40).map(f => './voice/en/' + f));
    } catch (err) {}
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('daypebbles-routine-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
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
