// Дозволяє застосунку працювати без інтернету.
const C = 'grimoire-24';
const F = ['./', 'index.html', 'style.css', 'data.js', 'mon_data.js', 'desc_en.js', 'full_data.js', 'rules.js', 'combat.js', 'newbie.js', 'loot.js', 'heroes.js', 'master.js', 'adv_data.js', 'adv.js', 'secret.js', 'guide.js', 'maker.js', 'advice.js', 'ui.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
// Сервер іноді віддає порожній файл із кодом 200. Такий не зберігаємо й не показуємо.
const good = r => r.ok && r.headers.get('content-length') !== '0';
const take = u => fetch(new Request(u, { cache: 'reload' })).then(r => good(r) ? r : fetch(u + '?n=' + Date.now(), { cache: 'reload' })).then(r => { if (!good(r)) throw Error('порожній файл ' + u); return r; });
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => Promise.all(F.map(u => take(u).then(r => c.put(u, r))))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(k => Promise.all(k.filter(x => x.startsWith('grimoire-') && x !== C).map(x => caches.delete(x))))
  .then(() => self.clients.claim())));
// Спершу мережа (щоб бачити оновлення), а без мережі беремо збережене.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (good(r)) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); return r; }
    return r.ok ? caches.match(e.request, { ignoreSearch: true }).then(k => k || r) : r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
