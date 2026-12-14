// Detail sheets: an asset, a match or a prediction market, with its research and the trade or bet panel.
import { table } from '../football.js';
import { pe, health, capBn } from '../stocks.js';
import { status as vStatus, outcomes } from '../ventures.js';
import { spreadOf } from '../quality.js';
import { esc, money, money0, signed, price, pct, pctPlain, cls, qty, ord, dayLabel, formDots } from './fmt.js';
import { lineChart, spark } from './charts.js';
import { newsList, day1, runnerSub, loanWarnHTML, relLink } from './views.js';
import { loan } from '../engine.js';
import { LOAN } from '../data.js';
import { COIN_INFO, CO_INFO, COM_INFO } from '../data.js';
import { COM_NEWS, byStoryTime } from '../news.js';
import { SPORTS, MORE, runnerOf } from '../sports.js';
import { threadById, outletRecord } from '../threads.js';
import { fOutletRecord } from '../fstories.js';
import { isWatched } from './prefs.js';

const head = (title, sub, extra = '') => `<div class="shead"><div><h2>${title}</h2>${sub ? `<p class="muted">${sub}</p>` : ''}</div><div class="sbtns">${extra}<button class="x" data-act="close" aria-label="Close">×</button></div></div>`;
const fact = (l, v, s = '') => `<div class="fact"><span>${esc(l)}</span><b>${v}</b>${s ? `<small>${s}</small>` : ''}</div>`;
// Newest day first, then by publication time: never in the order the world made them (background stories come last there).
const relNews = (W, ids) => W.news.filter(n => (n.rel || []).some(x => ids.includes(x))).sort(byStoryTime).slice(0, 12);
const volLabel = v => (v < 0.015 ? 'Low' : v < 0.028 ? 'Medium' : 'High');
const MOVES = {
  GOLD: 'Tends to hold up when shares fall and to slip when interest rates rise unexpectedly.',
  OIL: 'Driven by supply news and, to a lesser degree, the wider market. Energy shares rise with it; airlines and carmakers suffer.',
  COPPER: 'Follows the economy: stronger growth and rising markets lift demand.',
  SILVER: 'Moves with gold most days, and partly with copper because industry uses it too.',
  GAS: 'Swings with weather forecasts and supply news. One of the most volatile commodities here; energy shares feel it a little.',
  PLAT: 'Partly a precious metal (follows gold), partly industrial: carmakers use it. Mine strikes move it.',
  PALL: 'Used mostly in car exhausts. Follows platinum, and moves on mine supply and carmakers\' demand.',
  URAN: 'Fuel for nuclear power. Moves on reactor plans and mine supply rather than the daily market mood.',
  ALUM: 'An industrial metal: follows the economy, and smelter power costs.',
  LITH: 'A battery metal: driven by electric car sales and new mine supply. The most volatile metal here.',
  NICK: 'Used in steel and batteries: follows the economy, electric car demand and export rules.',
  WHEAT: 'Moves on weather, harvests and export rules. Corn tends to follow it.',
  CORN: 'Follows wheat partly, and its own harvest and weather news.',
  COFFEE: 'Swings on weather in the big growing countries: droughts and frosts cut supply.',
  COCOA: 'Driven by West African harvests and crop disease. Volatile.',
  SUGAR: 'Moves on cane harvests and monsoon rains; partly linked to corn.',
};

