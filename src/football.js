// A fictional 10-team league. Each team has hidden attack and defence strengths; goals follow a Poisson
// model, so results are sampled, never chosen. The bookmaker sees each team with a persistent error and
// only partly prices in injury news.
import { rng, normal, poisson } from './rng.js';
import { TEAMS, SOURCES, MARGIN } from './data.js';

const BASE = Math.log(1.3), HOME = 0.22;
const INJ = { att: 0.14, def: 0.12 };

export const isMatchDay = d => d % 7 !== 0; // rest days 7, 14, 21, 28

export function initLeague(W) {
  const r = rng(W.seed, 'teams');
  W.teams = TEAMS.map(([name, short], id) => ({
    id, name, short, a: 0.17 * normal(r), d: 0.15 * normal(r), ba: 0.08 * normal(r), bd: 0.07 * normal(r),
    P: 0, W: 0, D: 0, L: 0, GF: 0, GA: 0, Pts: 0, form: [], xgf: [], xga: [],
  }));
  W.rounds = circle(TEAMS.length);
  W.mdays = [];
  for (let d = 1; d <= W.days; d++) if (isMatchDay(d)) W.mdays.push(d);
  W.played = [];
  W.matches = [];
  for (let k = 0; k < 5; k++) { // five rounds before day 1, for form and the table
    const ms = makeMatches(W, -4 + k, k);
    for (const m of ms) playMatch(W, m);
  }
}

function circle(n) {
  const ids = [...Array(n).keys()], out = [];
  for (let r = 0; r < n - 1; r++) {
    const pr = [];
    for (let i = 0; i < n / 2; i++) { const a = ids[i], b = ids[n - 1 - i]; pr.push((r + i) % 2 ? [b, a] : [a, b]); }
    out.push(pr);
    ids.splice(1, 0, ids.pop());
  }
  return out;
}

function pairsFor(W, k) {
  const pr = W.rounds[k % W.rounds.length];
  return Math.floor(k / W.rounds.length) % 2 ? pr.map(([a, b]) => [b, a]) : pr;
}

export function fixturesFor(W, d) {
  const i = W.mdays.indexOf(d);
  return i < 0 ? [] : pairsFor(W, 5 + i);
}

function makeMatches(W, d, k, withNews) {
  const r = rng(W.seed, 'inj:' + d);
  return pairsFor(W, k).map(([h, a], i) => {
    const inj = [];
    if (withNews) for (const t of [h, a]) {
      if (r() < 0.13) {
        const kind = r() < 0.5 ? 'att' : 'def', src = r() < 0.5 ? 'confirmed' : 'rumour';
        inj.push({ team: t, kind, src, real: r() < SOURCES[src].rel });
      }
    }
    return { id: `m${d}-${i}`, day: d, h, a, inj };
  });
}

// Expected goals for a match. view: 'true' (real injuries), 'book' (bookmaker), or a list of realness flags.
export function lambdas(W, m, view, flags) {
  const H = W.teams[m.h], A = W.teams[m.a];
  let ah = H.a, dh = H.d, aa = A.a, da = A.d;
  if (view === 'book') { ah += H.ba; dh += H.bd; aa += A.ba; da += A.bd; }
  m.inj.forEach((j, i) => {
    const eff = j.eff ?? INJ[j.kind];
    const w = view === 'book' ? (j.wB ?? 0.5 * SOURCES[j.src].rel) : view === 'true' ? (j.real ? 1 : 0) : (flags[i] ? 1 : 0);
    const isH = j.team === m.h;
    if (j.kind === 'att') { if (isH) ah -= eff * w; else aa -= eff * w; }
    else { if (isH) dh -= eff * w; else da -= eff * w; }
  });
  const nb = view === 'book' ? m.bookNoise || 0 : 0;
  return [Math.exp(BASE + HOME + ah - da + nb), Math.exp(BASE + aa - dh - nb)];
}

