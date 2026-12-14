# BG27 The Edge: game specification

**Tagline:** 30 days. £10,000. What's your edge?

Status: Phases 1 and 2 built, 2026-12-13. This file is the source of truth. When a decision changes, update it here
first. It replaces the original long-form specification. The decisions that differ from that spec are listed in
section 12.

## 1. The game in one paragraph

A solo game. You start with £10,000 of play money and have 30 simulated days to make as much profit as you can by
buying fictional shares and commodities, backing fictional football results and taking positions on simulated
economic events. There are no AI players: you play against the market and against your own best runs. The world
underneath is a connected simulation, so research and judgement pay off on average, but a sensible decision can
still lose and a poor one can still win.

- No real money. No deposits, withdrawals, prizes or links to real betting or trading.
- Every company, team, person and event is fictional. Place names may be real; brands and clubs may not.
- Target playing time: 20 to 40 minutes a game.
- Hosting: static HTML, CSS and JavaScript on GitHub Pages. No backend, accounts or paid services.

## 2. Scoring

- **Score = profit = final net worth − £10,000.**
- Final net worth is cash plus every open position at the day-30 closing price, after the day-30 events settle.
  Sale costs aren't deducted from the final valuation.
- Nothing can be open after day 30: every bet and prediction market settles on or before day 30.
- No cap on stake sizes. Accepted risk: an all-in gamble will sometimes produce the best run.
- **Decision Quality (0 to 100)** is shown beside the score on the end report and in records, but never changes the
  score (section 8).

## 3. Game length

- 30 days only. The engine takes the number of days as a setting (`days: 30`) so a shorter game can be added later
  without a rewrite, but there's no 7-day or other mode in Phase 1.
- The player advances time manually. No timers, and no transactions are required on any day.

## 4. The daily loop

1. **Morning briefing:** what moved overnight, today's news, events settling today and soon, and updates on what you
   hold.
2. **Research:** each asset, match or event has its own page with its data, history and the intelligence available
   on it.
3. **Decide:** buy, sell, back a result, take a prediction position, or hold cash.
4. **Review and advance:** the Advance day button shows the day's orders in a short summary (one confirmation for the
   day, not one per trade). Undo is available for any action until the day closes.
5. **Close:** prices move, matches are played, events settle, news for tomorrow is generated and net worth is
   recorded. No long animations.

### Timing rules (to block exploits)

- News is published in the morning. Prices at the morning open already partly reflect it. How much depends on the
  source: confirmed facts mostly, rumours partly.
- Orders fill at the day's price plus the spread. The rest of the move happens at the close.
- Sources are wrong some of the time (section 6), so acting on news is a judgement, not a sure thing.
- Bookmaker odds react to injury news, but not always fully.
- Bets and predictions placed on a day can't be cancelled once the day closes. Before that, Undo refunds them in full,
  because the odds and outcomes don't change during the day.

## 5. Markets

