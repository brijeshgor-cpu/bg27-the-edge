// The app: state, routing and event wiring. Game logic lives in engine.js; this file only calls it.
import { newGame, advance, buy, sell, bet, invest, undo, todaysActions, netWorth, borrow, repay, isBust, endEarly } from './engine.js';
import { saveGame, loadGame, addRun, runs } from './records.js';
import { newSeed } from './rng.js';
import { newsView, catsFor, shownNews } from './ui/news.js';
import { MODES, modeOf, startOf } from './data.js';
import { SP_TABS } from './ui/views.js';
import { helpView } from './ui/help.js';
import { todayView, marketsView, portfolioView, recordsView, historyView, betResult, overnightHTML } from './ui/views.js';
import { assetSheet, matchSheet, predSheet, ventureSheet, eventSheet, threadSheet, loanSheet } from './ui/sheet.js';
import { watchList, toggleWatch, seen, markTab, markThread } from './ui/prefs.js';
import { threadById } from './threads.js';
import { esc, money, money0, signed, qty, price, cls } from './ui/fmt.js';

const S = { view: 'today', mt: 'shares', sec: 'All', grp: 'All', sort: 'name', sheet: null, side: 'buy', out: null };
const $ = s => document.querySelector(s);
const main = $('#main'), sheetEl = $('#sheet'), scrim = $('#scrim'), modal = $('#modal'), toastEl = $('#toast');

const saved = loadGame();
let G = saved || newGame(newSeed());
const firstLaunch = !saved;
let bustOnLoad = false;
if (isBust(G)) { endEarly(G); saveGame(G); bustOnLoad = true; } // a save left with no money (from before this rule)
if (G.W.done) addRun(G);

const VIEWS = ['today', 'markets', 'news', 'portfolio', 'records', 'history', 'help'];

function route() {
  const h = (location.hash || '#today').slice(1);
  const [v, sub, sub2] = h.split('-');
  S.view = VIEWS.includes(v) ? v : 'today';
  if (S.view === 'markets' && sub === 'football') { S.mt = 'sports'; S.sp = 'football'; } // old address
  else if (S.view === 'markets' && ['shares', 'commodities', 'crypto', 'property', 'startups', 'sports'].includes(sub)) S.mt = sub;
  else if (S.view === 'markets' && sub === 'predictions') S.mt = 'shares'; // removed (owner)
  if (S.view === 'markets' && S.mt === 'sports' && SP_TABS.some(([k]) => k === sub2)) S.sp = sub2;
  const MD = modeOf(G);
  if (!MD.invest) S.mt = 'sports';
  else if (!MD.sports && S.mt === 'sports') S.mt = 'shares';
  if (S.view === 'records') S.rm = MODES[sub] ? sub : null;
  if (S.view === 'news') S.nc = catsFor(G.W).some(c => c[0] === sub) ? sub : (catsFor(G.W).some(c => c[0] === S.nc) ? S.nc : 'all');
  render();
  const anchor = S.view === 'help' && sub ? document.getElementById('h-' + sub) : null;
  if (anchor) anchor.scrollIntoView({ block: 'start' }); else if (!(S.view === 'markets' && sub2)) window.scrollTo(0, 0);
}

