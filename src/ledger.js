// The player's account: cash in integer pennies, positions, bets and the transaction log.
import { START_CASH } from './data.js';
import { spreadOf } from './quality.js';

export function newAccount() {
  return {
    cash: START_CASH, pos: {}, bets: [], closed: [], vent: [], ventClosed: [], log: [], flow: {},
    real: { shares: 0, commodities: 0, crypto: 0, property: 0, startups: 0, football: 0, predictions: 0 }, div: 0,
    dq: [], nw: [START_CASH], cashShare: [], holdCount: [], maxHold: 0, avgHoldings: 0, last: null,
  };
}

export const marketOf = a => (a.kind === 'share' ? 'shares' : a.kind === 'crypto' ? 'crypto' : 'commodities');
const q4 = x => Math.floor(x * 1e6 + 1e-7) / 1e6; // coins can cost pennies, so quantities go to 6 decimals

export function value(W, P) {
  let v = P.cash;
  for (const id in P.pos) v += Math.round(P.pos[id].q * W.A[id].px * 100);
  for (const b of P.bets) v += b.stake;
  for (const x of P.vent) v += x.amt; // illiquid: valued at cost until it pays out
  return v;
}

export function invested(W, P) { return value(W, P) - P.cash; }

// Buy up to `pennies` worth at today's price plus the spread. Fractional quantities to 4 decimals.
export function buy(W, P, id, pennies) {
  const a = W.A[id];
  if (!a) return { ok: false, msg: 'Unknown asset.' };
  pennies = Math.min(Math.floor(pennies), P.cash);
  const unit = a.px * 100 * (1 + spreadOf(a));
  const q = q4(pennies / unit);
  if (q <= 0 || pennies < 100) return { ok: false, msg: 'Enter at least £1.' };
  const cost = Math.min(P.cash, Math.round(q * unit));
  P.cash -= cost;
  const p = P.pos[id] || (P.pos[id] = { q: 0, cost: 0 });
  p.q = Math.round((p.q + q) * 1e6) / 1e6;
  p.cost += cost;
  const f = P.flow[id] || (P.flow[id] = { in: 0, out: 0, div: 0 });
  f.in += cost;
  P.log.push({ d: W.day, t: 'buy', id, q, px: a.px, amt: cost, cash: P.cash });
  return { ok: true, q, cost };
}

// Sell a quantity (all of it if q is omitted) at today's price less the spread.
export function sell(W, P, id, q) {
  const a = W.A[id], p = P.pos[id];
  if (!p || p.q <= 0) return { ok: false, msg: 'You don\'t hold this.' };
  q = q == null ? p.q : Math.min(p.q, q4(q));
  if (q <= 0) return { ok: false, msg: 'Nothing to sell.' };
  const proceeds = Math.round(q * a.px * 100 * (1 - spreadOf(a)));
  const basis = q >= p.q ? p.cost : Math.round(p.cost * q / p.q);
  P.cash += proceeds;
  P.real[marketOf(a)] += proceeds - basis;
  p.q = Math.round((p.q - q) * 1e6) / 1e6;
  p.cost -= basis;
  if (p.q <= 0.0000005) delete P.pos[id];
  P.flow[id].out += proceeds;
  P.log.push({ d: W.day, t: 'sell', id, q, px: a.px, amt: proceeds, cash: P.cash, pl: proceeds - basis });
  return { ok: true, q, proceeds, pl: proceeds - basis };
}

export function placeBet(W, P, bet) {
  const stake = Math.floor(bet.stake);
  if (stake < 100) return { ok: false, msg: 'Enter at least £1.' };
  if (stake > P.cash) return { ok: false, msg: 'Not enough cash.' };
  P.cash -= stake;
  const b = { ...bet, stake, day: W.day, uid: `b${W.day}-${P.log.length}` };
  P.bets.push(b);
  P.log.push({ d: W.day, t: 'bet', id: b.ref, kind: b.kind, out: b.out, label: b.label, odds: b.odds, amt: stake, cash: P.cash });
  return { ok: true, bet: b };
}

// Commit money to a property project or start-up round. It can't be sold; it pays out on its settlement day.
export function invest(W, P, v, pennies) {
  const amt = Math.floor(pennies);
  if (amt < v.min) return { ok: false, msg: `The minimum is £${(v.min / 100).toLocaleString('en-GB')}.` };
  if (amt > P.cash) return { ok: false, msg: 'Not enough cash.' };
  P.cash -= amt;
  const x = { uid: `v${W.day}-${P.log.length}`, ref: v.id, kind: v.kind, label: v.name, amt, day: W.day, settles: v.day };
  P.vent.push(x);
  P.log.push({ d: W.day, t: 'invest', id: v.id, kind: v.kind, label: v.name, amt, cash: P.cash });
  return { ok: true, inv: x };
}
