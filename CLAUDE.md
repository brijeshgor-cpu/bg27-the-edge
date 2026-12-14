# BG27 The Edge: working notes for Claude

A solo investing and betting game with play money: 30 days, £10,000, make the most profit. Static HTML, CSS and
JavaScript, hosted on GitHub Pages. The full, agreed specification is `docs/spec.md`. Read it before building anything,
and update it first whenever a decision changes.

## Owner's fixed decisions
- **Name:** BG27 The Edge. Tagline: "30 days. £10,000. What's your edge?"
- **Solo play.** No AI players, rivals or live leaderboard. You compete with your own personal bests.
- **30-day game only.** Keep the length as an engine setting, but don't add other modes until the owner asks.
- **Score = profit** (final net worth − £10,000), open positions valued at the day-30 close. No stake cap.
- **Play money only.** Nothing that touches real money, real betting or real trading.
- **All fictional:** companies, clubs, people and events. Real place names are fine; real brands and clubs are not.
- **No recommendations.** The game gives evidence, never "buy this".
- **Look:** premium dark finance dashboard from the owner's mock-up, never casino-like. Emerald for up, muted red for
  down, and neither used as the brand accent.

## Engine rules (don't break these)
- The world never depends on the player. Every random draw is keyed to the seed plus the event id (`src/rng.js`).
  Never draw from a shared stream whose position depends on what the player did.
- Keep four things apart for every bet: the true probability (hidden), the market's estimate, the displayed odds and
  the sampled outcome. The true probability is never shown during play. It's used only for Decision Quality after
  settlement.
- Every news item and research figure comes from the world state, as a fact or a noisy estimate of it. Nothing
  published before an event may reveal its outcome.
- Money is integer pennies. Every transaction goes in the log, and the log must rebuild the portfolio exactly.
- **Before every commit that changes `src/`, run `python3 tools/stamp.py`.** It versions every module in an import map in `index.html` (hash of contents). Without it, iPhone Safari mixed cached old and new files after a deploy and the page stuck on "Loading the markets" (fixed after the commodities release). index.html also shows a Reload card if the game hasn't started after 8 s. The script also writes a build id (`<meta name="build">`, `version.json`, the CSS link): on each load the page fetches `version.json` uncached and, if a newer build is live, reloads itself once (`?b=build`), so a cached old page never lingers.
- **Help screenshots are generated:** after changing a screen the Help guide shows (menu, Today, Portfolio, shares list/buy, property, match/bet slip, News, Loan card), re-run `node tools/help_shots.cjs` (site on :8765) then `python3 tools/help_shots.py`, stamp and commit `img/help/` (see docs/spec.md, Help screenshots).
- **Checks before deploying (owner):** GitHub Pages serves `main`. Push the work branch first; the Checks workflow (`.github/workflows/checks.yml`) runs `node test/sim.mjs 100` and `node test/ui_modes.cjs` (every mode: no errors, no sideways scrolling, no empty pages, no wording from another mode). Merge to `main` only once Checks is green. `tools/check.sh` runs the same locally. Tolerances in the simulation come from the sample (3 standard errors), so a failure means something changed, not bad luck.
- Every bet settles by day 30.
- 16 commodities in four groups (`COMMODITIES`, `COM_GROUPS` in `data.js`; drivers m/g/rt/follow applied in `closeAssets`); commodity stories in `COM_NEWS` (`news.js`) with linked targets. SAVE_VERSION 3 (the world from a seed changed).
- Prediction markets were removed from the game (owner). `src/predictions.js` still runs the economy and company events (they drive prices and news), and `predSheet`/the engine's prediction bets stay only so old saves settle.
- Markets list (owner's mock-up): `assetList()` in `views.js` (icon tabs `MTABS`, `#mq` search filters rows in `app.js` without a redraw, `select[data-sel]` sets `S.sec`/`S.sort`). Styles `.mtabs`, `.mlist`, `.mbadge`, `.mspark` at the end of `css/app.css`.
- The engine modules don't touch the DOM. The UI reads state and calls actions, so `test/sim.mjs` runs the same code.

## Code map
- `src/rng.js` seeded draws · `src/data.js` companies, commodities, teams, sources, costs · `src/world.js` economy and
  the daily open and close · `src/stocks.js` · `src/football.js` · `src/predictions.js` · `src/ventures.js` property and start-up rounds · `src/news.js` (shocks, readings, results and background stories)
- `src/ledger.js` account in pennies · `src/engine.js` the game API (newGame, buy, sell, bet, undo, advance, report,
  saves) · `src/threads.js`, `src/sports_more.js` (seven extra sports) and `MODES` in `src/data.js` (game modes) storylines, outlets and weekly themes · `src/quality.js` Decision Quality and profiles · `src/records.js` localStorage
- `src/sports.js` F1, boxing and horse racing · `src/ui/news.js` the News tab · `src/ui/help.js` the Help guide (keep its numbers in step with the engine) · `src/app.js` state, routing (`#today`, `#markets-{shares|commodities|crypto|property|startups|sports-{football|f1|boxing|racing}}`; `#markets-predictions` redirects to shares, `#portfolio`, `#records`) and events · `src/ui/` views,
  detail sheets, charts, formatting · `css/app.css` · `test/sim.mjs` headless bots and checks
- `window.BG27.game` exposes the running game in the browser console.

## Working rules
- Balance with the headless bots (`node test/sim.mjs`) before tuning by feel. The research-driven bot must beat random
  on average by a modest margin, and no strategy may be a sure thing. Record the tested values in `docs/spec.md`.
- Check every screen at iPhone width (390px) and desktop, with no sideways page scroll.
- Saves in localStorage carry a version. Old saves must still load after an update, or be migrated.
- Keep the UI plain-spoken: no trading jargon where a plain word works.