function render() {
  const fn = { today: todayView, markets: marketsView, news: newsView, portfolio: portfolioView, records: recordsView, history: historyView, help: helpView }[S.view];
  main.innerHTML = fn(G, S);
  if (S.view === 'news') markTab(G.seed, S.nc || 'all', G.W.day); // drawn with the old marks, so the dots show once
  const unseen = !G.W.done && G.W.news.some(n => n.day === G.W.day && shownNews(G.W, n)) && (seen(G.seed).tabs.all || 0) < G.W.day && S.view !== 'news';
  for (const b of document.querySelectorAll('[data-nav="news"]')) b.classList.toggle('hasnew', unseen);
  for (const b of document.querySelectorAll('[data-nav]')) b.setAttribute('aria-current', b.dataset.nav === S.view ? 'page' : 'false');
  const W = G.W;
  $('#dayPill').textContent = W.done ? 'GAME OVER' : `DAY ${W.day} OF ${W.days}`;
  const adv = $('#advBtn');
  adv.hidden = W.done;
  adv.innerHTML = W.day === W.days ? 'Finish game <span aria-hidden="true">→</span>' : 'Advance day <span aria-hidden="true">→</span>';
  $('#undoBtn').hidden = !G.undo.length || W.done;
  // Phones: the Advance button sits in the page heading, not floating over the page (owner's request).
  const ph = main.querySelector('.pagehead');
  if (ph && !W.done && !['records', 'history', 'help'].includes(S.view)) ph.insertAdjacentHTML('beforeend', `<button class="btn white adv-in" data-act="advance">${adv.innerHTML}</button>`);
  document.body.classList.toggle('over', W.done);
  main.querySelector('.sptabs [aria-selected="true"], .spscroll [aria-selected="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  saveGame(G);
  if (S.sheet) renderSheet(false);
}

function renderSheet(focus = true) {
  if (!S.sheet) { sheetEl.hidden = true; scrim.hidden = true; document.body.classList.remove('locked'); return; }
  const { type, id } = S.sheet;
  const keep = sheetEl.querySelector('#stake, #amt');
  const kept = keep ? keep.value : '';
  const top = sheetEl.scrollTop;
  sheetEl.innerHTML = type === 'asset' ? assetSheet(G, id, S) : type === 'match' ? matchSheet(G, id, S) : type === 'venture' ? ventureSheet(G, id) : type === 'event' ? eventSheet(G, id, S) : type === 'thread' ? threadSheet(G, id) : type === 'loan' ? loanSheet(G, S) : predSheet(G, id, S);
  sheetEl.hidden = false; scrim.hidden = false;
  document.body.classList.add('locked');
  if (!focus) {
    sheetEl.scrollTop = top;
    const inp = sheetEl.querySelector('#stake');
    if (inp && kept) { inp.value = kept; preview(); }
  } else { sheetEl.scrollTop = 0; sheetEl.querySelector('.x')?.focus(); }
}

function openThing(spec) {
  if (spec.startsWith('go:')) { closeSheet(); location.hash = spec.slice(3); return; }
  const [type, id, k] = spec.split(':');
  S.sheet = { type, id }; S.out = k != null ? +k : null; S.side = type === 'loan' ? 'borrow' : 'buy';
  if (type === 'thread') { const th = threadById(G.W, id); if (th) markThread(G.seed, id, th.steps.length); } // follow it: new steps get a dot
  renderSheet(true);
}
function closeSheet() { S.sheet = null; renderSheet(); }

function toast(msg, bad = false) {
  toastEl.textContent = msg;
  toastEl.className = 'toast show' + (bad ? ' bad' : '');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { toastEl.className = 'toast'; }, 2800);
}

function showModal(html) { modal.innerHTML = `<div class="mbox" role="dialog" aria-modal="true">${html}</div>`; modal.hidden = false; modal.querySelector('button')?.focus(); }
function closeModal() { modal.hidden = true; modal.innerHTML = ''; }

function describe(x) {
  const W = G.W;
  if (x.t === 'buy') return `Bought ${qty(x.q)} ${esc(W.A[x.id].name)} at ${price(x.px)}`;
  if (x.t === 'sell') return `Sold ${qty(x.q)} ${esc(W.A[x.id].name)} at ${price(x.px)}`;
  if (x.t === 'bet') return `${esc(x.label)} at ${x.odds.toFixed(2)}`;
  if (x.t === 'invest') return `Invested in ${esc(x.label)}, locked until day ${G.W.ventures.find(v => v.id === x.id).day}`;
  return '';
}

