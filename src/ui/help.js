// The Help guide: rules and how the game works. Numbers here must match the engine (data.js, sports.js,
// ventures.js): update both together.
import { SOURCES, START_CASH, SPREAD, MARGIN, LOAN, MODES, modeOf, startOf } from '../data.js';
import { MORE } from '../sports.js';
import { money0, esc } from './fmt.js';
import { SHOTS } from './helpshots.js';

// Real screenshots (owner), light and dark; CSS shows the one for the current theme. Made by tools/help_shots.cjs.
const img = (id, t, cap) => { const [w, h] = SHOTS[`${id}-${t}`] || [360, 300]; return `<img class="${t === 'light' ? 'lt' : 'dk'}" src="img/help/${id}-${t}.webp" width="${w}" height="${h}" alt="${esc(cap)}" loading="lazy" decoding="async">`; };
const shot = (id, cap) => `<figure class="hshot">${img(id, 'light', cap)}${img(id, 'dark', cap)}<figcaption>${esc(cap)}</figcaption></figure>`;
const shots = (...xs) => `<div class="hshots">${xs.map(([id, cap]) => shot(id, cap)).join('')}</div>`;
const pc = x => `${+(x * 100).toFixed(2)}%`;
const SECTIONS = [
  ['start', 'The aim'], ['modes', 'Game modes'], ['day', 'A day in the game'], ['scoring', 'Scoring and records'], ['shares', 'Shares'],
  ['commodities', 'Commodities'], ['crypto', 'Crypto'], ['property', 'Property projects'], ['startups', 'Start-ups'],
  ['sports', 'Sports betting'], ['economy', 'Economy and results'], ['news', 'How news works'], ['loan', 'Borrowing'], ['costs', 'Costs'],
  ['quality', 'Decision Quality'], ['tips', 'Tips'],
];

