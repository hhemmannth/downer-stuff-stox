/* DownerStuff core: helpers, data, router, shell. Every page is a function in App.pages that returns HTML. */
'use strict';
const App = window.App = { pages: {}, binds: {}, data: {}, ui: {}, loaded: {} };
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isNum = v => typeof v === 'number' && isFinite(v);
const fmt = (v, d = 2) => isNum(v) ? v.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d }) : '-';
const fmt0 = v => fmt(v, 0);
const sg = (v, d = 2) => isNum(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d }) : '-';
const inr = (v, d = 0) => isNum(v) && App.priv ? '₹ •••' : isNum(v) ? (v < 0 ? '−₹' : '₹') + Math.abs(v).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d }) : '-';
const inrS = v => isNum(v) ? (v > 0 ? '+' : '') + inr(v) : '-';
const pct = (v, d = 1) => isNum(v) ? (v * 100).toFixed(d) + '%' : '-';
const rr = (v, d = 2) => isNum(v) ? sg(v, d) + 'R' : '-';
const cls = v => isNum(v) ? (v > 0 ? 'good' : v < 0 ? 'bad' : '') : '';
const istNow = () => new Date(Date.now() + 5.5 * 3600e3);
const todayIST = () => istNow().toISOString().slice(0, 10);
const hmIST = d => new Date(d).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' });
const dateIST = d => new Date(d).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' });
const ago = d => { const m = Math.round((Date.now() - new Date(d)) / 6e4); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };
const store = { get(k, d) { try { const r = localStorage.getItem(k); return r == null ? d : JSON.parse(r); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { if (!window._dsStoreWarned && window.App && App.toast) { window._dsStoreWarned = 1; setTimeout(() => App.toast('This browser is not saving changes (storage full or blocked). Your journal still syncs to the cloud when signed in; free space or allow site data.', 9000), 50); } if (window.App) App._storeFail = String(e && e.name || e); return false; } } };
App.toast = (msg, ms = 2600) => { let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); } t.textContent = msg; t.hidden = false; clearTimeout(t._t); t._t = setTimeout(() => t.hidden = true, ms); };

