// Headless simulation: plays many complete games with simple bots and checks fairness, calibration,
// accounting and determinism. Usage: node test/sim.mjs [games]
import { newGame, advance, buy, sell, bet, invest, netWorth, borrow, repay, loan } from '../src/engine.js';
import { status as vStatus, outlook } from '../src/ventures.js';
import { probs3, lambdas } from '../src/football.js';
import { latView } from '../src/predictions.js';
import { expectedReturn } from '../src/quality.js';
import { START_CASH, SOURCES } from '../src/data.js';
import { outletRecord, LR } from '../src/threads.js';
import { byStoryTime } from '../src/news.js';
import { runnerOf } from '../src/sports.js';

const N = +process.argv[2] || 300;
let ok = true;
const check = (name, pass, info = '') => { console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${info ? '  (' + info + ')' : ''}`); if (!pass) ok = false; };
const avg = a => a.reduce((s, x) => s + x, 0) / a.length;
const pct = (a, q) => { const b = a.slice().sort((x, y) => x - y); return b[Math.floor(q * (b.length - 1))]; };
let rs = 12345;
const rand = () => ((rs = (rs * 1103515245 + 12345) % 2147483648) / 2147483648);
const cap = G => netWorth(G) + (G.P.debt || 0); // money to work with, borrowed money included
const sellAll = G => { for (const id of Object.keys(G.P.pos)) sell(G, id); };
const opens = G => G.W.preds.filter(m => m.status === 'open' && m.day >= G.W.day);
const evs = G => (G.W.events || []).filter(e => e.day === G.W.day && e.open);
const vopen = G => G.W.ventures.filter(v => vStatus(G.W, v) === 'open' && !G.P.vent.some(x => x.ref === v.id));

// public-information estimates (what a careful player could work out)
function myMatchProbs(W, m) {
  const H = W.teams[m.h], A = W.teams[m.a], av = a => (a.length ? avg(a) : 1.3);
  let lh = Math.sqrt(av(H.xgf) * av(A.xga)) * 1.12, la = Math.sqrt(av(A.xgf) * av(H.xga)) * 0.9;
  for (const j of m.inj) {
    const w = j.src === 'confirmed' ? 0.95 : 0.5, isH = j.team === m.h;
    if (j.kind === 'att') { if (isH) lh *= 1 - 0.18 * w; else la *= 1 - 0.18 * w; }
    else { if (isH) la *= 1 + 0.2 * w; else lh *= 1 + 0.2 * w; }
  }
  return probs3(lh, la);
}

const BOTS = {
  cash: () => {},
  random: G => {
    const ids = Object.keys(G.W.A);
    if (rand() < 0.5) buy(G, ids[Math.floor(rand() * ids.length)], G.P.cash * 0.1);
    const held = Object.keys(G.P.pos);
    if (held.length && rand() < 0.3) sell(G, held[Math.floor(rand() * held.length)]);
    if (rand() < 0.5) {
      const ms = G.W.matches;
      const es = evs(G);
      if (es.length && rand() < 0.35) { const e = es[Math.floor(rand() * es.length)]; bet(G, 'sport', e.id, Math.floor(rand() * e.outs.length), G.P.cash * 0.04); }
      else if (ms.length && rand() < 0.6) { const m = ms[Math.floor(rand() * ms.length)]; bet(G, 'football', m.id, Math.floor(rand() * 3), G.P.cash * 0.05); }
    }
    const vs = vopen(G);
    if (vs.length && rand() < 0.3) { const v = vs[Math.floor(rand() * vs.length)]; invest(G, v.id, Math.max(v.min, G.P.cash * 0.05)); }
  },
  diversified: G => {
    if (G.W.day !== 1) return;
    const ids = Object.keys(G.W.A), each = G.P.cash * 0.95 / ids.length;
    for (const id of ids) buy(G, id, each);
  },
  momentum: G => {
    sellAll(G);
    const top = Object.values(G.W.A).map(a => ({ id: a.id, m: a.px / a.hist[a.hist.length - 6] - 1 })).sort((a, b) => b.m - a.m).slice(0, 3);
    for (const t of top) buy(G, t.id, cap(G) * 0.3);
  },
  highrisk: G => {
    let best = null;
    for (const m of G.W.matches) m.odds.forEach((o, i) => { if (!best || o > best.o) best = { k: 'football', id: m.id, i, o }; });
    for (const e of evs(G)) e.odds.forEach((o, i) => { if (!best || o > best.o) best = { k: 'sport', id: e.id, i, o }; });
    if (best) bet(G, best.k, best.id, best.i, cap(G) * 0.3);
  },
  research: G => {
    const W = G.W, nw = cap(G);
    sellAll(G);
    for (const s of W.shocks) {
      if (s.reg || s.src === 'rumour' || s.m <= 0) continue; // the headline's claim is public; its size is not used
      buy(G, s.targets[0].id, nw * 0.15);
    }
    for (const m of W.matches) {
      const p = myMatchProbs(W, m);
      p.forEach((x, i) => { if (x * m.odds[i] - 1 > 0.08) bet(G, 'football', m.id, i, nw * 0.02); });
    }
    // ventures: public facts plus the published progress reports (no hidden values)
    for (const v of vopen(G)) {
      const L = W.lat[v.lat], pub = latView(L);
      const prior = v.kind === 'property' ? 0.55 + 1.4 * (v.dev.k / v.dev.n - 0.75) + { Low: 0.35, Medium: 0, High: -0.35 }[v.risk]
        : -0.5 + (v.team.startsWith('Experienced') ? 0.3 : -0.15) + { Crowded: -0.25, 'Some rivals': 0, 'Few rivals': 0.2 }[v.comp];
      const est = L.reads.length ? 0.5 * prior + pub.Q : prior;
      const E = outlook(W, v, est, 0.3).E;
      if (E > 1.06 && W.day === v.close) invest(G, v.id, Math.max(v.min, nw * 0.05));
    }
  },
  // reads only public facts: each outlet's record so far, the follow-ups and how far the price has moved
  reader: G => {
    const W = G.W, nw = cap(G), want = new Map(); // id → share of net worth
    const rec = Object.fromEntries(outletRecord(W).map(x => [x.o.id, x]));
    const prior = o => { const x = rec[o]; return (4 * SOURCES[x.o.src].rel + x.conf) / (4 + x.conf + x.deny + x.fizz); };
    for (const th of W.threads) {
      if (th.dir < 0) continue;
      // a confirmed ending keeps moving for two days (public: the ending is in the news), so hold through it
      if (th.done) { if (th.end === 'confirmed' && W.day - th.steps[th.steps.length - 1].d < 2 && G.P.pos[th.id]) want.set(th.id, 0); continue; }
      let lo = Math.log(prior(th.out) / (1 - prior(th.out)));
      for (const s of th.steps) if (s.sup != null) lo += s.sup ? LR.sup : LR.doubt;
      const gap = 1 / (1 + Math.exp(-lo)) - th.lvl; // how far the evidence points past the price
      if (gap > 0.12) want.set(th.id, Math.min(0.3, 0.8 * gap)); // stake more on the clearest storylines
    }
    for (const s of W.shocks) if (s.src === 'confirmed' && s.m > 0 && !s.reg && !want.has(s.targets[0].id)) want.set(s.targets[0].id, 0.12);
    for (const id of Object.keys(G.P.pos)) if (!want.has(id)) sell(G, id);
    for (const [id, f] of [...want].sort((a, b) => b[1] - a[1])) if (!G.P.pos[id] && f > 0) buy(G, id, Math.min(G.P.cash, nw * f));
  },
  oracle: G => { // uses hidden values: an upper bound on the available edge, not a fair player
    const W = G.W, nw = cap(G);
    sellAll(G);
    for (const a of Object.values(W.A)) if (expectedReturn(W, a) > 0.02) buy(G, a.id, nw * 0.15);
    for (const m of W.matches) m.pF.forEach((x, i) => { if (x * m.odds[i] > 1.06) bet(G, 'football', m.id, i, nw * 0.03); });
    for (const e of evs(G)) e.pF.forEach((x, i) => { if (x * e.odds[i] > 1.1) bet(G, 'sport', e.id, i, nw * 0.02); });
    for (const v of vopen(G)) if (outlook(W, v).E > 1.1) invest(G, v.id, Math.max(v.min, nw * 0.05));
  },
};

// the same bots playing with the full £10,000 loan from day 1 (repaid from what's left at the end)
for (const b of ['random', 'research', 'reader', 'highrisk']) BOTS[b + '+loan'] = G => { if (G.W.day === 1) borrow(G, 1000000); BOTS[b](G); };

function play(seed, botName) {
  const G = newGame(seed);
  while (!G.W.done) {
    if (botName === 'cash') for (const v of G.W.ventures) if (G.W.day === v.open) v.openE = outlook(G.W, v).E;
    BOTS[botName](G);
    advance(G);
  }
  return G;
}

const t0 = Date.now();
const res = {}, calib = { match: [], pred: [], event: [] }, plaus = [], plausC = [], vcal = { property: [], startups: [] };
let acctErr = 0;
for (const b of Object.keys(BOTS)) res[b] = { profit: [], dq: [] };
for (let g = 0; g < N; g++) {
  const seed = 'T' + g;
  for (const b of Object.keys(BOTS)) {
    const G = play(seed, b);
    const r = G.report;
    res[b].profit.push(r.profit);
    if (r.dq != null) res[b].dq.push(r.dq);
    // accounting: rebuild cash from the log
    let cash = START_CASH;
    for (const x of G.P.log) if (x.amt != null) cash += ['buy', 'bet', 'invest', 'repay'].includes(x.t) ? -x.amt : x.amt;
    acctErr = Math.max(acctErr, Math.abs(cash - G.P.cash));
    if (b === 'cash') {
      const W = G.W;
      for (const p of W.played.filter(m => m.day >= 1)) { /* calibration from recorded probabilities below */ }
      for (const a of Object.values(W.A)) (a.kind === 'crypto' ? plausC : plaus).push(a.px / a.hist[19]);
      for (const v of W.ventures) vcal[v.kind].push([v.openE, v.res.mult]);
    }
  }
}
// calibration: replay worlds with the cash bot and record each day's true probability and outcome
for (let g = 0; g < Math.min(N, 300); g++) {
  const G = newGame('C' + g);
  while (!G.W.done) {
    const es = evs(G).map(e => ({ id: e.id, pT: e.pT.slice(), pM: e.pM.slice() }));
    const W = G.W, ms = W.matches.map(m => ({ pT: m.pT, pM: m.pM })), ps = W.preds.filter(m => m.status === 'open' && m.day === W.day).map(m => ({ id: m.id, pT: m.pT, pM: m.pM }));
    const R = advance(G);
    R.matches.forEach((m, i) => [0, 1, 2].forEach(k => calib.match.push([ms[i].pT[k], ms[i].pM[k], m.res === k ? 1 : 0])));
    for (const p of ps) { const m = W.preds.find(x => x.id === p.id); p.pT.forEach((x, k) => calib.pred.push([x, p.pM[k], m.res === k ? 1 : 0])); }
    for (const e of es) { const ev = R.events.find(x => x.id === e.id); e.pT.forEach((x, k) => calib.event.push([x, e.pM[k], ev.res === k ? 1 : 0])); }
  }
}
const secs = ((Date.now() - t0) / 1000).toFixed(1);

console.log(`\n${N} games per bot, ${secs}s\n`);
console.log('bot          mean profit   median     p10        p90     profitable  avg DQ');
for (const [b, x] of Object.entries(res)) {
  const f = v => ('£' + Math.round(v / 100)).padStart(9);
  console.log(`${b.padEnd(12)} ${f(avg(x.profit))}  ${f(pct(x.profit, 0.5))}  ${f(pct(x.profit, 0.1))}  ${f(pct(x.profit, 0.9))}   ${(x.profit.filter(v => v > 0).length / x.profit.length * 100).toFixed(0).padStart(5)}%     ${x.dq.length ? avg(x.dq).toFixed(0) : '-'}`);
}

function calTable(name, rows, idx) {
  const bins = Array.from({ length: 5 }, () => ({ n: 0, p: 0, y: 0 }));
  for (const r of rows) { const b = Math.min(4, Math.floor(r[idx] * 5)); bins[b].n++; bins[b].p += r[idx]; bins[b].y += r[2]; }
  let worst = 0;
  const parts = bins.filter(b => b.n > 50).map(b => { const pp = b.p / b.n, yy = b.y / b.n; worst = Math.max(worst, Math.abs(pp - yy)); return `${(pp * 100).toFixed(0)}%→${(yy * 100).toFixed(0)}%`; });
  console.log(`  ${name}: ${parts.join('  ')}`);
  return worst;
}
console.log('\nCalibration (predicted → happened):');
const wm = calTable('matches, true', calib.match, 0); calTable('matches, bookmaker', calib.match, 1);
const wp = calTable('predictions, true', calib.pred, 0); calTable('predictions, market', calib.pred, 1);
const we = calTable('F1, boxing, racing, true', calib.event, 0); calTable('F1, boxing, racing, bookmaker', calib.event, 1);

console.log('');
const P = res;
check('Research beats random on average', avg(P.research.profit) > avg(P.random.profit));
check('Research edge is modest (mean under 40%)', avg(P.research.profit) < 0.4 * START_CASH, '£' + Math.round(avg(P.research.profit) / 100));
check('Research is not a sure thing (loses in 10%+ of games)', P.research.profit.filter(v => v < 0).length / N >= 0.1, (P.research.profit.filter(v => v < 0).length / N * 100).toFixed(0) + '% losing');
check('High risk does not beat research on average', avg(P.highrisk.profit) < avg(P.research.profit));
check('Random loses on average (costs and margins)', avg(P.random.profit) < 0);
check('News reader beats random on average', avg(P.reader.profit) > avg(P.random.profit), '£' + Math.round(avg(P.reader.profit) / 100));
check('News reader edge is modest (mean under 40%, below the oracle)', avg(P.reader.profit) < 0.4 * START_CASH && avg(P.reader.profit) < avg(P.oracle.profit));
for (const b of ['research', 'reader']) check(`Borrowing is a real cost: ${b} keeps under twice its profit with £10,000 borrowed`, avg(P[b + '+loan'].profit) < 2 * avg(P[b].profit), `£${Math.round(avg(P[b].profit) / 100)} → £${Math.round(avg(P[b + '+loan'].profit) / 100)}`);
check('Borrowing makes random play worse (median; the mean is too noisy)', pct(P['random+loan'].profit, 0.5) < pct(P.random.profit, 0.5), `median £${Math.round(pct(P.random.profit, 0.5) / 100)} → £${Math.round(pct(P['random+loan'].profit, 0.5) / 100)}`);
check('High risk with a loan never ends below −£20,000', Math.min(...P['highrisk+loan'].profit) >= -2000000, `average £${Math.round(avg(P['highrisk+loan'].profit) / 100)}, worst £` + Math.round(Math.min(...P['highrisk+loan'].profit) / 100));
check('Accounting: the log rebuilds cash exactly', acctErr === 0, 'max error ' + acctErr + 'p');
check('Match probabilities calibrated (within 4 points)', wm < 0.04, (wm * 100).toFixed(1));
check('Prediction probabilities calibrated (within 6 points)', wp < 0.06, (wp * 100).toFixed(1));
check('F1, boxing and racing probabilities calibrated (within 4 points)', we < 0.04, (we * 100).toFixed(1));
const ext = plaus.filter(x => x > 2 || x < 0.4).length / plaus.length;
check('Prices plausible: under 2% of assets double or lose 60% in 30 days', ext < 0.02, (ext * 100).toFixed(2) + '%, range ' + Math.min(...plaus).toFixed(2) + '–' + Math.max(...plaus).toFixed(2));
for (const k of ['property', 'startups']) {
  // Tolerance from the sample: 3 standard errors of the gap (start-up payouts are lumpy, so 100 games of them are noisy),
  // and never looser than 0.05 when the sample is big enough to be tighter.
  const d = vcal[k].map(x => x[1] - x[0]), e = avg(vcal[k].map(x => x[0])), y = avg(vcal[k].map(x => x[1]));
  const se = Math.sqrt(avg(d.map(x => (x - avg(d)) ** 2)) / d.length), tol = Math.max(0.05, 3 * se);
  check(`${k} expected payout matches what happens (within ${tol.toFixed(3)}, 3 SE)`, Math.abs(e - y) < tol, `expected ×${e.toFixed(3)}, actual ×${y.toFixed(3)}, ${d.length} stakes`);
}
const extC = plausC.filter(x => x > 4 || x < 0.2).length / plausC.length;
check('Crypto volatile but plausible: under 2% of coins go beyond 0.2× to 4× in 30 days', extC < 0.02, (extC * 100).toFixed(2) + '%, mean ×' + avg(plausC).toFixed(2));
// determinism: same seed, different players, same world
const a = play('DET', 'cash'), b = play('DET', 'random'), c = play('DET', 'research');
const sig = G => JSON.stringify([Object.values(G.W.A).map(x => x.hist), G.W.played.map(m => m.g), G.W.preds.map(m => m.res), G.W.news.map(n => n.head)]);
check('Same seed gives the same world, whatever the player does', sig(a) === sig(b) && sig(b) === sig(c));
// Sports Challenge (owner): 7 days, £1,000, sports only. Random bettors lose to the margin; a bettor with the
// true chances wins; the new sports are calibrated; investing and borrowing are refused.
{
  const NS = Math.max(60, N), sr = [], so = [], sev = [], cal = [];
  let refused = true;
  for (let g = 0; g < NS; g++) {
    for (const who of ['random', 'oracle']) {
      const G = newGame('SP' + g, { mode: 'sports' });
      if (who === 'random' && g === 0) refused = !buy(G, G.W.cos[0].id, 10000).ok && !borrow(G, 10000).ok && !invest(G, G.W.ventures[0].id, 100000).ok;
      while (!G.W.done) {
        const all = [...G.W.matches.map(m => ['football', m]), ...evs(G).map(e => ['sport', e])];
        for (const [kind, m] of all) {
          const p = kind === 'football' ? m.pT : m.pT;
          if (who === 'random') { if (rand() < 0.4) bet(G, kind, m.id, Math.floor(rand() * m.odds.length), Math.min(G.P.cash, 2000)); }
          else { let bk = -1, be = 0.03; p.forEach((x, k) => { const e = x * m.odds[k] - 1; if (e > be) { be = e; bk = k; } }); if (bk >= 0) bet(G, kind, m.id, bk, Math.min(G.P.cash, 2500)); }
        }
        const R = advance(G);
        if (who === 'random') for (const e of R.events) if (!['f1', 'boxing', 'racing'].includes(e.sport)) e.pT.forEach((x, k) => cal.push([x, e.res === k ? 1 : 0]));
      }
      (who === 'random' ? sr : so).push(netWorth(G) - 100000);
      if (who === 'random') sev.push(G.report.evBets);
    }
  }
  console.log(`Sports Challenge: random mean £${(avg(sr) / 100).toFixed(0)}, true-chance bettor mean £${(avg(so) / 100).toFixed(0)} over ${NS} games`);
  const bins = [...Array(10)].map(() => [0, 0, 0]);
  for (const [p, y] of cal) { const b = bins[Math.min(9, Math.floor(p * 10))]; b[0] += p; b[1] += y; b[2]++; }
  const wc = bins.reduce((s, b) => s + (b[2] ? Math.abs(b[0] - b[1]) : 0), 0) / cal.length;
  // The margin is a fact about the odds: the expected value of random bets must be negative. The actual result swings
  // with luck, so it only has to be within 3 standard errors of that.
  const seR = Math.sqrt(avg(sr.map(x => (x - avg(sr)) ** 2)) / sr.length);
  check('Sports Challenge: random bets are worth less than they cost (the margin)', avg(sev) < 0, `expected £${(avg(sev) / 100).toFixed(0)} a game`);
  check('Sports Challenge: random betting\'s result is consistent with that (within 3 SE)', avg(sr) < avg(sev) + 3 * seR, `£${(avg(sr) / 100).toFixed(0)} a game, 3 SE £${(3 * seR / 100).toFixed(0)}`);
  check('Sports Challenge: betting with the true chances wins', avg(so) > 0, `£${(avg(so) / 100).toFixed(0)}`);
  check('New sports probabilities calibrated (within 4 points)', wc < 0.04, (wc * 100).toFixed(1) + ' on ' + cal.length + ' outcomes');
  check('Sports Challenge refuses investing and borrowing', refused);
}
// News giveaways: nothing but a story's words and its source may say whether it matters, which way it points or
// whether it's true. The lists sort with byStoryTime (the briefing, the News tab, a market's news), so its order must not
// predict a background story, a direction or a real claim; nor may headline or description length; and each wording must be
// true as often as its sources' reliability says (template mix doesn't tilt with the hidden truth).
{
  // AUC with ties counted half; 0.5 means the feature tells you nothing. Tolerance: 4 standard errors, never under 0.03.
  const auc = (a, b) => {
    const all = [...a.map(v => [v, 1]), ...b.map(v => [v, 0])].sort((x, y) => x[0] - y[0]);
    let rk = 0, sa = 0;
    for (let i = 0; i < all.length;) { let j = i; while (j < all.length && all[j][0] === all[i][0]) j++; const r = (i + j + 1) / 2; for (let k = i; k < j; k++) if (all[k][1]) sa += r; i = j; }
    return (sa - a.length * (a.length + 1) / 2) / (a.length * b.length);
  };
  const tolOf = (a, b) => Math.max(0.03, 4 * Math.sqrt((a.length + b.length + 1) / (12 * a.length * b.length)));
  const fair = (name, a, b) => { const x = auc(a, b), t = tolOf(a, b); check(`News giveaway: ${name}`, Math.abs(x - 0.5) < t, `AUC ${x.toFixed(3)}, allowed 0.5 ± ${t.toFixed(3)}, ${a.length}/${b.length} stories`); };
  const NG = Math.max(40, Math.min(N, 150));
  const fcal = [], fmatch = [], fshift = []; // fmatch: [knowable chances, bookmaker's, result] for matches with a storyline injury
  // football storylines: [knowable chance, true?, chance with the outlet's hidden reliability]
  const posBg = [], posMain = [], idxBg = [], idxMain = [], posUp = [], posDown = [], truth = [];
  for (let g = 0; g < NG; g++) {
    const G = newGame('GA' + g), W = G.W, hidden = new Map();
    while (!W.done) {
      for (const s of W.shocks || []) if (s.news) hidden.set(s.news, [s.real, s.pReal, s.m]);
      const day = W.news.filter(n => n.day === W.day && n.type !== 'result');
      const shown = day.slice().sort(byStoryTime), L = Math.max(1, shown.length - 1);
      shown.forEach((n, i) => {
        const p = i / L, raw = day.indexOf(n) / Math.max(1, day.length - 1);
        (n.bg ? posBg : posMain).push(p); (n.bg ? idxBg : idxMain).push(raw);
        if (!n.bg && n.dir) (n.dir > 0 ? posUp : posDown).push(p);
        if (hidden.has(n.id)) truth.push({ n, p, nm: W.A[n.rel[0]]?.name, real: hidden.get(n.id)[0], pr: hidden.get(n.id)[1], m: hidden.get(n.id)[2] });
      });
      const sm = W.matches.filter(m => m.inj.some(j => j.th)).map(m => [m.pF, m.pM, m.id]);
      // the storyline's own effect: the bookmaker's view with each storyline injury at what was knowable
      for (const m of W.matches.filter(m => m.inj.some(j => j.th))) { const p = probs3(...lambdas(W, { ...m, inj: m.inj.map(j => j.th ? { ...j, wB: j.wF } : j) }, 'book')); fshift.push(Math.max(...p.map((x, k) => Math.abs(x - m.pM[k])))); }
      const R = advance(G);
      for (const [pf, pm, id] of sm) fmatch.push([pf, pm, R.matches.find(x => x.id === id).res]);
    }
    // storyline openings: true with the outlet's hidden reliability
    for (const th of W.threads) { const n = W.news.find(x => x.th === th.tid && x.stage === 'new'); if (n) truth.push({ n, p: null, nm: W.A[th.id]?.name, real: th.real, pr: th.pReal, m: th.m }); }
    // sports notes: true at their source's rate; key by sport so wordings group within a sport
    for (const n of W.news.filter(x => x.type === 'sport' && x.ni != null)) { const ev = W.events.find(e => e.id === n.rel[0]), note = ev && ev.notes[n.ni]; if (note && SOURCES[note.src].rel < 1) truth.push({ n, p: null, nm: note.k >= 0 ? runnerOf(W, ev, note.k).name : null, ttl: ev.title, sp: true, real: note.real, pr: SOURCES[note.src].rel, m: 0.01 }); }
    for (const th of W.fthreads) { const n = W.news.find(x => x.th === th.tid && x.stage === 'new'); if (n) truth.push({ n, p: null, nm: W.teams[th.team].name, real: th.real, pr: th.pReal, m: 0.01 }); }
    for (const th of W.fthreads) fcal.push([1 / (1 + Math.exp(-th.lk)), th.real ? 1 : 0, 1 / (1 + Math.exp(-th.li)), SOURCES[th.src].rel]);
  }
  // The test can see a leak: the order the world makes stories in (background last) gives background stories away.
  check('News giveaway test has power: the raw creation order does reveal background stories', Math.abs(auc(idxBg, idxMain) - 0.5) > 0.3, `AUC ${auc(idxBg, idxMain).toFixed(3)}`);
  fair('list order vs background or market-moving', posBg, posMain);
  fair('list order vs direction (up or down)', posUp, posDown);
  // Truth beyond the source: real − its chance from the source's reliability has mean 0 whatever the feature, if nothing leaks.
  // z = Σ (feature − mean) × (real − p) / √Σ (feature − mean)² p(1 − p); |z| under 4.
  const resid = (name, rows, f) => {
    const xs = rows.map(f), m = avg(xs); let num = 0, den = 0;
    rows.forEach((x, i) => { num += (xs[i] - m) * ((x.real ? 1 : 0) - x.pr); den += (xs[i] - m) ** 2 * x.pr * (1 - x.pr); });
    const z = num / Math.sqrt(den);
    check(`News giveaway: ${name} vs a claim being true, beyond its source (|z| under 4)`, Math.abs(z) < 4, `z ${z.toFixed(2)}, ${rows.length} claims, ${rows.filter(x => x.real).length} true`);
  };
  resid('list order', truth.filter(x => x.p != null), x => x.p);
  resid('headline length', truth, x => x.n.head.length);
  resid('description length', truth, x => x.n.desc.length);
  // Size figures (owner): the first percentage in a story about a share follows the size of its effect, and only that.
  const fig = truth.filter(x => x.m !== 0.01).map(x => ({ ...x, f: +(((x.n.head + ' ' + x.n.desc).match(/(\d+)%/) || [])[1] || 0) })).filter(x => x.f > 0);
  // within each wording (each kind of story has its own scale): demean by headline, numbers and name taken out
  const wk = x => (x.nm ? x.n.head.split(x.nm).join('{n}') : x.n.head).replace(/£?[\d.]+(bn|m|%)?/g, '#');
  const gm = new Map(); for (const x of fig) { const k = wk(x), g = gm.get(k) || [0, 0, 0]; g[0] += Math.log(x.f); g[1] += Math.log(Math.abs(x.m)); g[2]++; gm.set(k, g); }
  const lf = fig.map(x => { const g = gm.get(wk(x)); return Math.log(x.f) - g[0] / g[2]; }), lm = fig.map(x => { const g = gm.get(wk(x)); return Math.log(Math.abs(x.m)) - g[1] / g[2]; });
  const mf = 0, mm = 0;
  const corr = lf.reduce((t, v, i) => t + (v - mf) * (lm[i] - mm), 0) / Math.sqrt(lf.reduce((t, v) => t + (v - mf) ** 2, 0) * lm.reduce((t, v) => t + (v - mm) ** 2, 0));
  check('News figures follow the size of the effect (log correlation within each wording over 0.6)', corr > 0.6, `r ${corr.toFixed(2)} on ${fig.length} stories with a % figure, ${gm.size} wordings`);
  resid('size figure', fig, x => Math.log(x.f));
  // Football storylines: the hidden-reliability chance is calibrated (the claims are true as often as the outlets'
  // reliability says) and the follow-ups carry information (the knowable chance beats the outlet type's prior alone).
  { const mp = avg(fcal.map(x => x[2])), my = avg(fcal.map(x => x[1]));
    check('Football storylines: claims are true as often as the outlets\' hidden reliability says (within 4 points)', Math.abs(mp - my) < 0.04, `predicted ${(mp * 100).toFixed(1)}%, true ${(my * 100).toFixed(1)}% of ${fcal.length}`);
    const br = f => avg(fcal.map(x => (f(x) - x[1]) ** 2));
    check('Football storylines: follow-ups carry information (knowable chance beats the source type alone, Brier)', br(x => x[0]) < br(x => x[3]), `Brier ${br(x => x[0]).toFixed(3)} vs ${br(x => x[3]).toFixed(3)}`);
    check('Football storylines matter: reading one fully moves a chance by 2+ points on average (the margin is 6%)', avg(fshift) > 0.02, `${(avg(fshift) * 100).toFixed(1)} points on ${fshift.length} matches`);
    const bm = k => avg(fmatch.map(x => x[k].reduce((t, p, i) => t + (p - (x[2] === i ? 1 : 0)) ** 2, 0)));
    check('Football storylines: what was knowable forecasts those matches better than the bookmaker (Brier)', bm(0) < bm(1), `${bm(0).toFixed(4)} vs bookmaker ${bm(1).toFixed(4)} on ${fmatch.length} matches`);
  }
  // Wording: within each headline (the company's name taken out), real claims match what the sources' reliability predicts.
  const grp = new Map();
  for (const x of truth) {
    let key = x.nm ? x.n.head.split(x.nm).join('{n}') : x.n.head;
    if (x.ttl) key = key.split(x.ttl.split(':')[0]).join('{e}').replace(/[A-Z]\. [A-Z][a-z]+/g, '{tr}').replace(/\d+/g, '#');
    if (x.sp) key = x.n.sport + ': ' + key;
    const gv = grp.get(key) || { n: 0, real: 0, exp: 0, v: 0 }; gv.n++; gv.real += x.real ? 1 : 0; gv.exp += x.pr; gv.v += x.pr * (1 - x.pr); grp.set(key, gv);
  }
  const zs = [...grp.entries()].filter(([, g]) => g.n >= 40).map(([k, g]) => [k, (g.real - g.exp) / Math.sqrt(g.v), g.n]);
  const worst = zs.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0] || ['-', 0, 0];
  check('News giveaway: no wording is true more or less often than its sources predict (|z| under 4)', Math.abs(worst[1]) < 4, `${zs.length} wordings with 40+ stories, worst "${worst[0]}" z ${worst[1].toFixed(2)} on ${worst[2]}`);
}
process.exit(ok ? 0 : 1);
