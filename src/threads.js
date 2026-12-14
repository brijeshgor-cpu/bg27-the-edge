// Storylines, outlets and weekly themes (the news engine upgrade, owner GW "build all").
// - A storyline opens with a claim from a named outlet, gets follow-ups over 2 to 6 days and ends confirmed,
//   denied or fizzled out. Whether it's true is drawn when it opens, from the outlet's hidden reliability and
//   the company's hidden health, so careful readers have a real but modest edge.
// - Outlets have a reliability and a slant fixed for the game and hidden; their record builds up publicly as
//   storylines end.
// - The price follows the market's belief, which trusts outlets at their type's usual rate and under-reacts to
//   follow-ups. The ending moves it the rest of the way; a confirmation keeps drifting for 2 more days.
// - Each week has a theme that tilts which stories appear (more stories about its sectors).
// Nothing here labels a story good or bad (owner's rule): endings are stated as facts.
import { rng, normal, pick } from './rng.js';
import { SOURCES } from './data.js';
import { capBn } from './stocks.js';

export const OUTLETS = [
  { id: 'ledger', name: 'The Daily Ledger', kind: 'Financial daily', src: 'analyst', rel: 0.76, areas: ['co', 'coin', 'com'] },
  { id: 'north', name: 'Northgate Research', kind: 'Broker', src: 'analyst', rel: 0.64, areas: ['co', 'com'] },
  { id: 'trade', name: 'Sector Insider', kind: 'Trade journal', src: 'analyst', rel: 0.7, areas: ['co', 'com'] },
  { id: 'wire', name: 'City Wire', kind: 'Newswire', src: 'rumour', rel: 0.62, areas: ['co', 'coin', 'com'] },
  { id: 'chat', name: 'Market Chatter', kind: 'Gossip site', src: 'rumour', rel: 0.4, areas: ['co', 'coin'] },
  { id: 'chain', name: 'Chainside', kind: 'Crypto blog', src: 'rumour', rel: 0.44, areas: ['coin'] },
];

export const THEMES = [
  { id: 'ai', label: 'AI boom', desc: 'AI is the talk of the markets: expect more stories about AI and technology companies.', sectors: ['AI', 'Technology'], tilt: 0.12 },
  { id: 'rates', label: 'Rate worries', desc: 'Borrowing costs dominate the conversation: more stories about banks and housebuilders.', sectors: ['Banking', 'Property'], tilt: -0.08 },
  { id: 'shop', label: 'Shoppers in focus', desc: 'Household spending is the big question: more stories about retailers and travel firms.', sectors: ['Retail', 'Travel'], tilt: -0.08 },
  { id: 'green', label: 'Green push', desc: 'Clean energy and electric cars lead the agenda: more stories about renewables, carmakers and battery metals.', sectors: ['Renewables', 'Automotive'], com: ['LITH', 'NICK', 'COPPER'], tilt: 0.1 },
  { id: 'supply', label: 'Supply squeeze', desc: 'Supply chains are under strain: more stories about energy, metals and crops.', sectors: ['Energy'], com: ['OIL', 'GAS', 'COPPER', 'ALUM', 'WHEAT', 'COFFEE', 'COCOA'], tilt: 0.08 },
  { id: 'crypto', label: 'Crypto fever', desc: 'Crypto is everywhere this week: more stories about coins and exchanges.', coins: true, tilt: 0.1 },
  { id: 'health', label: 'Healthcare week', desc: 'Medical conferences fill the diary: more stories about healthcare companies.', sectors: ['Healthcare'], tilt: 0.04 },
];

