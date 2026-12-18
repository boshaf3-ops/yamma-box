// يما بوكس: كل تحديث يظهر أول ما تنفتح اللعبة — نتأكد من الملفات مع الموقع بدل ما ناخذها من الكاش.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // بدون نت نرجع للنسخة المحفوظة
  e.respondWith(fetch(req, { cache: 'no-cache' }).catch(() => fetch(req, { cache: 'force-cache' })));
});
