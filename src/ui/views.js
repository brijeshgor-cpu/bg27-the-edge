// The four tabs and the end report. Each returns an HTML string; app.js wires the clicks.
import { watchList } from './prefs.js';
import { netWorth, loan } from '../engine.js';
import { todayNews } from '../world.js';
import { byStoryTime } from '../news.js';
import { table, fixturesFor } from '../football.js';
import { pe } from '../stocks.js';
import { status as vStatus } from '../ventures.js';
import { START_CASH, SOURCES, COM_GROUPS, LOAN, MODES, modeOf, startOf } from '../data.js';
import { SPORT_ICONS } from './sporticons.js';
import { MORE, SPORTS as SPORT_NAMES } from '../sports.js';
import { esc, money, money0, signed, signed0, price, pct, pctPlain, cls, qty, ord, srcChip, dayLabel, formDots } from './fmt.js';
import { lineChart, spark, allocBar, allocLegend, donut, bars } from './charts.js';
import { runs, bestRuns, ghost, modeRuns } from '../records.js';
import { SPORTS, runnerOf, f1Table } from '../sports.js';
import { moreSub } from '../sports_more.js';
import { storyList, shownNews } from './news.js';

// change since the close one day before yesterday's close: yesterday's move plus this morning's open
export const day1 = a => a.px / a.hist[a.hist.length - 2] - 1;

export const MKT = { shares: 'Shares', commodities: 'Commodities', crypto: 'Crypto', property: 'Property', startups: 'Start-ups', football: 'Sports', sport: 'Sports', predictions: 'Predictions' };

export function holdingsValue(G) {
  const W = G.W, P = G.P, v = { shares: 0, commodities: 0, crypto: 0, property: 0, startups: 0, football: 0, predictions: 0 };
  const k = { share: 'shares', commodity: 'commodities', crypto: 'crypto' };
  for (const id in P.pos) v[k[W.A[id].kind]] += Math.round(P.pos[id].q * W.A[id].px * 100);
  for (const b of P.bets) v[b.kind === 'sport' ? 'football' : b.kind] += b.stake;
  for (const x of P.vent) v[x.kind] += x.amt;
  return v;
}

// Owner (Portfolio redesign): only what's held, largest first, cash last; a pie (donut) or a bar, remembered per device.
const MK = [['shares', 'Shares', 'c-sh'], ['commodities', 'Commodities', 'c-cm'], ['crypto', 'Crypto', 'c-cr'], ['property', 'Property', 'c-pp'],
  ['startups', 'Start-ups', 'c-su'], ['football', 'Sports', 'c-fb'], ['predictions', 'Predictions', 'c-pr']];
export function allocParts(G) {
  const v = holdingsValue(G), cash = Math.max(0, G.P.cash);
  const held = MK.filter(([k]) => v[k] > 0).map(([k, label, c]) => ({ k, label, v: v[k], cls: c, txt: money0(v[k]) })).sort((a, b) => b.v - a.v);
  const parts = [...held, { k: 'cash', label: 'Cash', v: cash, cls: 'c-cash', txt: money0(cash) }];
  return { parts, held, total: parts.reduce((s, p) => s + p.v, 0), cash };
}
export const allocMode = () => { try { return localStorage.getItem('bg27-alloc') === 'bar' ? 'bar' : 'pie'; } catch { return 'pie'; } };
export function allocation(G) {
  const { parts, total, cash } = allocParts(G), inv = total ? 1 - cash / total : 0;
  if (allocMode() === 'bar') return allocBar(parts);
  return `<div class="pie">${donut(parts, pctPlain(inv, 0), modeOf(G).invest ? 'invested' : 'staked')}${allocLegend(parts, total)}</div>`;
}
// One plain fact about concentration (owner: facts, never advice).
function concFact(G) {
  const { held, total } = allocParts(G);
  if (!held.length || !total) return '';
  const W = G.W, P = G.P;
  const items = [...Object.keys(P.pos).map(id => ({ n: W.A[id].name, v: Math.round(P.pos[id].q * W.A[id].px * 100), kind: W.A[id].kind })),
    ...P.vent.map(x => ({ n: x.label, v: x.amt })), ...P.bets.map(b => ({ n: b.label, v: b.stake }))].sort((a, b) => b.v - a.v);
  const top = items[0], ts = top.v / total, m = held[0], ms = m.v / total;
  if (items.length === 1 || ts > 0.5) return `${pctPlain(ts, 0)} of what you own is in one ${top.kind === 'crypto' ? 'coin' : top.kind === 'share' ? 'company' : 'holding'}, ${esc(top.n)}.`;
  return `${pctPlain(ms, 0)} of what you own is in ${m.label.toLowerCase()}; your biggest single holding is ${esc(top.n)} (${pctPlain(ts, 0)}).`;
}

// A link for something a news item relates to.
export function relLink(W, id) {
  if (W.A[id]) return `<button class="tag" data-open="asset:${esc(id)}">${esc(W.A[id].name)}</button>`;
  const m = W.matches.find(x => x.id === id);
  if (m) return `<button class="tag" data-open="match:${esc(id)}">${esc(W.teams[m.h].short)} v ${esc(W.teams[m.a].short)}</button>`;
  const vv = W.ventures.find(x => x.id === id);
  if (vv) return `<button class="tag" data-open="venture:${esc(id)}">${esc(vv.name)}</button>`;
  const ev = (W.events || []).find(x => x.id === id);
  if (ev) return `<button class="tag" data-open="event:${esc(id)}">${esc(ev.sport === 'boxing' ? 'Fight' : ev.title)}</button>`;
  const p = W.preds.find(x => x.id === id);
  // prediction markets were removed (owner): economic events and results are news, not betting markets
  return '';
}
const shortQ = p => p.type === 'rate' ? 'Rate decision' : p.type === 'infl' ? 'Inflation' : p.type === 'gdp' ? 'Growth' : p.kind === 'earn' ? 'Results' : p.kind === 'appr' ? 'Approval' : p.kind === 'upgrade' ? 'Upgrade' : 'Launch';

export function newsList(W, items, empty = 'No news.') { return storyList(W, items, empty); }

function nwChart(G, h = 200) {
  const P = G.P;
  let g = ghost(G.mode || 'all');
  if (g && G.W.done && g.length === P.nw.length && g.every((v, i) => v === P.nw[i])) g = null; // this game is the best run
  const series = [{ v: P.nw, cls: 'me' }];
  if (g && !G.replay) series.push({ v: g, cls: 'ghost' });
  const W = G.W;
  return lineChart({ series, xMax: W.days, fy: v => money0(v), xl: W.days <= 10 ? [[0, 'Start'], ...[...Array(W.days)].map((_, i) => [i + 1, 'Day ' + (i + 1)]).filter(([i]) => (i % 2 === 0 && i < W.days - 1) || i === W.days)] : [[0, 'Start'], [10, 'Day 10'], [20, 'Day 20'], [W.days, 'Day ' + W.days]], h })
    + (g && !G.replay ? '<p class="legend-note"><i class="lg-me"></i>This game <i class="lg-ghost"></i>Your best run</p>' : '');
}

// ---------- Today ----------
export function todayView(G) {
  const W = G.W, P = G.P;
  if (W.done) return endView(G);
  const nw = netWorth(G), lastClose = P.nw[P.nw.length - 1], S0 = startOf(G), prof = nw - S0, MD = modeOf(G);
  const best = bestRuns(runs(), G.mode || 'all')[0];
  const inv = nw + (P.debt || 0) - P.cash;
  const news = todayNews(W).filter(n => shownNews(W, n));
  const L = P.last;
  let mine = '';
  const ov = overnightHTML(G, false);
  if (L && L.day === W.day - 1 && (ov || L.bets.length || L.divs.length || (L.vents || []).length)) {
    const bs = P.closed.filter(b => L.bets.includes(b.uid)), vs = P.ventClosed.filter(x => (L.vents || []).includes(x.uid));
    mine = `<div class="card"><h2>Your results from yesterday</h2>${ov ? `<h3>Shares, commodities and crypto</h3>${ov}` : ''}${bs.length || vs.length || L.divs.length ? (ov ? '<h3>Bets, payouts and dividends</h3>' : '') : ''}<ul class="rows">${bs.map(betResult).join('')}
      ${vs.map(x => `<li><span>${esc(x.label)} <small>${esc(x.res)}</small></span><b class="${cls(x.pl)}">${signed(x.pl)}</b></li>`).join('')}
      ${L.divs.map(x => `<li><span>Dividend from ${esc(W.A[x.id].name)}</span><b class="up">${signed(x.amt)}</b></li>`).join('')}</ul></div>`;
  }
  return `
  <div class="pagehead"><div><h1>Today</h1><p class="muted">Day ${W.day} of ${W.days} · world ${esc(G.seed)}${G.replay ? ' · replay, not counted in records' : ''}</p></div></div>
  ${loanWarnHTML(G)}
  ${mine}
  <section class="hero">
    <div class="card nwcard">
      <div class="lbl">Net worth</div>
      <div class="bigrow"><span class="big">${money(nw)}</span><span class="${cls(prof)} chg">${pct(nw / S0 - 1, 2)} <span class="muted">since start</span></span></div>
      <div class="subrow">${W.day > 1 ? `<span>Yesterday <b class="${cls(L ? L.change : 0)}">${signed(L ? L.change : 0)}</b></span>` : ''}<span>Today so far <b class="${cls(nw - lastClose)}">${signed(nw - lastClose)}</b></span></div>
      ${nwChart(G)}
    </div>
    <div class="card stats">
      <div class="st"><span>Available cash</span><b>${money(P.cash)}</b></div>
      <div class="st"><span>${MD.invest ? 'Invested' : 'In open bets'}</span><b>${money(inv)}</b></div>
      ${P.debt ? `<div class="st"><span>You owe</span><b><button class="linkb" data-open="loan:me">${money(P.debt)}</button></b></div>` : ''}
      <div class="st"><span>Profit</span><b class="${cls(prof)}">${signed(prof)}</b></div>
      <div class="st"><span>Best run</span><b>${best ? signed0(best.profit) : '—'}</b></div>
      <div class="st tm"><span>Time elapsed</span><b>${W.day - 1} / ${W.days} days</b><div class="prog"><i style="width:${((W.day - 1) / W.days * 100).toFixed(1)}%"></i></div></div>
    </div>
  </section>
  ${todayPortfolio(G)}
  <section class="two">
    <div class="card"><h2>Your briefing</h2>${briefingHTML(G, news)}
      <button class="btn ghostb more-news" data-go="news-all">All ${news.length} stories in News →</button>
    </div>
    <div class="col">
      ${MD.invest ? `<div class="card"><h2>Movers &amp; upcoming</h2>${moversHTML(G)}</div>
      <div class="card"><h2>Economy</h2>${econHTML(W)}</div>` : `<div class="card"><h2>On today</h2>${onTodayHTML(G)}</div>`}
    </div>
  </section>
  <div class="card helpcard"><div><h2>New to the game?</h2><p class="muted">The Help guide explains the rules, ${MD.invest ? 'every market' : 'every sport'} and how the news works.</p></div><button class="btn" data-go="help">Open the Help guide</button></div>
  <div class="restart-row"><button class="btn ghostb" data-act="menu">Main menu</button></div>`;
}

