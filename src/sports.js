// F1, boxing and horse racing: events with a field of runners. Each runner has a hidden strength; the
// winner is sampled (Gumbel-max, so win chances are a softmax of strength / tau). The bookmaker sees each
// runner with a persistent error and only partly prices in team news, ground and weather. News items
// carry the hints; some are true, some aren't, at their source's known rate.
import { rng, normal, pick, shuffle } from './rng.js';
import { SOURCES } from './data.js';
import { MORE, initMore, moreRunner, moreFit, moreProbs, moreNotes, moreOuts, moreClose, moreNoteNews } from './sports_more.js';

export const SPORTS = { f1: 'F1', boxing: 'Boxing', racing: 'Horse racing', ...Object.fromEntries(Object.entries(MORE).map(([k, v]) => [k, v.name])) };
export { MORE };
const MARGINS = { f1: 0.14, boxing: 0.06, racing: 0.16 };
const TAU = { f1: 0.42, boxing: 0.5, racing: 0.55 };
const DRAW = 0.04; // boxing draws
const F1_DAYS = [3, 8, 13, 18, 23, 28], BOX_DAYS = [4, 9, 14, 19, 24, 29];
const RACE_DAYS = [...Array(15)].map((_, i) => 1 + 2 * i); // a feature race every other day

const F1_TEAMS = ['Halberd Racing', 'Vantor', 'Stellan GP', 'Corvin', 'Ardent Motorsport'];
const F1_DRIVERS = ['Luca Varga', 'Theo Marsh', 'Iker Solano', 'Mats Lindqvist', 'Kenji Arai', 'Rafael Duarte', 'Owen Pryce', 'Felix Brandt', 'Noah Keller', 'Sami Haddad'];
const F1_GPS = [['Valmora Grand Prix', 'Street circuit, 62 laps. Overtaking is hard, so the start matters.'], ['Northbay Grand Prix', 'Fast and flowing, 53 laps. Rewards a strong car.'],
  ['Castellan Grand Prix', 'High-altitude track, 71 laps. Tough on engines.'], ['Rivage Grand Prix', 'Coastal circuit, 58 laps. Wind and sea spray make it unpredictable.'],
  ['Kestrel Park Grand Prix', 'Classic parkland track, 52 laps. Plenty of overtaking.'], ['Solenne Grand Prix', 'Night race, 61 laps. Hot and humid.']];
const BOXERS = ['Marcus Reid', 'Tomasz Wolak', 'Jamal Okafor', 'Callum Briggs', 'Rico Alvarez', 'Dmitri Volkov', 'Sean Mallory', 'Kofi Mensah', 'Lewis Hartley', 'Arturo Ruiz', 'Ben Ashworth', 'Yusuf Demir'];
const DIVS = ['Lightweight', 'Welterweight', 'Middleweight', 'Super-middleweight', 'Light-heavyweight', 'Heavyweight'];
const VENUES = ['Arena North, Manchester', 'The Dome, London', 'Riverside Hall, Glasgow', 'Harbour Arena, Cardiff', 'City Hall, Leeds', 'Exhibition Centre, Birmingham'];
const COURSES = ['Ashcombe', 'Fenwick Downs', 'Marlow Vale', 'Redcastle', 'Kingsmead', 'Holloway Park'];
const RACES = ['Stakes', 'Handicap', 'Cup', 'Trophy', 'Chase', 'Hurdle'];
const H1 = ['Silver', 'Copper', 'Midnight', 'Northern', 'Golden', 'Quiet', 'Royal', 'Wild', 'Scarlet', 'Lucky', 'Distant', 'Iron', 'Velvet', 'Storm', 'Bold', 'Misty'];
const H2 = ['Tide', 'Lane', 'Rebel', 'Echo', 'Harbour', 'Arrow', 'Legend', 'Spirit', 'Dancer', 'Comet', 'Thunder', 'Promise', 'Rose', 'Warrior', 'Charm', 'Falcon'];
const TRAINERS = ['J. Whitlow', 'M. Carrick', 'S. Abbott', 'R. Lyle', 'P. Desmond', 'A. Fairbairn', 'K. O\'Rourke', 'H. Vance'];
const GOINGS = ['Firm', 'Good', 'Soft', 'Heavy'];

