/* DownerStuff service worker (items 317, 318, 329). The app opens without signal using the last copy on this phone.
   App files (versioned with ?v=) come from the cache first; data files come from the network first, falling back to the last good copy.
   A new upload changes the version, so the next visit fetches the new files and the page offers a one-tap update. */
const VERSION = 'ds-v42';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
/* Cloudflare Pages answers index.html with a redirect to / (pretty URLs). A redirected response must not be cached and served for a page
   visit (Chrome and Safari refuse it), so each shell file is stored as a clean copy (16 Dec 2026). */
const clean = r => r.redirected ? r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : r;
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => Promise.all(SHELL.map(u => fetch(u, { cache: 'reload' }).then(r => r.ok ? clean(r).then(x => c.put(u, x)) : null).catch(() => null))))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;                       // supabase, fonts, GitHub: straight to the network
  const isData = u.pathname.includes('/data/'), isPage = e.request.mode === 'navigate' || u.pathname.endsWith('/index.html') || u.pathname.endsWith('/');
  if (isData || isPage) {                                                                          // network first, last good copy when offline
    e.respondWith(fetch(e.request).then(r => { if (r.ok && !r.redirected) { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); } return r; })
      .catch(async () => {
        /* Online but the request failed: on Cloudflare that usually means the sign-in ran out (the request was sent to the sign-in page).
           Check once; if so, say "signed out" (the app then offers to sign in again) instead of quietly showing an old copy. Offline: old copy. */
        if (isData && self.navigator.onLine !== false) { try { const p = await fetch('./?signin-check=' + Date.now(), { redirect: 'manual', cache: 'no-store' });
          if (p.type === 'opaqueredirect' || p.status === 401 || p.status === 403) return new Response('{"error":"signed out"}', { status: 403, headers: { 'Content-Type': 'application/json' } }); } catch (x) { } }
        return caches.match(e.request).then(r => r || caches.match('index.html'));
      }));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok && u.search.includes('v=')) { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); } return r; })));
});