/* ---------- icons ---------- */
const ICONS = {
  home: '<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>',
  swing: '<path d="M3 17l5-5 4 3 8-9"/><path d="M15 6h5v5"/>',
  options: '<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>',
  intraday: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
  journal: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M9 8h6M9 12h6"/>',
  analytics: '<path d="M4 20V4M4 20h16"/><path d="M8 16l3-4 3 2 5-7"/>',
  market: '<path d="M12 3a9 9 0 1 0 9 9"/><path d="M12 12l7-7"/><path d="M15 3h6v6"/>',
  news: '<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M7 9h10M7 13h10M7 17h6"/>',
  playbook: '<path d="M4 5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2z"/><path d="M8 7h6M8 11h6"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  gold: '<path d="M3 18h7l1-4H4zM13 18h7l-1-4h-7zM8 12h7l-1-4H9z"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', pulse: '<path d="M3 12h4l3-7 4 14 3-7h4"/>', refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>', back: '<path d="M15 5l-7 7 7 7"/>', ext: '<path d="M14 4h6v6M20 4l-9 9M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>',
  cloud: '<path d="M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.6 1.5A3.3 3.3 0 0 0 7 18z"/>', download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>'
};
const ic = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k] || ''}</svg>`;

/* ---------- navigation ---------- */
const NAV = [
  ['Today', [['dashboard', 'Dashboard', 'home'], ['premarket', 'Pre-market', 'pulse']]],
  ['Scanner', [['swing', 'Swing', 'swing', 'primary'], ['options', 'Nifty options', 'options'], ['intraday', 'Intraday', 'intraday']]],
  ['Gold', [['gold', 'XAUUSD Gold', 'gold']]],
  ['Journal', [['journal', 'Trades', 'journal'], ['analytics', 'Analytics', 'analytics'], ['review', 'Weekly review', 'playbook']]],
  ['Research', [['backtest', 'Backtest lab', 'analytics']]],
  ['Context', [['market', 'Market', 'market'], ['news', 'News & events', 'news']]],
  ['You', [['playbook', 'Playbook & rules', 'playbook'], ['health', 'System health', 'pulse'], ['launch', 'Launch checklist', 'pulse'], ['help', 'Help', 'playbook'], ['settings', 'Settings', 'settings']]]];
const TABS = [['dashboard', 'Today', 'home'], ['swing', 'Swing', 'swing'], ['options', 'Options', 'options'], ['journal', 'Journal', 'journal'], ['analytics', 'Stats', 'analytics']];
const TITLES = { dashboard: 'Today', swing: 'Swing scanner', options: 'Nifty options', intraday: 'Intraday', journal: 'Journal', analytics: 'Analytics', market: 'Market', news: 'News & events', playbook: 'Playbook & rules', health: 'System health', settings: 'Settings', trade: 'Trade', backtest: 'Backtest lab', review: 'Weekly review', gold: 'XAUUSD Gold', premarket: 'Pre-market', stock: 'Stock', design: 'Design check', yearly: 'Year in review', monthly: 'Monthly report', help: 'Help', glossary: 'Glossary', privacy: 'Privacy', launch: 'Launch checklist' };

App.route = () => { const h = location.hash.replace(/^#\/?/, ''); const [p, q] = h.split('?'); return { page: p || 'dashboard', q: new URLSearchParams(q || '') }; };
App.go = (page, q) => { location.hash = '#/' + page + (q ? '?' + new URLSearchParams(q).toString() : ''); };

/* 10 Dec 2026: the left sidebar is replaced by a row of drop-down menus under the top bar (desktop); phones keep the bottom tab bar.
   The brand is a live 3D logo (canvas, drawn in rails.js) with a turning "scanner · journal · analytics" prism. The update / market / sync pills sit in one small box on the right. */
const CUBE = `<span class="logo3d" aria-hidden="true"><canvas></canvas></span>`;      // v37: the live canvas logo (rails.js draws it)
const BRAND = `<a class="brand3d" href="#/dashboard" aria-label="DownerStuff: scanner, journal and analytics. Home">${CUBE}<span class="brand-txt"><b class="w3d" data-t="DownerStuff">DownerStuff</b><span class="prism" aria-hidden="true"><span class="prism-in"><em>scanner</em><em>journal</em><em>analytics</em></span></span></span></a>`;
function shell() {
  const chev = '<svg class="tn-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg>', chk = '<svg class="tn-chk" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
  const item = ([k, t, i, star]) => `<a href="#/${k}" data-nav="${k}" role="menuitem">${chk}${ic(i)}<span>${t}</span>${star ? '' : `<span class="cnt" data-cnt="${k}" hidden></span>`}</a>`;
  const nav = NAV.map(([h, items], gi) => items.length === 1 ? `<a class="tn-g tn-solo" href="#/${items[0][0]}" data-nav="${items[0][0]}" data-grp="${gi}">${ic(items[0][2])}<span>${h === 'Gold' ? 'Gold' : h === 'Research' ? 'Backtest lab' : h}</span></a>`
    : `<div class="tn-g" data-grp="${gi}"><button type="button" class="tn-b" aria-haspopup="true" aria-expanded="false" data-pages="${items.map(x => x[0]).join(' ')}">${ic(items[0][2])}<span>${h}</span>${chev}</button><div class="tn-m" role="menu">${items.map(item).join('')}</div></div>`).join('');
  document.body.insertAdjacentHTML('afterbegin', `<div class="app">
    <div class="main"><header class="top">${BRAND}<span class="ttl" id="ttl">Today</span>
      <div class="statbox" role="status" aria-label="Data and sync status"><span class="pill hide-m" id="upd" hidden></span><span class="pill" id="mkt"><i></i><span>…</span></span><button class="pill" id="syncp" type="button" title="Journal sync">…</button></div>
      <button class="btn primary sm" id="addTrade" type="button">${ic('plus')}<span class="hide-m">Trade</span></button><button class="btn icon ghost" id="themeB" type="button" aria-label="Switch theme">${ic('moon')}</button><button class="btn icon ghost hide-m" id="refreshB" type="button" aria-label="Refresh data">${ic('refresh')}</button>
      <nav class="topnav" aria-label="Pages">${nav}</nav></header>
      <main class="page" id="page" tabindex="-1"></main>
      <footer class="foot-note">Rules-based candidates from your playbook, not advice. Check the chart, results date and news before every trade.</footer></div></div>
    <nav class="tabbar" aria-label="Main">${TABS.map(([k, t, i]) => `<a href="#/${k}" data-tab="${k}">${ic(i)}<span>${t}</span></a>`).join('')}<button type="button" id="moreB">${ic('more')}<span>More</span></button></nav>`);
  topnav(); if (App.logoStart) try { App.logoStart(); } catch (e) { console.error(e); } topHeight();
  $('#themeB').onclick = () => { const cur = App.theme(); App.setTheme(cur === 'dark' ? 'light' : 'dark'); };
  $('#refreshB').onclick = () => App.reload(true);
  $('#addTrade').onclick = () => App.journal && App.journal.openForm(null);
  $('#syncp').onclick = () => App.go('settings');
  $('#moreB').onclick = () => {
    const bg = document.createElement('div'); bg.className = 'modal-bg'; bg.style.alignItems = 'flex-end'; bg.style.padding = '0';
    bg.innerHTML = `<div class="sheet" role="dialog" aria-label="More pages"><nav class="nav">${NAV.flatMap(n => n[1]).map(([k, t, i]) => `<a href="#/${k}">${ic(i)}<span>${t}</span></a>`).join('')}</nav></div>`;
    bg.onclick = e => { if (e.target === bg || e.target.closest('a')) bg.remove(); }; document.body.appendChild(bg);
  };
}

/* drop-down menus: open on hover (mouse) or tap/click, close on Escape, outside click or after choosing a page */
function topnav() {
  const nav = $('.topnav'); if (!nav) return; let tmr = 0;
  const close = (except) => { clearTimeout(tmr); $$('.tn-g.open', nav).forEach(g => { if (g !== except) { g.classList.remove('open'); const b = $('.tn-b', g); if (b) b.setAttribute('aria-expanded', 'false'); } }); };
  const open = g => { close(g); g.classList.add('open'); $('.tn-b', g).setAttribute('aria-expanded', 'true'); };
  $$('.tn-g', nav).forEach(g => { const b = $('.tn-b', g); if (!b) return;
    b.onclick = e => { e.stopPropagation(); g.classList.contains('open') ? close() : open(g); };
    b.onkeydown = e => { if (e.key === 'ArrowDown') { e.preventDefault(); open(g); const a = $('.tn-m a', g); if (a) a.focus(); } };
    g.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { clearTimeout(tmr); tmr = setTimeout(() => open(g), 60); } });
    g.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { clearTimeout(tmr); tmr = setTimeout(() => close(), 180); } });
    $$('.tn-m a', g).forEach((a, i, all) => a.onkeydown = e => { if (e.key === 'ArrowDown' && all[i + 1]) { e.preventDefault(); all[i + 1].focus(); } if (e.key === 'ArrowUp') { e.preventDefault(); (all[i - 1] || b).focus(); } }); });
  nav.addEventListener('click', e => { if (e.target.closest('a')) close(); });
  document.addEventListener('click', e => { if (!e.target.closest('.topnav')) close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && $('.tn-g.open')) { const g = $('.tn-g.open'); close(); const b = $('.tn-b', g); if (b) b.focus(); } });
  addEventListener('hashchange', () => close());
}
/* sticky bars under the top bar use its real height */
function topHeight() { const t = $('header.top'); if (!t) return; const set = () => document.documentElement.style.setProperty('--top-h', t.offsetHeight + 'px'); set(); if (window.ResizeObserver) new ResizeObserver(set).observe(t); }

/* ---------- theme ---------- */
App.theme = () => { const t = (store.get('tji_ui_v1', {}) || {}).theme || 'auto'; return t === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : t; };
App.setTheme = t => { const ui = store.get('tji_ui_v1', {}) || {}; ui.theme = t; store.set('tji_ui_v1', ui); applyTheme(); App.render(); };
function applyTheme() { const t = (store.get('tji_ui_v1', {}) || {}).theme || 'auto'; if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t); const b = $('#themeB'); if (b) b.innerHTML = ic(App.theme() === 'dark' ? 'sun' : 'moon'); }

/* ---------- scanner data ---------- */
const FILES = ['swing', 'options', 'intraday', 'market', 'news', 'signals_swing', 'signals_options', 'signals_intraday', 'health/loop'];
const CACHE = 'ds_data_v1';
App.reload = async (manual) => {
  let got = 0, denied = 0;
  await Promise.all(FILES.map(async f => {
    try { const r = await fetch(`data/${f}.json?t=${Date.now()}`, { cache: 'no-store' }); if (r.ok) { App.data[f] = await r.json(); got++; } else if (r.status === 403) denied++; } catch (e) { if (navigator.onLine !== false) denied++; }
  }));
  /* On Cloudflare the data sits behind your sign-in: when the 30-day sign-in runs out, data requests are turned away (or redirected to
     the sign-in page, which a background request cannot follow). Say so, with one tap to sign in again, instead of quietly showing old data. */
  const lost = !got && denied >= FILES.length - 1 && App.onCloudflare(); App._signinLost = lost;
  let bar = $('#reauth'); if (lost && !bar) { document.body.insertAdjacentHTML('beforeend', '<a id="reauth" class="reauth" href="./" role="alert">Your sign-in has expired: tap to sign in again</a>'); } else if (!lost && bar) bar.remove();
  App.loaded.at = Date.now(); App._firstLoadDone = true; App.loaded.live = got > 0 || App.loaded.live; if (got) saveCache();
  paintChrome(); try { if (App.checkPriceAlerts) App.checkPriceAlerts(); } catch (e) { } if (manual !== 'silent') App.render(); if (manual === true) App.toast(got ? 'Data refreshed' : 'Could not reach the data: showing the last copy');
};
/* Instant open: the last data is kept on this device and shown at once, then replaced by fresh data a moment later. */
function saveCache() { const keep = {}; FILES.forEach(f => { if (App.data[f]) keep[f] = App.data[f]; });
  try { localStorage.setItem(CACHE, JSON.stringify({ at: Date.now(), data: keep })); }
  catch (e) { try { ['signals_swing', 'signals_options', 'signals_intraday'].forEach(f => delete keep[f]); localStorage.setItem(CACHE, JSON.stringify({ at: Date.now(), data: keep })); } catch (e2) { localStorage.removeItem(CACHE); } } }
function loadCache() { try { const c = JSON.parse(localStorage.getItem(CACHE) || 'null'); if (c && c.data) { Object.assign(App.data, c.data); App.loaded.cached = c.at; return true; } } catch (e) { } return false; }
App.clearCache = () => { try { localStorage.removeItem(CACHE); } catch (e) { } };
/* Files loaded only when a page needs them (explainer, charts, health), re-fetched at most once a minute. */
const LAZY = {};
App.lazy = async (name, maxAge = 60000) => {
  const c = LAZY[name]; if (c && Date.now() - c.at < maxAge) return c.data;
  if (c && c.p) return c.p;
  const p = fetch(`data/${name}.json?t=${Date.now()}`, { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null)
    .then(d => { LAZY[name] = { at: Date.now(), data: d || (c && c.data) || null }; return LAZY[name].data; });
  LAZY[name] = Object.assign({}, c || { at: 0, data: null }, { p }); return p;
};
/* Data that arrives for a page asks for one re-render: many arrivals close together become a single render (before, each pending
   file added its own re-render on every render, and the gold page could re-draw 40 times in a row when it opened). */
App.soon = page => { if (App._soonT) return; App._soonT = setTimeout(() => { App._soonT = 0; if (!page || App.route().page === page) App.render(); }, 60); };
App.lazyNow = name => (LAZY[name] || {}).data || null;
App.lazyAge = name => LAZY[name] && LAZY[name].at ? Date.now() - LAZY[name].at : Infinity;
App.marketOpen = () => { const t = istNow(), d = t.getUTCDay(), m = t.getUTCHours() * 60 + t.getUTCMinutes(); return d > 0 && d < 6 && m >= 555 && m <= 930; };
App.tradingDay = () => { const t = istNow(), d = t.getUTCDay(), hol = (App.data.news || {}).holidays || []; return d > 0 && d < 6 && !hol.includes(todayIST()); };
App.loopAge = () => { const hb = App.data['health/loop'], o = App.data.options, t = (hb && (hb.last_tick || hb.started)) || (o && o.generated_at); return t ? (Date.now() - new Date(t)) / 6e4 : null; };
App.staleBanner = () => {
  if (!App.marketOpen() || !App.tradingDay()) return '';
  const m = istNow().getUTCHours() * 60 + istNow().getUTCMinutes(); if (m < 9 * 60 + 25) return '';      // the first scan lands about 09:25
  const age = App.loopAge(); if (age != null && age <= 11) return '';
  const wf = actionsUrl() + '/workflows/market-loop.yml';
  return `<div class="stale" role="alert"><span class="ic">!</span><div><b>${age == null ? 'No live data yet today.' : `Live data is ${Math.round(age)} min old.`}</b> The 5-minute market loop isn't running, so options, intraday and tracked trades are not updating.
    The watchdog restarts it within about 10 minutes, or <a href="${wf}" target="_blank" rel="noopener">start it now on GitHub</a> (Run workflow). <a href="#/health">System health</a></div></div>`;
};
/* Item 5: risk-limit banner. Your journal lives on your device and in your Supabase account, so the limits from Settings are checked here,
   on every page, as soon as a trade closes. A pop-up and a short vibration fire the first time a limit is hit each day. */
function notifyRisk(rs) {
  const key = 'ds_risk_seen_' + todayIST(); let seen = []; try { seen = JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { }
  const fresh = rs.msgs.filter(([l, m]) => l === 'bad' && !seen.includes(m)); if (!fresh.length) return;
  try { localStorage.setItem(key, JSON.stringify(seen.concat(fresh.map(x => x[1])))); } catch (e) { }
  setTimeout(() => { App.toast(fresh[0][1]); if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    if (window.Notification && Notification.permission === 'granted') { try { new Notification('DownerStuff: risk limit', { body: fresh[0][1] }); } catch (e) { } } }, 60);
}
App.askNotify = () => { if (window.Notification) Notification.requestPermission().then(() => App.render()); return false; };
App.riskBanner = () => {
  const J = App.journal; if (!J || !J.riskStatus) return '';
  let rs; try { rs = J.riskStatus(); } catch (e) { return ''; }
  if (!rs) return '';
  if (rs.bannerOff) { notifyRisk({ msgs: rs.msgs.filter(x => x[0] === 'bad') }); return ''; }      // banner switched off in Settings: only a one-time pop-up for a reached loss limit remains
  const shown = rs.shown || rs.msgs, hid = rs.hiddenN || 0, ack = rs.ackN || 0;

  const restore = (hid || ack) ? `<small class="rk-foot">${hid ? hid + ' alert' + (hid > 1 ? 's' : '') + ' hidden' : ''}${hid && ack ? ' · ' : ''}${ack ? ack + ' old trade' + (ack > 1 ? 's' : '') + ' accepted without an exit date' : ''} · <a href="#" onclick="return App.riskAct('restore')">Show them again</a> (they are always listed in Risk status on the Dashboard)</small>` : '';
  if (!shown.length) return '';        // everything is hidden: nothing is drawn at all (undo is in Settings and in the Dashboard Risk status card)
  const alerts = { msgs: shown }; notifyRisk(alerts); const bad = shown.some(x => x[0] === 'bad'), can = window.Notification && Notification.permission === 'default';
  const btn = (op, k, t) => `<button type="button" class="rk-b" onclick="return App.riskAct('${op}','${k || ''}')">${t}</button>`;
  const li = ([l, m, k]) => `<li><span>${esc(m)}</span><span class="rk-acts">${k === 'noexit' ? btn('xd', k, 'Ignore these old trades') : ''}${btn('hide', k, 'Hide today')}${l === 'warn' ? btn('mute', k, 'Always ignore') : ''}</span></li>`;
  return `<div class="stale risk${bad ? '' : ' warn'}" role="alert"><span class="ic">${bad ? '!' : 'i'}</span><div><b>${bad ? 'Risk limit reached' : 'Risk check'}</b><ul class="rk-list">${shown.map(li).join('')}</ul>
    <small>${shown.length > 1 ? btn('all', '', 'Hide all today') + ' ' : ''}${btn('off', '', 'Turn this banner off completely')}</small>
    ${can ? '<small><a href="#" onclick="return App.askNotify()">Turn on pop-up alerts on this device</a></small>' : ''}${restore}</div></div>`;
};
App.riskAct = (op, key) => { App.journal.ignoreAlert(op, key); if (op === 'off') App.toast('Risk banner is off. Turn it back on in Settings.'); else if (op === 'xd' || op === 'mute') App.toast('Done. Undo any time in Settings.'); return false; };
App.LED = k => App.data['signals_' + k] || { signals: [], dropped: [], watch: {} };
App.actionsUrl = () => actionsUrl();
/* The code repo's Actions page. On GitHub Pages it is read from the address; on Cloudflare (downerstuff.pages.dev, 16 Dec 2026) the
   address says nothing about the repo, so the known repo is used (it used to fall back to github.com's home page). */
const CODE_REPO = 'hhemmannth/downer-stuff-stox';
function actionsUrl() { const m = location.hostname.match(/^([^.]+)\.github\.io$/), repo = location.pathname.split('/').filter(Boolean)[0]; return `https://github.com/${m && repo ? m[1] + '/' + repo : CODE_REPO}/actions`; }
App.onCloudflare = () => !/\.github\.io$/.test(location.hostname) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
function paintChrome() {
  const o = App.marketOpen(), mk = $('#mkt'); if (mk) { mk.className = 'pill ' + (o ? 'ok' : ''); mk.querySelector('span').textContent = o ? 'Market open' : 'Market closed'; }
  const r = App.route().page, src = r === 'swing' ? App.data.swing : (App.data.options || App.data.swing), up = $('#upd');
  if (up && src && src.generated_at) {
    const age = (Date.now() - new Date(src.generated_at)) / 6e4, every = r === 'swing' ? 60 : 5, late = o && age > (r === 'swing' ? 100 : 12), nxt = new Date(new Date(src.generated_at).getTime() + every * 6e4);
    up.hidden = false; up.className = 'pill hide-m ' + (late ? 'bad' : 'info');
    up.innerHTML = late ? `<i></i><a href="${actionsUrl()}" target="_blank" rel="noopener">Delayed: last ${hmIST(src.generated_at)}</a>` : `<i></i>Updated ${hmIST(src.generated_at)}${o ? ' · next ~' + hmIST(nxt) : ''}`;
  }
  ['options', 'intraday'].forEach(k => { const d = App.data[k], c = $(`[data-cnt="${k}"]`); if (c && d) { const n = d.setups.length; c.hidden = !n; c.textContent = n; } });
  const jc = $('[data-cnt="journal"]'); if (jc && App.journal) { const n = App.journal.openCount(); jc.hidden = !n; jc.textContent = n + ' open'; }
  if (App.journal) App.journal.paintSync();
}
App.paintChrome = paintChrome;

