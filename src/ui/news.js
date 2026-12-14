// The News section: every story by area, laid out like a news app (owner, after the Markets restyle): icon tabs,
// a lead story, then each area's latest stories with a See all link. Stories are shown as written, with their
// source and the markets they mention. Nothing says whether a story is good, bad, true or priced in: judging
// that is the game (owner's rule). The lead is picked on the story's kind, never on its hidden truth or size.
import { esc, dayLabel, srcChip, pct, cls } from './fmt.js';
import { relLink, day1 } from './views.js';
import { SPORTS } from '../sports.js';
import { SPORT_ICONS } from './sporticons.js';
import { outletOf, threadById, themeFor, outletRecord } from '../threads.js';
import { fOutletRecord } from '../fstories.js';
import { seen } from './prefs.js';
import { storyTime, byStoryTime } from '../news.js';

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
const ico = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${NI[k] || SPORT_ICONS[k] || NI.sports}</svg>`;
// Game modes (owner): sports only shows sports news, split by sport; investing only shows no sports news.
const sportKey = n => n.type === 'football' ? 'football' : n.type === 'sport' ? n.sport : null;
const isSport = (W, n) => newsCats0(W, n).includes('sports');
export function shownNews(W, n) { return W.mode === 'sports' ? isSport(W, n) : W.mode === 'invest' ? !isSport(W, n) : true; }
export function catsFor(W) {
  if (W.mode === 'sports') return [['all', 'All'], ['football', 'Football'], ...Object.entries(SPORTS)];
  if (W.mode === 'invest') return NEWS_CATS.filter(([k]) => k !== 'sports');
  return NEWS_CATS;
}

function relCat(W, id) {
  const a = W.A[id];
  if (a) return a.kind === 'crypto' ? 'crypto' : a.kind === 'commodity' ? 'commodities' : 'shares';
  if (W.ventures.some(v => v.id === id)) return 'ventures';
  if (W.preds.some(p => p.id === id && ['rate', 'infl', 'gdp'].includes(p.type))) return 'economy';
  if ((W.events || []).some(e => e.id === id) || W.matches.some(m => m.id === id) || W.played.some(m => m.id === id)) return 'sports';
  return null;
}

export function newsCats(W, n) {
  if (W.mode === 'sports') { const k = sportKey(n); if (k) return [k]; }
  return newsCats0(W, n);
}
function newsCats0(W, n) {
  const fixed = { company: 'shares', commodity: 'commodities', crypto: 'crypto', property: 'ventures', startup: 'ventures', football: 'sports', sport: 'sports', economy: 'economy' }[n.type];
  const c = new Set(fixed ? [fixed] : []);
  if (!fixed) for (const id of n.rel || []) { const k = relCat(W, id); if (k) c.add(k); }
  if (!c.size) c.add(n.type === 'regulation' ? 'shares' : 'economy');
  return [...c];
}

const label = k => (NEWS_CATS.find(c => c[0] === k) || [k, k === 'football' ? 'Football' : SPORTS[k] || k])[1];
const sportOf = n => n.type === 'football' ? 'Football' : n.type === 'sport' ? SPORTS[n.sport] : '';

const nTime = storyTime, byTime = byStoryTime;

// The markets a story mentions, with today's move for shares, commodities and coins (a fact, also on Markets).
function pills(W, n) {
  return (n.rel || []).map(id => {
    const a = W.A[id];
    if (!a) return relLink(W, id);
    const t = day1(a);
    return `<button class="tag npill" data-open="asset:${esc(id)}">${esc(a.name)} <i class="${cls(t)}">${pct(t)}</i></button>`;
  }).join('');
}

// Storyline chip: where this story sits in its storyline. Endings are facts (confirmed, denied, fizzled out).
function thChip(W, n) {
  const th = n.th && threadById(W, n.th);
  if (!th) return '';
  const lab = n.stage === 'end' ? (th.team != null ? (n.end === 'confirmed' ? 'Storyline: he missed it' : 'Storyline: he played') : 'Storyline ' + { confirmed: 'confirmed', denied: 'denied', fizzled: 'fizzled out' }[n.end])
    : n.stage === 'new' ? 'New storyline' : `Developing · day ${n.day - th.start + 1}`;
  const read = seen(W.seed).th[th.tid], fresh = read != null && th.steps.findIndex(x => x.n === n.id) >= read; // a story added after you last opened this storyline
  return `<button class="nthr th-${n.stage}${n.end ? ' th-' + n.end : ''}${fresh ? ' fresh' : ''}" data-open="thread:${esc(th.tid)}"${fresh ? ' aria-label="' + esc(lab) + ', new since you last looked"' : ''}>${fresh ? '<i class="ndotnew" aria-hidden="true"></i>' : ''}${esc(lab)} ›</button>`;
}
const outName = (W, n) => (n.out ? `<span class="nout">${esc(outletOf(W, n.out).name)}</span>` : '');

function story(W, n, opts = {}) {
  const k = newsCats(W, n)[0];
  const when = n.day === W.day ? nTime(n) : dayLabel(n.day, W.day);
  return `<article class="nstory nc-${k}${opts.lead ? ' lead' : ''}">
    <div class="nkick">${opts.kick ? `<span class="nbadge">${ico(k)}</span><span>${esc(sportOf(n) || label(k))}</span><span class="ndot">·</span>` : ''}<time>${esc(when)}</time></div>
    <h3>${esc(n.head)}</h3><p>${esc(n.desc)}</p>
    <div class="nfoot">${outName(W, n)}${srcChip(n.src)}${thChip(W, n)}${pills(W, n)}</div></article>`;
}

// The same story layout for lists elsewhere (Today's briefing, research on detail pages).
export const storyList = (W, items, empty) => items.length ? `<div class="nlist">${items.map(n => story(W, n)).join('')}</div>` : `<p class="muted">${esc(empty)}</p>`;


export function newsView(G, S) {
  const W = G.W, CATS = catsFor(W), cat = CATS.some(c => c[0] === S.nc) ? S.nc : 'all';
  const NEWS = W.news.filter(n => shownNews(W, n));
  const inCat = (n, k) => k === 'all' || newsCats(W, n).includes(k);
  const today = NEWS.filter(n => n.day === W.day && inCat(n, cat)).sort(byTime);
  const earlier = NEWS.filter(n => n.day < W.day && n.day >= W.day - 6 && inCat(n, cat));
  const days = [...new Set(earlier.map(n => n.day))].sort((a, b) => b - a);
  const count = k => NEWS.filter(n => n.day === W.day && inCat(n, k)).length;
  const SPM = W.mode === 'sports';
  let body;
  if (cat === 'all') {
    // one band per area in a fixed order, newest first, 3 stories each (owner: the mixed top stories were confusing)
    const areas = CATS.slice(1).map(([k]) => [k, today.filter(n => newsCats(W, n)[0] === k)]).filter(([, it]) => it.length);
    body = areas.length ? `${areas.map(([k, it]) => `<section class="nband nc-${k}" id="nb-${k}"><header><span class="nbadge">${ico(k)}</span><h2>${esc(label(k))}</h2><small>${it.length} ${it.length === 1 ? 'story' : 'stories'} · newest first</small>
        ${it.length > 3 ? `<button class="linkb nsee" data-go="news-${k}">See all ${it.length} ›</button>` : ''}</header>
        <div class="nrow">${it.slice(0, 3).map(n => story(W, n)).join('')}</div></section>`).join('')}`
      : '<p class="muted">A quiet morning: no stories.</p>';
  } else if (cat === 'sports' && !SPM) {
    const groups = [...new Set(today.map(sportOf))];
    body = `<div class="nsecs">${groups.map(g => `<section class="nsec nc-sports"><header><span class="nbadge">${ico('sports')}</span><h2>${esc(g)}</h2><small>${today.filter(n => sportOf(n) === g).length}</small></header>
      ${today.filter(n => sportOf(n) === g).map(n => story(W, n)).join('')}</section>`).join('') || '<p class="muted">No sports news this morning.</p>'}</div>`;
  } else body = today.length ? `<div class="nfeed">${today.map(n => story(W, n)).join('')}</div>` : '<p class="muted">No stories here this morning.</p>';
  const T = themeFor(W, W.day), last = seen(W.seed).tabs;
  const fresh = k => count(k) && (last[k] || 0) < W.day; // stories this morning you haven't opened this tab for
  return `<div class="pagehead"><div><h1>News</h1><p class="muted">Day ${W.day} of ${W.days} · ${count('all')} stories this morning</p></div></div>
    ${SPM ? '' : `<div class="ntheme"><small>This week's talk</small><b>${esc(T.label)}</b><span>${esc(T.desc)}</span></div>`}
    <nav class="mtabs ntabs${SPM ? ' sptabs' : ''}" role="tablist">${CATS.map(([k, l]) => `<button role="tab" aria-selected="${cat === k}" data-go="news-${k}">${ico(k)}<span>${esc(SHORT[k] || l)}</span>${count(k) ? `<em>${count(k)}</em>` : ''}${fresh(k) && k !== cat ? '<i class="ndotnew" title="New since you last looked"></i>' : ''}</button>`).join('')}</nav>
    ${body}
    ${days.length ? `<details class="card earlier"><summary>Earlier this week <small class="muted">${earlier.length} stories</small></summary>${days.map(d => `<h3>${esc(dayLabel(d, W.day))}</h3><div class="nfeed">${earlier.filter(n => n.day === d).map(n => story(W, n, { kick: cat === 'all' })).join('')}</div>`).join('')}</details>` : ''}
    ${W.mode === 'invest' ? '' : fSourcesCard(W)}${SPM ? '' : sourcesCard(W)}
    <p class="muted small center">Sources differ in how often they're right. See <button class="linkb" data-go="help-news">how news works</button> in the Help guide.</p>`;
}

