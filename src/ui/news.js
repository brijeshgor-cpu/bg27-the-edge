// The News section: every story by area, laid out like a news app (owner, after the Markets restyle): icon tabs,
// a lead story, then each area's latest stories with a See all link. Stories are shown as written, with their
// source and the markets they mention. Nothing says whether a story is good, bad, true or priced in: judging
// that is the game (owner's rule). The lead is picked on the story's kind, never on its hidden truth or size.
import { esc, dayLabel, srcChip, pct, cls } from './fmt.js';
import { relLink, day1 } from './views.js';
import { SPORTS } from '../sports.js';

export const NEWS_CATS = [
  ['all', 'All'], ['shares', 'Shares'], ['commodities', 'Commodities'], ['crypto', 'Crypto'],
  ['ventures', 'Property & start-ups'], ['sports', 'Sports'], ['economy', 'Economy'],
];
const SHORT = { ventures: 'Property' };
const NI = {
  all: '<path d="M4 5h13v14a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2zM17 9h3v10a2 2 0 0 1-4 0M7 9h7M7 13h7M7 17h4"/>',
  shares: '<path d="M4 20V10M9.5 20V5M15 20v-8M20.5 20V8M2 20h20"/>',
  commodities: '<path d="M7 9h10l3 6H4zM4 15h16l-1.5 4h-13zM9.5 9l1-3h3l1 3"/>',
  crypto: '<path d="M8 4v16M11 4v2M11 18v2M8 6h6a3 3 0 0 1 0 6H8M8 12h7a3 3 0 0 1 0 6H8"/>',
  ventures: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  sports: '<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 5h-5L8 10zM12 3v4M21 10l-5 0M3 10h5M7.5 19.5L9.5 15M16.5 19.5l-2-4.5"/>',
  economy: '<path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18"/>',
};
const ico = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${NI[k]}</svg>`;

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

// A publication time for each story (05:30 to 08:59), fixed by its id: the morning's stories read as a feed.
function nTime(n) {
  let h = 2166136261; for (const ch of n.id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; // spread similar ids apart
  const m = 330 + ((h >>> 0) % 210);
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}
const byTime = (a, b) => nTime(b).localeCompare(nTime(a));

// The markets a story mentions, with today's move for shares, commodities and coins (a fact, also on Markets).
function pills(W, n) {
  return (n.rel || []).map(id => {
    const a = W.A[id];
    if (!a) return relLink(W, id);
    const t = day1(a);
    return `<button class="tag npill" data-open="asset:${esc(id)}">${esc(a.name)} <i class="${cls(t)}">${pct(t)}</i></button>`;
  }).join('');
}

function story(W, n, opts = {}) {
  const k = newsCats(W, n)[0];
  const when = n.day === W.day ? nTime(n) : dayLabel(n.day, W.day);
  return `<article class="nstory nc-${k}${opts.lead ? ' lead' : ''}">
    <div class="nkick">${opts.kick ? `<span class="nbadge">${ico(k)}</span><span>${esc(sportOf(n) || label(k))}</span><span class="ndot">·</span>` : ''}<time>${esc(when)}</time></div>
    <h3>${esc(n.head)}</h3><p>${esc(n.desc)}</p>
    <div class="nfoot">${srcChip(n.src)}${pills(W, n)}</div></article>`;
}

// The same story layout for lists elsewhere (Today's briefing, research on detail pages).
export const storyList = (W, items, empty) => items.length ? `<div class="nlist">${items.map(n => story(W, n)).join('')}</div>` : `<p class="muted">${esc(empty)}</p>`;

const LEAD_ORDER = ['regulation', 'commodity', 'company', 'crypto', 'intel', 'economy', 'property', 'startup', 'sport', 'football'];

export function newsView(G, S) {
  const W = G.W, cat = S.nc || 'all';
  const inCat = (n, k) => k === 'all' || newsCats(W, n).includes(k);
  const today = W.news.filter(n => n.day === W.day && inCat(n, cat)).sort(byTime);
  const earlier = W.news.filter(n => n.day < W.day && n.day >= W.day - 6 && inCat(n, cat));
  const days = [...new Set(earlier.map(n => n.day))].sort((a, b) => b - a);
  const count = k => W.news.filter(n => n.day === W.day && inCat(n, k)).length;
  let body;
  if (cat === 'all') {
    // the lead and two more top stories: main (non-background) stories, by kind, then the latest
    const rank = n => (n.bg ? 100 : 0) + (LEAD_ORDER.indexOf(n.type) + 1 || 50);
    const top = today.slice().sort((a, b) => rank(a) - rank(b) || byTime(a, b)).slice(0, 3);
    const rest = today.filter(n => !top.includes(n));
    const sections = NEWS_CATS.slice(1).map(([k]) => {
      const it = rest.filter(n => newsCats(W, n)[0] === k);
      if (!it.length) return '';
      return `<section class="nsec nc-${k}"><header><span class="nbadge">${ico(k)}</span><h2>${esc(label(k))}</h2><small>${count(k)}</small>
        ${count(k) > Math.min(4, it.length) ? `<button class="linkb nsee" data-go="news-${k}">See all ›</button>` : ''}</header>
        ${it.slice(0, 4).map(n => story(W, n)).join('')}</section>`;
    }).join('');
    body = top.length ? `<div class="ntop">${story(W, top[0], { lead: true, kick: true })}<div class="nside">${top.slice(1).map(n => story(W, n, { kick: true })).join('')}</div></div>
      <div class="nsecs">${sections}</div>` : '<p class="muted">A quiet morning: no stories.</p>';
  } else if (cat === 'sports') {
    const groups = [...new Set(today.map(sportOf))];
    body = `<div class="nsecs">${groups.map(g => `<section class="nsec nc-sports"><header><span class="nbadge">${ico('sports')}</span><h2>${esc(g)}</h2><small>${today.filter(n => sportOf(n) === g).length}</small></header>
      ${today.filter(n => sportOf(n) === g).map(n => story(W, n)).join('')}</section>`).join('') || '<p class="muted">No sports news this morning.</p>'}</div>`;
  } else body = today.length ? `<div class="nfeed">${today.map(n => story(W, n)).join('')}</div>` : '<p class="muted">No stories here this morning.</p>';
  return `<div class="pagehead"><div><h1>News</h1><p class="muted">Day ${W.day} of ${W.days} · ${count('all')} stories this morning</p></div></div>
    <nav class="mtabs ntabs" role="tablist">${NEWS_CATS.map(([k, l]) => `<button role="tab" aria-selected="${cat === k}" data-go="news-${k}">${ico(k)}<span>${esc(SHORT[k] || l)}</span>${count(k) ? `<em>${count(k)}</em>` : ''}</button>`).join('')}</nav>
    ${body}
    ${days.length ? `<details class="card earlier"><summary>Earlier this week <small class="muted">${earlier.length} stories</small></summary>${days.map(d => `<h3>${esc(dayLabel(d, W.day))}</h3><div class="nfeed">${earlier.filter(n => n.day === d).map(n => story(W, n, { kick: cat === 'all' })).join('')}</div>`).join('')}</details>` : ''}
    <p class="muted small center">Sources differ in how often they're right. See <button class="linkb" data-go="help-news">how news works</button> in the Help guide.</p>`;
}
