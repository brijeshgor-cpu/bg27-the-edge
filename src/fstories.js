// Football storylines and sports outlets (owner, news engine #3): the "learn whom to trust" layer for sports.
// - An outlet claims a club's top scorer or first-choice centre-back is injured, one to three days before the club's next
//   match. Other outlets follow it up (supporting or doubting the claim) each morning until the match.
// - Whether it's true is drawn when it opens, from the outlet's reliability: fixed for the game, hidden. Each outlet's
//   record (how its claims turned out) builds up publicly.
// - The bookmaker prices the claim at the outlet type's usual reliability, under-reacts to follow-ups (a quarter of their
//   weight) and only partly allows for injuries, as with one-off team news. Team news comes out after the odds are set:
//   the next morning's team sheet says whether he played. So reading the storyline carefully is worth something.
// Nothing labels a story good or bad, true or false, until the team sheet (owner's rule).
import { rng, normal, pick } from './rng.js';
import { SOURCES } from './data.js';
import { fixturesFor } from './football.js';

export const F_OUTLETS = [
  { id: 'touch', name: 'Touchline Times', kind: 'Newspaper', src: 'analyst', rel: 0.74 },
  { id: 'mwire', name: 'Matchday Wire', kind: 'News agency', src: 'analyst', rel: 0.66 },
  { id: 'back', name: 'The Back Page', kind: 'Tabloid', src: 'rumour', rel: 0.5 },
  { id: 'terr', name: 'Terrace Talk', kind: 'Fan site', src: 'rumour', rel: 0.38 },
];
const P_SUP = { real: 0.8, fake: 0.25 }; // chance a follow-up supports the claim
export const F_LR = { sup: Math.log(P_SUP.real / P_SUP.fake), doubt: Math.log((1 - P_SUP.real) / (1 - P_SUP.fake)) };
const MKT_W = 0.25, BOOK_W = 0.5;
// A key player matters more than a one-off report's player (football.js INJ: att 0.14, def 0.12 on log goals).
export const F_EFF = { att: 0.3, def: 0.26 }; // the bookmaker takes a quarter of each follow-up and half the claimed effect
const lg = p => Math.log(p / (1 - p)), sg = x => 1 / (1 + Math.exp(-x));
const poss = n => n.endsWith('s') ? n + "'" : n + "'s";

const WHO = { att: 'top scorer', def: 'first-choice centre-back' };
const LINES = {
  open: [['{Tp} {who} limps out of training', 'He was seen holding the back of his leg before heading inside.'],
    ['{Tp} {who} a doubt for the {opp} game', 'He is said to have picked up a knock in training.'],
    ['Fitness worry for {Tp} {who}', 'He missed a session and is said to be having a scan.']],
  yes: [['{Tp} {who} misses training again', 'He was not seen with the squad this morning.'],
    ['{T} manager won\'t put a timescale on {who}\'s return', '"We\'ll see how he is," the manager said.'],
    ['{Tp} {who} seen wearing a protective boot', 'Photos from the training ground are doing the rounds.']],
  no: [['{Tp} {who} back in full training', 'He took part in the whole session, pictures show.'],
    ['{T} manager says the {who} is fine', 'The knock was nothing serious, he told reporters.'],
    ['{Tp} {who} expected to start against {opp}', 'He was seen running through set pieces with the first team.']],
  missed: [['{Tp} {who} missed the {opp} match', 'He was not in the matchday squad.']],
  played: [['{Tp} {who} started against {opp}', 'He was named in the starting line-up.']],
};

export function initFStories(W) {
  const r = rng(W.seed, 'foutlets');
  W.fOutlets = F_OUTLETS.map(o => ({ ...o, rel: Math.max(0.25, Math.min(0.9, o.rel + 0.15 * Math.max(-1.5, Math.min(1.5, normal(r))))) }));
  W.fthreads = [];
}

// The match a club plays on day D, with its id as openMatches will make it.
function fixtureOf(W, D, team) {
  const i = fixturesFor(W, D).findIndex(([h, a]) => h === team || a === team);
  if (i < 0) return null;
  const [h, a] = fixturesFor(W, D)[i];
  return { id: `m${D}-${i}`, opp: h === team ? a : h };
}