// Storyline kinds. d: direction of the claim. sz: [min, extra] move if true. sp: weight on same-sector peers
// (positive moves them the same way). Each stage has phrasings; {n} is the company or coin.
const CO = [
  { k: 'takeover', d: 1, sz: [0.1, 0.08], sp: 0.2,
    open: [['Takeover interest reported in {n}', 'A larger rival is said to be weighing an approach at about a {prem}% premium.'], ['{n} attracts bid interest', 'Private equity firms are said to be circling, with talk of a {prem}% premium.']],
    yes: [['Bidder said to have hired advisers for a {n} approach', 'Banks are reported to be lining up the financing.'], ['{n} board said to be open to talks', 'Directors would consider a fair offer, people close to the company say.']],
    no: [['{n} said to have rebuffed an early approach', 'The board sees no reason to sell, sources say.'], ['Bidder cools on {n}', 'The price is said to be a sticking point.']],
    conf: [['{n} agrees a takeover at a {prem}% premium', 'The board recommends the offer to shareholders.']],
    deny: [['{n} says it has received no approach', 'The company calls the reports speculation.']],
    fizz: [['No bid emerges for {n}', 'Talk of an approach has gone quiet.']] },
  { k: 'partner', d: 1, sz: [0.04, 0.05], sp: -0.1,
    open: [['{n} said to be close to a partnership deal', 'Talks with a {client} over a deal worth about {deal} are described as advanced.'], ['{n} in talks over a major tie-up', 'A deal with a {client}, worth about {deal}, could be signed within days.']],
    yes: [['{n} partnership talks enter final stage', 'Lawyers are said to be drafting the contract.'], ['{n} deal said to be bigger than first thought', 'The agreement would run for {years} years, sources say.']],
    no: [['Hitch in {n} partnership talks', 'The two sides are said to disagree on terms.'], ['{n} partner said to be talking to rivals too', 'Other suppliers are in the running.']],
    conf: [['{n} signs a {deal} partnership with a {client}', 'The agreement runs for {years} years.']],
    deny: [['{n} says no partnership is in place', 'The company says talks never reached that stage.']],
    fizz: [['Silence over {n} partnership talks', 'Neither side has commented for a week.']] },
  { k: 'share', d: 1, sz: [0.03, 0.04], sp: -0.15,
    open: [['Analysts see {n} gaining market share', 'Checks with {region} distributors point to sales running {fc}% ahead of forecasts.'], ['{n} said to be winning customers from rivals', 'Industry surveys point to orders {fc}% above forecasts.']],
    yes: [['Second survey backs {n} sales strength', 'Order books are said to be the fullest in years.'], ['{n} hiring to meet demand, recruiters say', 'Job adverts have doubled in a month.']],
    no: [['Doubts over {n} sales claims', 'Some distributors report normal orders.'], ['Price cuts behind {n} sales, analysts say', 'Margins may be under pressure.']],
    conf: [['{n} confirms trading ahead of plan', 'An unscheduled update cites strong orders.']],
    deny: [['{n} says trading is in line with plan', 'Sales are neither ahead nor behind, the company says.']],
    fizz: [['{n} market share debate unresolved', 'Analysts remain split.']] },
  { k: 'expand', d: 1, sz: [0.03, 0.04], sp: 0,
    open: [['{n} said to be planning a big expansion in {region}', 'New sites worth about {deal} are reportedly being scouted.']],
    yes: [['{n} said to have secured sites for its expansion', 'Planning applications have been spotted.']],
    no: [['{n} expansion said to be on hold', 'Costs are higher than expected, sources say.']],
    conf: [['{n} announces a {deal} expansion into {region}', 'The plan is backed by existing cash.']],
    deny: [['{n} rules out a {region} expansion for now', 'The company says it is focused on existing markets.']],
    fizz: [['Little sign of {n} expansion plans', 'No sites have been confirmed.']] },
  { k: 'ceo', d: -1, sz: [0.04, 0.05], sp: 0,
    open: [['{n} chief executive said to be preparing to leave', 'Board tensions are reported.'], ['Boardroom split reported at {n}', 'Directors are said to disagree on strategy.']],
    yes: [['Headhunters said to be sounding out {n} successors', 'A search firm has been hired, sources say.'], ['{n} chair said to have lost confidence in the boss', 'Investors have been told to expect changes.']],
    no: [['{n} boss tells staff nothing has changed', 'An internal message dismisses the reports.'], ['Major investors back {n} chief executive', 'Two top shareholders voice support.']],
    conf: [['{n} chief executive to step down', 'An interim leader takes over while a search runs.']],
    deny: [['{n} says its chief executive is staying', 'The board gives its full support.']],
    fizz: [['{n} leadership talk dies down', 'No changes have been announced.']] },
  { k: 'delay', d: -1, sz: [0.04, 0.05], sp: 0.1,
    open: [['Reports of delays at {n}', 'Customers are said to be waiting {days} weeks longer for deliveries.'], ['{n} said to be struggling with supply problems', 'A key supplier in {region} is reported to be behind.']],
    yes: [['More {n} customers report delays', 'Complaints are rising on industry forums.'], ['{n} said to be paying for faster shipping', 'Costs are rising to clear the backlog.']],
    no: [['{n} suppliers say deliveries are normal', 'Shipping data shows no backlog.'], ['Analysts play down {n} delay reports', 'Stock levels look healthy.']],
    conf: [['{n} confirms delivery delays of up to {days} weeks', 'It expects the backlog to hit this quarter\'s sales.']],
    deny: [['{n} says deliveries are on schedule', 'The company says reports of delays are wrong.']],
    fizz: [['{n} delay reports fade', 'Customers report fewer problems.']] },
  { k: 'lose', d: -1, sz: [0.05, 0.05], sp: -0.1,
    open: [['{n} said to be at risk of losing its biggest customer', 'A {client}, about {sales}% of its sales, is reported to be reviewing its suppliers.']],
    yes: [['{n} customer said to have invited rival bids', 'Several competitors have been asked to pitch.']],
    no: [['{n} customer said to be happy with the relationship', 'The contract review is routine, sources say.']],
    conf: [['{n} loses a contract worth {sales}% of its sales', 'The customer moves to a rival when the deal ends.']],
    deny: [['{n} renews its biggest contract', 'The deal runs for {years} more years.']],
    fizz: [['No decision on {n} contract review', 'The customer has not announced a supplier.']] },
  { k: 'probe', d: -1, sz: [0.05, 0.06], sp: 0.15,
    open: [['Questions raised over {n} accounts', 'An investor letter asks how {deal} of sales were booked.'], ['{n} said to face a regulator review', 'Officials are reported to be looking at its sales practices.']],
    yes: [['Auditor said to be reviewing {n} figures', 'Extra checks are reported on last year\'s sales.'], ['Former {n} staff back the accounting questions', 'They describe pressure to book sales early.']],
    no: [['{n} auditor stands by the accounts', 'The firm says its review found nothing wrong.'], ['Investor behind {n} letter is betting against it', 'The fund stands to profit if the shares fall.']],
    conf: [['Regulator opens an inquiry into {n}', 'The review covers how sales were booked.']],
    deny: [['{n} cleared after accounts review', 'An independent check found no problems.']],
    fizz: [['{n} accounts row goes quiet', 'No further questions have been raised.']] },
];
const COIN = [
  { k: 'list', d: 1, sz: [0.08, 0.1], sp: 0,
    open: [['{n} to be listed on a major exchange', 'The listing would open it to many more buyers.']],
    yes: [['Exchange said to be testing {n} deposits', 'Wallet addresses linked to the exchange have appeared.']],
    no: [['Exchange says it has no plans to list {n}', 'A spokesperson calls the reports premature.']],
    conf: [['Major exchange lists {n}', 'Trading opens this week.']],
    deny: [['Exchange rules out listing {n}', 'It cites concerns about the coin\'s liquidity.']],
    fizz: [['No listing yet for {n}', 'The exchange has not commented further.']] },
  { k: 'whale', d: 1, sz: [0.06, 0.08], sp: 0.15,
    open: [['Large investors said to be buying {n}', 'Trading desks report heavy demand.']],
    yes: [['Fund filings show new {n} holdings', 'At least two funds have added the coin.']],
    no: [['{n} buying said to be one trader', 'Desks now describe the demand as a single account.']],
    conf: [['Investment firm launches a {n} fund', 'It has raised money from pension funds.']],
    deny: [['{n} buying turns out to be an exchange moving funds', 'The transfers were internal, the exchange says.']],
    fizz: [['{n} buying interest cools', 'Volumes are back to normal.']] },
  { k: 'hack', d: -1, sz: [0.08, 0.1], sp: 0.3,
    open: [['Exchange holding {n} said to be hacked', 'Some customer funds are said to be affected.']],
    yes: [['Withdrawals of {n} paused at the exchange', 'Customers report they cannot move funds.']],
    no: [['Exchange says {n} funds are safe', 'It blames a display error for the panic.']],
    conf: [['Exchange confirms {n} theft', 'Stolen coins are being sold on other exchanges.']],
    deny: [['No {n} funds were lost, audit finds', 'The exchange publishes proof of its reserves.']],
    fizz: [['{n} hack reports go quiet', 'No losses have been confirmed.']] },
  { k: 'dump', d: -1, sz: [0.06, 0.08], sp: 0,
    open: [['Early backers said to be selling {n}', 'Large transfers to exchanges have been spotted.']],
    yes: [['More large {n} transfers to exchanges', 'Wallets linked to the founders are moving coins.']],
    no: [['{n} founders say they are not selling', 'The transfers were to a new custody provider.']],
    conf: [['{n} founders confirm they sold part of their stake', 'They say the money will fund development.']],
    deny: [['{n} wallets show coins still held', 'The coins have moved back to cold storage.']],
    fizz: [['{n} selling worries fade', 'No more large transfers are seen.']] },
];
const FILL = {
  client: ['major retailer', 'government agency', 'European rival', 'large carmaker', 'global bank', 'US tech giant', 'hospital group'],
  region: ['the US', 'Europe', 'Asia', 'the Middle East', 'Scandinavia', 'Germany', 'Japan'],
  years: ['three', 'four', 'five', 'seven'],
};
// Figures that match the size of a story (owner): m is the move the story would cause if true. Each figure is m times a
// fixed factor, with about ±25% noise, worked out against the company's market value or share price. A figure tells you
// roughly how big a story is, never whether it's true (test/sim.mjs checks both). Drawn from their own random stream, so
// adding them changed no prices or outcomes. Shares only: other assets get no figures.
export const FIG_KEYS = 'deal|dealp|fine|finep|buy|buyp|mkt|mktp|tgt|tgtp|guid|fc|sales|prem|days';
export function sizeFigs(seed, key, a, m) {
  if (!a || a.kind !== 'share') return {};
  const r = rng(seed, 'fig:' + key), e = () => Math.exp(0.25 * normal(r)), am = Math.abs(m), cap = capBn(a) * 1e9;
  const money = x => x >= 1e9 ? `£${(x / 1e9).toFixed(1)}bn` : x >= 1e8 ? `£${Math.round(x / 1e7) * 10}m` : `£${Math.max(1, Math.round(x / 1e6))}m`;
  const pc = x => String(Math.max(1, Math.round(x * 100)));
  const deal = 3 * am * cap * e(), fine = am * cap * e(), buy = 1.2 * am * cap * e(), mkt = 2 * am * cap * e(), t = 2.5 * am * e();
  return {
    deal: money(deal), dealp: pc(deal / cap), fine: money(fine), finep: pc(fine / cap), buy: money(buy), buyp: pc(buy / cap),
    mkt: money(mkt), mktp: pc(mkt / cap), tgt: '£' + (a.px * (1 + Math.sign(m) * t)).toFixed(2), tgtp: pc(t),
    guid: pc(2.5 * am * e()), fc: pc(1.5 * am * e()), sales: pc(3 * am * e()), prem: pc(am * e()), days: String(Math.max(2, Math.round(60 * am * e()))),
  };
}
const fill = (r, s, name) => s.replace(/\{n\}/g, name).replace(/\{(client|region|years)\}/g, (_, k) => pick(r, FILL[k]));
// Phrasings stay the same within one storyline (a client named in the opener is the one in the ending).
const FIG_RE = new RegExp(`\\{(client|region|years|${FIG_KEYS})\\}`, 'g');
const fillT = (th, s, name) => s.replace(/\{n\}/g, name).replace(FIG_RE, (_, k) => th.fill[k]);

