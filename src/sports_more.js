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
      { p: 0.4, kind: 'thigh', eff: -0.35, src: ['rumour', 'confirmed'], v: {
        confirmed: [['{n} needed treatment on a thigh strain in practice', 'The tour physio confirmed the treatment.'], ['{n} confirms a thigh strain but will play', 'The player told reporters it is "manageable". The tour physio has strapped it.'], ['{ns} practice cut short by a thigh problem', 'The tournament confirmed a medical time-out was taken in practice.']],
        rumour: [['{n} seen with strapping on a thigh', 'Spotted by fans at the practice courts.'], ['{n} said to be moving stiffly in practice', 'Fans on social media say the session looked uncomfortable.'], ['Fitness question over {n}', 'A photo from practice shows heavy strapping above the knee.']] } },
      { p: 0.35, kind: 'late', eff: -0.15, src: ['data'], v: { data: [['{n} finished after midnight yesterday', 'A three-hour match ended at 12:40am. The turnaround is short.'], ['Late finish for {n}', 'The previous match went to a final-set tie-break and ended after 1am.'], ['{n} had the latest finish of the day', 'Off court at 11:55pm after a rain delay. First on today.']] } },
      { p: 0.35, kind: 'coach', eff: 0.2, src: ['analyst', 'rumour'], v: {
        analyst: [['{n} "serving better than ever" under a new coach', 'Serve speed and first-serve points are up over the past month.'], ['New coach paying off for {n}, figures show', 'Return points won are at a career high since the switch.'], ['{ns} first serve is up sharply this month', 'Analysts point to a remodelled service action.']],
        rumour: [['{n} "serving better than ever" under a new coach', 'Talk around the locker room.'], ['{n} said to be "hitting the ball beautifully"', 'A hitting partner said so on a podcast.'], ['Locker-room buzz around {n}', 'Players say the new coaching team has made a difference.']] } },
      { p: 0.25, kind: 'jetlag', eff: -0.15, src: ['rumour', 'analyst'], v: {
        analyst: [['{n} arrived only yesterday after a long-haul flight', 'Players who land the day before lose more often in their first match, figures show.'], ['Travel could tell on {n}', 'A 14-hour journey from the last event, with one practice session since.']],
        rumour: [['{n} said to be struggling with jet lag', 'An evening practice slot was skipped, people at the event say.'], ['{n} "barely slept", a member of the team says', 'The flight was delayed overnight.']] } },
      { p: 0.25, kind: 'home', eff: 0.12, src: ['data'], v: { data: [['{n} plays in front of a home crowd', 'The event is on home soil. Tickets for the match sold out.'], ['Home support for {n} today', 'The last home player left in the draw.']] } },
    ],
    tip: 'Rankings follow long-term strength; recent form and the surface matter too. A late finish the night before or a long journey can cost a player, and a home crowd can help. Bookmakers only partly price in surface preferences.',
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
      { p: 0.4, kind: 'captain', eff: -0.3, src: ['confirmed', 'rumour'], v: {
        confirmed: [['{n} without their captain, who has a side strain', 'The club confirmed it at this morning\'s press briefing.'], ['{ns} captain ruled out with a side strain', 'The vice-captain leads the side today.'], ['{n} confirm their captain will miss today', 'Scans showed a side strain.']],
        rumour: [['{ns} captain said to be a doubt', 'He missed the warm-up session yesterday.'], ['Doubts over {ns} captain', 'He was seen leaving nets early holding his side.'], ['{ns} skipper a fitness worry', 'He did not bowl in the final practice session.']] } },
      { p: 0.35, kind: 'bowler', eff: -0.2, src: ['rumour'], v: { rumour: [['{n} may rest their strike bowler', 'A national selector wants him fresh for the summer.'], ['{ns} strike bowler said to be rested', 'His workload is being managed, sources say.'], ['{n} could leave out their quickest bowler', 'He has bowled more overs than anyone this month.']] } },
      { p: 0.3, kind: 'pitch', k: -1, eff: 0, tau: 1.5, src: ['analyst'], v: { analyst: [['Rain forecast could shorten {e}', 'A shortened match is more of a lottery.'], ['Showers expected during {e}', 'Forecasters give a good chance of a reduced-overs match.'], ['Weather could cut {e} short', 'A shorter game means fewer overs for the better side to pull ahead.']] } },
      { p: 0.3, kind: 'overseas', eff: 0.2, src: ['confirmed'], v: { confirmed: [['{n} welcome back their overseas star', 'He returns from international duty in time for today.'], ['{ns} overseas star is available again', 'Released by his national side this week.'], ['{n} name their overseas batter in the side', 'He flew in yesterday after a Test series.']] } },
      { p: 0.25, kind: 'spinner', eff: -0.15, src: ['rumour'], v: { rumour: [['{ns} lead spinner said to have a sore finger', 'He was seen with his spinning finger taped at nets.'], ['Spin worry for {n}', 'Their main spinner bowled only a few overs in practice.']] } },
      { p: 0.25, kind: 'topform', eff: 0.15, src: ['analyst'], v: { analyst: [['{ns} top order is in form', 'Their openers have the best run rate in the league over the last month.'], ['{n} scoring faster than anyone lately', 'Their powerplay scores are up sharply in recent games.']] } },
    ],
    tip: 'Win-loss records and recent form show long-term strength. A missing captain, strike bowler or spinner matters, and so does a top order in form. Rain shortens matches and makes them less predictable.',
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
      { p: 0.4, kind: 'wind', k: -1, eff: 0, tau: 1.4, src: ['analyst'], v: { analyst: [['Strong wind forecast at {g}', 'Gusts of 30 mph expected. Scores could be all over the place.'], ['Blustery day ahead at {g}', 'Forecasters expect the wind to switch during the round.'], ['Wind to make {g} a lottery', 'Gusts are forecast to strengthen through the afternoon.']] } },
      { p: 0.35, kind: 'back', eff: -0.4, src: ['rumour'], v: { rumour: [['{n} said to have felt his back on the range', 'He cut his warm-up short. His caddie says he is fine.'], ['{n} seen stretching his back between shots in practice', 'He skipped the last few holes of his practice round.'], ['Back worry for {n}?', 'Spectators say he winced after several drives on the range.']] } },
      { p: 0.35, kind: 'course', eff: 0.25, src: ['analyst'], v: { analyst: [['{n} "loves this course"', 'He has finished in the top 3 here in three of his last four visits.'], ['{n} has a strong record at {g}', 'His scoring average here is the best in the field.'], ['Course suits {n}, analysts say', 'His accurate driving fits the narrow fairways.']] } },
      { p: 0.3, kind: 'putter', eff: 0.15, src: ['rumour'], v: { rumour: [['{n} switches to a new putter', 'Seen holing everything on the practice green.'], ['New putter in the bag for {n}', 'A rival says he "couldn\'t miss" on the practice green.'], ['{n} said to have found something with the putter', 'His coach is said to be delighted.']] } },
      { p: 0.25, kind: 'wrist', eff: -0.3, src: ['confirmed'], v: { confirmed: [['{n} pulls out of the pro-am with wrist soreness', 'He will still play the main event, his manager says.'], ['{n} confirms wrist soreness', 'He has been receiving treatment but will tee off.']] } },
      { p: 0.25, kind: 'caddie', eff: -0.1, src: ['rumour'], v: { rumour: [['{n} said to have split with his long-time caddie', 'A friend is carrying the bag this week.'], ['New caddie for {n} this week', 'The pair have never worked together before, sources say.']] } },
    ],
    tip: 'Golf is hard to call: even the favourite usually loses, so odds are long and the bookmaker margin is big. Wind makes it more random. Course history helps some players; a niggle or a new caddie can upset one.',
    how: 'Back a player to win. Each-way and top-5 bets aren\'t offered. Bets settle at the close.',
    result: (r, ev, w, l, third) => `${w} won at ${-(3 + Math.floor(r() * 6))}; ${l} 2nd, ${third} 3rd`,
  },
  basketball: {
    name: 'Basketball', type: 'duel', draw: 0, tau: 0.5, margin: 0.05, per: 2, team: true, days: d => cal(d, every(2, 2), [1, 2, 3, 4, 5, 6, 7]),
    roster: ['Ashford Storm', 'Bramley Blaze', 'Calder Comets', 'Dunmore Dynamos', 'Easton Express', 'Fallowfield Flyers', 'Glenmoor Gators', 'Harwick Hustle'],
    event: (r) => ({ title: '', about: `League game, four quarters. ${pick(r, ['Evening tip-off', 'Afternoon tip-off'])}.` }),
    sub: x => `Record ${x.rec[0]}-${x.rec[1]} · last 5: ${x.form.slice(-5).join(' ')}`,
    notes: [
      { p: 0.45, kind: 'star', eff: -0.4, src: ['confirmed'], v: { confirmed: [['{ns} top scorer ruled out with an ankle sprain', 'The coach confirmed he will miss tonight.'], ['{n} will be without their leading scorer', 'He rolled an ankle in the last game and is out tonight.'], ['{ns} star sits out tonight', 'The team listed him as out with an ankle injury.'], ['No {ns} top scorer tonight', 'An ankle sprain keeps him out, the team confirmed.']] } },
      { p: 0.4, kind: 'doubt', eff: -0.25, src: ['rumour'], v: { rumour: [['{ns} point guard listed as questionable', 'He sat out shootaround this morning.'], ['{ns} point guard a game-time decision', 'He was seen with ice on his knee at practice.'], ['Doubt over {ns} playmaker', 'He left practice early, reporters say.'], ['{ns} point guard said to be nursing a sore knee', 'He did not take part in the morning walk-through.']] } },
      { p: 0.35, kind: 'b2b', eff: -0.15, src: ['data'], v: { data: [['{n} on the second night of a back-to-back', 'They played last night and travelled after the game.'], ['Second game in two nights for {n}', 'They landed after 2am following last night\'s game.'], ['{n} play again a day after their last game', 'Teams on back-to-backs have lost more often this season.'], ['Quick turnaround for {n}', 'Less than 24 hours since their last tip-off.']] } },
      { p: 0.25, kind: 'defence', eff: 0.15, src: ['analyst'], v: { analyst: [['{ns} defence has been the league\'s best this month', 'They have allowed the fewest points per possession in their last eight games.'], ['{n} tightening up at the back', 'Opponents are shooting poorly against their new zone defence.'], ['{n} locking teams down lately', 'They have held four of their last five opponents under 100 points.']] } },
      { p: 0.25, kind: 'rest', eff: -0.2, src: ['rumour'], v: { rumour: [['{n} could rest their veterans tonight', 'The coach is said to be managing minutes before the play-off push.'], ['Load management talk at {n}', 'Two starters are said to be in line for a night off.'], ['{n} may sit a starter', 'Reporters at practice say the coach hinted at changes.']] } },
      { p: 0.25, kind: 'road', eff: -0.1, src: ['data'], v: { data: [['{n} on their third road game in four nights', 'They have been away from home all week.'], ['Long road trip for {n}', 'Tonight is the last of four away games in a row.'], ['{n} near the end of a long trip', 'Their fifth game away from home in eight days.']] } },
    ],
    tip: 'Records and form show strength. One star can swing a game, so injury news matters. Teams on the second night of a back-to-back, or at the end of a long road trip, are often tired. Defensive form counts too.',
    how: 'Back either team to win, overtime included. No draws. Bets settle at the close.',
    result: (r, ev, w, l) => { const a = 98 + Math.floor(r() * 24), b = a - 1 - Math.floor(r() * 14); return `${w} beat ${l} ${a}–${b}`; },
  },
  rugby: {
    name: 'Rugby', type: 'duel', draw: 0.03, tau: 0.5, margin: 0.08, per: 2, team: true, days: d => cal(d, every(6, 7), [3, 6]),
    roster: ['Ashford Wolves', 'Bramley Bulls', 'Calder Clansmen', 'Dunmore Dragons', 'Easton Lions', 'Fallowfield Saints', 'Glenmoor Rams', 'Harwick Warriors'],
    event: (r) => ({ title: '', about: `Premiership match, 80 minutes. ${pick(r, ['Saturday afternoon', 'Friday night', 'Sunday lunchtime'])} kick-off.` }),
    sub: x => `Played ${x.rec[0] + x.rec[1]} · won ${x.rec[0]}, lost ${x.rec[1]} · last 5: ${x.form.slice(-5).join(' ')}`,
    notes: [
      { p: 0.4, kind: 'flyhalf', eff: -0.35, src: ['confirmed', 'rumour'], v: {
        confirmed: [['{n} lose their fly-half to a hamstring injury', 'The team sheet shows an 18-year-old in his place.'], ['{ns} fly-half ruled out', 'A hamstring strain; a youngster from the academy starts.'], ['{n} confirm a change at fly-half', 'Their first choice misses out with a hamstring injury.']],
        rumour: [['{ns} fly-half a doubt', 'He trained alone this week.'], ['Fitness worry over {ns} fly-half', 'He was seen with his thigh strapped at training.'], ['{ns} playmaker said to be struggling', 'He did not take part in the team run, sources say.']] } },
      { p: 0.35, kind: 'weather', k: -1, eff: 0, tau: 1.4, src: ['analyst'], v: { analyst: [['Heavy rain forecast for {e}', 'A wet ball means more handling errors and a closer game.'], ['Wet and windy conditions expected for {e}', 'Forecasters expect a downpour around kick-off.'], ['Storm could make {e} a scrappy affair', 'Bad weather tends to close the gap between sides.']] } },
      { p: 0.35, kind: 'rotate', eff: -0.25, src: ['rumour'], v: { rumour: [['{n} expected to rest key forwards', 'They have a cup quarter-final next week.'], ['{n} could rotate their pack', 'Several forwards are said to be managed ahead of a cup tie.'], ['Changes expected for {n}', 'The coach hinted at "freshening things up".']] } },
      { p: 0.3, kind: 'captain', eff: 0.2, src: ['confirmed'], v: { confirmed: [['{ns} captain returns from injury', 'Named in the starting fifteen this morning.'], ['{n} welcome back their captain', 'He starts after four weeks out.'], ['Captain back for {n}', 'The team sheet confirms his return.']] } },
      { p: 0.25, kind: 'kicker', eff: -0.2, src: ['rumour'], v: { rumour: [['{ns} goal-kicker a doubt', 'He was not seen kicking at the captain\'s run.'], ['Kicking worry for {n}', 'Their main goal-kicker is said to have a sore groin.']] } },
      { p: 0.25, kind: 'scrum', eff: 0.15, src: ['analyst'], v: { analyst: [['{ns} scrum has been dominant lately', 'They have won more scrum penalties than anyone over the last month.'], ['{n} strong up front, figures show', 'Their lineout has been the league\'s most accurate in recent games.']] } },
    ],
    tip: 'Records and form show strength. Home sides do a little better. Rain closes games up. Teams sometimes rest players before a big match. The fly-half and goal-kicker matter most; so does a strong scrum.',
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
      { p: 0.35, kind: 'tip', eff: -0.2, src: ['confirmed'], v: { confirmed: [['{n} had to replace his cue tip', 'A new tip takes time to bed in.'], ['New cue tip for {n}', 'His old one split in practice yesterday.'], ['{n} confirms a cue tip change', 'He said it "feels a bit different".']] } },
      { p: 0.35, kind: 'practice', eff: 0.15, src: ['rumour'], v: { rumour: [['{n} "made three centuries in practice"', 'Said by a fellow player on social media.'], ['{n} said to be "flying" in practice', 'A practice partner says he has barely missed.'], ['Practice-room talk about {n}', 'Several players say his long potting looks sharp.']] } },
      { p: 0.35, kind: 'unwell', eff: -0.3, src: ['rumour'], v: { rumour: [['{n} said to be fighting a virus', 'He withdrew from a sponsor event yesterday.'], ['{n} said to be under the weather', 'He was seen leaving the venue early last night.'], ['Illness worry for {n}', 'He cancelled a media session, citing a cold.']] } },
      { p: 0.25, kind: 'tons', eff: 0.15, src: ['analyst'], v: { analyst: [['{ns} break-building has been sharp lately', 'His average break is up in recent matches.'], ['{n} scoring heavily this month', 'He has the highest pot success in the field over his last five matches.']] } },
      { p: 0.25, kind: 'table', k: -1, eff: 0, tau: 1.25, src: ['rumour'], v: { rumour: [['Tables at the {t} said to be playing slow', 'Players have complained about heavy cloths.'], ['Complaints about the table conditions at the {t}', 'Several players say the pockets are unusually tight.']] } },
    ],
    tip: 'Rankings and centuries show long-term class; recent form matters too. Equipment trouble and illness can throw a player off. Slow or tight tables make matches more of a lottery.',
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
      { p: 0.4, kind: 'average', eff: 0.2, src: ['analyst'], v: { analyst: [['{n} averaged over 104 last week', 'His best run of scoring this season.'], ['{ns} scoring is at a season high', 'His average over the last three matches is his best of the year.'], ['{n} finding his range, figures show', 'He has hit more 180s in the last fortnight than anyone.']] } },
      { p: 0.35, kind: 'wrist', eff: -0.3, src: ['rumour'], v: { rumour: [['{n} said to be playing through a wrist problem', 'He was seen icing it after his last match.'], ['Wrist worry for {n}', 'He practised for only half an hour, people at the venue say.'], ['{n} said to be in some pain with his throwing wrist', 'A fellow player mentioned it on a podcast.']] } },
      { p: 0.3, kind: 'darts', eff: -0.15, src: ['confirmed'], v: { confirmed: [['{n} switches to a new set of darts', 'He says they feel "a bit heavier".'], ['New darts for {n} tonight', 'His sponsor has given him a new design.'], ['{n} confirms a change of darts', 'He said he is "still getting used to them".']] } },
      { p: 0.25, kind: 'checkout', eff: 0.15, src: ['analyst'], v: { analyst: [['{ns} finishing is the sharpest it has been', 'His checkout rate over the last month is the best on tour.'], ['{n} taking his chances on the doubles', 'He has missed fewer darts at doubles than anyone lately.']] } },
      { p: 0.25, kind: 'crowd', eff: -0.1, src: ['rumour'], v: { rumour: [['{n} said to be rattled after crowd trouble last week', 'He was booed through his last match.'], ['{n} "not enjoying it", a friend says', 'He has been unhappy with the crowd at recent events.']] } },
    ],
    tip: 'The 3-dart average is the best guide to class. Form runs hot and cold. Finishing on the doubles wins matches. A change of darts, a niggle or a hostile crowd can upset a thrower.',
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
// Each kind has phrasings for each source; one is picked from its own random stream, so the wording says nothing the
// source doesn't (never whether it's true). {n} name, {ns} possessive, {e} event title, {t} tournament, {g} golf course.
export function moreNoteNews(W, ev, n) {
  const t = MORE[ev.sport].notes.find(x => x.kind === n.kind), x = n.k >= 0 ? moreRunner(W, ev, n.k) : null;
  const r = rng(W.seed, `nv:${ev.id}:${n.kind}:${n.k}`), [h, d] = pick(r, t.v[n.src]);
  const name = x ? x.name : '', f = str => str.replace(/\{ns\}/g, nmS(name)).replace(/\{n\}/g, name).replace(/\{e\}/g, ev.title).replace(/\{g\}/g, ev.title.replace(' Invitational', '')).replace(/\{t\}/g, ev.title.split(':')[0]);
  return { head: f(h), desc: f(d) };
}
