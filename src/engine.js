// A game: the world plus the player's account. The UI and the headless tests both use only this module.
import { createWorld, closeDay } from './world.js';
import { START_CASH, DAYS, MODES } from './data.js';
import { newAccount, value, buy as lbuy, sell as lsell, placeBet, invest as linvest, marketOf, loanInfo, borrow as lborrow, repay as lrepay, loanBlock } from './ledger.js';
import { status as vStatus, outlook, outcomes } from './ventures.js';
import { expectedReturn, spreadOf, dqScore, maxDrawdown, profile, sizedEdge } from './quality.js';
import { predById } from './predictions.js';

export const SAVE_VERSION = 4; // 2: Phase 2 markets; 3: 16 commodities; 4: storylines, outlets and themes (the loan adds optional fields to P, so older v4 saves still load) (the world from a seed changed, so older games can't be rebuilt)

export function newGame(seed, opts = {}) {
  const mode = MODES[opts.mode] ? opts.mode : 'all', M = MODES[mode];
  const W = createWorld(seed, opts.days || M.days);
  W.mode = mode;
  return { v: SAVE_VERSION, seed, mode, replay: !!opts.replay, started: opts.started || Date.now(), W, P: newAccount(M.cash), undo: [] };
}
const M = G => MODES[G.mode] || MODES.all;

// Saves hold the seed and the player's account; the world is rebuilt from the seed.
export function toSave(G) {
  return { v: SAVE_VERSION, seed: G.seed, mode: G.mode || 'all', replay: G.replay, started: G.started, day: G.W.day, days: G.W.days, P: G.P };
}

export function fromSave(s) {
  if (!s || s.v !== SAVE_VERSION || !s.seed || !s.P) return null;
  const mode = MODES[s.mode] ? s.mode : 'all';
  const W = createWorld(s.seed, s.days || DAYS);
  W.mode = mode;
  while (!W.done && W.day < s.day) closeDay(W);
  if (s.P.over) W.done = true; // ended early: out of money
  const G = { v: SAVE_VERSION, seed: s.seed, mode, replay: !!s.replay, started: s.started, W, P: s.P, undo: [] };
  if (W.done) G.report = report(G);
  return G;
}

export const netWorth = G => value(G.W, G.P);

function snap(G) { G.undo.push(JSON.stringify(G.P)); if (G.undo.length > 50) G.undo.shift(); }

export function undo(G) {
  if (!G.undo.length) return false;
  G.P = JSON.parse(G.undo.pop());
  return true;
}

function assetDQ(G, a, side, w) {
  const W = G.W, e = expectedReturn(W, a);
  const h = a.hist, back = h[h.length - 6] || h[0];
  G.P.dq.push({
    k: 'asset', side, id: a.id, d: W.day, w, spec: a.kind === 'crypto',
    e: side === 'buy' ? e - 2 * spreadOf(a) : -e,
    news: (W.shocks || []).some(s => s.targets.some(t => t.id === a.id)) || (W.threads || []).some(t => t.id === a.id && (!t.done || t.endDay === W.day)),
    value: a.target ? a.target / a.px - 1 : 0, mom: a.px / back - 1,
  });
}

export function buy(G, id, pennies) {
  if (G.W.done) return { ok: false, msg: 'The game is over.' };
  if (!M(G).invest) return { ok: false, msg: 'Investing isn\'t part of this game mode.' };
  const lb = loanBlock(G.W, G.P);
  if (lb) return { ok: false, msg: lb };
  snap(G);
  const r = lbuy(G.W, G.P, id, pennies);
  if (!r.ok) { G.undo.pop(); return r; }
  assetDQ(G, G.W.A[id], 'buy', r.cost);
  return r;
}

export function sell(G, id, q) {
  if (G.W.done) return { ok: false, msg: 'The game is over.' };
  snap(G);
  const r = lsell(G.W, G.P, id, q);
  if (!r.ok) { G.undo.pop(); return r; }
  assetDQ(G, G.W.A[id], 'sell', r.proceeds);
  return r;
}

