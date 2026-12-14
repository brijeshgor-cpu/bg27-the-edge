// News and intelligence. Every item comes from the world: a confirmed fact, a noisy reading of the hidden
// state, or a claim that is true with its source's known reliability. Items are never labelled good or bad:
// the player judges them from the wording and the source (owner's rule). dir and the other tags are for tests.
import { rng, normal, pick, shuffle } from './rng.js';
import { SOURCES } from './data.js';
import { themeFor, inTheme, health, sizeFigs, FIG_KEYS } from './threads.js';

// One-day company news: announcements (confirmed) and broker notes (analyst, from a named outlet). Rumours run
// as storylines (threads.js). sp: weight on same-sector peers. Phrasings vary; {client} {region} {years} fill in.
const UP = [
  { h: ['{n} wins a {deal} supply contract', '{n} lands a {years}-year, {deal} contract with a {client}'], d: ['The deal is worth about {dealp}% of {n}\'s market value.', 'It is one of the largest in the company\'s history, about {dealp}% of its market value.'], src: 'confirmed', sp: -0.15 },
  { h: ['Broker upgrades {n}, with a target of {tgt}', '{n} raised to buy, target {tgt}'], d: ['The target is {tgtp}% above yesterday\'s close. The broker points to stronger demand than the market expects.', 'The target is {tgtp}% above yesterday\'s close. The broker sees margins improving next year.'], src: 'analyst', sp: 0 },
  { h: ['{n} raises its profit guidance by {guid}%', '{n} says profits will beat its own forecast by {guid}%'], d: ['Demand from {region} is stronger than planned.', 'Cost savings are coming through faster than expected.'], src: 'confirmed', sp: 0.1 },
  { h: ['Analysts lift {n} sales forecasts by {fc}%', 'Analysts see {fc}% upside to {n} sales'], d: ['Channel checks in {region} point to rising sales.', 'A survey of customers points to more orders.'], src: 'analyst', sp: 0 },
  { h: ['{n} wins approval to sell in {region}', '{n} gets the green light for a new product'], d: ['Sales can start next quarter, in a market worth {mkt} a year: about {mktp}% of {n}\'s market value.', 'The approval came earlier than planned. The market is worth {mkt} a year, about {mktp}% of {n}\'s market value.'], src: 'confirmed', sp: 0 },
  { h: ['{n} announces a {buy} share buyback'], d: ['That is about {buyp}% of its shares, bought with surplus cash.'], src: 'confirmed', sp: 0 },
];
const DOWN = [
  { h: ['{n} warns profits will fall {guid}% short', '{n} cuts its profit forecast by {guid}%'], d: ['The company blames weaker orders and rising costs.', 'Demand in {region} has slowed.'], src: 'confirmed', sp: 0.2 },
  { h: ['Regulator fines {n} {fine}', '{n} fined {fine} over past sales practices'], d: ['The fine is about {finep}% of {n}\'s market value. It relates to products sold in earlier years.', 'The fine is about {finep}% of {n}\'s market value. The company says it has changed its processes.'], src: 'confirmed', sp: 0.1 },
  { h: ['Broker downgrades {n}, with a target of {tgt}', '{n} cut to sell, target {tgt}'], d: ['The target is {tgtp}% below yesterday\'s close. The broker sees margins under pressure.', 'The target is {tgtp}% below yesterday\'s close. The broker thinks the shares look expensive.'], src: 'analyst', sp: 0 },
  { h: ['{n} recalls a product line', '{n} pulls a product from shelves'], d: ['The recall is expected to cost about {fine}, {finep}% of its market value.', 'A fault was found in a batch made in {region}. Costs are put at {fine}, {finep}% of its market value.'], src: 'confirmed', sp: 0 },
  { h: ['Analysts cut {n} forecasts by {fc}%', 'Analysts turn cautious on {n}, trimming forecasts {fc}%'], d: ['A {client} is said to be ordering less.', 'Price competition is rising, they say.'], src: 'analyst', sp: 0 },
  { h: ['{n} hit by a cyber attack'], d: ['Some systems have been offline for {days} days.'], src: 'confirmed', sp: 0 },
];
// Commodity news: each story's claimed move hits the commodity and anything linked to it (t: [id, weight]).
// A negative weight moves the other way (recession fears: metals down, gold up). Oil feeds into shares by
// itself (airlines, carmakers, energy), so oil stories don't list shares. p: chance of a story each morning.
export const COM_NEWS = [
  { p: 0.15, sz: [0.03, 0.05], t: [['OIL', 1]],
    up: [['Supply disruption at a major pipeline', 'Output is reported to be offline for days.'], ['Producers agree to cut output', 'Members are said to back deeper cuts.'], ['Tensions rise in the Middle East', 'Traders fear shipping routes could be disrupted.']],
    down: [['Producers signal higher output', 'Several producers plan to raise supply.'], ['Demand worries weigh on oil', 'Shipping data points to slower demand.'], ['Ceasefire eases Middle East tensions', 'Tankers are expected to return to normal routes.']] },
  { p: 0.14, sz: [0.05, 0.08], t: [['GAS', 1], ['NSE', 0.15]],
    up: [['Cold snap forecast for next week', 'Forecasters expect temperatures well below normal.'], ['Outage at a major gas terminal', 'Imports are said to be disrupted.']],
    down: [['Unexpectedly warm winter forecast', 'Heating demand is expected to fall.'], ['Gas storage fuller than expected', 'Stocks are well above the seasonal average.']] },
  { p: 0.05, sz: [0.04, 0.06], t: [['URAN', 1]],
    up: [['Countries announce new nuclear power plants', 'Several governments plan to build reactors this decade.'], ['Flooding halts a large uranium mine', 'The operator expects weeks of lost output.']],
    down: [['Reactor restarts delayed again', 'Safety reviews are taking longer than planned.'], ['Large uranium stockpile up for sale', 'A utility is said to be selling surplus fuel.']] },
  { p: 0.05, sz: [0.03, 0.05], t: [['PLAT', 1], ['PALL', 0.7]],
    up: [['Strikes spread at South African mines', 'Platinum and palladium output is affected.']],
    down: [['Strike ends at platinum mines', 'Miners return to work this week.'], ['Carmakers use less palladium in exhausts', 'New designs cut the metal needed per car.']] },
  { p: 0.06, sz: [0.02, 0.03], t: [['COPPER', 1], ['ALUM', 0.8], ['NICK', 0.8], ['PLAT', 0.3], ['GOLD', -0.4]],
    up: [['Global growth forecasts raised', 'Economists expect factories to be busier next year.'], ['Stimulus plan announced in Asia', 'Spending on building and infrastructure is set to rise.']],
    down: [['Recession fears grow', 'Economists cut their growth forecasts.'], ['Factory orders fall around the world', 'Surveys point to weaker demand for materials.']] },
  { p: 0.07, sz: [0.03, 0.06], t: [['LITH', 1], ['NICK', 0.5], ['COPPER', 0.3], ['VLT', 0.4]],
    up: [['Electric car sales boom', 'Carmakers report record orders for battery models.'], ['Battery makers plan new factories', 'Demand for battery metals is expected to rise.']],
    down: [['Electric car sales slow', 'Buyers are holding back, dealers say.'], ['Cheaper battery chemistry gains ground', 'New designs need less lithium and nickel.']] },
  { p: 0.05, sz: [0.04, 0.06], t: [['LITH', 1]],
    up: [['Lithium mine shut after protests', 'Output is halted while talks continue.']],
    down: [['New lithium mines come online', 'Supply is set to rise sharply this year.']] },
  { p: 0.05, sz: [0.03, 0.05], t: [['NICK', 1]],
    up: [['Export curbs on nickel ore announced', 'A big producer wants more processing at home.']],
    down: [['Top producer raises nickel output', 'New smelters have started up.']] },
  { p: 0.05, sz: [0.03, 0.04], t: [['ALUM', 1]],
    up: [['Power cuts hit aluminium smelters', 'Energy shortages have forced plants to slow.']],
    down: [['Aluminium stockpiles build up', 'Warehouses report rising stocks.']] },
  { p: 0.08, sz: [0.05, 0.07], t: [['COFFEE', 1]],
    up: [['Drought hits Brazil\'s coffee farms', 'Harvest forecasts have been cut.'], ['Frost damages coffee crops', 'Growers are still counting the losses.']],
    down: [['Bumper coffee harvest expected', 'Good weather has helped the crop.'], ['Rain eases Brazilian drought', 'Growers say the crop is recovering.']] },
  { p: 0.07, sz: [0.05, 0.07], t: [['COCOA', 1]],
    up: [['Poor cocoa harvest in West Africa', 'Chocolate makers face higher costs.'], ['Disease spreads on cocoa farms', 'Growers report damaged trees.']],
    down: [['Cocoa crop better than feared', 'Exporters expect more beans this season.'], ['Chocolate demand slows', 'Makers are buying less cocoa after price rises.']] },
  { p: 0.07, sz: [0.03, 0.05], t: [['WHEAT', 1], ['CORN', 0.5]],
    up: [['Heatwave threatens grain crops', 'Yields could fall across major growing regions.'], ['Grain export ban announced', 'A large exporter is keeping its harvest at home.']],
    down: [['Record grain harvest forecast', 'Farmers expect one of the best years on record.'], ['Grain shipping corridor reopens', 'Exports are expected to resume.']] },
  { p: 0.05, sz: [0.04, 0.05], t: [['SUGAR', 1]],
    up: [['Weak monsoon hits Indian sugar cane', 'Output is expected to fall.']],
    down: [['Sugar output beats forecasts', 'Mills report a strong crushing season.']] },
];
const COIN_UP = [
  ['Payments firm adds {n} at checkout', 'Customers will be able to pay with it from next month.', 'confirmed'],
  ['Analysts see rising use of {n}', 'Network activity has picked up sharply.', 'analyst'],
  ['{n} developers ship a major upgrade', 'Transactions should be faster and cheaper.', 'confirmed'],
];
const COIN_DOWN = [
  ['{n} network suffers an outage', 'Transactions were halted for several hours.', 'confirmed'],
  ['Analysts warn {n} activity is fading', 'Daily users have fallen for two weeks.', 'analyst'],
  ['Lead developer quits the {n} project', 'The developer says it is time for something new.', 'confirmed'],
];
const REG = [
  { sectors: ['Crypto'], up: 'Regulators set out a clear licence for crypto firms', down: 'Regulators propose a crackdown on crypto trading', desc: 'The rules would cover exchanges and the coins they list.' },
  { sectors: ['AI', 'Technology'], up: 'Government softens planned AI rules', down: 'Lawmakers draft tougher AI rules', desc: 'The proposals would change how AI products are tested and sold.' },
  { sectors: ['Renewables'], up: 'Government extends green energy subsidies', down: 'Green energy subsidies under review', desc: 'The scheme supports new wind and solar projects.' },
  { sectors: ['Healthcare'], up: 'Faster approval route planned for new treatments', down: 'Drug pricing review announced', desc: 'The changes would apply from next year.' },
  { sectors: ['Banking'], up: 'Banks may face lighter capital rules', down: 'Banks face a windfall tax proposal', desc: 'Ministers are consulting on the plans.' },
];