function reviewDay() {
  const W = G.W, acts = todaysActions(G).filter(x => ['buy', 'sell', 'bet', 'invest'].includes(x.t));
  const settling = G.P.bets.filter(b => b.settles === W.day);
  const last = W.day === W.days;
  showModal(`<h2>${last ? 'Finish the game?' : `Close day ${W.day}?`}</h2>
    ${acts.length ? `<h3>Today's orders</h3><ul class="rows">${acts.map(x => `<li><span>${describe(x)}</span><b>${x.t === 'sell' ? '+' : '−'}${money(x.amt)}</b></li>`).join('')}</ul>` : '<p class="muted">No orders today. You don\'t have to trade every day.</p>'}
    ${settling.length ? `<p>${settling.length} bet${settling.length > 1 ? 's' : ''} settle${settling.length > 1 ? '' : 's'} at today's close.</p>` : ''}
    ${last ? `<p>${modeOf(G).invest ? `Everything you hold is valued at the day-${W.days} closing price. ` : ''}Your profit is net worth minus ${money0(startOf(G))}.</p>` : ''}
    <div class="btns">${G.undo.length ? '<button class="btn ghostb" data-act="undo-modal">Undo last order</button>' : ''}<button class="btn ghostb" data-act="modal-close">Keep trading</button><button class="btn white" data-act="confirm-advance">${last ? 'Finish game' : `Advance to day ${W.day + 1}`}</button></div>`);
}

function doAdvance() {
  const before = netWorth(G);
  advance(G);
  closeModal(); closeSheet();
  if (isBust(G)) { endEarly(G); addRun(G); saveGame(G); location.hash = 'today'; route(); return bustModal(); }
  if (G.W.done) {
    const pb = addRun(G);
    saveGame(G);
    location.hash = 'today';
    route();
    const first = runs().filter(x => !x.replay).length <= 1;
    toast(pb && !first ? 'Game over. A new personal best!' : 'Game over. Here\'s how you did.');
    return;
  }
  const P = G.P, ch = P.nw[P.nw.length - 1] - before;
  render();
  // Anything settled tonight gets a results pop-up, so a bet is never a mystery.
  const L = P.last, bs = P.closed.filter(b => L.bets.includes(b.uid)), vs = P.ventClosed.filter(x => (L.vents || []).includes(x.uid));
  const ov = overnightHTML(G);
  if (bs.length || vs.length || ov) {
    const won = bs.filter(b => b.won).length;
    showModal(`<h2>Day ${L.day} results</h2>
      ${bs.length ? `<p class="muted">${bs.length === 1 ? (bs[0].won ? 'Your bet won.' : 'Your bet lost.') : `${won} of ${bs.length} bets won.`}</p>${ov ? "<h3>Bets</h3>" : ""}<ul class="rows">${bs.map(betResult).join('')}</ul>` : ''}
      ${vs.length ? `<h3>Paid out</h3><ul class="rows">${vs.map(x => `<li><span>${esc(x.label)}<small class="muted">${esc(x.res)} · put in ${money(x.amt)}</small></span><b class="${cls(x.pl)}">${signed(x.pl)}</b></li>`).join('')}</ul>` : ''}
      ${ov}
      <p class="daynet">Net worth over the day: <b class="${cls(ch)}">${signed(ch)}</b></p>
      <div class="btns"><button class="btn white" data-act="modal-close">Continue to day ${G.W.day}</button></div>`);
  } else toast(`Day ${G.W.day - 1} closed: ${signed(ch)}`, ch < 0);
}

// Out of money (owner): the game ends early and the menu is one tap away.
function bustModal() {
  const r = G.report, md = modeOf(G);
  showModal(`<div class="modehead">${LOGO}<h2>Out of money</h2><p class="muted">You've no cash left and nothing that can still pay out, so this ${esc(md.name)} game ends on day ${G.W.day} of ${G.W.days}.</p></div>
    ${(() => { const L = G.P.last, bs = L ? G.P.closed.filter(b => L.bets.includes(b.uid)) : []; return bs.length ? `<h3>Day ${L.day} results</h3><ul class="rows">${bs.map(betResult).join('')}</ul><h3>The game</h3>` : ''; })()}
    <ul class="rows"><li><span>Started with</span><b>${money0(r.start)}</b></li><li><span>Final net worth</span><b>${money(r.final)}</b></li><li><span>Profit</span><b class="${r.profit < 0 ? 'dn' : ''}">${signed(r.profit)}</b></li></ul>
    <p class="muted small">It counts towards your ${esc(md.name)} records.</p>
    <div class="btns col"><button class="btn white" data-act="menu">Main menu</button><button class="btn ghostb" data-act="modal-close">See how you did</button></div>`);
}

function startGame(seed, replay, mode = 'all') {
  G = newGame(seed, { replay, mode });
  closeModal(); closeSheet();
  saveGame(G);
  location.hash = 'today';
  route();
  toast(replay ? `Replaying world ${seed}. It won't count towards records.` : `${MODES[mode].name}: ${MODES[mode].days} days, ${money0(MODES[mode].cash)}. Good luck.`);
}

// Game mode selection (owner): three modes, each its own length, starting money and records.
const MODE_ICON = { all: '<path d="M3 20h18M5 20v-5M9 20v-8M13 20v-6M17 20v-10M4 11l5-5 4 3 7-6M16 3h4v4"/>',
  sports: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v4M8 21h8M9 18h6"/>',
  invest: '<path d="M4 4v16h16M8 9v6M8 7v2M8 15v2M12 6v8M12 4v2M12 14v2M16 10v5M16 8v2M16 15v2"/>' };