const softmax = (s, tau) => { const m = Math.max(...s), e = s.map(x => Math.exp((x - m) / tau)), t = e.reduce((a, b) => a + b, 0); return e.map(x => x / t); };
const gumbel = r => -Math.log(-Math.log(Math.max(1e-12, r())));

export function toOddsM(p, margin) {
  return p.map(x => Math.min(101, Math.max(1.01, Math.floor(100 / (x * (1 + margin))) / 100)));
}

// The roster and calendar, fixed by the seed.
export function initSports(W) {
  const r = rng(W.seed, 'sports');
  const teamS = F1_TEAMS.map(() => 0.35 * normal(r));
  W.drivers = F1_DRIVERS.map((name, i) => ({ name, team: F1_TEAMS[i >> 1], s: teamS[i >> 1] + 0.22 * normal(r), b: 0.07 * normal(r), pts: 0, last: [] }));
  W.boxers = shuffle(r, BOXERS.slice()).map(name => {
    const s = 0.55 * normal(r), wins = Math.max(5, Math.round(14 + 6 * s + 5 * normal(r))), losses = Math.max(0, Math.round(2 - 2 * s + 1.5 * normal(r)));
    return { name, s, b: 0.08 * normal(r), rec: [wins, losses, Math.min(wins, Math.round(wins * (0.4 + 0.25 * r())))], last: [...Array(3)].map(() => (r() < 0.72 + 0.1 * s ? 'W' : 'L')) };
  });
  const names = new Set();
  while (names.size < 48) names.add(`${pick(r, H1)} ${pick(r, H2)}`);
  W.horses = [...names].map(name => {
    const s = 0.5 * normal(r);
    const form = [...Array(4)].map(() => { const me = s / 0.55 + gumbel(r); let pos = 1; for (let k = 0; k < 7; k++) if (normal(r) * 0.5 / 0.55 + gumbel(r) > me) pos++; return pos; });
    return { name, s, b: 0.08 * normal(r), pref: pick(r, ['Firm', 'Soft', 'Any', 'Any']), trainer: pick(r, TRAINERS), age: 3 + Math.floor(r() * 6), form };
  });
  W.events = [];
  F1_DAYS.forEach((d, i) => d <= W.days && W.events.push({ id: `f1-${d}`, sport: 'f1', day: d, title: F1_GPS[i % 6][0], about: F1_GPS[i % 6][1], runners: W.drivers.map((_, k) => k) }));
  const bx = shuffle(r, [...W.boxers.keys()]);
  BOX_DAYS.forEach((d, i) => d <= W.days && W.events.push({ id: `bx-${d}`, sport: 'boxing', day: d, title: `${W.boxers[bx[2 * i]].name} v ${W.boxers[bx[2 * i + 1]].name}`, about: `${DIVS[i % 6]}, 12 rounds. ${VENUES[i % 6]}.`, runners: [bx[2 * i], bx[2 * i + 1]] }));
  RACE_DAYS.forEach((d, i) => {
    if (d > W.days) return;
    const field = shuffle(r, [...W.horses.keys()]).slice(0, 8);
    const course = COURSES[i % 6], going = GOINGS[Math.floor(r() * 4)];
    W.events.push({ id: `rc-${d}`, sport: 'racing', day: d, title: `${course} ${pick(r, ['Summer', 'Autumn', 'Grand', 'Feature', 'Classic'])} ${pick(r, RACES)}`, about: `${(5 + Math.floor(r() * 12))} furlongs, 8 runners.`, going, runners: field });
  });
  initMore(W);
  W.events.sort((a, b) => a.day - b.day);
  // three earlier Grands Prix for form and the standings
  for (let k = 0; k < 3; k++) {
    const rr = rng(W.seed, 'f1pre:' + k), keys = W.drivers.map(d => d.s / TAU.f1 + gumbel(rr));
    const order = [...keys.keys()].sort((a, b) => keys[b] - keys[a]);
    order.forEach((k2, pos) => { const dr = W.drivers[k2]; dr.pts += [25, 18, 15, 12, 10, 8, 6, 4, 2, 1][pos]; dr.last.push(pos + 1); });
  }
}

