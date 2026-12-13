// Property projects and start-up rounds, redesigned for a 30-day game: you commit money during a short
// funding window, can't sell, and get paid on a stated day (always by day 30). Each has a hidden health
// (a latent state in W.lat, shared with the prediction markets) that drifts daily and decides the outcome.
// Progress reports in the news are noisy readings of it.
import { rng, normal, shuffle, pick, Phi } from './rng.js';
import { DEVELOPERS, PLACES, SCHEMES, PROP_TYPES, STARTUPS, PROP_INFO, CITY_INFO } from './data.js';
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
    propProfile(W, v, Q);
    W.ventures.push(v);
    addLat(W, v, Q);
  });
  shuffle(r, STARTUPS).slice(0, 5).forEach((su, i) => {
    const open = [2, 7, 12, 17, 22][i], exp = r() < 0.45, comp = ['Crowded', 'Some rivals', 'Few rivals'][Math.floor(r() * 3)];
    const start = open + WINDOW, day = Math.min(30, start + 4 + Math.floor(r() * 5));
    const Q = -0.5 + (exp ? 0.3 : -0.15) + COMP_ADJ[comp] + 0.75 * normal(r);
    const rev = Math.max(0, Math.round(Math.exp(3.2 + 0.5 * Q + 0.6 * normal(r))));
    const v = {
      id: 'su' + (i + 1), kind: 'startups', name: su.name, sector: su.sector, what: su.what, info: su,
      team: exp ? 'Experienced founders who have built a company before' : 'First-time founders',
      comp, rev, growth: Math.round((6 + 8 * Q + 6 * normal(r))), raise: Math.round((1 + 6 * r()) * 10) / 10,
      val: 0, milestone: MILESTONES[Math.floor(r() * MILESTONES.length)], min: 25000,
      open, close: open + WINDOW - 1, day, rateW: 0,
    };
    v.val = Math.round(v.raise * (4 + 4 * r()) * 10) / 10;
    profile(W, v, exp, Q);
    W.ventures.push(v);
    addLat(W, v, Q);
  });
}

// The start-up's public profile: founders, staff, customers, retention, cash runway, backers and six months of
// revenue. Its own random key, so the rest of the world doesn't change. Retention and runway are noisy
// readings of its health (public facts any investor would see); the rest is background.
const FIRST = ['Priya', 'Tom', 'Aisha', 'Callum', 'Mei', 'Owen', 'Sofia', 'Daniel', 'Grace', 'Ravi', 'Hannah', 'Kwame', 'Lucy', 'Marek', 'Zara', 'Ellis'];
const LAST = ['Shah', 'Hughes', 'Okafor', 'Reid', 'Chen', 'Price', 'Moretti', 'Byrne', 'Adeyemi', 'Walsh', 'Kaur', 'Novak', 'Fraser', 'Lindqvist', 'Bennett', 'Rahman'];
const PAST_EXP = ['sold a payments company in 2021', 'built and sold a logistics app', 'was an early engineer at a well-known tech firm, then founded a start-up that was bought', 'ran a business that grew to 200 staff'];
const PAST_NEW = ['joined straight from a PhD', 'spent six years as a management consultant', 'was a product manager at a large bank', 'worked in the industry it now sells to'];
const FUNDS = { good: ['Northgate Ventures (a well-known fund)', 'Halcyon Capital (backed several big successes)'], mid: ['Angel investors from the industry', 'A regional growth fund', 'A university spin-out fund'] };
function profile(W, v, exp, Q) {
  const r = rng(W.seed, 'suinfo:' + v.id);
  const n1 = pick(r, FIRST), n2 = pick(r, FIRST.filter(x => x !== n1));
  v.founders = [[`${n1} ${pick(r, LAST)}`, 'Chief executive', exp ? pick(r, PAST_EXP) : pick(r, PAST_NEW)], [`${n2} ${pick(r, LAST)}`, 'Chief technology officer', pick(r, PAST_NEW)]];
  v.founded = 2026 - 1 - Math.floor(r() * 4);
  v.staff = Math.max(4, Math.round(8 + v.raise * 4 + 6 * r()));
  v.cust = Math.max(3, Math.round(v.rev * (0.6 + 1.6 * r()) / (['Health tech', 'Robotics', 'AI', 'Climate tech'].includes(v.sector) ? 8 : 0.4)));
  v.retn = Math.round(Math.min(98, Math.max(55, 76 + 4 * Q + 8 * normal(r))));
  v.runway = Math.round(Math.min(24, Math.max(3, 9 + 1.6 * Q + 4 * normal(r))));
  v.backers = [r() < 0.35 + (exp ? 0.25 : 0) ? pick(r, FUNDS.good) : pick(r, FUNDS.mid)];
  v.stage = v.raise < 3 ? 'Seed' : 'Series A';
  const g = v.growth / 100, hist = [v.rev];
  for (let i = 0; i < 5; i++) hist.unshift(Math.max(0, Math.round(hist[0] / Math.max(0.6, 1 + g + 0.05 * normal(r)))));
  v.revHist = hist;
}

// A property scheme's public profile: size and value, its niche, how much is pre-sold or pre-let, the building
// contract, the cost contingency, loan-to-value and the security. Its own random key, so the world doesn't change.
// Pre-sales, contingency and the contract type are noisy readings of how the project is really set up.
const STAGES = { Low: ['Planning granted and the site cleared', 'Foundations complete'], Medium: ['Planning granted; groundworks starting', 'Site cleared; contractor appointed'], High: ['Planning granted with conditions still to meet', 'Site being cleared; contamination survey under way'] };
const DEV_YEARS = { Low: [15, 35], Medium: [8, 20], High: [3, 12] };
function propProfile(W, v, Q) {
  const r = rng(W.seed, 'prinfo:' + v.id), I = PROP_INFO[v.type] || PROP_INFO.apartments, [lvl, cityLine] = CITY_INFO[v.place] || [1, ''];
  v.info = I; v.cityLine = cityLine;
  v.units = Math.round(I.units[0] + (I.units[1] - I.units[0]) * r());
  v.gdv = Math.round(v.units * I.per * lvl * (0.9 + 0.2 * r()) / 100) / 10; // £m when finished
  v.presold = Math.round(Math.min(95, Math.max(0, 35 + 10 * Q + 15 * normal(r))));
  v.cont = Math.round(Math.min(12, Math.max(2, 6 + 1.5 * Q + 2.5 * normal(r))));
  v.fixed = r() < 0.45 + 0.12 * Q;
  v.ltv = Math.round(Math.min(80, Math.max(50, { Low: 58, Medium: 66, High: 73 }[v.risk] + 4 * normal(r))));
  v.charge = v.ltv <= 65 || r() < 0.5 ? 'First charge over the land and buildings' : 'Second charge, behind the bank\'s loan';
  v.stage = pick(r, STAGES[v.risk]);
  const [y0, y1] = DEV_YEARS[v.risk];
  v.dev.years = v.dev.years || Math.round(y0 + (y1 - y0) * r());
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
