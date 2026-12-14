// More sports (owner): tennis, cricket, golf, basketball, rugby, snooker and darts. Each is a 'duel' (two sides,
// sometimes a draw) or a 'field' (golf). They use the same machinery as F1, boxing and racing in sports.js:
// a hidden strength per runner, a bookmaker who sees it with a persistent error, and news notes that are true at
// their source's rate. Everything is fictional.
import { rng, normal, pick, shuffle } from './rng.js';

const W5 = (r, s) => [...Array(5)].map(() => (r() < 0.5 + 0.18 * s ? 'W' : 'L'));
const nmS = n => n.endsWith('s') ? n + "'" : n + "'s";

// Calendars: event days and matches per day, for the 30-day and the 7-day game.
const cal = (days, d30, d7) => (days <= 7 ? d7 : d30).filter(d => d <= days);
const every = (from, step, to = 30) => { const o = []; for (let d = from; d <= to; d += step) o.push(d); return o; };

export const MORE = {
  tennis: {
    name: 'Tennis', type: 'duel', world: true, tours: ['women\'s', 'men\'s'], draw: 0, tau: 0.42, margin: 0.06, per: 2, days: d => cal(d, every(2, 3), [1, 2, 3, 4, 5, 6, 7]),
    roster: ['Elena Moravec', 'Jonas Albrecht', 'Priya Natarajan', 'Tomas Ilic', 'Sofia Brandao', 'Marco Lenti', 'Hana Kobayashi', 'Daniel Okoro',
      'Lea Fontaine', 'Viktor Haas', 'Amira Saleh', 'Oliver Strand', 'Nina Petrova', 'Lucas Ferreira', 'Mia Lindgren', 'Arjun Mehta'],
    who: r => ({ pref: pick(r, ['Clay', 'Grass', 'Hard', 'Any']) }),
    event: (r, i, d, W) => { const wk = Math.floor((d - 1) / 7) % 4, t = ['Valmora Open', 'Northbay Masters', 'Castellan Cup', 'Rivage Classic'][wk], surf = ['Clay', 'Grass', 'Hard', 'Hard'][(wk + W.seed.length) % 4];
      return { title: `${t}, ${['women\'s', 'men\'s'][i % 2]} singles`, about: `Best of three sets on ${surf.toLowerCase()}.`, surface: surf }; },
    sub: (x, rank) => `World no. ${rank} · ${x.pref === 'Any' ? 'any surface' : 'best on ' + x.pref.toLowerCase()} · last 5: ${x.form.slice(-5).join(' ')}`,
    notes: [
      { p: 0.4, kind: 'thigh', eff: -0.35, src: ['rumour', 'confirmed'], head: (n, ev, x, s) => s === 'confirmed' ? `${n} needed treatment on a thigh strain in practice` : `${n} seen with strapping on a thigh`, desc: s => s === 'confirmed' ? 'The tour physio confirmed the treatment.' : 'Spotted by fans at the practice courts.' },
      { p: 0.35, kind: 'late', eff: -0.15, src: ['data'], head: n => `${n} finished after midnight yesterday`, desc: () => 'A three-hour match ended at 12:40am. The turnaround is short.' },
      { p: 0.35, kind: 'coach', eff: 0.2, src: ['analyst', 'rumour'], head: n => `${n} "serving better than ever" under a new coach`, desc: s => s === 'analyst' ? 'Serve speed and first-serve points are up over the past month.' : 'Talk around the locker room.' },
    ],
    tip: 'Rankings follow long-term strength; recent form and the surface matter too. A late finish the night before can cost a player. Bookmakers only partly price in surface preferences.',
    how: 'Back either player to win the match. No draws. Bets settle at the close.',
    result: (r, ev, w, l) => { const tb = () => r() < 0.25 ? '7-6' : pick(r, ['6-4', '6-3', '6-2', '7-5']); const three = r() < 0.38;
      const lose = pick(r, ['4-6', '3-6', '6-7', '5-7']); return `${w} beat ${l} ${three ? `${tb()} ${lose} ${tb()}` : `${tb()} ${tb()}`}`; },
  },
  cricket: {
    name: 'Cricket', type: 'duel', draw: 0, tau: 0.55, margin: 0.07, per: 1, team: true, days: d => cal(d, every(1, 4), [2, 4, 6]),
    roster: ['Ashford Hawks', 'Bramley Badgers', 'Calder Kings', 'Dunmore Rays', 'Easton Eagles', 'Fallowfield Falcons', 'Glenmoor Giants', 'Harwick Hornets'],
    event: (r, i, d, W) => ({ title: '', about: `Twenty20 league, 20 overs a side. ${pick(r, ['Day', 'Floodlit'])} match.` }),
    sub: x => `Played ${x.rec[0] + x.rec[1]} · won ${x.rec[0]}, lost ${x.rec[1]} · last 5: ${x.form.slice(-5).join(' ')}`,
    notes: [
      { p: 0.4, kind: 'captain', eff: -0.3, src: ['confirmed', 'rumour'], head: (n, ev, x, s) => s === 'confirmed' ? `${n} without their captain, who has a side strain` : `${nmS(n)} captain said to be a doubt`, desc: s => s === 'confirmed' ? 'The club confirmed it at this morning\'s press briefing.' : 'He missed the warm-up session yesterday.' },
      { p: 0.35, kind: 'bowler', eff: -0.2, src: ['rumour'], head: n => `${n} may rest their strike bowler`, desc: () => 'A national selector wants him fresh for the summer.' },
      { p: 0.3, kind: 'pitch', k: -1, eff: 0, tau: 1.5, src: ['analyst'], head: (n, ev) => `Rain forecast could shorten ${ev.title}`, desc: () => 'A shortened match is more of a lottery.' },
      { p: 0.3, kind: 'overseas', eff: 0.2, src: ['confirmed'], head: n => `${n} welcome back their overseas star`, desc: () => 'He returns from international duty in time for today.' },
    ],
    tip: 'Win-loss records and recent form show long-term strength. A missing captain or strike bowler matters. Rain shortens matches and makes them less predictable.',
    how: 'Back either team to win. Ties and no-results are rare and not offered here. Bets settle at the close.',
    result: (r, ev, w) => r() < 0.5 ? `${w} won by ${8 + Math.floor(r() * 45)} runs` : `${w} won by ${(n => n + (n === 1 ? ' wicket' : ' wickets'))(1 + Math.floor(r() * 8))}`,
  },
  golf: {
    name: 'Golf', type: 'field', world: true, tau: 0.5, margin: 0.25, per: 1, field: 12, days: d => cal(d, [5, 12, 19, 26], [4, 7]),
    roster: ['Callum Fraser', 'Diego Navarro', 'Henrik Dahl', 'Jun-ho Park', 'Ryan Kelleher', 'Matteo Ricci', 'Will Ashby', 'Sven Olsen',
      'Kai Watanabe', 'Liam Doherty', 'Andre Botha', 'Tyler Brooks', 'Rory Quinn', 'Pablo Ortiz', 'Ethan Clarke', 'Nils Berg'],
    who: () => ({}),
    event: (r, i) => { const c = ['Ashcombe Links', 'Fenwick Heath', 'Marlow Lakes', 'Redcastle Dunes', 'Kingsmead Park', 'Holloway Hills'][i % 6];
      return { title: `${c} Invitational`, about: `A one-day, 18-hole shootout. 12 players; lowest score wins (ties go to a play-off).` }; },
    sub: (x, rank) => `World no. ${rank} · last 3: ${x.fin.slice(-3).map(p => p > 12 ? 'MC' : (p === 1 ? 'Won' : 'T' + p)).join(', ')}`,
    notes: [
      { p: 0.4, kind: 'wind', k: -1, eff: 0, tau: 1.4, src: ['analyst'], head: (n, ev) => `Strong wind forecast at ${ev.title.replace(' Invitational', '')}`, desc: () => 'Gusts of 30 mph expected. Scores could be all over the place.' },
      { p: 0.35, kind: 'back', eff: -0.4, src: ['rumour'], head: n => `${n} said to have felt his back on the range`, desc: () => 'He cut his warm-up short. His caddie says he is fine.' },
      { p: 0.35, kind: 'course', eff: 0.25, src: ['analyst'], head: n => `${n} "loves this course"`, desc: () => 'He has finished in the top 3 here in three of his last four visits.' },
      { p: 0.3, kind: 'putter', eff: 0.15, src: ['rumour'], head: n => `${n} switches to a new putter`, desc: () => 'Seen holing everything on the practice green.' },
    ],
    tip: 'Golf is hard to call: even the favourite usually loses, so odds are long and the bookmaker margin is big. Wind makes it more random. Course history helps some players.',
    how: 'Back a player to win. Each-way and top-5 bets aren\'t offered. Bets settle at the close.',
    result: (r, ev, w, l, third) => `${w} won at ${-(3 + Math.floor(r() * 6))}; ${l} 2nd, ${third} 3rd`,
  },
  basketball: {
    name: 'Basketball', type: 'duel', draw: 0, tau: 0.5, margin: 0.05, per: 2, team: true, days: d => cal(d, every(2, 2), [1, 2, 3, 4, 5, 6, 7]),
    roster: ['Ashford Storm', 'Bramley Blaze', 'Calder Comets', 'Dunmore Dynamos', 'Easton Express', 'Fallowfield Flyers', 'Glenmoor Gators', 'Harwick Hustle'],
    event: (r) => ({ title: '', about: `League game, four quarters. ${pick(r, ['Evening tip-off', 'Afternoon tip-off'])}.` }),
    sub: x => `Record ${x.rec[0]}-${x.rec[1]} · last 5: ${x.form.slice(-5).join(' ')}`,
    notes: [
      { p: 0.45, kind: 'star', eff: -0.4, src: ['confirmed'], head: n => `${nmS(n)} top scorer ruled out with an ankle sprain`, desc: () => 'The coach confirmed he will miss tonight.' },
      { p: 0.4, kind: 'doubt', eff: -0.25, src: ['rumour'], head: n => `${nmS(n)} point guard listed as questionable`, desc: () => 'He sat out shootaround this morning.' },
      { p: 0.35, kind: 'b2b', eff: -0.15, src: ['data'], head: n => `${n} on the second night of a back-to-back`, desc: () => 'They played last night and travelled after the game.' },
    ],
    tip: 'Records and form show strength. One star can swing a game, so injury news matters. Teams on the second night of a back-to-back are often tired.',
    how: 'Back either team to win, overtime included. No draws. Bets settle at the close.',
    result: (r, ev, w, l) => { const a = 98 + Math.floor(r() * 24), b = a - 1 - Math.floor(r() * 14); return `${w} beat ${l} ${a}–${b}`; },
  },
  rugby: {
    name: 'Rugby', type: 'duel', draw: 0.03, tau: 0.5, margin: 0.08, per: 2, team: true, days: d => cal(d, every(6, 7), [3, 6]),
    roster: ['Ashford Wolves', 'Bramley Bulls', 'Calder Clansmen', 'Dunmore Dragons', 'Easton Lions', 'Fallowfield Saints', 'Glenmoor Rams', 'Harwick Warriors'],
    event: (r) => ({ title: '', about: `Premiership match, 80 minutes. ${pick(r, ['Saturday afternoon', 'Friday night', 'Sunday lunchtime'])} kick-off.` }),
    sub: x => `Played ${x.rec[0] + x.rec[1]} · won ${x.rec[0]}, lost ${x.rec[1]} · last 5: ${x.form.slice(-5).join(' ')}`,
    notes: [
      { p: 0.4, kind: 'flyhalf', eff: -0.35, src: ['confirmed', 'rumour'], head: (n, ev, x, s) => s === 'confirmed' ? `${n} lose their fly-half to a hamstring injury` : `${nmS(n)} fly-half a doubt`, desc: s => s === 'confirmed' ? 'The team sheet shows an 18-year-old in his place.' : 'He trained alone this week.' },
      { p: 0.35, kind: 'weather', k: -1, eff: 0, tau: 1.4, src: ['analyst'], head: (n, ev) => `Heavy rain forecast for ${ev.title}`, desc: () => 'A wet ball means more handling errors and a closer game.' },
      { p: 0.35, kind: 'rotate', eff: -0.25, src: ['rumour'], head: n => `${n} expected to rest key forwards`, desc: () => 'They have a cup quarter-final next week.' },
      { p: 0.3, kind: 'captain', eff: 0.2, src: ['confirmed'], head: n => `${nmS(n)} captain returns from injury`, desc: () => 'Named in the starting fifteen this morning.' },
    ],
    tip: 'Records and form show strength. Home sides do a little better. Rain closes games up. Teams sometimes rest players before a big match.',
    how: 'Back either team or the draw. Draws happen about 1 game in 30. Bets settle at the close.',
    result: (r, ev, w, l, d, isDraw) => { if (isDraw) { const s = 13 + Math.floor(r() * 15); return `${w} and ${l} drew ${s}–${s}`; } const a = 18 + Math.floor(r() * 22), b = Math.max(3, a - 2 - Math.floor(r() * 20)); return `${w} beat ${l} ${a}–${b}`; },
  },
  snooker: {
    name: 'Snooker', type: 'duel', world: true, draw: 0, tau: 0.45, margin: 0.07, per: 2, days: d => cal(d, every(3, 5), [1, 3, 5, 7]),
    roster: ['Gareth Pryor', 'Liang Wei', 'Shaun Maddox', 'Declan Rourke', 'Tariq Hussain', 'Craig Bellamy-Shaw', 'Martin Vos', 'Ollie Kendrick',
      'Zhao Ming', 'Ian Calloway', 'Robbie Thorne', 'Ashok Varma'],
    who: r => ({ tons: 8 + Math.floor(r() * 30) }),
    event: (r, i, d) => ({ title: ['Northern Masters', 'Castellan Classic', 'Valmora Open', 'City Championship'][Math.floor((d - 1) / 7) % 4], about: 'Best of 11 frames.' }),
    sub: (x, rank) => `World no. ${rank} · ${x.tons} centuries this season · last 5: ${x.form.slice(-5).join(' ')}`,
    notes: [
      { p: 0.35, kind: 'tip', eff: -0.2, src: ['confirmed'], head: n => `${n} had to replace his cue tip`, desc: () => 'A new tip takes time to bed in.' },
      { p: 0.35, kind: 'practice', eff: 0.15, src: ['rumour'], head: n => `${n} "made three centuries in practice"`, desc: () => 'Said by a fellow player on social media.' },
      { p: 0.35, kind: 'unwell', eff: -0.3, src: ['rumour'], head: n => `${n} said to be fighting a virus`, desc: () => 'He withdrew from a sponsor event yesterday.' },
    ],
    tip: 'Rankings and centuries show long-term class; recent form matters too. Equipment trouble and illness can throw a player off.',
    how: 'Back either player to win the match. No draws. Bets settle at the close.',
    result: (r, ev, w, l) => `${w} beat ${l} 6–${Math.floor(r() * 6)}`,
  },
  darts: {
    name: 'Darts', type: 'duel', draw: 0, tau: 0.45, margin: 0.07, per: 3, days: d => cal(d, every(4, 7), [2, 5]),
    roster: ['Gary "The Hammer" Doyle', 'Jens "Iceman" Kruger', 'Dean "Dynamite" Shaw', 'Michael "Magic" Flynn', 'Kev "The Rock" Price', 'Ruben "Rocket" Mol',
      'Steve "Sniper" Lowe', 'Paddy "Lightning" Burke', 'Luke "Laser" Hart', 'Ivo "Viking" Jansen', 'Rob "The Bull" Carter', 'Nathan "Nitro" Pike'],
    who: (r, s) => ({ avg: Math.round((94 + 4 * s + 1.5 * normal(r)) * 10) / 10 }),
    event: (r, i, d) => ({ title: `Premier Darts Night ${Math.ceil(d / 7)}`, about: 'First to 6 legs.' }),
    sub: x => `3-dart average ${x.avg.toFixed(1)} · last 5: ${x.form.slice(-5).join(' ')}`,
    notes: [
      { p: 0.4, kind: 'average', eff: 0.2, src: ['analyst'], head: n => `${n} averaged over 104 last week`, desc: () => 'His best run of scoring this season.' },
      { p: 0.35, kind: 'wrist', eff: -0.3, src: ['rumour'], head: n => `${n} said to be playing through a wrist problem`, desc: () => 'He was seen icing it after his last match.' },
      { p: 0.3, kind: 'darts', eff: -0.15, src: ['confirmed'], head: n => `${n} switches to a new set of darts`, desc: () => 'He says they feel "a bit heavier".' },
    ],
    tip: 'The 3-dart average is the best guide to class. Form runs hot and cold. A change of darts or a niggle can upset a thrower.',
    how: 'Back either player to win. No draws. Bets settle at the close.',
    result: (r, ev, w, l) => `${w} beat ${l} 6–${Math.floor(r() * 6)}`,
  },
};