function modeCards() {
  return `<div class="modes">${Object.values(MODES).map(m => `<button class="modecard" data-act="newmode:${m.id}"><span class="mico"><svg viewBox="0 0 24 24" aria-hidden="true">${MODE_ICON[m.id]}</svg></span>
      <span class="mtxt"><b>${esc(m.name)}</b><small>${esc(m.short)}</small></span>
      <span class="mfoot"><b>${money0(m.cash)}</b><small>${m.days} days</small></span></button>`).join('')}</div>`;
}
const LOGO = '<span class="logo" role="img" aria-label="BG27 The Edge"><i class="lb"></i><i class="li"></i></span>';
function inProgress() { return !G.W.done && (G.P.log.length > 0 || G.W.day > 1); }
function newGameModal(first = false) {
  showModal(`<div class="modehead">${LOGO}<h2>Choose a game</h2><p class="muted">Every game is a new, made-up world.</p></div>
    ${modeCards()}`);
}

// Main menu (owner): the logo, continue the current game, start a new one in any mode, appearance.
function menuModal() {
  const md = modeOf(G), done = G.W.done;
  showModal(`<div class="modehead">${LOGO}</div>
    <div class="curgame"><div><small class="muted">${G.P.over ? 'Out of money' : done ? 'Finished game' : 'Game in progress'}</small><b>${esc(md.name)}</b>
      <span class="muted">Day ${Math.min(G.W.day, G.W.days)} of ${G.W.days} · world ${esc(G.seed)}${G.replay ? ' · replay' : ''}</span></div>
      <button class="btn white" data-act="modal-close">${done ? 'Back' : 'Continue'}</button></div>
    <h3>Start a new game</h3>${inProgress() ? '<p class="muted small mwarn">Ends your current game; it won\'t count towards records.</p>' : ''}
    ${modeCards()}
    <div class="mappear"><h3>Appearance</h3><div class="seg sm appear">${['auto', 'light', 'dark'].map(m => `<button data-act="theme-set:${m}" aria-pressed="${themeMode() === m}">${{ auto: 'Auto', light: 'Light', dark: 'Dark' }[m]}</button>`).join('')}</div></div>`);
}

function confirmNew(id) {
  const m = MODES[id];
  showModal(`<h2>End this game?</h2><p class="muted">You're on day ${Math.min(G.W.day, G.W.days)} of ${G.W.days} of ${esc(modeOf(G).name)}. Starting ${esc(m.name)} ends it, and it won't count towards your records.</p>
    <div class="btns col"><button class="btn white" data-act="newmode:${id}:yes">Start ${esc(m.name)}</button>
    <button class="btn ghostb" data-act="menu">Back to the menu</button></div>`);
}

function amountInput() { return sheetEl.querySelector('#amt, #stake'); }

// Stake size as a fact (owner): its share of your net worth, and where a loss leaves you. Not advice.
function stakeFact(v, bet = false) {
  const nw = netWorth(G), st = Math.round(v * 100);
  if (nw <= 0) return '';
  const sh = st / nw;
  return `That's ${sh >= 0.995 ? 'all' : sh < 0.01 ? 'under 1%' : Math.round(sh * 100) + '%'} of your money${bet ? `; if it loses, your net worth falls to ${money(Math.max(0, nw - st))}` : ''}.`;
}

function preview() {
  const inp = amountInput(), pv = $('#pv');
  if (!inp || !pv) return;
  const v = parseFloat(inp.value) || 0;
  if (inp.dataset.kind === 'borrow') { pv.textContent = v > 0 ? `Interest on it about ${money(Math.round(v * 100 * +inp.dataset.rate))} a night at today's rate.` : `You can borrow ${money(+inp.dataset.max)} more`; return; }
  if (inp.dataset.kind === 'repay') { pv.textContent = v > 0 ? `You'll owe ${money(Math.max(0, +inp.dataset.debt - Math.round(v * 100)))} after this.` : `You owe ${money(+inp.dataset.debt)} · cash ${money(G.P.cash)}`; return; }
  if (inp.dataset.kind === 'invest') { pv.textContent = v > 0 ? `${money(Math.round(v * 100))} locked until the payout day. ${stakeFact(v)}` : `Available cash ${money(G.P.cash)}`; return; }
  if (inp.id === 'stake') {
    const o = parseFloat(inp.dataset.odds);
    pv.textContent = !o ? 'Pick an outcome above.' : v > 0 ? `Returns ${money(Math.round(v * 100 * o))} if it wins (profit ${money(Math.round(v * 100 * (o - 1)))}). ${stakeFact(v, true)}` : `Available cash ${money(G.P.cash)}`;
  } else {
    const px = +inp.dataset.px, sp = +inp.dataset.sp;
    if (!(v > 0)) { pv.textContent = inp.dataset.kind === 'buy' ? `Available cash ${money(G.P.cash)}` : `You hold ${money(+inp.dataset.max)}`; return; }
    const q = inp.dataset.kind === 'buy' ? v / (px * (1 + sp)) : v / (px * (1 - sp));
    pv.textContent = `About ${qty(Math.floor(q * 10000) / 10000)} at ${price(px * (inp.dataset.kind === 'buy' ? 1 + sp : 1 - sp))} each, after the spread.`;
  }
}

