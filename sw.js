// Дозволяє застосунку працювати без інтернету.
const C = 'grimoire-13';
const F = ['./', 'index.html', 'style.css', 'data.js', 'mon_data.js', 'desc_en.js', 'rules.js', 'combat.js', 'newbie.js', 'loot.js', 'heroes.js', 'master.js', 'adv_data.js', 'adv.js', 'sound.js', 'music.js', 'ui.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(k => Promise.all(k.filter(x => x.startsWith('grimoire-') && x !== C).map(x => caches.delete(x))))
  .then(() => self.clients.claim())));
// Спершу мережа (щоб бачити оновлення), а без мережі беремо збережене.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