// Your briefing (owner): only what concerns you today. Today's deadlines for your holdings, bets and investments
// (plus funding rounds closing tonight and economic figures, which can matter to anyone), then this morning's
// stories that mention something you hold, have bet on or invested in. Never padded with general stories.
function briefingHTML(G, news) {
  const W = G.W, P = G.P, inv = modeOf(G).invest; // Sports Challenge: bets only, no rounds or economy figures

  const held = Object.keys(P.pos), betRefs = P.bets.map(b => b.ref), ventRefs = P.vent.map(x => x.ref);
  const mineIds = new Set([...held, ...betRefs, ...ventRefs]);
  const due = []; // [open, label, when, kind]
  for (const b of P.bets) {
    const m = W.matches.find(x => x.id === b.ref), ev = (W.events || []).find(x => x.id === b.ref);
    if (m || (ev && ev.day === W.day)) due.push([m ? 'match:' + m.id : 'event:' + ev.id, `Your bet: ${b.label} at ${Number(b.odds).toFixed(2)}`, 'Settles tonight', 'bet']);
  }
  for (const id of held) {
    const a = W.A[id];
    if (a.kind !== 'share') continue;
    if (a.earnDay === W.day) due.push(['asset:' + id, `${a.name} results`, 'Today, at the close', 'hold']);
    else if (a.earnDay === W.day + 1) due.push(['asset:' + id, `${a.name} results`, 'Tomorrow', 'hold']);
    if (a.div && a.divDay === W.day + 1) due.push(['asset:' + id, `${a.name} dividend: hold at today's close to get it`, 'Paid tomorrow', 'hold']);
  }
  for (const x of P.vent) {
    const v = W.ventures.find(y => y.id === x.ref);
    if (v && !v.res && v.day - W.day <= 1) due.push(['venture:' + v.id, `${v.name}: ${v.kind === 'property' ? 'completion' : v.milestone.toLowerCase()}`, v.day === W.day ? 'Pays out tonight' : 'Pays out tomorrow', 'vent']);
  }
  if (inv) for (const v of W.ventures) if (vStatus(W, v) === 'open' && v.close === W.day && !ventRefs.includes(v.id)) due.push(['venture:' + v.id, `Last day to invest in ${v.name}`, 'Round closes tonight', 'all']);
  if (inv) for (const m of W.preds.filter(p => ['rate', 'infl', 'gdp'].includes(p.type) && p.status !== 'settled' && p.day === W.day)) due.push(['go:news-economy', { rate: 'Interest rate decision', infl: 'Inflation figure', gdp: 'Growth figure' }[m.type], 'Today, at the close', 'all']);
  const mine = news.filter(n => n.type !== 'result' && (n.rel || []).some(id => mineIds.has(id))).sort(byStoryTime).slice(0, 6); // newest first, like the News tab: never by kind, so the order gives nothing away
  const nothing = !held.length && !P.bets.length && !P.vent.length;
  const dueHTML = due.length ? `<ul class="bdue">${due.map(([o, l, w, k]) => `<li><button data-open="${esc(o)}"><span class="bk bk-${k}"></span><span class="bl">${esc(l)}</span><small>${esc(w)}</small></button></li>`).join('')}</ul>` : '';
  return `${due.length ? `<h3>Today</h3>${dueHTML}` : ''}
    ${nothing ? `<p class="muted">${inv ? `You don't hold anything yet, so there's nothing personal to report. Your briefing will follow your ${modeOf(G).sports ? 'shares, bets and investments' : 'shares and investments'} once you have some.` : `You haven't placed a bet yet, so there's nothing personal to report. Your briefing will follow your bets once you have some.`}</p>`
      : `<h3>${inv ? (modeOf(G).sports ? 'About your holdings and bets' : 'About your holdings') : 'About your bets'}</h3>${newsList(W, mine, inv ? (modeOf(G).sports ? 'No stories about your holdings or bets this morning.' : 'No stories about your holdings this morning.') : 'No stories about your bets this morning.')}`}`;
}

function moversHTML(G) {
  const W = G.W;
  const movers = Object.values(W.A).map(a => ({ a, c: day1(a) })).sort((x, y) => Math.abs(y.c) - Math.abs(x.c)).slice(0, 4);
  const up = [];
  const SP = modeOf(G).sports;
  if (SP && W.matches.length) up.push({ open: 'go:markets-sports-football', name: `${W.matches.length} football matches`, mkt: 'Sports', val: 'Today', cls: '' });
  if (SP) for (const ev of (W.events || []).filter(e => e.day >= W.day && e.day - W.day <= 1)) up.push({ open: ev.day === W.day ? 'event:' + ev.id : 'go:markets-sports-' + ev.sport, name: ev.title, mkt: SPORTS[ev.sport], val: dayLabel(ev.day, W.day) });
  for (const m of W.preds.filter(p => ['rate', 'infl', 'gdp'].includes(p.type) && p.status !== 'settled' && p.day >= W.day && p.day - W.day <= 3)) up.push({ open: 'go:news-economy', name: { rate: 'Interest rate decision', infl: 'Inflation figure', gdp: 'Growth figure' }[m.type], mkt: 'Economy', val: dayLabel(m.day, W.day) });
  for (const c of W.cos.filter(c => c.earnDay >= W.day && c.earnDay - W.day <= 3)) up.push({ open: 'asset:' + c.id, name: `${c.name} results`, mkt: 'Shares', val: dayLabel(c.earnDay, W.day) });
  for (const v of W.ventures) {
    const st = vStatus(W, v);
    if (st === 'open' && v.close - W.day <= 1) up.push({ open: 'venture:' + v.id, name: `${v.name}: round closes`, mkt: MKT[v.kind], val: dayLabel(v.close, W.day) });
    else if (st === 'soon' && v.open - W.day <= 2) up.push({ open: 'venture:' + v.id, name: `${v.name}: round opens`, mkt: MKT[v.kind], val: dayLabel(v.open, W.day) });
    else if (st === 'running' && v.day - W.day <= 3) up.push({ open: 'venture:' + v.id, name: `${v.name}: ${v.kind === 'property' ? 'completion' : v.milestone.toLowerCase()}`, mkt: MKT[v.kind], val: dayLabel(v.day, W.day) });
  }
  for (const c of W.cos.filter(c => c.div && c.divDay >= W.day && c.divDay - W.day <= 3)) up.push({ open: 'asset:' + c.id, name: `${c.name} dividend`, mkt: 'Shares', val: dayLabel(c.divDay, W.day) });
  const row = (o, name, mkt, val, c = '') => `<tr data-open="${esc(o)}" tabindex="0"><td>${esc(name)}</td><td class="hm muted">${esc(mkt)}</td><td class="r ${c}">${esc(val)}</td></tr>`;
  return `<table class="tbl"><thead><tr><th>Biggest moves</th><th class="hm">Market</th><th class="r">1 day</th></tr></thead><tbody>
    ${movers.map(m => row('asset:' + m.a.id, m.a.name, { share: 'Shares', commodity: 'Commodities', crypto: 'Crypto' }[m.a.kind], pct(m.c), cls(m.c))).join('')}</tbody></table>
    <table class="tbl"><thead><tr><th>Coming up</th><th class="hm">Market</th><th class="r">When</th></tr></thead><tbody>
    ${up.slice(0, 7).map(u => row(u.open, u.name, u.mkt, u.val)).join('') || '<tr><td colspan="3" class="muted">Nothing in the next 3 days.</td></tr>'}</tbody></table>`;
}