// kind: 'football' (ref = match id), 'sport' (F1, boxing, racing; ref = event id) or 'predictions' (ref = market id). out: outcome index.
export function bet(G, kind, ref, out, stake) {
  if (!(stake > 0)) return { ok: false, msg: 'Enter a stake.' };
  const W = G.W;
  if (W.done) return { ok: false, msg: 'The game is over.' };
  if (!M(G).sports && (kind === 'football' || kind === 'sport')) return { ok: false, msg: 'Sports betting isn\'t part of this game mode.' };
  let m, pFair, label;
  if (kind === 'football') {
    m = W.matches.find(x => x.id === ref);
    if (!m) return { ok: false, msg: 'This match isn\'t open.' };
    pFair = m.pF[out];
    label = `${W.teams[m.h].name} v ${W.teams[m.a].name}: ${[W.teams[m.h].name + ' win', 'Draw', W.teams[m.a].name + ' win'][out]}`;
  } else if (kind === 'sport') {
    m = (W.events || []).find(x => x.id === ref && x.day === W.day && x.open);
    if (!m) return { ok: false, msg: 'This event isn\'t open.' };
    pFair = m.pF[out];
    label = `${m.title}: ${m.outs[out] === 'Draw' ? 'Draw' : m.outs[out] + ' to win'}`;
  } else {
    m = predById(W, ref);
    if (!m || m.status !== 'open') return { ok: false, msg: 'This market isn\'t open.' };
    pFair = m.pT[out];
    label = `${m.q} ${m.outs[out]}`;
  }
  const odds = m.odds[out];
  const lb = loanBlock(W, G.P, Math.floor(stake));
  if (lb) return { ok: false, msg: lb };
  snap(G);
  const nw0 = value(W, G.P); // net worth before the stake, for its size
  const r = placeBet(W, G.P, { kind, ref, out, odds, label, pF: pFair, settles: m.day, stake });
  if (!r.ok) { G.undo.pop(); return r; }
  const f = r.bet.stake / Math.max(nw0, r.bet.stake);
  r.bet.f = f; // stake as a share of net worth, for the report
  G.P.dq.push({ k: 'bet', d: W.day, w: r.bet.stake, e: pFair * odds - 1, g: sizedEdge([[pFair, odds], [1 - pFair, 0]], f), f, label, ref, out });
  return r;
}

export function invest(G, id, pennies) {
  const W = G.W, v = W.ventures.find(x => x.id === id);
  if (W.done) return { ok: false, msg: 'The game is over.' };
  if (!M(G).invest) return { ok: false, msg: 'Investing isn\'t part of this game mode.' };
  if (!v || vStatus(W, v) !== 'open') return { ok: false, msg: 'This round isn\'t open.' };
  const lb = loanBlock(W, G.P, Math.floor(pennies));
  if (lb) return { ok: false, msg: lb };
  snap(G);
  const nw0 = value(W, G.P);
  const r = linvest(W, G.P, v, pennies);
  if (!r.ok) { G.undo.pop(); return r; }
  const ol = outlook(W, v), f = r.inv.amt / Math.max(nw0, r.inv.amt);
  G.P.dq.push({ k: 'venture', d: W.day, w: r.inv.amt, e: ol.E - 1, g: sizedEdge(outcomes(v).map((o, i) => [ol.p[i], o.mult(v)]), f), f, label: v.name, ref: id, spec: v.kind === 'startups' });
  return r;
}

// Loan: borrow up to £10,000 and repay any amount, any time (both can be undone until you advance).
export const loan = G => loanInfo(G.W, G.P);
export function borrow(G, pennies) {
  if (G.W.done) return { ok: false, msg: 'The game is over.' };
  if (!M(G).loan) return { ok: false, msg: 'There\'s no borrowing in this game mode.' };
  snap(G);
  const r = lborrow(G.W, G.P, pennies);
  if (!r.ok) G.undo.pop();
  return r;
}
export function repay(G, pennies) {
  if (G.W.done) return { ok: false, msg: 'The game is over.' };
  snap(G);
  const r = lrepay(G.W, G.P, pennies);
  if (!r.ok) G.undo.pop();
  return r;
}

export function todaysActions(G) { return G.P.log.filter(x => x.d === G.W.day); }

