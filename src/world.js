// The simulated world: the economy and the daily open and close. The world is a pure function of its seed
// and the day: it never reads anything the player did.
import { rng, normal } from './rng.js';
import { DAYS, ECON, SOURCES } from './data.js';
import { initAssets, closeAssets } from './stocks.js';
import { initLeague, openMatches, closeMatches } from './football.js';
import { initPreds, openPreds, closePreds, readings } from './predictions.js';
import { initVentures, closeVentures } from './ventures.js';
import { initSports, openEvents, closeEvents, sportNews } from './sports.js';
import { confReading } from './stocks.js';
import { initOutlets, stepThreads, driftToday, PRICED_AHEAD } from './threads.js';
import { initFStories, stepFStories, fInjuries } from './fstories.js';
import { latView } from './predictions.js';
import { resetIds, makeShocks, readingNews, econNews, injuryNews, resultNews, flavourNews, item } from './news.js';

export function createWorld(seed, days = DAYS) {
  const W = { seed, days, day: 1, done: false, news: [], track: { I: [], G: [] }, econHist: [], last: null };
  const r = rng(seed, 'econ0');
  const e = { I: ECON.I.mu + 0.45 * normal(r), G: ECON.G.mu + 0.45 * normal(r), C: 0.6 * normal(r), S: 0.5 * normal(r), Ru: 0 };
  e.R = Math.round((2.2 + 0.9 * (e.I - 2) + 0.4 * (e.G - 1.2)) * 4) / 4;
  e.U = 4.6 - 0.5 * (e.G - 1.3);
  W.e = e;
  for (let i = 4; i >= 1; i--) trackers(W, rng(seed, 'track-pre:' + i), 1 - i);
  initAssets(W);
  initLeague(W);
  initPreds(W);
  initVentures(W);
  initSports(W);
  initOutlets(W);
  initFStories(W);
  openDay(W);
  return W;
}

function trackers(W, r, d) {
  W.track.I.push({ d, v: W.e.I + 0.15 * normal(r) });
  W.track.G.push({ d, v: W.e.G + 0.2 * normal(r) });
}

// Morning: news, opening prices, odds.
function openDay(W, R) {
  const d = W.day, r = rng(W.seed, 'open:' + d);
  resetIds();
  if (R) W.news.push(...resultNews(W, R));
  trackers(W, r, d);
  W.econHist.push({ d, R: W.e.R, C: W.e.C, U: W.e.U, S: W.e.S });
  const { shocks, news } = makeShocks(W, r);
  W.shocks = shocks;
  W.news.push(...news);
  // opening prices take part of each claimed move
  // storylines: today's follow-ups, endings and new claims, with their price flow
  const T = stepThreads(W, item);
  W.news.push(...T.news);
  W.flow = T.flow;
  const gap = { ...T.flow.gap };
  for (const s of shocks) for (const t of s.targets) gap[t.id] = (gap[t.id] || 0) + (s.react ?? SOURCES[s.src].react) * s.m * t.w;
  for (const a of [...W.cos, ...W.com, ...W.coins]) {
    a.prev = a.close;
    a.gap = gap[a.id] || 0;
    a.px = Math.round(a.close * (1 + a.gap) * 10000) / 10000;
    a.open = a.px;
  }
  // analysts refresh target prices once a week (a noisy reading of hidden value)
  if (d % 7 === 1) {
    const tr = rng(W.seed, 'targets:' + d);
    for (const c of W.cos) { c.tPrev = c.target; c.target = Math.round(Math.exp(c.lnV + 0.08 * normal(tr)) * 100) / 100; }
  }
  for (const c of W.coins) c.confIdx.push(confReading(W, c));
  W.news.push(...stepFStories(W, item)); // football storylines, before the odds
  openMatches(W, m => fInjuries(W, m));
  W.news.push(...injuryNews(W));
  W.news.push(...readingNews(W, readings(W, r)));
  // results ahead: the price takes most of each change in what the readings say (moved by the close)
  for (const L of Object.values(W.lat)) {
    if (L.kind !== 'earn' || W.day < L.start || W.day > L.day) continue;
    const mE = PRICED_AHEAD * latView(L).Q, dm = mE - L.mE;
    if (Math.abs(dm) > 1e-9) { W.flow.close[L.co] = (W.flow.close[L.co] || 0) + L.size * dm; L.mE = mE; }
  }
  W.news.push(...econNews(W, r));
  openPreds(W);
  openEvents(W);
  W.news.push(...sportNews(W, item));
  W.news.push(...flavourNews(W)); // background stories, from their own random stream
}

// Close: the economy moves, prices close, matches are played, markets settle. Then the next morning opens.
export function closeDay(W) {
  if (W.done) return null;
  const d = W.day, r = rng(W.seed, 'close:' + d);
  const e = W.e, p = { ...e };
  e.I += ECON.I.k * (ECON.I.mu - e.I) + ECON.I.s * normal(r);
  e.G += ECON.G.k * (ECON.G.mu - e.G) + ECON.G.s * normal(r);
  e.C = 0.92 * e.C + 0.25 * normal(r) + 1.5 * (e.G - p.G);
  e.S = 0.85 * e.S + 0.35 * normal(r);
  e.U = 4.6 - 0.5 * (e.G - 1.3) + 0.03 * normal(r);
  let dRu = 0;
  for (const s of W.shocks) if (s.reg) dRu += s.real ? -Math.sign(s.m) : 0;
  e.Ru = 0.9 * e.Ru + dRu;
  const M = 0.0003 + 0.007 * normal(r) + 0.01 * (e.S - p.S);
  // the rest of each claimed move: all of it if real, back to nothing if not
  const shockClose = { ...(W.flow ? W.flow.close : {}) };
  for (const [id, x] of Object.entries(driftToday(W))) shockClose[id] = (shockClose[id] || 0) + x;
  for (const s of W.shocks) for (const t of s.targets) {
    const gap = (s.react ?? SOURCES[s.src].react) * s.m * t.w, full = s.real ? s.m * t.w : 0;
    shockClose[t.id] = (shockClose[t.id] || 0) + full * (1 - (s.drift || 0)) - gap;
    if (s.drift && full) W.drift.push({ id: t.id, x: full * s.drift, day: d + 1 });
    // a true company announcement changes what the company is worth, so it doesn't fade back
    if (s.keep && full && W.A[t.id].kind === 'share') W.A[t.id].lnV += full;
  }
  const P = closePreds(W, {});
  const ret = closeAssets(W, { M, dC: e.C - p.C, dG: e.G - p.G, dRu, rateSurp: P.rateSurp, shockClose, earnMove: P.earnMove });
  const matches = closeMatches(W);
  const ventures = closeVentures(W);
  const events = closeEvents(W);
  const divs = W.cos.filter(c => c.div && c.divDay === d).map(c => c.id);
  const settled = W.preds.filter(m => m.status === 'settled' && m.day === d);
  const R = {
    day: d, ret, M, matches: matches.map(m => ({ id: m.id, h: m.h, a: m.a, g: m.g, xg: m.xg, res: m.res, odds: m.odds, pT: m.pT, pF: m.pF })),
    preds: settled, corp: P.results.filter(x => x.co), divs, ventures, events,
  };
  W.last = R;
  W.day++;
  if (W.day > W.days) { W.done = true; W.matches = []; W.shocks = []; }
  else openDay(W, R);
  return R;
}

export function todayNews(W) { return W.news.filter(n => n.day === W.day); }
export function asset(W, id) { return W.A[id]; }
