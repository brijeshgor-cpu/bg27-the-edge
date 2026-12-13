// The News section: every story by area, with what it means for prices, odds and rounds.
// The reading uses public information only (the claim, its source's track record, prices and odds).
// It never says whether a claim is true: that's the player's call.
import { SOURCES } from '../data.js';
import { esc, pct, dayLabel, srcChip, cls } from './fmt.js';
import { relLink } from './views.js';

export const NEWS_CATS = [
  ['all', 'All'], ['shares', 'Shares'], ['commodities', 'Commodities'], ['crypto', 'Crypto'],
  ['ventures', 'Property & start-ups'], ['football', 'Football'], ['economy', 'Economy & predictions'],
];

function relCat(W, id) {
  const a = W.A[id];
  if (a) return a.kind === 'crypto' ? 'crypto' : a.kind === 'commodity' ? 'commodities' : 'shares';
  if (W.ventures.some(v => v.id === id)) return 'ventures';
  if (W.preds.some(p => p.id === id)) return 'economy';
  if (W.matches.some(m => m.id === id) || W.played.some(m => m.id === id)) return 'football';
  return null;
}

export function newsCats(W, n) {
  const fixed = { company: 'shares', commodity: 'commodities', crypto: 'crypto', property: 'ventures', startup: 'ventures', football: 'football', economy: 'economy' }[n.type];
  const c = new Set(fixed ? [fixed] : []);
  if (!fixed) for (const id of n.rel || []) { const k = relCat(W, id); if (k) c.add(k); }
  if (n.type === 'regulation' && !c.size) c.add('shares');
  return [...c];
}

const rel = src => SOURCES[src] ? Math.round(SOURCES[src].rel * 100) : 100;
const name = (W, id) => (W.A[id] || W.ventures.find(v => v.id === id) || {}).name || '';
const gapOf = a => a.px / a.hist[a.hist.length - 1] - 1; // this morning's move from yesterday's close
const openPred = (W, ids) => (ids || []).map(id => W.preds.find(p => p.id === id)).find(p => p && p.status === 'open');
const oddsTxt = (m, k) => `${m.outs[k]} is ${m.odds[k].toFixed(2)}`;

