/* DayPebbles Games service worker: offline app shell + cached fonts.
   Bump VERSION when any shell file changes so devices pick up the update.
   All DayPebbles apps can share one origin, so this worker only touches
   caches named 'daypebbles-games-*' and only handles URLs in its own folder. */
const VERSION = 'daypebbles-games-v24';
const SHELL = ['./fonts/fonts.css', './fonts/nunito_v32_XRXV3I6Li01BKofIO-aBTMnFcQIG.woff2', './fonts/nunito_v32_XRXV3I6Li01BKofINeaBTMnFcQ.woff2', './fonts/vazirmatn_v16_Dxxo8j6PP2D_kU2muijlGMWWIGroe7ll.woff2', './fonts/vazirmatn_v16_Dxxo8j6PP2D_kU2muijlE8WWIGroe7ll.woff2', './fonts/vazirmatn_v16_Dxxo8j6PP2D_kU2muijlHcWWIGroew.woff2', './', './index.html', './manifest.json', './icon.svg', './icon-192.png', './icon-512.png'];
const VOICE = 'dpgames-voice-2';   /* kept across app versions so the voice is downloaded once: bump when voice/en changes */
const BASE = new URL('./', self.location).pathname;
const INDEX = new URL('./index.html', self.location).href;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(k => (k.startsWith('daypebbles-games-') && k !== VERSION) || (k.startsWith('dpgames-voice-') && k !== VOICE) || /^dp-games-v\d+$/.test(k))
    .map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* Natural-voice pack: the page asks once it is idle; pack.json and its files are cached, a few at a time. */
async function cacheVoice(){
  const c = await caches.open(VOICE), base = new URL('voice/en/', self.location).href;
  try { const r = await fetch(base + 'pack.json', {cache: 'no-cache'}); if (r.ok) await c.put(base + 'pack.json', r); } catch (x) {}   /* the list may have grown; the joined files never change once made */
  const {files} = await (await c.match(base + 'pack.json')).json();
  for (let i = 0; i < files.length; i += 4) await Promise.all(files.slice(i, i + 4).map(async f => { try { if (!(await c.match(base + f))) await c.add(base + f); } catch (x) {} }));
}
self.addEventListener('message', e => { if (e.data && e.data.type === 'voice') e.waitUntil(cacheVoice().catch(() => {})); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const fonts = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (url.origin === self.location.origin && !url.pathname.startsWith(BASE)) return; // other apps have their own workers
  if (url.origin !== self.location.origin && !fonts) return;
  if (url.origin === self.location.origin && url.pathname.startsWith(BASE + 'voice/')) {   // voice clips: own long-lived cache, whole files
    if (url.pathname.endsWith('/pack.json')) { e.respondWith(caches.open(VOICE).then(c => fetch(req.url, {cache: 'no-cache'}).then(r => { if (r && r.ok) c.put(req.url, r.clone()); return r; }).catch(() => c.match(req.url)))); return; }   // the list: newest first, saved copy when offline
    e.respondWith(caches.open(VOICE).then(c => c.match(req.url).then(hit => hit || fetch(req.url).then(r => { if (r && r.ok) c.put(req.url, r.clone()); return r; }))));
    return;
  }
  const mine = () => caches.open(VERSION);
  // Pages: network first so updates arrive, cached copy when offline.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { if (r.ok && !r.redirected) { const c = r.clone(); mine().then(x => x.put(INDEX, c)); } return r; })
      .catch(() => mine().then(x => x.match(INDEX)).then(plain)));
    return;
  }
  // Own files and Google Fonts: cache first, fill cache on first use.
  e.respondWith(mine().then(x => x.match(req)).then(hit => hit || fetch(req).then(r => {
    if (r && (r.ok || r.type === 'opaque')) { const c = r.clone(); mine().then(x => x.put(req, c)); }
    return r;
  })));
});

/* a saved page that came through a redirect is refused by browsers: hand over a plain copy */
function plain(r) { return r && r.redirected ? r.blob().then(b => new Response(b, { headers: r.headers })) : r; }