export const runnerOf = (W, ev, k) => MORE[ev.sport] ? moreRunner(W, ev, k) : ev.sport === 'f1' ? W.drivers[ev.runners[k]] : ev.sport === 'boxing' ? W.boxers[ev.runners[k]] : W.horses[ev.runners[k]];

// Strengths on a view: 'true' (real notes), 'book' (bookmaker), or realness flags for each note.
function strengths(W, ev, view, flags) {
  const s = ev.runners.map((_, k) => { const x = runnerOf(W, ev, k); return x.s + (view === 'book' ? x.b : 0); });
  let tau = TAU[ev.sport] ?? MORE[ev.sport].tau;
  if (MORE[ev.sport]) ev.runners.forEach((_, k) => { s[k] += moreFit(W, ev, k, view); });
  if (ev.sport === 'racing') ev.runners.forEach((_, k) => { // the ground: public, but the bookmaker under-weights it
    const pref = runnerOf(W, ev, k).pref, fit = pref === 'Any' ? 0 : (pref === 'Soft') === (ev.going === 'Soft' || ev.going === 'Heavy') ? 0.22 : -0.22;
    s[k] += fit * (view === 'book' ? 0.6 : 1);
  });
  (ev.notes || []).forEach((n, i) => {
    const w = view === 'book' ? 0.5 * SOURCES[n.src].rel : view === 'true' ? (n.real ? 1 : 0) : (flags[i] ? 1 : 0);
    if (n.k >= 0) s[n.k] += n.eff * w;
    if (n.tau) tau *= 1 + (n.tau - 1) * w;
  });
  return { s, tau };
}

function probsOf(ev, { s, tau }) {
  if (MORE[ev.sport]) return moreProbs(ev, s, tau) || softmax(s, tau);
  if (ev.sport !== 'boxing') return softmax(s, tau);
  const a = 1 / (1 + Math.exp(-(s[0] - s[1]) / tau));
  return [(1 - DRAW) * a, DRAW, (1 - DRAW) * (1 - a)];
}

function fairProbs(W, ev) {
  const n = (ev.notes || []).length;
  if (!n) return ev.pT;
  const out = ev.pT.map(() => 0);
  for (let mask = 0; mask < 1 << n; mask++) {
    let w = 1;
    const flags = ev.notes.map((j, i) => { const on = !!(mask & (1 << i)); w *= on ? SOURCES[j.src].rel : 1 - SOURCES[j.src].rel; return on; });
    probsOf(ev, strengths(W, ev, flags, flags)).forEach((p, k) => (out[k] += w * p));
  }
  return out;
}

// Team news for one event: who it's about, the effect if true, the source and whether it's true.
function makeNotes(W, ev) {
  const r = rng(W.seed, 'evnotes:' + ev.id), out = [];
  const add = (k, eff, src, kind, extra = {}) => out.push({ k, eff, src, kind, real: r() < SOURCES[src].rel, ...extra });
  const any = () => Math.floor(r() * ev.runners.length);
  if (MORE[ev.sport]) return moreNotes(W, ev, r, SOURCES);
  if (ev.sport === 'f1') {
    if (r() < 0.45) add(any(), -0.35, 'confirmed', 'penalty');
    if (r() < 0.6) add(any(), 0.25, pick(r, ['rumour', 'analyst']), 'upgrade');
    if (r() < 0.35) add(-1, 0, pick(r, ['analyst', 'rumour']), 'rain', { tau: 1.6 });
    if (r() < 0.3) add(any(), -0.25, 'rumour', 'unwell');
  } else if (ev.sport === 'boxing') {
    if (r() < 0.45) add(r() < 0.5 ? 0 : 1, -0.3, pick(r, ['rumour', 'confirmed']), 'weight');
    if (r() < 0.35) add(r() < 0.5 ? 0 : 1, -0.35, 'analyst', 'camp');
    if (r() < 0.4) add(r() < 0.5 ? 0 : 1, 0.2, 'rumour', 'sparring');
  } else {
    if (r() < 0.6) add(any(), 0.25, 'rumour', 'backed');
    if (r() < 0.45) add(any(), 0.15, 'analyst', 'trainer');
    if (r() < 0.3) add(any(), -0.4, 'rumour', 'lame');
    if (r() < 0.2) add(any(), -0.5, 'confirmed', 'nonrunner');
  }
  const seen = new Set(); // one note per runner and kind
  return out.filter(n => { const key = n.k + n.kind; if (seen.has(key)) return false; seen.add(key); return true; });
}

