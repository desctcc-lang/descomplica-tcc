// Recebe as notificações com a tela fechada.
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch { /* aviso sem texto */ }
  e.waitUntil(self.registration.showNotification(m.titulo || 'Levaí entregas', { body: m.texto || 'Abra para ver a novidade.', icon: 'icone.png', vibrate: [200, 100, 200, 100, 200] }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l.length ? l[0].focus() : clients.openWindow('./')));
});
