// UI check for every game mode (owner): plays a few days in a phone-sized browser and fails on
// - script errors or failed requests,
// - pages that scroll sideways or come up empty,
// - wording from another mode (Sports Challenge showing investing words, Investor Challenge showing betting words).
// Usage: serve the site (python3 -m http.server 8765), then  node test/ui_modes.cjs [url]
const { chromium, devices } = require('playwright');
const URL = process.argv[2] || 'http://localhost:8765/';

const LEAK = {
  sports: /\b(shares?|invest\w*|commodit\w*|crypto|coins?|property|start-?ups?|dividends?|loan|borrow\w*|interest rate|inflation|growth figure|funding round)\b/i,
  invest: /\b(bets?|betting|odds|bookmaker|football|tennis|horse|on today)\b/i,
};
// Lines that legitimately name the other mode's things: the mode list, records tabs, and a few general phrases.
const ALLOW = [/The Edge|Sports Challenge|Investor Challenge/, /no borrowing in this mode/i, /Spread your money/i,
  /stake back plus|stake is revalued|your stake plus|pays back|share of your money/i, /They aren't bets/i, /a good call that didn't/i];

const wait = (p, ms = 350) => p.waitForTimeout(ms);
const go = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await wait(p, 400); };
const click = (p, sel) => p.evaluate(s => document.querySelector(s)?.click(), sel);

(async () => {
  const b = await chromium.launch();
  const problems = [];
  const plan = { sports: 7, invest: 3, all: 3 };
  for (const [mode, days] of Object.entries(plan)) {
    const c = await b.newContext({ ...devices['iPhone 13'], colorScheme: mode === 'invest' ? 'light' : 'dark' });
    const p = await c.newPage();
    p.on('pageerror', e => problems.push(`${mode}: script error: ${e.message}`));
    p.on('response', r => { if (r.status() >= 400) problems.push(`${mode}: ${r.status()} ${r.url()}`); });
    await p.goto(URL); await wait(p, 600);
    await p.click(`[data-act="newmode:${mode}"]`); await wait(p, 500);
    const pages = mode === 'sports' ? ['today', 'markets', 'news-all', 'portfolio', 'records', 'history', 'help']
      : ['today', 'markets-shares', 'markets-commodities', 'markets-crypto', 'markets-property', 'markets-startups', ...(mode === 'all' ? ['markets-sports'] : []), 'news-all', 'portfolio', 'records', 'history', 'help'];
    const seen = new Set();
    const scan = async where => {
      const r = await p.evaluate(() => ({ text: document.querySelector('#main').innerText + '\n' + (document.querySelector('#modal').hidden ? '' : document.querySelector('#modal').innerText),
        wide: document.documentElement.scrollWidth > innerWidth + 1, empty: document.querySelector('#main').innerText.trim().length < 40 }));
      if (r.wide) problems.push(`${mode}: ${where} scrolls sideways`);
      if (r.empty) problems.push(`${mode}: ${where} is empty`);
      if (!LEAK[mode]) return;
      for (const line of r.text.split('\n')) {
        if (!LEAK[mode].test(line) || ALLOW.some(a => a.test(line))) continue;
        const k = line.trim().slice(0, 120);
        if (!seen.has(k)) { seen.add(k); problems.push(`${mode}: other mode's wording on ${where}: "${k}"`); }
      }
    };
    for (let d = 1; d <= days; d++) {
      // do something each day: a small bet, a small buy
      if (mode !== 'invest') {
        await go(p, mode === 'sports' ? 'markets' : 'markets-sports');
        if (await p.$('.mcard [data-open^="match:"]:not(.mhead)')) {
          await click(p, '.mcard [data-open^="match:"]:not(.mhead)'); await wait(p);
          if (await p.$('#stake')) { await p.fill('#stake', '20'); await p.dispatchEvent('#stake', 'input'); await click(p, '#sheet [data-act^="bet:"]'); await wait(p); }
          await click(p, '#sheet [data-act="close"]'); await wait(p);
        }
      }
      if (mode !== 'sports' && d === 1) {
        await go(p, 'markets-shares'); await click(p, '.mlist li [data-open]'); await wait(p);
        await p.fill('#amt', '500'); await p.dispatchEvent('#amt', 'input'); await click(p, '#sheet [data-act^="buy:"]'); await wait(p);
        await click(p, '#sheet [data-act="close"]'); await wait(p);
      }
      for (const pg of pages) { await go(p, pg); await scan(`day ${d} ${pg}`); }
      await go(p, 'today');
      await p.locator('[data-act="advance"]:visible').first().click(); await wait(p);
      await click(p, '#modal [data-act="confirm-advance"]'); await wait(p, 700);
      await scan(`day ${d} results`);
      await click(p, '#modal [data-act="modal-close"]'); await wait(p);
    }
    await go(p, 'today'); await scan('end');
    console.log(`${mode}: ${days} days played, ${pages.length} pages a day`);
    await c.close();
  }
  await b.close();
  if (problems.length) { console.log(`FAIL  ${problems.length} problem(s):`); for (const x of problems) console.log('  - ' + x); process.exit(1); }
  console.log('PASS  every mode: no errors, no sideways scrolling, no empty pages, no wording from another mode');
})();