// Morning: open today's events with notes, the bookmaker's odds and the true chances.
export function openEvents(W) {
  for (const ev of W.events.filter(e => e.day === W.day)) {
    ev.notes = makeNotes(W, ev);
    const book = strengths(W, ev, 'book');
    const rb = rng(W.seed, 'evbook:' + ev.id);
    book.s = book.s.map(x => x + 0.04 * normal(rb));
    ev.pM = probsOf(ev, book);
    ev.odds = toOddsM(ev.pM, MARGINS[ev.sport] ?? MORE[ev.sport].margin);
    ev.pT = probsOf(ev, strengths(W, ev, 'true'));
    ev.pF = fairProbs(W, ev);
    ev.outs = MORE[ev.sport] ? moreOuts(W, ev) : ev.sport === 'boxing' ? [runnerOf(W, ev, 0).name, 'Draw', runnerOf(W, ev, 1).name] : ev.runners.map((_, k) => runnerOf(W, ev, k).name);
    ev.open = true;
    // F1 practice: a noisy public reading of true pace (an analyst-grade hint)
    if (ev.sport === 'f1') {
      const rp = rng(W.seed, 'practice:' + ev.id), t = strengths(W, ev, 'true');
      const keys = t.s.map(x => x + 0.3 * normal(rp));
      ev.practice = [...keys.keys()].sort((a, b) => keys[b] - keys[a]).slice(0, 3);
    }
  }
}

// Close: run today's events. Returns results for settlement and news.
export function closeEvents(W) {
  const done = [];
  for (const ev of W.events.filter(e => e.day === W.day && e.open)) {
    const r = rng(W.seed, 'evres:' + ev.id), t = strengths(W, ev, 'true');
    if (MORE[ev.sport]) moreClose(W, ev, t, r);
    else if (ev.sport === 'boxing') {
      const u = r();
      ev.res = u < ev.pT[1] ? 1 : u < ev.pT[1] + ev.pT[0] ? 0 : 2;
      const ko = r() < 0.45;
      ev.how = ev.res === 1 ? 'a draw on the scorecards' : ko ? `by knockout in round ${1 + Math.floor(r() * 12)}` : `on points (${pick(r, ['unanimous', 'split', 'majority'])} decision)`;
      ev.resTxt = ev.res === 1 ? 'Draw on the scorecards' : `${ev.outs[ev.res]} won ${ev.how}`;
      const [A, B] = [runnerOf(W, ev, 0), runnerOf(W, ev, 1)];
      if (ev.res !== 1) { const [w, l] = ev.res === 0 ? [A, B] : [B, A]; w.rec[0]++; if (ko) w.rec[2]++; l.rec[1]++; w.last = [...w.last, 'W'].slice(-3); l.last = [...l.last, 'L'].slice(-3); }
    } else {
      const keys = t.s.map(x => x / t.tau + gumbel(r));
      ev.order = [...keys.keys()].sort((a, b) => keys[b] - keys[a]);
      ev.res = ev.order[0];
      ev.resTxt = `${ev.outs[ev.order[0]]} won; ${ev.outs[ev.order[1]]} 2nd, ${ev.outs[ev.order[2]]} 3rd`;
      if (ev.sport === 'f1') ev.order.forEach((k, pos) => { const dr = runnerOf(W, ev, k); dr.pts += [25, 18, 15, 12, 10, 8, 6, 4, 2, 1][pos]; dr.last = [...dr.last, pos + 1].slice(-5); });
      else ev.order.forEach((k, pos) => { const h = runnerOf(W, ev, k); h.form = [...h.form, pos + 1].slice(-6); });
    }
    ev.open = false;
    done.push(ev);
  }
  return done;
}