/* ---------- render ---------- */
/* ---------- the orb: a monochrome 3D particle sphere (canvas, no library) ----------
   <canvas data-orb data-energy="0..1"> anywhere in a page becomes a slowly turning sphere of points with depth (near points larger and brighter),
   a tilted orbit ring and a ring of fine ticks. Energy (for example how far Nifty moved, or how many setups are live) speeds it up and widens the
   tick wave. Colours follow the theme (white on black, black on white). It stops when the page re-renders, sleeps while the tab is hidden and
   draws one still frame when the phone asks for reduced motion. */
App._orbs = [];
App.orbsInit = () => {
  App._orbs.forEach(f => f()); App._orbs = [];
  const still = (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || !!App._calmForever;
  document.querySelectorAll('canvas[data-orb]').forEach(cv => {
    const ctx = cv.getContext && cv.getContext('2d'); if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2), box = cv.getBoundingClientRect(), W = Math.max(60, box.width), H = Math.max(60, box.height);
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const ink = (getComputedStyle(document.documentElement).getPropertyValue('--ink') || '#ffffff').trim().toLowerCase(), rgb = ink.startsWith('#f') ? '255,255,255' : '0,0,0';      // dark theme: ink is white
    const LIT = cv.dataset.lit ? cv.dataset.lit.split(',').map(Number) : null, GOOD = (getComputedStyle(document.documentElement).getPropertyValue('--good') || '#5BC28A').trim();      // swing sphere: points lit by stage (item 143)
    if (cv.dataset.sectors && !cv._sec) { cv._sec = 1; const secs = (() => { try { return JSON.parse(cv.dataset.sectors); } catch (e) { return []; } })(); const at = e => { const b = cv.getBoundingClientRect(), a = Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2); return secs.length ? secs[Math.floor(((a + Math.PI) / (2 * Math.PI)) * secs.length) % secs.length] : null; };      // tap a part of the sphere to filter by sector (item 144)
      cv.style.cursor = secs.length ? 'pointer' : ''; cv.addEventListener('pointermove', e => { const s0 = at(e); if (s0) cv.title = 'Tap to show ' + s0; }); cv.addEventListener('click', e => { const s0 = at(e); if (!s0) return; App.ui.sw = Object.assign(App.ui.sw || { view: 'setups', grade: 'all', stage: 'all' }, { q: s0, stage: 'all', view: 'setups' }); App.toast('Showing ' + s0 + ' (clear the search box to see all)'); App.render(); }); }
    const E = Math.max(0, Math.min(1, +cv.dataset.energy || 0)), N = W < 160 ? 320 : 600, R = Math.min(W, H) * 0.30, cx = W / 2, cy = H / 2, ga = Math.PI * (3 - Math.sqrt(5));
    const P = Array.from({ length: N }, (_, i) => { const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), t = ga * i; return [Math.cos(t) * r, y, Math.sin(t) * r]; });
    const ticks = Array.from({ length: 140 }, (_, i) => 0.35 + 0.65 * Math.abs(Math.sin(i * 0.37) * Math.cos(i * 0.11)));
    let a = 0.6, raf = 0, last = 0;
    const draw = now => {
      const dt = Math.min(64, now - (last || now)); last = now; a += dt * (0.00012 + 0.00042 * E);
      ctx.clearRect(0, 0, W, H);
      const halo = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.9); halo.addColorStop(0, `rgba(${rgb},${0.10 + 0.08 * E})`); halo.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = halo; ctx.fillRect(0, 0, W, H);
      const ca = Math.cos(a), sa = Math.sin(a), tilt = 0.42, ct = Math.cos(tilt), st = Math.sin(tilt);
      const BK = Array.from({ length: 8 }, () => []);                        // points grouped by depth: one fill per group instead of one per point
      for (const [x0, y0, z0] of P) {
        const x = x0 * ca + z0 * sa, z1 = -x0 * sa + z0 * ca, y = y0 * ct - z1 * st, z = y0 * st + z1 * ct;
        const k = 2.6 / (2.6 + z), d = (1 - z) / 2, sz = 0.5 + 1.25 * d * k;
        BK[Math.min(7, Math.max(0, Math.floor(d * 8)))].push(cx + x * R * k, cy + y * R * k, sz);
      }
      ctx.fillStyle = `rgb(${rgb})`;
      if (LIT) { const HB = [], WB = []; for (let i = 0; i < P.length; i++) { const f = (i * 0.6180339887) % 1; if (f >= LIT[0] + LIT[1]) continue; const [x0, y0, z0] = P[i], x = x0 * ca + z0 * sa, z1 = -x0 * sa + z0 * ca, y = y0 * ct - z1 * st, z = y0 * st + z1 * ct; if (z > .2) continue; const k = 2.6 / (2.6 + z); (f < LIT[0] ? HB : WB).push(cx + x * R * k, cy + y * R * k, 1.6 + 1.4 * k); }
        ctx.globalAlpha = .85; ctx.fillStyle = GOOD; ctx.beginPath(); for (let i = 0; i < HB.length; i += 3) ctx.rect(HB[i] - .5, HB[i + 1] - .5, HB[i + 2], HB[i + 2]); ctx.fill();
        ctx.globalAlpha = .9; ctx.fillStyle = `rgb(${rgb})`; ctx.beginPath(); for (let i = 0; i < WB.length; i += 3) ctx.rect(WB[i] - .3, WB[i + 1] - .3, WB[i + 2] * .8, WB[i + 2] * .8); ctx.fill(); ctx.fillStyle = `rgb(${rgb})`; }
      BK.forEach((b, n) => { if (!b.length) return; const d = (n + .5) / 8; ctx.globalAlpha = 0.10 + 0.85 * d * d; ctx.beginPath(); for (let i = 0; i < b.length; i += 3) ctx.rect(b[i], b[i + 1], b[i + 2], b[i + 2]); ctx.fill(); });
      ctx.globalAlpha = 0.28; ctx.strokeStyle = `rgb(${rgb})`; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.ellipse(cx, cy, R * 1.32, R * 0.36, -0.32 + Math.sin(a * 0.7) * 0.05, 0, Math.PI * 2); ctx.stroke();
      const TB = Array.from({ length: 4 }, () => []);
      for (let i = 0; i < ticks.length; i++) {
        const th = (i / ticks.length) * Math.PI * 2, w = ticks[i] * (0.5 + 0.5 * Math.sin(a * 3 + i * 0.5)) * (4 + 10 * E), r0 = R * 1.12;
        TB[Math.min(3, Math.floor(ticks[i] * 4))].push(cx + Math.cos(th) * r0, cy + Math.sin(th) * r0, cx + Math.cos(th) * (r0 + w), cy + Math.sin(th) * (r0 + w));
      }
      TB.forEach((b, n) => { if (!b.length) return; ctx.globalAlpha = 0.12 + 0.35 * ((n + .5) / 4); ctx.beginPath(); for (let i = 0; i < b.length; i += 4) { ctx.moveTo(b[i], b[i + 1]); ctx.lineTo(b[i + 2], b[i + 3]); } ctx.stroke(); });
      ctx.globalAlpha = 1;
      if (!still) raf = requestAnimationFrame(t => { if (document.hidden || t < (App._calmUntil || 0)) { last = 0; raf = requestAnimationFrame(draw); } else draw(t); });
    };
    draw(performance.now()); App._orbs.push(() => cancelAnimationFrame(raf));
  });
};

