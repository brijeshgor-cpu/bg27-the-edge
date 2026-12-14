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

// parts: [{ label, v, cls }], only what's held (owner: no rows at 0%). The legend gives each share and its value.
export function allocBar(parts, legend = true) {
  const t = parts.reduce((s, p) => s + Math.max(0, p.v), 0) || 1;
  return `<div class="alloc"><div class="abar">${parts.map(p => p.v > 0 ? `<i class="${p.cls}" style="width:${(p.v / t * 100).toFixed(2)}%"></i>` : '').join('')}</div>
    ${legend ? allocLegend(parts, t) : ''}</div>`;
}
export function allocLegend(parts, t, max = 99) {
  return `<div class="aleg2">${parts.slice(0, max).map(p => `<div><i class="${p.cls}"></i><span>${esc(p.label)}<small>${esc(p.txt || '')}</small></span><b>${(Math.max(0, p.v) / (t || 1) * 100).toFixed(1)}%</b></div>`).join('')}</div>`;
}
// A ring chart: one arc per part, a 2-unit gap between arcs, and a label in the middle.
export function donut(parts, centre = '', sub = '', size = 150) {
  const t = parts.reduce((s, p) => s + Math.max(0, p.v), 0) || 1, R = 40, C = 2 * Math.PI * R, live = parts.filter(p => p.v > 0);
  let off = 0;
  const arcs = live.map(p => {
    const L = p.v / t * C, gap = live.length > 1 ? Math.min(1.6, L / 3) : 0;
    const el = `<circle class="dn-arc" r="${R}" cx="50" cy="50" style="stroke:var(--${p.cls})" stroke-dasharray="${(L - gap).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 50 50)"/>`;
    off += L; return el;
  }).join('');
  return `<svg class="donut" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="${esc(live.map(p => `${p.label} ${(p.v / t * 100).toFixed(0)}%`).join(', '))}">${arcs}
    ${centre ? `<text x="50" y="${sub ? 49 : 54}" class="dn-c" style="font-size:${centre.length > 6 ? 11 : centre.length > 4 ? 13 : 15}px">${esc(centre)}</text>` : ''}${sub ? `<text x="50" y="61" class="dn-s">${esc(sub)}</text>` : ''}</svg>`;
}

// rows: [{ label, v (number), txt, cls }], bars scaled to the largest absolute value
export function bars(rows) {
  const m = Math.max(...rows.map(r => Math.abs(r.v)), 1e-9);
  return `<div class="bars">${rows.map(r => `<div class="br"><span class="bl">${esc(r.label)}</span><span class="bt"><i class="${r.cls || (r.v >= 0 ? 'up' : 'dn')}" style="width:${(Math.abs(r.v) / m * 100).toFixed(1)}%"></i></span><b class="${r.cls || (r.v > 0 ? 'up' : r.v < 0 ? 'dn' : '')}">${esc(r.txt)}</b></div>`).join('')}</div>`;
}
