// Detail sheets: an asset, a match or a prediction market, with its research and the trade or bet panel.
import { table } from '../football.js';
import { pe, health, capBn } from '../stocks.js';
import { spreadOf } from '../quality.js';
import { esc, money, money0, signed, price, pct, pctPlain, cls, qty, ord, dayLabel, formDots } from './fmt.js';
import { lineChart, spark } from './charts.js';
import { newsList, day1 } from './views.js';

const head = (title, sub) => `<div class="shead"><div><h2>${title}</h2>${sub ? `<p class="muted">${sub}</p>` : ''}</div><button class="x" data-act="close" aria-label="Close">×</button></div>`;
const fact = (l, v, s = '') => `<div class="fact"><span>${esc(l)}</span><b>${v}</b>${s ? `<small>${s}</small>` : ''}</div>`;
const relNews = (W, ids) => W.news.filter(n => (n.rel || []).some(x => ids.includes(x))).slice().reverse().slice(0, 12);
const volLabel = v => (v < 0.015 ? 'Low' : v < 0.028 ? 'Medium' : 'High');
const MOVES = {
  GOLD: 'Tends to hold up when shares fall and to slip when interest rates rise unexpectedly.',
  OIL: 'Driven by supply news and, to a lesser degree, the wider market. Energy shares rise with it; airlines and carmakers suffer.',
  COPPER: 'Follows the economy: stronger growth and rising markets lift demand.',
};

export function assetSheet(G, id, S) {
  const W = G.W, P = G.P, a = W.A[id], pos = P.pos[id];
  const hist = [...a.hist, a.px], n = hist.length;
  const chart = lineChart({ series: [{ v: hist, cls: hist[n - 1] >= hist[19] ? 'up' : 'dn' }], xMax: n - 1, fy: price, xl: [[0, '20 days before'], [19, 'Day 1'], [n - 1, 'Today']], mark: 19, h: 170 });
  const t = day1(a);
  let facts;
  if (a.kind === 'share') {
    const peers = W.cos.filter(c => c.sector === a.sector && pe(c)), all = W.cos.filter(c => pe(c));
    const avgPe = (peers.length > 1 ? peers : all).reduce((s, c) => s + pe(c), 0) / (peers.length > 1 ? peers : all).length;
    facts = [
      fact('Market value', `£${capBn(a).toFixed(1)}bn`),
      fact('Revenue', `£${a.rev.toFixed(1)}bn`, `${pct(a.gr, 0)} a year`),
      fact('Profit margin', pctPlain(a.mg, 0)),
      fact('Price to earnings', pe(a) ? pe(a).toFixed(1) : 'Loss-making', `${peers.length > 1 ? 'Sector' : 'Market'} average ${avgPe.toFixed(1)}`),
      fact('Debt to equity', a.debt.toFixed(2)),
      fact('Financial health', health(a)),
      fact('Volatility', volLabel(a.vol), `Typical day ±${(a.vol * 100).toFixed(1)}%`),
      fact('Results day', a.earnDay >= W.day ? dayLabel(a.earnDay, W.day) : 'Reported day ' + a.earnDay),
      fact('Dividend', a.div ? `${(a.div * 100).toFixed(1)}%` : 'None', a.div ? (a.divDay >= W.day ? `Paid at the close of day ${a.divDay}` : `Paid on day ${a.divDay}`) : ''),
      fact('Analyst target price', a.target ? price(a.target) : '—', a.target ? `${pct(a.target / a.px - 1, 0)} from here · updated weekly` : 'First update on day 1'),
    ];
  } else {
    facts = [fact('Price', `${price(a.px)} per ${esc(a.unit)}`), fact('Volatility', volLabel(a.vol), `Typical day ±${(a.vol * 100).toFixed(1)}%`), fact('What moves it', '', esc(MOVES[a.id] || ''))];
  }
  const sp = spreadOf(a);
  const val = pos ? Math.round(pos.q * a.px * 100) : 0;
  const side = S.side === 'sell' && pos ? 'sell' : 'buy';
  return `${head(esc(a.name), `${esc(a.kind === 'share' ? 'Shares · ' + a.sector : 'Commodities')} · ${esc(a.id)}`)}
  <div class="sbody">
    <div class="bigrow"><span class="big">${price(a.px)}</span><span class="chg ${cls(t)}">${pct(t)} <span class="muted">1 day</span></span></div>
    ${chart}
    <div class="facts">${facts.join('')}</div>
    ${pos ? `<div class="card inset"><h3>Your position</h3><ul class="rows">
      <li><span>Holding</span><b>${qty(pos.q)} ${a.kind === 'share' ? 'shares' : esc(a.unit) + 's'}</b></li>
      <li><span>Average cost</span><b>${price(pos.cost / pos.q / 100)}</b></li>
      <li><span>Value</span><b>${money(val)}</b></li>
      <li><span>Profit</span><b class="${cls(val - pos.cost)}">${signed(val - pos.cost)} (${pct((val - pos.cost) / pos.cost)})</b></li></ul></div>` : ''}
    ${W.done ? '' : `<div class="trade card inset">
      <div class="seg sm">${['buy', 'sell'].map(k => `<button data-side="${k}" aria-pressed="${side === k}" ${k === 'sell' && !pos ? 'disabled' : ''}>${k === 'buy' ? 'Buy' : 'Sell'}</button>`).join('')}</div>
      <label for="amt">Amount (£)</label>
      <input id="amt" type="number" inputmode="decimal" min="1" step="1" placeholder="0" data-kind="${side}" data-px="${a.px}" data-sp="${sp}" data-max="${side === 'buy' ? P.cash : val}">
      <div class="chips">${[0.1, 0.25, 0.5, 1].map(f => `<button class="chip" data-frac="${f}">${f === 1 ? (side === 'buy' ? 'All cash' : 'All') : Math.round(f * 100) + '%'}</button>`).join('')}</div>
      <p class="pv" id="pv">${side === 'buy' ? `Available cash ${money(P.cash)}` : `You hold ${money(val)}`}</p>
      <button class="btn pri wide" data-act="${side}:${a.id}">${side === 'buy' ? 'Buy' : 'Sell'} ${esc(a.name)}</button>
      <p class="muted small">${side === 'buy' ? 'Buy' : 'Sell'} at today's price ${side === 'buy' ? 'plus' : 'less'} a ${(sp * 100).toFixed(2)}% spread. Undo is available until you advance the day.</p>
    </div>`}
    <h3>News and research</h3>${newsList(W, relNews(W, [a.id]), 'No stories about it yet.')}
  </div>`;
}

