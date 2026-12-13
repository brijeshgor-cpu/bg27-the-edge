// Small inline charts. The SVG stretches to its box; labels and dots are HTML so they never distort.
import { esc } from './fmt.js';

// series: [{ v: [numbers], cls }]. xMax: last x index the axis covers. fy: y label formatter.
// xl: [[index, label]]. mark: x index for a dashed vertical line.
export function lineChart({ series, xMax, fy, xl = [], mark = null, h = 180, dot = true }) {
  const all = series.flatMap(s => s.v);
  let lo = Math.min(...all), hi = Math.max(...all);
  const minSpan = Math.max(1e-9, Math.abs(hi) * 0.02); // a flat line gets a sensible scale (e.g. £9,900–£10,100), not ±1p
  if (hi - lo < minSpan) { const m = (hi + lo) / 2; lo = m - minSpan / 2; hi = m + minSpan / 2; }
  const pad = (hi - lo) * 0.12;
  lo -= pad; hi += pad;
  const X = i => (i / Math.max(1, xMax)) * 100, Y = v => 100 - ((v - lo) / (hi - lo)) * 100;
  const paths = series.map(s => `<path class="ln ${s.cls}" vector-effect="non-scaling-stroke" d="${s.v.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(2) + ' ' + Y(v).toFixed(2)).join('')}"/>`).join('');
  const grid = [0.25, 0.5, 0.75].map(f => `<path class="gr" vector-effect="non-scaling-stroke" d="M0 ${f * 100}H100"/>`).join('');
  const mk = mark != null ? `<path class="mk" vector-effect="non-scaling-stroke" d="M${X(mark)} 0V100"/>` : '';
  const ticks = [hi - pad, (hi + lo) / 2, lo + pad];
  const s0 = series[0], last = s0.v.length - 1;
  return `<div class="chart" style="height:${h}px">
    <div class="ylab">${ticks.map(t => `<span style="top:${Y(t)}%">${esc(fy(t))}</span>`).join('')}</div>
    <div class="plot"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${grid}${mk}${paths}</svg>
      ${dot && last >= 0 ? `<i class="dot ${s0.cls}" style="left:${X(last)}%;top:${Y(s0.v[last])}%"></i>` : ''}
      <div class="xlab">${xl.map(([i, t]) => `<span style="left:${X(i)}%">${esc(t)}</span>`).join('')}</div>
    </div></div>`;
}

export function spark(v, cls) {
  if (v.length < 2) return '';
  const lo = Math.min(...v), hi = Math.max(...v), r = hi - lo || 1;
  const d = v.map((x, i) => (i ? 'L' : 'M') + ((i / (v.length - 1)) * 100).toFixed(1) + ' ' + (100 - ((x - lo) / r) * 100).toFixed(1)).join('');
  return `<svg class="spark" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="ln ${cls}" vector-effect="non-scaling-stroke" d="${d}"/></svg>`;
}

// parts: [{ label, v, cls }]
export function allocBar(parts) {
  const t = parts.reduce((s, p) => s + Math.max(0, p.v), 0) || 1;
  const shares = parts.map(p => Math.max(0, p.v) / t);
  return `<div class="alloc"><div class="abar">${parts.map((p, i) => shares[i] > 0 ? `<i class="${p.cls}" style="width:${(shares[i] * 100).toFixed(2)}%"></i>` : '').join('')}</div>
    <div class="aleg">${parts.map((p, i) => `<span><i class="${p.cls}"></i>${esc(p.label)} <b>${(shares[i] * 100).toFixed(1)}%</b></span>`).join('')}</div></div>`;
}

// rows: [{ label, v (number), txt, cls }], bars scaled to the largest absolute value
export function bars(rows) {
  const m = Math.max(...rows.map(r => Math.abs(r.v)), 1e-9);
  return `<div class="bars">${rows.map(r => `<div class="br"><span class="bl">${esc(r.label)}</span><span class="bt"><i class="${r.cls || (r.v >= 0 ? 'up' : 'dn')}" style="width:${(Math.abs(r.v) / m * 100).toFixed(1)}%"></i></span><b class="${r.cls || (r.v > 0 ? 'up' : r.v < 0 ? 'dn' : '')}">${esc(r.txt)}</b></div>`).join('')}</div>`;
}