export const f1Table = W => W.drivers.map((d, i) => ({ ...d, i })).sort((a, b) => b.pts - a.pts);

// Phrasings for F1, boxing and racing notes, by kind and source. One is picked from its own random stream, so the wording
// says nothing the source doesn't (never whether it's true). {n} runner, {ns} possessive, {tm} F1 team, {tr} trainer,
// {trs} trainer's, {e} event title.
const NOTE_V = {
  penalty: { confirmed: [['{n} handed a five-place grid penalty', 'The team changed a gearbox overnight. The stewards confirmed it.'], ['Grid penalty for {n}', 'A new engine part takes the car over its allocation. Five places, the stewards say.'], ['{n} to start five places back', 'The stewards confirmed a penalty for an unscheduled gearbox change.']] },
  upgrade: { analyst: [['{tm} said to bring a big upgrade for {n}', 'Paddock analysts point to a new floor and rear wing.'], ['Upgrade package for {n} at the {e}', 'Analysts expect the new parts to be worth a few tenths a lap.'], ['{tm} tipped to make a step forward', 'Wind-tunnel figures are said to look strong for the new floor.']],
    rumour: [['{tm} said to bring a big upgrade for {n}', 'Word in the paddock, not confirmed by the team.'], ['Paddock whispers about a {tm} upgrade', 'New parts for {n} are said to be in the garage.'], ['{n} could have new parts this weekend', 'Unconfirmed talk among the team\'s rivals.']] },
  rain: { analyst: [['Rain forecast for the {e}', 'Forecasters give showers a good chance during the race.'], ['Wet race expected at the {e}', 'Showers are forecast to arrive around the start.'], ['{e}: forecasters expect rain', 'A wet track tends to shuffle the order.']],
    rumour: [['Rain possible for the {e}', 'Some locals expect a downpour; official forecasts are mixed.'], ['Could rain spoil the {e}?', 'Teams are said to be preparing wet-weather set-ups just in case.'], ['Talk of showers at the {e}', 'Forecasts disagree on whether rain will arrive in time.']] },
  unwell: { rumour: [['{n} said to be feeling unwell', 'He skipped the media session. The team hasn\'t commented.'], ['{n} said to be under the weather', 'He was seen leaving the circuit early yesterday.'], ['Illness worry for {n}', 'He cancelled a sponsor appearance this morning.']] },
  weight: { confirmed: [['{n} misses weight at the first attempt', 'He made it on the second try, two hours later.'], ['{n} needed two attempts to make weight', 'He came in over at the first weigh-in.'], ['Weigh-in drama for {n}', 'He was a few ounces over at the first attempt and had to strip off to make it.']],
    rumour: [['{n} said to be struggling to make weight', 'Gym sources say the cut has been hard.'], ['Weight worry for {n}', 'He looked drawn at the final press conference, reporters say.'], ['{n} said to be "drained" by the weight cut', 'A member of his gym said so on social media.']] },
  camp: { analyst: [['{ns} camp disrupted by a hand injury', 'His trainer says he missed a week of sparring.'], ['{n} lost a week of training to a hand injury', 'His trainer confirmed the gap in preparation.'], ['Interrupted camp for {n}', 'A hand problem meant no sparring for a week, his team says.']] },
  sparring: { rumour: [['{n} "looked razor sharp" in sparring', 'A sparring partner told a podcast.'], ['{n} said to be in the best shape of his career', 'People at his gym say so.'], ['Good reports from {ns} camp', 'A former sparring partner says he has never looked faster.']] },
  backed: { rumour: [['Money pouring in for {n}', 'Bookmakers report a flurry of bets this morning.'], ['{n} the morning\'s big mover in the betting', 'A run of bets has been reported on course.'], ['Punters piling in on {n}', 'Bookmakers say the money started early.']] },
  trainer: { analyst: [['{trs} yard in strong form', 'Four winners in the past week. {n} runs for the stable today.'], ['{tr} saddling winners for fun', 'The yard has won with a third of its runners this month. {n} runs today.'], ['Hot yard: {tr}', 'Recent runners have run well above their ratings. {n} runs for them today.']] },
  lame: { rumour: [['{n} reported to have pulled up on the gallops', 'Stable staff deny there is a problem.'], ['{n} said to have finished a gallop lame', 'Work riders reported it; the yard says all is well.'], ['Fitness question over {n}', 'Talk on course of a problem on the gallops this week.']] },
  nonrunner: { confirmed: [['{n} lame this morning, trainer confirms', 'The horse is still declared but unlikely to be at its best.'], ['{tr} confirms {n} is lame', 'Still declared to run, but not right this morning.'], ['{n} found lame at the yard', 'The trainer confirmed it; the horse remains in the race.']] },
};
function noteLine(W, ev, n) {
  const x = n.k >= 0 ? runnerOf(W, ev, n.k) : null, nm = x ? x.name : '', ps = v => v.endsWith('s') ? v + "'" : v + "'s";
  const [h, d] = pick(rng(W.seed, `nv:${ev.id}:${n.kind}:${n.k}`), NOTE_V[n.kind][n.src]);
  const f = t => t.replace(/\{ns\}/g, ps(nm)).replace(/\{n\}/g, nm).replace(/\{tm\}/g, x?.team || '').replace(/\{trs\}/g, ps(x?.trainer || '')).replace(/\{tr\}/g, x?.trainer || '').replace(/\{e\}/g, ev.title);
  return { head: f(h), desc: f(d) };
}