// What a story means. Returns { dir: 1 | -1 | 0, text } or null for stories with nothing to act on.
export function meaning(G, n) {
  const W = G.W, r = rel(n.src);
  const trust = n.src === 'data' ? 'Fact.' : n.src === 'confirmed' ? `Confirmed news is right ${r}% of the time.` : n.src === 'analyst' ? `Analyst calls are right ${r}% of the time.` : `Rumours are right only ${r}% of the time.`;
  const moved = id => { const a = W.A[id]; if (!a) return ''; const g = gapOf(a); return Math.abs(g) < 0.0005 ? ' The price hasn\'t moved on it yet.' : ` The price moved ${pct(g, 1)} at this morning's open.`; };
  const follow = ' If the story holds, more of the move usually comes by the close; if it doesn\'t, the open move tends to reverse.';

  if (n.type === 'result') return { dir: 0, text: 'Fact, already in this morning\'s prices and settled bets.' };

  if (['company', 'crypto', 'commodity'].includes(n.type) && n.dir) {
    const id = n.rel[0], nm = name(W, id);
    const extra = id === 'GAS' ? ' It also touches gas-heavy energy shares a little.' : '';
    return { dir: n.dir, text: `${n.dir > 0 ? 'Good' : 'Bad'} for ${nm}. ${trust}${moved(id)}${follow}${extra}` };
  }
  if (n.type === 'regulation' && n.dir) {
    const names = n.rel.map(id => name(W, id)).filter(Boolean);
    const coins = n.rel.some(id => W.A[id] && W.A[id].kind === 'crypto');
    return { dir: n.dir, text: `${n.dir > 0 ? 'Good' : 'Bad'} for ${names.slice(0, 4).join(', ')}${names.length > 4 ? ` and ${names.length - 4} more` : ''}${coins ? '; coins feel regulation most' : ''}. ${trust}` };
  }
  if (n.type === 'intel') {
    const id = n.rel[0], nm = name(W, id), m = openPred(W, n.rel);
    if (!n.dir) return { dir: 0, text: `No clear lean either way on ${nm}. ${trust}` };
    const what = { earn: n.dir > 0 ? 'a beat' : 'a miss', appr: n.dir > 0 ? 'approval' : 'rejection', launch: n.dir > 0 ? 'an on-time launch' : 'a delay', upgrade: n.dir > 0 ? 'an on-time upgrade' : 'a delay' }[n.lk] || 'this outcome';
    const mk = m ? ` On the prediction market, ${oddsTxt(m, n.dir > 0 ? 0 : 1)}.` : '';
    return { dir: n.dir, text: `Leans towards ${what}: ${n.dir > 0 ? 'good' : 'bad'} for ${nm}${W.A[id] && W.A[id].kind === 'crypto' ? '' : ' shares'} when it's announced.${mk} ${trust} A single reading is noisy; several pointing the same way are worth more.` };
  }
  if (n.type === 'property' || n.type === 'startup') {
    const v = W.ventures.find(x => x.id === n.rel[0]);
    if (!v) return null;
    const open = W.day >= v.open && W.day <= v.close;
    const when = open ? `The round is open until day ${v.close}.` : W.day < v.open ? `The round opens on day ${v.open}.` : `The round has closed; it pays out on day ${v.day}.`;
    if (!n.dir) return { dir: 0, text: `Nothing decisive on ${v.name}. ${when}` };
    return { dir: n.dir, text: `${n.dir > 0 ? 'A good sign' : 'A warning sign'} for ${v.name}. ${trust} ${when}` };
  }
  if (n.type === 'economy') {
    const m = openPred(W, n.rel);
    if (n.ek === 'rate') {
      // Tested over 600 worlds: rate rumours barely beat the market, which already prices them. Say so.
      const k = n.dir > 0 ? 2 : n.dir < 0 ? 0 : 1;
      return { dir: 0, text: `Leans towards ${['a cut', 'a hold', 'a rise'][k]}, but rate rumours are weak and the market already reflects them${m ? ` (${m.outs.map((o, i) => `${o} ${m.odds[i].toFixed(2)}`).join(', ')})` : ''}. Better used for timing: a surprise rise tends to hurt property projects and rate-sensitive shares.` };
    }
    if ((n.ek === 'infl' || n.ek === 'gdp') && m && m.thr != null) {
      const above = n.val > m.thr, close = Math.abs(n.val - m.thr) < 0.1;
      return { dir: above ? 1 : -1, text: `The survey (${n.val.toFixed(1)}%) is ${close ? 'close to' : above ? 'above' : 'below'} the market's ${m.thr.toFixed(1)}% line, so it leans ${above ? 'Yes' : 'No'}${close ? ', but only just' : ''}. ${oddsTxt(m, above ? 0 : 1)}. ${trust}` };
    }
    if (n.ek === 'infl' || n.ek === 'gdp') {
      const nx = W.preds.find(p => p.type === n.ek && p.status === 'soon');
      return { dir: 0, text: `No ${n.ek === 'infl' ? 'inflation' : 'growth'} market is open right now.${nx ? ` Keep it in mind for the next one, which opens on day ${nx.open}.` : ''} It also shows where the economy is heading: high inflation makes a rate rise more likely.` };
    }
    return null;
  }
  if (n.type === 'football') {
    const m = W.matches.find(x => x.id === n.rel[0]);
    if (!m) return null;
    const t = W.teams[n.team], k = n.team === m.h ? 0 : 2;
    const who = n.ik === 'att' ? 'fewer goals for them' : 'more goals against them';
    return { dir: -1, text: `Weakens ${t.name}: ${who}. Their win is ${m.odds[k].toFixed(2)}. ${trust} The odds already reflect the news; the question is whether they've moved enough.` };
  }
  return null;
}

function card(G, n) {
  const W = G.W, mn = meaning(G, n);
  const tone = mn ? (mn.dir > 0 ? 'up' : mn.dir < 0 ? 'down' : 'flat') : '';
  return `<li>
    <div class="nh">${esc(n.head)}</div><div class="nd">${esc(n.desc)}</div>
    ${mn ? `<div class="nmean ${tone}"><b>${mn.dir > 0 ? '▲' : mn.dir < 0 ? '▼' : '•'} What it means</b> ${esc(mn.text)}</div>` : ''}
    <div class="nm"><span>${esc(dayLabel(n.day, W.day))}</span>${srcChip(n.src)}${(n.rel || []).map(id => relLink(W, id)).join('')}</div></li>`;
}

