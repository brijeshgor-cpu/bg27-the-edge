// Prediction markets on simulated events. For each market the engine keeps four things apart:
// the true probability (hidden, from the world state), the market's estimate (from public information,
// with a lag), the displayed odds (estimate plus margin) and the sampled outcome.
import { rng, normal, Phi, shuffle } from './rng.js';
import { ECON, SOURCES } from './data.js';
import { toOdds } from './football.js';

const PRINT_SD = { I: 0.08, G: 0.12 };
const RATE_NOISE = 0.35, RATE_BAND = 0.35;
export const LAT_STEP = 0.3, LAT_NOISE = 0.45;
const LAT_WINDOW = 8;

export function initPreds(W) {
  const r = rng(W.seed, 'preds');
  const rate1 = 9 + Math.floor(r() * 3), inf1 = 5 + Math.floor(r() * 3), gdp = 15 + Math.floor(r() * 3);
  const P = [];
  for (const d of [inf1, inf1 + 14]) P.push({ id: 'inf' + d, type: 'infl', day: d });
  for (const d of [rate1, rate1 + 14]) P.push({ id: 'rate' + d, type: 'rate', day: d });
  P.push({ id: 'gdp' + gdp, type: 'gdp', day: gdp });
  // earnings markets for 8 companies, plus one approval and one launch
  const byEarn = shuffle(r, W.cos.filter(c => c.earnDay >= 4)).slice(0, 8);
  for (const c of byEarn) P.push({ id: 'earn-' + c.id, type: 'corp', kind: 'earn', co: c.id, day: c.earnDay, lat: 'earn:' + c.id });
  const ap = shuffle(r, ['HLX', 'VIR', 'SYN'])[0], la = shuffle(r, ['NXR', 'VLT', 'CTX', 'BCT'])[0];
  const apDay = 8 + Math.floor(r() * 20), laDay = 6 + Math.floor(r() * 22);
  P.push({ id: 'appr-' + ap, type: 'corp', kind: 'appr', co: ap, day: apDay, lat: 'appr:' + ap });
  P.push({ id: 'launch-' + la, type: 'corp', kind: 'launch', co: la, day: laDay, lat: 'launch:' + la });
  const up = shuffle(r, ['AUX', 'PYX', 'NMB'])[0], upDay = 10 + Math.floor(r() * 18);
  P.push({ id: 'upgrade-' + up, type: 'corp', kind: 'upgrade', co: up, day: upDay, lat: 'upgrade:' + up });
  for (const m of P) { m.open = Math.max(1, m.day - 7); m.status = 'soon'; }
  W.preds = P.sort((a, b) => a.day - b.day);
  // hidden latent states: one per company's earnings, plus the approval and launch
  W.lat = {};
  const add = (key, co, day, size, kind) => {
    const lr = rng(W.seed, 'lat0:' + key);
    W.lat[key] = { key, co, day, start: Math.max(1, day - LAT_WINDOW), Q: normal(lr), reads: [], size, kind, mE: 0 };
  };
  for (const c of W.cos) add('earn:' + c.id, c.id, c.earnDay, 0.025, 'earn');
  add('appr:' + ap, ap, apDay, 0.1, 'appr');
  add('launch:' + la, la, laDay, 0.05, 'launch');
  add('upgrade:' + up, up, upDay, 0.12, 'upgrade');
}

// AR(1) forecast h days ahead: mean and variance.
function arF(x, e, h) {
  const a = Math.pow(1 - e.k, h);
  return { m: e.mu + (x - e.mu) * a, v: (e.s * e.s * (1 - a * a)) / (1 - (1 - e.k) ** 2) };
}

// Probabilities for each outcome, from a view of the state: { I, G, extraVar } for macro, { Q, extraVar } for corporate.
function probsFrom(W, m, view) {
  const h = m.day - W.day + 1;
  if (m.type === 'infl' || m.type === 'gdp') {
    const k = m.type === 'infl' ? 'I' : 'G';
    const f = arF(view[k], ECON[k], h);
    const sd = Math.sqrt(f.v + PRINT_SD[k] ** 2 + (view.extraVar || 0));
    const yes = 1 - Phi((m.thr - f.m) / sd);
    return [yes, 1 - yes];
  }
  if (m.type === 'rate') {
    const fi = arF(view.I, ECON.I, h), fg = arF(view.G, ECON.G, h);
    const mz = fi.m - 2.6 + 0.8 * (fg.m - 1.2);
    const sd = Math.sqrt(fi.v + 0.64 * fg.v + RATE_NOISE ** 2 + (view.extraVar || 0) * 1.64);
    const cut = Phi((-RATE_BAND - mz) / sd), hike = 1 - Phi((RATE_BAND - mz) / sd);
    return [cut, 1 - cut - hike, hike];
  }
  const sd = Math.sqrt(LAT_STEP ** 2 * h + LAT_NOISE ** 2 + (view.extraVar || 0));
  const yes = Phi(view.Q / sd);
  return [yes, 1 - yes];
}

export function trueProbs(W, m) {
  return m.type === 'corp' ? probsFrom(W, m, { Q: W.lat[m.lat].Q }) : probsFrom(W, m, { I: W.e.I, G: W.e.G });
}

// The market's view: macro from the average of the last three public trackers; corporate from the
// published readings (a simple Bayesian average, prior centred on zero).
function marketView(W, m) {
  if (m.type === 'corp') return latView(W.lat[m.lat]);
  const avg = k => { const t = W.track[k].slice(-3); return t.reduce((s, x) => s + x.v, 0) / t.length; };
  return { I: avg('I'), G: avg('G'), extraVar: 0.15 ** 2 / 3 };
}