// Sports mode (owner): what's on today and tomorrow, by sport, in place of movers and the economy.
export const SP_TABS = [['football', 'Football'], ...Object.entries(SPORT_NAMES)];
function onTodayHTML(G) {
  const W = G.W, rows = d => SP_TABS.map(([k, l]) => {
    const n = k === 'football' ? (d === W.day ? W.matches.length : (W.mdays.includes(d) ? 5 : 0)) : (W.events || []).filter(e => e.sport === k && e.day === d).length;
    const word = k === 'football' || MORE[k]?.type === 'duel' ? (k === 'basketball' ? 'game' : 'match') : k === 'golf' ? 'tournament' : k === 'boxing' ? 'fight' : 'race';
    return n ? `<li><button data-go="markets-sports-${k}"><span class="spi"><svg viewBox="0 0 24 24" aria-hidden="true">${SPORT_ICONS[k]}</svg></span><span>${esc(l)}</span><small>${n} ${word}${n === 1 ? '' : (word === 'match' ? 'es' : 's')}</small></button></li>` : '';
  }).join('');
  const t = rows(W.day), tm = W.day < W.days ? rows(W.day + 1) : '';
  return `<ul class="ontoday">${t || '<li class="muted">Nothing on today.</li>'}</ul>${tm ? `<h3>Tomorrow</h3><ul class="ontoday dim">${tm}</ul>` : ''}`;
}

function econHTML(W) {
  const t = W.track, h = W.econHist, n = h.length;
  const ch = (a, b, d = 1) => { const x = a - b; return Math.abs(x) < 0.05 ? '' : `<small class="${x > 0 ? 'upn' : 'dnn'}">${x > 0 ? '▲' : '▼'} ${Math.abs(x).toFixed(d)}</small>`; };
  const I = t.I.slice(-1)[0].v, I0 = t.I.slice(-2)[0].v, G = t.G.slice(-1)[0].v, G0 = t.G.slice(-2)[0].v;
  const tiles = [
    ['Interest rate', W.e.R.toFixed(2) + '%', n > 1 ? ch(h[n - 1].R, h[n - 2].R, 2) : '', 'Official'],
    ['Inflation tracker', I.toFixed(1) + '%', ch(I, I0), 'Daily estimate, noisy'],
    ['Growth tracker', G.toFixed(1) + '%', ch(G, G0), 'Daily estimate, noisy'],
    ['Consumer confidence', (h[n - 1].C * 10).toFixed(0), n > 1 ? ch(h[n - 1].C * 10, h[n - 2].C * 10, 0) : '', 'Index, 0 = average'],
    ['Unemployment', h[n - 1].U.toFixed(1) + '%', '', 'Official'],
  ];
  return `<div class="econ">${tiles.map(([l, v, c, s]) => `<div class="et"><span>${esc(l)}</span><b>${esc(v)} ${c}</b><small>${esc(s)}</small></div>`).join('')}</div>`;
}

// ---------- Markets ----------
const SECTORS = ['All', 'Technology', 'AI', 'Banking', 'Retail', 'Energy', 'Healthcare', 'Automotive', 'Property', 'Travel', 'Renewables'];

// ---------- Markets (owner's mock-up, GW: icon tabs, search and filters, clean rows with sparklines) ----------
const ICONS = {
  shares: '<path d="M4 20V10M9.5 20V5M15 20v-8M20.5 20V8M2 20h20"/>',
  commodities: '<path d="M7 9h10l3 6H4zM4 15h16l-1.5 4h-13zM9.5 9l1-3h3l1 3"/>',
  crypto: '<path d="M8 4v16M11 4v2M11 18v2M8 6h6a3 3 0 0 1 0 6H8M8 12h7a3 3 0 0 1 0 6H8"/>',
  property: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  startups: '<path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2M9 15l-3-3 5-7c2.5-2.5 6-3 9-3 0 3-.5 6.5-3 9l-7 5zM14.5 9.5h.01M6 12l-3 0 2.5-3h4M12 18v3l3-2.5v-4"/>',
  'Precious metals': '<path d="M6 3h12l4 6-10 12L2 9zM2 9h20M9 3l3 18 3-18M6 3l3 6 3-6 3 6 3-6"/>',
  Energy: '<path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M4 11h10M14 8h2a2 2 0 0 1 2 2v6a1.5 1.5 0 0 0 3 0V8l-3-3"/>',
  'Industrial metals': '<path d="M3 21V9l5 4V9l5 4V5h3l1-2h2l1 2v16zM3 21h18M7 17h1M11 17h1M15 17h1"/>',
  Agriculture: '<path d="M12 21V8M12 12c-3 0-5-2-5-5 3 0 5 2 5 5zM12 12c3 0 5-2 5-5-3 0-5 2-5 5zM12 17c-3 0-5-2-5-5 3 0 5 2 5 5zM12 17c3 0 5-2 5-5-3 0-5 2-5 5zM12 8c-1.5-1-2-3-1-5 1.5 1 2 3 1 5z"/>',
  sports: '<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 5h-5L8 10zM12 3v4M21 10l-5 0M3 10h5M7.5 19.5L9.5 15M16.5 19.5l-2-4.5"/>',
};
const MTABS = [['shares', 'Shares'], ['commodities', 'Commodities'], ['crypto', 'Crypto'], ['property', 'Property'], ['startups', 'Start-ups'], ['sports', 'Sports']];