App.render = () => {
  const { page } = App.route(), fn = App.pages[page] || App.pages.dashboard, el = $('#page');
  $$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === page || (page === 'trade' && a.dataset.nav === App.route().q.get('s'))));
  $$('.tn-g').forEach(g => g.classList.toggle('on', !!$('[data-nav].on', g) || g.classList.contains('tn-solo') && g.classList.contains('on')));
  $$('[data-tab]').forEach(a => a.classList.toggle('on', a.dataset.tab === page));
  $('#ttl').textContent = TITLES[page] || 'DownerStuff';
  const keep = App._lastPage === page ? window.scrollY : 0;
  try { el.innerHTML = App.staleBanner() + App.riskBanner() + fn(App.route().q); } catch (e) { console.error(e); el.innerHTML = `<div class="callout bad"><span class="ic">!</span><div><b>This page hit an error.</b> ${esc(e.message)}</div></div>`; }
  if (App.binds[page]) try { App.binds[page](App.route().q); } catch (e) { console.error(e); }
  const now0 = performance.now(), moved = App._lastPage !== page, fresh = moved || now0 - (App._movedAt || 0) < 1500, tok = App._rtok = (App._rtok || 0) + 1;   // fresh: a page just opened, or its data arrived right after
  if (moved) App._movedAt = now0;
  App._orbs.forEach(f => f()); App._orbs = [];                                               // stop the old page's orbs now
  el.classList.toggle('rr', !moved);                                                       // a re-render of the same page replays no entry animations (no flashing)
  if (moved) { App._calmUntil = performance.now() + 260; if (!App._vt) try { el.animate([{ opacity: .4, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: (App.ux && App.ux.reduced && App.ux.reduced()) ? 0 : 160, easing: 'cubic-bezier(.2,.7,.2,1)' }); } catch (e) { } }   // never fades from blank; with View Transitions the cross-fade does it
  const art = () => { if (tok !== App._rtok) return; App._fadeNew = moved; try { App.orbsInit(); } catch (e) { console.error(e); } try { if (App.deco3d) App.deco3d(el); } catch (e) { console.error(e); } };
  if (moved) requestAnimationFrame(() => setTimeout(art, 0)); else art();                    // on a new page the orbs and 3D models start after it has painted, so opening a page never waits for them
  if (App._lastPage !== page) window.scrollTo(0, 0); else window.scrollTo(0, keep);
  App._lastPage = page; paintChrome();
};

