const CACHE_NAME = 'meus-ingressos-v15';

const ASSETS = [
  './',
  './index.html',
  './ingresso.html',
  './admin.html',
  './login.html',
  './home.css',
  './style.css',
  './admin.css',
  './login.css',
  './main.css',
  './ingresso.js',
  './admin.js',
  './auth.js',
  './admin-devices.js',
  './defaults.js',
  './data.js',
  './manifest.json',
  './assets/icon-16.png',
  './assets/icon-32.png',
  './assets/icon-72.png',
  './assets/icon-144.png',
  './assets/icon-152.png',
  './assets/icon-192.png',
  './assets/icon-384.png',
  './assets/icon-512.png',
  './assets/new.png',
  './assets/quentro.png',
  './assets/stb.png',
  './assets/ticketmaster.png',
  './assets/qr1.png',
  './assets/qr2.png',
  './assets/qr3.png',
  './assets/qr4.png',
  './assets/qr5.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => Promise.allSettled(ASSETS.map(url => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.allSettled(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isApi(url) {
  return url.pathname.startsWith('/api/');
}

function offlineFallback() {
  return new Response('<h1>Você está offline</h1>', {
    status: 503,
    statusText: 'Offline',
    headers: { 'Content-Type': 'text/html; charset=utf-8' }
  });
}

self.addEventListener('fetch', (event) => {
  const request = event.request;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (isApi(url)) return;
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy)).catch(() => {});
          return response;
        })
        .catch(() => caches.match(request) || caches.match('./index.html'))
        .then(cached => cached || offlineFallback())
    );
    return;
  }

  event.respondWith(
    caches.match(request)
      .then(cached => cached || fetch(request).catch(() => offlineFallback()))
  );
});

self.addEventListener('push', (event) => {
  if (!event.data) return;

  try {
    const data = event.data.json();
    const options = {
      body: data.body,
      icon: data.icon || './assets/icon-192.png',
      badge: data.badge || './assets/icon-192.png',
      data: data.data,
      actions: [{ action: 'open', title: 'Abrir Painel' }]
    };

    event.waitUntil(
      self.registration.showNotification(data.title || 'Nova notificação', options)
    );
  } catch (error) {
    console.error('[sw] Falha ao processar push:', error.message || error);
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  if (event.action === 'open' || !event.action) {
    event.waitUntil(
      self.clients.openWindow(event.notification.data.url || './')
    );
  }
});