const gumbel = r => -Math.log(-Math.log(Math.max(1e-12, r())));

// Rosters and events for every extra sport, from their own random streams (the older sports are unchanged).
export function initMore(W) {
  W.more = {};
  for (const [k, S] of Object.entries(MORE)) {
    const r = rng(W.seed, 'more:' + k);
    W.more[k] = S.roster.map(name => {
      const s = 0.5 * normal(r);
      const x = { name, s, b: 0.08 * normal(r), form: W5(r, s), ...(S.who ? S.who(r, s) : {}) };
      if (S.team) { const p = 8 + Math.floor(r() * 3), w = Math.max(0, Math.min(p, Math.round(p / 2 + 2.4 * s + normal(r)))); x.rec = [w, p - w]; }
      if (S.type === 'field') x.fin = [...Array(3)].map(() => { let pos = 1; const me = s / S.tau + gumbel(r); for (let j = 0; j < 11; j++) if (normal(r) * 0.5 / S.tau + gumbel(r) > me) pos++; return pos; });
      return x;
    });
    const order = W.more[k].map((x, i) => i).sort((a, b) => W.more[k][b].s + 0.15 * W.more[k][b].b - W.more[k][a].s - 0.15 * W.more[k][a].b);
    const seen = [0, 0];
    order.forEach((i, pos) => { const g = S.tours ? i % 2 : 0, p = S.tours ? seen[g]++ : pos; W.more[k][i].rank = p + 1 + (S.world ? Math.floor(p * 1.6) : 0); });
    S.days(W.days).forEach((d, i) => {
      const n = S.type === 'field' ? 1 : S.per, all = shuffle(r, W.more[k].map((x, j) => j));
      for (let j = 0; j < n; j++) {
        const pool = S.tours ? all.filter(x => x % 2 === j % 2) : all, jj = S.tours ? j >> 1 : j;
        const e = S.event(r, i * n + j, d, W);
        const runners = S.type === 'field' ? pool.slice(0, S.field) : [pool[2 * jj], pool[2 * jj + 1]];
        const title = e.title || `${W.more[k][runners[0]].name} v ${W.more[k][runners[1]].name}`;
        W.events.push({ id: `${k.slice(0, 3)}-${d}-${j}`, sport: k, day: d, title: S.type === 'duel' && e.title ? `${e.title}: ${W.more[k][runners[0]].name.replace(/ ".*" /, ' ')} v ${W.more[k][runners[1]].name.replace(/ ".*" /, ' ')}` : title,
          about: e.about, surface: e.surface, runners });
      }
    });
  }
}

