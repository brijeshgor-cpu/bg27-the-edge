// The four tabs and the end report. Each returns an HTML string; app.js wires the clicks.
import { netWorth } from '../engine.js';
import { todayNews } from '../world.js';
import { table, fixturesFor } from '../football.js';
import { pe } from '../stocks.js';
import { status as vStatus } from '../ventures.js';
import { START_CASH, SOURCES } from '../data.js';
import { esc, money, money0, signed, signed0, price, pct, pctPlain, cls, qty, ord, srcChip, dayLabel, formDots } from './fmt.js';
import { lineChart, spark, allocBar, bars } from './charts.js';
import { runs, bestRuns, ghost } from '../records.js';
import { newsCards } from './news.js';

// change since the close one day before yesterday's close: yesterday's move plus this morning's open
export const day1 = a => a.px / a.hist[a.hist.length - 2] - 1;

export const MKT = { shares: 'Shares', commodities: 'Commodities', crypto: 'Crypto', property: 'Property', startups: 'Start-ups', football: 'Football', predictions: 'Predictions' };

export function holdingsValue(G) {
  const W = G.W, P = G.P, v = { shares: 0, commodities: 0, crypto: 0, property: 0, startups: 0, football: 0, predictions: 0 };
  const k = { share: 'shares', commodity: 'commodities', crypto: 'crypto' };
  for (const id in P.pos) v[k[W.A[id].kind]] += Math.round(P.pos[id].q * W.A[id].px * 100);
  for (const b of P.bets) v[b.kind] += b.stake;
  for (const x of P.vent) v[x.kind] += x.amt;
  return v;
}

export function allocation(G) {
  const v = holdingsValue(G);
  return allocBar([
    { label: 'Shares', v: v.shares, cls: 'c-sh' }, { label: 'Commodities', v: v.commodities, cls: 'c-cm' },
    { label: 'Crypto', v: v.crypto, cls: 'c-cr' }, { label: 'Property', v: v.property, cls: 'c-pp' }, { label: 'Start-ups', v: v.startups, cls: 'c-su' },
    { label: 'Football', v: v.football, cls: 'c-fb' }, { label: 'Predictions', v: v.predictions, cls: 'c-pr' },
    { label: 'Cash', v: G.P.cash, cls: 'c-cash' },
  ]);
}

// A link for something a news item relates to.
export function relLink(W, id) {
  if (W.A[id]) return `<button class="tag" data-open="asset:${esc(id)}">${esc(W.A[id].name)}</button>`;
  const m = W.matches.find(x => x.id === id);
  if (m) return `<button class="tag" data-open="match:${esc(id)}">${esc(W.teams[m.h].short)} v ${esc(W.teams[m.a].short)}</button>`;
  const vv = W.ventures.find(x => x.id === id);
  if (vv) return `<button class="tag" data-open="venture:${esc(id)}">${esc(vv.name)}</button>`;
  const p = W.preds.find(x => x.id === id);
  if (p && p.status === 'open') return `<button class="tag" data-open="pred:${esc(id)}">${esc(shortQ(p))}</button>`;
  return '';
}
const shortQ = p => p.type === 'rate' ? 'Rate decision' : p.type === 'infl' ? 'Inflation' : p.type === 'gdp' ? 'Growth' : p.kind === 'earn' ? 'Results' : p.kind === 'appr' ? 'Approval' : p.kind === 'upgrade' ? 'Upgrade' : 'Launch';

export function newsList(W, items, empty = 'No news.') {
  if (!items.length) return `<p class="muted">${esc(empty)}</p>`;
  return `<ul class="news">${items.map(n => `<li>
    <div class="nh">${esc(n.head)}</div><div class="nd">${esc(n.desc)}</div>
    <div class="nm"><span>${esc(dayLabel(n.day, W.day))}</span>${srcChip(n.src)}${(n.rel || []).map(id => relLink(W, id)).join('')}</div></li>`).join('')}</ul>`;
}