// A company's profile (owner: like the start-ups and coins). "What moves the shares" is read from the game's own
// pricing (each company's sensitivities and its link to the market), so it's real; the case for and against
// uses only the facts shown. The analysts' target is a noisy estimate of value, as the Help guide says.
const DRIVERS = [
  ['rate', 'Interest rates', 'Hurt by surprise rate rises', 'Helped by higher rates'],
  ['conf', 'Consumer confidence', 'Falls when shoppers get gloomy', 'Rises when shoppers feel better off'],
  ['oil', 'Oil price', 'Hurt when oil rises (fuel costs)', 'Helped when oil rises'],
  ['reg', 'Regulation', 'Hurt by tougher rules on its sector', 'Helped by new rules'],
  ['growth', 'Economic growth', 'Falls when growth disappoints', 'Rises when growth beats forecasts'],
];
function shareProfile(W, a) {
  const I = CO_INFO[a.id] || {}, P = pe(a);
  const peers = W.cos.filter(c => c.sector === a.sector && pe(c)), all = W.cos.filter(c => pe(c));
  const base = peers.length > 1 ? peers : all, avgPe = base.reduce((x, c) => x + pe(c), 0) / base.length;
  const profit = a.rev * a.mg, rivalsIn = W.cos.filter(c => c.sector === a.sector && c.id !== a.id).map(c => c.name);
  const up = a.target ? a.target / a.px - 1 : null, h = health(a);
  const strength = x => Math.abs(x) >= 0.9 ? 'Strongly' : Math.abs(x) >= 0.5 ? 'Clearly' : 'Mildly';
  const drv = DRIVERS.map(([k, l, neg, posv]) => [l, a.s[k] || 0, a.s[k] < 0 ? neg : posv]).filter(d => Math.abs(d[1]) >= 0.2).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]));
  const events = [];
  if (a.earnDay >= W.day) events.push([`Results`, a.earnDay, 'The price jumps or drops depending on how results compare with expectations']);
  if (a.div && a.divDay >= W.day) events.push(['Dividend', a.divDay, `${(a.div * 100).toFixed(1)}% of the price, paid to holders at the close the day before`]);
  for (const m of W.preds.filter(m => m.co === a.id && m.status !== 'settled' && m.kind !== 'earn')) events.push([m.kind === 'appr' ? 'Regulator\'s decision on its treatment' : m.kind === 'launch' ? 'Product launch' : 'Upgrade', m.day, 'Analyst surveys and rumours in the news hint at the outcome']);
  events.sort((x, y) => x[1] - y[1]);
  const pro = [], con = [];
  if (P && P < avgPe * 0.85) pro.push(`Cheaper than its peers: P/E ${P.toFixed(1)} against ${avgPe.toFixed(1)}`); else if (P && P > avgPe * 1.2) con.push(`Pricier than its peers: P/E ${P.toFixed(1)} against ${avgPe.toFixed(1)}`);
  if (!P) con.push('Loss-making: the price rests on future profits');
  if (a.gr >= 0.15) pro.push(`Fast-growing: revenue up ${Math.round(a.gr * 100)}% a year`); else if (a.gr < 0.03) con.push(`Slow growth: revenue up ${Math.round(a.gr * 100)}% a year`);
  if (a.mg >= 0.15) pro.push(`High profit margin: ${Math.round(a.mg * 100)}p of every £1 of sales`);
  if (a.debt >= 1.5) con.push(`High debt: ${a.debt.toFixed(1)}× its equity`); else if (a.debt <= 0.4) pro.push('Little debt');
  if (h === 'Strong') pro.push('Strong finances overall'); else if (h === 'Weak') con.push('Weak finances overall');
  if (a.div) pro.push(`Pays a dividend: ${(a.div * 100).toFixed(1)}% of the price on day ${a.divDay}`);
  if (up !== null && up >= 0.1) pro.push(`Analysts' average target is ${Math.round(up * 100)}% above the price`); else if (up !== null && up <= -0.1) con.push(`Analysts' average target is ${Math.round(-up * 100)}% below the price`);
  const top = drv[0]; if (top && top[1] < 0 && Math.abs(top[1]) >= 0.8) con.push(`${top[2]}`);
  if (a.vol >= 0.03) con.push(`Volatile: a typical day moves ±${(a.vol * 100).toFixed(1)}%`); else if (a.vol < 0.015) pro.push(`Steady: a typical day moves ±${(a.vol * 100).toFixed(1)}%`);
  if (a.earnDay >= W.day && a.earnDay - W.day <= 3) con.push(`Results ${dayLabel(a.earnDay, W.day).toLowerCase()}: the price can jump either way`);
  const revs = [3, 2, 1, 0].map(k => a.rev / Math.pow(1 + a.gr, k)), hi = Math.max(...revs, 0.01);
  const kv = (l, x) => `<div><dt>${esc(l)}</dt><dd>${x}</dd></div>`;
  const tile = (l, x, sub = '') => `<div><small>${esc(l)}</small><b>${x}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const ini = a.name.replace(/&/g, ' ').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  return `<div class="suhero"><span class="mbadge shb">${esc(ini)}</span><div>
      <p class="sutag">${esc(I.tag || a.sector)}</p>
      <p class="muted small">${esc(a.sector)}${I.city ? ` · ${esc(I.city)} · founded ${I.founded} · ${I.staff >= 1 ? Math.round(I.staff) + ',000' : Math.round(I.staff * 1000)} staff · chief executive ${esc(I.ceo)}` : ''}</p></div></div>
    <div class="sukpi prk">${tile('Market value', `£${capBn(a).toFixed(1)}bn`)}${tile('Price to earnings', P ? P.toFixed(1) : 'Loss', `${peers.length > 1 ? 'Sector' : 'Market'} ${avgPe.toFixed(1)}`)}${tile('Dividend', a.div ? (a.div * 100).toFixed(1) + '%' : 'None')}${tile('Typical day', '±' + (a.vol * 100).toFixed(1) + '%')}</div>
    <div class="susec"><h3>The business</h3><dl class="sudl">
      ${I.who ? kv('Customers', esc(I.who)) : ''}${I.model ? kv('How it makes money', esc(I.model)) : ''}${I.edge ? kv('Its edge', esc(I.edge)) : ''}
      ${kv('Competitors', esc([...rivalsIn, ...(I.rivals || [])].join(', ') || '—') + (rivalsIn.length ? ' <small class="muted">(the first can be traded here)</small>' : ''))}</dl></div>
    <div class="susec"><h3>Financials</h3><div class="sutrac">
      <div class="surev"><small class="muted">Revenue, last 4 years</small><b>£${a.rev.toFixed(1)}bn</b><small class="${a.gr >= 0 ? 'up' : 'dn'}">${a.gr >= 0 ? '+' : '−'}${Math.abs(Math.round(a.gr * 100))}% a year</small>
        <div class="subars shb">${revs.map((x, i) => `<span style="height:${Math.max(4, Math.round(x / hi * 100))}%" title="£${x.toFixed(1)}bn"${i === 3 ? ' class="now"' : ''}></span>`).join('')}</div></div>
      <div class="sukpi">${[['Profit', profit >= 0 ? `£${profit.toFixed(2)}bn` : `−£${(-profit).toFixed(2)}bn`], ['Profit margin', Math.round(a.mg * 100) + '%'], ['Debt to equity', a.debt.toFixed(2)], ['Financial health', h]].map(([l, x]) => `<div><small>${l}</small><b>${x}</b></div>`).join('')}</div></div></div>
    <div class="susec"><h3>What moves the shares</h3><dl class="sudl">
      ${kv('The market', `${a.beta >= 1.2 ? 'Moves more than the market' : a.beta <= 0.8 ? 'Moves less than the market' : 'Moves roughly with the market'} (×${a.beta.toFixed(1)})`)}
      ${drv.map(([l, x, t]) => kv(l, `${strength(x)} ${t.charAt(0).toLowerCase() + t.slice(1)}`)).join('')}</dl></div>
    <div class="susec"><h3>Coming up</h3>${events.length ? `<dl class="sudl">${events.map(([l, d, t]) => kv(`${l} · ${dayLabel(d, W.day)}`, esc(t))).join('')}</dl>` : '<p class="muted">Nothing scheduled.</p>'}</div>
    <div class="susec"><h3>Analysts</h3><dl class="sudl">
      ${kv('Average target price', a.target ? `${price(a.target)} · ${up >= 0 ? '+' : '−'}${Math.abs(Math.round(up * 100))}% from here` : 'First update on day 1')}
      ${kv('How to read it', 'An average of analysts\' estimates of what the shares are worth. Updated weekly, and often wrong by several percent.')}</dl></div>
    <div class="susec"><h3>The investment case</h3><div class="sucase">
      <div class="pro"><h4>The case for</h4><ul>${pro.map(x => `<li>${esc(x)}</li>`).join('') || '<li>Nothing stands out</li>'}</ul></div>
      <div class="con"><h4>What could go wrong</h4><ul>${con.map(x => `<li>${esc(x)}</li>`).join('') || '<li>Nothing stands out</li>'}</ul></div></div>
      <p class="muted small">Built from the facts on this page. Company news, results and the economy move the price day to day: reading those is up to you.</p></div>`;
}

// A commodity's profile (owner). "What moves it" is read from the game's own drivers (market mood, growth,
// rate surprises, the commodities it follows), the supply and demand stories that move it (COM_NEWS) and
// the shares linked to it, so it's real. The case for and against uses only those facts.
function comProfile(W, a) {
  const I = COM_INFO[a.id] || {}, d = a.drv || {}, h = [...a.hist, a.px], n = h.length;
  const lo = Math.min(...h.slice(-20)), hi = Math.max(...h.slice(-20)), c5 = a.px / h[Math.max(0, n - 6)] - 1;
  const nameOf = id => (W.A[id] || {}).name || id;
  const drv = [];
  const m = d.m || 0;
  drv.push(['Stock market mood', m <= -0.1 ? 'Tends to rise when shares fall: a safe haven' : m >= 0.4 ? 'Strongly follows the stock market\'s mood' : m >= 0.1 ? 'Partly follows the stock market\'s mood' : 'Little link to the stock market']);
  if (d.g) drv.push(['Economic growth', `Rises when growth beats forecasts and falls when it disappoints`]);
  if (d.rt) drv.push(['Interest rates', 'Slips when rates rise unexpectedly']);
  for (const [id, w] of Object.entries(d.follow || {})) drv.push([`${nameOf(id)}`, `Follows its moves: about ${Math.round(w * 100)}% of each day's move carries over`]);
  const followers = W.com.filter(c => (c.drv.follow || {})[a.id]).map(c => c.name);
  if (followers.length) drv.push(['Moves others', `${followers.join(' and ')} ${followers.length > 1 ? 'follow' : 'follows'} it partly`]);
  const stories = COM_NEWS.filter(c => c.t.some(([id]) => id === a.id));
  const perWeek = stories.reduce((x, c) => x + c.p, 0) * 7;
  const freq = perWeek >= 1.5 ? `about ${Math.round(perWeek)} stories a week` : perWeek >= 0.75 ? 'about one story a week' : `about one story every ${Math.max(2, Math.round(1 / perWeek))} weeks`;
  const linked = new Map();
  for (const c of stories) {
    const own = c.t.find(([id]) => id === a.id)[1];
    for (const [id, w] of c.t) if (id !== a.id && W.A[id]) linked.set(id, (W.A[id].kind === 'share' ? 'Share' : 'Commodity') + (Math.sign(w) !== Math.sign(own) ? ': moves the opposite way in the same stories' : ': moves the same way in the same stories'));
  }
  if (a.id === 'OIL') for (const c of W.cos) if (Math.abs(c.s.oil) >= 0.2) linked.set(c.id, `Share: ${c.s.oil > 0 ? 'rises' : 'falls'} when oil rises${Math.abs(c.s.oil) >= 0.6 ? ', strongly' : ''}`);
  const pro = [], con = [];
  if (m <= -0.1) pro.push('A safe haven: it has tended to rise when shares fall');
  else if (Math.abs(m) < 0.1) pro.push('Diversifies: little link to the stock market');
  else if (m >= 0.4) con.push('Falls with the stock market on bad days');
  if (a.vol < 0.012) pro.push(`Steady: a typical day moves ±${(a.vol * 100).toFixed(1)}%`); else if (a.vol >= 0.02) con.push(`Volatile: a typical day moves ±${(a.vol * 100).toFixed(1)}%`);
  if (d.g) con.push('Falls if economic growth disappoints');
  if (d.rt) con.push('Slips when interest rates rise unexpectedly');
  if (perWeek >= 0.5) pro.push(`News-driven: ${freq} gives clues about where it's heading`), con.push('A single supply story can move it several percent in a day');
  if (Object.keys(d.follow || {}).length) con.push(`Partly at the mercy of ${Object.keys(d.follow).map(nameOf).join(' and ')}`);
  con.push('Pays no income: you only profit if the price rises');
  const kv = (l, x) => `<div><dt>${esc(l)}</dt><dd>${x}</dd></div>`;
  const tile = (l, x, sub = '', c = '') => `<div><small>${esc(l)}</small><b class="${c}">${x}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const pos = hi > lo ? Math.round((a.px - lo) / (hi - lo) * 100) : 50;
  return `<div class="suhero"><span class="mbadge cmb">${esc(a.sym || a.id.slice(0, 2))}</span><div>
      <p class="sutag">${esc(I.tag || a.name)}</p>
      <p class="muted small">${esc(a.sector)} · priced per ${esc(a.unit)}</p></div></div>
    <div class="sukpi prk">${tile('Price', price(a.px), 'per ' + esc(a.unit))}${tile('5 days', pct(c5), '', cls(c5))}${tile('Typical day', '±' + (a.vol * 100).toFixed(1) + '%')}${tile('Spread', '0.3%', 'each buy and sell')}</div>
    <div class="susec"><h3>What it is</h3><dl class="sudl">
      ${I.uses ? kv('Used for', esc(I.uses)) : ''}${I.from ? kv('Where it comes from', esc(I.from)) : ''}${I.buyers ? kv('Who buys it', esc(I.buyers)) : ''}</dl></div>
    <div class="susec"><h3>Price range, last 20 days</h3><div class="surev">
      <div class="crange"><span>${price(lo)}</span><div><i style="left:${pos}%"></i></div><span>${price(hi)}</span></div>
      <small class="muted">Today ${price(a.px)}: ${pos <= 15 ? 'near the low' : pos >= 85 ? 'near the high' : 'in the middle'} of its 20-day range.</small></div></div>
    <div class="susec"><h3>What moves it</h3><dl class="sudl">${drv.map(([l, t]) => kv(l, esc(t))).join('')}</dl></div>
    ${stories.length ? `<div class="susec"><h3>News to watch for</h3><dl class="sudl">
      ${kv('How often', freq.charAt(0).toUpperCase() + freq.slice(1) + ' that can move it')}
      ${kv('Stories that push it up', esc(stories.flatMap(c => c.t[0][0] === a.id || c.t.find(([id, w]) => id === a.id)[1] > 0 ? c.up.map(x => x[0]) : c.down.map(x => x[0])).slice(0, 4).join(' · ')))}
      ${kv('Stories that push it down', esc(stories.flatMap(c => c.t[0][0] === a.id || c.t.find(([id, w]) => id === a.id)[1] > 0 ? c.down.map(x => x[0]) : c.up.map(x => x[0])).slice(0, 4).join(' · ')))}
      ${kv('Remember', 'Rumours and analyst reports aren\'t always right, and part of a move happens before you can trade.')}</dl></div>` : ''}
    ${linked.size ? `<div class="susec"><h3>Linked markets</h3><dl class="sudl">${[...linked].map(([id, t]) => kv(nameOf(id), esc(t))).join('')}</dl></div>` : ''}
    <div class="susec"><h3>The investment case</h3><div class="sucase">
      <div class="pro"><h4>The case for</h4><ul>${pro.map(x => `<li>${esc(x)}</li>`).join('') || '<li>Nothing stands out</li>'}</ul></div>
      <div class="con"><h4>What could go wrong</h4><ul>${con.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>
      <p class="muted small">Built from the facts on this page. The news decides most big moves: reading it is up to you.</p></div>`;
}

// A coin's profile (owner). The case for and against uses only what really moves coin prices in the game:
// regulation, trading cost, volatility, the scheduled upgrade and how concentrated holdings are. The
// confidence index is shown as a chart, not called good or bad: reading it is part of the game.
function coinProfile(W, a) {
  const I = COIN_INFO[a.id] || {}, ci = a.confIdx, n = ci.length, c1 = ci[n - 1], c0 = ci[Math.max(0, n - 6)];
  const avg = n ? Math.round(ci.reduce((x, y) => x + y, 0) / n) : c1;
  const up = W.preds.find(m => m.co === a.id && m.status !== 'settled');
  const [circ, max] = I.supply || [0, 0], cap = a.px * circ * 1e6;
  const capTxt = cap >= 1e9 ? `£${(cap / 1e9).toFixed(cap >= 1e11 ? 0 : 1)}bn` : `£${Math.round(cap / 1e6)}m`;
  const rank = W.coins.slice().sort((x, y) => y.px * (COIN_INFO[y.id] || {supply: [0]}).supply[0] - x.px * (COIN_INFO[x.id] || {supply: [0]}).supply[0]).findIndex(c => c.id === a.id) + 1;
  const regL = a.reg < 0.7 ? 'Low' : a.reg < 1.05 ? 'Medium' : 'High';
  const fmtS = m => m >= 1000 ? `${(m / 1000).toFixed(m >= 10000 ? 0 : 1)}bn` : `${m}m`;
  const pro = [], con = [];
  if (rank === 1) pro.push('The largest and most widely held coin here');
  if (regL === 'Low') pro.push('Least exposed to a regulatory crackdown'); else if (regL === 'High') con.push('Highly exposed to a regulatory crackdown');
  if (a.spread <= 0.005) pro.push(`Cheap to trade: ${(a.spread * 100).toFixed(1)}% spread`); else if (a.spread >= 0.01) con.push(`Costly to trade: a ${(a.spread * 100).toFixed(1)}% spread each way`);
  if (a.vol >= 0.06) con.push(`Very volatile: a typical day moves ±${(a.vol * 100).toFixed(0)}%`); else if (a.vol < 0.04) pro.push(`Steadier than most coins: a typical day moves ±${(a.vol * 100).toFixed(1)}%`);
  if (up) { pro.push(`Upgrade due day ${up.day}: going live on time could lift it`); con.push(`Upgrade due day ${up.day}: a delay or bugs would hurt`); }
  if (I.top10 >= 40) con.push(`${I.top10}% held by 10 wallets: big holders selling can move the price`);
  if (a.id === 'KTC') con.push('Driven by online hype more than use');
  con.push('Crypto moves with the overall crypto mood: a bad day for coins hits all of them');
  const kv = (l, x) => `<div><dt>${esc(l)}</dt><dd>${x}</dd></div>`;
  const tile = (l, x, sub = '') => `<div><small>${esc(l)}</small><b>${x}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const hi = Math.max(100, ...ci), bars = ci.slice(-14).map((x, i, arr) => `<span style="height:${Math.max(4, Math.round(x / hi * 100))}%" title="${x}"${i === arr.length - 1 ? ' class="now"' : ''}></span>`).join('');
  return `<div class="suhero"><span class="mbadge cob">${esc(a.id)}</span><div>
      <p class="sutag">${esc(I.tag || a.about)}</p>
      <p class="muted small">Launched ${I.launched || '—'} · number ${rank} of ${W.coins.length} by value · ${esc(I.team || '')}</p></div></div>
    <div class="sukpi prk">${tile('Market value', capTxt)}${tile('Active users', a.users.toFixed(1) + 'm')}${tile('Typical day', '±' + (a.vol * 100).toFixed(1) + '%')}${tile('Spread', (a.spread * 100).toFixed(1) + '%')}</div>
    <div class="susec"><h3>What it is</h3><dl class="sudl">
      ${kv('What it\'s for', esc(I.use || a.about))}${I.who ? kv('Who uses it', esc(I.who)) : ''}${I.how ? kv('How it works', esc(I.how)) : ''}
      ${I.edge ? kv('Its edge', esc(I.edge)) : ''}${I.rivals ? kv('Rivals', esc(I.rivals.join(', '))) : ''}</dl></div>
    <div class="susec"><h3>Mood: the confidence index</h3>
      <div class="surev"><small class="muted">A daily survey of traders, 0 to 100. Noisy from day to day.</small><b>${c1 ?? '—'}</b>
        <small class="${n > 1 ? (c1 - c0 >= 0 ? 'up' : 'dn') : 'muted'}">${n > 1 ? `${c1 - c0 >= 0 ? '+' : '−'}${Math.abs(c1 - c0)} over ${Math.min(5, n - 1)} days · average so far ${avg}` : 'First reading: a new one each morning'}</small>
        <div class="subars cob">${bars}</div></div></div>
    <div class="susec"><h3>Supply and holders</h3><dl class="sudl">
      ${circ ? kv('Coins in issue', `${fmtS(circ)}${max ? ` of a ${fmtS(max)} maximum` : ', with no maximum'}`) : ''}
      ${I.top10 ? kv('Largest 10 wallets', `${I.top10}% of all coins`) : ''}${I.devs ? kv('Active developers', String(I.devs)) : ''}
      ${I.listings ? kv('Where it trades', esc(I.listings)) : ''}${kv('Team', esc(I.team || '—'))}</dl></div>
    <div class="susec"><h3>Risks and events</h3><dl class="sudl">
      ${kv('Regulatory exposure', `${regL}: rules for crypto firms move it`)}${kv('Volatility', `${a.vol < 0.04 ? 'Lower than most coins' : a.vol < 0.06 ? 'Typical for crypto' : 'Very high, even for crypto'}: a typical day moves ±${(a.vol * 100).toFixed(1)}%, against about ±2% for shares`)}
      ${kv('Liquidity', `${(a.spread * 100).toFixed(1)}% spread on each buy and sell · ${a.spread <= 0.005 ? 'easy to trade' : 'thinly traded'}`)}
      ${kv('Upgrade', up ? `Network upgrade due day ${up.day}: test results in the news hint at whether it goes live on time` : 'None scheduled')}</dl></div>
    <div class="susec"><h3>The investment case</h3><div class="sucase">
      <div class="pro"><h4>The case for</h4><ul>${pro.map(x => `<li>${esc(x)}</li>`).join('') || '<li>Nothing stands out</li>'}</ul></div>
      <div class="con"><h4>What could go wrong</h4><ul>${con.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>
      <p class="muted small">Built from the facts on this page. Coin prices also follow the crypto mood, adoption and exchange news, and the confidence index: reading those is up to you.</p></div>`;
}