| Market | Contents | How you profit | Liquidity |
|---|---|---|---|
| Shares | About 15 fictional companies across Technology, AI, Banking, Retail, Energy, Healthcare, Automotive, Property, Travel and Renewables | Price moves, plus dividends on set days | Buy and sell any day. Fractional shares allowed |
| Commodities (16, owner's list) | Precious metals: gold, silver, platinum, palladium · Energy: Brent crude oil, natural gas, uranium · Industrial metals: copper, aluminium, lithium, nickel · Agriculture: wheat, coffee, cocoa, sugar, corn. Daily drivers per commodity in `data.js` (market mood, growth, rate surprises, followers: silver→gold/copper, palladium→platinum, corn→wheat, sugar→corn). Supply and demand stories (`COM_NEWS` in `news.js`: drought, Middle East tensions, EV boom, recession fears, poor cocoa harvest, warm winter…) move a commodity and anything linked (EV news: lithium, nickel, copper, Volta Motors; recession: metals down, gold up; oil feeds airlines, travel, carmakers and energy shares) | Price moves | Buy and sell any day |
| Crypto (Phase 2) | 5 fictional coins: Lumencoin, Aurex, Pyxel, Nimbus Chain, Kitecoin | Price moves driven by market mood, a public confidence index, adoption, regulation news and network upgrades (3 coins have a network upgrade; test results come in the news) | Any day, wider spread per coin (0.4–1.2%) |
| Property (Phase 2) | 6 development projects in UK cities, rounds opening days 1, 4, 8, 12, 16, 20 for 4 days, completing by day 30 | Stake back plus the target return if on time; less if late (30% of the return), overrun (85% back) or the developer fails (45% back) | Locked until completion, valued at cost |
| Start-ups (Phase 2) | 5 fictional start-ups, rounds opening days 2, 7, 12, 17, 22, minimum £250 | At the milestone the stake is revalued: ×3, ×1.4, ×1, ×0.4 or ×0 | Locked until the milestone, valued at cost |
| Football | A fictional 10-team league, one round (5 matches) most days | Winnings at decimal odds on home, draw or away | Settles at that day's close |
| ~~Prediction markets~~ (removed by the owner: no value as bets; the events still happen, as news that moves prices) | 3 to 5 a week: interest rate decisions, inflation prints, company earnings beats, product launches, regulatory decisions | Winnings at decimal odds on a stated outcome ("Rate rise: Yes 1.85") | Held to settlement on a stated day within the game |

Each company has: share price, market cap, revenue and profit growth, debt, financial health, volatility, sentiment,
the next earnings date and its sensitivity to the economy (rates, growth, consumer confidence, commodity prices).

Each football match shows: recent form (last 5), league table, home advantage, injuries and suspensions, head to
head this season, and decimal odds with each outcome named.

Each prediction market shows: the question, the outcomes and their odds, the settlement day and the intelligence
available on it.

Costs: a buy/sell spread on shares and commodities (discourages churning), and a bookmaker margin of about 5–7% on
odds.

Phase 1 has no leverage, borrowing, short selling, derivatives or negative cash. You can't stake or invest more than
your cash.

## 6. Simulation engine

Outcomes come from the state of a simulated world, never from a script, and nothing the player does changes the world.

### World state
Interest rates, inflation, growth, consumer confidence, unemployment, market sentiment, currency strength, commodity
supply and demand, and regulatory uncertainty. These drift day to day and are moved by scheduled and random events.

### How it drives markets
- Sectors respond to the economy in different, noisy ways: property and heavily indebted companies to rates,
  retail to consumer confidence, energy to oil, technology and AI to regulation and sentiment.
- Companies have hidden drift (momentum), idiosyncratic volatility, and earnings results drawn against a public
  expectation, so a surprise moves the price and a known result doesn't.
- Commodities respond to supply shocks, growth and uncertainty, but never in a fixed way. Gold does not always rise
  when uncertainty does.
- Football: each team has hidden attack and defence strengths. Goals follow a Poisson model, so results are sampled,
  not chosen.
- Prediction markets settle from the world state on the stated day: the central bank's rule plus noise, the inflation
  print, the company's earnings result.

### Hidden truth vs what's shown
For every bet and prediction, keep four separate things: the true probability (hidden), the market's estimate, the
displayed odds (estimate plus margin) and the sampled outcome. The true probability is never shown during play.

### Where the edge comes from
Every edge must be visible to a careful player, and none may be a sure thing:
1. **Source reliability:** each item of intelligence has a known type and track record: Confirmed 95%,
   Analyst 70%, Rumour 50% (`SOURCES` in `src/data.js`). The price takes 80%, 50% and 40% of a claimed move at the
   open, before you can trade, so only analyst calls leave much on the table and rumours are often overdone.
2. **Slow or over-reactions:** prices and odds sometimes under-react to reliable news and over-react to rumours.
3. **Bookmaker blind spots:** the bookmaker's view of each team carries a persistent error, which form and underlying
   numbers can reveal over several days.
4. **Momentum and value:** hidden drift shows up in price history. Fundamentals pull mispriced companies back over
   weeks.
5. **Event exposure:** knowing which holdings an upcoming event affects.

### Randomness and reproducibility
- One seed per game. Every future draw is keyed to the seed plus the event's id (counter-based hashing, e.g.
  `hash(seed, "match:d14:3")`), not taken from a shared stream. Player actions can therefore never change an outcome,
  however many trades they make.
- The same seed always produces the same world, news and outcomes (tested).

### Accounting
- Money in integer pennies. Share quantities to 4 decimal places.
- Every transaction is recorded (day, asset, quantity, price, cost, cash after) so the portfolio can be rebuilt from
  the log.

## 7. Intelligence and news

- **Three layers:** Public (prices, financials, history, stats, economic data), Analysis (forecasts, earnings
  expectations, form analysis, valuation, probability estimates) and Intelligence (rumours, possible takeovers,
  early forecasts, conflicting opinions).
- Every item comes from the simulation: either a fact or a noisy estimate of the world state. No decorative
  headlines.
- Nothing published before an event reveals its outcome.
- News items have a headline, a short description, the day, the related assets or events, and the source type with
  its reliability. They're not labelled bullish or bearish: the player interprets them.
- No recommendations. The game never tells the player what to buy.

## 8. Decision Quality (0 to 100)

Judges decisions on what was knowable at the time, not on how they turned out.

- **Bets and predictions:** expected value at the time of the bet, from the hidden true probability:
  `EV = stake × (p_true × odds − 1)`.
- **Shares and commodities:** expected return over the holding period from the hidden drift and the known odds of any
  pending events, less the spread. Compared with holding cash.
- **Score:** stake-weighted average edge per decision, mapped to 0–100 (50 = break-even judgement). Exact mapping to
  be set by the bot tests.
- **End report:** "Skill vs luck": profit expected from your decisions against the profit you made. Biggest lucky
  break, and the best decision that lost.

## 9. Records and replay

Instead of a leaderboard:
- **Personal bests:** your top 10 runs (date, profit, return %, Decision Quality).
- **History:** every finished run, with trends (average profit, average Decision Quality, the markets you profit
  from).
- **Player profile:** from how you actually play, e.g. Conservative Strategist, Value Hunter, Momentum Investor,
  Calculated Risk-Taker, Diversified Investor.
- **Ghost line:** your best run's net worth, day by day, drawn faintly on the net worth chart.
- **Replay this world:** replays a finished game's seed. Replays are labelled and never count towards personal
  bests, because the future is known.
