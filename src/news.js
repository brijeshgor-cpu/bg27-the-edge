// News and intelligence. Every item comes from the world: a confirmed fact, a noisy reading of the hidden
// state, or a claim that is true with its source's known reliability. Items are never labelled good or bad.
import { normal, pick } from './rng.js';
import { SOURCES } from './data.js';

const UP = [
  ['{n} wins a major supply contract', 'The deal is reported to run for several years.', 'confirmed'],
  ['Takeover interest reported in {n}', 'A larger rival is said to be weighing an approach.', 'rumour'],
  ['Broker upgrades {n}', 'The broker points to stronger demand than the market expects.', 'analyst'],
  ['{n} says trading is ahead of plan', 'An unscheduled update cites strong orders.', 'confirmed'],
  ['{n} said to be close to a partnership deal', 'Talks are described as advanced.', 'rumour'],
  ['Analysts see {n} gaining market share', 'Channel checks point to rising sales.', 'analyst'],
];
const DOWN = [
  ['{n} warns on profits', 'The company blames weaker orders and rising costs.', 'confirmed'],
  ['Regulator opens an inquiry into {n}', 'The review covers sales practices.', 'confirmed'],
  ['{n} chief executive said to be preparing to leave', 'Board tensions are reported.', 'rumour'],
  ['Broker downgrades {n}', 'The broker sees margins under pressure.', 'analyst'],
  ['{n} recalls a product line', 'The recall covers units sold this year.', 'confirmed'],
  ['Reports of delays at {n}', 'Customers are said to be waiting longer for deliveries.', 'rumour'],
];
const OIL_UP = [['Supply disruption at a major pipeline', 'Output is reported to be offline for days.'], ['Producers agree to cut output', 'Members are said to back deeper cuts.']];
const OIL_DOWN = [['Producers signal higher output', 'Several producers plan to raise supply.'], ['Demand worries weigh on oil', 'Shipping data points to slower demand.']];
const REG = [
  { sectors: ['AI', 'Technology'], up: 'Government softens planned AI rules', down: 'Lawmakers draft tougher AI rules', desc: 'The proposals would change how AI products are tested and sold.' },
  { sectors: ['Renewables'], up: 'Government extends green energy subsidies', down: 'Green energy subsidies under review', desc: 'The scheme supports new wind and solar projects.' },
  { sectors: ['Healthcare'], up: 'Faster approval route planned for new treatments', down: 'Drug pricing review announced', desc: 'The changes would apply from next year.' },
  { sectors: ['Banking'], up: 'Banks may face lighter capital rules', down: 'Banks face a windfall tax proposal', desc: 'Ministers are consulting on the plans.' },
];

let seq = 0;
const item = (W, o) => ({ id: `n${W.day}-${seq++}`, day: W.day, ...o });

// Shocks: claimed moves published in the morning. Each has its targets and weights, its size, its
// source and whether it's real. The price takes part of the claim at the open (react) and the rest at
// the close: the full move if it's real, back to nothing if not.
export function resetIds() { seq = 0; }

export function makeShocks(W, r) {
  const out = [], news = [];
  const n = (r() < 0.8 ? 1 : 0) + (r() < 0.45 ? 1 : 0) + (r() < 0.15 ? 1 : 0);
  const used = new Set();
  for (let i = 0; i < n; i++) {
    let co;
    do { co = pick(r, W.cos); } while (used.has(co.id));
    used.add(co.id);
    const up = r() < 0.5;
    const [h, desc, src] = pick(r, up ? UP : DOWN);
    const m = (up ? 1 : -1) * (0.03 + 0.07 * r());
    const real = r() < SOURCES[src].rel;
    const it = item(W, { type: 'company', head: h.replace('{n}', co.name), desc, src, rel: [co.id] });
    news.push(it);
    out.push({ targets: [{ id: co.id, w: 1 }], m, src, real, news: it.id });
  }
  if (r() < 0.15) {
    const up = r() < 0.5, [h, desc] = pick(r, up ? OIL_UP : OIL_DOWN);
    const src = pick(r, ['confirmed', 'analyst', 'rumour']);
    const m = (up ? 1 : -1) * (0.03 + 0.05 * r());
    const it = item(W, { type: 'commodity', head: h, desc, src, rel: ['OIL'] });
    news.push(it);
    out.push({ targets: [{ id: 'OIL', w: 1 }], m, src, real: r() < SOURCES[src].rel, news: it.id });
  }
  if (r() < 0.1) {
    const g = pick(r, REG), up = r() < 0.5;
    const src = pick(r, ['confirmed', 'rumour']);
    const m = (up ? 1 : -1) * (0.02 + 0.03 * r());
    const targets = W.cos.filter(c => g.sectors.includes(c.sector)).map(c => ({ id: c.id, w: Math.max(0.3, Math.abs(c.s.reg)) }));
    const it = item(W, { type: 'regulation', head: up ? g.up : g.down, desc: g.desc, src, rel: targets.map(t => t.id) });
    news.push(it);
    out.push({ targets, m, src, real: r() < SOURCES[src].rel, news: it.id, reg: true });
  }
  return { shocks: out, news };
}