export const P_SUP = { real: 0.82, fake: 0.25 }; // chance a follow-up supports the claim
export const LR = { sup: Math.log(P_SUP.real / P_SUP.fake), doubt: Math.log((1 - P_SUP.real) / (1 - P_SUP.fake)) };
const MKT_W = 0.25; // the market takes a quarter of the weight of each follow-up
const lg = p => Math.log(p / (1 - p)), sg = x => 1 / (1 + Math.exp(-x));

// Per-game outlets: reliability within ±0.12 of the usual, and one slant (too keen on one area's good news).
export function initOutlets(W) {
  const r = rng(W.seed, 'outlets');
  const areas = [...new Set(W.cos.map(c => c.sector)), 'Crypto'];
  W.outlets = OUTLETS.map(o => ({ ...o, rel: Math.max(0.28, Math.min(0.9, o.rel + 0.15 * Math.max(-1.5, Math.min(1.5, normal(r))))), slant: pick(r, areas) }));
  W.threads = [];
  W.drift = [];
}
export const outletOf = (W, id) => W.outlets.find(o => o.id === id) || (W.fOutlets || []).find(o => o.id === id);

// A theme for each week (days 1-7, 8-14, ...), never the same two weeks running.
export function themeFor(W, d) {
  const wk = Math.floor((d - 1) / 7);
  W.themes = W.themes || [];
  while (W.themes.length <= wk) {
    const r = rng(W.seed, 'theme:' + W.themes.length);
    let t; do t = pick(r, THEMES); while (W.themes.length && t.id === W.themes[W.themes.length - 1]);
    W.themes.push(t.id);
  }
  return THEMES.find(t => t.id === W.themes[wk]);
}
export const inTheme = (T, a) => !!T && (a.kind === 'crypto' ? !!T.coins : a.kind === 'commodity' ? (T.com || []).includes(a.id) : (T.sectors || []).includes(a.sector));

