// Service Worker para Deditos Cali Admin (PWA + Web Push en segundo plano)
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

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
