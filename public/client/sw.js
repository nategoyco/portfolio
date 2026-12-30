// Client portal service worker: shows push notifications and opens the right project when one is tapped.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json() } catch { d = { title: 'Client portal', body: e.data ? e.data.text() : '' } }
  e.waitUntil(self.registration.showNotification(d.title || 'Client portal', { body: d.body || '', icon: d.icon || '/img/icon.png', badge: '/img/icon.png', tag: d.tag, renotify: !!d.tag, data: { url: d.url || '/client/' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || '/client/', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    const w = ws.find(w => /^\/client(\/|$)/.test(new URL(w.url).pathname));
    if (w) return w.focus().then(f => (f || w).postMessage({ open: url })).catch(() => self.clients.openWindow(url));
    return self.clients.openWindow(url);
  }));
});
