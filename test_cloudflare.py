"""Private hosting (16 Dec 2026): publishing to a private data repo, the watchdog reading it, the workflows carrying the settings,
and the Cloudflare data function (sign-in check, path checks, GitHub read with ETags, short memory cache). Run: python test_cloudflare.py"""
import glob, json, os, re, shutil, subprocess, sys, tempfile
import yaml

ROOT = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, ROOT)
res = []
def check(name, ok, info=''):
    res.append(bool(ok)); print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else f'  [{info}]'))

# ---------- publish.py: where data goes ----------
import publish
keep = {k: os.environ.get(k) for k in ('DATA_REPO', 'DATA_TOKEN', 'GITHUB_REPOSITORY', 'GITHUB_TOKEN', 'PUBLISH_REMOTE')}
for k in keep: os.environ.pop(k, None)
os.environ.update(GITHUB_REPOSITORY='me/public', GITHUB_TOKEN='gh-tok')
check('without DATA_REPO it publishes to this repo, as before', publish.remote_url() == 'https://x-access-token:gh-tok@github.com/me/public.git', publish.remote_url())
os.environ.update(DATA_REPO='me/private-data', DATA_TOKEN='data-tok')
check('with DATA_REPO + DATA_TOKEN it publishes to the private repo', publish.remote_url() == 'https://x-access-token:data-tok@github.com/me/private-data.git', publish.remote_url())
os.environ['DATA_REPO'] = 'off'
check('DATA_REPO=off goes back to the public branch (the way back)', publish.remote_url() == 'https://x-access-token:gh-tok@github.com/me/public.git', publish.remote_url())
os.environ.update(DATA_REPO='me/private-data', DATA_TOKEN='')
try: publish.remote_url(); raised = False
except RuntimeError as ex: raised = 'DATA_TOKEN' in str(ex)
check('DATA_REPO without the token refuses (never falls back to the public branch)', raised)

# ---------- watchdog reads the heartbeat from the data repo ----------
import watchdog
seen = []
watchdog.gh = lambda method, path, token, body=None: seen.append((path, token)) or {'content': __import__('base64').b64encode(b'{"last_tick":"x"}').decode()}
os.environ.update(DATA_REPO='me/private-data', DATA_TOKEN='data-tok')
hb = watchdog.heartbeat('me/public', 'gh-tok')
check('watchdog reads the loop heartbeat from the private repo with its token', seen and seen[-1] == ('/repos/me/private-data/contents/data/health/loop.json?ref=gh-pages', 'data-tok') and hb == {'last_tick': 'x'}, seen)
os.environ.pop('DATA_REPO'); os.environ.pop('DATA_TOKEN')
watchdog.heartbeat('me/public', 'gh-tok')
check('without DATA_REPO the watchdog reads this repo as before', seen[-1] == ('/repos/me/public/contents/data/health/loop.json?ref=gh-pages', 'gh-tok'), seen[-1])
for k, v in keep.items():
    if v is None: os.environ.pop(k, None)
    else: os.environ[k] = v

# ---------- workflows ----------
W = {os.path.basename(f): (open(f).read(), yaml.safe_load(open(f))) for f in glob.glob(os.path.join(ROOT, '.github', 'workflows', '*.yml'))}
users = [n for n, (txt, _) in W.items() if re.search(r'publish\.py|watchdog\.py|gold_loop\.py|\bloop\.py', txt) and n != 'migrate-data.yml']
missing = [n for n in users if not (W[n][1].get('env') or {}).get('DATA_REPO') or not (W[n][1].get('env') or {}).get('DATA_TOKEN')]
check(f'every publishing workflow ({len(users)}) passes DATA_REPO and DATA_TOKEN', len(users) >= 10 and not missing, missing)
d = W.get('deploy-cloudflare.yml')
if d:
    on = d[1].get(True) or d[1].get('on'); paths = on['push']['paths']
    check('Cloudflare deploy runs only for site or function changes on main (stays far under the 500 deploys a month)', on['push']['branches'] == ['main'] and all(p.startswith(('site/', 'functions/', '.github/')) for p in paths), paths)
    check('Cloudflare deploy skips itself until the project is configured', "vars.CF_PAGES_PROJECT != ''" in d[0])
