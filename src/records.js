// Saves and records in localStorage. Keys carry a version; a save that can't be read is ignored, never fatal.
import { toSave, fromSave } from './engine.js';

const K = { game: 'bg27edge:game:v1', runs: 'bg27edge:runs:v1' };

const read = (k, d) => { try { const s = localStorage.getItem(k); return s ? JSON.parse(s) : d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

export function saveGame(G) { write(K.game, toSave(G)); }
export function loadGame() {
  try { return fromSave(read(K.game, null)); } catch { return null; }
}
export function clearGame() { try { localStorage.removeItem(K.game); } catch { /* ignore */ } }

export function runs() { return read(K.runs, []); }

// Store a finished game once. Returns true if it's a new personal best (replays never count).
export function addRun(G) {
  const r = G.report;
  if (!r || G.P.recorded) return false;
  const list = runs();
  const prevBest = bestRuns(list, r.mode || 'all')[0];
  list.push({
    seed: r.seed, mode: r.mode || 'all', start: r.start, replay: r.replay, date: r.date, profit: r.profit, ret: r.ret, dq: r.dq, maxDD: r.maxDD,
    by: r.by, profile: r.profile.name, nw: r.nw, bets: r.bets, won: r.won, trades: r.trades,
  });
  write(K.runs, list.slice(-200));
  G.P.recorded = true;
  return !r.replay && (!prevBest || r.profit > prevBest.profit);
}

// Each mode keeps its own records (owner); runs from before modes count as The Edge.
export const modeRuns = (mode = 'all', list = runs()) => list.filter(r => (r.mode || 'all') === mode);
export const bestRuns = (list = runs(), mode = null) => (mode ? modeRuns(mode, list) : list).filter(r => !r.replay).sort((a, b) => b.profit - a.profit).slice(0, 10);
export const ghost = (mode = 'all') => { const b = bestRuns(runs(), mode)[0]; return b ? b.nw : null; };