export function newsCards(G, items, empty = 'No news.') {
  return items.length ? `<ul class="news">${items.map(n => card(G, n)).join('')}</ul>` : `<p class="muted">${esc(empty)}</p>`;
}

// The day's clearest leads, most reliable first.
function signals(G, items) {
  const W = G.W;
  const rows = items.filter(n => n.type !== 'result').map(n => ({ n, m: meaning(G, n) })).filter(x => x.m && x.m.dir)
    .filter(({ n }) => !(n.type === 'property' || n.type === 'startup') || (W.ventures.find(v => v.id === n.rel[0]) || {}).close >= W.day) // closed rounds: nothing to act on
    .sort((a, b) => rel(b.n.src) - rel(a.n.src));
  if (!rows.length) return '<p class="muted">No clear leads today. Quiet days are fine for doing nothing.</p>';
  return `<ul class="rows sig">${rows.map(({ n, m }) => {
    const id = n.type === 'football' ? null : n.rel[0];
    const subj = n.type === 'football' ? `${W.teams[n.team].name} weakened` : n.type === 'regulation' ? n.head : (name(W, id) || n.head);
    return `<li><span><b class="${m.dir > 0 ? 'up' : 'dn'}">${m.dir > 0 ? '▲' : '▼'}</b> ${esc(subj)}${subj === n.head ? '' : `<small class="muted">${esc(n.head)}</small>`}</span><small>${esc(SOURCES[n.src].label)} · ${rel(n.src)}%</small></li>`;
  }).join('')}</ul>`;
}

export function newsView(G, S) {
  const W = G.W, cat = S.nc || 'all';
  const inCat = n => cat === 'all' || newsCats(W, n).includes(cat);
  const all = W.news.filter(inCat);
  const today = all.filter(n => n.day === W.day), earlier = all.filter(n => n.day < W.day && n.day >= W.day - 6);
  const days = [...new Set(earlier.map(n => n.day))].sort((a, b) => b - a);
  const count = k => W.news.filter(n => n.day === W.day && (k === 'all' || newsCats(W, n).includes(k))).length;
  return `<div class="pagehead"><div><h1>News</h1><p class="muted">Day ${W.day} of ${W.days} · ${count('all')} stories this morning</p></div></div>
    <div class="seg mk" role="tablist">${NEWS_CATS.map(([k, l]) => `<button role="tab" aria-selected="${cat === k}" data-go="news-${k}">${l}${count(k) ? ` <small>${count(k)}</small>` : ''}</button>`).join('')}</div>
    <section class="two news-page">
      <div class="card"><h2>${cat === 'all' ? 'Today' : 'Today: ' + esc(NEWS_CATS.find(c => c[0] === cat)[1])}</h2>
        ${newsCards(G, today.filter(n => n.type === 'result').concat(today.filter(n => n.type !== 'result')), 'No stories here this morning.')}
        ${days.length ? `<details class="earlier"><summary>Earlier this week (${earlier.length})</summary>${days.map(d => `<h3>${esc(dayLabel(d, W.day))}</h3>${newsCards(G, earlier.filter(n => n.day === d))}`).join('')}</details>` : ''}
      </div>
      <div class="col">
        <div class="card leads"><h2>Today's leads</h2><p class="muted small">Stories that point one way, most reliable first. They read the news, not the future: a lead is only as good as its source.</p>${signals(G, today)}</div>
        <div class="card howread"><h2>How to read the news</h2><ul class="rows tight small">
          <li><span><b>Confirmed</b> right 95% of the time. Prices react most at the open.</span></li>
          <li><span><b>Analyst</b> right 70%. Noisy readings of how results, builds and launches are going.</span></li>
          <li><span><b>Rumour</b> right 50%. Prices react least; often nothing comes of it.</span></li>
          <li><span>When a story is real, the price usually keeps moving its way by the close. When it isn't, the open move fades.</span></li>
          <li><span>Several readings pointing the same way beat one strong one.</span></li></ul></div>
      </div>
    </section>`;
}