export function advance(G) {
  const W = G.W, P = G.P;
  if (W.done) return null;
  const L0 = loanInfo(W, P); // today's rate, from today's base rate
  const seen = {}; // the prices you saw today for what you hold overnight, to show tomorrow how each moved
  for (const id in P.pos) seen[id] = W.A[id].px;
  const R = closeDay(W);
  const settled = [];
  for (const b of P.bets) {
    let res = null;
    if (b.kind === 'football') { const m = R.matches.find(x => x.id === b.ref); if (m) res = m.res; }
    else if (b.kind === 'sport') { const ev = (R.events || []).find(x => x.id === b.ref); if (ev) { res = ev.res; b.score = ev.resTxt; } }
    else { const m = predById(W, b.ref); if (m && m.status === 'settled' && m.day === R.day) res = m.res; }
    if (res == null) continue;
    b.res = res; b.won = res === b.out;
    const ret = b.won ? Math.round(b.stake * b.odds) : 0;
    P.cash += ret;
    b.pl = ret - b.stake;
    b.settledDay = R.day;
    if (b.kind === 'football') { const g = W.played.find(x => x.id === b.ref); if (g) b.score = `${W.teams[g.h].name} ${g.g[0]}–${g.g[1]} ${W.teams[g.a].name}`; }
    else if (b.kind !== 'sport') { const m = predById(W, b.ref); if (m) b.score = `Result: ${m.outs[res]}`; }
    P.real[b.kind === 'sport' ? 'football' : b.kind] += b.pl; // all sports share one category
    P.log.push({ d: R.day, t: 'settle', id: b.ref, label: b.label, amt: ret, pl: b.pl, won: b.won, score: b.score, cash: P.cash });
    settled.push(b);
  }
  P.bets = P.bets.filter(b => b.res == null);
  P.closed.push(...settled);
  const vdone = [];
  for (const x of P.vent) {
    const v = W.ventures.find(y => y.id === x.ref);
    if (!v.res || v.day !== R.day) continue;
    const pay = Math.round(x.amt * v.res.mult);
    P.cash += pay;
    x.pl = pay - x.amt; x.res = v.res.label; x.mult = v.res.mult;
    P.real[x.kind] += x.pl;
    P.log.push({ d: R.day, t: 'payout', id: x.ref, label: x.label, amt: pay, pl: x.pl, cash: P.cash });
    vdone.push(x);
  }
  P.vent = P.vent.filter(x => x.res == null);
  P.ventClosed.push(...vdone);
  const divs = [];
  for (const id of R.divs) {
    const p = P.pos[id];
    if (!p) continue;
    const a = W.A[id], amt = Math.round(p.q * a.close * 100 * a.div);
    P.cash += amt; P.div += amt; P.flow[id].div += amt;
    divs.push({ id, amt });
    P.log.push({ d: R.day, t: 'div', id, amt, cash: P.cash });
  }
  // interest for the day, added to what you owe
  let interest = 0;
  if (P.debt > 0) {
    interest = Math.max(1, Math.round(P.debt * L0.rate));
    P.debt += interest; P.intPaid = (P.intPaid || 0) + interest;
    P.log.push({ d: R.day, t: 'interest', due: interest, debt: P.debt, rate: L0.rate });
  }
  const nw = value(W, P);
  P.nw.push(nw);
  const gross = Math.max(1, nw + (P.debt || 0)); // shares of what you hold, borrowed money included
  P.cashShare.push(P.cash / gross);
  const vals = Object.keys(P.pos).map(id => P.pos[id].q * W.A[id].px * 100);
  P.holdCount.push(vals.length);
  P.maxHold = Math.max(P.maxHold, ...vals.map(v => v / gross), 0);
  P.avgHoldings = P.holdCount.reduce((a, b) => a + b, 0) / P.holdCount.length;
  P.last = { day: R.day, interest, bets: settled.map(b => b.uid), vents: vdone.map(x => x.uid), divs, px: seen, change: nw - P.nw[P.nw.length - 2] };
  G.undo = [];
  if (W.done) G.report = report(G);
  return R;
}