export const moreRunner = (W, ev, k) => W.more[ev.sport][ev.runners[k]];
export const moreSub = (W, ev, k) => { const x = moreRunner(W, ev, k); return MORE[ev.sport].sub(x, x.rank); };

// Surface fit for tennis: public, but the bookmaker only partly prices it in (like the going in racing).
export function moreFit(W, ev, k, view) {
  if (ev.sport !== 'tennis') return 0;
  const p = moreRunner(W, ev, k).pref;
  return p === 'Any' ? 0 : (p === ev.surface ? 0.2 : -0.12) * (view === 'book' ? 0.5 : 1);
}

export function moreProbs(ev, s, tau) {
  const S = MORE[ev.sport];
  if (S.type === 'field') return null;
  const a = 1 / (1 + Math.exp(-(s[0] - s[1]) / tau));
  return S.draw ? [(1 - S.draw) * a, S.draw, (1 - S.draw) * (1 - a)] : [a, 1 - a];
}

export function moreNotes(W, ev, r, SOURCES) {
  const S = MORE[ev.sport], out = [];
  for (const t of S.notes) {
    if (r() >= t.p) continue;
    const src = pick(r, t.src), k = t.k === -1 ? -1 : Math.floor(r() * ev.runners.length);
    out.push({ k, eff: t.eff, src, kind: t.kind, real: r() < SOURCES[src].rel, ...(t.tau ? { tau: t.tau } : {}) });
  }
  return out;
}

