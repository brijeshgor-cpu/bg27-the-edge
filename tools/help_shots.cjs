// Help guide screenshots (owner). Plays a short game in a phone-sized browser and captures real screens,
// in light and dark, into img/help/{id}-{theme}.png; tools/help_shots.py then turns them into WebP.
// Run with the site served locally:  python3 -m http.server 8765  then  node tools/help_shots.cjs [url]
// Re-run whenever a captured screen changes, then stamp and commit img/help/.
const { chromium, devices } = require('playwright');
const path = require('path');
const URL = process.argv[2] || 'http://localhost:8765/';
const OUT = path.join(__dirname, '..', 'img', 'help');
const wait = (p, ms = 350) => p.waitForTimeout(ms);

async function go(p, hash) { await p.evaluate(h => { location.hash = h; }, hash); await wait(p, 450); }
async function closeSheet(p) { await p.evaluate(() => document.querySelector('#sheet [data-act="close"]')?.click()); await wait(p); }
async function closeModal(p) { const b = await p.$('#modal:not([hidden]) [data-act="modal-close"]'); if (b) { await b.click(); await wait(p); } }
async function advance(p) {
  await p.locator('[data-act="advance"]:visible').first().click(); await wait(p);
  await p.click('#modal [data-act="confirm-advance"]'); await wait(p, 600); await closeModal(p);
}
// Screenshot one element, or the union of several, without the fixed header and bottom bar.
async function shot(p, id, theme, sels, opts = {}) {
  if (opts.el) { // a fixed layer (sheet or modal): screenshot the element itself
    const l = p.locator(sels[0]).first();
    if (!(await l.count())) { console.log('MISSING', id, sels[0]); return; }
    await p.addStyleTag({ content: '#sheet .shead { display: none !important; }' });
    await l.evaluate(e => e.scrollIntoView({ block: 'center' })); await wait(p, 200);
    await l.screenshot({ path: path.join(OUT, `${id}-${theme}.png`) });
    console.log('shot', id, theme, '(element)'); return;
  }
  const box = await p.evaluate(({ sels, pad }) => {
    const els = sels.flatMap(s => [...document.querySelectorAll(s)].slice(0, s.includes('li') ? 4 : 1));
    if (!els.length) return null;
    els[0].scrollIntoView({ block: 'start' });
    const r = els.map(e => e.getBoundingClientRect());
    const x = Math.min(...r.map(q => q.left)) - pad, y = Math.min(...r.map(q => q.top)) - pad;
    return { x: Math.max(0, x + scrollX), y: Math.max(0, y + scrollY), width: Math.max(...r.map(q => q.right)) - x + pad, height: Math.max(...r.map(q => q.bottom)) - y + pad };
  }, { sels, pad: opts.pad ?? 8 });
  if (!box) { console.log('MISSING', id, sels.join(', ')); return; }
  if (opts.maxH) box.height = Math.min(box.height, opts.maxH);
  await p.screenshot({ path: path.join(OUT, `${id}-${theme}.png`), clip: box, fullPage: true });
  console.log('shot', id, theme, Math.round(box.width), 'x', Math.round(box.height));
}

(async () => {
  require('fs').mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  for (const theme of ['light', 'dark']) {
    const c = await b.newContext({ ...devices['iPhone 13'], colorScheme: theme, deviceScaleFactor: 2 });
    const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL); await wait(p, 600);
    await p.click('[data-act="newmode:all"]'); await wait(p, 500);
    await p.addStyleTag({ content: 'header.bar, #bnav, .toast { visibility: hidden !important; } #sheet { box-shadow: none !important; }' });

    // Shares: the list, then a buy with the preview line.
    await go(p, 'markets-shares');
    await shot(p, 'shares-list', theme, ['.mhead2', '.mlist li']);
    await p.click('.mlist li [data-open]'); await wait(p);
    await p.fill('#amt', '2000'); await p.dispatchEvent('#amt', 'input'); await wait(p);
    await shot(p, 'shares-buy', theme, ['#sheet .trade'], { el: true });
    await p.click('#sheet [data-act^="buy:"]'); await wait(p); await closeSheet(p); await wait(p);

    // Sports: a match card, then a bet with the returns line.
    await go(p, 'markets-sports-football');
    await shot(p, 'sports-card', theme, ['.mcard']);
    await p.click('.mcard [data-open^="match:"]:not(.mhead)'); await wait(p);
    await p.fill('#stake', '50'); await p.dispatchEvent('#stake', 'input'); await wait(p);
    await shot(p, 'sports-bet', theme, ['#sheet .trade'], { el: true });
    await p.click('#sheet [data-act^="bet:"]'); await wait(p); await closeSheet(p); await wait(p);

    // Property: an open funding round.
    await go(p, 'markets-property');
    await shot(p, 'property', theme, ['.vcard.st-open']);

    // Loan: borrow £2,000, then the card.
    await go(p, 'portfolio');
    await p.click('.loancard [data-open="loan:me"]'); await wait(p);
    await p.fill('#amt', '2000'); await p.dispatchEvent('#amt', 'input'); await wait(p);
    await p.click('#sheet [data-act^="borrow"]'); await wait(p); await closeSheet(p); await wait(p);
    await go(p, 'portfolio');
    await shot(p, 'loan', theme, ['.loancard']);

    // Two days on: Today's header and net worth, the portfolio summary, a news band, the main menu.
    await advance(p); await advance(p);
    await go(p, 'today');
    await p.evaluate(() => { const h = document.querySelector('#main .pagehead'); while (h.nextElementSibling && !h.nextElementSibling.matches('section.hero')) h.nextElementSibling.remove(); });
    await shot(p, 'day', theme, ['.pagehead', 'section.hero .nwcard'], { maxH: 300 });
    await go(p, 'portfolio');
    await shot(p, 'scoring', theme, ['.pfhero']);
    await go(p, 'news-all');
    await shot(p, 'news', theme, ['.nband'], { maxH: 900 });
    await p.evaluate(() => document.querySelector('header [data-act="menu"]').click()); await wait(p, 500);
    await shot(p, 'modes', theme, ['#modal .mbox'], { el: true });
    if (errs.length) console.log('ERRORS', errs);
    await c.close();
  }
  await b.close();
})();