// Hidden health for a share or coin, roughly -2..2: drift, value gap and (shares) the next results' hidden state.
export function health(W, a) {
  if (a.kind === 'crypto') return Math.max(-2, Math.min(2, a.mu / 0.003 + 3 * (a.confBase - a.conf)));
  let z = a.mu / 0.0016 + 8 * (a.lnV - Math.log(a.px));
  const L = W.lat && W.lat['earn:' + a.id];
  if (L && L.day >= W.day && L.day - W.day <= 7) z += 0.5 * L.Q;
  return Math.max(-2, Math.min(2, z));
}

// Outlets that write about an area, weighted so gossip sites are a bit rarer than the rest.
function pickOutlet(r, W, area) {
  const xs = W.outlets.filter(o => o.areas.includes(area));
  return pick(r, xs);
}

// Records each price change a storyline causes: part at the open, part at the close, any drift on later closes.
function move(W, flow, targets, delta, split, driftDays = []) {
  for (const t of targets) {
    const x = delta * t.w;
    flow.gap[t.id] = (flow.gap[t.id] || 0) + split[0] * x;
    flow.close[t.id] = (flow.close[t.id] || 0) + split[1] * x;
    driftDays.forEach((f, i) => W.drift.push({ id: t.id, x: f * x, day: W.day + 1 + i }));
  }
}