function pmf(l, k) { let p = Math.exp(-l); for (let i = 1; i <= k; i++) p *= l / i; return p; }
export function probs3(lh, la) {
  let h = 0, d = 0, a = 0;
  for (let i = 0; i < 11; i++) for (let j = 0; j < 11; j++) {
    const p = pmf(lh, i) * pmf(la, j);
    if (i > j) h += p; else if (i === j) d += p; else a += p;
  }
  const t = h + d + a;
  return [h / t, d / t, a / t];
}

export function toOdds(p) {
  return p.map(x => Math.min(50, Math.max(1.01, Math.floor(100 / (x * (1 + MARGIN))) / 100)));
}

// Morning: today's matches, injury news and the bookmaker's odds.
// extra(m): injuries from football storylines (fstories.js); they replace a one-off report on the same player.
export function openMatches(W, extra) {
  const d = W.day, i = W.mdays.indexOf(d);
  W.matches = i < 0 ? [] : makeMatches(W, d, 5 + i, true);
  if (extra) for (const m of W.matches) for (const j of extra(m)) { m.inj = m.inj.filter(x => !(x.team === j.team && x.kind === j.kind)); m.inj.push(j); }
  const r = rng(W.seed, 'book:' + d);
  for (const m of W.matches) {
    m.bookNoise = 0.03 * normal(r);
    m.pM = probs3(...lambdas(W, m, 'book'));
    m.odds = toOdds(m.pM);
    m.lam = lambdas(W, m, 'true');
    m.pT = probs3(...m.lam);
    m.pF = fairProbs(W, m);
    m.outs = ['Home win', 'Draw', 'Away win'];
  }
}

// What was knowable: true strengths, with each injury report weighted by its source's reliability.
function fairProbs(W, m) {
  const n = m.inj.length;
  if (!n) return m.pT;
  const out = [0, 0, 0];
  for (let mask = 0; mask < 1 << n; mask++) {
    let w = 1;
    const flags = m.inj.map((j, i) => { const on = !!(mask & (1 << i)); const q = j.wF ?? SOURCES[j.src].rel; w *= on ? q : 1 - q; return on; });
    const p = probs3(...lambdas(W, m, flags, flags));
    for (let k = 0; k < 3; k++) out[k] += w * p[k];
  }
  return out;
}

function playMatch(W, m) {
  const lam = m.lam || lambdas(W, m, 'true');
  const r = rng(W.seed, 'match:' + m.id);
  const g = [poisson(r, lam[0]), poisson(r, lam[1])];
  const xg = lam.map(l => Math.round(l * Math.exp(0.22 * normal(r)) * 10) / 10);
  m.g = g; m.xg = xg;
  m.res = g[0] > g[1] ? 0 : g[0] === g[1] ? 1 : 2;
  const H = W.teams[m.h], A = W.teams[m.a];
  for (const [T, f, a, xf, xa] of [[H, g[0], g[1], xg[0], xg[1]], [A, g[1], g[0], xg[1], xg[0]]]) {
    T.P++; T.GF += f; T.GA += a;
    const o = f > a ? 'W' : f === a ? 'D' : 'L';
    T[o]++; T.Pts += o === 'W' ? 3 : o === 'D' ? 1 : 0;
    T.form = [...T.form, o].slice(-5);
    T.xgf = [...T.xgf, xf].slice(-5);
    T.xga = [...T.xga, xa].slice(-5);
    T.ba *= 0.97; T.bd *= 0.97; // the bookmaker slowly learns
  }
  W.played.push({ id: m.id, day: m.day, h: m.h, a: m.a, g, xg });
}

export function closeMatches(W) {
  for (const m of W.matches) playMatch(W, m);
  return W.matches;
}

export function table(W) {
  return W.teams.slice().sort((x, y) => y.Pts - x.Pts || (y.GF - y.GA) - (x.GF - x.GA) || y.GF - x.GF || x.name.localeCompare(y.name));
}