/* ---------- small shared widgets ---------- */
App.ui.skel = (n = 3) => `<div class="cards" aria-busy="true" aria-label="Loading">${Array.from({ length: n }, () => '<div class="sc skel-card"><span class="skel"></span><span class="skel"></span><span class="skel"></span></div>').join('')}</div>`;
App.ui.loadingOr = (t, s) => !App._firstLoadDone ? App.ui.skel(3) : App.ui.empty(t, s);       // a placeholder while the first data load runs, then the honest empty state (items 6, 78)
App.ui.empty = (t, s) => `<div class="empty"><b>${t}</b>${s || ''}</div>`;
App.ui.kpi = (l, v, s = '', c = '') => `<div class="kpi"><div class="l">${l}</div><div class="v ${c}">${v}</div>${s ? `<div class="s">${s}</div>` : ''}</div>`;
App.ui.grade = g => `<span class="grade ${g === 'A+' ? 'ap' : (g || 'skip').toLowerCase()}">${esc(g || '-')}</span>`;
App.ui.ring = (score, max = 10) => { const r = 19, c = 2 * Math.PI * r, f = Math.max(0, Math.min(1, score / max)), col = score >= 8 ? 'var(--good)' : score >= 6 ? 'var(--brand)' : score >= 4 ? 'var(--sun)' : 'var(--ink-3)';
  return `<svg class="ring" viewBox="0 0 46 46" role="img" aria-label="Score ${score} of ${max}"><circle cx="23" cy="23" r="${r}" fill="none" stroke="var(--line-2)" stroke-width="5"/><circle cx="23" cy="23" r="${r}" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${c * f} ${c}" transform="rotate(-90 23 23)"/><text x="23" y="27.5" text-anchor="middle" class="ring-txt" fill="var(--ink)">${score}</text></svg>`; };