// Out of money (owner): under £1 in cash and nothing that can still pay out (no holdings, open bets or locked
// investments). Borrowing can't help then: with nothing to sell, any loan is over the 75% warning line at once.
export function isBust(G) {
  const P = G.P;
  return !G.W.done && P.cash < 100 && !Object.keys(P.pos).length && !P.bets.length && !P.vent.length;
}
export function endEarly(G) {
  G.W.done = true;
  G.P.over = { day: G.W.day, why: 'cash' };
  G.undo = [];
  G.report = report(G);
}

// What stake sizes cost in Decision Quality: the score judged on value alone minus the real one, and the biggest stake.
function stakeCost(list) {
  const sized = list.filter(x => x.f != null);
  if (!sized.length) return null;
  const big = sized.reduce((a, b) => (b.f > a.f ? b : a));
  const plain = dqScore(list.map(x => ({ ...x, g: undefined })));
  return { pts: Math.max(0, plain - dqScore(list)), f: big.f, w: big.w, label: big.label || '' };
}

// End-of-game report.
export function report(G) {
  const W = G.W, P = G.P;
  const final = P.nw[P.nw.length - 1];
  const by = { ...P.real, shares: P.real.shares + P.div };
  for (const id in P.pos) by[marketOf(W.A[id])] += Math.round(P.pos[id].q * W.A[id].px * 100) - P.pos[id].cost;
  const items = [];
  for (const id in P.flow) {
    const f = P.flow[id], hold = P.pos[id] ? Math.round(P.pos[id].q * W.A[id].px * 100) : 0;
    items.push({ label: W.A[id].name, pl: f.out + hold + f.div - f.in });
  }
  for (const b of P.closed) items.push({ label: b.label, pl: b.pl });
  for (const x of P.ventClosed) items.push({ label: x.label, pl: x.pl });
  items.sort((a, b) => b.pl - a.pl);
  const rets = P.nw.slice(1).map((v, i) => v / P.nw[i] - 1);
  const mean = rets.reduce((a, b) => a + b, 0) / (rets.length || 1);
  const sd = Math.sqrt(rets.reduce((a, b) => a + (b - mean) ** 2, 0) / (rets.length || 1));
  const bets = P.closed;
  const evBets = bets.reduce((s, b) => s + b.stake * (b.pF * b.odds - 1), 0);
  const plBets = bets.reduce((s, b) => s + b.pl, 0);
  const lucky = bets.filter(b => b.won && b.pF * b.odds - 1 < 0).sort((a, b) => (a.pF * a.odds) - (b.pF * b.odds))[0];
  const sizedOk = b => b.f == null || sizedEdge([[b.pF, b.odds], [1 - b.pF, 0]], b.f) > 0; // good value at a sensible stake
  const unlucky = bets.filter(b => !b.won && b.pF * b.odds - 1 > 0 && sizedOk(b)).sort((a, b) => (b.pF * b.odds) - (a.pF * a.odds))[0];
  const S0 = P.start || START_CASH;
  return {
    seed: G.seed, mode: G.mode || 'all', replay: G.replay, date: Date.now(), start: S0, over: P.over ? P.over.day : 0, final, profit: final - S0,
    ret: final / S0 - 1, by, best: items[0] || null, worst: items.length > 1 ? items[items.length - 1] : null,
    maxDD: maxDrawdown(P.nw), upDays: rets.filter(x => x > 0).length, days: rets.length,
    riskAdj: sd > 0 ? (final / S0 - 1) / (sd * Math.sqrt(rets.length)) : null,
    bets: bets.length, won: bets.filter(b => b.won).length, avgP: bets.length ? bets.reduce((s, b) => s + b.pF, 0) / bets.length : null,
    evBets: Math.round(evBets), plBets, lucky: lucky && { label: lucky.label, odds: lucky.odds, p: lucky.pF, pl: lucky.pl },
    unlucky: unlucky && { label: unlucky.label, odds: unlucky.odds, p: unlucky.pF, pl: unlucky.pl },
    debt: P.debt || 0, interest: P.intPaid || 0, borrowed: P.borrowed || 0,
    dq: dqScore(P.dq), dqSize: stakeCost(P.dq), profile: profile(P, P.nw), nw: P.nw.slice(), trades: P.log.filter(x => ['buy', 'sell', 'bet', 'invest'].includes(x.t)).length,
  };
}
