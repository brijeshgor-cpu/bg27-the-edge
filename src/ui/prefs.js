// Device-only preferences (not part of the save): the watchlist and what you've already seen in News.
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };

// Watchlist: asset ids, shared by every game (the markets are the same in every world).
export const watchList = () => get('bg27-watch', []);
export const isWatched = id => watchList().includes(id);
export function toggleWatch(id) {
  const w = watchList(), on = !w.includes(id);
  put('bg27-watch', on ? [...w, id] : w.filter(x => x !== id));
  return on;
}

// Seen: per world, the last day each News tab was opened and how many steps of each storyline you've read.
const seenKey = seed => 'bg27-seen:' + seed;
export const seen = seed => get(seenKey(seed), { tabs: {}, th: {} });
export function markTab(seed, cat, day) { const s = seen(seed); s.tabs[cat] = day; put(seenKey(seed), s); }
export function markThread(seed, tid, n) { const s = seen(seed); s.th[tid] = n; put(seenKey(seed), s); }
