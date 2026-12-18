/* BETHAL service worker: works without signal, and shows the reminders. */
const V = 'bethal-v1';
const SHELL = ['./', './index.html', './css/look.css', './css/layout.css', './vendor/supabase.js', './js/config.js', './js/app.js', './js/store.js', './js/rules.js', './js/look.js', './manifest.webmanifest', './icons/icon-192.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  /* only our own old caches: tinovil.github.io is shared with other apps */
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('bethal-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (u.hostname.endsWith('supabase.co')) return;                       // data: always live
  const fonts = u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com';
  if (!fonts && u.origin !== location.origin) return;
  if (r.mode === 'navigate') {                                          // the page: newest when there is signal
    e.respondWith(fetch(r).then(res => { const c = res.clone(); caches.open(V).then(x => x.put('./index.html', c)); return res; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(r).then(hit => {                           // the rest: from the phone, refreshed in the background
    const net = fetch(r).then(res => { if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); } return res; }).catch(() => hit);
    return hit || net;
  }));
});

self.addEventListener('push', e => {
  let m = {}; try { m = e.data ? e.data.json() : {}; } catch { m = { title: 'BETHAL', body: e.data ? e.data.text() : '' }; }
  const opts = { body: m.body || '', tag: m.tag || undefined, renotify: !!m.tag, icon: './icons/icon-192.png', badge: './icons/badge-96.png', data: { url: m.url || './' }, actions: (m.actions || []).slice(0, 2) };
  e.waitUntil(self.registration.showNotification(m.title || 'BETHAL', opts));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  let url = (e.notification.data && e.notification.data.url) || './';
  if (e.action === 'in' || e.action === 'out') url = './?dinner=' + e.action;
  const abs = new URL(url, self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => x.url.startsWith(self.registration.scope));
    if (c) { c.postMessage({ url: abs }); return c.focus(); }
    return self.clients.openWindow(abs);
  }));
});