function act(a) {
  const [k, x, y] = a.split(':');
  if (k === 'close') return closeSheet();
  if (k === 'modal-close') return closeModal();
  if (k === 'advance') return reviewDay();
  if (k === 'confirm-advance') return doAdvance();
  if (k === 'undo' || k === 'undo-modal') { if (undo(G)) { toast('Last order undone.'); render(); if (k === 'undo-modal') reviewDay(); } return; }
  if (k === 'newgame') return menuModal();
  if (k === 'newmode') { if (y !== 'yes' && G && inProgress()) return confirmNew(x); return startGame(newSeed(), false, x); }
  if (k === 'menu') return menuModal();
  if (k === 'watch') { const on = toggleWatch(x); toast(on ? `${G.W.A[x].name} added to your watchlist.` : `${G.W.A[x].name} removed from your watchlist.`); return render(); }
  if (k === 'alloc') { try { localStorage.setItem('bg27-alloc', x); } catch { /* private mode */ } return render(); }
  if (k === 'theme-set') { setTheme(x, true); return menuModal(); }
  if (k === 'theme') return setTheme({ auto: 'light', light: 'dark', dark: 'auto' }[themeMode()], true);
  const inp = amountInput(), v = Math.round((parseFloat(inp?.value) || 0) * 100);
  if (k === 'buy') {
    const r = buy(G, x, v);
    if (!r.ok) return toast(r.msg, true);
    toast(`Bought ${qty(r.q)} ${G.W.A[x].name} for ${money(r.cost)}.`);
  } else if (k === 'sell') {
    const a = G.W.A[x], p = G.P.pos[x];
    if (!p) return;
    const val = Math.round(p.q * a.px * 100);
    if (!(v > 0)) return toast('Enter an amount.', true);
    const q = v >= val - 1 ? null : v / (a.px * 100 * (1 - (+inp.dataset.sp)));
    const r = sell(G, x, q);
    if (!r.ok) return toast(r.msg, true);
    toast(`Sold ${qty(r.q)} ${a.name} for ${money(r.proceeds)} (${signed(r.pl)}).`, r.pl < 0);
    if (!G.P.pos[x]) S.side = 'buy';
  } else if (k === 'borrow') {
    const r = borrow(G, v);
    if (!r.ok) return toast(r.msg, true);
    toast(`Borrowed ${money(r.amt)}. You owe ${money(G.P.debt)}.`);
  } else if (k === 'repay') {
    const r = repay(G, v);
    if (!r.ok) return toast(r.msg, true);
    toast(r.left ? `Repaid ${money(r.amt)}. You owe ${money(r.left)}.` : `Repaid ${money(r.amt)}. Your loan is paid off.`);
    if (!r.left) S.side = 'borrow';
  } else if (k === 'invest') {
    const r = invest(G, x, v);
    if (!r.ok) return toast(r.msg, true);
    toast(`Invested ${money(r.inv.amt)} in ${r.inv.label}.`);
  } else if (k === 'bet') {
    if (S.out == null) return toast('Pick an outcome.', true);
    const r = bet(G, x, y, S.out, v);
    if (!r.ok) return toast(r.msg, true);
    toast(`Bet placed: ${money(r.bet.stake)} at ${r.bet.odds.toFixed(2)}.`);
    if (inp) inp.value = '';
  }
  render();
}