export function marketsView(G, S) {
  const MD = modeOf(G);
  if (!MD.invest) {
    const sp = S.sp || 'football';
    return `<div class="pagehead"><div><h1>Sports</h1><p class="muted">Day ${G.W.day} of ${G.W.days} · Cash ${money0(G.P.cash)}</p></div></div>
    <nav class="mtabs sptabs" role="tablist">${SP_TABS.map(([k, l]) => `<button role="tab" aria-selected="${sp === k}" data-go="markets-sports-${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${SPORT_ICONS[k]}</svg><span>${l}</span>${onToday(G.W, k) ? '<i class="live" title="On today"></i>' : ''}</button>`).join('')}</nav>
    ${sp === 'football' ? footballHTML(G) : eventsHTML(G, sp)}`;
  }
  const tabs = MD.sports ? MTABS : MTABS.filter(([k]) => k !== 'sports');
  const body = S.mt === 'commodities' ? assetList(G, G.W.com, S, 'commodities') : S.mt === 'crypto' ? assetList(G, G.W.coins, S, 'crypto')
    : S.mt === 'property' || S.mt === 'startups' ? venturesHTML(G, S.mt) : S.mt === 'sports' ? sportsHTML(G, S) : assetList(G, G.W.cos, S, 'shares');
  return `<div class="pagehead"><div><h1>Markets</h1><p class="muted">Day ${G.W.day} of ${G.W.days} · Cash ${money0(G.P.cash)}</p></div></div>
    <nav class="mtabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${S.mt === k}" data-go="markets-${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg><span>${l}</span></button>`).join('')}</nav>
    ${body}`;
}

const initials = a => a.kind === 'crypto' ? a.id : a.kind === 'commodity' ? (a.sym || a.id.slice(0, 2))
  : a.name.replace(/&/g, ' ').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();

// A sparkline with a soft fill under the line (gradients defined once per list).
function sparkFill(v, dir) { // dir: 'up', 'dn' or '' (flat today), from today's change (owner)
  const lo = Math.min(...v), hi = Math.max(...v), r = hi - lo || 1;
  const pts = v.map((x, i) => [(i / (v.length - 1)) * 100, 8 + (1 - (x - lo) / r) * 84]);
  const d = pts.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join('');
  return `<svg class="sfill" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${d}L100 100L0 100Z" fill="url(#${dir === 'up' ? 'gfu' : dir === 'dn' ? 'gfd' : 'gff'})"/><path d="${d}" class="ln ${dir || 'flat'}" vector-effect="non-scaling-stroke"/></svg>`;
}

function assetList(G, all, S, kind) {
  const W = G.W, P = G.P;
  const ch5 = a => a.px / a.hist[Math.max(0, a.hist.length - 6)] - 1;
  const held = a => (P.pos[a.id] ? P.pos[a.id].q * a.px : 0);
  const sorts = { name: ['Name', (a, b) => a.name.localeCompare(b.name)], today: ['Today\'s change', (a, b) => day1(b) - day1(a)], five: ['5-day change', (a, b) => ch5(b) - ch5(a)],
    price: ['Price', (a, b) => b.px - a.px], held: ['Your holdings', (a, b) => held(b) - held(a)], ...(kind === 'shares' ? { pe: ['P/E, lowest first', (a, b) => (pe(a) ?? 1e9) - (pe(b) ?? 1e9)] } : {}) };
  const sort = sorts[S.sort] ? S.sort : 'name';
  const grp = COM_GROUPS.includes(S.grp) ? S.grp : 'All';
  const list = all.filter(a => kind === 'shares' ? S.sec === 'All' || a.sector === S.sec : kind === 'commodities' ? grp === 'All' || a.sector === grp : true).slice().sort(sorts[sort][1]);
  // commodities sorted by name show under their group headings (owner's four groups)
  const grouped = kind === 'commodities' && sort === 'name';
  if (grouped) list.sort((a, b) => COM_GROUPS.indexOf(a.sector) - COM_GROUPS.indexOf(b.sector) || a.name.localeCompare(b.name));
  // your watchlist comes first, in the same order (owner)
  const wl = new Set(watchList()), nw = list.filter(a => wl.has(a.id)).length;
  if (nw) list.sort((a, b) => wl.has(b.id) - wl.has(a.id));
  const grpOf = a => (wl.has(a.id) ? 'watch' : grouped ? a.sector : 'rest');
  const noun = { shares: ['company', 'companies'], commodities: ['commodity', 'commodities'], crypto: ['coin', 'coins'] }[kind];
  const title = { shares: 'Shares', commodities: 'Commodities', crypto: 'Crypto' }[kind];
  const note = kind === 'crypto' ? '<p class="muted small mnote">Crypto moves several times as much as shares, and each trade costs a wider spread.</p>' : '';
  return `<div class="mtools"><label class="msearch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="mq" type="search" placeholder="Search" autocomplete="off" aria-label="Search ${title.toLowerCase()}"></label>
      ${kind === 'commodities' ? `<label class="msel"><select data-sel="grp" aria-label="Group">${['All', ...COM_GROUPS].map(g => `<option value="${esc(g)}" ${grp === g ? 'selected' : ''}>${g === 'All' ? 'All groups' : esc(g)}</option>`).join('')}</select></label>` : ''}
      ${kind === 'shares' ? `<label class="msel"><select data-sel="sec" aria-label="Sector">${SECTORS.map(s => `<option value="${esc(s)}" ${S.sec === s ? 'selected' : ''}>${s === 'All' ? 'All sectors' : esc(s)}</option>`).join('')}</select></label>` : ''}</div>
    <div class="mhead2"><span><b>${title}</b> · <span id="mcount">${list.length}</span>${kind === 'commodities' ? '' : ` ${list.length === 1 ? noun[0] : noun[1]}`}</span>
      <label class="msort">Sort: <select data-sel="sort" aria-label="Sort">${Object.entries(sorts).map(([k, [l]]) => `<option value="${k}" ${sort === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    ${note}${nw ? '' : '<p class="muted small mnote">Tap the star on any page to add it to your watchlist: it shows here first.</p>'}
    <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
      <linearGradient id="gfu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--up)" stop-opacity=".28"/><stop offset="1" stop-color="var(--up)" stop-opacity="0"/></linearGradient>
      <linearGradient id="gfd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--dn)" stop-opacity=".28"/><stop offset="1" stop-color="var(--dn)" stop-opacity="0"/></linearGradient>
      <linearGradient id="gff" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--mut)" stop-opacity=".2"/><stop offset="1" stop-color="var(--mut)" stop-opacity="0"/></linearGradient></defs></svg>
    <ul class="mlist">${list.map((a, i) => {
      const t = day1(a), v = [...a.hist.slice(-7), a.px], p = P.pos[a.id];
      const g = grpOf(a), newG = i === 0 || grpOf(list[i - 1]) !== g;
      const gh = g === 'watch' && newG ? `<li class="mgrp wgrp" data-g="watch"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg>Watchlist <small>${nw}</small></li>`
        : g !== 'watch' && newG && (grouped || nw) ? (grouped ? `<li class="mgrp" data-g="${esc(a.sector)}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[a.sector]}</svg>${esc(a.sector)} <small>${list.filter(x => x.sector === a.sector && !wl.has(x.id)).length}</small></li>` : `<li class="mgrp" data-g="rest">All ${esc(title.toLowerCase())} <small>${list.length - nw}</small></li>`) : '';
      const sub = a.kind === 'share' ? a.sector : a.kind === 'crypto' ? `${a.id} · ${(a.spread * 100).toFixed(1)}% spread` : `per ${a.unit}`;
      return `${gh}<li data-g="${esc(wl.has(a.id) ? 'watch' : grouped ? a.sector : nw ? 'rest' : a.sector || '')}" data-q="${esc((a.name + ' ' + a.id + ' ' + (a.sector || '')).toLowerCase())}"><button data-open="asset:${a.id}">
        <span class="mbadge ${a.kind}">${esc(initials(a))}</span>
        <span class="mname"><b>${esc(a.name)}</b><small>${esc(sub)}${p ? ` · <em>you hold ${money0(p.q * a.px * 100)}</em>` : ''}</small></span>
        <span class="mspark">${sparkFill(v, cls(t))}</span>
        <span class="mpx"><b>${price(a.px)}</b><small class="${cls(t)}">${pct(t)}</small></span></button></li>`;
    }).join('')}</ul>
    <p class="muted small center" id="mnone" hidden>No matches.</p>`;
}


function venturesHTML(G, kind) {
  const W = G.W, list = W.ventures.filter(v => v.kind === kind);
  const order = { open: 0, soon: 1, running: 2, done: 3 };
  const card = v => {
    const st = vStatus(W, v), mine = G.P.vent.filter(x => x.ref === v.id).concat(G.P.ventClosed.filter(x => x.ref === v.id));
    const when = st === 'open' ? `Open for investment until ${dayLabel(v.close, W.day).toLowerCase()}` : st === 'soon' ? `Round opens ${dayLabel(v.open, W.day).toLowerCase()}` : st === 'running' ? `${v.kind === 'property' ? 'Completes' : 'Milestone'} ${dayLabel(v.day, W.day).toLowerCase()}${v.day > W.day + 1 ? ` (day ${v.day})` : ''}` : v.res.label;
    const facts = v.kind === 'property'
      ? [['Target return', pct(v.ret, 1)], ['Completes', 'Day ' + v.day], ['Minimum', money0(v.min)], ['Construction risk', v.risk]]
      : [['Stage', v.milestone], ['Pays out', 'Day ' + v.day], ['Minimum', money0(v.min)], ['Competition', v.comp]];
    return `<button class="card vcard st-${st}" data-open="venture:${v.id}">
      <span class="vs ${st}">${esc(when)}</span>
      <b>${esc(v.name)}</b><small class="muted">${esc(v.kind === 'property' ? `${cap(v.type)} by ${v.dev.name}` : `${v.sector} · ${v.what}`)}</small>
      <span class="vf">${facts.map(([l, x]) => `<span><small>${esc(l)}</small>${esc(x)}</span>`).join('')}</span>
      ${v.kind === 'property' && v.info ? `<span class="vtrac">${v.presold}% ${esc(v.info.pre.toLowerCase().replace(' to a university', ''))} · loan-to-value ${v.ltv}% · ${v.dev.k} of ${v.dev.n} on time</span><span class="vmore">See the full profile ›</span>` : ''}
      ${v.kind !== 'property' && v.revHist ? `<span class="vtrac">£${v.rev}k a month · <i class="${v.growth >= 0 ? 'up' : 'dn'}">${v.growth >= 0 ? '+' : '−'}${Math.abs(v.growth)}% a month</i> · ${v.runway} months of cash</span><span class="vmore">See the full profile ›</span>` : ''}
      ${mine.length ? `<span class="mine">Yours: ${mine.map(x => money0(x.amt) + (x.res ? ` → ${signed0(x.pl)}` : '')).join(', ')}</span>` : ''}
    </button>`;
  };
  const intro = kind === 'property'
    ? 'Development projects. Invest while the round is open; the money is locked until the project completes, then you get your stake back plus the return, less if it runs late or over budget. Valued at cost until then.'
    : 'Early-stage companies raising money. Invest while the round is open; at the milestone your stake is revalued, from nothing if it shuts down to several times your money. Most are long shots. Valued at cost until then.';
  return `<p class="muted small">${intro}</p><div class="mgrid">${list.slice().sort((a, b) => order[vStatus(W, a)] - order[vStatus(W, b)] || a.open - b.open).map(card).join('')}</div>`;
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

function teamTag(W, id) {
  const pos = table(W).findIndex(t => t.id === id) + 1, T = W.teams[id];
  return `<b>${esc(T.name)}</b><small>${ord(pos)} · ${formDots(T.form)}</small>`;
}

// ---------- Sports: football plus F1, boxing and horse racing ----------
const onToday = (W, k) => k === 'football' ? W.matches.length > 0 : (W.events || []).some(e => e.sport === k && e.day === W.day);
function sportsHTML(G, S) {
  const W = G.W, sp = S.sp || 'football';
  return `<div class="seg sp spscroll" role="tablist">${SP_TABS.map(([k, l]) => `<button role="tab" aria-selected="${sp === k}" data-go="markets-sports-${k}">${l}${onToday(W, k) ? ' <i class="live" title="On today"></i>' : ''}</button>`).join('')}</div>
    ${sp === 'football' ? footballHTML(G) : eventsHTML(G, sp)}`;
}

export function runnerSub(W, ev, k) {
  if (MORE[ev.sport]) return moreSub(W, ev, k);
  const x = runnerOf(W, ev, k);
  if (ev.sport === 'f1') return `${x.team} · last 3: ${x.last.slice(-3).map(p => 'P' + p).join(', ')}`;
  if (ev.sport === 'boxing') return `Record ${x.rec[0]}-${x.rec[1]} (${x.rec[2]} KOs) · last 3: ${x.last.join(' ')}`;
  return `${x.trainer} · form ${x.form.slice(-4).join('-')} · ${x.pref === 'Any' ? 'any ground' : 'likes ' + x.pref.toLowerCase() + ' ground'} · age ${x.age}`;
}

function eventCard(G, ev) {
  const W = G.W, mine = G.P.bets.filter(b => b.ref === ev.id);
  const sub = ev.sport === 'racing' ? `${ev.about} Going: ${ev.going.toLowerCase()}.` : ev.about;
  if (ev.sport === 'boxing' || MORE[ev.sport]?.type === 'duel') {
    const B = ev.outs.length - 1, sh = o => MORE[ev.sport]?.team ? o : o.split(' ').slice(-1)[0];
    return `<div class="card mcard ecard"><button class="mhead" data-open="event:${ev.id}"><span><b>${esc(ev.outs[0])}</b><small>${esc(runnerSub(W, ev, 0))}</small></span><span class="v">v</span><span><b>${esc(ev.outs[B])}</b><small>${esc(runnerSub(W, ev, 1))}</small></span></button>
      <p class="muted small">${esc(sub)}</p>
      <div class="odds n${ev.outs.length}">${ev.outs.map((o, k) => `<button data-open="event:${ev.id}:${k}"><span>${o === 'Draw' ? 'Draw' : esc(sh(o))}</span><b>${ev.odds[k].toFixed(2)}</b></button>`).join('')}</div>
      ${mine.length ? `<p class="mine">Your bets: ${mine.map(b => `${esc(ev.outs[b.out])} ${money0(b.stake)}`).join(', ')}</p>` : ''}</div>`;
  }
  const order = ev.runners.map((_, k) => k).sort((a, b) => ev.odds[a] - ev.odds[b]);
  return `<div class="card ecard"><button class="ehead" data-open="event:${ev.id}"><b>${esc(ev.title)}</b><small class="muted">${esc(sub)}</small></button>
    <ul class="rows runners">${order.map(k => `<li><button data-open="event:${ev.id}:${k}"><span><b>${esc(ev.outs[k])}</b><small class="muted">${esc(runnerSub(W, ev, k))}</small></span><b class="od">${ev.odds[k].toFixed(2)}</b></button></li>`).join('')}</ul>
    ${mine.length ? `<p class="mine">Your bets: ${mine.map(b => `${esc(ev.outs[b.out])} ${money0(b.stake)}`).join(', ')}</p>` : ''}</div>`;
}

// The side card for the extra sports: a table or rankings, then how the bets work.
function moreSideHTML(W, sp) {
  const S = MORE[sp], list = W.more[sp].map(x => x).sort((a, b) => S.team ? b.rec[0] - a.rec[0] || a.rec[1] - b.rec[1] : a.rank - b.rank);
  const tbl = S.team ? `<table class="tbl"><thead><tr><th>#</th><th>Team</th><th class="r">P</th><th class="r">W</th><th class="r">L</th><th class="hm">Form</th></tr></thead><tbody>${list.map((t, i) => `<tr><td>${i + 1}</td><td>${esc(t.name)}</td><td class="r">${t.rec[0] + t.rec[1]}</td><td class="r"><b>${t.rec[0]}</b></td><td class="r">${t.rec[1]}</td><td class="hm">${esc(t.form.slice(-5).join(' '))}</td></tr>`).join('')}</tbody></table>`
    : (S.tours ? S.tours.map((tour, g) => [tour[0].toUpperCase() + tour.slice(1) + ' tour', list.filter(t => W.more[sp].indexOf(t) % 2 === g)]) : [[null, list.slice(0, 10)]]).map(([h, L]) => `${h ? `<h3 class="pad">${esc(h)}</h3>` : ''}<table class="tbl"><thead><tr><th>Rank</th><th>Player</th><th class="r">Form</th></tr></thead><tbody>${L.map(t => `<tr><td>${t.rank}</td><td>${esc(t.name)}</td><td class="r">${esc(sp === 'golf' ? t.fin.slice(-3).map(p => p > 12 ? 'MC' : p).join('-') : t.form.slice(-5).join(' '))}</td></tr>`).join('')}</tbody></table>`).join('');
  return `<div class="card flush"><h2 class="pad">${S.team ? 'League table' : 'Rankings'}</h2>${tbl}<p class="pad muted small">${esc(S.how)}</p></div>`;
}

function eventsHTML(G, sp) {
  const W = G.W, evs = (W.events || []).filter(e => e.sport === sp);
  const today = evs.filter(e => e.day === W.day && e.open), next = evs.filter(e => e.day > W.day).slice(0, 4), done = evs.filter(e => e.res != null).reverse().slice(0, 5);
  const bets = G.P.closed.filter(b => b.kind === 'sport');
  const nm = { f1: 'race', boxing: 'fight', racing: 'race', golf: 'tournament', basketball: 'game' }[sp] || 'match';
  return `${today.length ? today.map(ev => eventCard(G, ev)).join('') : `<div class="card"><p>No ${nm} today.${next[0] ? ` The next is on day ${next[0].day}: ${esc(next[0].title)}.` : ''}</p></div>`}
    <section class="two">
      <div class="card"><h2>Coming up</h2>${next.length ? `<ul class="rows">${next.map(e => `<li><span>${esc(e.title)}<small class="muted">${esc(e.about)}</small></span><small>${esc(dayLabel(e.day, W.day))}</small></li>`).join('')}</ul>` : '<p class="muted">Nothing else this game.</p>'}
        <h3>Recent results</h3>${done.length ? `<ul class="rows">${done.map(e => { const mine = bets.filter(b => b.ref === e.id); return `<li><span>${esc(e.title)}<small class="muted">Day ${e.day} · ${esc(e.resTxt)}</small>${mine.map(b => `<small>${wl(b.won)} your bet: ${esc(e.outs[b.out])} · <b class="${cls(b.pl)}">${signed(b.pl)}</b></small>`).join('')}</span></li>`; }).join('')}</ul>` : '<p class="muted">No results yet.</p>'}</div>
      ${sp === 'f1' ? `<div class="card flush"><h2 class="pad">Drivers' championship</h2><table class="tbl"><thead><tr><th>#</th><th>Driver</th><th class="hm">Team</th><th class="r">Last</th><th class="r">Pts</th></tr></thead><tbody>${f1Table(W).map((d, i) => `<tr><td>${i + 1}</td><td>${esc(d.name)}</td><td class="hm">${esc(d.team)}</td><td class="r">P${d.last[d.last.length - 1]}</td><td class="r"><b>${d.pts}</b></td></tr>`).join('')}</tbody></table></div>`
        : MORE[sp] ? moreSideHTML(W, sp)
        : `<div class="card"><h2>How ${sp === 'boxing' ? 'boxing' : 'racing'} bets work</h2><p class="muted small">${sp === 'boxing' ? 'Back either fighter or the draw. Bets settle at the close on the official result: a knockout or the scorecards. Draws are rare, about 1 fight in 25.' : 'Back a horse to win. Bets settle at the close. Form figures show recent finishing positions, oldest first. Some horses run better on soft or firm ground; the going is announced each race morning.'}</p></div>`}
    </section>`;
}

function footballHTML(G) {
  const W = G.W;
  const next = W.mdays.find(d => d > W.day);
  let cards;
  if (!W.matches.length) cards = `<div class="card"><p>Rest day: no matches today.${next ? ` The next round is on day ${next}.` : ''}</p></div>`;
  else cards = `<div class="mgrid">${W.matches.map(m => {
    const inj = m.inj.map(j => `<li>${esc(W.teams[j.team].name)}: ${j.kind === 'att' ? 'top scorer' : 'first-choice centre-back'} ${j.src === 'confirmed' ? 'out (confirmed)' : 'a doubt (rumour)'}</li>`).join('');
    const mine = G.P.bets.filter(b => b.ref === m.id);
    return `<div class="card mcard">
      <button class="mhead" data-open="match:${m.id}"><span>${teamTag(W, m.h)}</span><span class="v">v</span><span>${teamTag(W, m.a)}</span></button>
      ${inj ? `<ul class="inj">${inj}</ul>` : ''}
      <div class="odds">${m.outs.map((o, k) => `<button data-open="match:${m.id}:${k}"><span>${k === 0 ? 'Home' : k === 1 ? 'Draw' : 'Away'}</span><b>${m.odds[k].toFixed(2)}</b></button>`).join('')}</div>
      ${mine.length ? `<p class="mine">Your bets: ${mine.map(b => `${esc(['Home', 'Draw', 'Away'][b.out])} ${money0(b.stake)}`).join(', ')}</p>` : ''}
    </div>`;
  }).join('')}</div>`;
  const tb = table(W);
  const ly = W.played.filter(p => p.day === W.day - 1);
  return `${cards}
    <section class="two">
      <div class="card flush"><h2 class="pad">League table</h2><table class="tbl"><thead><tr><th>#</th><th>Team</th><th class="r">P</th><th class="r hm">W</th><th class="r hm">D</th><th class="r hm">L</th><th class="r">GD</th><th class="r">Pts</th><th class="hm">Form</th></tr></thead>
      <tbody>${tb.map((t, i) => `<tr><td>${i + 1}</td><td>${esc(t.name)}</td><td class="r">${t.P}</td><td class="r hm">${t.W}</td><td class="r hm">${t.D}</td><td class="r hm">${t.L}</td><td class="r">${t.GF - t.GA > 0 ? '+' : ''}${t.GF - t.GA}</td><td class="r"><b>${t.Pts}</b></td><td class="hm">${formDots(t.form)}</td></tr>`).join('')}</tbody></table></div>
      <div class="card"><h2>${ly.length ? 'Yesterday\'s results' : 'Latest results'}</h2>${resultsList(W, ly.length ? ly : W.played.slice(-5), G.P.closed.filter(b => b.kind === 'football'))}
        ${next ? `<h3>Next round, ${esc(dayLabel(next, W.day).toLowerCase())}</h3><ul class="rows">${fixturesFor(W, next).map(([h, a]) => `<li><span>${esc(W.teams[h].name)} v ${esc(W.teams[a].name)}</span></li>`).join('')}</ul>` : ''}</div>
    </section>`;
}

// A settled bet, impossible to misread: WON/LOST badge, the final score, the stake and what came back.
export const wl = won => `<span class="wl ${won ? 'w' : 'l'}">${won ? 'WON' : 'LOST'}</span>`;
export function betResult(b) {
  return `<li class="br"><span>${wl(b.won)} ${esc(b.label)}<small class="muted">${b.score ? esc(b.score) + ' · ' : ''}${money(b.stake)} at ${b.odds.toFixed(2)} · ${b.won ? `paid ${money(b.stake + b.pl)}` : 'stake lost'}</small></span><b class="${cls(b.pl)}">${signed(b.pl)}</b></li>`;
}

// How each share, commodity or coin you held overnight moved: yesterday's price → this morning's.
export function overnight(G) {
  const W = G.W, P = G.P, L = P.last;
  if (!L || !L.px || L.day !== W.day - 1) return null;
  const rows = Object.keys(L.px).filter(id => P.pos[id]).map(id => {
    const a = W.A[id], q = P.pos[id].q, from = L.px[id], to = a.px;
    return { a, q, from, to, r: to / from - 1, pl: Math.round(q * (to - from) * 100) };
  }).sort((x, y) => Math.abs(y.pl) - Math.abs(x.pl));
  return rows.length ? { rows, total: rows.reduce((s, x) => s + x.pl, 0) } : null;
}
export function overnightHTML(G, h3 = true) {
  const o = overnight(G);
  if (!o) return '';
  const arrow = r => r > 0 ? '▲' : r < 0 ? '▼' : '•';
  return `${h3 ? `<h3>Your holdings since yesterday</h3>` : ''}<ul class="rows">${o.rows.map(x => `<li><span><button class="tag" data-open="asset:${esc(x.a.id)}">${esc(x.a.name)}</button><small class="muted">${qty(x.q)} · ${price(x.from)} → ${price(x.to)}</small></span><b class="${cls(x.pl)}">${arrow(x.r)} ${pct(x.r, 1)}<small>${signed(x.pl)}</small></b></li>`).join('')}
    ${o.rows.length > 1 ? `<li class="tot"><span>All holdings</span><b class="${cls(o.total)}">${signed(o.total)}</b></li>` : ''}</ul>`;
}

export function resultsList(W, list, bets = []) {
  return `<ul class="rows">${list.map(p => { const mine = bets.filter(b => b.ref === p.id); return `<li><span>${esc(W.teams[p.h].name)} <b>${p.g[0]}–${p.g[1]}</b> ${esc(W.teams[p.a].name)}${mine.map(b => `<small>${wl(b.won)} your bet: ${esc(['home win', 'draw', 'away win'][b.out])} · <b class="${cls(b.pl)}">${signed(b.pl)}</b></small>`).join('')}</span><small class="muted">xG ${p.xg[0].toFixed(1)}–${p.xg[1].toFixed(1)}</small></li>`; }).join('')}</ul>`;
}

function soonLabel(W, m) {
  const co = m.co && W.A[m.co];
  return m.type === 'rate' ? 'Central bank rate decision' : m.type === 'infl' ? 'Inflation figure' : m.type === 'gdp' ? 'Growth figure'
    : m.kind === 'earn' ? `${co.name} results` : m.kind === 'appr' ? `${co.name} regulatory decision` : `${co.name} product launch`;
}

// Today's short Portfolio card (owner): a small ring and the top lines, or a start prompt while it's all cash.
function todayPortfolio(G) {
  const { parts, held, total, cash } = allocParts(G);
  if (!held.length) return `<section class="card tpf"><h2>Your portfolio</h2><div class="pie">${donut(parts, money0(cash), 'all cash', 132)}
    <div><p class="muted">Everything is in cash. ${modeOf(G).invest ? 'Pick a market to start.' : 'Pick a sport to start.'}</p><div class="btns"><button class="btn white sm" data-nav="markets">${modeOf(G).invest ? 'Browse Markets' : 'See today\'s sport'}</button><button class="btn ghostb sm" data-go="news-all">Read today's news</button></div></div></div></section>`;
  const W = G.W, P = G.P, big = Object.keys(P.pos).map(id => ({ n: W.A[id].name, v: Math.round(P.pos[id].q * W.A[id].px * 100) }))
    .concat(P.vent.map(x => ({ n: x.label, v: x.amt })), P.bets.map(b => ({ n: b.label, v: b.stake }))).sort((a, b) => b.v - a.v)[0];
  return `<section class="card tpf"><div class="lhead"><h2>Your portfolio</h2><button class="linkb" data-go="portfolio">Open ›</button></div>
    <div class="pie sm">${donut(parts, pctPlain(1 - cash / total, 0), modeOf(G).invest ? 'invested' : 'staked', 96)}${allocLegend(parts, total, 4).replace('aleg2', 'aleg2 tight')}</div>
    <p class="muted small tpfb">Biggest holding: ${esc(big.n)} ${money0(big.v)}</p></section>`;
}

// ---------- Portfolio ----------
export function portfolioView(G) {
  const W = G.W, P = G.P, nw = netWorth(G), debt = P.debt || 0, lastClose = P.nw[P.nw.length - 1], S0 = startOf(G), prof = nw - S0, MD = modeOf(G);
  const { held, total } = allocParts(G);
  const pos = Object.keys(P.pos).map(id => {
    const a = W.A[id], p = P.pos[id], val = Math.round(p.q * a.px * 100);
    return { a, p, val, pl: val - p.cost, r: val / p.cost - 1 };
  }).sort((x, y) => y.val - x.val);
  const unreal = pos.reduce((s, x) => s + x.pl, 0);
  const realised = Object.values(P.real).reduce((a, b) => a + b, 0) + P.div;
  const byR = pos.slice().sort((x, y) => y.r - x.r), best = byR[0], worst = byR.length > 1 ? byR[byR.length - 1] : null;
  const share = v => total ? pctPlain(v / total, 0) + ' of portfolio' : '';
  const tile = (l, v, c = '') => `<div><small>${l}</small><b class="${c}">${v}</b></div>`;
  const tile2 = (l, x) => `<div><small>${l}</small><b class="one">${esc(x.a.name)}</b><small class="${cls(x.r)}">${pct(x.r, 1)}</small></div>`;
  const tiles = debt ? tile('You own', money0(nw + debt)) + tile('You owe', money0(debt), 'dn') + tile('Cash ready', money0(P.cash))
    : tile('Cash ready', money0(P.cash)) + (best ? tile2('Best', best) : tile('Best', '—'))
      + (worst ? tile2('Worst', worst) : tile('Worst', '—'));
  const card = (c, name, meta, val, right, open) => `<div class="hcard"${open ? ` data-open="${open}" tabindex="0"` : ''}><i class="${c}"></i><div><b>${name}</b><small>${meta}</small></div><div class="r"><b>${val}</b>${right}</div></div>`;
  const sub = (l, v, pl) => `<div class="hgrp"><span>${l}</span><span>${money0(v)}${pl != null ? ` · <b class="${cls(pl)}">${signed0(pl)}</b>` : ''}</span></div>`;
  const KIND = { share: ['Shares', 'c-sh'], commodity: ['Commodities', 'c-cm'], crypto: ['Crypto', 'c-cr'] };
  let groups = '';
  for (const k of ['share', 'commodity', 'crypto']) {
    const g = pos.filter(x => x.a.kind === k);
    if (!g.length) continue;
    groups += sub(KIND[k][0], g.reduce((s, x) => s + x.val, 0), g.reduce((s, x) => s + x.pl, 0))
      + g.map(({ a, p, val, pl }) => card(KIND[k][1], esc(a.name), `${k === 'share' ? esc(a.sector) + ' · ' : ''}${qty(p.q)} at ${price(p.cost / p.q / 100)} · ${share(val)}`,
        money(val), `<small class="${cls(pl)}">${signed(pl)} · ${pct(pl / p.cost, 1)}</small>`, 'asset:' + a.id)).join('');
  }
  for (const [k, l, c] of [['property', 'Property', 'c-pp'], ['startups', 'Start-ups', 'c-su']]) {
    const g = P.vent.filter(x => x.kind === k);
    if (!g.length) continue;
    groups += sub(l, g.reduce((s, x) => s + x.amt, 0), null)
      + g.map(x => card(c, esc(x.label), `Locked until day ${x.settles} · valued at cost · ${share(x.amt)}`, money(x.amt), '<small class="muted">locked</small>', 'venture:' + esc(x.ref))).join('');
  }
  if (P.bets.length) groups += `<div class="hgrp"><span>Open bets</span><span>${money0(P.bets.reduce((s, b) => s + b.stake, 0))} staked</span></div>`
    + P.bets.map(b => card('c-fb', esc(b.label), `At ${b.odds.toFixed(2)} · settles ${esc(dayLabel(b.settles, W.day).toLowerCase())}`, money(b.stake), `<small class="muted">returns ${money0(Math.round(b.stake * b.odds))}</small>`)).join('');
  const have = new Set([...pos.map(x => ({ share: 'shares', commodity: 'commodities', crypto: 'crypto' })[x.a.kind]), ...P.vent.map(x => x.kind), ...(P.bets.length ? ['sports'] : [])]);
  const notIn = MD.invest ? MTABS.filter(([k]) => !have.has(k) && (MD.sports || k !== 'sports')) : [];
  const fact = concFact(G), mode = allocMode();
  return `<div class="pagehead"><div><h1>Portfolio</h1><p class="muted">Valued at this morning's prices · day ${W.day}</p></div></div>
  ${loanWarnHTML(G)}
  <section class="card pfhero">
    <div class="pfrow"><div><div class="lbl">${debt ? 'Net worth after loan' : 'Net worth'}</div><span class="big">${money(nw)}</span></div>
      <div class="r"><b class="${cls(prof)}">${signed0(prof)} · ${pct(nw / S0 - 1, 1)}</b><small class="muted">today <b class="${cls(nw - lastClose)}">${signed0(nw - lastClose)}</b></small></div></div>
    ${P.nw.length >= 3 ? nwChart(G, 150) : ''}
    <div class="pftiles">${tiles}</div>
    <p class="muted small">${MD.invest ? `Unrealised <b class="${cls(unreal)}">${signed(unreal)}</b> · Realised <b class="${cls(realised)}">${signed(realised)}</b> (${MD.sports ? 'sales, settled bets' : 'sales'} and ${money0(P.div)} dividends)` : `Settled bets so far <b class="${cls(realised)}">${signed(realised)}</b>`}</p>
  </section>
  ${debt ? loanCardHTML(G) : ''}
  ${held.length ? `<section class="card"><div class="lhead"><h2>Allocation</h2><div class="seg mini">${['pie', 'bar'].map(m => `<button data-act="alloc:${m}" aria-pressed="${mode === m}">${m === 'pie' ? 'Pie' : 'Bar'}</button>`).join('')}</div></div>
    ${allocation(G)}${fact ? `<p class="fact">${fact}</p>` : ''}</section>`
    : `<section class="card tpf"><h2>Allocation</h2><div class="pie">${donut(allocParts(G).parts, money0(P.cash), 'all cash', 132)}<div><p class="muted">Everything is in cash. ${MD.invest ? 'Pick a market to start.' : 'Pick a sport to start.'}</p><div class="btns"><button class="btn white sm" data-nav="markets">${MD.invest ? 'Browse Markets' : 'See today\'s sport'}</button></div></div></div></section>`}
  ${groups ? `<section class="card"><h2>Holdings</h2><div class="hlist">${groups}</div>
    ${notIn.length ? `<p class="notin">Not in yet:${notIn.map(([k, l]) => `<button class="linkb" data-go="markets-${k}">${l}</button>`).join('')}</p>` : ''}</section>` : ''}
  ${debt || !MD.loan ? '' : loanCardHTML(G)}
  ${P.closed.length ? `<section class="card"><h2>Settled bets</h2><p class="muted small">${P.closed.filter(b => b.won).length} won, ${P.closed.filter(b => !b.won).length} lost · net <b class="${cls(P.closed.reduce((a, b) => a + b.pl, 0))}">${signed(P.closed.reduce((a, b) => a + b.pl, 0))}</b></p><ul class="rows">${P.closed.slice().reverse().map(b => betResult(b).replace('<small class="muted">', `<small class="muted">Day ${b.settledDay} · `)).join('')}</ul></section>` : ''}
  <p class="center"><button class="btn ghostb" data-go="history">See every transaction in History</button></p>`;
}

// ---------- Loan (owner): borrow up to £10,000, interest every day, repay any time ----------
const pctDay = r => (r * 100).toFixed(2) + '% a day';
export function loanWarnHTML(G) {
  const L = loan(G);
  if (!L.warn) return '';
  return `<div class="card loanwarn"><b>Loan warning: you owe ${pctPlain(L.ratio, 0)} of what you could sell</b>
    <p>The limit is ${Math.round(LOAN.warn * 100)}%. New buys, bets and investments are paused until you get back under it. Only repaying brings it down (selling just turns holdings into cash), so you choose what to sell to raise the cash, then repay.</p>
    <div class="btns"><button class="btn white sm" data-open="loan:me">Repay</button><button class="btn ghostb sm" data-go="portfolio">See your holdings</button></div></div>`;
}
export function loanCardHTML(G) {
  const W = G.W, L = loan(G);
  if (W.done && !L.debt) return '';
  const day = Math.round(L.debt * L.rate);
  const bar = Math.min(1, L.ratio / 1);
  return `<section class="card loancard"><div class="lhead"><h2>Loan</h2>${W.done ? '' : `<button class="btn ${L.debt ? 'ghostb' : 'white'} sm" data-open="loan:me">${L.debt ? 'Borrow or repay' : 'Borrow'}</button>`}</div>
    ${L.debt ? `<div class="ltiles"><div><small>You owe</small><b>${money(L.debt)}</b></div><div><small>Interest so far</small><b class="dn">${money(L.paid)}</b></div>
      <div><small>Today's rate</small><b>${pctDay(L.rate)}</b><small>About ${money(day)} tonight</small></div><div><small>You can still borrow</small><b>${money(L.room)}</b></div></div>
      <div class="lbar${L.warn ? ' warn' : ''}"><i style="width:${(bar * 100).toFixed(1)}%"></i><span style="left:${LOAN.warn * 100}%"></span></div>
      <p class="muted small">You owe ${pctPlain(L.ratio, 0)} of what you could sell (cash plus shares, commodities and coins). At ${Math.round(LOAN.warn * 100)}% new buys, bets and investments are paused until you repay enough to get back under.</p>`
    : `<p class="muted">Borrow up to ${money(LOAN.max)} and repay any amount, any day. Interest is ${pctDay(L.rate)} today (the base rate plus ${(LOAN.daily * 100).toFixed(2)}% a day), added to what you owe every night. On ${money(LOAN.max)} that's about ${money(Math.round(LOAN.max * L.rate * W.days))} over a whole game, so it only pays if your edge beats it.</p>`}
  </section>`;
}

// ---------- History (owner: transactions belong in a top-bar page, not on Portfolio) ----------
export function historyView(G) {
  const W = G.W, P = G.P, log = P.log.slice().reverse();
  const act = x => ({ buy: 'Bought', sell: 'Sold', bet: 'Bet', div: 'Dividend', invest: 'Invested', payout: 'Paid out', borrow: 'Borrowed', repay: 'Repaid', interest: 'Interest' }[x.t] || (x.won ? 'Bet won' : x.won === false ? 'Bet lost' : 'Settled'));
  const what = x => x.t === 'borrow' || x.t === 'repay' ? `Loan · you owe ${money(x.debt)} after this` : x.t === 'interest' ? `Loan interest at ${(x.rate * 100).toFixed(3)}% a day · you owe ${money(x.debt)}` : x.label || `${W.A[x.id].name}${x.q ? ` · ${qty(x.q)} at ${price(x.px)}` : ''}`;
  const sgn = x => x.t === 'interest' ? -x.due : ['buy', 'bet', 'invest', 'repay'].includes(x.t) ? -x.amt : x.amt;
  const days = [...new Set(log.map(x => x.d))];
  return `<div class="pagehead"><div><h1>History</h1><p class="muted">Every transaction this game, newest first · ${log.length} in all</p></div></div>
  ${log.length ? days.map(d => `<section class="card flush"><h2 class="pad">Day ${d}</h2><div class="scroll"><table class="tbl stack"><thead><tr><th>Action</th><th>Item</th><th class="r">Amount</th><th class="r">Cash after</th></tr></thead><tbody>
    ${log.filter(x => x.d === d).map(x => `<tr><td>${act(x)}</td><td>${esc(what(x))}</td><td class="r ${cls(sgn(x))}">${signed(sgn(x))}</td><td class="r">${x.cash == null ? '<small class="muted">added to loan</small>' : money(x.cash)}</td></tr>`).join('')}</tbody></table></div></section>`).join('') : '<div class="card"><p class="muted">No transactions yet. Buy, sell, bet or invest from Markets.</p></div>'}`;
}
// ---------- Records ----------
export function recordsView(G, S = {}) {
  const md = MODES[S.rm] ? S.rm : (G.mode || 'all'), all = modeRuns(md), best = bestRuns(all), real = all.filter(r => !r.replay);
  const avg = f => real.length ? real.reduce((s, r) => s + f(r), 0) / real.length : 0;
  const mk = {};
  for (const r of real) for (const k in r.by) mk[k] = (mk[k] || 0) + r.by[k];
  const bestMk = Object.entries(mk).sort((a, b) => b[1] - a[1])[0];
  const fmtDate = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const profiles = {};
  for (const r of real.slice(-10)) profiles[r.profile] = (profiles[r.profile] || 0) + 1;
  const prof = Object.entries(profiles).sort((a, b) => b[1] - a[1])[0];
  return `<div class="pagehead"><div><h1>Records</h1><p class="muted">Your games on this device · each mode has its own records</p></div><button class="btn" data-act="newgame">New game</button></div>
  <div class="seg sm rmodes" role="tablist">${Object.values(MODES).map(m => `<button role="tab" aria-selected="${md === m.id}" data-go="records-${m.id}">${esc(m.name)}<small>${modeRuns(m.id).filter(r => !r.replay).length}</small></button>`).join('')}</div>
  <section class="tiles">
    <div class="card tile"><span>Games finished</span><b>${real.length}</b></div>
    <div class="card tile"><span>Average profit</span><b class="${cls(avg(r => r.profit))}">${real.length ? signed0(avg(r => r.profit)) : '—'}</b></div>
    <div class="card tile"><span>Average Decision Quality</span><b>${real.length ? avg(r => r.dq ?? 50).toFixed(0) : '—'}</b></div>
    <div class="card tile"><span>Your best market</span><b>${bestMk ? esc(MKT[bestMk[0]]) : '—'}</b>${bestMk ? `<small>${signed0(bestMk[1])} in total</small>` : ''}</div>
  </section>
  ${prof ? `<section class="card profile"><span class="lbl">Your investor profile</span><b>${esc(prof[0])}</b><small class="muted">Your most common style over your last ${Math.min(10, real.length)} games.</small></section>` : ''}
  <section class="card flush"><h2 class="pad">Personal bests</h2>${best.length ? `<table class="tbl big"><thead><tr><th>#</th><th class="r">Profit</th><th class="r">Return</th><th class="r hm">Decision Quality</th><th class="hm">Style</th><th class="r">Date</th></tr></thead><tbody>
    ${best.map((r, i) => `<tr><td>${i + 1}</td><td class="r ${cls(r.profit)}"><b>${signed0(r.profit)}</b></td><td class="r ${cls(r.ret)}">${pct(r.ret)}</td><td class="r hm">${r.dq ?? '—'}</td><td class="hm">${esc(r.profile)}</td><td class="r">${fmtDate(r.date)}</td></tr>`).join('')}</tbody></table>` : '<p class="pad muted">Finish a game to set your first record.</p>'}</section>
  ${all.length ? `<section class="card flush"><h2 class="pad">All games</h2><div class="scroll"><table class="tbl stack"><thead><tr><th>Date</th><th>World</th><th class="r">Profit</th><th class="r">Decision Quality</th><th>Style</th></tr></thead><tbody>
    ${all.slice().reverse().slice(0, 50).map(r => `<tr><td>${fmtDate(r.date)}</td><td>${esc(r.seed)}${r.replay ? ' <small class="muted">replay</small>' : ''}</td><td class="r ${cls(r.profit)}">${signed0(r.profit)}</td><td class="r">${r.dq ?? '—'}</td><td>${esc(r.profile)}</td></tr>`).join('')}</tbody></table></div></section>` : ''}
  <p class="muted small">Current world: ${esc(G.seed)}. Older replays stay labelled and never count towards personal bests.</p>`;
}

// ---------- End of game ----------
export function endView(G) {
  const r = G.report, W = G.W, md = G.mode || 'all';
  const best = bestRuns(runs(), md)[0];
  const isBest = !G.replay && best && best.seed === r.seed && best.date === r.date;
  const first = modeRuns(md).filter(x => !x.replay).length <= 1;
  const MD = modeOf(G), mk = Object.entries(r.by).filter(([k, v]) => v || (k === 'football' ? MD.sports : MD.invest && k !== 'predictions')).map(([k, v]) => ({ label: MKT[k], v, txt: signed0(v) }));
  const luck = r.plBets - r.evBets;
  const dq = r.dq ?? 50;
  return `<div class="pagehead"><div><h1>${r.over ? `Out of money on day ${r.over}` : `Day ${W.days}: final bell`}</h1><p class="muted">${esc(modeOf(G).name)} · world ${esc(G.seed)}${G.replay ? ' · replay, not counted' : ''}</p></div>
    <div class="btns"><button class="btn" data-act="newgame">New game</button></div></div>
  <section class="hero">
    <div class="card nwcard">
      <div class="lbl">Profit</div>
      <div class="bigrow"><span class="big ${cls(r.profit)}">${signed(r.profit)}</span><span class="chg ${cls(r.ret)}">${pct(r.ret, 2)}</span></div>
      <div class="subrow"><span>Final net worth <b>${money(r.final)}</b></span>${isBest ? `<span class="pb">${first ? (r.profit > 0 ? 'Your first record' : 'First game played') : 'New personal best'}</span>` : best && !G.replay ? `<span>Personal best <b>${signed0(best.profit)}</b></span>` : ''}</div>
      ${nwChart(G)}
    </div>
    <div class="card stats">
      <div class="st"><span>Decision Quality</span><b>${r.dq ?? '—'} <small class="muted">/ 100</small></b><div class="prog dqbar"><i style="width:${dq}%"></i></div></div>
      <div class="st"><span>Biggest fall from a peak</span><b>${pctPlain(r.maxDD, 1)}</b></div>
      <div class="st"><span>Days your net worth rose</span><b>${r.upDays} of ${r.days}</b></div>
      <div class="st"><span>Return per unit of risk</span><b>${r.riskAdj == null ? '—' : r.riskAdj.toFixed(2)}</b></div>
      <div class="st"><span>Bets won</span><b>${r.bets ? `${r.won} of ${r.bets}` : '—'}</b></div>
      ${r.borrowed ? `<div class="st"><span>Loan interest paid</span><b class="dn">${signed(-r.interest)}</b><small class="muted">${r.debt ? `${money(r.debt)} still owed was taken off your final net worth` : 'Repaid in full'}</small></div>` : ''}
    </div>
  </section>
  <section class="two">
    <div class="card"><h2>Profit by market</h2>${bars(mk)}
      ${r.best ? `<h3>Best and worst</h3><ul class="rows"><li><span>${esc(r.best.label)}</span><b class="${cls(r.best.pl)}">${signed(r.best.pl)}</b></li>${r.worst ? `<li><span>${esc(r.worst.label)}</span><b class="${cls(r.worst.pl)}">${signed(r.worst.pl)}</b></li>` : ''}</ul>` : ''}</div>
    <div class="card"><h2>Skill or luck?</h2>
      <p>Decision Quality judges each decision on what was knowable when you made it: the true chances behind the odds, and each story weighted by how reliable its source is. Stake size counts too: the bigger the share of your money on one ${MD.invest ? (MD.sports ? 'bet or investment' : 'investment') : 'bet'}, the more it's marked down, and all-in scores near zero. 50 is break-even judgement.</p>
      ${r.dqSize && r.dqSize.f >= 0.05 ? `<p class="muted small">Your biggest stake was ${money(r.dqSize.w)}${r.dqSize.label ? ` on ${esc(r.dqSize.label)}` : ''}, ${pctPlain(r.dqSize.f, 0)} of your money at the time. ${r.dqSize.pts ? `Stake sizes cost you ${r.dqSize.pts} point${r.dqSize.pts === 1 ? '' : 's'} of Decision Quality.` : 'Your stake sizes didn\'t cost you any points.'}</p>` : ''}
      ${r.bets ? `<ul class="rows">
        <li><span>Your bets were worth, on average</span><b class="${cls(r.evBets)}">${signed(r.evBets)}</b></li>
        <li><span>They actually made</span><b class="${cls(r.plBets)}">${signed(r.plBets)}</b></li>
        <li><span>${luck >= 0 ? 'Good luck' : 'Bad luck'}</span><b class="${cls(luck)}">${signed(luck)}</b></li>
        ${r.avgP != null ? `<li><span>Average true chance of your picks</span><b>${pctPlain(r.avgP)}</b></li>` : ''}
      </ul>` : '<p class="muted">You placed no bets, so this game was judged on your trades.</p>'}
      ${r.lucky ? `<p><b>Luckiest win:</b> ${esc(r.lucky.label)} at ${r.lucky.odds.toFixed(2)}, a true chance of ${pctPlain(r.lucky.p)}.</p>` : ''}
      ${r.unlucky ? `<p><b>Best decision that lost:</b> ${esc(r.unlucky.label)} at ${r.unlucky.odds.toFixed(2)}, a true chance of ${pctPlain(r.unlucky.p)}.</p>` : ''}
    </div>
  </section>
  ${MD.invest ? '' : '<!-- sports only: no investing style -->'}<section class="card profile"${MD.invest ? '' : ' hidden'}><span class="lbl">Your style this game</span><b>${esc(r.profile.name)}</b><small class="muted">${esc(r.profile.why)}</small></section>`;
}
export { SOURCES };