const fillF = (W, th, s) => s.replace(/\{Tp\}/g, poss(W.teams[th.team].name)).replace(/\{T\}/g, W.teams[th.team].name)
  .replace(/\{who\}/g, WHO[th.kind]).replace(/\{opp\}/g, W.teams[th.opp].name);

// Each morning, before the odds: endings (yesterday's team sheet), follow-ups and new claims.
export function stepFStories(W, item) {
  const d = W.day, r = rng(W.seed, 'fth:' + d), news = [];
  const mk = (th, line, o) => item(W, { type: 'football', head: fillF(W, th, line[0]), desc: fillF(W, th, line[1]), team: th.team, th: th.tid, rel: [th.mid], ...o });
  for (const th of W.fthreads) {
    if (th.done || d <= th.start) continue;
    if (d > th.D) { // the team sheet: he played or he didn't
      th.end = th.real ? 'confirmed' : 'denied';
      th.done = true;
      const it = mk(th, pick(r, LINES[th.real ? 'missed' : 'played']), { src: 'data', stage: 'end', end: th.end, dir: th.real ? 1 : -1 });
      news.push(it);
      th.steps.push({ d, end: th.end, n: it.id });
      continue;
    }
    if (r() < (d === th.D ? 0.85 : 0.7)) { // a follow-up (most likely on match day)
      const sup = r() < (th.real ? P_SUP.real : P_SUP.fake), o = pick(r, W.fOutlets);
      const it = mk(th, pick(r, LINES[sup ? 'yes' : 'no']), { src: o.src, out: o.id, stage: 'dev', dir: sup ? 1 : -1 });
      news.push(it);
      th.steps.push({ d, sup, out: o.id, n: it.id });
      th.lo += MKT_W * (sup ? F_LR.sup : F_LR.doubt);
      th.lk += sup ? F_LR.sup : F_LR.doubt;
      th.li += sup ? F_LR.sup : F_LR.doubt;
    }
  }
  // new claims: up to two a morning, about a club with no open storyline, for a match one to three days ahead
  const n = (r() < 0.6 ? 1 : 0) + (r() < 0.25 ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const ahead = W.mdays.filter(x => x > d && x <= Math.min(d + 3, W.days)); // one to three days ahead
    if (!ahead.length) break;
    const D = pick(r, ahead);
    const free = W.teams.filter(t => !W.fthreads.some(x => !x.done && x.team === t.id));
    if (!free.length) break;
    const team = pick(r, free).id, kind = r() < 0.5 ? 'att' : 'def', o = pick(r, W.fOutlets), fx = fixtureOf(W, D, team);
    if (!fx) continue;
    const th = { tid: `f${d}-${i}`, team, kind, D, mid: fx.id, opp: fx.opp, out: o.id, src: o.src, start: d, real: r() < o.rel, pReal: o.rel,
      lo: lg(SOURCES[o.src].rel), lk: lg(SOURCES[o.src].rel), li: lg(o.rel), steps: [], done: false };
    W.fthreads.push(th);
    const it = mk(th, pick(r, LINES.open), { src: o.src, out: o.id, stage: 'new', dir: 1 });
    news.push(it);
    th.steps.push({ d, open: true, out: o.id, n: it.id });
  }
  return news;
}

// The injuries a storyline puts into today's match: wB is what the bookmaker allows for, wF what was knowable (the outlet
// type's usual reliability and every follow-up at full weight).
export function fInjuries(W, m) {
  return (W.fthreads || []).filter(th => th.D === W.day && th.mid === m.id)
    .map(th => ({ team: th.team, kind: th.kind, src: th.src, real: th.real, th: th.tid, eff: F_EFF[th.kind], wB: BOOK_W * sg(th.lo), wF: sg(th.lk) }));
}

// Public record of each sports outlet: claims it made and how they turned out, and how its follow-ups pointed.
export function fOutletRecord(W) {
  const rec = Object.fromEntries((W.fOutlets || []).map(o => [o.id, { o, opened: 0, conf: 0, deny: 0, open: 0, fu: 0, fuRight: 0 }]));
  for (const th of W.fthreads || []) {
    const R = rec[th.out];
    R.opened++;
    if (!th.done) R.open++; else R[th.end === 'confirmed' ? 'conf' : 'deny']++;
    for (const s of th.steps) if (s.sup != null && th.done) { const x = rec[s.out]; x.fu++; if (s.sup === (th.end === 'confirmed')) x.fuRight++; }
  }
  return Object.values(rec);
}