App.ui.callout = (kind, html) => `<div class="callout ${kind}"><span class="ic">${kind === 'good' ? '✓' : kind === 'info' || !kind ? 'i' : '!'}</span><div>${html}</div></div>`;
/* small analytics kit: figures as shapes instead of sentences */
App.ui.gauge = (v, max, label, valTxt, tone = '') => {                   // a 240° arc gauge; tone: good / warn / bad / gold
  const f = Math.max(0, Math.min(1, max ? v / max : 0)), r = 34, c = 2 * Math.PI * r, arc = c * 240 / 360;
  return `<div class="gauge ${tone}" role="img" aria-label="${esc(label)} ${esc(String(valTxt))}"><svg viewBox="0 0 90 78"><circle cx="45" cy="44" r="${r}" fill="none" class="tr" stroke-width="6" stroke-linecap="round" stroke-dasharray="${arc} ${c}" transform="rotate(150 45 44)"/><circle cx="45" cy="44" r="${r}" fill="none" class="fl" stroke-width="6" stroke-linecap="round" stroke-dasharray="${arc * f} ${c}" transform="rotate(150 45 44)"/></svg><b>${valTxt}</b><small>${label}</small></div>`;
};
App.ui.meter = (label, valTxt, f, tone = '', vcls = '') => `<div class="mtr"><span>${label}</span><b class="${vcls}">${valTxt}</b><i><em class="${tone}" style="width:${(Math.max(0, Math.min(1, f)) * 100).toFixed(1)}%"></em></i></div>`;
App.ui.flow = steps => `<div class="flow" aria-label="Playbook steps">${steps.map((t, n) => `<span class="fs">${n ? '<i aria-hidden="true"></i>' : ''}<b>${t}</b></span>`).join('')}</div>`;   // each arrow travels with the step after it, so a wrapped line never ends on an arrow
App.ui.chips = items => `<div class="chips">${items.map(t => `<span>${t}</span>`).join('')}</div>`;
App.ui.minibars = (rows, tone = '') => { const mx = Math.max(1, ...rows.map(r => r[1])); return `<div class="mbars ${tone}">${rows.map(([l, n]) => `<div><span>${esc(String(l))}</span><i><em style="width:${(n / mx * 100).toFixed(1)}%"></em></i><b>${n}</b></div>`).join('')}</div>`; };
App.ui.seg = (key, opts, cur) => `<div class="seg" role="group">${opts.map(([v, t]) => `<button type="button" data-seg="${key}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${t}</button>`).join('')}</div>`;
App.tv = sym => `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(sym === 'NIFTY 50' ? 'NSE:NIFTY' : 'NSE:' + sym.replace(/&/g, '_').replace(/-/g, '_'))}`;

