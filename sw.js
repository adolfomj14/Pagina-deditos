// Service Worker para Deditos Cali Admin & Domiciliario (PWA instalable + Web Push)
const CACHE_NAME = 'deditos-pwa-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Network-first con respaldo en caché para cumplir criterios PWA y evitar pantallas en blanco
  event.respondWith(
    fetch(req).then(res => {
      if (res && res.ok && (req.mode === 'navigate' || /\.(js|css|png|jpg|webmanifest)$/i.test(url.pathname))) {
        const copy = res.clone();
        caches.open(CACHE_NAME).then(c => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(req))
  );
});

self.addEventListener('push', event => {
  let data = { title: '🥢 Nuevo pedido · Deditos Cali', body: 'Revisa el panel Admin', tag: 'new-order', url: '/admin.html' };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch (e) { /* texto plano */ }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/assets/logo.jpg',
      badge: '/assets/logo.jpg',
      tag: data.tag || 'new-order',
      renotify: true,
      vibrate: [250, 100, 250],
      data: { url: data.url || '/admin.html' }
    })
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/admin.html';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const c of list) {
        if (c.url.includes('admin.html') && 'focus' in c) return c.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
    })
  );
});
