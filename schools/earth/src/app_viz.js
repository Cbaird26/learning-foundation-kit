/* Earth and Climate Science Learning Foundation — chart helpers shared by the Earth and climate tools.
   (App.Viz): inline SVG line and bar charts with hover tips, tables, copy-to-clipboard and number formats. */
(function () {
  'use strict';
  const App = window.ToEApp;
  const { esc, $, $$ } = App;

  // ---------- chart helpers (inline SVG; colors from the --viz tokens in app.css) ----------
  function niceTicks(lo, hi, count) {
    if (!(hi > lo)) hi = lo + 1;
    const raw = (hi - lo) / (count || 5), mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s) => s >= raw) || 10 * mag;
    const out = [];
    for (let v = Math.floor(lo / step) * step; v <= hi + step * 1e-9; v += step) out.push(Math.round(v * 1e6) / 1e6);
    if (out[out.length - 1] < hi) out.push(out[out.length - 1] + step);
    return out;
  }
  // the left margin leaves room for the longest y tick label and the rotated axis title
  function leftMargin(y) { const n = Math.max(1, ...y.ticks.map((v) => String(y.fmt(v)).length)); return Math.max(58, Math.round(30 + 6.6 * n)); }
  // o: { label, caption, x: { min, max, ticks: [{ v, label }], title }, y: { ticks, fmt, title },
  //      series: [{ name, cls, dash, thin, markers, pts: [{ x, y, tip }] }], refs: [{ y, label, left, below }], vrefs: [{ x, label, low }],
  //      bands: [{ x0, x1, label }], endLabels, legend }
  // o.W: the drawing width in CSS pixels (charts are drawn narrower on phones so their text stays readable)
  function lineChart(o) {
    const W = o.W || 600, H = o.H || (W < 600 ? 260 : W > 700 ? 300 : 280), m = { l: leftMargin(o.y), r: o.endLabels ? 118 : 18, t: 16, b: 52 };
    const yt = o.y.ticks, y0 = yt[0], y1 = yt[yt.length - 1], x0 = o.x.min, x1 = o.x.max;
    const X = (v) => m.l + (x1 > x0 ? (v - x0) / (x1 - x0) : 0.5) * (W - m.l - m.r);
    const Y = (v) => H - m.b - (v - y0) / (y1 - y0) * (H - m.t - m.b);
    let g = '';
    (o.bands || []).forEach((b) => {
      const a = X(Math.max(x0, b.x0)), z = X(Math.min(x1, b.x1));
      if (z > a) g += '<rect class="band" x="' + a.toFixed(1) + '" y="' + m.t + '" width="' + (z - a).toFixed(1) + '" height="' + (H - m.t - m.b) + '"/>' +
        (z >= W - m.r - 1 ? '<text class="ref-t" x="' + (z - 4).toFixed(1) + '" y="' + (m.t + 12) + '" text-anchor="end">'
          : '<text class="ref-t" x="' + ((a + z) / 2).toFixed(1) + '" y="' + (m.t + 12) + '" text-anchor="middle">') + esc(b.label) + '</text>';
    });
    yt.forEach((v) => {
      g += '<line class="grid" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '"/>' +
        '<text class="tick" x="' + (m.l - 8) + '" y="' + (Y(v) + 4).toFixed(1) + '" text-anchor="end">' + esc(o.y.fmt(v)) + '</text>';
    });
    o.x.ticks.forEach((t) => { g += '<text class="tick" x="' + X(t.v).toFixed(1) + '" y="' + (H - m.b + 18) + '" text-anchor="middle">' + esc(t.label) + '</text>'; });
    g += '<text class="axis-t" x="' + ((m.l + W - m.r) / 2).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle">' + esc(o.x.title) + '</text>' +
      '<text class="axis-t" transform="translate(14 ' + ((m.t + H - m.b) / 2).toFixed(1) + ') rotate(-90)" text-anchor="middle">' + esc(o.y.title) + '</text>';
    (o.refs || []).forEach((r) => {
      if (!(r.y >= y0 && r.y <= y1)) return;
      g += '<line class="ref" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + Y(r.y).toFixed(1) + '" y2="' + Y(r.y).toFixed(1) + '"/>' +
        '<text class="ref-t" x="' + (r.left ? m.l + 4 : W - m.r - 4) + '" y="' + (Y(r.y) + (r.below ? 14 : -6)).toFixed(1) + '" text-anchor="' + (r.left ? 'start' : 'end') + '">' + esc(r.label) + '</text>';
    });
    (o.vrefs || []).forEach((r) => {
      if (!(r.x >= x0 && r.x <= x1)) return;
      const x = X(r.x), right = r.low ? W - m.r - x < 7 * String(r.label).length + 8 : x > (m.l + W - m.r) / 2;      // right: the label stands to the left of a line that is far right
      g += '<line class="ref vref" x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="' + m.t + '" y2="' + (H - m.b) + '"/>' +
        (r.label ? '<text class="ref-t" x="' + (x + (right ? -5 : 5)).toFixed(1) + '" y="' + (r.low ? H - m.b - 8 : m.t + 11) + '" text-anchor="' + (right ? 'end' : 'start') + '">' + esc(r.label) + '</text>' : '');
    });
    const ends = [];
    o.series.forEach((s) => {
      const pts = s.pts.filter((p) => isFinite(p.x) && isFinite(p.y));
      if (!pts.length) return;
      if (pts.length > 1 && !s.noLine) g += '<path class="ln ' + s.cls + (s.dash ? ' dash' : '') + (s.thin ? ' thin' : '') + '" d="' + pts.map((p, i) => (i ? 'L' : 'M') + X(p.x).toFixed(1) + ' ' + Y(p.y).toFixed(1)).join(' ') + '"/>';
      if (s.markers) {
        pts.forEach((p) => {
          const cx = X(p.x).toFixed(1), cy = Y(p.y).toFixed(1);
          g += '<circle class="mk ' + s.cls + '" cx="' + cx + '" cy="' + cy + '" r="' + (s.markers === 'small' ? 3.5 : 4.5) + '"/>';
          if (p.tip) g += '<circle class="hit" cx="' + cx + '" cy="' + cy + '" r="10" data-tip="' + esc(p.tip) + '"/>';
        });
      }
      if (o.endLabels && s.name && !s.thin) { const p = pts[pts.length - 1]; ends.push({ y: Y(p.y), x: X(p.x), name: s.name }); }
    });
    const hs = o.hits || [], hw = hs.length > 1 ? Math.abs(X(hs[1].x) - X(hs[0].x)) : W - m.l - m.r;
    hs.forEach((h) => { g += '<rect class="hit" x="' + (X(h.x) - hw / 2).toFixed(1) + '" y="' + m.t + '" width="' + hw.toFixed(1) + '" height="' + (H - m.t - m.b) + '" data-tip="' + esc(h.tip) + '"/>'; });
    ends.sort((a, b) => a.y - b.y);
    for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 16) ends[i].y = ends[i - 1].y + 16;
    const over = ends.length ? ends[ends.length - 1].y - (H - m.b - 8) : 0;
    if (over > 0) ends.forEach((e) => { e.y = Math.max(m.t + 8, e.y - over); });
    ends.forEach((e) => { g += '<text class="end-t" x="' + (W - m.r + 10).toFixed(1) + '" y="' + (e.y + 4).toFixed(1) + '">' + esc(e.name) + '</text>'; });
    const named = o.series.filter((s) => s.name && !s.thin);
    const legend = o.legend !== false && named.length > 1 ? '<div class="lab-legend">' + named.map((s) => '<span><i class="sw ' + s.cls + (s.dash ? ' dash' : '') + (s.noLine ? ' dot' : '') + '"></i>' + esc(s.name) + '</span>').join('') + '</div>' : '';
    return '<figure class="lab-chart">' + legend + '<div class="lab-plot"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label) + '">' + g + '</svg><div class="lab-tip" hidden></div></div>' +
      (o.caption ? '<figcaption>' + o.caption + '</figcaption>' : '') + '</figure>';
  }
  // vertical bars, one hue; o: { label, caption, bars: [{ name, v, lo, hi, tip, hl }], y: { ticks, fmt, title }, x: { title, rotate, maxLabels }, gap, refs: [{ y, label }] }
  function barChart(o) {
    const n = o.bars.length, W = o.W || 600, H = o.H || (W < 600 ? 260 : W > 700 ? 300 : 280), m = { l: leftMargin(o.y), r: o.refs && o.refs.length ? 92 : 18, t: 16, b: o.x.rotate ? 78 : 52 };
    const yt = o.y.ticks, y0 = yt[0], y1 = yt[yt.length - 1];
    const Y = (v) => H - m.b - (v - y0) / (y1 - y0) * (H - m.t - m.b);
    const slot = (W - m.l - m.r) / Math.max(1, n), bw = Math.max(2, slot - (o.gap != null ? o.gap : Math.min(14, slot * 0.28)));
    let g = '';
    yt.forEach((v) => {
      g += '<line class="grid" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '"/>' +
        '<text class="tick" x="' + (m.l - 8) + '" y="' + (Y(v) + 4).toFixed(1) + '" text-anchor="end">' + esc(o.y.fmt(v)) + '</text>';
    });
    const every = Math.max(1, Math.ceil(n / (o.x.maxLabels || 12)));
    o.bars.forEach((b, i) => {
      const x = m.l + slot * i + (slot - bw) / 2, top = Y(Math.max(y0, Math.min(y1, b.v))), base = Y(y0);
      const h = Math.max(0, base - top), r = Math.min(4, bw / 2, h);
      if (h > 0) g += '<path class="bar' + (b.hl ? ' hl' : '') + '" d="M' + x.toFixed(1) + ' ' + base.toFixed(1) + 'V' + (top + r).toFixed(1) + 'Q' + x.toFixed(1) + ' ' + top.toFixed(1) + ' ' + (x + r).toFixed(1) + ' ' + top.toFixed(1) + 'H' + (x + bw - r).toFixed(1) + 'Q' + (x + bw).toFixed(1) + ' ' + top.toFixed(1) + ' ' + (x + bw).toFixed(1) + ' ' + (top + r).toFixed(1) + 'V' + base.toFixed(1) + 'Z"/>';
      if (isFinite(b.lo) && isFinite(b.hi)) {
        const cx = x + bw / 2, a = Y(Math.max(y0, b.lo)), z = Y(Math.min(y1, b.hi));
        g += '<path class="whisk" d="M' + cx.toFixed(1) + ' ' + a.toFixed(1) + 'V' + z.toFixed(1) + 'M' + (cx - 5).toFixed(1) + ' ' + a.toFixed(1) + 'h10M' + (cx - 5).toFixed(1) + ' ' + z.toFixed(1) + 'h10"/>';
      }
      if (i % every === 0 || i === n - 1) {
        const lx = x + bw / 2, ly = H - m.b + 16;
        g += o.x.rotate ? '<text class="tick" transform="translate(' + lx.toFixed(1) + ' ' + ly + ') rotate(-35)" text-anchor="end">' + esc(b.name) + '</text>'
          : '<text class="tick" x="' + lx.toFixed(1) + '" y="' + ly + '" text-anchor="middle">' + esc(b.name) + '</text>';
      }
      if (b.tip) g += '<rect class="hit" x="' + (m.l + slot * i).toFixed(1) + '" y="' + m.t + '" width="' + slot.toFixed(1) + '" height="' + (H - m.t - m.b) + '" data-tip="' + esc(b.tip) + '"/>';
    });
    (o.refs || []).forEach((r) => {
      if (!(r.y >= y0 && r.y <= y1)) return;
      g += '<line class="ref" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + Y(r.y).toFixed(1) + '" y2="' + Y(r.y).toFixed(1) + '"/>' +
        '<text class="ref-t" x="' + (W - m.r + 6) + '" y="' + (Y(r.y) + 4).toFixed(1) + '" text-anchor="start">' + esc(r.label) + '</text>';
    });
    g += '<text class="axis-t" x="' + ((m.l + W - m.r) / 2).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(o.x.title) + '</text>' +
      '<text class="axis-t" transform="translate(14 ' + ((m.t + H - m.b) / 2).toFixed(1) + ') rotate(-90)" text-anchor="middle">' + esc(o.y.title) + '</text>';
    return '<figure class="lab-chart">' + (o.legend || '') + '<div class="lab-plot"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label) + '">' + g + '</svg><div class="lab-tip" hidden></div></div>' +
      (o.caption ? '<figcaption>' + o.caption + '</figcaption>' : '') + '</figure>';
  }
  function table(head, rows, cls) {
    return '<div class="table-wrap"><table class="lab-table' + (cls ? ' ' + cls : '') + '"><thead><tr>' + head.map((h) => '<th scope="col">' + h + '</th>').join('') + '</tr></thead><tbody>' +
      rows.map((r) => '<tr>' + r.map((c, i) => (i ? '<td>' + c + '</td>' : '<th scope="row">' + c + '</th>')).join('') + '</tr>').join('') + '</tbody></table></div>';
  }
  function wireTips(root) {
    $$('.lab-plot', root).forEach((box) => {
      const tip = $('.lab-tip', box);
      box.addEventListener('pointerover', (e) => {
        const t = e.target.closest('[data-tip]'); if (!t) return;
        const r = box.getBoundingClientRect(), c = t.getBoundingClientRect();
        tip.textContent = t.getAttribute('data-tip'); tip.hidden = false;
        tip.style.left = (c.left + c.width / 2 - r.left) + 'px'; tip.style.top = (c.top - r.top) + 'px';
      });
      box.addEventListener('pointerout', (e) => { if (e.target.closest('[data-tip]')) tip.hidden = true; });
    });
  }
  function copyText(text, btn) {
    const done = (ok) => { if (btn) { const t = btn.textContent; btn.textContent = ok ? 'Copied' : 'Copy failed: use Open in Python'; setTimeout(() => { btn.textContent = t; }, 1800); } };
    try { navigator.clipboard.writeText(text).then(() => done(true), () => done(false)); } catch (e) { done(false); }
  }
  function chartWidth(el) { const w = el ? Math.floor(el.clientWidth) : 0; return !w ? 600 : w < 600 ? Math.max(300, w) : Math.min(900, w); }
  const fmtInt = (v) => Math.round(v).toLocaleString('en-US');
  const fmtPct = (v, d) => (isFinite(v) ? (v * 100).toFixed(d == null ? 1 : d) + '%' : '–');
  App.Viz = { niceTicks, lineChart, barChart, table, wireTips, copyText, chartWidth, fmtInt, fmtPct };
})();
