// Formatting helpers. All text that reaches innerHTML goes through esc().
import { SOURCES } from '../data.js';

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const gbp0 = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 });

// pennies → £
export const money = p => gbp.format(p / 100);
export const money0 = p => gbp0.format(Math.round(p / 100));
export const signed = p => (p > 0 ? '+' : p < 0 ? '−' : '') + gbp.format(Math.abs(p) / 100);
export const signed0 = p => (p > 0 ? '+' : p < 0 ? '−' : '') + gbp0.format(Math.abs(Math.round(p / 100)));
// a price in £ (not pennies)
export const price = x => (x >= 1000 ? gbp0.format(x) : x < 1 ? '£' + x.toFixed(4) : gbp.format(x));
export const pct = (x, d = 1) => { const t = (Math.abs(x) * 100).toFixed(d); return (+t === 0 ? '' : x > 0 ? '+' : '−') + t + '%'; }; // no '−0.0%'
export const pctPlain = (x, d = 0) => (x * 100).toFixed(d) + '%';
export const cls = x => (x > 0.0005 ? 'up' : x < -0.0005 ? 'dn' : ''); // grey when it shows as 0.0%
export const qty = q => (Math.abs(q - Math.round(q)) < 0.0000005 ? String(Math.round(q)) : q.toFixed(q < 1 ? 6 : 4).replace(/0+$/, ''));
export const ord = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

export function srcChip(src) {
  const s = SOURCES[src];
  if (!s) return '';
  const note = ''; // how reliable each source is lives in the Help guide, not on every story
  return `<span class="src src-${src}">${esc(s.label)}${note}</span>`;
}

export function dayLabel(d, today) {
  return d === today ? 'Today' : d === today - 1 ? 'Yesterday' : d === today + 1 ? 'Tomorrow' : 'Day ' + d;
}

export const formDots = f => `<span class="form">${f.map(o => `<i class="f${o}" title="${o === 'W' ? 'Win' : o === 'D' ? 'Draw' : 'Loss'}">${o}</i>`).join('')}</span>`;