- Every new game is a new random world.

Stored in localStorage: the game in progress (resumes on reload) and the run history. Saves carry a version number
so old saves still load after updates.

## 10. Screens and design

### Navigation
- **Today:** day X of 30, net worth with today's change, cash, invested, profit %, best-run tile, the net worth chart
  with the ghost line, the briefing, "Movers & upcoming" (biggest moves and the soonest events, ordered by a neutral
  rule) and the allocation bar.
- **Markets (owner's mock-up):** icon tabs (Shares, Commodities, Crypto, Property, Start-ups, Sports; the selected one boxed), a search box (filters rows as you type) and, for shares, a sector menu; a count line with Sort (name, today, 5 days, price, your holding, P/E for shares); clean rows with an initials badge, name and sector, a sparkline with a gradient fill (green or red by today's move, grey when flat; owner), and price with today's change. Each row opens its page with research and the trade panel. Prediction markets were removed (owner); an old save's open prediction bets still settle.
- **Portfolio:** holdings (category, buy price, current price, invested, value, unrealised and realised profit,
  settlement day), allocation, exposure by market and sector, and transaction history.
- **Records:** personal bests, history, profile, replay.
- The trade panel shows key information, history, research, an amount box with 10/25/50/100% of cash, the cash
  available, the potential return where it can be calculated, and the settlement conditions.

Five tabs: Today, Markets, News, Portfolio, Records. Desktop and iPad: top tabs, Advance day in the header. iPhone: a 4-item bottom bar, and Advance day in each page heading (Today, Markets, Portfolio), not floating over the page (owner, after testing Phase 2).
No sideways scrolling of the page.

### Look (from the owner's mock-up, with fixes)
- Premium dark finance dashboard: near-black background, charcoal panels, subtle borders, clean type, compact tables,
  smooth charts, restrained motion. Nothing casino-like: no flashing, no heavy gradients, no decorative badges.
- Emerald only for "up", muted red only for "down", white and grey for neutral. The brand accent and the Advance day
  button don't use the "up" green. The button is white.
- Fixes to the mock-up: the allocation segments must add up to 100%; odds always name the outcome; times are "Today"
  or "Day 11", not hours; no club names that point at real clubs; show today's change under net worth; "Market
  opportunities" becomes "Movers & upcoming"; the Rank tile becomes Best run.
- Plain words over trading jargon.

## 11. Testing

A headless runner (Node, no UI) plays thousands of complete games with simple bots: hold cash, random, diversified,
high risk, momentum, value, and a research-driven bot that only sees what a player sees.

It must show:
- the research-driven bot beats random on average, and its edge is modest (no guaranteed winning strategy);
- higher risk doesn't automatically mean higher profit;
- no market or timing trick is a sure thing (news timing, settlement, the spread);
- outcomes match their true probabilities (calibration);
- prices stay plausible (no runaway or collapse to zero without cause), and extreme results are rare but possible;
- the accounting always balances (the log rebuilds the portfolio exactly);
- the same seed gives the same world.

Sensitivity tests on the main parameters, with the assumptions written down here once balanced.

### After Phase 2: news, more sports, History and Help (owner's requests)

- **Your briefing (Today, owner):** replaces the general Briefing, which repeated News. "Today": your bets settling tonight, results days and dividends for shares you hold, payouts of your property and start-up investments, plus funding rounds closing tonight and economic figures due today. "About your holdings and bets": this morning's stories that mention something you hold, have bet on or invested in (main stories first, up to 6). Never padded with general stories; with nothing held it says so.
- **Commodity profiles (owner):** each commodity page shows what it's used for, where it comes from and who buys it (`COM_INFO`); price, 5-day change, typical day and spread; the 20-day range; what moves it, read from its real drivers (market mood, growth, rates, the commodity it follows and those that follow it); the news to watch for (`COM_NEWS`: how often, the stories that push it up and down); linked markets (same or opposite direction in the same stories, and oil-sensitive shares for oil); and the case for and against from those facts only.
- **Company profiles (owner):** each share page shows the business (customers, how it makes money, edge, competitors in the game and outside: `CO_INFO`); key tiles (market value, P/E against its sector, dividend, typical day); financials (4 years of revenue, profit, margin, debt, health); what moves the shares, read from the company's real sensitivities (`s`) and market link (`beta`); coming up (results, dividend, regulator decisions, launches); the analysts' target; and the case for and against from those facts.
- **Coin profiles (owner):** each coin page shows what it's for, who uses it, how it works, its edge and rivals (`COIN_INFO`); market value, users, typical day and spread; the confidence index as daily bars with the change and the average so far (shown, not judged); supply, the largest 10 wallets' share, developers, exchanges and team; risks (regulation, volatility against other coins, liquidity, upgrade); and the case for and against from those facts only.
- **Property profiles (owner):** each project page is an investor profile like the start-ups: size and finished value, who it's for, how investors get paid back, demand drivers and the local market (`PROP_INFO`, `CITY_INFO`); the developer (years, track record); the build (stage, construction risk, fixed-price or cost-plus contract, contingency); the deal (raising, target return, loan-to-value, first or second charge, rate exposure); and the case for and against from those facts. Pre-sold or pre-let share, contingency and the contract are noisy readings of the hidden health (own key `prinfo:{id}`): in 300 games the weakest profiles paid about ×0.96 and the strongest ×1.05.
- **Start-up profiles (owner):** each start-up page is an investor profile: pitch, city, founded, staff, stage; the niche (customers, problem, how it makes money, edge, UK market size, named rivals); traction (6 months of revenue bars, growth, customers, renewal rate, cash runway, annual revenue); founders; the deal (valuation and its multiple of revenue, backers, use of funds, milestone); and the case for and against, built only from those facts. Renewal and runway are noisy readings of the hidden health (own random key `suinfo:{id}`): good profiles (score +1 or more over renewal, runway and growth) averaged about 1.5× and poor ones about 0.65× in 300 games; any one can still pay nothing.
- **News tab, redesigned (owner):** icon tabs with counts (like Markets); on All one full-width band per area in a fixed order (Shares, Commodities, Crypto, Property & start-ups, Sports, Economy), each with its colour, count and the 3 newest stories (side by side on desktop), and See all (owner: the mixed top stories were confusing); each story shows a category label, a morning time (05:30–08:59, fixed by its id), headline, description, source, and the markets it mentions with today's move. Today's briefing and detail pages use the same story layout.
- **News tab** (`src/ui/news.js`, `#news-{all|shares|commodities|crypto|ventures|sports|economy}`): about 20–30 stories a
  morning, grouped by area under All. The owner tried a "What it means" line and leads list and removed them: they made
  it too obvious. Stories are shown as written with their source label only; how reliable each source is lives in the
  Help guide. Items are never labelled good or bad.