// A publication time for each story (05:30 to 08:59), fixed by a hash of its id, so the order a list shows stories in
// says nothing about their kind, size or truth (ids are issued in the order the world makes stories, background last).
// Every list of stories sorts with byStoryTime; test/sim.mjs checks that the order gives nothing away.
export function storyMin(n) {
  let h = 2166136261; for (const ch of n.id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; // spread similar ids apart
  return 330 + ((h >>> 0) % 210);
}
export const storyTime = n => { const m = storyMin(n); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
export const byStoryTime = (a, b) => (b.day - a.day) || (storyMin(b) - storyMin(a)) || (a.id < b.id ? 1 : -1);

let seq = 0;
export const item = (W, o) => ({ id: `n${W.day}-${seq++}`, day: W.day, ...o });

// Shocks: claimed moves published in the morning. Each has its targets and weights, its size, its
// source and whether it's real. The price takes part of the claim at the open (react) and the rest at
// the close: the full move if it's real, back to nothing if not.
export function resetIds() { seq = 0; }

export function makeShocks(W, r) {
  const out = [], news = [], T = themeFor(W, W.day);
  const FILLS = { client: ['major retailer', 'government agency', 'European rival', 'large carmaker', 'global bank', 'hospital group'], region: ['the US', 'Europe', 'Asia', 'Germany', 'Japan', 'the Middle East'], years: ['three', 'five', 'seven'] };
  let FG = {}; // size figures for the story being written (sizeFigs)
  const fl = (s, n) => s.replace(/\{n\}'s/g, poss(n)).replace(/\{n\}/g, n).replace(/\{(client|region|years)\}/g, (_, k) => pick(r, FILLS[k])).replace(new RegExp(`\\{(${FIG_KEYS})\\}`, 'g'), (_, k) => FG[k]);
  const outletFor = area => pick(r, W.outlets.filter(o => o.src === 'analyst' && o.areas.includes(area)));
  const realP = (src, o, up, sector) => (o ? o.rel - (up && o.slant === sector ? 0.2 : 0) : SOURCES[src].rel);
  const n = (r() < 0.65 ? 1 : 0) + (r() < 0.3 ? 1 : 0) + (r() < 0.08 ? 1 : 0);
  const used = new Set(W.threads.filter(t => !t.done).map(t => t.id));
  for (let i = 0; i < n; i++) {
    const pool = W.cos.filter(c => !used.has(c.id));
    const wts = pool.map(c => (inTheme(T, c) ? 2.5 : 1));
    let x = r() * wts.reduce((s, v) => s + v, 0), co = pool[0];
    for (let j = 0; j < pool.length; j++) { x -= wts[j]; if (x <= 0) { co = pool[j]; break; } }
    used.add(co.id);
    const up = r() < Math.max(0.15, Math.min(0.85, 0.5 + 0.15 * Math.tanh(health(W, co)) + (inTheme(T, co) ? T.tilt : 0)));
    const tp = pick(r, up ? UP : DOWN), src = tp.src, o = src === 'analyst' ? outletFor('co') : null;
    const m = (up ? 1 : -1) * (0.03 + 0.07 * r());
    const real = r() < realP(src, o, up, co.sector);
    FG = sizeFigs(W.seed, W.day + ':' + co.id, co, m);
    const peers = tp.sp ? W.cos.filter(c => c.id !== co.id && c.sector === co.sector).map(c => ({ id: c.id, w: tp.sp })) : [];
    const it = item(W, { type: 'company', head: fl(pick(r, tp.h), co.name), desc: fl(pick(r, tp.d), co.name), src, out: o && o.id, rel: [co.id, ...peers.filter(p => Math.abs(p.w) >= 0.15).map(p => p.id)], dir: up ? 1 : -1 });
    news.push(it);
    // confirmed news: 30% of the time the open overshoots and fades by the close; otherwise half at the open,
    // most of the rest by the close and a fifth the next day
    const over = src === 'confirmed' && r() < 0.3;
    out.push({ targets: [{ id: co.id, w: 1 }, ...peers], m, src, out: o && o.id, real, news: it.id, react: src === 'confirmed' ? (over ? 1.4 : 0.5) : SOURCES[src].react, drift: src === 'confirmed' && !over ? 0.2 : 0, pReal: realP(src, o, up, co.sector), keep: true });
  }
  for (const c of COM_NEWS) {
    const th = (T.com || []).includes(c.t[0][0]);
    if (r() >= c.p * (th ? 1.6 : 1)) continue;
    const up = r() < 0.5 + (th ? T.tilt : 0), [h, desc] = pick(r, up ? c.up : c.down);
    const src = pick(r, ['confirmed', 'analyst', 'rumour']);
    const o = src === 'confirmed' ? null : pick(r, W.outlets.filter(x => x.src === src && x.areas.includes('com')));
    const m = (up ? 1 : -1) * (c.sz[0] + c.sz[1] * r());
    const targets = c.t.map(([id, w]) => ({ id, w }));
    const it = item(W, { type: 'commodity', head: h, desc, src, out: o && o.id, rel: targets.filter(t => Math.abs(t.w) >= 0.25 || W.A[t.id].kind === 'share').map(t => t.id), dir: up ? 1 : -1 });
    news.push(it);
    const p = realP(src, o, false);
    out.push({ targets, m, src, out: o && o.id, real: r() < p, pReal: p, news: it.id });
  }
  if (r() < 0.3 + (T.coins ? 0.15 : 0)) {
    const co = pick(r, W.coins.filter(c => !used.has(c.id)).length ? W.coins.filter(c => !used.has(c.id)) : W.coins);
    const up = r() < Math.max(0.15, Math.min(0.85, 0.5 + 0.15 * Math.tanh(health(W, co)) + (T.coins ? T.tilt : 0)));
    const [h, desc, src] = pick(r, up ? COIN_UP : COIN_DOWN);
    const o = src === 'analyst' ? outletFor('coin') : null;
    const m = (up ? 1 : -1) * (0.05 + 0.12 * r());
    const p = realP(src, o, up, 'Crypto');
    const it = item(W, { type: 'crypto', head: h.replace('{n}', co.name), desc, src, out: o && o.id, rel: [co.id], dir: up ? 1 : -1 });
    news.push(it);
    out.push({ targets: [{ id: co.id, w: 1 }], m, src, out: o && o.id, real: r() < p, pReal: p, news: it.id });
  }
  if (r() < 0.12) {
    const g = pick(r, REG), up = r() < 0.5;
    const src = pick(r, ['confirmed', 'rumour']);
    const o = src === 'rumour' ? pick(r, W.outlets.filter(x => x.src === 'rumour' && x.areas.includes('co'))) : null;
    const m = (up ? 1 : -1) * (0.02 + 0.03 * r());
    const pool = [...W.cos, ...W.coins].filter(c => g.sectors.includes(c.sector));
    const targets = pool.map(c => ({ id: c.id, w: c.kind === 'crypto' ? 1.5 * c.reg : Math.max(0.3, Math.abs(c.s.reg)) }));
    const it = item(W, { type: 'regulation', head: up ? g.up : g.down, desc: g.desc, src, out: o && o.id, rel: targets.map(t => t.id), dir: up ? 1 : -1 });
    news.push(it);
    const p = realP(src, o, false);
    out.push({ targets, m, src, out: o && o.id, real: r() < p, pReal: p, news: it.id, reg: true });
  }
  return { shocks: out, news };
}

const fmt1 = x => x.toFixed(1);
const poss = n => n.endsWith('s') ? n + "'" : n + "'s";

// Readings on hidden corporate states, worded from the reading's value.
export function readingNews(W, reads) {
  return reads.map(({ L, v, src }) => {
    const co = W.A[L.co];
    const strong = Math.abs(v) > 1.1, dir = v > 0.3 ? 1 : v < -0.3 ? -1 : 0, lk = L.kind;
    let head;
    const pr0 = rng(W.seed, `rw:${W.day}:${L.co || L.venture}:${L.kind}`), N0 = co && co.name, P0 = co && poss(co.name);
    if (L.kind === 'earn') { // same strength of wording in every phrasing: "comfortably"/"clearly" only for strong readings
      head = pick(pr0, v > 0.3 ? (strong ? [`${N0} expected to comfortably beat profit forecasts`, `${N0} on course for a clear profit beat`, `${P0} profits seen well ahead of forecasts`]
          : [`${N0} expected to beat profit forecasts`, `${N0} on course to edge past profit forecasts`, `${P0} profits seen a little ahead of forecasts`])
        : v < -0.3 ? (strong ? [`${N0} expected to clearly miss profit forecasts`, `${N0} on course for a clear profit miss`, `${P0} profits seen well short of forecasts`]
          : [`${N0} expected to miss profit forecasts`, `${N0} on course to fall a little short of profit forecasts`, `${P0} profits seen a little below forecasts`])
        : [`${N0} results seen in line with forecasts`, `${N0} expected to match profit forecasts`, `No surprise expected in ${P0} results`]);
    } else if (L.kind === 'appr') {
      head = pick(pr0, v > 0.3 ? [`Regulator said to be leaning towards approving ${P0} treatment`, `${P0} treatment said to be heading for approval`, `Regulator said to be satisfied with ${P0} trial data`]
        : v < -0.3 ? [`Regulator said to have concerns about ${P0} treatment`, `${P0} treatment said to face questions from the regulator`, `Regulator said to want more data on ${P0} treatment`]
        : [`Regulator's view on ${P0} treatment unclear`, `No steer yet from the regulator on ${P0} treatment`, `${P0} approval decision still hard to call`]);
    } else if (L.kind === 'upgrade') {
      head = pick(pr0, v > 0.3 ? [`${N0} upgrade passes its final tests, developers say`, `${N0} upgrade said to be ready to ship`, `Testers report a smooth ${N0} upgrade`]
        : v < -0.3 ? [`Bugs found in ${P0} planned upgrade`, `${N0} upgrade said to have hit problems in testing`, `Testers report faults in the ${N0} upgrade`]
        : [`${N0} upgrade timetable unclear`, `No firm date yet for the ${N0} upgrade`, `${N0} upgrade testing still under way`]);
    } else if (L.kind === 'prop') {
      const vv = W.ventures.find(x => x.id === L.venture);
      // phrasings by reading level, from their own stream: same strength of wording, different words
      const pr = rng(W.seed, `rw:${W.day}:${vv.id}`), N = vv.name;
      head = pick(pr, v > 0.3 ? (strong ? [`${N}: ahead of schedule, site report says`, `${N} running ahead of plan on site`, `${N}: building work ahead of the timetable`]
          : [`${N}: on schedule, site report says`, `${N} on track, site visit finds`, `${N}: work progressing to plan`])
        : v < -0.3 ? (strong ? [`${N}: serious delays reported on site`, `${N} badly behind schedule, report says`, `${N}: major hold-ups on site`]
          : [`${N}: delays reported on site`, `${N} slipping behind schedule`, `${N}: some hold-ups on site`])
        : [`${N}: mixed progress on site`, `${N}: some parts ahead, some behind`, `${N}: progress patchy, site report says`]);
      const desc = pick(pr, src === 'analyst' ? ['From an independent monitoring surveyor.', 'From the lender\'s monitoring surveyor.', 'From a quarterly inspection by an independent surveyor.']
        : ['From local contractors, unconfirmed.', 'From workers on site, unconfirmed.', 'From a local planning forum, unconfirmed.']);
      return item(W, { type: 'property', head, desc, src, rel: [vv.id], dir, lk });
    } else if (L.kind === 'startup') {
      const vv = W.ventures.find(x => x.id === L.venture);
      const pr = rng(W.seed, `rw:${W.day}:${vv.id}`), N = vv.name;
      head = pick(pr, v > 0.3 ? (strong ? [`${N} signs a major customer`, `${N} lands its biggest deal yet`, `${N} said to have won a large contract`]
          : [`${N} reports strong early demand`, `${N}: sales running ahead of plan`, `${N} adding customers quickly, investors told`])
        : v < -0.3 ? (strong ? [`${N} said to be losing key staff`, `${N}: senior engineers said to be leaving`, `${N} said to be running short of cash`]
          : [`${N} said to be missing its sales targets`, `${N}: customer sign-ups said to be slow`, `${N} said to be behind its growth plan`])
        : [`${N}: little news from investors`, `${N}: quiet month, investors say`, `${N}: no change in its plans`]);
      const desc = pick(pr, src === 'analyst' ? ['From an investor briefing.', 'From the company\'s monthly update to investors.', 'From a board pack seen by investors.']
        : ['From industry gossip, unconfirmed.', 'From former staff, unconfirmed.', 'From a start-up newsletter, unconfirmed.']);
      return item(W, { type: 'startup', head, desc, src, rel: [vv.id], dir, lk });
    } else {
      head = pick(pr0, v > 0.3 ? [`${P0} product launch said to be on track`, `${P0} launch preparations said to be going well`, `Suppliers say ${P0} launch is on schedule`]
        : v < -0.3 ? [`${P0} product launch said to be slipping`, `${P0} launch said to be running late`, `Suppliers say ${P0} launch is behind schedule`]
        : [`Mixed signals on ${P0} product launch`, `${P0} launch timing hard to read`, `Conflicting reports on ${P0} launch`]);
    }
    const desc = pick(pr0, src === 'analyst' ? ['From an analyst survey ahead of the announcement.', 'From analysts\' checks with suppliers and customers.', 'From a broker\'s survey ahead of the news.']
      : ['From an unconfirmed report.', 'From a trade website, unconfirmed.', 'From people close to the company, unconfirmed.']);
    return item(W, { type: 'intel', head, desc, src, rel: [co.id, marketFor(W, L)].filter(Boolean), dir, lk });
  });
}

function marketFor(W, L) {
  const m = W.preds.find(p => p.lat === L.key);
  return m && m.status !== 'soon' ? m.id : null;
}

// Economy intelligence: surveys of inflation and growth (analyst), leaks on the rate decision (rumour).
export function econNews(W, r) {
  const out = [];
  const nextRate = W.preds.find(m => m.type === 'rate' && m.status === 'open');
  if (r() < 0.22) {
    const v = W.e.I + 0.08 * normal(r);
    const [h, d] = pick(rng(W.seed, 'ew:i' + W.day), [[`Economists' survey puts inflation at ${fmt1(v)}%`, 'A survey of forecasters ahead of the next official figure.'], [`Forecasters see inflation at ${fmt1(v)}%`, 'The average of a poll of economists, ahead of the official figure.'], [`Inflation running at about ${fmt1(v)}%, survey suggests`, 'Economists\' estimate before the next official release.']]);
    out.push(item(W, { type: 'economy', head: h, desc: d, src: 'analyst', rel: openOf(W, 'infl'), ek: 'infl', val: v }));
  }
  if (r() < 0.18) {
    const v = W.e.G + 0.12 * normal(r);
    const [h, d] = pick(rng(W.seed, 'ew:g' + W.day), [[`Business survey points to growth of ${fmt1(v)}%`, 'Purchasing managers report on orders and output.'], [`Firms' survey suggests the economy is growing at ${fmt1(v)}%`, 'Based on orders, output and hiring plans.'], [`Growth tracking at ${fmt1(v)}%, business groups say`, 'A survey of companies ahead of the official figure.']]);
    out.push(item(W, { type: 'economy', head: h, desc: d, src: 'analyst', rel: openOf(W, 'gdp'), ek: 'gdp', val: v }));
  }
  if (nextRate && r() < 0.3) {
    const z = W.e.I - 2.6 + 0.8 * (W.e.G - 1.2) + 0.7 * normal(r);
    const pr = rng(W.seed, 'ew:r' + W.day);
    const head = pick(pr, z > 0.35 ? ['Central bank said to be leaning towards a rise', 'Rate-setters said to favour a rise', 'Sources: central bank minded to raise rates']
      : z < -0.35 ? ['Central bank said to be open to a cut', 'Rate-setters said to be warming to a cut', 'Sources: central bank considering a cut']
      : ['Central bank expected to hold, sources say', 'Rate-setters said to be in no hurry to move', 'Sources: central bank likely to leave rates alone']);
    out.push(item(W, { type: 'economy', head, desc: `Ahead of the decision on day ${nextRate.day}.`, src: 'rumour', rel: [nextRate.id], ek: 'rate', dir: z > 0.35 ? 1 : z < -0.35 ? -1 : 0 }));
  }
  return out;
}
const openOf = (W, type) => W.preds.filter(m => m.type === type && m.status === 'open').map(m => m.id);

export function injuryNews(W) {
  const out = [];
  for (const m of W.matches) for (const j of m.inj.filter(x => !x.th)) { // storyline injuries have their own news
    const t = W.teams[j.team], opp = W.teams[j.team === m.h ? m.a : m.h];
    const who = j.kind === 'att' ? 'top scorer' : 'first-choice centre-back';
    // phrasings from their own stream: the wording says nothing the source doesn't
    const V = j.src === 'confirmed'
      ? [[`${t.name} confirm their ${who} will miss the ${opp.name} match`, 'Confirmed by the club.'], [`${poss(t.name)} ${who} ruled out against ${opp.name}`, 'The club announced it this morning.'],
        [`No ${who} for ${t.name} against ${opp.name}`, 'The manager confirmed it at his press conference.'], [`${t.name} without their ${who} for ${opp.name}`, 'The club says he will be out for at least a week.']]
      : [[`${poss(t.name)} ${who} a doubt for the ${opp.name} match`, 'Reported after training.'], [`${poss(t.name)} ${who} said to be struggling with a knock`, `He sat out part of training before the ${opp.name} game.`],
        [`Question mark over ${poss(t.name)} ${who}`, 'He was seen with ice on his calf, fans say.'], [`${poss(t.name)} ${who} rated 50-50 for ${opp.name}`, 'Local reporters say he trained apart from the group.']];
    const [head, desc] = pick(rng(W.seed, `injw:${m.id}:${j.team}:${j.kind}`), V);
    out.push(item(W, { type: 'football', head, desc, src: j.src, rel: [m.id], team: j.team, ik: j.kind }));
  }
  return out;
}

// Results from the close, published the next morning.
export function resultNews(W, R) {
  const out = [];
  for (const m of R.preds) {
    if (m.type === 'rate') out.push(item(W, { type: 'result', head: ['Central bank cuts rates', 'Central bank holds rates', 'Central bank raises rates'][m.res] + ` to ${W.e.R.toFixed(2)}%`, desc: `Rates were ${m.from.toFixed(2)}%.`, src: 'data', rel: [m.id] }));
    else if (m.type === 'infl') out.push(item(W, { type: 'result', head: `Inflation comes in at ${m.print.toFixed(1)}%`, desc: `The market's line was ${m.thr.toFixed(1)}%.`, src: 'data', rel: [m.id] }));
    else if (m.type === 'gdp') out.push(item(W, { type: 'result', head: `Growth comes in at ${m.print.toFixed(1)}%`, desc: `The market's line was ${m.thr.toFixed(1)}%.`, src: 'data', rel: [m.id] }));
  }
  for (const x of R.corp) {
    const co = W.A[x.co];
    const head = x.kind === 'earn' ? `${co.name} ${x.beat ? 'beats' : 'misses'} profit forecasts${x.beat && x.mv < -0.004 ? ', but by less than hoped' : !x.beat && x.mv > 0.004 ? ', but not by as much as feared' : ''}`
      : x.kind === 'upgrade' ? `${co.name} upgrade ${x.beat ? 'goes live on schedule' : 'is delayed'}`
      : x.kind === 'appr' ? `Regulator ${x.beat ? 'approves' : 'rejects'} ${poss(co.name)} treatment`
        : `${co.name} ${x.beat ? 'launches its new product on schedule' : 'delays its product launch'}`;
    out.push(item(W, { type: 'result', head, desc: 'Announced after yesterday\'s close.', src: 'data', rel: [co.id, ...W.preds.filter(p => p.co === x.co && p.status === 'settled' && p.day === W.day - 1).map(p => p.id)] }));
  }
  for (const v of R.ventures || []) {
    out.push(item(W, { type: 'result', head: `${v.name}: ${v.res.label.toLowerCase()}`, desc: v.kind === 'property' ? `Investors get back ${Math.round(v.res.mult * 100)}% of their money.` : `Early investors' stakes are now worth ${Math.round(v.res.mult * 100)}% of what they paid.`, src: 'data', rel: [v.id] }));
  }
  for (const id of R.divs) {
    const co = W.A[id];
    out.push(item(W, { type: 'result', head: `${co.name} paid its dividend`, desc: `${(co.div * 100).toFixed(1)}% of the share price, to holders at yesterday's close.`, src: 'data', rel: [id] }));
  }
  return out;
}

// Background stories: plenty of everyday news in every area. Facts read from public numbers (streaks,
// analyst targets, the table) or announcements with no effect on prices. They have their own random
// stream, so they never change the world. Working out which stories matter is part of the game.
const CITIES = ['Leeds', 'Bristol', 'Glasgow', 'Cardiff', 'Newcastle', 'Nottingham', 'Belfast', 'Sheffield'];
const CORP = [
  ['{n} opens a new office in {c}', 'The site will employ about {k} people.'],
  ['{n} appoints a new finance director', 'She joins from a rival and starts next month.'],
  ['{n} to present at an investor conference', 'Management will speak on day {d}.'],
  ['{n} launches a graduate scheme', 'It plans to hire {k} graduates this year.'],
  ['{n} names a new chair', 'The outgoing chair served nine years.'],
  ['{n} signs a sponsorship deal with {t}', 'The shirt deal runs for three seasons.'],
  ['{n} refreshes its brand', 'A new logo and website went live this morning.'],
  ['{n} holds its annual meeting', 'Shareholders backed every resolution.'],
  ['{n} moves its head office to {c}', 'The move completes next year.'],
  ['{n} wins an industry award', 'Judges praised its customer service.'],
  ['{n} publishes its sustainability report', 'It sets new targets for cutting emissions.'],
  ['{n} opens a training centre in {c}', 'It will train about {k} staff a year.'],
  ['{n} updates its website for investors', 'Past results and presentations are now in one place.'],
  ['{n} joins an industry trade body', 'Membership gives it a say in common standards.'],
  ['{n} renews its office lease in {c}', 'The new lease runs for ten years.'],
  ['{n} hosts a site visit for analysts', 'About {k} visitors toured its main facility.'],
  ['{n} appoints a new head of marketing', 'He joins from a consumer goods group.'],
  ['{n} sponsors a charity run in {c}', 'Staff will take part on day {d}.'],
  ['{n} launches a staff share scheme', 'Employees can buy shares at a small discount.'],
  ['{n} changes its auditor', 'The switch follows a routine tender.'],
];
const COM = [
  ['Platinum jewellery sales steady in Asia', 'Retailers report normal trading.', 'PLAT'],
  ['Palladium recycling volumes edge up', 'More old catalytic converters are being collected.', 'PALL'],
  ['Uranium buyers sign routine supply deals', 'Utilities are restocking as usual.', 'URAN'],
  ['Aluminium premiums little changed in Europe', 'Buyers say supply is adequate.', 'ALUM'],
  ['Lithium producers report quarterly volumes', 'Shipments were close to plan.', 'LITH'],
  ['Nickel trading volumes thin', 'Dealers describe a quiet market.', 'NICK'],
  ['Wheat planting under way in the north', 'Farmers report normal progress.', 'WHEAT'],
  ['Coffee roasters hold their prices', 'Cafés say customers are paying current prices.', 'COFFEE'],
  ['Cocoa grinding figures due next week', 'The data shows how much cocoa is being processed.', 'COCOA'],
  ['Sugar mills report steady deliveries', 'Crushing is running to schedule.', 'SUGAR'],
  ['Corn crop condition rated average', 'The weekly survey shows little change.', 'CORN'],
  ['Gold traders wait for the next inflation figure', 'Volumes were light in early trading.', 'GOLD'],
  ['Copper stocks at warehouses little changed', 'Exchange data shows inventories flat on the week.', 'COPPER'],
  ['Oil tanker rates edge higher', 'Shipping brokers report steady bookings.', 'OIL'],
  ['Silver demand from solar makers holds up', 'Industrial buyers are still active.', 'SILVER'],
  ['Gas storage report due later this week', 'Traders expect little change.', 'GAS'],
  ['Mining conference opens in {c}', 'Executives are expected to talk about new projects.', 'COPPER'],
];
const CRY = [
  ['New wallet app adds support for {n}', 'The app has a small but growing user base.'],
  ['{n} developers hold a community call', 'Topics included fees and the roadmap.'],
  ['Crypto trading volumes thin across exchanges', 'Weekend-style trading, desks say.'],
  ['{n} network fees ease', 'Transaction costs fell to a two-week low.'],
  ['Conference panel debates the future of {n}', 'Speakers were split.'],
  ['{n} foundation publishes its quarterly report', 'It lists grants to developers and spending plans.'],
  ['Hackathon in {c} features {n} projects', 'About {k} developers took part.'],
  ['{n} wallet downloads steady, data firm says', 'Weekly installs were in line with the past month.'],
  ['Crypto podcast interviews {n} co-founder', 'The talk covered the project\'s history and plans.'],
  ['Exchange adds a new {n} trading pair', 'It can now be traded directly against the euro.'],
  ['{n} community votes on a minor rule change', 'The proposal passed with a large majority.'],
  ['Stablecoin supply little changed this week', 'Issuers report steady demand.'],
];
const ECO = [
  ['Economists split on the path of rates', 'A poll of forecasters shows no clear majority.'],
  ['Retail footfall broadly flat, data firm says', 'Shoppers returned to town centres at the weekend.'],
  ['Mortgage approvals in line with last month', 'Lenders report steady demand.'],
  ['Business groups call for lower energy costs', 'Members say bills are squeezing margins.'],
  ['Car sales little changed on the month', 'Dealers report steady showroom traffic.'],
  ['Job adverts steady, recruitment firm says', 'Vacancies are close to last month\'s level.'],
  ['Government publishes its borrowing figures', 'Borrowing was close to the forecast.'],
  ['House prices edge sideways, lender says', 'Its monthly index barely moved.'],
  ['Consumer credit growth holds steady', 'Card spending was in line with recent months.'],
  ['Small firms survey shows mixed picture', 'Some sectors report more orders, others fewer.'],
  ['Exports little changed, trade figures show', 'Shipments to Europe were flat on the month.'],
  ['Restaurant bookings in line with last year', 'A booking platform says demand is steady.'],
  ['Think tank calls for planning reform', 'It says faster approvals would help housebuilding.'],
  ['Pay growth in line with forecasts', 'Average earnings rose at the expected pace.'],
];
const QUOTES = ['"We respect them, but we go there to win."', '"The lads are in a good place."', '"We need to be better at both ends."', '"It\'s a big game for the club."', '"Every point matters now."',
  '"They\'re a good side, we know that."', '"We\'ve had a good week on the training ground."', '"The fans will be right behind us."', '"We have to be more clinical."', '"I\'m not worried about the table."',
  '"We take it one game at a time."', '"Their manager has done a great job."', '"We owe the supporters a performance."', '"Nobody is safe in this league."', '"It will be a tough afternoon."',
  '"We know what\'s at stake."', '"I trust this group."', '"We have to stay switched on for 90 minutes."'];
const PRESSER = ['Speaking at the pre-match press conference.', 'Speaking to reporters at the training ground.', 'In his pre-match media briefing.', 'Talking to the club\'s own channel.'];

export function flavourNews(W) {
  const r = rng(W.seed, 'flav:' + W.day), out = [];
  const add = (type, head, desc, src, rel, extra = {}) => out.push(item(W, { type, head, desc, src, rel, bg: true, ...extra }));
  const fill = (s, n) => s.replace('{n}', n).replace('{c}', pick(r, CITIES)).replace('{k}', 20 * (2 + Math.floor(r() * 20))).replace('{d}', W.day + 2 + Math.floor(r() * 5)).replace('{t}', pick(r, W.teams).name);
  // shares: announcements, streaks and analyst targets
  for (const c of shuffle(r, W.cos.slice()).slice(0, 2 + Math.floor(r() * 3))) { const [h, d] = pick(r, CORP); add('company', fill(h, c.name), fill(d, c.name), 'confirmed', [c.id]); }
  for (const a of W.cos) {
    const h = a.hist, n = h.length;
    let k = 0; while (k < 6 && n - k - 2 >= 0 && Math.sign(h[n - k - 1] - h[n - k - 2]) === Math.sign(h[n - 1] - h[n - 2])) k++;
    if (k >= 4 && r() < 0.7) add('company', `${a.name} shares have ${h[n - 1] > h[n - 2] ? 'risen' : 'fallen'} ${k} days in a row`, `They closed at £${h[n - 1].toFixed(2)} yesterday.`, 'data', [a.id]);
  }
  // analysts' targets (owner: it ran every morning and drowned out the news): on the weekly refresh, three companies;
  // on other days only when a share opens on the other side of its target from yesterday's close
  const TV = [c => [`Analysts' average target for ${c.name} is £${c.target.toFixed(2)}`, `The shares are at £${c.px.toFixed(2)}.`],
    c => [`${poss(c.name)} average price target now £${c.target.toFixed(2)}`, `The shares are at £${c.px.toFixed(2)}.`],
    c => [`Analysts set a £${c.target.toFixed(2)} average target for ${c.name}`, `The shares are at £${c.px.toFixed(2)}.`]];
  if (W.day % 7 === 1) for (const c of shuffle(r, W.cos.filter(c => c.target).slice()).slice(0, 3)) {
    const [h, d] = pick(r, TV)(c);
    add('company', h, c.tPrev ? `${d} Last week's average target was £${c.tPrev.toFixed(2)}. Targets are updated weekly.` : `${d} Targets are updated weekly.`, 'analyst', [c.id]);
  } else for (const c of W.cos.filter(c => c.target && c.prev && (c.prev - c.target) * (c.px - c.target) < 0)) {
    add('company', `${c.name} ${c.px > c.target ? 'opens above' : 'opens below'} analysts' £${c.target.toFixed(2)} average target`, `Yesterday's close was £${c.prev.toFixed(2)}. Targets are updated weekly.`, 'analyst', [c.id]);
  }
  // commodities
  for (const [h, d, id] of shuffle(r, COM.slice()).slice(0, 2 + Math.floor(r() * 3))) add('commodity', fill(h, ''), d, 'confirmed', [id]);
  const g = W.A.GOLD; if (g && r() < 0.5) { const w = g.hist[g.hist.length - 1] / g.hist[Math.max(0, g.hist.length - 6)] - 1; add('commodity', `Gold ${w >= 0 ? 'up' : 'down'} ${Math.abs(w * 100).toFixed(1)}% over five days`, 'Measured on closing prices.', 'data', ['GOLD']); }
  // crypto
  for (const c of shuffle(r, W.coins.slice()).slice(0, 1 + Math.floor(r() * 2))) { const [h, d] = pick(r, CRY); add('crypto', fill(h, c.name), d, 'confirmed', h.includes('{n}') ? [c.id] : []); }
  for (const c of W.coins) {
    const ci = c.confIdx, n = ci.length;
    if (n >= 6 && r() < 0.35) { const hi = ci[n - 1] >= Math.max(...ci.slice(-6)), lo = ci[n - 1] <= Math.min(...ci.slice(-6)); if (hi || lo) add('crypto', `${poss(c.name)} confidence index at a ${hi ? 'six-day high' : 'six-day low'}`, `The index reads ${Math.round(ci[n - 1])} this morning.`, 'data', [c.id]); }
  }
  // property and start-ups: deadlines and colour
  for (const v of W.ventures) {
    if (v.close === W.day) add(v.kind === 'property' ? 'property' : 'startup', `Last day to invest in ${v.name}`, 'The round closes tonight.', 'data', [v.id]);
    else if (v.open === W.day) add(v.kind === 'property' ? 'property' : 'startup', `${v.name} opens its funding round`, `Investors can commit until day ${v.close}.`, 'data', [v.id]);
  }
  // economy
  add('economy', ...pick(r, ECO), 'confirmed', []);
  // football: quotes and form facts
  const qs = shuffle(r, QUOTES.slice());
  for (const [i, m] of W.matches.slice(0, 2 + Math.floor(r() * 2)).entries()) { const t = W.teams[r() < 0.5 ? m.h : m.a], o = W.teams[t.id === m.h ? m.a : m.h]; add('football', `${t.name} manager on ${o.name}: ${qs[i % qs.length]}`, pick(r, PRESSER), 'confirmed', [m.id]); }
  for (const t of W.teams) { const f = t.form.join(''); if (/WWWW$/.test(f) && r() < 0.6) add('football', `${t.name} have won four in a row`, 'Their best run of the season.', 'data', []); else if (/LLL$/.test(f) && r() < 0.5) add('football', `Pressure grows on ${t.name} after three straight defeats`, 'Fans voiced their frustration at the weekend.', 'confirmed', []); }
  return out;
}