export function helpView(G) {
  const MD = modeOf(G), S0 = startOf(G);
  const skip = new Set(MD.invest ? (MD.sports ? [] : ['sports']) : ['shares', 'commodities', 'crypto', 'property', 'startups', 'economy', 'loan']);
  const sec = (id, body) => skip.has(id) ? '' : `<section class="card helpsec" id="h-${id}"><h2>${SECTIONS.find(s => s[0] === id)[1]}</h2>${body}</section>`;
  const TOC = SECTIONS.filter(([k]) => !skip.has(k));
  const r = k => Math.round(SOURCES[k].rel * 100);
  const I = MD.invest, B = MD.sports; // what this mode has: investing, betting
  const only = (on, html) => on ? html : '';
  return `<div class="pagehead"><div><h1>Help guide</h1><p class="muted">The rules, every market, and how the world works</p></div></div>
  <nav class="card toc"><h2>Contents</h2><div class="chips">${TOC.map(([k, l]) => `<button class="chip" data-go="help-${k}">${l}</button>`).join('')}</div></nav>
  ${sec('start', `<p>This game is <b>${esc(MD.name)}</b>: you have <b>${MD.days} days</b> and <b>${money0(S0)}</b> of play money. Make as much profit as you can ${MD.invest ? (MD.sports ? 'by investing, trading and betting' : 'by investing and trading') : 'by betting on sport'} in a fictional world. Every company, coin, team, player, driver, fighter and horse is made up.</p>
    <p>Each game is a new <b>world</b>, named by a six-letter code. The world doesn't react to you: prices, results and news would be the same whatever you did. Your only edge is judgement.</p>`)}
  ${sec('modes', `<ul class="howl">${Object.values(MODES).map(m => `<li><b>${esc(m.name)}:</b> ${esc(m.tag)}. ${m.days} days, ${money0(m.cash)}${m.loan ? ', borrowing allowed' : ', no borrowing'}.</li>`).join('')}</ul>
    <p>Each mode shows only its own markets and news, and keeps its own records and best run. Pick a mode when you start a new game (the ☰ main menu, top right).</p>
    ${shots(['modes', 'The ☰ main menu: carry on with your game, or start a new one in any mode.'])}`)}
  ${sec('day', `<ol class="howl">
    <li><b>Morning.</b> Prices open, overnight results arrive and the day's news is published. Prices have already reacted to the news before you can trade.</li>
    <li><b>Your turn.</b> Read the News, research anything in Markets, then ${I ? (B ? 'buy, sell, bet, invest' : 'buy, sell, invest') : 'place bets'} or simply hold cash. Doing nothing is allowed and often wise.</li>
    <li><b>Advance day.</b> A short review lists your orders. Undo is available until you confirm.</li>
    <li><b>Close.</b> Prices close, matches and races are run, markets settle and payouts are made. A results pop-up shows how you did, then the next morning opens.</li></ol>
    <p>On day ${MD.days}, <b>Finish game</b> ${MD.invest ? `values everything you hold at the day-${MD.days} close` : 'settles the last bets and ends the game'}.</p>
    ${shots(['day', 'Today: your net worth so far, and Advance day (top right) to close the day.'])}`)}
  ${sec('scoring', `<p>Your score is your <b>profit</b>: net worth at the end minus ${money0(S0)}. Net worth is ${I ? `cash, plus holdings at today's prices, plus ${B ? 'open bets and ' : ''}locked investments at what you paid` : 'cash plus your open bets at what you staked'}.</p>
    <p><b>Out of money:</b> if you have under £1 in cash and nothing that can still pay out (${I ? (B ? 'no holdings, open bets or locked investments' : 'no holdings or locked investments') : 'no open bets'}), the game ends there and counts towards your records.</p>
    <p>Records keeps your finished games and personal best. The grey line on the chart is your best run, so you can race it.</p>
    <p><b>Start a new game</b> (the ☰ main menu, top right): pick a mode and get a fresh world. Each finished game counts towards that mode's records.</p>
    ${MD.invest ? shots(['scoring', 'Portfolio: net worth, what you own and owe, and profit so far.']) : ''}`)}
  ${sec('shares', `<p>15 fictional companies across sectors such as banking, technology, energy and travel. Buy and sell any day, in any amount from £1 (fractions of a share are fine).</p>
    <ul class="howl"><li>Prices move with the market mood, the economy (rates, growth, confidence, commodity prices), company news and results.</li>
    <li>Each company page shows its price history, valuation (P/E), debt and health, analysts' target price (updated weekly) and its next results day.</li>
    <li>Some companies pay a <b>dividend</b> on a set day: a cash payment to holders at the close the day before.</li>
    <li>On results day, the price jumps or drops depending on how results compare with what the market expected.</li>
    <li>Each company has a full profile: the business, its customers, edge and competitors, financials, <b>what moves the shares</b> (interest rates, consumer confidence, oil, regulation and growth, as the game really prices them), what's coming up, the analysts' target and the case for and against.</li></ul>
    ${shots(['shares-list', 'Markets → Shares: tap a company to open its page.'], ['shares-buy', 'Buying: the preview shows what you get after the spread. Undo works until you advance the day.'])}`)}
  ${sec('commodities', `<p>16 commodities in four groups. Buy and sell any day (${pc(SPREAD.commodity)} spread).</p>
    <ul class="howl"><li><b>Precious metals</b> (gold, silver, platinum, palladium): gold tends to hold up when markets are nervous and slips when rates rise unexpectedly. Silver follows gold; platinum and palladium are partly industrial.</li>
    <li><b>Energy</b> (Brent crude oil, natural gas, uranium): supply news, weather and politics. Oil feeds into shares: energy companies rise with it; airlines, travel and carmakers suffer.</li>
    <li><b>Industrial metals</b> (copper, aluminium, lithium, nickel): follow the economy's growth. Lithium and nickel also follow electric car demand.</li>
    <li><b>Agriculture</b> (wheat, coffee, cocoa, sugar, corn): weather and harvests. Corn follows wheat partly.</li>
    <li>Watch the news: a drought, a strike or a warm winter can move a commodity, and some stories touch several (recession fears hit metals; electric car news touches lithium, nickel, copper and carmakers).</li>
    <li>Tap any commodity for its full profile: what it's used for, where it comes from, what moves it, the news to watch for, linked markets and the case for and against.</li></ul>`)}
  ${sec('crypto', `<p>Five fictional coins. Buy and sell any day, but they move several times as much as shares and each trade costs a wider spread (0.4% to 1.2%, shown on each coin).</p>
    <ul class="howl"><li>Prices follow overall crypto mood, each coin's <b>confidence index</b>, adoption news, regulation and outages.</li>
    <li>Each coin has a full profile: what it's for and how it works, its edge and rivals, market value, users, supply and how concentrated the holdings are, the confidence index day by day, its risks, and the case for and against.</li>
    <li>Three coins have a planned <b>network upgrade</b>: test results in the news hint at whether it will go live on time.</li></ul>`)}
  ${sec('property', `<p>Development projects in UK cities. Each has a <b>funding round</b> open for 4 days; you can only invest while it's open, and only above the minimum.</p>
    <ul class="howl"><li>Your money is locked until completion (always by day 30) and counts at cost until then. You can't sell.</li>
    <li>At completion: <b>on time</b> pays your stake plus the target return; <b>late</b> pays the stake plus 30% of the return; a <b>cost overrun</b> pays back 85%; if the <b>developer goes into administration</b> you get 45% back.</li>
    <li>Each project has a full profile: the scheme and who it's for, how investors get paid back, the local market, the developer's track record, the build (stage, contract, contingency) and the deal (loan-to-value, security, rate exposure), with the case for and against.</li>
    <li>Clues to how it will go: the track record, how much is pre-sold or pre-let, a fixed-price contract, the contingency, construction risk, interest-rate exposure, and site reports in the news.</li></ul>
    ${shots(['property', 'An open funding round: the target return, completion day, minimum and construction risk.'])}`)}
  ${sec('startups', `<p>Young companies raising money. Each round is open for 4 days, minimum £250. At its milestone your stake is revalued and paid out.</p>
    <ul class="howl"><li>Possible outcomes: <b>×3</b> (a big success), <b>×1.4</b>, <b>×1</b> (money back), <b>×0.4</b>, or <b>nothing</b> if it shuts down.</li>
    <li>Most start-ups disappoint and a few pay well. Each has a full profile: its niche and edge, revenue and growth, customers, how many renew, months of cash left, founders, backers and the price (valuation against revenue), with the case for and against.</li>
    <li>Clues to how it's really doing: the team, the competition, customers renewing, cash runway, and investor briefings and gossip in the news.</li></ul>`)}
  ${sec('sports', `<p>Back an outcome at decimal odds. A £10 bet at 3.50 returns £35 if it wins (£25 profit) and nothing if it loses. Bets settle at the close of the day they're played.</p>
    <ul class="howl"><li><b>Football:</b> a 10-team league, a round most days. Back home, draw or away. Look at form, the table, expected goals (xG, the quality of chances) and team news.</li>
    <li><b>F1:</b> a Grand Prix every 5 days, once in a 7-day game (10 drivers). Back a driver to win. Clues: car and driver form, the championship, practice times, upgrades, grid penalties and the weather. Rain makes races less predictable.</li>
    <li><b>Boxing:</b> a fight every 5 days, once in a 7-day game. Back either fighter or the draw (rare). Clues: records, recent form, the weigh-in and training-camp news.</li>
    <li><b>Horse racing:</b> a feature race every other day (8 runners). Back a horse to win. Clues: form figures (recent finishing positions, oldest first), the trainer, ground preference against the day's going, and late money.</li>
    ${Object.values(MORE).map(m => `<li><b>${esc(m.name)}:</b> ${esc(m.how)} ${esc(m.tip)}</li>`).join('')}
    <li>${MD.days <= 7 ? 'In the 7-day Sports Challenge the calendar is packed: something is on in most sports every day or two.' : 'Each sport has its own calendar; Markets shows what\'s on today and what\'s coming up.'}</li>
    <li>Odds include the bookmaker's margin, so the implied chances add up to more than 100% (about ${pc(MARGIN)} extra in football and boxing, more in races with big fields). Bookmakers are good but not perfect.</li></ul>
    ${shots(['sports-card', 'A match: the two teams, their form and the odds. Tap an outcome to bet.'], ['sports-bet', 'The bet slip: pick a stake and see what it returns if it wins.'])}`)}
  ${sec('economy', `<p>Interest-rate decisions, inflation and growth figures, and company results are announced on stated days. They aren't bets: they move prices.</p>
    <ul class="howl"><li>Surveys, trackers and analyst readings in the news hint at what's coming, and they get more accurate as the day gets closer.</li>
    <li>A surprise moves prices; an expected result is usually already in the price.</li>
    <li>Higher rates tend to hurt property and growth companies. Strong growth helps copper and most shares.</li></ul>`)}
  ${sec('news', `<p>Around 20 to 30 stories are published every morning. Some matter, many don't: working out which is the game. Nothing tells you whether a story is good, bad or already in the price.</p>
    ${only(I, shots(['news', 'News by market: each story shows its source, and the company it\'s about with today\'s move.']))}
    <table class="tbl"><thead><tr><th>Source</th><th class="r">How often it's right</th></tr></thead><tbody>
      <tr><td>Official data</td><td class="r">Always: it's a fact</td></tr>
      <tr><td>Confirmed (${I ? 'company statements, announcements' : 'official statements: teams, organisers, stewards'})</td><td class="r">About ${r('confirmed')}%</td></tr>
      <tr><td>Analyst outlets</td><td class="r">Usually about ${r('analyst')}%</td></tr>
      <tr><td>Rumour outlets</td><td class="r">Usually about ${r('rumour')}%</td></tr></tbody></table>
    ${only(I, `<h3>Outlets</h3>
    <ul class="howl"><li>Analyst and rumour stories come from six named outlets: The Daily Ledger, Northgate Research, Sector Insider, City Wire, Market Chatter and Chainside.</li>
    <li>Each outlet's reliability is fixed for the game but hidden, and can be well above or below its type's usual rate. Some are too keen on good news in one area.</li>
    <li>The Source record at the bottom of News shows how each outlet's storylines have ended so far. The market trusts each outlet at its type's usual rate, so learning which ones to believe is an edge.</li></ul>
    <h3>Storylines</h3>
    <ul class="howl"><li>Rumours and claims about companies and coins run as storylines over 2 to 6 days: an opening report, follow-ups from other outlets, then an ending.</li>
    <li>Every storyline ends <b>confirmed</b>, <b>denied</b> or <b>fizzled out</b>. Tap the storyline chip on a story to see it from the start.</li>
    <li>Follow-ups that back the claim are more common when it's true, but not every one is right. The market only partly reacts to them.</li>
    <li>A confirmed ending keeps moving the price for a couple of days. A denial reverses the move quickly; a fizzle fades more slowly.</li>
    <li>Stories about a company tend to reflect how it's really doing, so a run of stories pointing one way, and its results, often tell the same story.</li></ul>
    <h3>How prices react</h3>
    <ul class="howl"><li>Prices react to a story at the open, before you can trade: strongly to confirmed news, less to analysts and rumours.</li>
    <li>Confirmed company news sometimes overshoots at the open and partly falls back by the close; more often the price keeps moving its way into the next day.</li>
    <li>Many company stories give a figure: a contract's value, a fine, a broker's target, a profit upgrade or a takeover premium. The figure is about the size of the story's effect if it's true: a contract worth a quarter of a company's market value matters more than one worth 3%. It says nothing about whether a story is true.</li>
    <li>Some stories move rivals in the same sector too: a profit warning can hit its peers, and a takeover can lift them.</li>
    <li>Results are measured against what's expected: as readings come in, prices move ahead of the day. A company can beat forecasts and still fall if it beat by less than hoped.</li>
    <li>Readings on results, site progress and launches are noisy: several pointing the same way are worth more than one.</li>
    <li>Each week has a talking point (shown at the top of News) that brings more stories about its sectors.</li></ul>`)}
    ${only(B, `<h3>Sports news</h3><ul class="howl"><li>Team news, injuries, form, practice times, the weather and the going are published before each event, from the same kinds of source.</li>
    <li>Bookmakers adjust odds for team news, but not always fully, and they don't always weigh the ground or the weather properly.</li></ul>
    <h3>Football storylines</h3><ul class="howl"><li>A football outlet may report that a club's top scorer or first-choice centre-back is injured, one to three days before a match. Other outlets follow it up, some backing the claim and some doubting it.</li>
    <li>Each outlet's reliability is fixed for the game but hidden. The Football source record at the bottom of News shows how each outlet's claims have turned out so far.</li>
    <li>The odds are set in the morning, before the team news. The team sheet, the morning after the match, shows whether he played. Tap a story's storyline button to see it all in one place.</li></ul>`)}`)}
  ${sec('loan', `<p>You can borrow up to ${money0(LOAN.max)} from the Loan card on Portfolio, and repay any amount, any day, with no fee.</p>
    <ul class="howl"><li>Interest is charged every night at the close and added to what you owe: ${(LOAN.daily * 100).toFixed(2)}% a day plus the base rate's daily share, about 0.13% a day in all. On ${money0(LOAN.max)} that's roughly £400 over a 30-day game, so borrowing only pays if your edge beats it.</li>
    <li>A rate rise by the central bank makes your loan dearer from the next day.</li>
    <li>Borrowed money can go anywhere: shares, commodities, crypto, ${B ? 'bets, ' : ''}property and start-ups.</li>
    <li><b>Loan warning:</b> if what you owe goes above ${Math.round(LOAN.warn * 100)}% of what you could sell (cash plus shares, commodities and coins), new buys, ${B ? 'bets ' : ''}and investments stop until you're back under. Nothing is sold for you. Only repaying lowers the figure (selling just turns holdings into cash), so you decide what to sell to raise the cash, then repay. ${B ? 'Bets and venture stakes' : 'Property and start-up stakes'} don't count as sellable, so spending borrowed money on them gets you there faster.</li>
    <li>Anything still owed at the end comes off your final net worth, and your score is that net worth less £10,000. Your net worth can fall below zero.</li></ul>
    ${shots(['loan', 'The Loan card on Portfolio: what you owe, today\'s rate and how much more you can borrow.'])}`)}
  ${sec('costs', I ? `<ul class="howl"><li>Shares: ${pc(SPREAD.share)} spread on each buy and sell.</li><li>Commodities: ${pc(SPREAD.commodity)}.</li><li>Crypto: 0.4% to 1.2% depending on the coin.</li>
    ${only(B, '<li>Bets: the bookmaker\'s margin is built into the odds.</li>')}<li>Loan: about 0.13% a day on what you owe.</li><li>There are no fees for property and start-ups, but the money is locked.</li></ul>
    <p>You can't short-sell or go below £0 cash; you can borrow up to ${money0(LOAN.max)} (see Borrowing). Trading for the sake of it loses money to costs.</p>`
    : `<ul class="howl"><li>The bookmaker's margin is built into the odds, so backing every outcome loses money.</li><li>There are no other fees.</li></ul>
    <p>You can't stake more than your cash, and there's no borrowing in this mode. Betting for the sake of it loses money to the margin.</p>`)}
  ${sec('quality', `<p>At the end, Decision Quality (0 to 100) judges each decision on what was knowable at the time, not on luck: a good call that didn't come off still scores well. <b>Stake size counts:</b> ${B ? 'a bet' : 'an investment'} is judged by how much it grows your money on average, so a good price on a stake that's too big for your money is marked down. Small stakes score on value alone; the bigger the share of your money, the bigger the cut, and going all-in scores near zero. 50 is break-even judgement. It's a guide while the game is in development.</p>
    <p>The end screen also shows your best and worst decisions, your biggest drawdown and a style profile.</p>`)}
  ${sec('tips', `<ul class="howl"><li>Check the source before acting on a story, and ${I ? 'how far the price has already moved' : 'whether the odds have already moved'}.</li>
    <li>Spread your money: one bad day shouldn't end your game.</li><li>Small edges add up over ${MD.days} days; big all-in ${I ? 'positions' : 'bets'} usually don't.</li>
    ${only(B, '<li>Look for odds that seem out of line with the evidence, not for the most likely winner.</li>')}${only(I, '<li>Locked money can\'t be used for later chances, so watch the payout days.</li>')}</ul>`)}`;
}