// Morning: today's step for every open storyline, then new ones. Returns news items and the price flow.
export function stepThreads(W, item) {
  const d = W.day, r = rng(W.seed, 'th:' + d), news = [], flow = { gap: {}, close: {} };
  const T = themeFor(W, d);
  for (const th of W.threads) {
    if (th.done || d <= th.start) continue;
    const a = W.A[th.id], name = a.name, kind = th.area === 'coin' ? COIN.find(k => k.k === th.k) : CO.find(k => k.k === th.k);
    const tg = targetsOf(W, th);
    if (d === th.endDay || d === W.days) {
      th.end = th.real ? 'confirmed' : r() < 0.6 ? 'denied' : 'fizzled';
      th.done = true;
      const line = pick(r, kind[{ confirmed: 'conf', denied: 'deny', fizzled: 'fizz' }[th.end]]);
      const it = item(W, { type: th.area === 'coin' ? 'crypto' : 'company', head: fillT(th, line[0], name), desc: fillT(th, line[1], name), src: th.end === 'fizzled' ? th.src : 'confirmed', out: th.end === 'fizzled' ? th.out : null, rel: relOf(W, th, tg), th: th.tid, stage: 'end', end: th.end, dir: th.dir });
      news.push(it);
      th.steps.push({ d, end: th.end, n: it.id });
      const goal = th.end === 'confirmed' ? 1 : 0, delta = (goal - th.lvl) * th.m * th.dir;
      if (th.end === 'confirmed') move(W, flow, tg, delta, [0.5, 0.2], [0.18, 0.12]);
      else if (th.end === 'denied') move(W, flow, tg, delta, [0.8, 0.2]);
      else move(W, flow, tg, delta, [0.3, 0.4], [0.3]);
      th.lvl = goal;
      if (th.end === 'confirmed') for (const t of tg) { const x = W.A[t.id]; if (x.kind === 'share') x.lnV += th.m * th.dir * t.w; if (x.kind === 'crypto') x.conf = Math.min(0.98, Math.max(0.02, x.conf + 0.6 * th.m * th.dir * t.w)); }
      continue;
    }
    if (r() < 0.65) {
      const sup = r() < (th.real ? P_SUP.real : P_SUP.fake);
      const o = pickOutlet(r, W, th.area);
      const line = pick(r, kind[sup ? 'yes' : 'no']);
      const it = item(W, { type: th.area === 'coin' ? 'crypto' : 'company', head: fillT(th, line[0], name), desc: fillT(th, line[1], name), src: o.src, out: o.id, rel: [th.id], th: th.tid, stage: 'dev', dir: sup ? th.dir : -th.dir });
      news.push(it);
      th.steps.push({ d, sup, out: o.id, n: it.id });
      th.lo += MKT_W * (sup ? LR.sup : LR.doubt);
      th.li += sup ? LR.sup : LR.doubt;
      const goal = sg(th.lo), delta = (goal - th.lvl) * th.m * th.dir;
      move(W, flow, [{ id: th.id, w: 1 }], delta, [0.6, 0.4]);
      th.lvl = goal;
    }
  }
  // new storylines: up to two a morning
  const n = (r() < 0.6 ? 1 : 0) + (r() < 0.22 ? 1 : 0);
  for (let i = 0; i < n && d < W.days; i++) {
    const coin = r() < (T.coins ? 0.45 : 0.25);
    const pool = (coin ? W.coins : W.cos).filter(a => !W.threads.some(t => !t.done && t.id === a.id));
    if (!pool.length) continue;
    const wts = pool.map(a => (inTheme(T, a) ? 2.5 : 1));
    let x = r() * wts.reduce((s, v) => s + v, 0), a = pool[0];
    for (let j = 0; j < pool.length; j++) { x -= wts[j]; if (x <= 0) { a = pool[j]; break; } }
    const z = health(W, a);
    const pUp = Math.max(0.15, Math.min(0.85, 0.5 + 0.18 * Math.tanh(z) + (inTheme(T, a) ? T.tilt : 0)));
    const dir = r() < pUp ? 1 : -1;
    const kinds = (coin ? COIN : CO).filter(k => k.d === dir);
    const kind = pick(r, kinds);
    const area = coin ? 'coin' : 'co';
    const o = pickOutlet(r, W, area);
    const slant = dir > 0 && o.slant === (coin ? 'Crypto' : a.sector) ? 0.2 : 0;
    const pReal = Math.max(0.08, Math.min(0.95, o.rel - slant + 0.12 * Math.tanh(z * dir)));
    const len = Math.min(2 + Math.floor(r() * 5), W.days - d);
    const th = {
      tid: `t${d}-${i}`, k: kind.k, area, id: a.id, dir, out: o.id, src: o.src, start: d, endDay: d + len,
      m: kind.sz[0] + kind.sz[1] * r(), sp: kind.sp, real: r() < pReal, pReal,
      lo: lg(SOURCES[o.src].rel), li: lg(pReal), lvl: 0, steps: [], done: false,
      fill: { client: pick(r, FILL.client), region: pick(r, FILL.region), years: pick(r, FILL.years) },
    };
    Object.assign(th.fill, sizeFigs(W.seed, th.tid, a, th.m * dir));
    W.threads.push(th);
    const line = pick(r, kind.open);
    const it = item(W, { type: coin ? 'crypto' : 'company', head: fillT(th, line[0], a.name), desc: fillT(th, line[1], a.name), src: o.src, out: o.id, rel: [a.id], th: th.tid, stage: 'new', dir });
    news.push(it);
    th.steps.push({ d, open: true, out: o.id, n: it.id });
    const goal = sg(th.lo);
    move(W, flow, [{ id: a.id, w: 1 }], goal * th.m * dir, [0.6, 0.4]);
    th.lvl = goal;
  }
  return { news, flow };
}