// News on the morning of an event (and a preview the day before). Wording only: the effect lives in the notes.
export function sportNews(W, item) {
  const out = [];
  for (const ev of W.events.filter(e => e.day === W.day)) {
    const nm = k => runnerOf(W, ev, k).name;
    for (const [ni, n] of ev.notes.entries()) {
      let head, desc;
      if (MORE[ev.sport]) ({ head, desc } = moreNoteNews(W, ev, n));
      else ({ head, desc } = noteLine(W, ev, n));
      out.push(item(W, { type: 'sport', sport: ev.sport, head, desc, src: n.src, rel: [ev.id], ni })); // ni: the note's place (tests)
    }
    if (ev.sport === 'f1') out.push(item(W, { type: 'sport', sport: 'f1', head: `${nm(ev.practice[0])} quickest in final practice`, desc: `${nm(ev.practice[1])} and ${nm(ev.practice[2])} were next. Teams often hide their true pace in practice.`, src: 'analyst', rel: [ev.id] }));
    if (ev.sport === 'racing') out.push(item(W, { type: 'sport', sport: 'racing', head: `Going at ${ev.title.split(' ')[0]}: ${ev.going.toLowerCase()}`, desc: ev.going === 'Soft' || ev.going === 'Heavy' ? 'Rain overnight has softened the ground.' : 'A dry week has left the ground quick.', src: 'data', rel: [ev.id] }));
    if (ev.sport === 'boxing') out.push(item(W, { type: 'sport', sport: 'boxing', head: `Fight night: ${ev.title}`, desc: ev.about, src: 'data', rel: [ev.id] }));
  }
  for (const ev of W.events.filter(e => e.day === W.day + 1)) {
    if (MORE[ev.sport]) { out.push(item(W, { type: 'sport', sport: ev.sport, head: `Tomorrow: ${ev.title}`, desc: ev.about, src: 'data', rel: [ev.id] })); continue; }
    const lead = ev.sport === 'boxing' ? `Tomorrow: ${ev.title}` : ev.sport === 'f1' ? `${ev.title} tomorrow` : `${ev.title} tomorrow`;
    const desc = ev.sport === 'f1' ? `${f1Table(W)[0].name} leads the championship by ${f1Table(W)[0].pts - f1Table(W)[1].pts} points.` : ev.sport === 'boxing' ? `${ev.about} The weigh-in is tomorrow morning.` : `${ev.about} The going will be announced in the morning.`;
    out.push(item(W, { type: 'sport', sport: ev.sport, head: lead, desc, src: 'data', rel: [ev.id] }));
  }
  for (const ev of (W.last && W.last.events) || []) out.push(item(W, { type: 'sport', sport: ev.sport, head: `Result: ${ev.resTxt}`, desc: ev.title, src: 'data', rel: [ev.id] }));
  return out;
}
