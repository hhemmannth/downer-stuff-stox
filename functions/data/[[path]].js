/* DownerStuff private data (16 Dec 2026).
   The app reads data/*.json exactly as before. On Cloudflare Pages this function answers those requests:
     1. it checks your Cloudflare Access sign-in (the signed token Access puts on every request), so data is never served to anyone else,
        even through a preview address;
     2. it reads the file from your PRIVATE data repo through the GitHub API with a read-only token, using ETags so unchanged files
        come back as a cheap "not modified";
     3. it keeps each file for a few seconds in memory, so opening several pages in a row does not ask GitHub again.
   Settings (Cloudflare Pages > your project > Settings > Variables and Secrets, Production):
     DATA_REPO     owner/name of the private data repo                      (text)
     GH_TOKEN      fine-grained GitHub token, Contents: Read-only, that repo (secret)
     ACCESS_TEAM   your Zero Trust team name, the part before .cloudflareaccess.com   (text)
     ACCESS_AUD    the Application Audience (AUD) tag of the Access application        (text)
     DATA_BRANCH   optional, default gh-pages;  DATA_TTL optional seconds, default 15
   Without ACCESS_TEAM / ACCESS_AUD every data request is refused (set DATA_PUBLIC=1 only for a short test). */

const API_DEFAULT = 'https://api.github.com';             // GITHUB_API can point elsewhere only for local tests
const TYPES = { json: 'application/json; charset=utf-8', csv: 'text/csv; charset=utf-8', txt: 'text/plain; charset=utf-8', svg: 'image/svg+xml', png: 'image/png' };
const mem = new Map();            // path -> { t, etag, body, type }
let certs = null;                 // { t, team, keys: Map(kid -> CryptoKey) }

const b64url = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const part = s => JSON.parse(new TextDecoder().decode(b64url(s)));

async function accessKeys(team, now, fresh) {
  if (!fresh && certs && certs.team === team && now - certs.t < 3600e3) return certs.keys;
  const r = await fetch(`https://${team}.cloudflareaccess.com/cdn-cgi/access/certs`);
  if (!r.ok) throw new Error('could not read the Access keys: HTTP ' + r.status);
  const keys = new Map();
  for (const k of (await r.json()).keys || []) {
    try { keys.set(k.kid, await crypto.subtle.importKey('jwk', k, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify'])); } catch (e) { }
  }
  certs = { t: now, team, keys }; return keys;
}

/* The signed Access token: from the header Access adds, or from the CF_Authorization cookie. */
export async function verifyAccess(request, env, now = Date.now()) {
  const team = String(env.ACCESS_TEAM || '').trim().replace(/^https?:\/\//, '').replace(/\.cloudflareaccess\.com\/?$/, ''), aud = String(env.ACCESS_AUD || '').trim();
  if (!team || !aud) return { ok: env.DATA_PUBLIC === '1', why: 'Cloudflare Access is not set up yet (ACCESS_TEAM and ACCESS_AUD)' };
  const cookie = request.headers.get('Cookie') || '';
  const tok = request.headers.get('Cf-Access-Jwt-Assertion') || (cookie.match(/(?:^|;\s*)CF_Authorization=([^;]+)/) || [])[1];
  if (!tok) return { ok: false, why: 'not signed in' };
  const p3 = tok.split('.'); if (p3.length !== 3) return { ok: false, why: 'bad token' };
  let h, p; try { h = part(p3[0]); p = part(p3[1]); } catch (e) { return { ok: false, why: 'bad token' }; }
  if (h.alg !== 'RS256') return { ok: false, why: 'bad token' };
  let key = (await accessKeys(team, now)).get(h.kid);
  if (!key) key = (await accessKeys(team, now, true)).get(h.kid);            // Access rotates its keys: look once more
  if (!key) return { ok: false, why: 'unknown signing key' };
  const good = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64url(p3[2]), new TextEncoder().encode(p3[0] + '.' + p3[1]));
  if (!good) return { ok: false, why: 'bad signature' };
  if (!(Array.isArray(p.aud) ? p.aud : [p.aud]).includes(aud)) return { ok: false, why: 'token is for another application' };
  if (!p.exp || p.exp * 1000 < now) return { ok: false, why: 'sign-in expired' };
  if (p.iss && p.iss !== `https://${team}.cloudflareaccess.com`) return { ok: false, why: 'token from another team' };
  return { ok: true, email: p.email || '' };
}

const say = (status, msg, extra = {}) => new Response(JSON.stringify({ error: msg }), { status, headers: Object.assign({ 'Content-Type': TYPES.json, 'Cache-Control': 'no-store' }, extra) });

export async function onRequest({ request, env, params }) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return say(405, 'read only', { Allow: 'GET, HEAD' });
  const rel = [].concat(params.path || []).join('/');
  if (!rel || rel.includes('..') || !/^[A-Za-z0-9._\-\/]+$/.test(rel)) return say(400, 'bad path');
  const ext = (rel.split('.').pop() || '').toLowerCase(); if (!TYPES[ext]) return say(404, 'not found');
  const who = await verifyAccess(request, env).catch(e => ({ ok: false, why: String(e.message || e) }));
  if (!who.ok) return say(403, 'Private data: ' + who.why);
  const repo = String(env.DATA_REPO || '').trim(), token = String(env.GH_TOKEN || '').trim();
  if (!repo || !token) return say(503, 'DATA_REPO or GH_TOKEN is not set in the Cloudflare project');
  const branch = String(env.DATA_BRANCH || 'gh-pages').trim(), ttl = Math.max(0, +(env.DATA_TTL || 15)) * 1000, now = Date.now(), path = 'data/' + rel;
  const hit = mem.get(path), send = (c, how) => new Response(request.method === 'HEAD' ? null : c.body, { status: 200, headers: { 'Content-Type': c.type, 'Cache-Control': 'private, no-store', 'X-DS-Data': how } });
  if (hit && now - hit.t < ttl) return send(hit, 'memory');
  let r;
  try {
    r = await fetch(`${String(env.GITHUB_API || API_DEFAULT).replace(/\/$/, '')}/repos/${repo}/contents/${encodeURI(path)}?ref=${encodeURIComponent(branch)}`, { headers: Object.assign({
      Authorization: `Bearer ${token}`, Accept: 'application/vnd.github.raw+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'downerstuff-pages' },
      hit && hit.etag ? { 'If-None-Match': hit.etag } : {}) });
  } catch (e) { if (hit) return send(hit, 'stale'); return say(502, 'GitHub could not be reached'); }
  if (r.status === 304 && hit) { hit.t = now; return send(hit, 'not-modified'); }
  if (r.status === 404) { mem.delete(path); return say(404, 'not found'); }
  if (!r.ok) { if (hit) return send(hit, 'stale'); return say(502, `GitHub answered ${r.status}` + (r.status === 401 || r.status === 403 ? ': check GH_TOKEN can read ' + repo : '')); }
  const c = { t: now, etag: r.headers.get('ETag') || '', body: await r.arrayBuffer(), type: TYPES[ext] };
  if (mem.size > 400) mem.delete(mem.keys().next().value);
  mem.set(path, c);
  return send(c, 'github');
}
