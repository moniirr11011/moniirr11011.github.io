/* একবার খুললে ইন্টারনেট ছাড়াও খোলে। আগে নতুনটা খোঁজে, না পেলে রাখা কপি দেয় */
const V = 'hk-2b2d9917a9', F = ['./', 'index.html', 'bn.woff2', 'en.woff2', 'engine.js', 'icons.js', 'core.js', 'forms.js', 'reports.js', 'plans.js', 'extra.js', 'cloud.js', 'pages.js', 'web.js', 'icon-192.png', 'manifest.json'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F.map(x => new Request(x, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('hk-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return; e.respondWith(caches.open(V).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request).catch(() => caches.match('index.html')))); });