function nwChart(G, h = 200) {
  const P = G.P;
  let g = ghost();
  if (g && G.W.done && g.length === P.nw.length && g.every((v, i) => v === P.nw[i])) g = null; // this game is the best run
  const series = [{ v: P.nw, cls: 'me' }];
  if (g && !G.replay) series.push({ v: g, cls: 'ghost' });
  const W = G.W;
  return lineChart({ series, xMax: W.days, fy: v => money0(v), xl: [[0, 'Start'], [10, 'Day 10'], [20, 'Day 20'], [W.days, 'Day ' + W.days]], h })
    + (g && !G.replay ? '<p class="legend-note"><i class="lg-me"></i>This game <i class="lg-ghost"></i>Your best run</p>' : '');
}

// ---------- Today ----------
export function todayView(G) {
  const W = G.W, P = G.P;
  if (W.done) return endView(G);
  const nw = netWorth(G), lastClose = P.nw[P.nw.length - 1], prof = nw - START_CASH;
  const best = bestRuns()[0];
  const inv = nw - P.cash;
  const news = todayNews(W);
  const results = news.filter(n => n.type === 'result'), other = news.filter(n => n.type !== 'result');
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
  ${mine}
  <section class="hero">
    <div class="card nwcard">
      <div class="lbl">Net worth</div>
      <div class="bigrow"><span class="big">${money(nw)}</span><span class="${cls(prof)} chg">${pct(nw / START_CASH - 1, 2)} <span class="muted">since start</span></span></div>
      <div class="subrow">${W.day > 1 ? `<span>Yesterday <b class="${cls(L ? L.change : 0)}">${signed(L ? L.change : 0)}</b></span>` : ''}<span>Today so far <b class="${cls(nw - lastClose)}">${signed(nw - lastClose)}</b></span></div>
      ${nwChart(G)}
    </div>
    <div class="card stats">
      <div class="st"><span>Available cash</span><b>${money(P.cash)}</b></div>
      <div class="st"><span>Invested</span><b>${money(inv)}</b></div>
      <div class="st"><span>Profit</span><b class="${cls(prof)}">${signed(prof)}</b></div>
      <div class="st"><span>Best run</span><b>${best ? signed0(best.profit) : '—'}</b></div>
      <div class="st tm"><span>Time elapsed</span><b>${W.day - 1} / ${W.days} days</b><div class="prog"><i style="width:${((W.day - 1) / W.days * 100).toFixed(1)}%"></i></div></div>
    </div>
  </section>
  <section class="two">
    <div class="card"><h2>Briefing</h2>
      ${results.length ? `<h3>Overnight</h3>${newsList(W, results)}<h3>This morning</h3>` : ''}
      ${newsCards(G, other.slice(0, 4), 'A quiet morning: no new stories.')}
      <button class="btn ghostb more-news" data-go="news-all">${other.length > 4 ? `All ${news.length} stories in News` : 'Open News'} →</button>
    </div>
    <div class="col">
      <div class="card"><h2>Movers &amp; upcoming</h2>${moversHTML(G)}</div>
      <div class="card"><h2>Economy</h2>${econHTML(W)}</div>
    </div>
  </section>
  <section class="card"><h2>Portfolio</h2>${allocation(G)}</section>
  <details class="card how"><summary>How to play</summary>
    <ul class="howl">
      <li>You have 30 days and £10,000 of play money. Your score is your profit: net worth at the day-30 close minus £10,000.</li>
      <li>Each morning, read the briefing, research anything in Markets, then buy, sell, bet or hold cash. Press Advance day when you're done.</li>
      <li>Shares, commodities and crypto can be sold any day. Bets settle at the close of their match or the market's settlement day.</li>
      <li>Property projects and start-up rounds take money only while their round is open. You can't sell them; they pay out on a stated day, always by day 30, and count at cost until then.</li>
      <li>Every story has a source. Confirmed reports are right about 95% of the time, analysts about 70%, rumours about half. Prices react to news at the open, before you can trade, and rumours are often overdone.</li>
      <li>Buying and selling costs a small spread, and the odds include a margin, so trading for the sake of it loses money.</li>
      <li>Decision Quality (0 to 100) judges your decisions on what was knowable at the time. 50 is break-even judgement.</li>
    </ul></details>
  <div class="restart-row"><button class="btn ghostb" data-act="menu">Start again from day 1</button></div>`;
}

function moversHTML(G) {
  const W = G.W;
  const movers = Object.values(W.A).map(a => ({ a, c: day1(a) })).sort((x, y) => Math.abs(y.c) - Math.abs(x.c)).slice(0, 4);
  const up = [];
  if (W.matches.length) up.push({ open: 'go:markets-football', name: `${W.matches.length} football matches`, mkt: 'Football', val: 'Today', cls: '' });
  for (const m of W.preds.filter(p => p.status === 'open' && p.day - W.day <= 3)) up.push({ open: 'pred:' + m.id, name: m.q, mkt: 'Predictions', val: dayLabel(m.day, W.day) });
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

export function marketsView(G, S) {
  const tabs = [['shares', 'Shares'], ['commodities', 'Commodities'], ['crypto', 'Crypto'], ['property', 'Property'], ['startups', 'Start-ups'], ['football', 'Football'], ['predictions', 'Predictions']];
  const body = S.mt === 'commodities' ? assetTable(G, G.W.com, S) : S.mt === 'crypto' ? cryptoHTML(G, S) : S.mt === 'property' || S.mt === 'startups' ? venturesHTML(G, S.mt)
    : S.mt === 'football' ? footballHTML(G) : S.mt === 'predictions' ? predsHTML(G) : sharesHTML(G, S);
  return `<div class="pagehead"><div><h1>Markets</h1><p class="muted">Day ${G.W.day} of ${G.W.days} · prices are this morning's</p></div></div>
    <div class="seg mk" role="tablist">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${S.mt === k}" data-go="markets-${k}">${l}</button>`).join('')}</div>
    ${body}`;
}

function sharesHTML(G, S) {
  let list = G.W.cos.filter(c => S.sec === 'All' || c.sector === S.sec);
  return `<div class="chips">${SECTORS.map(s => `<button class="chip" aria-pressed="${S.sec === s}" data-sec="${esc(s)}">${esc(s)}</button>`).join('')}</div>
    ${assetTable(G, list, S)}`;
}

function assetTable(G, list, S) {
  const W = G.W, P = G.P;
  const ch5 = a => a.px / a.hist[Math.max(0, a.hist.length - 6)] - 1;
  const key = { name: a => a.name, today: day1, five: ch5, pe: a => pe(a) ?? 1e9 }[S.sort] || (a => a.name);
  list = list.slice().sort((a, b) => S.sort === 'name' ? key(a).localeCompare(key(b)) : key(b) - key(a));
  const share = list[0] && list[0].kind === 'share';
  const sortBtn = (k, l, c = '') => `<th class="${c}"><button class="sort" aria-pressed="${S.sort === k}" data-sort="${k}">${l}</button></th>`;
  return `<div class="card flush"><table class="tbl big">
    <thead><tr>${sortBtn('name', share ? 'Company' : list[0] && list[0].kind === 'crypto' ? 'Coin' : 'Commodity')}<th class="hm">Last 5 days</th><th class="r">Price</th>${sortBtn('today', '1 day', 'r')}${sortBtn('five', '5 days', 'r hm')}${share ? sortBtn('pe', 'P/E', 'r hm') : ''}<th class="r">You hold</th></tr></thead>
    <tbody>${list.map(a => {
      const t = day1(a), f = ch5(a), p = P.pos[a.id];
      return `<tr data-open="asset:${a.id}" tabindex="0"><td><b>${esc(a.name)}</b><small>${esc(a.kind === 'share' ? a.sector : a.kind === 'crypto' ? a.id + ' · ' + (a.spread * 100).toFixed(1) + '% spread' : 'per ' + a.unit)}</small></td>
        <td class="hm sp">${spark([...a.hist.slice(-5), a.px], f >= 0 ? 'up' : 'dn')}</td>
        <td class="r">${price(a.px)}</td><td class="r ${cls(t)}">${pct(t)}</td><td class="r hm ${cls(f)}">${pct(f)}</td>
        ${share ? `<td class="r hm">${pe(a) ? pe(a).toFixed(1) : '—'}</td>` : ''}
        <td class="r">${p ? money0(p.q * a.px * 100) : '<span class="muted">—</span>'}</td></tr>`;
    }).join('')}</tbody></table></div>`;
}

function cryptoHTML(G, S) {
  return `<p class="muted small">Crypto moves several times as much as shares in a day, and each trade costs a wider spread. Nothing here is built to outperform: confidence, adoption and news drive it.</p>${assetTable(G, G.W.coins, S)}`;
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
function predsHTML(G) {
  const W = G.W;
  const open = W.preds.filter(p => p.status === 'open'), soon = W.preds.filter(p => p.status === 'soon'), done = W.preds.filter(p => p.status === 'settled').reverse();
  return `${open.length ? `<div class="mgrid">${open.map(m => {
    const mine = G.P.bets.filter(b => b.ref === m.id);
    return `<div class="card mcard"><button class="mhead q" data-open="pred:${m.id}"><b>${esc(m.q)}</b><small>Settles ${esc(dayLabel(m.day, W.day).toLowerCase())}${m.day > W.day ? ` (day ${m.day})` : ', at the close'}</small></button>
      <div class="odds n${m.outs.length}">${m.outs.map((o, k) => `<button data-open="pred:${m.id}:${k}"><span>${esc(o)}</span><b>${m.odds[k].toFixed(2)}</b></button>`).join('')}</div>
      ${mine.length ? `<p class="mine">Your positions: ${mine.map(b => `${esc(m.outs[b.out])} ${money0(b.stake)}`).join(', ')}</p>` : ''}</div>`;
  }).join('')}</div>` : '<div class="card"><p>No markets open today.</p></div>'}
  <section class="two">
    <div class="card"><h2>Opening soon</h2>${soon.length ? `<ul class="rows">${soon.map(m => `<li><span>${esc(soonLabel(W, m))}</span><small class="muted">Opens day ${m.open}</small></li>`).join('')}</ul>` : '<p class="muted">Every market is open or settled.</p>'}</div>
    <div class="card"><h2>Settled</h2>${done.length ? `<ul class="rows">${done.map(m => `<li><span>${esc(m.q)}</span><b>${esc(m.outs[m.res])}</b></li>`).join('')}</ul>` : '<p class="muted">Nothing has settled yet.</p>'}</div>
  </section>`;
}

function soonLabel(W, m) {
  const co = m.co && W.A[m.co];
  return m.type === 'rate' ? 'Central bank rate decision' : m.type === 'infl' ? 'Inflation figure' : m.type === 'gdp' ? 'Growth figure'
    : m.kind === 'earn' ? `${co.name} results` : m.kind === 'appr' ? `${co.name} regulatory decision` : `${co.name} product launch`;
}

// ---------- Portfolio ----------
export function portfolioView(G) {
  const W = G.W, P = G.P, nw = netWorth(G);
  let unreal = 0;
  const rows = Object.keys(P.pos).map(id => {
    const a = W.A[id], p = P.pos[id], val = Math.round(p.q * a.px * 100), pl = val - p.cost;
    unreal += pl;
    return { a, p, val, pl };
  }).sort((x, y) => y.val - x.val);
  const realised = Object.values(P.real).reduce((a, b) => a + b, 0) + P.div;
  const sec = {};
  for (const r of rows) sec[r.a.sector] = (sec[r.a.sector] || 0) + r.val;
  for (const b of P.bets) sec[MKT[b.kind]] = (sec[MKT[b.kind]] || 0) + b.stake;
  for (const x of P.vent) sec[MKT[x.kind]] = (sec[MKT[x.kind]] || 0) + x.amt;
  const secRows = Object.entries(sec).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ label: k, v, txt: pctPlain(v / nw, 1), cls: 'neu' }));
  const log = P.log.slice().reverse();
  const act = x => ({ buy: 'Bought', sell: 'Sold', bet: 'Bet', div: 'Dividend', invest: 'Invested', payout: 'Paid out' }[x.t] || (x.won ? 'Bet won' : x.won === false ? 'Bet lost' : 'Settled'));
  const what = x => x.label || `${W.A[x.id].name}${x.q ? ` · ${qty(x.q)} at ${price(x.px)}` : ''}`;
  const sgn = x => ['buy', 'bet', 'invest'].includes(x.t) ? -x.amt : x.amt;
  return `<div class="pagehead"><div><h1>Portfolio</h1><p class="muted">Valued at this morning's prices</p></div></div>
  <section class="tiles">
    <div class="card tile"><span>Net worth</span><b>${money(nw)}</b></div>
    <div class="card tile"><span>Invested</span><b>${money(nw - P.cash)}</b></div>
    <div class="card tile"><span>Unrealised profit</span><b class="${cls(unreal)}">${signed(unreal)}</b></div>
    <div class="card tile"><span>Realised profit</span><b class="${cls(realised)}">${signed(realised)}</b><small>Sales, settled bets and ${money0(P.div)} dividends</small></div>
  </section>
  <section class="card"><h2>Allocation</h2>${allocation(G)}${secRows.length ? `<h3>Exposure by sector and market</h3>${bars(secRows)}` : ''}</section>
  <section class="card flush"><h2 class="pad">Holdings</h2>${rows.length ? `<table class="tbl big"><thead><tr><th>Asset</th><th class="r hm">Quantity</th><th class="r hm">Average cost</th><th class="r">Price</th><th class="r">Value</th><th class="r">Profit</th></tr></thead><tbody>
    ${rows.map(({ a, p, val, pl }) => `<tr data-open="asset:${a.id}" tabindex="0"><td><b>${esc(a.name)}</b><small>${esc(a.kind === 'share' ? 'Shares · ' + a.sector : a.kind === 'crypto' ? 'Crypto' : 'Commodities')}</small></td>
      <td class="r hm">${qty(p.q)}</td><td class="r hm">${price(p.cost / p.q / 100)}</td><td class="r">${price(a.px)}</td><td class="r">${money(val)}</td>
      <td class="r ${cls(pl)}">${signed(pl)}<small>${pct(pl / p.cost)}</small></td></tr>`).join('')}</tbody></table>` : '<p class="pad muted">No shares or commodities held.</p>'}</section>
  <section class="card"><h2>Property and start-ups</h2>${P.vent.length ? `<ul class="rows">${P.vent.map(x => `<li><span><button class="tag" data-open="venture:${esc(x.ref)}">${esc(x.label)}</button><small class="muted">${esc(MKT[x.kind])} · locked until day ${x.settles} · valued at cost</small></span><b>${money(x.amt)}</b></li>`).join('')}</ul>` : '<p class="muted">None held.</p>'}</section>
  <section class="card"><h2>Open bets and predictions</h2>${P.bets.length ? `<ul class="rows">${P.bets.map(b => `<li><span>${esc(b.label)}<small class="muted">${money(b.stake)} at ${b.odds.toFixed(2)} · settles ${esc(dayLabel(b.settles, W.day).toLowerCase())}</small></span><b>Returns ${money(Math.round(b.stake * b.odds))}</b></li>`).join('')}</ul>` : '<p class="muted">None open.</p>'}</section>
  ${P.closed.length ? `<section class="card"><h2>Settled bets</h2><p class="muted small">${P.closed.filter(b => b.won).length} won, ${P.closed.filter(b => !b.won).length} lost · net <b class="${cls(P.closed.reduce((a, b) => a + b.pl, 0))}">${signed(P.closed.reduce((a, b) => a + b.pl, 0))}</b></p><ul class="rows">${P.closed.slice().reverse().map(b => betResult(b).replace('<small class="muted">', `<small class="muted">Day ${b.settledDay} · `)).join('')}</ul></section>` : ''}
  <section class="card flush"><h2 class="pad">Transactions</h2>${log.length ? `<div class="scroll"><table class="tbl stack"><thead><tr><th>Day</th><th>Action</th><th>Item</th><th class="r">Amount</th><th class="r">Cash after</th></tr></thead><tbody>
    ${log.map(x => `<tr><td>${x.d}</td><td>${act(x)}</td><td>${esc(what(x))}</td><td class="r ${cls(sgn(x))}">${signed(sgn(x))}</td><td class="r">${money(x.cash)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="pad muted">No transactions yet.</p>'}</section>`;
}

// ---------- Records ----------
export function recordsView(G) {
  const all = runs(), best = bestRuns(all), real = all.filter(r => !r.replay);
  const avg = f => real.length ? real.reduce((s, r) => s + f(r), 0) / real.length : 0;
  const mk = {};
  for (const r of real) for (const k in r.by) mk[k] = (mk[k] || 0) + r.by[k];
  const bestMk = Object.entries(mk).sort((a, b) => b[1] - a[1])[0];
  const fmtDate = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const profiles = {};
  for (const r of real.slice(-10)) profiles[r.profile] = (profiles[r.profile] || 0) + 1;
  const prof = Object.entries(profiles).sort((a, b) => b[1] - a[1])[0];
  return `<div class="pagehead"><div><h1>Records</h1><p class="muted">Your games on this device</p></div><button class="btn" data-act="newgame">New game</button></div>
  <section class="tiles">
    <div class="card tile"><span>Games finished</span><b>${real.length}</b></div>
    <div class="card tile"><span>Average profit</span><b class="${cls(avg(r => r.profit))}">${real.length ? signed0(avg(r => r.profit)) : '—'}</b></div>
    <div class="card tile"><span>Average Decision Quality</span><b>${real.length ? avg(r => r.dq ?? 50).toFixed(0) : '—'}</b></div>
    <div class="card tile"><span>Your best market</span><b>${bestMk ? esc(MKT[bestMk[0]]) : '—'}</b>${bestMk ? `<small>${signed0(bestMk[1])} in total</small>` : ''}</div>
  </section>
  ${prof ? `<section class="card profile"><span class="lbl">Your investor profile</span><b>${esc(prof[0])}</b><small class="muted">Your most common style over your last ${Math.min(10, real.length)} games.</small></section>` : ''}
  <section class="card flush"><h2 class="pad">Personal bests</h2>${best.length ? `<table class="tbl big"><thead><tr><th>#</th><th class="r">Profit</th><th class="r">Return</th><th class="r hm">Decision Quality</th><th class="hm">Style</th><th class="r">Date</th><th></th></tr></thead><tbody>
    ${best.map((r, i) => `<tr><td>${i + 1}</td><td class="r ${cls(r.profit)}"><b>${signed0(r.profit)}</b></td><td class="r ${cls(r.ret)}">${pct(r.ret)}</td><td class="r hm">${r.dq ?? '—'}</td><td class="hm">${esc(r.profile)}</td><td class="r">${fmtDate(r.date)}</td>
      <td class="r"><button class="btn sm ghostb" data-act="replay:${esc(r.seed)}">Replay</button></td></tr>`).join('')}</tbody></table>` : '<p class="pad muted">Finish a game to set your first record.</p>'}</section>
  ${all.length ? `<section class="card flush"><h2 class="pad">All games</h2><div class="scroll"><table class="tbl stack"><thead><tr><th>Date</th><th>World</th><th class="r">Profit</th><th class="r">Decision Quality</th><th>Style</th><th></th></tr></thead><tbody>
    ${all.slice().reverse().slice(0, 50).map(r => `<tr><td>${fmtDate(r.date)}</td><td>${esc(r.seed)}${r.replay ? ' <small class="muted">replay</small>' : ''}</td><td class="r ${cls(r.profit)}">${signed0(r.profit)}</td><td class="r">${r.dq ?? '—'}</td><td>${esc(r.profile)}</td><td class="r"><button class="btn sm ghostb" data-act="replay:${esc(r.seed)}">Replay</button></td></tr>`).join('')}</tbody></table></div></section>` : ''}
  <p class="muted small">Replays use the same world, so the future is known: they're labelled and never count towards personal bests. Current world: ${esc(G.seed)}.</p>`;
}

// ---------- End of game ----------
export function endView(G) {
  const r = G.report, W = G.W;
  const best = bestRuns()[0];
  const isBest = !G.replay && best && best.seed === r.seed && best.date === r.date;
  const first = runs().filter(x => !x.replay).length <= 1;
  const mk = Object.entries(r.by).map(([k, v]) => ({ label: MKT[k], v, txt: signed0(v) }));
  const luck = r.plBets - r.evBets;
  const dq = r.dq ?? 50;
  return `<div class="pagehead"><div><h1>Day ${W.days}: final bell</h1><p class="muted">World ${esc(G.seed)}${G.replay ? ' · replay, not counted' : ''}</p></div>
    <div class="btns"><button class="btn" data-act="newgame">New game</button><button class="btn ghostb" data-act="replay:${esc(G.seed)}">Replay this world</button></div></div>
  <section class="hero">
    <div class="card nwcard">
      <div class="lbl">Profit</div>
      <div class="bigrow"><span class="big ${cls(r.profit)}">${signed(r.profit)}</span><span class="chg ${cls(r.ret)}">${pct(r.ret, 2)}</span></div>
      <div class="subrow"><span>Final net worth <b>${money(r.final)}</b></span>${isBest ? `<span class="pb">${first ? 'Your first record' : 'New personal best'}</span>` : best && !G.replay ? `<span>Personal best <b>${signed0(best.profit)}</b></span>` : ''}</div>
      ${nwChart(G)}
    </div>
    <div class="card stats">
      <div class="st"><span>Decision Quality</span><b>${r.dq ?? '—'} <small class="muted">/ 100</small></b><div class="prog dqbar"><i style="width:${dq}%"></i></div></div>
      <div class="st"><span>Biggest fall from a peak</span><b>${pctPlain(r.maxDD, 1)}</b></div>
      <div class="st"><span>Days your net worth rose</span><b>${r.upDays} of ${r.days}</b></div>
      <div class="st"><span>Return per unit of risk</span><b>${r.riskAdj == null ? '—' : r.riskAdj.toFixed(2)}</b></div>
      <div class="st"><span>Bets won</span><b>${r.bets ? `${r.won} of ${r.bets}` : '—'}</b></div>
    </div>
  </section>
  <section class="two">
    <div class="card"><h2>Profit by market</h2>${bars(mk)}
      ${r.best ? `<h3>Best and worst</h3><ul class="rows"><li><span>${esc(r.best.label)}</span><b class="${cls(r.best.pl)}">${signed(r.best.pl)}</b></li>${r.worst ? `<li><span>${esc(r.worst.label)}</span><b class="${cls(r.worst.pl)}">${signed(r.worst.pl)}</b></li>` : ''}</ul>` : ''}</div>
    <div class="card"><h2>Skill or luck?</h2>
      <p>Decision Quality judges each decision on what was knowable when you made it: the true chances behind the odds, and each story weighted by how reliable its source is. 50 is break-even judgement.</p>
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
  <section class="card profile"><span class="lbl">Your style this game</span><b>${esc(r.profile.name)}</b><small class="muted">${esc(r.profile.why)}</small></section>`;
}
export { SOURCES };
