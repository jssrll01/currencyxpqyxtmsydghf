/* sys4 service worker. The build step injects the precache list and build id. */
const PRECACHE_LIST = "__PRECACHE_LIST__";
const BUILD = '__BUILD_ID__';
const LIST = Array.isArray(PRECACHE_LIST) ? PRECACHE_LIST : ['/'];
const PRECACHE = 'sys4-precache-' + BUILD;
const RUNTIME = 'sys4-runtime-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(PRECACHE).then((cache) =>
      Promise.all(LIST.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() => null)))
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keep = [PRECACHE, RUNTIME];
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith('sys4-') && !keep.includes(n)).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

async function handleNavigation(req) {
  try {
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 4000));
    const res = await Promise.race([fetch(req), timeout]);
    const type = res && res.headers ? res.headers.get('content-type') || '' : '';
    if (res && res.ok && type.includes('text/html')) {
      const cache = await caches.open(PRECACHE);
      cache.put('/', res.clone()).catch(() => {});
    }
    return res;
  } catch (err) {
    const cached = (await caches.match('/', { ignoreSearch: true })) || (await caches.match('/index.html'));
    return cached || new Response('You are offline.', { status: 503, headers: { 'Content-Type': 'text/plain' } });
  }
}

async function handleAsset(req) {
  const cached = await caches.match(req);
  if (cached) return cached;
  try {
    const res = await fetch(req);
    if (res && res.ok && res.type === 'basic') {
      const cache = await caches.open(RUNTIME);
      cache.put(req, res.clone()).catch(() => {});
    }
    return res;
  } catch (err) {
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/sw.js') return;
  if (req.mode === 'navigate') {
    event.respondWith(handleNavigation(req));
    return;
  }
  event.respondWith(handleAsset(req));
});
