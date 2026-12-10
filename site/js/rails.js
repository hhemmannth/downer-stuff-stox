/* DownerStuff side panels and live logo (10 Dec 2026, v37).
   On wide screens (1500 px and up) the empty space beside the page holds two panels whose content follows the page you are on:
     left : today's two-trade limit ring, the market session dial with live countdowns, the 5-point pre-trade checklist, quick links
     right: the next best A+ setup for this page, your performance curve for this segment, market and upcoming events
   Behind them a very faint "mood aurora" tints the margins green or red with the market. Phones and screens under 1500 px are unchanged.
   Nothing here changes a rule, a score, a hold-back or any P&L maths: the panels only read the scanner data and your journal. */
'use strict';
(() => {
  const R = App.rails = {}, KEY = 'ds_rails_v1', CHK = 'ds_chk_v1', WIDE = '(min-width: 1500px)';
  const mq = window.matchMedia ? matchMedia(WIDE) : { matches: false, addEventListener() { } };
  const pref = () => store.get(KEY, {}) || {};
  R.on = () => mq.matches && !pref().off;
  const still = () => !!App._calmForever || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- which content goes with which page ---------- */
  const SEG = { swing: 'swing', options: 'options', intraday: 'intraday', gold: 'gold', journal: 'journal', analytics: 'journal', review: 'journal', monthly: 'journal', yearly: 'journal',
    market: 'context', news: 'context', dashboard: 'india', premarket: 'india', backtest: 'lab', stock: 'swing' };
  R.seg = () => { const { page, q } = App.route(); if (page === 'trade') { const s = q.get('s'); return SEG[s] || 'india'; } return SEG[page] || 'other'; };
  const CATS = { swing: ['Swing', 'Positional'], options: ['Options'], intraday: ['Intraday'], gold: ['Commodity'] };
  const SEGNAME = { swing: 'Swing', options: 'Nifty options', intraday: 'Intraday', gold: 'Gold', journal: 'All trades', india: 'All trades', context: 'All trades', lab: 'All trades', other: 'All trades' };
  const chkSet = seg => seg === 'swing' ? 'swing' : (seg === 'options' || seg === 'intraday') ? 'intra' : seg === 'gold' ? 'gold' : 'any';

  /* ---------- small helpers ---------- */
  const nowIST = () => { const t = istNow(); return { min: t.getUTCHours() * 60 + t.getUTCMinutes(), sec: t.getUTCSeconds(), dow: t.getUTCDay(), ymd: t.toISOString().slice(0, 10) }; };
  const dur = m => { m = Math.max(0, Math.round(m)); const d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mm = m % 60; return d ? `${d}d ${h}h` : h ? `${h}h ${String(mm).padStart(2, '0')}m` : `${mm}m`; };
  const hm = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; const h = Math.floor(m / 60), mm = m % 60, ap = h < 12 ? 'am' : 'pm'; return `${h % 12 || 12}:${String(mm).padStart(2, '0')} ${ap}`; };
  /* minutes from UTC of a time zone today (Tokyo, London and New York keep their own summer time) */
  const tzOff = tz => { try { const p = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date()).forEach(x => p[x.type] = +x.value);
    const u = Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute), n = new Date(); n.setUTCSeconds(0, 0); return Math.round((u - n.getTime()) / 6e4); } catch (e) { return 0; } };
  const toIST = (tz, h, m = 0) => ((h * 60 + m - tzOff(tz) + 330) % 1440 + 1440) % 1440;
  const inWin = (m, a, b) => a <= b ? m >= a && m < b : m >= a || m < b;
  const until = (m, a) => ((a - m) % 1440 + 1440) % 1440;
  const sym = (s, d) => `${esc(s)}${d ? ` <span class="rl-side ${d === 'short' ? 'bad' : 'good'}">${d === 'short' ? 'SHORT' : 'LONG'}</span>` : ''}`;
  const card = (cls, title, body, extra = '') => `<section class="rw ${cls}"${extra}><h3>${title}</h3>${body}</section>`;

  /* ---------- 1. today's two-trade limit ---------- */
  function wRing() {
    let ds = { n: 0, left: 2, losses: 0, blocked: false, why: '' }; try { if (App.journal && App.journal.dayStatus) ds = App.journal.dayStatus(); } catch (e) { }
    const n = Math.min(2, ds.n), arc = (i, on) => { const a0 = (-90 + 12 + i * 180) * Math.PI / 180, a1 = (-90 + 168 + i * 180) * Math.PI / 180, r = 44, c = 60;
      return `<path class="rg-seg${on ? ' on' : ''}" d="M${(c + r * Math.cos(a0)).toFixed(2)} ${(c + r * Math.sin(a0)).toFixed(2)} A${r} ${r} 0 0 1 ${(c + r * Math.cos(a1)).toFixed(2)} ${(c + r * Math.sin(a1)).toFixed(2)}"/>`; };
    const msg = ds.blocked ? `<b>Done for today.</b> ${ds.why === 'two losses today' ? 'Two losses: trading stops.' : 'Two trades taken.'} Close the charts; even an A+ waits for tomorrow.`
      : n === 1 ? '<b>1 trade left.</b> Only an A+ earns it.' : '<b>2 trades left.</b> A+ only, every segment.';
    return card('rw-ring' + (ds.blocked ? ' done' : ''), 'Today\'s limit', `<div class="rg-wrap"><svg class="rg" viewBox="0 0 120 120" role="img" aria-label="${n} of 2 trades taken today">
      <circle class="rg-tick" cx="60" cy="60" r="55"/><circle class="rg-in" cx="60" cy="60" r="34"/>${arc(0, n >= 1)}${arc(1, n >= 2)}
      <text x="60" y="64" text-anchor="middle" class="rg-n">${n}<tspan class="rg-of">/2</tspan></text><text x="60" y="80" text-anchor="middle" class="rg-l">TRADES TODAY</text></svg><i class="rg-floor" aria-hidden="true"></i></div>
      <p class="rl-msg">${msg}</p>${ds.losses ? `<p class="rl-sub bad">${ds.losses} loss${ds.losses > 1 ? 'es' : ''} today</p>` : ''}`);
  }

  /* ---------- 2. session dial: a 24-hour clock in IST with the world sessions, the NSE session and (on Gold) the busy open windows ---------- */
  function sessions() {
    const S = [['Tokyo', 'Asia/Tokyo', 9, 0, 18, 0], ['London', 'Europe/London', 8, 0, 17, 0], ['New York', 'America/New_York', 8, 0, 17, 0]].map(([n, tz, h0, m0, h1, m1]) => ({ n, a: toIST(tz, h0, m0), b: toIST(tz, h1, m1) }));
    const K = [{ n: 'London open', a: toIST('Europe/London', 8), b: toIST('Europe/London', 10) }, { n: 'New York open', a: toIST('America/New_York', 8), b: toIST('America/New_York', 10) }];
    return { S, K };
  }
  function nextNSE(now) {
    const hol = (App.data.news || {}).holidays || [], trade = d => { const w = new Date(d + 'T00:00:00Z').getUTCDay(); return w > 0 && w < 6 && !hol.includes(d); };
    const today = trade(now.ymd);
    if (today && now.min < 555) return { lbl: 'NSE opens in', m: 555 - now.min, open: false };
    if (today && now.min < 930) return { lbl: 'NSE closes in', m: 930 - now.min, open: true };
    let d = new Date(now.ymd + 'T00:00:00Z'), days = 0; do { d = new Date(d.getTime() + 864e5); days++; } while (!trade(d.toISOString().slice(0, 10)) && days < 15);
    return { lbl: 'NSE opens ' + (days === 1 ? 'tomorrow' : d.toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' })), m: days * 1440 - now.min + 555, open: false };
  }
  function wDial() {
    const seg = R.seg(), gold = seg === 'gold', now = nowIST(), { S, K } = sessions(), c = 75, A = m => (m / 1440) * 2 * Math.PI - Math.PI / 2;
    const P = (r, m) => `${(c + r * Math.cos(A(m))).toFixed(2)} ${(c + r * Math.sin(A(m))).toFixed(2)}`;
    const arc = (r, a, b, cl) => { const span = ((b - a) % 1440 + 1440) % 1440; return `<path class="${cl}" d="M${P(r, a)} A${r} ${r} 0 ${span > 720 ? 1 : 0} 1 ${P(r, b)}"/>`; };
    const wkend = now.dow === 0 || now.dow === 6;
    let ticks = ''; for (let h = 0; h < 24; h++) ticks += `<path class="dl-t${h % 6 ? '' : ' big'}" d="M${P(h % 6 ? 70 : 68, h * 60)} L${P(73, h * 60)}"/>`;
    const lbl = [0, 6, 12, 18].map(h => { const a = A(h * 60), r = 61; return `<text class="dl-h" x="${(c + r * Math.cos(a)).toFixed(1)}" y="${(c + r * Math.sin(a) + 3).toFixed(1)}" text-anchor="middle">${h === 0 ? '12a' : h === 12 ? '12p' : h > 12 ? (h - 12) + 'p' : h + 'a'}</text>`; }).join('');
    const rs = [52, 47, 42], arcs = S.map((s, i) => arc(rs[i], s.a, s.b, 'dl-s' + (!wkend && inWin(now.min, s.a, s.b) ? ' live' : ''))).join('');
    const nse = arc(36, 555, 930, 'dl-nse' + (!gold && App.marketOpen() && App.tradingDay() ? ' live' : '') + (gold ? ' dim' : ''));
    const kz = gold ? K.map(k => arc(36, k.a, k.b, 'dl-kz' + (!wkend && inWin(now.min, k.a, k.b) ? ' live' : ''))).join('') : '';
    let big, sub;
    if (gold) {
      if (wkend) { big = 'Weekend'; sub = 'gold reopens Monday'; }
      else { const live = K.find(k => inWin(now.min, k.a, k.b)); if (live) { big = dur(until(now.min, live.b)); sub = live.n + ' · left'; } else { const nx = K.map(k => ({ k, m: until(now.min, k.a) })).sort((x, y) => x.m - y.m)[0]; big = dur(nx.m); sub = 'to ' + nx.k.n; } }
    } else { const n = nextNSE(now); big = dur(n.m); sub = n.lbl.replace('NSE ', ''); }
    const rows = (gold ? K : S).map(s => { const on = !wkend && inWin(now.min, s.a, s.b); return `<li class="${on ? 'live' : ''}"><i></i><span>${s.n}</span><b>${hm(s.a)}–${hm(s.b)}</b></li>`; }).join('');
    return card('rw-dial', gold ? 'Gold sessions (IST)' : 'Market clock (IST)', `<div class="dl-wrap"><svg class="dl" viewBox="0 0 150 150" role="img" aria-label="${esc(sub + ' ' + big)}">
      <circle class="dl-face" cx="75" cy="75" r="74"/>${ticks}${lbl}${arcs}${nse}${kz}
      <g class="dl-hand" style="transform:rotate(${(now.min / 1440 * 360).toFixed(2)}deg)"><path d="M75 75 L75 4"/><circle cx="75" cy="4" r="2.6"/></g><circle class="dl-hub" cx="75" cy="75" r="28"/>
      <text x="75" y="76" text-anchor="middle" class="dl-big">${esc(big)}</text><text x="75" y="88" text-anchor="middle" class="dl-sub">${esc(sub)}</text></svg></div>
      <ul class="dl-rows">${!gold ? `<li class="${App.marketOpen() && App.tradingDay() ? 'live nse' : 'nse'}"><i></i><span>NSE</span><b>9:15 am–3:30 pm</b></li>` : ''}${rows}</ul>`, ' id="rwDial"' + (gold ? ' data-g' : ''));
  }

  /* ---------- 4. pre-trade checklist (page-aware time frames); "I took this" asks for it first ---------- */
  const TF = { swing: ['1D', '1H'], intra: ['15m', '5m'], gold: ['Higher TF', 'Entry TF'], any: ['Higher TF', 'Entry TF'] };
  const items = set => { const [a, b] = TF[set]; return [`${a} CHoCH + BOS (structure)`, 'Pullback into FVG + order block', set === 'swing' ? '1H close above 9 EMA, 1.5x volume' : `${b} close back above 9 EMA, with volume`, 'Score 8+ (A+), no hold-back, no event risk', 'Stop at structure, size from it, 2R+ room']; };
  const chkGet = () => { const c = store.get(CHK, null); return c && c.d === todayIST() ? c : { d: todayIST(), s: {} }; };
  R.chkDone = set => { const v = chkGet().s[set] || []; return items(set).every((_, i) => v[i]); };
  function wCheck() {
    const set = chkSet(R.seg()), v = chkGet().s[set] || [], L = items(set), n = L.filter((_, i) => v[i]).length;
    return card('rw-chk' + (n === 5 ? ' ready' : ''), `Before you trade <span class="rl-cnt">${n}/5</span>`, `<ul class="ck">${L.map((t, i) => `<li><button type="button" data-ck="${set}|${i}" aria-pressed="${!!v[i]}"><i></i><span>${esc(t)}</span></button></li>`).join('')}</ul>
      <div class="ck-bar"><em style="width:${n * 20}%"></em></div><p class="rl-sub">${n === 5 ? 'Ready. Take it only if it is A+ and you have a trade left.' : '"I took this" asks for all five first.'}${n ? ' <a href="#" data-ckreset>Clear</a>' : ''}</p>`, ' id="rwChk"');
  }

  /* ---------- quick links (follow the page) ---------- */
  const LINKS = { swing: [['swing', 'Swing A+ list'], ['backtest', 'Backtest lab'], ['journal', 'Journal'], ['playbook', 'Playbook']], options: [['options', 'Nifty options'], ['market', 'Market regime'], ['news', 'Events'], ['journal', 'Journal']],
    intraday: [['intraday', 'Intraday'], ['options', 'Nifty options'], ['market', 'Market'], ['journal', 'Journal']], gold: [['gold', 'XAUUSD Gold'], ['news', 'Events'], ['backtest', 'Backtest lab'], ['journal', 'Journal']],
    journal: [['journal', 'Trades'], ['analytics', 'Analytics'], ['review', 'Weekly review'], ['monthly', 'Monthly report']], context: [['market', 'Market'], ['news', 'News & events'], ['premarket', 'Pre-market'], ['dashboard', 'Today']],
    india: [['premarket', 'Pre-market'], ['swing', 'Swing A+'], ['options', 'Nifty options'], ['journal', 'Journal']], lab: [['backtest', 'Backtest lab'], ['swing', 'Swing'], ['gold', 'Gold'], ['analytics', 'Analytics']],
    other: [['dashboard', 'Today'], ['swing', 'Swing'], ['journal', 'Journal'], ['settings', 'Settings']] };
  const wLinks = () => card('rw-links', 'Jump to', `<nav class="ql">${(LINKS[R.seg()] || LINKS.other).map(([k, t]) => `<a href="#/${k}"${App.route().page === k ? ' class="on"' : ''}>${esc(t)}</a>`).join('')}</nav>`);

  /* ---------- 6. next best A+ setup for this page ---------- */
  const SKIP = /^(WATCH|DROP|CANCEL|INVALID|EXPIRED|CLOSED|STOPPED|HIT)/i;
  function candidates(seg) {
    const out = [], add = (sec, arr) => (arr || []).forEach(s => { if (s && s.grade === 'A+' && !SKIP.test(s.status || '')) out.push(Object.assign({ _sec: sec }, s)); });
    if (seg === 'swing' || seg === 'india' || seg === 'other' || seg === 'journal' || seg === 'lab' || seg === 'context') add('swing', (App.data.swing || {}).setups);
    if (seg !== 'swing' && seg !== 'gold') { add('options', (App.data.options || {}).setups); if (seg !== 'options') add('intraday', (App.data.intraday || {}).setups); }
    if (seg === 'gold' || seg === 'india' || seg === 'other') { const G = App.lazyNow('gold'); if (G && G.styles) Object.entries(G.styles).forEach(([st, v]) => add('gold', ((v || {}).setups || []).map(s => Object.assign({ symbol: 'XAUUSD', _style: st }, s)))); else needGold(); }
    const live = s => s._sec !== 'swing' ? 1 : 0;
    return out.sort((a, b) => live(b) - live(a) || (b.score || 0) - (a.score || 0) || (b.stage || 0) - (a.stage || 0) || (b.rvol || 0) - (a.rvol || 0));
  }
  let goldAsked = 0; function needGold() { if (goldAsked && Date.now() - goldAsked < 120000) return; goldAsked = Date.now(); App.lazy('gold', 120000).then(() => R.paint()).catch(() => { }); }
  function ladder(s) {
    const lv = [['T1', s.t1, 'good'], ['Entry', s.entry, 'ink'], ['Stop', s.sl, 'bad']].filter(x => isNum(x[1])); if (lv.length < 2) return '';
    const px = isNum(s.price) ? s.price : null, all = lv.map(x => x[1]).concat(px != null ? [px] : []), hi = Math.max(...all), lo = Math.min(...all), sp = hi - lo || 1, y = v => 8 + (hi - v) / sp * 64;
    const d = px != null ? Math.max(0, Math.abs(px - s.entry) / (Math.abs(s.entry - s.sl) || 1)) : 0;
    return `<svg class="ld" viewBox="0 0 200 80" role="img" aria-label="Key levels"><rect class="ld-zone" x="18" y="${Math.min(y(s.entry), y(s.sl)).toFixed(1)}" width="96" height="${Math.abs(y(s.entry) - y(s.sl)).toFixed(1)}"/>
      <rect class="ld-win" x="18" y="${Math.min(y(s.entry), y(s.t1)).toFixed(1)}" width="96" height="${Math.abs(y(s.entry) - y(s.t1)).toFixed(1)}"/>
      ${lv.map(([l, v, c]) => `<path class="ld-l ${c}" d="M14 ${y(v).toFixed(1)} H118"/><text class="ld-t ${c}" x="124" y="${(y(v) + 3.5).toFixed(1)}">${l} ${fmt(v, v > 999 ? 0 : 2)}</text>`).join('')}
      ${px != null ? `<circle class="ld-px" cx="66" cy="${y(px).toFixed(1)}" r="3.4"/>` : ''}</svg>${px != null && d > 1.2 ? '<p class="rl-sub warn">Price has run from the entry: wait for a retest or skip.</p>' : ''}`;
  }
  function wNext() {
    const seg = R.seg(), C = candidates(seg), s = C[0], title = `Next A+ ${seg === 'swing' ? 'swing' : seg === 'options' ? 'option' : seg === 'intraday' ? 'intraday' : seg === 'gold' ? 'gold' : 'setup'}`;
    if (!App._firstLoadDone && !Object.keys(App.data).length) return card('rw-next', title, '<p class="rl-sub">Loading the scan…</p>');
    if (!s) return card('rw-next empty', title, `<div class="nx-none"><b>No A+ right now.</b><span>Waiting is a position. Nothing here means nothing worth your two trades.</span></div>`);
    const risk = isNum(s.entry) && isNum(s.sl) ? Math.abs(s.entry - s.sl) : null, rrv = risk && isNum(s.t1) ? Math.abs(s.t1 - s.entry) / risk : null;
    const href = s._sec === 'gold' ? '#/gold' : `#/trade?s=${s._sec}&id=${encodeURIComponent(s.symbol + '|' + (s.direction || 'long'))}`;
    const secN = { swing: 'Swing', options: 'Options', intraday: 'Intraday', gold: 'Gold' + (s._style ? ' · ' + s._style : '') }[s._sec];
    return card('rw-next', title, `<a class="nx" href="${href}"><div class="nx-top"><div><b class="nx-sym">${sym(s.instrument || s.symbol, s._sec === 'swing' ? '' : s.direction)}</b><small>${esc(secN)}${s.status ? ' · ' + esc(String(s.status).split('(')[0].trim().toLowerCase()) : ''}</small></div>${App.ui.ring(s.score || 0, s.max_score || 10)}</div>
      <div class="nx-k"><span><small>Entry</small><b>${fmt(s.entry)}</b></span><span><small>Stop</small><b class="bad">${fmt(s.sl)}</b></span><span><small>R:R</small><b class="good">${rrv ? '1:' + rrv.toFixed(1) : '-'}</b></span></div>${ladder(s)}</a>
      ${C.length > 1 ? `<p class="rl-sub">${C.length - 1} more A+ on ${s._sec === 'gold' ? '<a href="#/gold">Gold</a>' : `<a href="#/${s._sec}">${esc(secN)}</a>`}. You still take at most two today.</p>` : ''}`);
  }

  /* ---------- 7. performance curve for this segment ---------- */
  function wPerf() {
    const seg = R.seg(), cats = CATS[seg]; let T = []; try { T = App.journal.enrich().filter(t => t.closed && isNum(t.net) && (!cats || cats.includes(t.cat))); } catch (e) { }
    const key = t => t.xkey || t.d; T.sort((a, b) => key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0);
    const name = SEGNAME[seg] || 'All trades';
    if (!T.length) return card('rw-perf', `Performance · ${esc(name)}`, '<p class="rl-sub">No closed trades here yet. Your curve appears after the first one.</p>');
    const mon = todayIST().slice(0, 7), M = T.filter(t => key(t).slice(0, 7) === mon), net = M.reduce((a, t) => a + t.net, 0), win = M.length ? M.filter(t => t.res === 'Win').length / M.length : null;
    const Rm = M.filter(t => isNum(t.r)), avgR = Rm.length ? Rm.reduce((a, t) => a + t.r, 0) / Rm.length : null, sumR = Rm.reduce((a, t) => a + t.r, 0);
    let st = 0, sk = ''; for (let i = T.length - 1; i >= 0; i--) { const r = T[i].res; if (r === 'BE') continue; if (!sk) sk = r; if (r === sk) st++; else break; }
    const L = T.slice(-40); let c = 0; const pts = [0].concat(L.map(t => c += t.net)), mx = Math.max(...pts), mn = Math.min(...pts), sp = mx - mn || 1;
    const X = i => (i / (pts.length - 1 || 1)) * 196 + 2, Y = v => 6 + (mx - v) / sp * 52, line = pts.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(' ');
    const up = pts[pts.length - 1] >= 0, zero = Y(0);
    const goal = +(((App.journal.J() || {}).set || {}).goalR || 0), gf = goal ? Math.max(0, Math.min(1, sumR / goal)) : 0;
    return card('rw-perf', `Performance · ${esc(name)}`, `<div class="pf-curve ${up ? 'up' : 'down'}"><svg viewBox="0 0 200 64" preserveAspectRatio="none" role="img" aria-label="Equity curve, last ${L.length} closed trades">
        <defs><linearGradient id="pfG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="pf-s0"/><stop offset="1" class="pf-s1"/></linearGradient></defs>
        <path class="pf-0" d="M0 ${zero.toFixed(1)} H200"/><path class="pf-a" d="${line} L${X(pts.length - 1).toFixed(1)} 64 L2 64Z"/><path class="pf-l" d="${line}"/><circle class="pf-dot" cx="${X(pts.length - 1).toFixed(1)}" cy="${Y(pts[pts.length - 1]).toFixed(1)}" r="2.6"/></svg>
        <small>last ${L.length} closed · ${inrS(pts[pts.length - 1])}</small></div>
      <div class="pf-k"><span><small>This month</small><b class="${cls(net)}">${M.length ? inrS(net) : '-'}</b></span><span><small>Win rate</small><b>${win == null ? '-' : Math.round(win * 100) + '%'}</b></span><span><small>Avg R</small><b class="${cls(avgR)}">${avgR == null ? '-' : rr(avgR)}</b></span></div>
      ${st > 1 ? `<p class="pf-st ${sk === 'Win' ? 'good' : 'bad'}"><i aria-hidden="true">${sk === 'Win' ? '🔥' : '❄'}</i> ${st} ${sk === 'Win' ? 'wins' : 'losses'} in a row${sk === 'Loss' ? ': smaller size, A+ only' : ''}</p>` : ''}
      ${goal ? `<div class="pf-goal"><span>Month goal ${sg(sumR, 1)}R of ${goal}R</span><i><em style="width:${(gf * 100).toFixed(0)}%"></em></i></div>` : '<p class="rl-sub"><a href="#/journal">Set a monthly R goal</a> to see a goal bar.</p>'}`);
  }

  /* ---------- journal pages: today's trades ---------- */
  function wToday() {
    let T = []; try { T = App.journal.enrich().filter(t => t.d === todayIST()); } catch (e) { }
    const li = t => `<li><span><b>${esc(t.inst || '?')}</b><small>${esc(t.cat || '')}${t.grade ? ' · ' + esc(t.grade) : ''}</small></span><em class="${t.open ? '' : cls(t.net)}">${t.open ? 'open' : isNum(t.r) ? rr(t.r) : inrS(t.net)}</em></li>`;
    return card('rw-today', `Today's trades <span class="rl-cnt">${T.length}/2</span>`, T.length ? `<ul class="td">${T.map(li).join('')}</ul>` : '<p class="rl-sub">No trades today. Waiting for an A+ is the job.</p>');
  }

  /* ---------- 9. market (India or gold) and the events coming up ---------- */
  function evTime(e) { const t = /^\d\d:\d\d$/.test(e.time || '') ? e.time : '09:15'; return new Date(`${e.date}T${t}:00+05:30`).getTime(); }
  function wMarket() {
    const seg = R.seg(), gold = seg === 'gold', M = App.data.market || {}, I = M.indices || {}, B = M.breadth || {};
    let top = '';
    if (gold) { const G = App.lazyNow('gold'); if (!G) needGold();
      top = G ? `<div class="mk-rows"><div><span>XAU/USD</span><b>${fmt(G.price, 2)}</b><small class="${G.market_open ? 'good' : ''}">${G.market_open ? 'open' : 'closed'}</small></div>
        <div><span>Session</span><b>${esc(G.session || '-')}</b><small>${G.entry_window ? 'entry window' : 'outside window'}</small></div>
        <div><span>Gold trades</span><b>${G.trades_today || 0}/${G.max_day || 2}</b><small>${G.open_now || 0} open</small></div></div>
        ${G.feed && !G.feed.ok ? `<p class="rl-sub warn">Feed: ${esc(G.feed.reason || 'not updating')}</p>` : G.feed ? `<p class="rl-sub">Feed ${esc(G.feed.provider || '')}, ${isNum(G.feed.lag_min) ? G.feed.lag_min.toFixed(0) + ' min behind' : ''}</p>` : ''}` : '<p class="rl-sub">Loading gold…</p>';
    } else {
      const row = (n, x, d) => x && isNum(x.price) ? `<div><span>${n}</span><b>${fmt(x.price, d)}</b><small class="${cls(x.change_pct)}">${sg(x.change_pct)}%</small></div>` : '';
      top = `<div class="mk-rows">${row('Nifty 50', I.nifty, 1)}${row('Bank Nifty', I.banknifty, 1)}${row('India VIX', I.vix, 2)}</div>`;
      if (isNum(B.advancers) && isNum(B.decliners)) { const tot = B.advancers + B.decliners || 1;
        top += `<div class="mk-br"><div class="mk-brl"><span class="good">${B.advancers} up</span><span>Nifty 500 breadth</span><span class="bad">${B.decliners} down</span></div><i><em style="width:${(B.advancers / tot * 100).toFixed(1)}%"></em></i></div>`; }
      if (M.daily && M.daily.label) top += `<p class="rl-sub">Regime: <b>${esc(M.daily.label)}</b>${M.generated_at ? ' · ' + hmIST(M.generated_at) : ''}</p>`;
    }
    const N = App.data.news || {}, now = Date.now(); let E = (N.events || []).filter(e => e && e.date && evTime(e) > now - 6 * 3600e3).sort((a, b) => evTime(a) - evTime(b));
    if (gold) E = E.filter(e => e.type !== 'expiry' && e.type !== 'holiday').concat(E.filter(e => e.type === 'expiry' || e.type === 'holiday')).slice(0, 4).sort((a, b) => evTime(a) - evTime(b));
    const hiE = E.find(e => e.impact === 'high' && evTime(e) > now && evTime(e) - now < 10 * 864e5 && (!gold || e.type === 'global'));
    const when = e => { const m = (evTime(e) - now) / 6e4, d = e.date === todayIST() ? 'Today' : dur(Math.max(0, m)).replace(/ \d+m$/, ''); return /^\d\d:\d\d$/.test(e.time || '') ? `${e.date === todayIST() ? 'Today' : dateIST(e.date + 'T12:00:00+05:30')} ${hm(+e.time.slice(0, 2) * 60 + +e.time.slice(3))}` : (e.date === todayIST() ? 'Today' : 'in ' + d); };
    const flag = (N.risk_flags || [])[0];
    const ev = `${flag && !gold && App.route().page !== 'news' && (N.generated_at || '').slice(0, 10) === todayIST() ? `<p class="mk-flag">${esc(flag)}</p>` : ''}
      ${hiE ? `<div class="mk-cd" data-at="${evTime(hiE)}"><small>Next high-impact</small><b>${esc(hiE.title)}</b><span class="mk-cdv">${dur((evTime(hiE) - now) / 6e4)}</span></div>` : ''}
      <ul class="mk-ev">${E.filter(e => e !== hiE).slice(0, 3).map(e => `<li class="${e.impact}"><i></i><span>${esc(e.title)}</span><b>${esc(when(e))}</b></li>`).join('') || (hiE ? '' : '<li><span>No events in the calendar.</span></li>')}</ul>`;
    const heads = App.route().page === 'market' ? (N.headlines || []).filter(h => h.impact === 'high').slice(0, 3) : [];
    return card('rw-mkt', gold ? 'Gold and events' : 'Market and events', top + `<div class="rl-div"></div>` + ev +
      (heads.length ? `<div class="rl-div"></div><ul class="mk-hl">${heads.map(h => `<li><a href="${esc(h.link)}" target="_blank" rel="noopener">${esc(h.title)}</a><small>${esc(h.source || '')}${h.published ? ' · ' + ago(h.published) : ''}</small></li>`).join('')}</ul>` : ''), ' id="rwMkt"');
  }

  /* ---------- 11. mood aurora: the margins take a faint tint from the market (or, on journal pages, from today's P&L) ---------- */
  function mood() {
    const seg = R.seg(); let v = null;
    if (seg === 'gold') { const G = App.lazyNow('gold'), cs = G && G.chart && G.chart.candles; if (cs && cs.length > 2) { const f = cs[0], l = cs[cs.length - 1], o = Array.isArray(f) ? f[0] : f.o, c = Array.isArray(l) ? l[3] : l.c; if (isNum(o) && isNum(c) && o) v = (c - o) / o * 100; } }
    else if (seg === 'journal') { try { const rs = App.journal.riskStatus(); if (rs && isNum(rs.realizedRs.day) && rs.realizedRs.day) v = rs.realizedRs.day > 0 ? .8 : -.8; } catch (e) { } }
    if (v == null) { const n = ((App.data.market || {}).indices || {}).nifty || (App.data.options || {}).snapshot; v = n && isNum(n.change_pct) ? n.change_pct : 0; }
    return v;
  }
  R.mood = mood;
  function paintMood() {
    const v = mood(), a = Math.min(1, Math.abs(v) / 1.2), el = document.documentElement;
    el.style.setProperty('--mood', v > .05 ? 'var(--good)' : v < -.05 ? 'var(--bad)' : 'var(--ink)');
    el.style.setProperty('--mood-a', (0.10 + 0.22 * a).toFixed(3));
  }

  /* ---------- mount, paint, tick ---------- */
  function mount() {
    if ($('#railL')) return;
    document.body.insertAdjacentHTML('beforeend', `<div class="rails-fx" aria-hidden="true"><i class="af a1"></i><i class="af a2"></i><i class="af a3"></i><i class="rain l"></i><i class="rain r"></i></div>
      <aside class="rail rail-l" id="railL" aria-label="Today: limit, clock and checklist"></aside><aside class="rail rail-r" id="railR" aria-label="Setup, performance and events"></aside>
      <button type="button" class="rails-show" id="railsShow" hidden title="Show side panels">Panels</button>`);
    const L = $('#railL');
    L.addEventListener('click', e => {
      const b = e.target.closest('[data-ck]'); if (b) { const [set, i] = b.dataset.ck.split('|'), c = chkGet(); c.s[set] = c.s[set] || []; c.s[set][+i] = !c.s[set][+i]; store.set(CHK, c); repl('#rwChk', wCheck()); return; }
      if (e.target.closest('[data-ckreset]')) { e.preventDefault(); const c = chkGet(), set = chkSet(R.seg()); c.s[set] = []; store.set(CHK, c); repl('#rwChk', wCheck()); }
    });
    document.body.addEventListener('click', e => { if (e.target.closest('[data-railsoff]')) { const p = pref(); p.off = true; store.set(KEY, p); R.paint(); App.toast('Side panels hidden. Bring them back with "Panels" at the bottom left.'); } });
    $('#railsShow').onclick = () => { const p = pref(); delete p.off; store.set(KEY, p); R.paint(); };
    mq.addEventListener && mq.addEventListener('change', () => R.paint());
    setInterval(() => { if (!R.on() || document.hidden) return; repl('#rwDial', wDial()); repl('#rwMkt', wMarket()); }, 30000);
  }
  function repl(sel, html) { const el = $(sel); if (el) el.outerHTML = html; }
  R.paint = () => {
    if (!$('header.top')) return; mount();
    const on = R.on(), el = document.documentElement, show = $('#railsShow');
    el.classList.toggle('rails-on', on); if (show) show.hidden = !(mq.matches && pref().off);
    if (!on) return;
    paintMood();
    const L = $('#railL'), Rr = $('#railR'), off = '<button type="button" class="rl-off" data-railsoff>Hide panels</button>';
    try { L.innerHTML = wRing() + wDial() + wCheck() + wLinks() + off; } catch (e) { console.error(e); L.innerHTML = ''; }
    try { const sg0 = R.seg(); Rr.innerHTML = sg0 === 'journal' ? wPerf() + wToday() + wNext() : sg0 === 'context' ? wMarket() + wNext() + wPerf() : wNext() + wPerf() + wMarket(); } catch (e) { console.error(e); Rr.innerHTML = ''; }
    L.dataset.seg = Rr.dataset.seg = R.seg();
  };

  /* "I took this" and "+ Trade" ask for the checklist and respect the two-trade day. A second tap within 8 seconds goes through
     (for logging an old trade, or when you have checked on your own). Only while the panels are on screen. */
  let pass = 0;
  window.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-took],#addTrade'); if (!b || !R.on() || Date.now() < pass) return;
    const sec = b.dataset.took ? b.dataset.took.split('|')[0] : null, set = sec ? chkSet(sec) : chkSet(R.seg());
    let ds = null; try { ds = App.journal.dayStatus(); } catch (x) { }
    const blocked = ds && ds.blocked, need = !R.chkDone(set); if (!blocked && !need) return;
    e.preventDefault(); e.stopImmediatePropagation(); pass = Date.now() + 8000;
    App.toast(blocked ? `Your day is done (${ds.why}). Tap again only to log an earlier trade.` : 'Tick the 5 checks in the left panel first. Tap again to log anyway.', 5000);
    const c = $(blocked ? '.rw-ring' : '#rwChk'); if (c) { c.classList.remove('nudge'); void c.offsetWidth; c.classList.add('nudge'); }
  }, true);

  /* repaint the panels after every page render */
  const r0 = App.render; App.render = function () { const out = r0.apply(this, arguments); try { R.paint(); } catch (e) { console.error(e); } try { if (App.logoMood) App.logoMood(); } catch (e) { } return out; };

  /* ---------- the live logo: an extruded metal "DS" that tilts, with a comet orbit in the market's colour and a faint candle tape behind ----------
     Canvas 2D, no library. The orbit's colour follows Nifty (gold price on the Gold page), its speed follows how much the market moved,
     and it pulses when fresh data arrives. It follows the mouse while you hover. One still frame in calm mode or with reduced motion. */
  App.logoStart = () => {
    const box = $('.logo3d'), cv = box && $('canvas', box); if (!cv || cv._on) return; cv._on = 1;
    const ctx = cv.getContext('2d'); if (!ctx) return;
    let S = 44, dpr = 1, ink = '255,255,255', dark = true, moodRGB = '255,255,255', E = .2, A = 0, last = 0, raf = 0, px = 0, py = 0, tx = 0, ty = 0, pulse = -1e9, spin = -1e9;
    const size = () => { const r = box.getBoundingClientRect(); S = Math.max(28, Math.round(r.width || 44)); dpr = Math.min(window.devicePixelRatio || 1, 2.5); cv.width = S * dpr; cv.height = S * dpr; };
    const colours = () => { const cs = getComputedStyle(document.documentElement), i = (cs.getPropertyValue('--ink') || '#fff').trim().toLowerCase(); dark = !(i.startsWith('#0') || i.startsWith('#1') || i === '#000' || i.startsWith('rgb(0') || i.startsWith('#2')); ink = dark ? '255,255,255' : '10,10,10';
      const hex = v => { v = (v || '').trim(); const m = v.match(/^#([0-9a-f]{6})$/i); return m ? [0, 2, 4].map(k => parseInt(m[1].slice(k, k + 2), 16)).join(',') : null; };
      const mv = R.mood ? R.mood() : 0; E = Math.min(1, Math.abs(mv) / 1.5); moodRGB = (mv > .05 ? hex(cs.getPropertyValue('--good')) : mv < -.05 ? hex(cs.getPropertyValue('--bad')) : null) || ink; };
    App.logoMood = () => { const was = moodRGB; colours(); if (was !== moodRGB) pulse = performance.now(); if (still()) draw(performance.now()); };
    App.logoPulse = () => { pulse = performance.now(); };
    const tape = Array.from({ length: 11 }, (_, i) => { const o = Math.sin(i * 1.7) * .5 + Math.cos(i * .6) * .3; return [o, o + Math.sin(i * 2.3) * .35, .15 + Math.abs(Math.sin(i * 3.1)) * .3]; });
    const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
    function orbit(t, front) {
      const rx = S * .44, ry = S * .14, rot = -.38, cr = Math.cos(rot), sr = Math.sin(rot), c = S / 2;
      if (!front) { ctx.globalAlpha = dark ? .28 : .3; ctx.strokeStyle = `rgb(${moodRGB})`; ctx.lineWidth = .8; ctx.beginPath(); ctx.ellipse(c, c, rx, ry, rot, 0, Math.PI * 2); ctx.stroke(); }
      [[A, 22, 1.7], [A + Math.PI, 12, 1.1]].forEach(([h, n, w]) => { for (let k = n; k >= 0; k--) { const a = h - k * .075, z = Math.sin(a); if ((z > 0) !== front) continue;
        const x = Math.cos(a) * rx, y = Math.sin(a) * ry, X = c + x * cr - y * sr, Y = c + x * sr + y * cr, f = 1 - k / n;
        ctx.globalAlpha = (.12 + .88 * f) * (front ? 1 : .55); ctx.fillStyle = `rgb(${moodRGB})`; ctx.beginPath(); ctx.arc(X, Y, (.35 + w * f) * (front ? 1.15 : .85), 0, Math.PI * 2); ctx.fill(); } });
      ctx.globalAlpha = 1;
    }
    function draw(now) {
      const dt = Math.min(64, now - (last || now)); last = now; A += dt * (.0011 + .0026 * E);
      px += (tx - px) * .12; py += (ty - py) * .12;
      const c = S / 2; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, S, S);
      /* glass tile */
      rr(1, 1, S - 2, S - 2, S * .26); ctx.fillStyle = dark ? '#0b0b0c' : '#f7f7f5'; ctx.fill(); const g = ctx.createLinearGradient(0, 0, S, S); g.addColorStop(0, `rgba(${ink},${dark ? .16 : .09})`); g.addColorStop(.55, `rgba(${ink},${dark ? .045 : .03})`); g.addColorStop(1, `rgba(${ink},${dark ? .09 : .06})`);
      ctx.fillStyle = g; ctx.fill(); const rim = ctx.createLinearGradient(0, 0, S, S); rim.addColorStop(0, `rgba(${ink},${dark ? .55 : .35})`); rim.addColorStop(.5, `rgba(${ink},${dark ? .12 : .1})`); rim.addColorStop(1, `rgba(${ink},${dark ? .3 : .2})`); ctx.strokeStyle = rim; ctx.lineWidth = 1; ctx.stroke();
      ctx.save(); rr(1, 1, S - 2, S - 2, S * .26); ctx.clip();
      /* candle tape scrolling behind */
      const off = (now * .006) % (S / 6);
      tape.forEach(([o, cl, wk], i) => { const x = i * S / 6 - off, up = cl > o, y0 = c + o * S * .2, y1 = c + cl * S * .2; ctx.globalAlpha = dark ? .13 : .1; ctx.fillStyle = `rgb(${up ? moodRGB : ink})`;
        ctx.fillRect(x + S * .03, Math.min(y0, y1) - wk * S * .1, .6, Math.abs(y1 - y0) + wk * S * .2); ctx.fillRect(x, Math.min(y0, y1), S * .07, Math.max(1, Math.abs(y1 - y0))); });
      ctx.globalAlpha = 1;
      /* pulse ring on fresh data */
      const pt = (now - pulse) / 900; if (pt >= 0 && pt < 1) { ctx.globalAlpha = (1 - pt) * .6; ctx.strokeStyle = `rgb(${moodRGB})`; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(c, c, S * (.12 + .5 * pt), 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
      ctx.restore();
      /* soft glow in the market's colour behind the letters */
      const gl = ctx.createRadialGradient(c, c, 0, c, c, S * .46); gl.addColorStop(0, `rgba(${moodRGB},${dark ? .30 + .25 * E : .18})`); gl.addColorStop(1, `rgba(${moodRGB},0)`); ctx.fillStyle = gl; ctx.fillRect(0, 0, S, S);
      orbit(now, false);
      /* extruded monogram */
      const sp = (now - spin) / 1100, flip = sp >= 0 && sp < 1 ? (1 - Math.cos(sp * Math.PI)) * Math.PI : 0;
      const th = .42 * Math.sin(now * .00062) + px * .9 + flip, ph = .16 * Math.sin(now * .00047 + 1) + py * .6, sx = Math.cos(th), fs = S * .4;
      ctx.font = `800 ${fs}px Archivo, "IBM Plex Sans", system-ui, sans-serif`; try { ctx.fontStretch = 'expanded'; } catch (e) { } ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const L = 7, ddx = -Math.sin(th) * S * .016, ddy = Math.sin(ph) * S * .014 + S * .007;
      const face = s => { ctx.save(); ctx.translate(c, c + S * .02); ctx.scale(Math.max(.06, Math.abs(sx)), 1); ctx.fillText('DS', 0, 0); ctx.restore(); };
      for (let k = L; k >= 1; k--) { ctx.save(); ctx.translate(ddx * k, ddy * k); const sh = dark ? 28 + (L - k) * 13 : 175 - (L - k) * 14; ctx.fillStyle = `rgb(${sh},${sh},${sh})`; face(); ctx.restore(); }
      const hp = Math.max(.12, Math.min(.88, .5 + Math.sin(th) * .55)), fg = ctx.createLinearGradient(c - S * .3, c - S * .22, c + S * .3, c + S * .24);
      if (dark) { fg.addColorStop(0, '#ffffff'); fg.addColorStop(Math.max(0, hp - .2), '#cfcfcf'); fg.addColorStop(hp, '#ffffff'); fg.addColorStop(Math.min(1, hp + .2), '#bdbdbd'); fg.addColorStop(1, '#8f8f8f'); }
      else { fg.addColorStop(0, '#3a3a3a'); fg.addColorStop(Math.max(0, hp - .2), '#0a0a0a'); fg.addColorStop(hp, '#4a4a4a'); fg.addColorStop(Math.min(1, hp + .2), '#111111'); fg.addColorStop(1, '#000000'); }
      ctx.save(); ctx.translate(0, -S * .012); ctx.fillStyle = dark ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.7)'; face(); ctx.restore();      // rim light on the top edge
      ctx.fillStyle = fg; face();
      ctx.save(); ctx.translate(c, c + S * .02); ctx.scale(Math.max(.06, Math.abs(sx)), 1); ctx.lineWidth = .6 / Math.max(.3, Math.abs(sx)); ctx.strokeStyle = dark ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.25)'; ctx.strokeText('DS', 0, 0); ctx.restore();
      orbit(now, true);
      /* light sweep across the glass every few seconds */
      const sw = (now % 6500) / 6500; if (sw < .22) { const x = -S + sw / .22 * S * 3; ctx.save(); rr(1, 1, S - 2, S - 2, S * .26); ctx.clip(); const lg = ctx.createLinearGradient(x, 0, x + S * .5, S); lg.addColorStop(0, `rgba(${ink},0)`); lg.addColorStop(.5, `rgba(${ink},${dark ? .16 : .1})`); lg.addColorStop(1, `rgba(${ink},0)`); ctx.fillStyle = lg; ctx.fillRect(0, 0, S, S); ctx.restore(); }
      if (!still()) raf = requestAnimationFrame(t => { if (document.hidden) { last = 0; raf = requestAnimationFrame(draw); } else draw(t); });
    }
    const brand = box.closest('.brand3d') || box;
    brand.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || still()) return; const r = box.getBoundingClientRect(); tx = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width - .5)) * .9; ty = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height - .5)) * .9; });
    brand.addEventListener('pointerleave', () => { tx = ty = 0; });
    brand.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && performance.now() - spin > 4000) spin = performance.now(); });
    size(); colours(); draw(performance.now());
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (still()) draw(performance.now()); });
    if (window.ResizeObserver) new ResizeObserver(() => { const s0 = S; size(); if (s0 !== S || still()) draw(performance.now()); }).observe(box);
    const mo = new MutationObserver(() => App.logoMood()); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-calm'] });
    App._logoRaf = () => raf;
  };
  /* fresh data makes the orbit pulse */
  const rl0 = App.reload; App.reload = async function () { const out = await rl0.apply(this, arguments); try { if (App.logoPulse) App.logoPulse(); } catch (e) { } return out; };
})();
