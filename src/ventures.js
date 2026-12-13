// Property projects and start-up rounds, redesigned for a 30-day game: you commit money during a short
// funding window, can't sell, and get paid on a stated day (always by day 30). Each has a hidden health
// (a latent state in W.lat, shared with the prediction markets) that drifts daily and decides the outcome.
// Progress reports in the news are noisy readings of it.
import { rng, normal, shuffle, Phi } from './rng.js';
import { DEVELOPERS, PLACES, SCHEMES, PROP_TYPES, STARTUPS } from './data.js';
import { LAT_STEP, LAT_NOISE } from './predictions.js';

const WINDOW = 4; // days a round is open for investment

export const PROP_OUT = [
  { min: 0, label: 'Completed on time', mult: v => 1 + v.ret },
  { min: -0.8, label: 'Completed late, at a lower return', mult: v => 1 + v.ret * 0.3 },
  { min: -1.6, label: 'Cost overrun: part of the money lost', mult: () => 0.85 },
  { min: -Infinity, label: 'Developer in administration', mult: () => 0.45 },
];
export const SU_OUT = [
  { min: 1, label: 'Raised at a much higher valuation', mult: () => 3 },
  { min: 0.1, label: 'Raised at a higher valuation', mult: () => 1.4 },
  { min: -0.7, label: 'Flat round: no gain', mult: () => 1 },
  { min: -1.5, label: 'Down round', mult: () => 0.4 },
  { min: -Infinity, label: 'Shut down', mult: () => 0 },
];
const RISK_ADJ = { Low: 0.35, Medium: 0, High: -0.35 };
const RISK_RET = { Low: [0.05, 0.07], Medium: [0.08, 0.1], High: [0.11, 0.14] };
const RATE_W = { apartments: 0.6, 'student housing': 0.5, offices: 1, 'a logistics warehouse': 0.4, 'a retail park': 1, 'later-living homes': 0.7 };
const COMP_ADJ = { Crowded: -0.25, 'Some rivals': 0, 'Few rivals': 0.2 };
const MILESTONES = ['Series A funding round', 'Pilot with a major customer', 'Next funding round', 'Launch and first-month sales review'];

export const outcomes = v => (v.kind === 'property' ? PROP_OUT : SU_OUT);

export function initVentures(W) {
  const r = rng(W.seed, 'ventures');
  const devs = shuffle(r, DEVELOPERS).map(name => {
    const rep = 0.55 + 0.4 * r(), n = 6 + Math.floor(r() * 10);
    let k = 0;
    for (let i = 0; i < n; i++) if (r() < rep) k++;
    return { name, rep, n, k };
  });
  const places = shuffle(r, PLACES), schemes = shuffle(r, SCHEMES), types = shuffle(r, PROP_TYPES);
  W.ventures = [];
  [1, 4, 8, 12, 16, 20].forEach((open, i) => {
    const dev = devs[i % devs.length], risk = ['Low', 'Medium', 'High'][Math.floor(r() * 3)];
    const type = types[i % types.length];
    const start = open + WINDOW, term = Math.max(4, Math.min(9, 30 - start, 5 + Math.floor(r() * 5)));
    const [lo, hi] = RISK_RET[risk];
    const v = {
      id: 'pr' + (i + 1), kind: 'property', name: `${schemes[i]}, ${places[i]}`, place: places[i], type, dev, risk,
      ret: Math.round((lo + (hi - lo) * r()) * 1000) / 1000, min: [500, 1000, 2000][Math.floor(r() * 3)] * 100,
      raise: Math.round((2 + 18 * r()) * 10) / 10, open, close: open + WINDOW - 1, day: Math.min(30, start + term),
      rateW: RATE_W[type] || 0.7,
    };
    const Q = 0.55 + 1.4 * (dev.rep - 0.75) + RISK_ADJ[risk] + 0.55 * normal(r);
    W.ventures.push(v);
    addLat(W, v, Q);
  });
  shuffle(r, STARTUPS).slice(0, 5).forEach((su, i) => {
    const open = [2, 7, 12, 17, 22][i], exp = r() < 0.45, comp = ['Crowded', 'Some rivals', 'Few rivals'][Math.floor(r() * 3)];
    const start = open + WINDOW, day = Math.min(30, start + 4 + Math.floor(r() * 5));
    const Q = -0.5 + (exp ? 0.3 : -0.15) + COMP_ADJ[comp] + 0.75 * normal(r);
    const rev = Math.max(0, Math.round(Math.exp(3.2 + 0.5 * Q + 0.6 * normal(r))));
    const v = {
      id: 'su' + (i + 1), kind: 'startups', name: su.name, sector: su.sector, what: su.what,
      team: exp ? 'Experienced founders who have built a company before' : 'First-time founders',
      comp, rev, growth: Math.round((6 + 8 * Q + 6 * normal(r))), raise: Math.round((1 + 6 * r()) * 10) / 10,
      val: 0, milestone: MILESTONES[Math.floor(r() * MILESTONES.length)], min: 25000,
      open, close: open + WINDOW - 1, day, rateW: 0,
    };
    v.val = Math.round(v.raise * (4 + 4 * r()) * 10) / 10;
    W.ventures.push(v);
    addLat(W, v, Q);
  });
}

function addLat(W, v, Q) {
  W.lat['v:' + v.id] = { key: 'v:' + v.id, co: null, venture: v.id, day: v.day, start: v.open, Q, reads: [], size: 0, kind: v.kind === 'property' ? 'prop' : 'startup', rateW: v.rateW };
  v.lat = 'v:' + v.id;
}

export function status(W, v) {
  if (v.res) return 'done';
  return W.day < v.open ? 'soon' : W.day <= v.close ? 'open' : 'running';
}

// Chance of each outcome and the expected multiple, from a view of the hidden health on the current morning.
export function outlook(W, v, Q = W.lat[v.lat].Q, extraVar = 0) {
  const h = Math.max(0, v.day - W.day + 1);
  const sd = Math.sqrt(LAT_STEP ** 2 * h + LAT_NOISE ** 2 + extraVar);
  const outs = outcomes(v);
  let prev = 0, E = 0;
  const p = outs.map(o => {
    const pAbove = o.min === -Infinity ? 1 : 1 - Phi((o.min - Q) / sd); // chance the final reading clears this band
    const x = Math.max(0, pAbove - prev);
    prev = pAbove;
    return x;
  });
  outs.forEach((o, i) => { E += p[i] * o.mult(v); });
  return { p, E };
}

// Close: settle what's due today from the latent's final reading (set by closePreds).
export function closeVentures(W) {
  const out = [];
  for (const v of W.ventures) {
    if (v.res || v.day !== W.day) continue;
    const z = W.lat[v.lat].surprise;
    const o = outcomes(v).find(x => z > x.min);
    v.res = { label: o.label, mult: o.mult(v) };
    out.push(v);
  }
  return out;
}
