const scope = new URL(self.registration.scope);
const cachePrefix = 'field-service-shell:' + encodeURIComponent(scope.href) + ':';
const cacheName = cachePrefix + '0.8.0';
const index = new URL('index.html', scope);
const shell = new Map([
  ['index.html', ['text/html']],
  ['manifest.webmanifest', ['application/manifest+json', 'application/json', 'application/octet-stream']],
  ['icons/icon-192.png', ['image/png']],
  ['icons/icon-512.png', ['image/png']],
  ['icons/icon-maskable-512.png', ['image/png']],
  ['icons/apple-touch-icon.png', ['image/png']],
].map(([path, contentTypes]) => [new URL(path, scope).href, contentTypes]));

function cacheable(response, requestedUrl, contentTypes) {
  const contentType = (response.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
  return response.status === 200 && response.type === 'basic' && !response.redirected &&
    response.url === requestedUrl && contentTypes.includes(contentType);
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const entries = await Promise.all(Array.from(shell, async ([url, contentTypes]) => {
      const response = await fetch(url, { cache: 'reload', mode: 'same-origin', redirect: 'error' });
      if (!cacheable(response, url, contentTypes)) throw new Error('Unable to cache ' + url);
      return [url, response];
    }));
    const cache = await caches.open(cacheName);
    await Promise.all(entries.map(([url, response]) => cache.put(url, response)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(cachePrefix) && key !== cacheName)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function readCached(key) {
  try {
    return await (await caches.open(cacheName)).match(key);
  } catch {
    return undefined;
  }
}

async function networkFirst(request, url, cacheKey, navigation) {
  let response;
  try {
    response = await fetch(request, { cache: 'no-cache', mode: 'same-origin' });
  } catch {
    const cached = await readCached(cacheKey);
    if (cached) return cached;
    return new Response(navigation ? 'Open Field Service online to make it available offline.' : null, {
      status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
  if (response.status >= 500) return await readCached(cacheKey) || response;
  if (!url.search && cacheable(response, url.href, shell.get(cacheKey))) {
    try {
      await (await caches.open(cacheName)).put(cacheKey, response.clone());
    } catch {
      // The network response remains usable when offline storage is unavailable.
    }
  }
  return response;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('Authorization') || request.headers.has('Range')) return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin) return;
  const navigation = request.mode === 'navigate';
  if (navigation) {
    if (url.pathname !== scope.pathname && url.pathname !== index.pathname) return;
    event.respondWith(networkFirst(request, url, index.href, true));
  } else if (url.href !== index.href && shell.has(url.href)) {
    event.respondWith(networkFirst(request, url, url.href, false));
  }
});
