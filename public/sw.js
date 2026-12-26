/*
 * MOUTHFEEL service worker. It lives at the address where an older, cache-first worker lived, so it has two jobs:
 *
 * 1. Takeover. A returning visitor is first shown the old game out of the old cache. That old page still registers this
 *    file, so this worker installs at once, throws the old cache away and sends the open page to the network, once.
 * 2. Freshness. Pages come from the network first, so a deploy is visible on the very next visit. Files under assets/
 *    have a hash in their name and never change, so they come from the cache first. One visit is enough to play offline.
 *
 * Nothing here knows the address of the site: everything hangs off the scope of the registration.
 */
const CACHE = 'mouthfeel-v1';
const BASE = self.registration.scope;
const SHELL = new URL('./', BASE).href;
const ASSETS = new URL('assets/', BASE).href;
/** On a network that is up but not answering, show the kept page after this long. */
const PATIENCE = 8000;

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    (async () => {
      // Someone is looking at the old game right now. Fill the larder later.
      if ((await leftovers()).length) return;
      await stock(await ask(SHELL));
    })().catch(() => undefined),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const old = await leftovers();
      await Promise.all(old.map((name) => caches.delete(name)));
      await self.clients.claim();
      if (!old.length) return;
      // Only when an old cache was there, and it is gone now, so this cannot loop.
      // Not awaited: the new page load comes back through this worker, which only answers once this handler is done.
      for (const client of await self.clients.matchAll({ type: 'window' })) {
        // without the hash, or the browser would only scroll
        if (client.url.startsWith(BASE) && client.navigate) client.navigate(client.url.split('#')[0]).catch(() => undefined);
      }
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.headers.has('range') || !req.url.startsWith(BASE)) return;
  const file = new URL(req.url).pathname.slice(new URL(BASE).pathname.length);
  if (file === '' || file === 'index.html') event.respondWith(page(event));
  else if (file.startsWith('assets/')) event.respondWith(asset(req));
  else event.respondWith(fresh(event));
});

/** Hosts such as GitHub Pages let browsers keep files for ten minutes. no-cache makes the browser check every time. */
const ask = (url) => fetch(url, { cache: 'no-cache', credentials: 'same-origin' });
const keepable = (res) => !!res && res.status === 200 && res.type === 'basic' && !res.redirected;

/** The page itself: network first, whatever the query string says. */
async function page(event) {
  const cache = await caches.open(CACHE);
  const kept = await cache.match(SHELL);
  const net = ask(event.request.url);
  let res = null;
  try {
    res = await (kept ? Promise.race([net, new Promise((ok) => setTimeout(ok, PATIENCE, null))]) : net);
  } catch {
    /* offline */
  }
  if (!res || res.status >= 500) {
    net.catch(() => undefined);
    return kept ?? res ?? Response.error();
  }
  if (keepable(res) && (res.headers.get('content-type') ?? '').includes('text/html')) event.waitUntil(stock(res.clone()).catch(() => undefined));
  return res;
}

async function asset(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req, { ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(req);
  if (keepable(res)) await cache.put(req, res.clone());
  return res;
}

/** Icons, the manifest, anything without a hash. */
async function fresh(event) {
  const req = event.request;
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (keepable(res)) event.waitUntil(cache.put(req, res.clone()));
    return res;
  } catch {
    return (await cache.match(req)) ?? (req.mode === 'navigate' ? await cache.match(SHELL) : undefined) ?? Response.error();
  }
}

/** Names of hashed files mentioned in a page, a script or a style sheet. */
const names = (text) => Array.from(text.matchAll(/assets\/([\w.-]+-[\w-]{8}\.\w+)/g), (m) => m[1]);

/**
 * Keep one complete build: this page and every hashed file it leads to. The page is stored last and only if nothing is
 * missing, so what is kept always works offline. Then files from earlier builds go.
 */
async function stock(res) {
  if (!keepable(res)) return;
  const cache = await caches.open(CACHE);
  const need = new Set();
  const todo = names(await res.clone().text());
  while (todo.length) {
    const url = ASSETS + todo.pop();
    if (need.has(url)) continue;
    need.add(url);
    let hit = await cache.match(url, { ignoreVary: true });
    if (!hit) {
      hit = await fetch(url);
      if (!keepable(hit)) return;
      await cache.put(url, hit.clone());
    }
    if (/\.(js|css)$/.test(url)) todo.push(...names(await hit.text()));
  }
  await cache.put(SHELL, res);
  for (const req of await cache.keys()) if (req.url.startsWith(ASSETS) && !need.has(req.url)) await cache.delete(req);
  for (const name of await leftovers()) await caches.delete(name);
}

/**
 * Caches of whatever lived at this address before. Cache storage is shared by the whole origin, and other projects of the
 * same owner may live next door, so a cache counts as ours to clear when it holds something from this address.
 */
async function leftovers() {
  const out = [];
  for (const name of await caches.keys()) {
    if (name === CACHE) continue;
    if (name.startsWith('meadow') || (await (await caches.open(name)).keys()).some((r) => r.url.startsWith(BASE))) out.push(name);
  }
  return out;
}