function teamBlock(W, id) {
  const T = W.teams[id], pos = table(W).findIndex(t => t.id === id) + 1;
  const av = v => (v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0);
  return `<div class="team"><b>${esc(T.name)}</b><small>${ord(pos)} · ${T.Pts} pts · ${formDots(T.form)}</small>
    <ul class="rows tight">
      <li><span>Played</span><b>${T.W}W ${T.D}D ${T.L}L</b></li>
      <li><span>Goals per game</span><b>${(T.GF / T.P).toFixed(1)} for · ${(T.GA / T.P).toFixed(1)} against</b></li>
      <li><span>Chances (xG), last 5</span><b>${av(T.xgf).toFixed(1)} for · ${av(T.xga).toFixed(1)} against</b></li>
    </ul></div>`;
}

export function matchSheet(G, id, S) {
  const W = G.W, m = W.matches.find(x => x.id === id);
  if (!m) return `${head('Match closed')}<div class="sbody"><p>This match has been played.</p></div>`;
  const h2h = W.played.filter(p => (p.h === m.h && p.a === m.a) || (p.h === m.a && p.a === m.h));
  const labels = [`${W.teams[m.h].name} win`, 'Draw', `${W.teams[m.a].name} win`];
  return `${head(`${esc(W.teams[m.h].name)} v ${esc(W.teams[m.a].name)}`, `Football · ${dayLabel(m.day, W.day)}, settles at the close`)}
  <div class="sbody">
    <div class="teams">${teamBlock(W, m.h)}${teamBlock(W, m.a)}</div>
    <p class="muted small">Home sides score more on average. xG measures the quality of chances created, which is steadier than goals.</p>
    ${h2h.length ? `<h3>Earlier this season</h3><ul class="rows">${h2h.map(p => `<li><span>${esc(W.teams[p.h].name)} <b>${p.g[0]}–${p.g[1]}</b> ${esc(W.teams[p.a].name)}</span><small class="muted">xG ${p.xg[0].toFixed(1)}–${p.xg[1].toFixed(1)}</small></li>`).join('')}</ul>` : ''}
    ${betBox(G, 'football', m, labels, S)}
    <h3>Team news</h3>${newsList(W, relNews(W, [m.id]), 'No injury news for this match.')}
  </div>`;
}