const fmt1 = x => x.toFixed(1);

// Readings on hidden corporate states, worded from the reading's value.
export function readingNews(W, reads) {
  return reads.map(({ L, v, src }) => {
    const co = W.A[L.co];
    const strong = Math.abs(v) > 1.1;
    let head;
    if (L.kind === 'earn') {
      head = v > 0.3 ? `${co.name} expected to ${strong ? 'comfortably ' : ''}beat profit forecasts`
        : v < -0.3 ? `${co.name} expected to ${strong ? 'clearly ' : ''}miss profit forecasts` : `${co.name} results seen in line with forecasts`;
    } else if (L.kind === 'appr') {
      head = v > 0.3 ? `Regulator said to be leaning towards approving ${co.name}'s treatment`
        : v < -0.3 ? `Regulator said to have concerns about ${co.name}'s treatment` : `Regulator's view on ${co.name}'s treatment unclear`;
    } else {
      head = v > 0.3 ? `${co.name}'s product launch said to be on track` : v < -0.3 ? `${co.name}'s product launch said to be slipping` : `Mixed signals on ${co.name}'s product launch`;
    }
    const desc = src === 'analyst' ? 'From an analyst survey ahead of the announcement.' : 'From an unconfirmed report.';
    return item(W, { type: 'intel', head, desc, src, rel: [co.id, marketFor(W, L)].filter(Boolean) });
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
    out.push(item(W, { type: 'economy', head: `Economists' survey puts inflation at ${fmt1(v)}%`, desc: 'A survey of forecasters ahead of the next official figure.', src: 'analyst', rel: openOf(W, 'infl') }));
  }
  if (r() < 0.18) {
    const v = W.e.G + 0.12 * normal(r);
    out.push(item(W, { type: 'economy', head: `Business survey points to growth of ${fmt1(v)}%`, desc: 'Purchasing managers report on orders and output.', src: 'analyst', rel: openOf(W, 'gdp') }));
  }
  if (nextRate && r() < 0.3) {
    const z = W.e.I - 2.6 + 0.8 * (W.e.G - 1.2) + 0.7 * normal(r);
    const head = z > 0.35 ? 'Central bank said to be leaning towards a rise' : z < -0.35 ? 'Central bank said to be open to a cut' : 'Central bank expected to hold, sources say';
    out.push(item(W, { type: 'economy', head, desc: `Ahead of the decision on day ${nextRate.day}.`, src: 'rumour', rel: [nextRate.id] }));
  }
  return out;
}
const openOf = (W, type) => W.preds.filter(m => m.type === type && m.status === 'open').map(m => m.id);

export function injuryNews(W) {
  const out = [];
  for (const m of W.matches) for (const j of m.inj) {
    const t = W.teams[j.team], opp = W.teams[j.team === m.h ? m.a : m.h];
    const who = j.kind === 'att' ? 'top scorer' : 'first-choice centre-back';
    const head = j.src === 'confirmed' ? `${t.name} confirm their ${who} will miss the ${opp.name} match` : `${t.name}'s ${who} a doubt for the ${opp.name} match`;
    out.push(item(W, { type: 'football', head, desc: j.src === 'confirmed' ? 'Confirmed by the club.' : 'Reported after training.', src: j.src, rel: [m.id] }));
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
    const head = x.kind === 'earn' ? `${co.name} ${x.beat ? 'beats' : 'misses'} profit forecasts`
      : x.kind === 'appr' ? `Regulator ${x.beat ? 'approves' : 'rejects'} ${co.name}'s treatment`
        : `${co.name} ${x.beat ? 'launches its new product on schedule' : 'delays its product launch'}`;
    out.push(item(W, { type: 'result', head, desc: 'Announced after yesterday\'s close.', src: 'data', rel: [co.id, ...W.preds.filter(p => p.co === x.co && p.status === 'settled' && p.day === W.day - 1).map(p => p.id)] }));
  }
  for (const id of R.divs) {
    const co = W.A[id];
    out.push(item(W, { type: 'result', head: `${co.name} paid its dividend`, desc: `${(co.div * 100).toFixed(1)}% of the share price, to holders at yesterday's close.`, src: 'data', rel: [id] }));
  }
  return out;
}