// Same-sector peers (or every other coin) feel part of the ending.
function targetsOf(W, th) {
  const a = W.A[th.id], t = [{ id: th.id, w: 1 }];
  if (!th.sp) return t;
  const peers = th.area === 'coin' ? W.coins.filter(c => c.id !== a.id) : W.cos.filter(c => c.id !== a.id && c.sector === a.sector);
  return t.concat(peers.map(p => ({ id: p.id, w: th.sp })));
}
const relOf = (W, th, tg) => tg.filter(t => t.w === 1 || Math.abs(t.w) >= 0.15).map(t => t.id);

// Price changes due today from earlier storylines (drift after a confirmation, a fizzle fading out).
export function driftToday(W) {
  const out = {};
  for (const x of W.drift || []) if (x.day === W.day) out[x.id] = (out[x.id] || 0) + x.x;
  return out;
}

// The public record of each outlet: storylines it opened and how they ended, and how its follow-ups pointed.
export function outletRecord(W) {
  const rec = Object.fromEntries(W.outlets.map(o => [o.id, { o, opened: 0, conf: 0, deny: 0, fizz: 0, open: 0, fu: 0, fuRight: 0 }]));
  for (const th of W.threads) {
    const R = rec[th.out];
    R.opened++;
    if (!th.done) R.open++;
    else R[{ confirmed: 'conf', denied: 'deny', fizzled: 'fizz' }[th.end]]++;
    for (const s of th.steps) if (s.sup != null && th.done) { const x = rec[s.out]; x.fu++; if (s.sup === (th.end === 'confirmed')) x.fuRight++; }
  }
  return Object.values(rec);
}

export const threadById = (W, tid) => W.threads.find(t => t.tid === tid) || (W.fthreads || []).find(t => t.tid === tid);

// What the information so far says about an open storyline, for scoring decisions: the outlet's true
// reliability and every follow-up at full weight (not whether it turns out true).
export const pInfo = th => sg(th.li);
// What the market prices in (a fraction of the claimed move).
export const pMarket = th => th.lvl;

// Earnings: as readings come in, the price moves ahead of the result (70% of each change in the expected
// surprise), so on the day the price moves on the surprise against what was expected.
export const PRICED_AHEAD = 0.7;