export function latView(L) {
  let prec = 1, sum = 0;
  for (const x of L.reads) { prec += 1 / x.sd ** 2; sum += x.v / x.sd ** 2; }
  return { Q: sum / prec, extraVar: 1 / prec };
}

// Morning: open markets whose window starts today, publish readings, update the market's estimates and odds.
export function openPreds(W) {
  const d = W.day;
  for (const m of W.preds) {
    if (m.status === 'settled') continue;
    if (d < m.open) continue;
    if (m.status === 'soon') {
      m.status = 'open';
      setQuestion(W, m);
    }
    const pNew = probsFrom(W, m, marketView(W, m));
    m.pM = m.pM ? m.pM.map((x, i) => 0.5 * x + 0.5 * pNew[i]) : pNew;
    const s = m.pM.reduce((a, b) => a + b, 0);
    m.pM = m.pM.map(x => Math.max(0.01, x / s));
    m.odds = toOdds(m.pM);
    m.pT = trueProbs(W, m);
  }
}

function setQuestion(W, m) {
  const co = m.co && W.A[m.co];
  const avg = k => { const t = W.track[k].slice(-3); return t.reduce((s, x) => s + x.v, 0) / t.length; };
  if (m.type === 'infl') {
    m.thr = Math.round(arF(avg('I'), ECON.I, m.day - W.day + 1).m * 10) / 10;
    m.q = `Will inflation come in above ${m.thr.toFixed(1)}%?`; m.outs = ['Yes', 'No'];
  } else if (m.type === 'gdp') {
    m.thr = Math.round(arF(avg('G'), ECON.G, m.day - W.day + 1).m * 10) / 10;
    m.q = `Will growth come in above ${m.thr.toFixed(1)}%?`; m.outs = ['Yes', 'No'];
  } else if (m.type === 'rate') {
    m.q = `Central bank decision: where will rates go from ${W.e.R.toFixed(2)}%?`; m.outs = ['Cut', 'Hold', 'Rise'];
  } else if (m.kind === 'earn') {
    m.q = `Will ${co.name} beat profit forecasts?`; m.outs = ['Yes', 'No'];
  } else if (m.kind === 'appr') {
    m.q = `Will the regulator approve ${co.name}'s new treatment?`; m.outs = ['Yes', 'No'];
  } else if (m.kind === 'upgrade') {
    m.q = `Will the ${co.name} network upgrade go live on schedule?`; m.outs = ['Yes', 'No'];
  } else {
    m.q = `Will ${co.name} launch its new product on schedule?`; m.outs = ['Yes', 'No'];
  }
}

// Close: step the hidden latent states, then settle what's due today.
// Returns the rate surprise (percentage points) and each company's move from results.
export function closePreds(W, ctx) {
  const d = W.day;
  const earnMove = {}, results = [];
  let rateSurp = 0;
  for (const L of Object.values(W.lat)) {
    if (d < L.start || d > L.day) continue;
    const r = rng(W.seed, 'lat:' + L.key + ':' + d);
    L.Q += LAT_STEP * normal(r) - (L.rateW || 0) * (W.rateSurpPrev || 0) * 2; // property suffers when rates rise unexpectedly
    if (d === L.day) {
      const view = latView(L);
      const sdNow = Math.sqrt(LAT_NOISE ** 2 + view.extraVar);
      L.surprise = L.Q + LAT_NOISE * normal(r);
      L.beat = L.surprise > 0;
      // the price moves on the result against what the market expected
      const pBeat = Phi(view.Q / sdNow);
      const mv = L.kind === 'earn' ? L.size * (L.surprise - view.Q) : L.size * ((L.beat ? 1 : 0) - pBeat) * 2;
      if (L.co) {
        earnMove[L.co] = (earnMove[L.co] || 0) + Math.max(-0.15, Math.min(0.15, mv));
        results.push({ kind: L.kind, co: L.co, beat: L.beat, mv });
      }
    }
  }
  for (const m of W.preds) {
    if (m.status !== 'open' || m.day !== d) continue;
    const r = rng(W.seed, 'settle:' + m.id);
    if (m.type === 'infl' || m.type === 'gdp') {
      const k = m.type === 'infl' ? 'I' : 'G';
      m.print = Math.round((W.e[k] + PRINT_SD[k] * normal(r)) * 10) / 10;
      // a print exactly at the threshold counts as not above it
      m.res = m.print > m.thr ? 0 : 1;
    } else if (m.type === 'rate') {
      const z = W.e.I - 2.6 + 0.8 * (W.e.G - 1.2) + RATE_NOISE * normal(r);
      m.res = z < -RATE_BAND ? 0 : z > RATE_BAND ? 2 : 1;
      const delta = [-0.25, 0, 0.25][m.res];
      const expected = -0.25 * m.pM[0] + 0.25 * m.pM[2];
      rateSurp += delta - expected;
      m.from = W.e.R;
      W.e.R = Math.round((W.e.R + delta) * 100) / 100;
    } else {
      m.res = W.lat[m.lat].beat ? 0 : 1;
    }
    m.status = 'settled';
    results.push({ market: m.id });
  }
  W.rateSurpPrev = rateSurp;
  return { rateSurp, earnMove, results };
}

// Readings published each morning (analyst and rumour) on the hidden corporate states and the economy.
export function readings(W, r) {
  const out = [];
  for (const L of Object.values(W.lat)) {
    if (W.day < L.start || W.day > L.day) continue;
    if (r() < 0.32) {
      const src = r() < 0.6 ? 'analyst' : 'rumour';
      const sd = src === 'analyst' ? 0.6 : 1.1;
      const v = L.Q + sd * normal(r);
      L.reads.push({ d: W.day, v, sd, src });
      out.push({ L, v, src });
    }
  }
  return out;
}

export function predById(W, id) { return W.preds.find(m => m.id === id); }
export { SOURCES };