else: check('deploy-cloudflare.yml exists', False)
m = W.get('migrate-data.yml')
check('migration refuses a public target and an existing branch unless told', m and '.private' in m[0] and 'overwrite' in m[0] and 'refuse' in m[0].lower())

# ---------- the Cloudflare data function, run in node ----------
node = shutil.which('node')
if not node: print('PASS node not installed here: function tests skipped')
else:
    tmp = tempfile.mkdtemp()
    shutil.copy(os.path.join(ROOT, 'functions', 'data', '[[path]].js'), os.path.join(tmp, 'fn.mjs'))
    open(os.path.join(tmp, 'run.mjs'), 'w').write(r'''
import { onRequest, verifyAccess } from './fn.mjs';
const out = [], ok = (n, c, i = '') => out.push([n, !!c, String(i)]);
const kp = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const other = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = Object.assign(await crypto.subtle.exportKey('jwk', kp.publicKey), { kid: 'k1', alg: 'RS256' });
const b64 = b => Buffer.from(b).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
async function jwt(p, key = kp.privateKey, kid = 'k1') { const h = b64(JSON.stringify({ alg: 'RS256', kid })), b = b64(JSON.stringify(p)); const s = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(h + '.' + b)); return h + '.' + b + '.' + b64(new Uint8Array(s)); }
const now = Math.floor(Date.now() / 1000), AUD = 'aud123', TEAM = 'downer';
const good = await jwt({ aud: [AUD], exp: now + 3600, iss: `https://${TEAM}.cloudflareaccess.com`, email: 'me@x.com' });
let gh = [], files = { 'data/swing.json': { etag: '"v1"', body: '{"setups":[]}' }, 'data/gold.json': { etag: '"g1"', body: '{"price":1}' } }, down = false;
globalThis.fetch = async (url, init = {}) => {
  url = String(url);
  if (url.includes('cloudflareaccess.com/cdn-cgi/access/certs')) return new Response(JSON.stringify({ keys: [jwk] }), { status: 200 });
  if (url.startsWith('https://api.github.com/')) {
    gh.push({ url, h: init.headers }); if (down) throw new Error('down');
    const path = decodeURI(url.split('/contents/')[1].split('?')[0]), f = files[path];
    if (!f) return new Response('{"message":"Not Found"}', { status: 404 });
    if (init.headers['If-None-Match'] === f.etag) return new Response(null, { status: 304 });
    return new Response(f.body, { status: 200, headers: { ETag: f.etag } });
  }
  return new Response('?', { status: 500 });
};
const env = { DATA_REPO: 'me/private-data', GH_TOKEN: 'ro-token', ACCESS_TEAM: TEAM, ACCESS_AUD: AUD, DATA_TTL: '15' };
const req = (path, h = {}, method = 'GET') => ({ request: new Request('https://ds.pages.dev/data/' + path, { method, headers: h }), env, params: { path: path.split('/') } });
const call = async (path, h, e = env, method) => { const c = req(path, h, method); c.env = e; const r = await onRequest(c); return { s: r.status, b: await r.text(), how: r.headers.get('X-DS-Data'), cc: r.headers.get('Cache-Control') }; };
let r = await call('swing.json', {}, { DATA_REPO: 'me/private-data', GH_TOKEN: 't' });
ok('no Access settings: refused', r.s === 403 && /not set up/.test(r.b), r.s + r.b);
r = await call('swing.json', {}, { DATA_REPO: 'me/private-data', GH_TOKEN: 't', DATA_PUBLIC: '1' });
ok('DATA_PUBLIC=1 opens it for a test', r.s === 200, r.s);
gh = [];
r = await call('swing.json', {});
ok('not signed in: refused, GitHub never asked', r.s === 403 && gh.length === 0, r.s + r.b);
r = await call('gold.json', { 'Cf-Access-Jwt-Assertion': good });
ok('signed in (header): file read from the private repo', r.s === 200 && r.b === '{"price":1}' && r.how === 'github', r.s + r.b + r.how);
ok('read with the read-only token, raw media type; reply is private, no-store', gh.length === 1 && gh[0].url.includes('/repos/me/private-data/contents/data/gold.json?ref=gh-pages') && gh[0].h.Authorization === 'Bearer ro-token' && gh[0].h.Accept.includes('raw') && r.cc.includes('no-store'), JSON.stringify(gh[0]));
gh = [];
r = await call('swing.json', { Cookie: 'a=1; CF_Authorization=' + good });
ok('signed in (cookie) within 15 s: served from memory, GitHub not asked', r.s === 200 && r.how === 'memory' && gh.length === 0, r.how + gh.length);
ok('expired sign-in refused', (await call('swing.json', { 'Cf-Access-Jwt-Assertion': await jwt({ aud: [AUD], exp: now - 10 }) })).s === 403);
ok('token for another application refused', (await call('swing.json', { 'Cf-Access-Jwt-Assertion': await jwt({ aud: ['other'], exp: now + 99 }) })).s === 403);
ok('token signed by someone else refused', (await call('swing.json', { 'Cf-Access-Jwt-Assertion': await jwt({ aud: [AUD], exp: now + 99 }, other.privateKey) })).s === 403);
ok('tampered token refused', (await call('swing.json', { 'Cf-Access-Jwt-Assertion': good.slice(0, -4) + 'AAAA' })).s === 403);
ok('token from another team refused', (await call('swing.json', { 'Cf-Access-Jwt-Assertion': await jwt({ aud: [AUD], exp: now + 99, iss: 'https://evil.cloudflareaccess.com' }) })).s === 403);
const H = { 'Cf-Access-Jwt-Assertion': good };
ok('".." in the path refused', (await onRequest({ request: new Request('https://ds.pages.dev/data/x'), env, params: { path: ['..', 'secret.json'] } })).status === 400);
ok('unknown file types not served', (await call('a.html', H)).s === 404);
ok('missing file: 404', (await call('nope.json', H)).s === 404);
ok('writes refused', (await call('swing.json', H, env, 'POST')).s === 405);
// after the memory window: asks GitHub with the ETag, a 304 keeps the copy
const e0 = Object.assign({}, env, { DATA_TTL: '0' }); gh = [];
r = await call('swing.json', H, e0);
ok('after the memory window: asks GitHub with If-None-Match, 304 reuses the copy', r.s === 200 && r.how === 'not-modified' && gh[0].h['If-None-Match'] === '"v1"', r.how + JSON.stringify(gh[0] && gh[0].h));
files['data/swing.json'] = { etag: '"v2"', body: '{"setups":[1]}' };
r = await call('swing.json', H, e0);
ok('a changed file comes through at once', r.b === '{"setups":[1]}' && r.how === 'github', r.b + r.how);
down = true; r = await call('swing.json', H, e0);
ok('GitHub down: the last copy is served (marked stale)', r.s === 200 && r.how === 'stale' && r.b === '{"setups":[1]}', r.s + r.how);
r = await call('other.json', H, e0);
ok('GitHub down and no copy: clear 502', r.s === 502, r.s);
down = false; r = await call('swing.json', H, Object.assign({}, e0, { GH_TOKEN: '' }));
ok('missing GH_TOKEN: clear 503', r.s === 503, r.s);
ok('HEAD works with no body', (await call('swing.json', H, env, 'HEAD')).s === 200);
console.log(JSON.stringify(out));
''')
    p = subprocess.run([node, 'run.mjs'], cwd=tmp, capture_output=True, text=True, timeout=120)
    try: out = json.loads(p.stdout.strip().splitlines()[-1])
    except Exception: out = [['function harness ran', False, (p.stderr or p.stdout)[-400:]]]
    for n, okk, info in out: check('function: ' + n, okk, info)
    shutil.rmtree(tmp, ignore_errors=True)

print(f'{sum(res)}/{len(res)} checks'); print('ALL PASSED' if all(res) else 'SOME FAILED'); sys.exit(0 if all(res) else 1)