// Football outlets' public record (fstories.js): injury claims each made and what the team sheet showed. Counts only.
export function fSourcesCard(W, open = false) {
  const rows = fOutletRecord(W);
  return `<details class="card srccard"${open ? ' open' : ''}><summary>Football source record <small class="muted">how each outlet's injury claims turned out</small></summary>
    <div class="tscroll"><table class="tbl srctbl fsrc"><thead><tr><th>Outlet</th><th class="r">Claims</th><th class="r">Missed</th><th class="r">Played</th><th class="r">Follow-ups right</th></tr></thead><tbody>
    ${rows.map(x => `<tr><td><b>${esc(x.o.name)}</b><br><small class="muted">${esc(x.o.kind)}</small></td><td class="r">${x.opened}</td><td class="r">${x.conf}</td><td class="r">${x.deny}</td><td class="r">${x.fu ? `${x.fuRight}/${x.fu}` : '–'}</td></tr>`).join('')}
    </tbody></table></div>
    <p class="muted small">Each outlet's reliability is fixed for the game but hidden. Missed and Played count claims settled by the team sheet, the morning after each match; the rest are still open. Follow-ups right: how many of an outlet's follow-ups pointed the way the team sheet went. Club announcements carry no outlet.</p></details>`;
}

// Each outlet's public record: storylines it opened and how they ended, and which way its follow-ups pointed.
// Counts only, no verdicts (owner's rule).
export function sourcesCard(W, open = false) {
  const rows = outletRecord(W);
  return `<details class="card srccard"${open ? ' open' : ''}><summary>Source record <small class="muted">how each outlet's storylines have turned out</small></summary>
    <div class="tscroll"><table class="tbl srctbl"><thead><tr><th>Outlet</th><th class="r">Opened</th><th class="r">Confirmed</th><th class="r">Denied</th><th class="r">Fizzled</th><th class="r">Ongoing</th><th class="r">Follow-ups that pointed the way it ended</th></tr></thead><tbody>
    ${rows.map(x => `<tr><td><b>${esc(x.o.name)}</b><br><small class="muted">${esc(x.o.kind)}</small></td><td class="r">${x.opened}</td><td class="r">${x.conf}</td><td class="r">${x.deny}</td><td class="r">${x.fizz}</td><td class="r">${x.open}</td><td class="r">${x.fu ? `${x.fuRight} of ${x.fu}` : '–'}</td></tr>`).join('')}
    </tbody></table></div>
    <p class="muted small">Each outlet's reliability is fixed for the game but hidden, and some are keener on good news in one area than others. Their record builds up as storylines end. Official announcements and company statements carry no outlet.</p></details>`;
}