/* ---------- private access: sign-in gate ----------
   Nothing in the app is built and no data is loaded until an allowed account is signed in.
   The session is remembered on each device (Supabase keeps it in this browser), so you sign in once per device. */
App.SUPA = { url: 'https://gdecjijdudotkfikfona.supabase.co', key: 'sb_publishable_xBuw3PmoTgq-gNz3_YY7Kg_1p_adtBI' };
App.ALLOWED = [];  // optional extra lock: put your email(s) here, e.g. ['you@example.com']. Empty = any account in your Supabase project.
const allowedUser = u => !!u && (!App.ALLOWED.length || App.ALLOWED.map(e => e.toLowerCase()).includes(String(u.email || '').toLowerCase()));
function gateView(msg, fatal) {
  let g = $('#gate'); if (!g) { g = document.createElement('div'); g.id = 'gate'; document.body.appendChild(g); }
  const form = `<form class="gate-card" id="gateF" novalidate>
    <div class="gate-mark"><span class="logo">DS</span><div><b>DownerStuff</b><small>Private trading desk</small></div></div>
    <h1>Sign in</h1><p class="gate-sub">Use your Trade Insight account.</p>
    ${fatal ? `<div class="callout bad"><span class="ic">!</span><div>${esc(msg)}</div></div>` : `
    <div class="field"><label for="gEm">Email</label><input id="gEm" type="email" autocomplete="username" inputmode="email" autocapitalize="off" spellcheck="false" required></div>
    <div class="field"><label for="gPw">Password</label><input id="gPw" type="password" autocomplete="current-password" required></div>
    <p class="gate-msg" id="gMsg" role="alert">${msg ? esc(msg) : ''}</p>
    <button class="btn primary gate-btn" id="gBtn" type="submit">Sign in</button>`}
  </form>`;
  if (App.gateMount) { try { return App.gateMount(g, form); } catch (e) { console.error(e); } }      // the 3D stage; if it ever fails, the plain form still works
  g.innerHTML = form;
  return g;
}
/* Two-factor: when an account has an authenticator app set up, a password alone is not enough. Supabase reports the session as "aal1" (password only)
   and wants "aal2" (password and code). Until the code is entered, nothing in the app is built and no data is loaded. */
