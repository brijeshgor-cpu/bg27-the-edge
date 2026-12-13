// Shares and commodities: set-up for a new world, and each day's closing move.
import { rng, normal, shuffle } from './rng.js';
import { COMPANIES, COMMODITIES } from './data.js';

const PRE = 20; // days of price history before day 1

export function initAssets(W) {
  const r = rng(W.seed, 'assets');
  const earnDays = shuffle(r, Array.from({ length: 27 }, (_, i) => i + 3)); // days 3 to 29
  W.cos = COMPANIES.map((c, i) => {
    const p = round4(c.p * Math.exp(0.18 * normal(r)));
    const s = {};
    for (const k in c.s) s[k] = c.s[k] * (0.8 + 0.4 * r());
    const rev = c.rev * Math.exp(0.1 * normal(r));
    const mg = c.mg > 0 ? Math.max(0.01, c.mg + 0.02 * normal(r)) : c.mg + 0.02 * normal(r);
    // profitable companies: shares in issue follow from a typical P/E with some spread
    const sh = c.pe && mg > 0 ? (rev * mg * c.pe * Math.exp(0.15 * normal(r))) / p : c.sh;
    const a = {
      id: c.id, name: c.name, sector: c.sector, kind: 'share', s,
      sh, rev, mg, gr: c.gr + 0.04 * normal(r),
      debt: c.debt * Math.exp(0.2 * normal(r)), vol: c.vol * Math.exp(0.15 * normal(r)), beta: c.beta,
      div: c.div || 0, divDay: c.div ? Math.min(29, Math.max(2, c.divDay + Math.floor(r() * 5) - 2)) : 0,
      earnDay: earnDays[i],
      // hidden
      mu: 0.0015 * normal(r), lnV: Math.log(p) + 0.12 * normal(r),
      px: p, close: p, prev: p, hist: [], target: null,
    };
    a.hist = preHistory(W.seed, a.id, p, a.vol, a.mu);
    return a;
  });
  W.com = COMMODITIES.map(c => {
    const p = round4(c.p * Math.exp(0.1 * normal(r)));
    return { id: c.id, name: c.name, unit: c.unit, kind: 'commodity', sector: 'Commodities', vol: c.vol, px: p, close: p, prev: p, hist: preHistory(W.seed, c.id, p, c.vol, 0) };
  });
  W.A = {};
  for (const a of [...W.cos, ...W.com]) W.A[a.id] = a;
}

// Closing prices for the 20 days before the game, for charts only. Ends exactly at the day-1 price.
function preHistory(seed, id, p, vol, mu) {
  const r = rng(seed, 'pre:' + id);
  const v = [1];
  for (let i = 1; i < PRE; i++) v.push(v[i - 1] * (1 + mu + vol * normal(r)));
  const k = p / v[PRE - 1];
  return v.map(x => round4(x * k));
}

export function health(a) {
  const sc = a.mg * 6 + a.gr * 2 - a.debt * 0.6;
  return sc > 1 ? 'Strong' : sc > 0.3 ? 'Good' : sc > -0.4 ? 'Fair' : 'Weak';
}
export const eps = a => (a.rev * a.mg) / a.sh; // £ per share
export const pe = a => (a.mg > 0 ? a.px / eps(a) : null);
export const capBn = a => a.px * a.sh;

// One day's closing move for every asset. ctx holds the day's common drivers.
export function closeAssets(W, ctx) {
  const d = W.day;
  const { M, dC, dG, rateSurp, shockClose, earnMove } = ctx;
  // commodities first: oil feeds into shares
  const ret = {};
  for (const c of W.com) {
    const r = rng(W.seed, 'cm:' + c.id + ':' + d);
    let x = c.vol * normal(r) + (shockClose[c.id] || 0);
    if (c.id === 'GOLD') x += 0.0001 - 0.25 * M - 0.06 * rateSurp + 0.002 * Math.max(0, ctx.dRu);
    if (c.id === 'OIL') x += 0.3 * M;
    if (c.id === 'COPPER') x += 0.6 * M + 0.15 * dG;
    ret[c.id] = Math.max(-0.4, x);
  }
  const oil = ret.OIL;
  for (const a of W.cos) {
    const r = rng(W.seed, 'co:' + a.id + ':' + d);
    let x = a.beta * M + a.mu + 0.03 * (a.lnV - Math.log(a.px))
      + a.s.conf * dC * 0.008 + a.s.growth * dG * 0.1 + a.s.oil * oil * 0.5 + a.s.rate * rateSurp * 0.1
      + a.vol * normal(r) + (shockClose[a.id] || 0) + (earnMove[a.id] || 0);
    ret[a.id] = Math.max(-0.5, x);
    a.lnV += a.mu;
    a.mu = 0.97 * a.mu + 0.0004 * normal(r);
  }
  for (const a of [...W.cos, ...W.com]) {
    a.close = round4(a.px * (1 + ret[a.id]));
    a.px = a.close;
    a.hist.push(a.close);
  }
  return ret;
}

export const round4 = x => Math.round(x * 10000) / 10000;