export function moreOuts(W, ev) {
  const S = MORE[ev.sport], nm = k => moreRunner(W, ev, k).name;
  if (S.type === 'field') return ev.runners.map((_, k) => nm(k));
  return S.draw ? [nm(0), 'Draw', nm(1)] : [nm(0), nm(1)];
}

// Result at the close: the winner from the true chances, a score line, and form and records updated.
export function moreClose(W, ev, t, r) {
  const S = MORE[ev.sport], nm = k => moreRunner(W, ev, k).name;
  if (S.type === 'field') {
    const keys = t.s.map(x => x / t.tau + gumbel(r));
    ev.order = [...keys.keys()].sort((a, b) => keys[b] - keys[a]);
    ev.res = ev.order[0];
    ev.resTxt = S.result(r, ev, nm(ev.order[0]), nm(ev.order[1]), nm(ev.order[2]));
    ev.order.forEach((k, pos) => { const x = moreRunner(W, ev, k); x.fin = [...x.fin, pos + 1].slice(-6); });
    return;
  }
  const u = r(), p = ev.pT;
  let win;
  if (S.draw) { ev.res = u < p[1] ? 1 : u < p[1] + p[0] ? 0 : 2; win = ev.res === 0 ? 0 : ev.res === 2 ? 1 : -1; }
  else { win = u < p[0] ? 0 : 1; ev.res = win; }
  if (win < 0) { ev.resTxt = S.result(r, ev, nm(0), nm(1), null, true); return upd(W, ev, -1); }
  ev.resTxt = S.result(r, ev, nm(win), nm(1 - win));
  upd(W, ev, win);
}
function upd(W, ev, win) {
  for (const k of [0, 1]) {
    const x = moreRunner(W, ev, k), res = win < 0 ? 'D' : k === win ? 'W' : 'L';
    x.form = [...x.form, res].slice(-6);
    if (x.rec && win >= 0) x.rec[k === win ? 0 : 1]++;
  }
}

// News lines for one note (wording only; the effect lives in the note).
export function moreNoteNews(W, ev, n) {
  const t = MORE[ev.sport].notes.find(x => x.kind === n.kind), x = n.k >= 0 ? moreRunner(W, ev, n.k) : null;
  return { head: t.head(x ? x.name : '', ev, x, n.src), desc: t.desc(n.src) };
}