async function needsCode() {
  /* Fails CLOSED (17 Nov 2026). Before, any error here (a network blip, an expired token being refreshed, a change in the sign-in library)
     returned false, so the app opened on the password alone: two-factor was skipped without a word, and with require_2fa.sql in place the
     journal then refused to load. Now an error asks for the code if the account has an authenticator, and otherwise shows a retry screen. */
  let res; try { res = await App.sb.auth.mfa.getAuthenticatorAssuranceLevel(); } catch (e) { res = { data: null, error: e }; }
  const data = res && res.data;
  if (data && !res.error) return data.nextLevel === 'aal2' && data.currentLevel !== 'aal2';
  try { const f = await App.sb.auth.mfa.listFactors(); if (f && !f.error && f.data) return ((f.data.totp || []).length > 0); } catch (e) { }
  throw new Error((res && res.error && res.error.message) || 'Could not check two-factor status.');
}
/* The two-factor check could not reach Supabase: never open the app, offer a retry. Resolves when the check has an answer. */
function checkCode() {
  return new Promise(done => {
    const attempt = async () => { try { done(await needsCode()); } catch (e) { paint(e.message); } };
    const paint = msg => {
      let g = $('#gate'); if (!g) { g = document.createElement('div'); g.id = 'gate'; document.body.appendChild(g); }
      const html = `<form class="gate-card" id="gateR" novalidate><div class="gate-mark"><span class="logo">DS</span><div><b>DownerStuff</b><small>Private trading desk</small></div></div>
        <h1>Checking two-factor</h1><p class="gate-sub">The sign-in service did not answer, so the desk stays locked. Check your connection and try again.</p>
        <p class="gate-msg" id="gMsg" role="alert">${esc(msg || '')}</p><button class="btn primary gate-btn" id="gBtn" type="submit">Try again</button>
        <p class="gate-sub" style="margin-top:12px"><a href="#" id="gOut">Sign out</a></p></form>`;
      let ok0 = false; if (App.gateMount) { try { App.gateMount(g, html); ok0 = true; } catch (e) { console.error(e); } } if (!ok0) g.innerHTML = html;
      g.onclick = async e => { if (e.target.id === 'gOut') { e.preventDefault(); try { await App.sb.auth.signOut(); } catch (x) { } location.reload(); } };
      g.onsubmit = ev => { ev.preventDefault(); const b = $('#gBtn', g); if (b) { b.disabled = true; b.textContent = 'Checking…'; } attempt(); };
    };
    attempt();
  });
}
function stepUp() {
  return new Promise(async done => {
    let g = $('#gate'); if (!g) { g = document.createElement('div'); g.id = 'gate'; document.body.appendChild(g); }
    let factor = null, loadErr = ''; try { const { data, error } = await App.sb.auth.mfa.listFactors(); if (error) throw error; factor = ((data && data.totp) || [])[0] || null; } catch (e) { loadErr = e.message || 'Could not load your authenticator.'; }
    const paint = msg => { const html = `<form class="gate-card" id="gateM" novalidate><div class="gate-mark"><span class="logo">DS</span><div><b>DownerStuff</b><small>Private trading desk</small></div></div>
      <h1>Two-factor code</h1><p class="gate-sub">Open your authenticator app and enter the 6-digit code for DownerStuff.</p>
      <div class="field"><label for="gCode">Code</label><input id="gCode" inputmode="numeric" autocomplete="one-time-code" maxlength="9" required></div>
      <p class="gate-msg" id="gMsg" role="alert">${msg ? esc(msg) : ''}</p><button class="btn primary gate-btn" id="gBtn" type="submit">Verify</button>
      <p class="gate-sub" style="margin-top:12px"><a href="#" id="gOut">Use a different account</a></p></form>`;
      let done0 = false; if (App.gateMount) { try { App.gateMount(g, html); done0 = true; } catch (e) { console.error(e); } } if (!done0) g.innerHTML = html; setTimeout(() => { const i = $('#gCode', g); if (i) i.focus(); }, 50); };
    if (!factor && loadErr) { paint(loadErr + ' Check your connection, then tap Verify to try again.'); }
    else if (!factor) { paint('This account needs a code, but no authenticator app was found on it. Ask for help before signing out.'); $('#gBtn', g).disabled = true; }
    else paint('');
    g.onclick = async e => { if (e.target.id === 'gOut') { e.preventDefault(); try { await App.sb.auth.signOut(); } catch (x) { } location.reload(); } };
    g.onsubmit = async ev => { ev.preventDefault();
      if (!factor && loadErr) { try { const { data, error } = await App.sb.auth.mfa.listFactors(); if (error) throw error; factor = ((data && data.totp) || [])[0] || null; loadErr = ''; if (!factor) { paint('No authenticator app was found on this account.'); return; } } catch (e) { $('#gMsg', g).textContent = (e.message || 'Still no answer.') + ' Try again in a moment.'; return; } }
      if (!factor) return; const m = $('#gMsg', g), b = $('#gBtn', g), code = $('#gCode', g).value.replace(/\s+/g, '');
      if (!/^\d{6}$/.test(code)) { m.textContent = 'Enter the 6 digits from your app.'; return; }
      b.disabled = true; b.textContent = 'Checking…'; m.textContent = '';
      try { const ch = await App.sb.auth.mfa.challenge({ factorId: factor.id }); if (ch.error) throw ch.error;
        const v = await App.sb.auth.mfa.verify({ factorId: factor.id, challengeId: ch.data.id, code }); if (v.error) throw v.error; done(true); }
      catch (e) { m.textContent = /invalid|expired|code/i.test(e.message || '') ? 'That code did not work. Wait for the next code in your app and try again. If it keeps failing, check the clock on your phone is set automatically.' : (e.message || 'Could not verify.'); b.disabled = false; b.textContent = 'Verify'; const i = $('#gCode', g); i.value = ''; i.focus(); } };
  });
}
async function gate() {
  if (!window.supabase) { gateView('The sign-in service did not load. Check your connection and reload the page.', true); return null; }
  App.sb = window.supabase.createClient(App.SUPA.url, App.SUPA.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  try { const { data } = await App.sb.auth.getSession(); const u = data && data.session && data.session.user;
    if (allowedUser(u)) { if (await checkCode()) await stepUp(); const g0 = $('#gate'); if (g0) g0.remove(); return u; } if (u) await App.sb.auth.signOut(); } catch (e) { console.error(e); }
  return new Promise(done => {
    const g = gateView(''); const f = $('#gateF', g); setTimeout(() => { const e = $('#gEm', g); if (e) e.focus(); }, 50);
    f.onsubmit = async ev => { ev.preventDefault(); ev.stopPropagation(); const m = $('#gMsg', g), b = $('#gBtn', g), em = $('#gEm', g).value.trim(), pw = $('#gPw', g).value;
      if (!em || !pw) { m.textContent = 'Enter your email and password.'; return; }
      b.disabled = true; b.textContent = 'Signing in…'; m.textContent = '';
      try { const { data, error } = await App.sb.auth.signInWithPassword({ email: em, password: pw }); if (error) throw error;
        if (!allowedUser(data.user)) { await App.sb.auth.signOut(); throw new Error('This account does not have access.'); }
        if (await checkCode()) { await stepUp(); }
        g.remove(); done(data.user); }
      catch (e) { m.textContent = /invalid/i.test(e.message || '') ? 'Wrong email or password.' : (e.message || 'Sign-in failed.'); b.disabled = false; b.textContent = 'Sign in'; $('#gPw', g).select(); } };
  });
}

/* ---------- start ---------- */
App.start = async () => {
  applyTheme();
  const user = await gate(); if (!user) return;
  App.user = user;
  App.sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT') { App.clearCache(); location.reload(); } });
  shell(); applyTheme();
  if (App.journal) App.journal.init();
  loadCache(); App.render();
  await App.reload('silent'); App.render();
  window.addEventListener('hashchange', App.render);
  setInterval(() => { if (App.marketOpen() && !document.hidden && !$('.modal-bg')) App.reload('silent').then(() => { if (!document.activeElement || !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) App.render(); }); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('.modal-bg')) App.reload('silent').then(App.render); });
  window.addEventListener('pageshow', e => { if (e.persisted) App.reload('silent').then(App.render); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { applyTheme(); App.render(); });
};
