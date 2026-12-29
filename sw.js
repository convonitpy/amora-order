/* ZenHub phone alerts. Shows order alerts sent by ZenHub; it does not store or change any page. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(m.title || 'ZenHub order update', {body: m.body || 'Open to see your order.', tag: m.tag || 'zenhub', renotify: true, requireInteraction: !!m.keep, icon: '/img/icon-192.png', vibrate: [400, 150, 400, 150, 400], data: {url: m.url || '/'}}));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const u = new URL(e.notification.data?.url || '/', self.location.origin);
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({type: 'window', includeUncontrolled: true}), shop = u.pathname === '/shop.html';
    const c = list.find(x => { const p = new URL(x.url).pathname; return shop ? p === '/shop.html' : p === '/' || p === '/index.html'; });
    if (c) { await c.focus(); if (!shop && c.navigate) await c.navigate(u.href).catch(() => {}); } else await self.clients.openWindow(u.href);
  })());
});
