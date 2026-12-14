// Decision Quality: judges each decision on what was knowable when it was made, not on how it turned out.
// It uses hidden values (true probabilities, hidden drift and value), but only as they stood at the time,
// and treats each news claim as true with its source's reliability rather than using whether it was.
import { SOURCES, SPREAD } from './data.js';
import { pInfo, pMarket } from './threads.js';

// Expected return of an asset over the next 3 days, from the hidden state this morning.
export function expectedReturn(W, a) {
  let e = 0;
  if (a.kind === 'share') {
    e += 3 * (a.mu + 0.03 * (a.lnV - Math.log(a.px)));
    const L = W.lat['earn:' + a.id];
    if (L && L.day - W.day >= 0 && L.day - W.day <= 2) {
      e += L.size * (L.Q - L.mE); // the result moves the price on the surprise against what's priced in
    }
  }
  if (a.kind === 'crypto') e += 3 * a.mu + 0.25 * 0.05 * 3 * (a.confBase - a.conf);
  for (const s of W.shocks || []) for (const t of s.targets) {
    if (t.id !== a.id) continue;
    const p = s.pReal ?? SOURCES[s.src].rel;
    e += (p - (s.react ?? SOURCES[s.src].react)) * s.m * t.w;
  }
  // open storylines: what the information so far says, against what the price holds (open storylines
  // started today already have their opening move in the price)
  for (const th of W.threads || []) {
    if (th.done || th.id !== a.id) continue;
    e += (pInfo(th) - pMarket(th)) * th.m * th.dir;
  }
  for (const x of W.drift || []) if (x.id === a.id && x.day >= W.day && x.day <= W.day + 2) e += x.x;
  return e;
}

export const spreadOf = a => (a.kind === 'crypto' ? a.spread : SPREAD[a.kind === 'share' ? 'share' : 'commodity']);

// Stake size (owner): a bet or locked investment is judged by the average log growth it gives your money per £
// staked, not just its value at the price. outs: [[chance, multiple of stake returned], …]; f: stake as a share of
// net worth before it. For a small stake this equals the plain edge (chance × multiple − 1); it falls as the stake
// grows, goes negative past twice the best (Kelly) size, and is −Infinity when a loss would wipe you out.
export function sizedEdge(outs, f) {
  f = Math.min(1, Math.max(1e-6, f));
  let g = 0;
  for (const [p, m] of outs) {
    if (p <= 0) continue;
    const r = 1 + f * (m - 1);
    if (r <= 0) return -Infinity;
    g += p * Math.log(r);
  }
  return g / f;
}

// 0 to 100. 50 is break-even judgement. Asset edges are scaled by 1%, bet edges by 6%, then averaged by
// money committed.
export function dqScore(list) {
  let w = 0, s = 0;
  for (const x of list) {
    const e = x.g ?? x.e; // sized edge when recorded (from the stake-size change); older saves use the plain edge
    const n = x.k === 'bet' || x.k === 'venture' ? e / 0.06 : e / 0.01;
    s += x.w * Math.max(-4, Math.min(4, n));
    w += x.w;
  }
  if (!w) return null;
  return Math.round(50 + 50 * Math.tanh(s / w / 2));
}

export function maxDrawdown(nw) {
  let peak = nw[0], dd = 0;
  for (const v of nw) { peak = Math.max(peak, v); dd = Math.max(dd, (peak - v) / peak); }
  return dd;
}

// A label for how the player actually played, from their decisions.
export function profile(P, nw) {
  const buys = P.dq.filter(x => x.k === 'asset' && x.side === 'buy');
  const bets = P.dq.filter(x => x.k === 'bet');
  const betMoney = bets.reduce((s, x) => s + x.w, 0), buyMoney = buys.reduce((s, x) => s + x.w, 0);
  const dq = dqScore(P.dq);
  const avgCash = P.cashShare.length ? P.cashShare.reduce((a, b) => a + b, 0) / P.cashShare.length : 1;
  const share = (f, l) => (l.length ? l.filter(f).length / l.length : 0);
  if (!P.dq.length) return { name: 'Spectator', why: 'You held cash all game.' };
  const spec = P.dq.filter(x => x.spec).reduce((s, x) => s + x.w, 0), all = P.dq.filter(x => x.side !== 'sell').reduce((s, x) => s + x.w, 0);
  if (all && spec / all > 0.4) return { name: 'Speculator', why: `${Math.round(spec / all * 100)}% of the money you committed went into crypto and start-ups.` };
  if (avgCash > 0.6) return { name: 'Conservative Strategist', why: `You kept ${Math.round(avgCash * 100)}% in cash on average.` };
  if (betMoney > buyMoney && dq >= 55) return { name: 'Calculated Risk-Taker', why: 'Most of your money went on bets, and on average they were good value.' };
  if (P.maxHold <= 0.3 && P.avgHoldings >= 5) return { name: 'Diversified Investor', why: `You held ${P.avgHoldings.toFixed(1)} positions on average and never more than 30% in one.` };
  if (share(x => x.news, buys) > 0.5) return { name: 'Opportunist', why: 'Most of your buys followed news that morning.' };
  if (share(x => x.value > 0.05, buys) > 0.5) return { name: 'Value Hunter', why: 'Most of your buys were priced below analysts\' targets.' };
  if (share(x => x.mom > 0.03, buys) > 0.5) return { name: 'Momentum Investor', why: 'Most of your buys had risen over the previous 5 days.' };
  if (dq >= 62) return { name: 'Market Analyst', why: 'Your decisions were consistently better than the odds and prices offered.' };
  return { name: 'All-Rounder', why: 'No single style dominated your game.' };
}