- **Background stories** (`flavourNews` in `src/news.js`, own random stream `flav:{day}`): announcements with no effect
  (offices, appointments, sponsorships, quotes) and facts from public numbers (price streaks, analysts' targets, a
  coin's confidence index, form runs, round deadlines). They never change the world, so working out which stories
  matter is part of the game.
- **Sports** (`src/sports.js`): Markets → Sports has Football, F1, Boxing and Horse racing.

  | Sport | Calendar | Market | Hints in the news |
  |---|---|---|---|
  | F1 | Days 3, 8, …, 28; 10 drivers in 5 teams | Win, margin 14% | Practice times (noisy), upgrades, grid penalties, a driver unwell, rain (more random) |
  | Boxing | Days 4, 9, …, 29 | Fighter A, draw (4%), fighter B; margin 6% | Making weight, training-camp injuries, sparring talk |
  | Horse racing | Odd days; 8 of 48 horses | Win, margin 16% | The going against each horse's ground preference, trainer form, late money, lameness |

  Each runner has a hidden strength; win chances are a softmax of strength over tau and results are Gumbel draws. The
  bookmaker has a small persistent error per runner, half-weights news by its source's reliability, and under-weights
  the ground. Bets are kind `sport`; their profit counts in the Sports category with football.
- **History** (top-bar clock icon, `#history`): every transaction by day. Removed from Portfolio.
- **Help guide** (top-bar ? icon, `#help`, `src/ui/help.js`): the aim, a day in the game, scoring, each market, how news
  works (source reliability), costs, Decision Quality and tips. Its numbers must match the engine.
- **Start again from day 1** in the gear menu: a fresh world (counts towards records) or the same world (practice).

Results with sports (`node test/sim.mjs 200`): all 14 checks pass. F1, boxing and racing chances are calibrated within
2 points; random −£224, research +£936, oracle +£5,836 (bookmaker errors were halved after a first run gave the oracle
+£11,037, which meant too much hidden edge).

### Phase 2 results (`node test/sim.mjs 200`)

| Bot | Mean profit | Median | Profitable | Avg Decision Quality |
|---|---|---|---|---|
| Random | −£261 | | | |
| Diversified, hold | +£92 | +£69 | 55% | 33 |
| Momentum, daily churn | −£2,023 | −£2,048 | 4% | 39 |
| High risk | −£894 | −£9,997 | 2% | 33 |
| Research (public information, now including ventures) | +£936 | +£220 | 54% | 59 |
| Oracle | +£3,942 | +£3,218 | 84% | 60 |

All 13 checks pass. New ones: property expected payout ×1.024 vs actual ×1.027, start-ups ×1.027 vs ×0.998 (so the
odds shown are honest), crypto 0% of coins beyond 0.2× to 4× (mean ×1.01).

Phase 2 assumptions:
- Ventures are a latent quality that drifts daily; the outcome is quality plus noise. Progress reports (analyst, sd 0.6)
  and gossip (rumour, sd 1.1) in the news are the edge. Property is slightly positive on average, start-ups about
  break-even with a long tail: a careful reader of the news should do better than the average.
- Unexpected rate rises hurt property projects (interest-rate exposure).
- Saves moved to version 2: a game in progress from Phase 1 can't be resumed, and old records' seeds replay into
  different worlds because the world now has more markets.

### Phase 1 results (`node test/sim.mjs 200`, 200 worlds per bot)

| Bot | Mean profit | Median | Profitable | Avg Decision Quality |
|---|---|---|---|---|
| Hold cash | £0 | £0 | 0% | – |
| Random | −£380 | −£723 | 34% | 40 |
| Diversified, hold | +£133 | +£123 | 64% | 38 |
| Momentum, daily churn | −£1,224 | −£1,236 | 10% | 44 |
| High risk (30% on the longest odds daily) | −£7,521 | −£9,997 | 2% | 30 |
| Research (public information only) | +£215 | −£387 | 46% | 58 |
| Oracle (uses hidden values; an upper bound) | +£2,923 | +£2,205 | 73% | 60 |

All checks pass: calibration within 1 point (matches and prediction markets), accounting exact to the penny, prices
plausible (0.5× to 1.9× over 30 days) and the same seed gives the same world whatever the player does.

Assumptions and limits:
- The research bot is crude, so its edge is a floor for a careful human, not a ceiling. The oracle shows how much edge
  the world contains.
- The football bookmaker's error per team starts at about 0.08 in log goals and fades 3% a match. Raising it is the
  main lever if football feels too hard to beat.
- Decision Quality's mapping (asset edges per 1%, bet edges per 6%, tanh) is provisional; Phase 3 tunes it.

## 12. Changes from the original specification

| Original | Decision | Why |
|---|---|---|
| 9 AI competitors and a live leaderboard | Removed. Solo play with personal bests and history | Owner: the game is purely the player's decisions |
| Quick (7 days), Quarterly, Investor, Prediction and Daily modes | 30 days only | Owner. The engine keeps the length as a setting |
| Ranking on net worth | Profit (net worth − £10,000), no stake cap | Owner: keep scoring simple |
| Property development and start-ups | Phase 2, as short events (rounds of a few days, paying out within the 30 days) | Years-long investments don't fit 30 days |
| Five sports | Football only | Each sport needs its own model and screens |
| About 30 companies | About 15, plus 3 commodities | Fewer, richer companies suit a 20–40 minute game |
| Cryptocurrency, silver, natural gas | Built in Phase 2 | Scope |
| Six tabs including Research and News | Four tabs. Research on each item's page, news in the briefing | Fewer detours. Fits an iPhone bottom bar |
| A confirmation for every transaction | One review per day, plus Undo | Less friction over 30 days |
| Separate random streams | Each event's draw keyed to seed + event id | Streams still shift if the number of draws depends on the player |
| Decision Quality in Phase 3 | Basic version in Phase 1 | Without rivals, it's what separates skill from luck |
| Difficulty levels, achievements | Later | Prove the core game first |

## 13. Phases

1. **Core game:** everything above.
2. **More markets (built):** crypto (about 5 coins), silver and natural gas, and property and start-ups if redesigned as
   short-horizon events.
3. **Depth and balance:** richer economic links, better research, a fuller Decision Quality score, more bot testing.
4. **Replayability:** a shared daily seed, achievements, difficulty levels, an optional online leaderboard (would
   need a small backend), and a 7-day game.

## 14. Proposed architecture

Plain ES modules with no framework and no build step, so GitHub Pages serves the repo as it is.

```
index.html            app shell
css/app.css           design tokens (dark) and components
src/rng.js            seeded, counter-based random draws keyed by event id
src/world.js          economy state and daily update
src/stocks.js         companies, dividends, earnings, prices
src/commodities.js    gold, oil, copper
src/football.js       league, strengths, fixtures, Poisson results, bookmaker odds
src/predictions.js    event markets and settlement
src/news.js           news and intelligence from the world state
src/engine.js         a game: new, advance day, settle, end
src/ledger.js         pennies, orders, positions, transaction log
src/quality.js        Decision Quality and skill vs luck
src/records.js        saves, history, personal bests
src/ui/*.js           Today, Markets, Portfolio, Records, trade panel, charts
test/sim.mjs          headless bots and checks (node test/sim.mjs)
```

The engine modules never touch the page. The UI only reads the engine's state and calls its actions, so the
headless tests run the same code as the game.

## News engine (owner: "build all", Dec 2026; `src/threads.js`)
- **Storylines:** rumours and claims about companies and coins run 2–6 days: an opener from a named outlet, follow-ups (65% a day) and an ending: confirmed, denied (60% of false ones) or fizzled out. Truth is drawn at the start from the outlet's hidden reliability, its slant (−0.2 on good news in one area) and the company's hidden health (±0.12). Follow-ups back the claim 82% of the time if true, 25% if false (was 75% and 30%). Endings are stated as facts; the storyline sheet shows the timeline and the price since it began, never a probability.
- **Prices:** the market trusts each outlet at its type's usual rate (analyst 70%, rumour 50%) and takes a quarter of each follow-up's weight (was 40%). The price holds that share of the claim (60% at the open, 40% by the close). A confirmation moves the rest (50% open, 20% close, then 18% and 12% on the next two closes) and changes a share's value (`lnV`); a denial reverses 80% at the open; a fizzle fades over two days.
- **Outlets:** The Daily Ledger, Northgate Research, Sector Insider (analyst), City Wire, Market Chatter, Chainside (rumour). Reliability is the usual ±0.15 noise per game, hidden. The Source record (bottom of News) counts each outlet's storylines by ending and how its follow-ups pointed.
- **Hidden health drives news:** company and coin story direction leans on drift, the value gap and upcoming results (`health()`).
- **Timing:** confirmed one-day company news overshoots at the open 30% of the time (×1.4, back by the close); otherwise half at the open and a fifth the next day. Results are priced ahead: 70% of each change in the readings moves the price by the close, and the result moves it on the surprise against that ("beats, but by less than hoped").
- **Knock-on effects:** company stories carry a same-sector weight (`sp`, −0.15 to +0.3); coin hacks hit every coin at 0.3.
- **Variety and themes:** headlines fill in client, region and years; each week has a talking point (`THEMES`, shown on News) that makes its sectors 2.5× as likely to get stories and tilts their direction slightly.
- **Tests:** the news reader bot (public facts only: outlet records, follow-ups, price) must beat random and stay modest and below the oracle. The reader stakes 0.8 × the gap between what the evidence says and the price (12% to 30% of its money) and holds through a confirmed ending's drift. 150 games: reader +£229 (69% profitable), random −£523, research +£677, oracle +£4.5k.

## Appearance (owner, Dec 2026)
- Light and dark mode: the header button cycles Auto (follows the device), Light and Dark, saved in `localStorage bg27-theme`. An inline script in `index.html` applies it before first paint and sets the browser bar colour. Colours are tokens in `:root` (light versions under `[data-theme="light"]` and the light media query); no component hard-codes a colour.

## Trading and News conveniences (owner, Dec 2026; `src/ui/prefs.js`)
- **Your position first:** an asset page shows what you hold (quantity, average cost, value, profit, and today's move on it) right under the price.
- **Quick amounts:** buying offers £250, £500, £1,000 (greyed when you have less) and Max; selling offers 25%, 50% and All (All is exact to the penny).
- **Watchlist:** the star on any asset page adds it; watched assets come first on Markets under a Watchlist heading. Stored on the device (`bg27-watch`), shared by every game.
- **New since you last looked:** a dot on News tabs with stories you haven't opened that tab for today, on the News nav button, and on stories in a storyline you've opened that arrived after you last read it. Stored per world (`bg27-seen:{seed}`).
- On phones the Appearance switch moves from the header to the menu, so Undo fits.

## Loan (owner's request)
- **Borrow up to £10,000** at any time from Portfolio (Loan card) or the warning card. The money goes into cash and can be
  used anywhere: shares, commodities, coins, bets, property and start-ups.
- **Interest is deliberately high:** 0.12% a day plus the base rate ÷ 365 (about 0.13% a day, roughly £390 over 30 days on
  £10,000). It's charged every night at the close (minimum 1p) and added to what you owe.
- **Repay any amount at any time**, in full or in part. Borrowing and repaying can be undone until you advance the day.
- **Net worth is assets minus the loan**, so it can go negative. Anything still owed at the end comes off the final figure;
  the end screen shows the interest paid.
- **Warning at 75%:** what you owe ÷ what you could sell (cash plus shares, commodities and coins; bets and venture stakes
  don't count). Above it, new buys, bets and investments are refused; nothing is sold for you. Only repaying lowers the
  figure (selling just turns holdings into cash), so the player chooses what to sell, then repays. A borrow or a spend that
  would take you over 75% is refused too.
- Sim check (`test/sim.mjs`): a loan makes random play worse and doesn't double a skilled bot's profit after interest.

## Portfolio redesign (owner)
- **Only what you hold:** the allocation legend lists held markets largest first with their £ value, cash last; nothing at 0%.
- **Pie or bar:** a Pie / Bar switch on Allocation (pie by default), remembered on the device (`bg27-alloc`). The ring shows
  the share invested in the middle.
- **Net worth card:** net worth (after the loan, if any), change since the start and today, the net worth chart from day 3,
  and tiles: cash ready, best and worst holding by return (with a loan: you own, you owe, cash ready). Unrealised and realised
  profit in one line under it.
- **One fact line** on concentration, never advice: the biggest market's share and the biggest single holding, or "N% of
  what you own is in one …" when one holding is over half.
- **Holdings as cards** grouped by market with a subtotal (shares, commodities, crypto, property, start-ups, open bets),
  each with a colour edge matching the chart and its share of the portfolio; tapping opens the asset. Two columns on desktop.
  Empty sections are gone: a "Not in yet" line links to the markets you haven't used. The old sector exposure chart is
  removed (each card names its sector).
- **Loan card** sits above Allocation while you owe money, at the bottom otherwise.
- **Today:** a short "Your portfolio" card (small ring, top four lines, biggest holding, Open ›); while everything is cash,
  a full cash ring with Browse Markets and Read today's news.

## Game modes and more sports (owner)
- **Mode menu:** on first launch and on every new game, three cards: **The Edge** (everything, 30 days, £10,000),
  **Sports Challenge** (sports betting only, 7 days, £1,000, no loan) and **Investor Challenge** (shares, commodities,
  crypto, property and start-ups; 30 days, £10,000). `MODES` in `data.js`; the mode is saved with the game (`G.mode`,
  `W.mode`); older saves and records count as The Edge.
- **Each mode shows only its own markets and news.** Sports only: Markets becomes Sports with an icon tab per sport, News
  tabs are the sports, Today shows "On today" by sport instead of movers and the economy, no loan card, and Help hides the
  investing sections. Investing only: no Sports tab, no sports news. The engine refuses buys, investments and borrowing in
  Sports Challenge and sports bets in Investor Challenge.
- **Records per mode:** Records has a tab per mode; personal bests and the best-run line on the chart are per mode.
- **Seven more sports** (`src/sports_more.js`): tennis (women's and men's tours, surface preference), cricket (T20 league),
  golf (one-day 12-player shootouts), basketball, rugby (draws about 1 in 30), snooker and darts. Each has a fictional
  roster, form, rankings or a league table, news clues true at their source's rate, bookmaker odds with a margin and a
  persistent error, results news the next morning, and its own calendar for 30-day and 7-day games. Same machinery as F1,
  boxing and racing.
- Sim checks: in Sports Challenge random betting loses to the margin (about −£40 on £1,000), betting with the true chances
  wins (about +£330, the ceiling), and the new sports' true chances are calibrated.

## Main menu (owner)
- The top-right ☰ button (it was a gear) and "Main menu" at the foot of Today open the main menu: the logo, the game in progress
  with Continue, "Start a new game" with the three mode cards, and Appearance.
- Picking a mode while a game is in progress asks first ("End this game?"); it won't count towards records.
- Records' "New game" buttons open the same menu. The first-launch picker is unchanged.
- Compact layout: one-row mode cards, small logo, Appearance on one line; it fits a phone screen without scrolling (checked down to iPhone SE 1st gen; very short screens drop the descriptions). Cards show cash and days only (owner removed "no loan").
- The main menu opens once per visit (once per browser tab, so the automatic reload after an update doesn't reopen it).
- Today: "Your portfolio" now sits above "Your briefing".

## Help screenshots (owner)
- The Help guide shows real screenshots of the game (10, each in light and dark; the current theme's is shown, the other
  never loads): main menu, Today, Portfolio summary, shares list and a buy, a property round, a match card and a bet slip,
  a news band and the Loan card. Sections a mode doesn't have are skipped with their pictures.
- Framed and not tappable, with a one-line caption. WebP, ~25 KB each, lazy-loaded, sized so the page doesn't jump.
- They're generated, not hand-made: `node tools/help_shots.cjs` (site served on :8765) plays a short game in a phone-sized
  browser and captures them; `python3 tools/help_shots.py` converts to WebP and writes `src/ui/helpshots.js` (sizes).
  Re-run both whenever a captured screen changes, then stamp and commit `img/help/`.

## Single-mode wording (owner, fix)
- Sports Challenge showed investing items: the briefing listed start-up funding rounds closing and economy figures, and its
  empty text mentioned shares; Portfolio and Today's ring said "invested" and "sales … dividends". Investor Challenge showed
  bets and odds wording. Now mode-aware: the briefing (rounds and economy figures only with investing), the ring ("staked"
  with sports only), Portfolio's realised line ("Settled bets so far" in Sports Challenge), and Help (A day in the game,
  Scoring, How news works: outlets, storylines and price reactions only with investing, a Sports news part only with
  betting; Borrowing, Costs, Decision Quality, Tips). Checked by playing a full Sports Challenge and an Investor
  Challenge and scanning every screen for the other mode's words.

## Out of money (owner)
- After each close (and on loading an older save), if cash is under £1 and nothing can still pay out (no holdings, open
  bets or locked investments), the game ends: `isBust()`/`endEarly()` in engine.js set `W.done` and `P.over` (saved, so a
  reload stays ended). Borrowing can't rescue it: with nothing to sell, any loan is over the 75% warning at once.
- An "Out of money" pop-up shows the night's results, start, final net worth and profit, with Main menu first. The end
  screen reads "Out of money on day N"; the run counts towards that mode's records; the main menu labels it.

## Decision Quality counts stake size (owner)
- Bets and property/start-up investments are judged by average log growth per £ staked (`sizedEdge()` in quality.js):
  outcomes × the stake's share of net worth before it (`f`). Small stakes score on value as before; the score falls as the
  share grows, is negative past about twice the Kelly size, and an all-in that can lose everything scores at the floor.
  Shares, commodities and crypto trades are unchanged. Entries store `g` (sized edge), `f` and `label`; older saves without
  `g` score as before.
- Examples (one bet): a 25% shot at 4.42 scores 81 at 1% of your money, 58 at 5%, 29 at 10%, 2 all-in. A 60% favourite at
  1.85 scores 84 at 2%, 51 at 25%, 2 all-in.
- The end report adds the biggest stake (share of your money) and the points stake sizes cost; "Best decision that lost"
  only picks bets that were good at their stake. Simulation (100 games): reckless all-in bot 28 → 2; careful bots ±3.

## Checks, stake fact and first-game badge (owner)
- Bet slip and investment preview add a fact: "That's 30% of your money; if it loses, your net worth falls to £7,000"
  (investments: the share only). Facts, not advice.
- End screen: a first game with a loss says "First game played" instead of "Your first record".
- Simulation: the start-up payout check uses 3 standard errors of the sample (never looser than 0.05 when it can be
  tighter); random betting in the Sports Challenge is checked on its expected value (negative: the margin) and its result
  within 3 standard errors of that. Both failed by chance at 100 games before.
- `test/ui_modes.cjs` plays every mode in a phone browser and fails on script errors, failed requests, sideways scrolling,
  empty pages or the other mode's wording. The Checks workflow runs it and the simulation on every push; `main` is merged
  only after Checks passes.

## News order gives nothing away (owner, news engine review)
- Every list of stories sorts with `byStoryTime` (`src/news.js`): newest day first, then a publication time fixed by a hash
  of the story's id. That covers the News tab, Today's briefing ("About your holdings") and a market's news on its sheet.
- Fixed: the briefing listed market-moving stories before background ones, and a market's sheet listed background stories
  first (the world makes them last). Both gave away which stories matter.
- `test/sim.mjs` checks it over 150 worlds ("News giveaway"): list order must not predict a background story, a direction
  or a true claim; headline and description length must not predict a true claim beyond its source's reliability; and every
  wording with 40+ stories is true as often as its sources predict (|z| under 4). A power check confirms the raw creation
  order *would* be caught (AUC 0.99). Run it after any change to the news engine.

## News figures match the size of the effect (owner, news engine #1)
- Company news and company storylines carry figures (`sizeFigs()` in `src/threads.js`): contract and deal values and their
  share of market value, fines and recall costs, buyback size and share of the company, broker targets against yesterday's
  close, profit guidance changes, forecast changes, a lost customer's share of sales, takeover premiums, delay lengths.
- Each figure is the story's move if true (m) × a fixed factor, with about ±25% noise (log-normal, sd 0.25). Drawn from
  their own random stream (`fig:{day}:{id}`, `fig:{storyline}`), so every price and outcome is unchanged for each seed.
  A storyline keeps the same figures from opening to ending.
- `test/sim.mjs` checks the figures follow the size (log correlation within each wording over 0.6; 0.78) and don't predict
  truth beyond the source (|z| under 4). Commodities and coins have no figures yet.
- Help → News, "How prices react": one line saying what the figures mean.

## Football storylines and sports outlets (owner, news engine #3)
- `src/fstories.js`: four football outlets (Touchline Times, Matchday Wire, The Back Page, Terrace Talk), reliability fixed
  per game within ±0.15 of the usual and hidden (`W.fOutlets`). Up to two claims a morning that a club's top scorer or
  first-choice centre-back is injured, for its match one to three days ahead (`W.fthreads`). Follow-ups from any outlet
  each morning until the match (70%, 85% on match day), supporting with chance 0.8 if true and 0.25 if not.
- On match day the claim becomes the match's injury, replacing a one-off report on the same player. A key player counts
  more: `F_EFF` att 0.30, def 0.26 on log goals (one-off reports: 0.14 and 0.12). The bookmaker allows for half of what it
  believes; it believes the outlet type's usual reliability and takes a quarter of each follow-up. What was knowable (`pF`,
  used for Decision Quality) weighs the type's reliability and every follow-up in full.
- The next morning's team sheet ends it ("started against" or "missed the match", official data). The News tab has a
  Football source record (claims, missed, played, follow-ups right); a storyline's sheet shows the claim, follow-ups,
  the match and each outlet's record. Help → News covers it (Sports Challenge and All in one).
- Sim checks: claims true as often as the hidden reliability says; follow-ups informative (Brier 0.138 vs 0.233);
  knowable chances beat the bookmaker on those matches; reading a storyline fully moves a chance by 3.1 points on
  average (needs 2+; the margin is 6%); match calibration unchanged.

## News variety (owner, after a measured review)
- Measured over 20 games per mode (names, numbers and filler words stripped; official data left out): the smaller sports
  had 2–5 wordings each (basketball 84% repeats in a 7-day game), economy 9, property and start-ups 5, and the analyst
  target story ran ~49 times a game.
- Smaller sports (`sports_more.js`): every note kind has 2–4 phrasings per source (`v: { src: [[head, desc], …] }`;
  `{n}`, `{ns}`, `{e}`, `{t}`, `{g}`), and each sport gained new kinds with real effects (tennis jet lag and home crowd;
  cricket spinner and top-order form; golf wrist and caddie; basketball defence, road trip and resting starters; rugby
  goal-kicker and scrum; snooker break-building and table conditions; darts finishing and crowd). Tips mention them.
  F1, boxing and racing notes have 3 phrasings each (`NOTE_V` in `sports.js`). Tennis wording is gender-neutral.
- Football: 18 manager quotes and 4 press settings; one-off injury reports have 4 phrasings per source.
- Analyst targets: three companies on the weekly refresh (with last week's target), otherwise only when a share opens on
  the other side of its target from yesterday's close.
- More background stories (companies 20, coins 12, economy 14) and phrasings for economy surveys and rate leaks, property
  and start-up progress reports, and share readings (results, approvals, upgrades, launches), each keeping the same
  strength of wording ("comfortably", "serious") as before.
- Every phrasing is picked from its own random stream, never from the hidden truth. `test/sim.mjs`'s wording check now
  includes the sports notes (164 wordings; each sports item carries its note's position `ni` for the test).
- Result (repeat rate in a game): basketball 84% → 45%, tennis 73% → 34%, snooker 67% → 33%, football 52% → 27%,
  economy 82% → 55%, property 79% → 54%, start-ups 74% → 45%, shares 71% → 56%; target story 49 → about 20 a game (12 on refresh days, the rest when a price crosses its target).