export function assetSheet(G, id, S) {
  const W = G.W, P = G.P, a = W.A[id], pos = P.pos[id];
  const hist = [...a.hist, a.px], n = hist.length;
  const chart = lineChart({ series: [{ v: hist, cls: hist[n - 1] >= hist[19] ? 'up' : 'dn' }], xMax: n - 1, fy: price, xl: [[0, '20 days before'], ...(n - 1 - 19 >= 4 ? [[19, 'Day 1']] : []), [n - 1, 'Today']], mark: 19, h: 170 }); // Day 1 and Today collide early on
  const t = day1(a);
  let facts;
  if (a.kind === 'share') {
    facts = null; // full profile below (shareProfile)
  } else if (a.kind === 'crypto') {
    facts = null; // full profile below (coinProfile)
  } else {
    facts = null; // full profile below (comProfile)
  }
  const sp = spreadOf(a);
  const val = pos ? Math.round(pos.q * a.px * 100) : 0;
  const side = S.side === 'sell' && pos ? 'sell' : 'buy';
  const w = isWatched(a.id);
  const star = `<button class="watchb" data-act="watch:${esc(a.id)}" aria-pressed="${w}" aria-label="${w ? 'Remove from' : 'Add to'} watchlist" title="${w ? 'On your watchlist' : 'Add to watchlist'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg></button>`;
  // your position first, before the profile (owner: see it where you trade)
  const unit = a.kind === 'share' ? 'shares' : a.kind === 'crypto' ? 'coins' : esc(a.unit) + 's';
  const today = pos ? Math.round(pos.q * (a.px - a.prev) * 100) : 0;
  const posHTML = pos ? `<div class="mypos"><div><small>You hold</small><b>${qty(pos.q)} ${unit}</b></div><div><small>Average cost</small><b>${price(pos.cost / pos.q / 100)}</b></div>
      <div><small>Value</small><b>${money(val)}</b></div><div><small>Profit</small><b class="${cls(val - pos.cost)}">${signed(val - pos.cost)} <span>${pct((val - pos.cost) / pos.cost)}</span></b></div>
      <div><small>Today</small><b class="${cls(today)}">${signed(today)}</b></div></div>` : '';
  return `${head(esc(a.name), `${esc(a.kind === 'share' ? 'Shares · ' + a.sector : a.kind === 'crypto' ? 'Crypto' : 'Commodities · ' + a.sector)} · ${esc(a.id)}`, star)}
  <div class="sbody">
    <div class="bigrow"><span class="big">${price(a.px)}</span><span class="chg ${cls(t)}">${pct(t)} <span class="muted">1 day</span></span></div>
    ${posHTML}
    ${chart}
    ${facts ? `<div class="facts">${facts.join('')}</div>` : a.kind === 'share' ? shareProfile(W, a) : a.kind === 'crypto' ? coinProfile(W, a) : comProfile(W, a)}
    ${side === 'buy' ? loanWarnHTML(G) : ''}
    ${W.done ? '' : `<div class="trade card inset">
      <div class="seg sm">${['buy', 'sell'].map(k => `<button data-side="${k}" aria-pressed="${side === k}" ${k === 'sell' && !pos ? 'disabled' : ''}>${k === 'buy' ? 'Buy' : 'Sell'}</button>`).join('')}</div>
      <label for="amt">Amount (£)</label>
      <input id="amt" type="number" inputmode="decimal" min="1" step="1" placeholder="0" data-kind="${side}" data-px="${a.px}" data-sp="${sp}" data-max="${side === 'buy' ? P.cash : val}">
      <div class="chips qamt">${side === 'buy'
        ? [250, 500, 1000].map(x => `<button class="chip" data-amt="${x}" ${P.cash < x * 100 ? 'disabled' : ''}>£${x.toLocaleString('en-GB')}</button>`).join('') + '<button class="chip" data-frac="1">Max</button>'
        : [0.25, 0.5].map(f => `<button class="chip" data-frac="${f}">${f * 100}%</button>`).join('') + '<button class="chip" data-frac="1">All</button>'}</div>
      <p class="pv" id="pv">${side === 'buy' ? `Available cash ${money(P.cash)}` : `You hold ${money(val)}`}</p>
      <button class="btn pri wide" data-act="${side}:${a.id}">${side === 'buy' ? 'Buy' : 'Sell'} ${esc(a.name)}</button>
      <p class="muted small">${side === 'buy' ? 'Buy' : 'Sell'} at today's price ${side === 'buy' ? 'plus' : 'less'} a ${(sp * 100).toFixed(2)}% spread. Undo is available until you advance the day.</p>
    </div>`}
    <h3>News and research</h3>${newsList(W, relNews(W, [a.id]), 'No stories about it yet.')}
  </div>`;
}

