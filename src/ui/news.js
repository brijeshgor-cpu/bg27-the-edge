// The News section: every story by area. Stories are shown as written, with their source. Nothing says
// whether a story is good, bad, true or priced in: judging that is the game (owner's rule).
import { esc, dayLabel } from './fmt.js';
import { newsList } from './views.js';
import { SPORTS } from '../sports.js';

export const NEWS_CATS = [
  ['all', 'All'], ['shares', 'Shares'], ['commodities', 'Commodities'], ['crypto', 'Crypto'],
  ['ventures', 'Property & start-ups'], ['sports', 'Sports'], ['economy', 'Economy'],
];

function relCat(W, id) {
  const a = W.A[id];
  if (a) return a.kind === 'crypto' ? 'crypto' : a.kind === 'commodity' ? 'commodities' : 'shares';
  if (W.ventures.some(v => v.id === id)) return 'ventures';
  if (W.preds.some(p => p.id === id && ['rate', 'infl', 'gdp'].includes(p.type))) return 'economy';
  if ((W.events || []).some(e => e.id === id) || W.matches.some(m => m.id === id) || W.played.some(m => m.id === id)) return 'sports';
  return null;
}

export function newsCats(W, n) {
  const fixed = { company: 'shares', commodity: 'commodities', crypto: 'crypto', property: 'ventures', startup: 'ventures', football: 'sports', sport: 'sports', economy: 'economy' }[n.type];
  const c = new Set(fixed ? [fixed] : []);
  if (!fixed) for (const id of n.rel || []) { const k = relCat(W, id); if (k) c.add(k); }
  if (!c.size) c.add(n.type === 'regulation' ? 'shares' : 'economy');
  return [...c];
}

const label = k => NEWS_CATS.find(c => c[0] === k)[1];
const sportOf = n => n.type === 'football' ? 'Football' : n.type === 'sport' ? SPORTS[n.sport] : '';

export function newsView(G, S) {
  const W = G.W, cat = S.nc || 'all';
  const inCat = (n, k) => k === 'all' || newsCats(W, n).includes(k);
  const today = W.news.filter(n => n.day === W.day && inCat(n, cat));
  const earlier = W.news.filter(n => n.day < W.day && n.day >= W.day - 6 && inCat(n, cat));
  const days = [...new Set(earlier.map(n => n.day))].sort((a, b) => b - a);
  const count = k => W.news.filter(n => n.day === W.day && inCat(n, k)).length;
  let body;
  if (cat === 'all') { // grouped by area, so a long morning is easy to scan
    body = NEWS_CATS.slice(1).map(([k]) => {
      const it = today.filter(n => newsCats(W, n)[0] === k);
      return it.length ? `<section class="card ncard"><h2>${esc(label(k))} <small class="muted">${it.length}</small></h2>${newsList(W, it)}</section>` : '';
    }).join('');
  } else if (cat === 'sports') {
    const groups = [...new Set(today.map(sportOf))];
    body = `<section class="card ncard"><h2>Sports</h2>${groups.map(g => `<h3>${esc(g)}</h3>${newsList(W, today.filter(n => sportOf(n) === g))}`).join('') || '<p class="muted">No sports news this morning.</p>'}</section>`;
  } else body = `<section class="card ncard"><h2>${esc(label(cat))}</h2>${newsList(W, today, 'No stories here this morning.')}</section>`;
  return `<div class="pagehead"><div><h1>News</h1><p class="muted">Day ${W.day} of ${W.days} · ${count('all')} stories this morning</p></div></div>
    <div class="seg mk" role="tablist">${NEWS_CATS.map(([k, l]) => `<button role="tab" aria-selected="${cat === k}" data-go="news-${k}">${l}${count(k) ? ` <small>${count(k)}</small>` : ''}</button>`).join('')}</div>
    <div class="news-grid">${body}</div>
    ${days.length ? `<details class="card earlier"><summary>Earlier this week (${earlier.length} stories)</summary>${days.map(d => `<h3>${esc(dayLabel(d, W.day))}</h3>${newsList(W, earlier.filter(n => n.day === d))}`).join('')}</details>` : ''}
    <p class="muted small center">Sources differ in how often they're right. See <button class="linkb" data-go="help-news">how news works</button> in the Help guide.</p>`;
}