export function predSheet(G, id, S) {
  const W = G.W, m = W.preds.find(x => x.id === id);
  if (!m || m.status !== 'open') return `${head('Market closed')}<div class="sbody"><p>This market has settled.</p></div>`;
  let ev = '';
  const trk = k => W.track[k].slice(-10).map(x => x.v);
  if (m.type === 'infl' || m.type === 'gdp') {
    const k = m.type === 'infl' ? 'I' : 'G', v = trk(k);
    ev = `<h3>${m.type === 'infl' ? 'Inflation' : 'Growth'} tracker, last 10 days</h3>
      ${lineChart({ series: [{ v, cls: 'neu' }, { v: v.map(() => m.thr), cls: 'line' }], xMax: v.length - 1, fy: x => x.toFixed(1) + '%', xl: [[0, '10 days ago'], [v.length - 1, 'Today']], h: 140 })}
      <p class="muted small">The tracker is a noisy daily estimate; the dashed line is the market's line of ${m.thr.toFixed(1)}%. Surveys in the news are more accurate.</p>`;
  } else if (m.type === 'rate') {
    ev = `<div class="facts">${fact('Current rate', W.e.R.toFixed(2) + '%')}${fact('Inflation tracker', trk('I').slice(-1)[0].toFixed(1) + '%', 'Daily estimate')}${fact('Growth tracker', trk('G').slice(-1)[0].toFixed(1) + '%', 'Daily estimate')}</div>
      <p class="muted small">The central bank tends to raise rates when inflation runs well above 2.6% and growth is solid, and to cut when both are weak. Rate surprises hit property and indebted companies, and help banks.</p>`;
  } else {
    const co = W.A[m.co];
    ev = `<p><button class="tag" data-open="asset:${co.id}">${esc(co.name)}</button> ${esc(price(co.px))} · <span class="${cls(day1(co))}">${pct(day1(co))}</span> over 1 day</p>
      <p class="muted small">The share price will react to the result, measured against what the market expected.</p>`;
  }
  return `${head(esc(m.q), `Prediction market · settles ${dayLabel(m.day, W.day).toLowerCase()}${m.day > W.day ? ` (day ${m.day})` : ''}, at the close`)}
  <div class="sbody">${ev}
    ${betBox(G, 'predictions', m, m.outs, S)}
    <h3>News and research</h3>${newsList(W, relNews(W, [m.id, m.co].filter(Boolean)), 'No stories on this yet.')}
  </div>`;
}

function betBox(G, kind, m, labels, S) {
  if (G.W.done) return '';
  const out = S.out != null && S.out < labels.length ? S.out : null;
  const mine = G.P.bets.filter(b => b.ref === m.id);
  return `<div class="trade card inset">
    <h3>Choose an outcome</h3>
    <div class="odds n${labels.length} pickable">${labels.map((l, k) => `<button data-out="${k}" aria-pressed="${out === k}"><span>${esc(l)}</span><b>${m.odds[k].toFixed(2)}</b><small>${pctPlain(1 / m.odds[k])} implied</small></button>`).join('')}</div>
    <label for="stake">Stake (£)</label>
    <input id="stake" type="number" inputmode="decimal" min="1" step="1" placeholder="0" data-odds="${out != null ? m.odds[out] : ''}" data-max="${G.P.cash}">
    <div class="chips">${[0.02, 0.05, 0.1, 0.25].map(f => `<button class="chip" data-frac="${f}">${Math.round(f * 100)}% of cash</button>`).join('')}</div>
    <p class="pv" id="pv">${out == null ? 'Pick an outcome above.' : `Available cash ${money(G.P.cash)}`}</p>
    <button class="btn pri wide" data-act="bet:${kind}:${m.id}" ${out == null ? 'disabled' : ''}>Place bet</button>
    <p class="muted small">The implied chance includes the bookmaker's margin, so the implied chances add up to more than 100%.</p>
    ${mine.length ? `<p class="mine">Already placed: ${mine.map(b => `${esc(labels[b.out])} ${money0(b.stake)} at ${b.odds.toFixed(2)}`).join(', ')}</p>` : ''}
  </div>`;
}

export { spark };