// A start-up's investor profile (owner: "more on the company, its niche and what makes it investable").
// The case for and against is built only from the facts shown, never from its hidden health.
function suProfile(v) {
  const I = v.info || {}, arr = v.rev * 12 / 1000, mult = arr > 0 ? v.val / arr : null, exp = v.team.startsWith('Experienced');
  const good = /well-known|successes/.test(v.backers[0]);
  const pro = [], con = [];
  (exp ? pro : con).push(exp ? 'The founders have built a company before' : 'First-time founders: no track record yet');
  if (v.comp === 'Few rivals') pro.push('Few direct rivals so far');
  if (v.comp === 'Crowded') con.push(`A crowded market: ${I.rivals ? I.rivals.join(', ') + ' and others' : 'many rivals'}`);
  if (v.growth >= 12) pro.push(`Revenue growing ${v.growth}% a month`);
  else if (v.growth < 4) con.push(v.growth < 0 ? `Revenue shrinking ${-v.growth}% a month` : `Slow growth: ${v.growth}% a month`);
  if (v.retn >= 85) pro.push(`Customers stay: ${v.retn}% renew each year`);
  else if (v.retn < 72) con.push(`Customers drift away: only ${v.retn}% renew`);
  if (v.runway >= 15) pro.push(`${v.runway} months of cash: no rush to raise again`);
  else if (v.runway <= 6) con.push(`Only ${v.runway} months of cash before it must raise again`);
  if (good) pro.push(`Backed by ${v.backers[0].replace(/ \(.*/, '')}`);
  if (mult !== null && mult < 40) pro.push(`Valued at ${Math.round(mult)}× annual revenue: modest for a start-up`);
  else if (mult === null || mult > 90) con.push(mult === null ? 'No revenue yet: the price is all about the future' : `Valued at ${Math.round(mult)}× annual revenue: priced for a lot of growth`);
  if (I.mkt >= 3) pro.push(`A large market: about £${I.mkt}bn a year in the UK`);
  else if (I.mkt && I.mkt < 1.5) con.push(`A smaller market: about £${I.mkt}bn a year in the UK`);
  con.push(`Most start-ups disappoint, and your money is locked until day ${v.day}`);
  const hi = Math.max(...v.revHist, 1);
  const bars = v.revHist.map((x, i) => `<span style="height:${Math.max(4, Math.round(x / hi * 100))}%" title="£${x}k"${i === v.revHist.length - 1 ? ' class="now"' : ''}></span>`).join('');
  const kv = (l, x) => `<div><dt>${esc(l)}</dt><dd>${x}</dd></div>`;
  return `<div class="suhero"><span class="mbadge">${esc(v.name.split(/\s+/).slice(0, 2).map(w => w[0]).join(''))}</span><div>
      <p class="sutag">${esc(I.tag || v.what)}</p>
      <p class="muted small">${esc(v.sector)} · ${esc(I.city || 'UK')} · founded ${v.founded} · ${v.staff} staff · ${esc(v.stage)}</p></div></div>
    <div class="susec"><h3>The niche</h3><dl class="sudl">
      ${kv('What it does', esc(v.what))}${I.who ? kv('Customers', esc(I.who)) : ''}${I.problem ? kv('The problem', esc(I.problem)) : ''}
      ${I.model ? kv('How it makes money', esc(I.model)) : ''}${I.edge ? kv('Its edge', esc(I.edge)) : ''}
      ${I.mkt ? kv('Market size', `About £${I.mkt}bn a year in the UK`) : ''}
      ${kv('Competition', esc(v.comp) + (I.rivals ? ` · ${esc(I.rivals.join(', '))}` : ''))}</dl></div>
    <div class="susec"><h3>Traction</h3>
      <div class="sutrac"><div class="surev"><small class="muted">Monthly revenue, last 6 months</small><b>£${v.rev}k</b><small class="${v.growth >= 0 ? 'up' : 'dn'}">${v.growth >= 0 ? '+' : '−'}${Math.abs(v.growth)}% a month</small><div class="subars">${bars}</div></div>
      <div class="sukpi">${[['Customers', v.cust.toLocaleString('en-GB')], ['Renew each year', v.retn + '%'], ['Cash runway', v.runway + ' months'], ['Annual revenue', '£' + (arr >= 1 ? arr.toFixed(1) + 'm' : Math.round(arr * 1000) + 'k')]].map(([l, x]) => `<div><small>${l}</small><b>${x}</b></div>`).join('')}</div></div></div>
    <div class="susec"><h3>Founders</h3><ul class="sufound">${v.founders.map(([n, role, past]) => `<li><span class="mbadge">${esc(n.split(' ').map(w => w[0]).join(''))}</span><div><b>${esc(n)}</b><small>${esc(role)} · ${esc(past.charAt(0).toUpperCase() + past.slice(1))}</small></div></li>`).join('')}</ul></div>
    <div class="susec"><h3>The deal</h3><dl class="sudl">
      ${kv('Raising', `£${v.raise.toFixed(1)}m at a £${v.val.toFixed(1)}m valuation${mult !== null ? ` (${Math.round(mult)}× annual revenue)` : ''}`)}
      ${kv('Minimum', money0(v.min))}${kv('Existing backers', esc(v.backers.join(', ')))}${I.use ? kv('The money is for', esc(I.use)) : ''}
      ${kv('Round open', `Days ${v.open} to ${v.close}`)}${kv('Paid out at', `${esc(v.milestone)}, day ${v.day}: your stake is revalued`)}</dl></div>
    <div class="susec"><h3>The investment case</h3><div class="sucase">
      <div class="pro"><h4>The case for</h4><ul>${pro.map(x => `<li>${esc(x)}</li>`).join('') || '<li>Nothing stands out yet</li>'}</ul></div>
      <div class="con"><h4>What could go wrong</h4><ul>${con.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>
      <p class="muted small">Built from the facts on this page. How the company is really doing is hidden: investor briefings and gossip in the news give clues.</p></div>`;
}