document.addEventListener('click', e => {
  const j = e.target.closest('[data-jump]');
  if (j) { const t = document.getElementById(j.dataset.jump); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  const t = e.target.closest('[data-act],[data-go],[data-open],[data-side],[data-out],[data-frac],[data-amt],[data-sec],[data-sort],[data-nav]');
  if (!t) { if (e.target === modal) closeModal(); return; }
  const d = t.dataset;
  if (d.nav) { const h = d.nav === 'markets' ? 'markets-' + S.mt : d.nav === 'news' ? 'news-' + (S.nc || 'all') : d.nav; if (location.hash.slice(1) === h) route(); else location.hash = h; return; }
  if (d.go) { location.hash = d.go; return; }
  if (d.open) return openThing(d.open);
  if (d.act) return act(d.act);
  if (d.side) { S.side = d.side; return renderSheet(false); }
  if (d.out != null) { S.out = +d.out; return renderSheet(false); }
  if (d.frac) {
    const inp = amountInput();
    if (inp) { inp.value = +d.frac === 1 ? ((+inp.dataset.max) / 100).toFixed(2).replace(/\.00$/, '') : Math.floor((+inp.dataset.max) * (+d.frac) / 100); preview(); }
    return;
  }
  if (d.amt) { // quick amounts: £250, £500, £1,000 (never more than you have)
    const inp = amountInput();
    if (inp) { inp.value = Math.min(+d.amt, Math.floor(+inp.dataset.max / 100)); preview(); }
    return;
  }
  if (d.sec) { S.sec = d.sec; return render(); }
  if (d.sort) { S.sort = d.sort; return render(); }
});
scrim.addEventListener('click', closeSheet);
document.addEventListener('input', e => { if (e.target.matches('#amt, #stake')) preview(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!modal.hidden) closeModal(); else if (S.sheet) closeSheet(); }
  if (e.key === 'Enter' && e.target.matches('tr[data-open]')) openThing(e.target.dataset.open);
});
window.addEventListener('hashchange', route);
route();
// The menu opens once per visit (owner): the mode picker on a first visit, the main menu after that.
// Once per browser tab session, so the automatic reload after an update doesn't reopen it.
let menuSeen = false;
try { menuSeen = sessionStorage.getItem('bg27-menu') === '1'; sessionStorage.setItem('bg27-menu', '1'); } catch { /* private mode */ }
if (firstLaunch) newGameModal(true);
else if (bustOnLoad) bustModal();
else if (!menuSeen) menuModal();

// For tests and debugging in the browser console.
window.BG27 = { get game() { return G; } };

// Markets list: the search box filters rows in place (no redraw, so the keyboard stays open);
// the sector and sort menus redraw the list.
main.addEventListener('input', e => {
  if (e.target.id !== 'mq') return;
  const q = e.target.value.trim().toLowerCase();
  let n = 0;
  const rows = [...main.querySelectorAll('.mlist > li[data-q]')];
  for (const li of rows) { const hit = !q || li.dataset.q.includes(q); li.hidden = !hit; n += hit; }
  for (const h of main.querySelectorAll('.mlist > li.mgrp')) h.hidden = !rows.some(li => !li.hidden && li.dataset.g === h.dataset.g);
  const c = $('#mcount'); if (c) c.textContent = n;
  const none = $('#mnone'); if (none) none.hidden = n > 0;
});
main.addEventListener('change', e => {
  const k = e.target.dataset && e.target.dataset.sel;
  if (k === 'sec') { S.sec = e.target.value; render(); }
  else if (k === 'grp') { S.grp = e.target.value; render(); }
  else if (k === 'sort') { S.sort = e.target.value; render(); }
});

// Appearance: Auto (follows the device), Light or Dark; the button cycles them. index.html applies it before first paint.
function themeMode() { try { const m = localStorage.getItem('bg27-theme'); return m === 'light' || m === 'dark' ? m : 'auto'; } catch { return 'auto'; } }
function setTheme(m, say) {
  try { if (m === 'auto') localStorage.removeItem('bg27-theme'); else localStorage.setItem('bg27-theme', m); } catch { /* private mode */ }
  const root = document.documentElement;
  if (m === 'auto') delete root.dataset.theme; else root.dataset.theme = m;
  const light = m === 'light' || (m === 'auto' && matchMedia('(prefers-color-scheme: light)').matches);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light ? '#F4F5F7' : '#0A0C0E');
  const b = document.getElementById('themeBtn'), lab = { auto: 'Auto', light: 'Light', dark: 'Dark' }[m];
  if (b) { b.dataset.mode = m; b.setAttribute('aria-label', 'Appearance: ' + lab); b.title = 'Appearance: ' + lab; }
  if (say) toast(`Appearance: ${lab}${m === 'auto' ? ' (follows your device)' : ''}`);
}
setTheme(themeMode());
matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', () => setTheme(themeMode()));