// A property scheme's investor profile (owner: like the start-ups). The case for and against uses only the
// facts shown; how the build is really going stays hidden (site reports in the news give clues).
function prProfile(v) {
  const I = v.info, d = v.dev, rate = d.k / d.n, rateExp = v.rateW >= 0.9 ? 'High' : v.rateW >= 0.6 ? 'Medium' : 'Low';
  const typeCap = v.type.replace(/^an? /, '').replace(/^./, c => c.toUpperCase());
  const size = I.units[2].startsWith('000') ? `${v.units},000 sq ft` : `${v.units} ${I.units[2]}`;
  const pro = [], con = [];
  if (rate >= 0.8) pro.push(`${d.name} delivered ${d.k} of ${d.n} past projects on time`); else if (rate < 0.65) con.push(`Patchy track record: ${d.k} of ${d.n} past projects on time`);
  if (v.presold >= 50) pro.push(`${v.presold}% already ${I.pre.toLowerCase().replace(' to a university', '')}`); else if (v.presold < 25) con.push(`Only ${v.presold}% ${I.pre.toLowerCase().replace(' to a university', '')}: it depends on finding ${I.pre.startsWith('Pre-sold') ? 'buyers' : 'tenants'} later`);
  (v.fixed ? pro : con).push(v.fixed ? 'Fixed-price building contract: overruns are mostly the builder\'s problem' : 'Cost-plus building contract: rising costs fall on the project');
  if (v.cont >= 8) pro.push(`A ${v.cont}% contingency for unexpected costs`); else if (v.cont <= 4) con.push(`A thin ${v.cont}% contingency for unexpected costs`);
  if (v.ltv <= 60) pro.push(`Low borrowing: the loan is ${v.ltv}% of the value`); else if (v.ltv >= 72) con.push(`High borrowing: the loan is ${v.ltv}% of the value`);
  (v.charge.startsWith('First') ? pro : con).push(v.charge.startsWith('First') ? 'Secured by a first charge: investors are first in line if it goes wrong' : 'Second charge: the bank is repaid first if it goes wrong');
  if (v.risk === 'Low') pro.push(`Low construction risk: ${v.stage.toLowerCase()}`); else if (v.risk === 'High') con.push(`High construction risk: ${v.stage.toLowerCase()}`);
  if (rateExp === 'Low') pro.push('Little affected by interest-rate rises'); else if (rateExp === 'High') con.push('Sensitive to unexpected interest-rate rises');
  con.push(`Your money is locked until day ${v.day}, and you can't sell early`);
  const kv = (l, x) => `<div><dt>${esc(l)}</dt><dd>${x}</dd></div>`;
  const tile = (l, x) => `<div><small>${esc(l)}</small><b>${x}</b></div>`;
  return `<div class="suhero"><span class="mbadge prb">${esc(v.name.split(/[\s,]+/).filter(w => /^[A-Z]/.test(w) && w !== 'The').slice(0, 2).map(w => w[0]).join(''))}</span><div>
      <p class="sutag">${esc(size)} of ${esc(typeCap.toLowerCase())} in ${esc(v.place)}</p>
      <p class="muted small">By ${esc(d.name)} · £${v.gdv.toFixed(1)}m when finished · ${esc(v.stage)}</p></div></div>
    <div class="sukpi prk">${tile('Target return', pct(v.ret, 1))}${tile(I.pre, v.presold + '%')}${tile('Loan-to-value', v.ltv + '%')}${tile('Completes', 'Day ' + v.day)}</div>
    <div class="susec"><h3>The scheme</h3><dl class="sudl">
      ${kv('What it is', `${esc(size)} of ${esc(typeCap.toLowerCase())}, worth about £${v.gdv.toFixed(1)}m when finished`)}
      ${kv('Who it\'s for', esc(I.who))}${kv('How investors get paid back', esc(I.exit))}${kv('What drives demand', esc(I.demand))}
      ${kv('The local market', esc(v.place) + ': ' + esc(v.cityLine))}</dl></div>
    <div class="susec"><h3>The developer</h3><dl class="sudl">
      ${kv('Developer', `${esc(d.name)} · ${d.years} years building`)}${kv('Track record', `Delivered ${d.k} of ${d.n} past projects on time (${Math.round(rate * 100)}%)`)}</dl></div>
    <div class="susec"><h3>The build</h3><dl class="sudl">
      ${kv('Where it\'s up to', esc(v.stage))}${kv('Construction risk', esc(v.risk))}
      ${kv('Building contract', v.fixed ? 'Fixed price: the builder carries most overruns' : 'Cost-plus: the project pays if costs rise')}
      ${kv('Contingency', `${v.cont}% of costs set aside for surprises`)}</dl></div>
    <div class="susec"><h3>The deal</h3><dl class="sudl">
      ${kv('Raising', `£${v.raise.toFixed(1)}m · minimum ${money0(v.min)}`)}${kv('Target return', `${pct(v.ret, 1).replace('+', '')} on your money, paid at completion if it's on time`)}
      ${kv('Loan-to-value', `${v.ltv}%: the share of the finished value that's borrowed`)}${kv('Security', esc(v.charge))}
      ${kv('Interest-rate exposure', `${rateExp}: unexpected rate rises hurt`)}${kv('Round open', `Days ${v.open} to ${v.close}`)}${kv('Completes', `Day ${v.day}`)}</dl></div>
    <div class="susec"><h3>The investment case</h3><div class="sucase">
      <div class="pro"><h4>The case for</h4><ul>${pro.map(x => `<li>${esc(x)}</li>`).join('') || '<li>Nothing stands out yet</li>'}</ul></div>
      <div class="con"><h4>What could go wrong</h4><ul>${con.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>
      <p class="muted small">Built from the facts on this page. How the build is really going is hidden: site reports in the news give clues.</p></div>`;
}

export function ventureSheet(G, id) {
  const W = G.W, P = G.P, v = W.ventures.find(x => x.id === id), st = vStatus(W, v);
  const mine = P.vent.filter(x => x.ref === id), done = P.ventClosed.filter(x => x.ref === id);
  const prop = v.kind === 'property';
  const facts = prop ? [
    fact('Developer', esc(v.dev.name), `Delivered ${v.dev.k} of ${v.dev.n} past projects on time`),
    fact('Project', esc(v.type.charAt(0).toUpperCase() + v.type.slice(1)), esc(v.place)),
    fact('Target return', pct(v.ret, 1), 'Paid at completion if on time'),
    fact('Construction risk', v.risk, v.risk === 'High' ? 'Higher return for more risk' : ''),
    fact('Interest-rate exposure', v.rateW >= 0.9 ? 'High' : v.rateW >= 0.6 ? 'Medium' : 'Low', 'Unexpected rate rises hurt'),
    fact('Raising', `£${v.raise.toFixed(1)}m`, `Minimum ${money0(v.min)}`),
    fact('Funding round', `Days ${v.open} to ${v.close}`),
    fact('Completion', `Day ${v.day}`),
  ] : [];
  const outs = outcomes(v).map(o => `<li><span>${esc(o.label)}</span><b>${Math.round(o.mult(v) * 100)}% back</b></li>`).join('');
  const total = mine.reduce((s, x) => s + x.amt, 0);
  return `${head(esc(v.name), `${prop ? 'Property' : 'Start-up'} · ${st === 'open' ? `round open until day ${v.close}` : st === 'soon' ? `round opens day ${v.open}` : st === 'running' ? `${prop ? 'completes' : 'milestone'} day ${v.day}` : 'finished'}`)}
  <div class="sbody">
    ${v.res ? `<div class="card inset"><h3>Outcome</h3><p><b>${esc(v.res.label)}</b>: investors got ${Math.round(v.res.mult * 100)}% of their money back.</p></div>` : ''}
    ${prop ? (v.info ? prProfile(v) : `<div class="facts">${facts.join('')}</div>`) : suProfile(v)}
    <h3>Possible outcomes</h3><ul class="rows tight">${outs}</ul>
    <p class="muted small" style="margin-top:10px">${prop ? 'Progress reports in the news hint at how the build is going. A late or over-budget project pays less.' : 'Most start-ups disappoint; a few pay several times over. Investor briefings and gossip in the news hint at how it\'s going.'} Your money is locked until day ${v.day} and counts at cost until then.</p>
    ${mine.length || done.length ? `<div class="card inset"><h3>Your investment</h3><ul class="rows">${mine.map(x => `<li><span>Invested day ${x.day}</span><b>${money(x.amt)}</b></li>`).join('')}${done.map(x => `<li><span>${esc(x.res)}</span><b class="${cls(x.pl)}">${signed(x.pl)}</b></li>`).join('')}</ul></div>` : ''}
    ${st === 'open' && !W.done ? `${loanWarnHTML(G)}<div class="trade card inset">
      <label for="amt">Amount (£)</label>
      <input id="amt" type="number" inputmode="decimal" min="${v.min / 100}" step="1" placeholder="${v.min / 100}" data-kind="invest" data-max="${P.cash}">
      <div class="chips">${[0.05, 0.1, 0.25].map(f => `<button class="chip" data-frac="${f}">${Math.round(f * 100)}% of cash</button>`).join('')}</div>
      <p class="pv" id="pv">Available cash ${money(P.cash)}${total ? ` · you've put in ${money(total)}` : ''}</p>
      <button class="btn pri wide" data-act="invest:${v.id}">Invest in ${esc(v.name)}</button>
      <p class="muted small">Undo is available until you advance the day. After that the money is locked until day ${v.day}.</p>
    </div>` : ''}
    <h3>News and progress reports</h3>${newsList(W, relNews(W, [v.id]), 'No reports yet.')}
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

export function eventSheet(G, id, S) {
  const W = G.W, ev = (W.events || []).find(x => x.id === id);
  if (!ev) return `${head('Event not found')}<div class="sbody"></div>`;
  const live = ev.day === W.day && ev.open;
  const when = ev.res != null ? `day ${ev.day}, finished` : live ? 'today, settles at the close' : `day ${ev.day}`;
  const field = ev.runners.map((_, k) => k);
  const sub = ev.sport === 'racing' ? `${ev.about}${live || ev.res != null ? ` Going: ${ev.going.toLowerCase()}.` : ' The going is announced on race morning.'}` : ev.about;
  const tip = { f1: 'Teams often hide their pace in practice. Rain makes races less predictable. A grid penalty costs a driver places at the start.',
    boxing: 'Records show wins, losses and knockouts. Making weight and a smooth training camp matter. Draws are rare.',
    racing: 'Form figures are recent finishing positions, oldest first. Some horses run better on soft or firm ground. Late money for a horse is sometimes informed, sometimes not.' }[ev.sport] || MORE[ev.sport].tip;
  return `${head(esc(ev.title), `${SPORTS[ev.sport]} · ${esc(when)}`)}
  <div class="sbody">
    <p>${esc(sub)}</p>
    <h3>${ev.sport === 'boxing' ? 'The fighters' : ev.sport === 'f1' ? 'The grid' : MORE[ev.sport] ? (MORE[ev.sport].team ? 'The teams' : MORE[ev.sport].type === 'field' ? 'The field' : 'The players') : 'The runners'}</h3>
    <ul class="rows">${field.map(k => `<li><span><b>${esc(runnerOf(W, ev, k).name)}</b><small class="muted">${esc(runnerSub(W, ev, k))}</small></span>${ev.res != null && ev.order ? `<small>${ord(ev.order.indexOf(k) + 1)}</small>` : ''}</li>`).join('')}</ul>
    ${ev.res != null ? `<p><b>Result:</b> ${esc(ev.resTxt)}</p>` : ''}
    <p class="muted small">${esc(tip)}</p>
    ${live ? betBox(G, 'sport', ev, ev.outs, S) : ev.res == null ? '<p class="muted">Betting opens on the morning of the event.</p>' : ''}
    <h3>News</h3>${newsList(W, relNews(W, [ev.id]), 'No news on this yet.')}
  </div>`;
}

function betBox(G, kind, m, labels, S) {
  if (G.W.done) return '';
  const out = S.out != null && S.out < labels.length ? S.out : null;
  const mine = G.P.bets.filter(b => b.ref === m.id);
  return `${loanWarnHTML(G)}<div class="trade card inset">
    <h3>Choose an outcome</h3>
    <div class="odds n${labels.length} pickable${labels.length > 3 ? ' many' : ''}">${labels.map((l, k) => `<button data-out="${k}" aria-pressed="${out === k}"><span>${esc(l)}</span><b>${m.odds[k].toFixed(2)}</b><small>${pctPlain(1 / m.odds[k])} implied</small></button>`).join('')}</div>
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

// A storyline: every story in it, oldest first, the price since it began and the record of the outlets involved.
// Facts only: no estimate of whether it's true (owner's rule).
export function threadSheet(G, tid) {
  const W = G.W, th = threadById(W, tid);
  if (!th) return `${head('Storyline')}<div class="sbody"><p>This storyline isn't available.</p></div>`;
  if (th.team != null) return fThreadSheet(G, th);
  const a = W.A[th.id], items = W.news.filter(n => n.th === tid).sort((x, y) => x.day - y.day);
  const first = items[0];
  const startPx = a.hist[a.hist.length - 1 - (W.day - th.start)] ?? a.px; // close before the storyline began
  const chg = a.px / startPx - 1;
  const state = th.done ? `Ended ${dayLabel(th.steps[th.steps.length - 1].d, W.day).toLowerCase()}: ${{ confirmed: 'confirmed', denied: 'denied', fizzled: 'fizzled out' }[th.end]}` : `Developing · day ${W.day - th.start + 1}`;
  const rec = Object.fromEntries(outletRecord(W).map(x => [x.o.id, x]));
  const outs = [...new Set(th.steps.map(s => s.out).filter(Boolean))];
  return `${head(esc(first.head), `Storyline · ${esc(state)}`)}
  <div class="sbody">
    <p><button class="tag" data-open="asset:${esc(a.id)}">${esc(a.name)}</button> ${esc(price(a.px))} · <span class="${cls(chg)}">${pct(chg)}</span> since the storyline began</p>
    <h3>The story so far</h3>
    <ol class="thline">${items.map(n => `<li class="${n.stage}"><time>${esc(dayLabel(n.day, W.day))}</time><b>${esc(n.head)}</b><span>${esc(n.desc)}</span></li>`).join('')}
      ${th.done ? '' : '<li class="next"><time>Next</time><span>More reports may follow. Storylines end confirmed, denied or fizzled out, usually within 2 to 6 days.</span></li>'}</ol>
    <h3>The outlets in this storyline</h3>
    <ul class="howl">${outs.map(o => { const x = rec[o]; return `<li><b>${esc(x.o.name)}</b> (${esc(x.o.kind.toLowerCase())}): opened ${x.opened}, ${x.conf} confirmed, ${x.deny} denied, ${x.fizz} fizzled${x.fu ? `; follow-ups ${x.fuRight} of ${x.fu} pointed the way it ended` : ''}.</li>`; }).join('')}</ul>
    <p class="muted small">Reading it is up to you: how much of the claim is already in the price isn't shown.</p>
  </div>`;
}

// A football storyline: the claim, the follow-ups and, after the match, the team sheet. Facts only.
function fThreadSheet(G, th) {
  const W = G.W, items = W.news.filter(n => n.th === th.tid).sort((x, y) => x.day - y.day || (x.id < y.id ? -1 : 1));
  const T = W.teams[th.team], O = W.teams[th.opp];
  const state = th.done ? `Ended ${dayLabel(th.steps[th.steps.length - 1].d, W.day).toLowerCase()}: ${th.end === 'confirmed' ? 'he missed the match' : 'he played'}` : `Developing · day ${W.day - th.start + 1}`;
  const rec = Object.fromEntries(fOutletRecord(W).map(x => [x.o.id, x]));
  const outs = [...new Set(th.steps.map(s => s.out).filter(Boolean))];
  const link = relLink(W, th.mid);
  return `${head(esc(items[0].head), `Storyline · ${esc(state)}`)}
  <div class="sbody">
    <p>${esc(T.name)} v ${esc(O.name)}${th.D === W.day ? ' · today' : th.D > W.day ? ` · ${esc(dayLabel(th.D, W.day).toLowerCase())}` : ''} ${link}</p>
    <h3>The story so far</h3>
    <ol class="thline">${items.map(n => `<li class="${n.stage}"><time>${esc(dayLabel(n.day, W.day))}</time><b>${esc(n.head)}</b><span>${esc(n.desc)}</span></li>`).join('')}
      ${th.done ? '' : `<li class="next"><time>Next</time><span>More reports may follow before the match. The team sheet, the morning after, shows whether he played.</span></li>`}</ol>
    <h3>The outlets in this storyline</h3>
    <ul class="howl">${outs.map(o => { const x = rec[o]; return `<li><b>${esc(x.o.name)}</b> (${esc(x.o.kind.toLowerCase())}): ${x.opened} ${x.opened === 1 ? 'claim' : 'claims'}: he missed the match in ${x.conf}, played in ${x.deny}${x.fu ? `; follow-ups ${x.fuRight} of ${x.fu} pointed the right way` : ''}.</li>`; }).join('')}</ul>
    <p class="muted small">Reading it is up to you: how much of it the odds already allow for isn't shown.</p>
  </div>`;
}

// The loan: borrow up to £10,000 or repay any amount (owner). Facts only: the rate, the cost and the warning line.
export function loanSheet(G, S) {
  const W = G.W, P = G.P, L = loan(G);
  const side = S.side === 'repay' && L.debt ? 'repay' : 'borrow';
  const max = side === 'borrow' ? L.room : Math.min(L.debt, P.cash);
  const chips = side === 'borrow'
    ? [100000, 250000, 500000].map(x => `<button class="chip" data-amt="${x / 100}" ${L.room < x ? 'disabled' : ''}>£${(x / 100).toLocaleString('en-GB')}</button>`).join('') + '<button class="chip" data-frac="1">Max</button>'
    : [0.25, 0.5].map(f => `<button class="chip" data-frac="${f}">${f * 100}%</button>`).join('') + '<button class="chip" data-frac="1">All you can</button>';
  return `${head('Loan', `Up to ${money(LOAN.max)} · interest ${(L.rate * 100).toFixed(2)}% a day`)}
  <div class="sbody">
    <ul class="rows">
      <li><span>You owe</span><b>${money(L.debt)}</b></li>
      <li><span>Interest so far</span><b>${money(L.paid)}</b></li>
      <li><span>Today's rate</span><b>${(L.rate * 100).toFixed(3)}% a day</b></li>
      <li><span>You owe against what you could sell</span><b class="${L.warn ? 'dn' : ''}">${L.debt ? pctPlain(L.ratio, 0) : '–'} <small class="muted">limit ${Math.round(LOAN.warn * 100)}%</small></b></li></ul>
    ${W.done ? '' : `<div class="trade card inset">
      <div class="seg sm"><button data-side="borrow" aria-pressed="${side === 'borrow'}">Borrow</button><button data-side="repay" aria-pressed="${side === 'repay'}" ${L.debt ? '' : 'disabled'}>Repay</button></div>
      <label for="amt">Amount (£)</label>
      <input id="amt" type="number" inputmode="decimal" min="1" step="1" placeholder="0" data-kind="${side}" data-max="${max}" data-rate="${L.rate}" data-debt="${L.debt}">
      <div class="chips qamt">${chips}</div>
      <p class="pv" id="pv">${side === 'borrow' ? `You can borrow ${money(L.room)} more` : `You owe ${money(L.debt)} · cash ${money(P.cash)}`}</p>
      <button class="btn pri wide" data-act="${side}:me">${side === 'borrow' ? 'Borrow' : 'Repay'}</button>
      <p class="muted small">${side === 'borrow' ? 'The money goes into your cash. Interest is added to what you owe every night at the close, at that day\'s rate (it moves with the base rate). Anything still owed at the end comes off your final net worth.' : 'Repay from cash, any amount, any day. There\'s no fee for repaying early. Undo works until you advance the day.'}</p>
    </div>`}
  </div>`;
}
