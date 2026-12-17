/* Public Health Learning Foundation — the outbreak simulator (#sim, #sim-<preset>) and the chart helpers that the
   data dashboards share (App.Viz). Deterministic SIR and SEIR models are solved exactly as the site's Python does it
   (phstats.ode_rk4 with ten substeps a day), so "Copy as Python" reproduces a run; the stochastic model is Gillespie's
   method with a seeded random generator. Only the learner's settings are stored, in this browser. */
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
  // o: { label, caption, x: { min, max, ticks: [{ v, label }], title }, y: { ticks, fmt, title },
  //      series: [{ name, cls, dash, thin, markers, pts: [{ x, y, tip }] }], refs: [{ y, label }], vrefs: [{ x, label }],
  //      bands: [{ x0, x1, label }], endLabels, legend }
  // o.W: the drawing width in CSS pixels (charts are drawn narrower on phones so their text stays readable)
  function lineChart(o) {
    const W = o.W || 600, H = o.H || (W < 600 ? 260 : W > 700 ? 300 : 280), m = { l: 58, r: o.endLabels ? 118 : 18, t: 16, b: 52 };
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
        '<text class="ref-t" x="' + (W - m.r - 4) + '" y="' + (Y(r.y) - 6).toFixed(1) + '" text-anchor="end">' + esc(r.label) + '</text>';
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
    const n = o.bars.length, W = o.W || 600, H = o.H || (W < 600 ? 260 : W > 700 ? 300 : 280), m = { l: 58, r: o.refs && o.refs.length ? 92 : 18, t: 16, b: o.x.rotate ? 78 : 52 };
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

  // ---------- models ----------
  function mulberry32(a) {
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // the classical Runge-Kutta method, written exactly as phstats.ode_rk4 so the Python copy gives the same numbers
  function odeRk4(deriv, y0, times, substeps) {
    let y = y0.map(Number);
    const out = [y.slice()];
    for (let k = 0; k < times.length - 1; k++) {
      let t = times[k];
      const h = (times[k + 1] - t) / substeps;
      for (let s = 0; s < substeps; s++) {
        const k1 = deriv(t, y);
        const k2 = deriv(t + h / 2, y.map((v, i) => v + h / 2 * k1[i]));
        const k3 = deriv(t + h / 2, y.map((v, i) => v + h / 2 * k2[i]));
        const k4 = deriv(t + h, y.map((v, i) => v + h * k3[i]));
        y = y.map((v, i) => v + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
        t += h;
      }
      out.push(y.slice());
    }
    return out;
  }
  function vaccinated(p) { return p.cov / 100 * (p.ve / 100) * (p.N - p.I0); }
  function deterministic(p) {
    const beta = p.R0 / p.D, gamma = 1 / p.D, sigma = 1 / p.L, cut = p.dist / 100, N = p.N, V = vaccinated(p);
    const b = (t) => (cut > 0 && p.d0 <= t && t < p.d1 ? beta * (1 - cut) : beta);
    const seir = p.model === 'SEIR';
    const deriv = seir
      ? (t, y) => { const S = y[0], E = y[1], I = y[2]; const nw = b(t) * S * I / N; return [-nw, nw - sigma * E, sigma * E - gamma * I, gamma * I]; }
      : (t, y) => { const S = y[0], I = y[1]; const nw = b(t) * S * I / N; return [-nw, nw - gamma * I, gamma * I]; };
    const times = []; for (let d = 0; d <= p.days; d++) times.push(d);
    const st = odeRk4(deriv, seir ? [N - p.I0 - V, 0, p.I0, 0] : [N - p.I0 - V, p.I0, 0], times, 10);
    const S = st.map((y) => y[0]), E = st.map((y) => (seir ? y[1] : 0)), I = st.map((y) => y[seir ? 2 : 1]), R = st.map((y) => y[seir ? 3 : 2]);
    let peak = 0; for (let d = 1; d < I.length; d++) if (I[d] > I[peak]) peak = d;
    return { S, E, I, R, V, peakDay: peak, peak: I[peak], ever: N - S[S.length - 1] - V, still: (E[E.length - 1] + I[I.length - 1]) >= 1 };
  }
  // Gillespie's method; the contact rate changes only at the start and end of distancing
  function stochasticRun(p, seed) {
    const rnd = mulberry32(seed >>> 0);
    const beta = p.R0 / p.D, gamma = 1 / p.D, sigma = 1 / p.L, cut = p.dist / 100, N = p.N, seir = p.model === 'SEIR';
    const V = Math.round(vaccinated(p));
    let S = p.N - p.I0 - V, E = 0, I = p.I0, t = 0, day = 0;
    const daily = [I];
    const cps = cut > 0 ? [p.d0, p.d1].filter((v) => v > 0 && v < p.days) : [];
    const bAt = (tt) => (cut > 0 && p.d0 <= tt && tt < p.d1 ? beta * (1 - cut) : beta);
    let guard = 0;
    while (t < p.days && E + I > 0 && guard++ < 5e6) {
      const b = bAt(t), rInf = b * S * I / N, rProg = seir ? sigma * E : 0, rRec = gamma * I, tot = rInf + rProg + rRec;
      const tau = -Math.log(1 - rnd()) / tot;
      const nextCp = cps.find((c) => c > t);
      if (nextCp != null && t + tau >= nextCp) {                 // the rate changes: restart the clock at the change point
        while (day + 1 <= nextCp && day + 1 <= p.days) { day++; daily.push(I); }
        t = nextCp; continue;
      }
      const tn = t + tau;
      while (day + 1 <= tn && day + 1 <= p.days) { day++; daily.push(I); }
      t = tn;
      if (t >= p.days) break;
      const u = rnd() * tot;
      if (u < rInf) { S--; if (seir) E++; else I++; }
      else if (u < rInf + rProg) { E--; I++; }
      else { I--; }
    }
    while (daily.length <= p.days) daily.push(t >= p.days ? I : 0);
    return { daily, ever: N - S - V };
  }
  function stochastic(p) {
    const runs = [];
    for (let k = 0; k < p.runs; k++) runs.push(stochasticRun(p, (p.seed * 1000 + k * 7919 + 17) >>> 0));
    return runs;
  }

  // ---------- settings ----------
  const KEY = 'phlf-sim-v1';
  const BASE = { model: 'SIR', mode: 'det', N: 100000, I0: 10, R0: 2.5, D: 5, L: 3, cov: 0, ve: 90, dist: 0, d0: 30, d1: 90, days: 180, runs: 20, seed: 1 };
  const PRESETS = {
    sir: { name: 'SIR', title: 'An SIR epidemic', set: { model: 'SIR', mode: 'det', N: 100000, I0: 10, R0: 2.5, D: 5, cov: 0, dist: 0, days: 180 },
      look: ['The infectious curve rises, peaks and falls even though nothing is done: the epidemic runs out of susceptible people.', 'The peak comes when $R_e$ = $R_0 \\times$ (share still susceptible) falls to 1, that is when 1 − 1/$R_0$ of the population (60% here) has been infected or immunized.', 'The final size is larger than that: infections keep happening after the peak (overshoot). Change $R_0$ and watch the peak and the final size move together.'] },
    seir: { name: 'SEIR', title: 'Adding a latent period', set: { model: 'SEIR', mode: 'det', N: 100000, I0: 10, R0: 2.5, D: 5, L: 3, cov: 0, dist: 0, days: 240 },
      look: ['A latent period (infected but not yet infectious) slows the growth of the epidemic, so the peak comes later and is lower.', 'The final size is almost the same as without the latent period: it depends on $R_0$, not on how fast the epidemic moves.', 'Keep this run, switch the model to SIR and compare the two curves.'] },
    vaccination: { name: 'Vaccination', title: 'Vaccination before an outbreak', set: { model: 'SIR', mode: 'det', N: 100000, I0: 10, R0: 4, D: 7, cov: 60, ve: 90, dist: 0, days: 240 },
      look: ['With $R_0$ = 4 the herd immunity threshold is 1 − 1/4 = 75%; with a vaccine that is 90% effective, the critical coverage is 75% / 0.9 ≈ 83%.', 'At 60% coverage the outbreak still takes off, but it is smaller and slower than with no vaccine. Move coverage to 80%, then to 85%, and watch what happens near the threshold.', 'Below the critical coverage the unvaccinated and the people the vaccine did not protect are still at risk; above it, $R_e$ starts below 1 and an introduction fizzles out.'] },
    distancing: { name: 'Distancing', title: 'Distancing for a while', set: { model: 'SIR', mode: 'det', N: 100000, I0: 10, R0: 2.5, D: 5, cov: 0, dist: 60, d0: 20, d1: 80, days: 240 },
      look: ['Cutting contacts by 60% from day 20 to day 80 brings $R_e$ below 1 for a while: the curve bends and falls.', 'When the measure ends, most people are still susceptible, so the epidemic rebounds. The second peak is lower and much later than the peak without distancing, and the final size is only a little smaller.', 'Keep this run, set the cut to 0 and compare. Measures that buy time matter most when something (a vaccine, treatment, more hospital capacity) will be better later.'] },
    stochastic: { name: 'Chance', title: 'Chance and early extinction', set: { model: 'SIR', mode: 'sto', N: 1000, I0: 1, R0: 2, D: 5, cov: 0, dist: 0, days: 180, runs: 20 },
      look: ['Each line is one possible outbreak. With one initial infection and $R_0$ = 2, many introductions die out by chance before they take off.', 'Branching-process theory gives the chance of a major outbreak from $I_0$ initial infections as about 1 − (1/$R_0$)$^{I_0}$: 50% here. Compare the share of your runs that took off.', 'Outbreaks that do take off end at about the same size as the deterministic model predicts (dashed line), but at different times.'] },
  };
  const LIMITS = { N: [100, 10000000], I0: [1, 100000], R0: [0.5, 20], D: [1, 60], L: [1, 60], cov: [0, 100], ve: [0, 100], dist: [0, 95], d0: [0, 730], d1: [0, 730], days: [20, 730], runs: [1, 50] };
  function clean(p) {
    const q = Object.assign({}, BASE, p);
    Object.keys(LIMITS).forEach((k) => { let v = Number(q[k]); if (!isFinite(v)) v = BASE[k]; q[k] = Math.min(LIMITS[k][1], Math.max(LIMITS[k][0], v)); });
    ['N', 'I0', 'd0', 'd1', 'days', 'runs'].forEach((k) => { q[k] = Math.round(q[k]); });
    q.model = q.model === 'SEIR' ? 'SEIR' : 'SIR';
    q.mode = q.mode === 'sto' ? 'sto' : 'det';
    if (q.mode === 'sto' && q.N > 20000) q.N = 20000;
    if (q.I0 > q.N / 2) q.I0 = Math.max(1, Math.floor(q.N / 2));
    if (q.d1 < q.d0) q.d1 = q.d0;
    q.seed = Math.max(1, Math.round(Number(q.seed) || 1));
    return q;
  }
  function load() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && typeof s === 'object' ? clean(s) : clean({}); } catch (e) { return clean({}); } }
  function save(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* storage unavailable */ } }
  let kept = null;                                 // a kept deterministic run: { label, I: [...], N }

  // ---------- Python for a deterministic run ----------
  function pyNum(v) { return Number.isInteger(v) ? String(v) : String(v); }
  function python(p) {
    const seir = p.model === 'SEIR';
    const lines = [
      '# Reproduce this run of the outbreak simulator (' + p.model + ' model, deterministic).',
      'import phstats', '',
      'N = ' + pyNum(p.N) + '              # population',
      'I0 = ' + pyNum(p.I0) + '                # infectious people at day 0',
      'R0 = ' + pyNum(p.R0) + '               # basic reproduction number',
      'D = ' + pyNum(p.D) + '                 # mean infectious period, days',
    ];
    if (seir) lines.push('L = ' + pyNum(p.L) + '                 # mean latent period, days');
    lines.push('coverage, ve = ' + pyNum(p.cov / 100) + ', ' + pyNum(p.ve / 100) + '   # vaccine coverage and effectiveness before the outbreak');
    lines.push('cut, day_on, day_off = ' + pyNum(p.dist / 100) + ', ' + p.d0 + ', ' + p.d1 + '   # contacts cut by this share from day_on to day_off');
    lines.push('days = ' + p.days, '');
    lines.push('beta, gamma' + (seir ? ', sigma' : '') + ' = R0 / D, 1 / D' + (seir ? ', 1 / L' : ''));
    lines.push('V = coverage * ve * (N - I0)    # people made immune by vaccination', '');
    lines.push('def deriv(t, y):');
    lines.push(seir ? '    S, E, I, R = y' : '    S, I, R = y');
    lines.push('    b = beta * (1 - cut) if cut > 0 and day_on <= t < day_off else beta');
    lines.push('    new = b * S * I / N');
    lines.push(seir ? '    return [-new, new - sigma * E, sigma * E - gamma * I, gamma * I]' : '    return [-new, new - gamma * I, gamma * I]');
    lines.push('', 'times = list(range(days + 1))');
    lines.push('states = phstats.ode_rk4(deriv, [N - I0 - V, ' + (seir ? '0.0, ' : '') + 'I0, 0.0], times, substeps=10)');
    const iI = seir ? 2 : 1;
    lines.push('peak_day = max(times, key=lambda d: states[d][' + iI + '])');
    lines.push('ever = N - states[-1][0] - V');
    lines.push('print(f"Peak: {states[peak_day][' + iI + ']:,.0f} infectious on day {peak_day}")');
    lines.push('print(f"Ever infected by day {days}: {ever / N:.1%} of the population")');
    return lines.join('\n') + '\n';
  }

  // ---------- the page ----------
  const fld = (k, label, attrs, help) => '<label class="sim-f"><span>' + label + '</span><input type="number" inputmode="decimal" id="sim-' + k + '" ' + attrs + '>' + (help ? '<small>' + help + '</small>' : '') + '</label>';
  function controls(p) {
    return '<form class="sim-form" id="sim-form" autocomplete="off" onsubmit="return false">' +
      '<div class="sim-row">' +
      '<label class="sim-f"><span>Model</span><select id="sim-model"><option value="SIR">SIR</option><option value="SEIR">SEIR (with a latent period)</option></select></label>' +
      '<label class="sim-f"><span>Kind of run</span><select id="sim-mode"><option value="det">Deterministic (average)</option><option value="sto">Stochastic (chance)</option></select></label>' +
      fld('N', 'Population', 'min="100" max="10000000" step="1"', 'stochastic runs: up to 20,000') +
      fld('I0', 'Infectious at day 0', 'min="1" step="1"') + '</div>' +
      '<div class="sim-row">' +
      fld('R0', 'Basic reproduction number, R<sub>0</sub>', 'min="0.5" max="20" step="0.1"') +
      fld('D', 'Infectious period (days)', 'min="1" max="60" step="0.5"') +
      fld('L', 'Latent period (days)', 'min="1" max="60" step="0.5"', 'SEIR only') +
      fld('days', 'Days to show', 'min="20" max="730" step="1"') + '</div>' +
      '<div class="sim-row">' +
      fld('cov', 'Vaccine coverage (%)', 'min="0" max="100" step="1"', 'before the outbreak') +
      fld('ve', 'Vaccine effectiveness (%)', 'min="0" max="100" step="1"') +
      fld('dist', 'Contacts cut by (%)', 'min="0" max="95" step="1"') +
      '<label class="sim-f"><span>From day … to day</span><span class="sim-pair"><input type="number" id="sim-d0" min="0" max="730" step="1" aria-label="Distancing starts on day"><input type="number" id="sim-d1" min="0" max="730" step="1" aria-label="Distancing ends on day"></span></label>' +
      '</div>' +
      '<div class="sim-row sim-sto">' + fld('runs', 'Runs', 'min="1" max="50" step="1"') + '<div class="sim-f sim-btns"><button type="button" class="btn btn-sm" id="sim-reseed">New chance runs</button></div></div>' +
      '</form>';
  }
  function setForm(p) {
    ['model', 'mode'].forEach((k) => { $('#sim-' + k).value = p[k]; });
    ['N', 'I0', 'R0', 'D', 'L', 'cov', 've', 'dist', 'd0', 'd1', 'days', 'runs'].forEach((k) => { $('#sim-' + k).value = p[k]; });
  }
  function readForm(prev) {
    const q = Object.assign({}, prev);
    ['model', 'mode'].forEach((k) => { q[k] = $('#sim-' + k).value; });
    ['N', 'I0', 'R0', 'D', 'L', 'cov', 've', 'dist', 'd0', 'd1', 'days', 'runs'].forEach((k) => { const v = $('#sim-' + k).value; if (v !== '') q[k] = Number(v); });
    return clean(q);
  }
  function stat(n, t) { return '<div class="stat"><div class="n">' + n + '</div><div class="t">' + t + '</div></div>'; }
  function dayTicks(days, W) { return niceTicks(0, days, W < 600 ? 4 : 6).filter((v) => v <= days).map((v) => ({ v: v, label: String(v) })); }

  function results(p) {
    const N = p.N, hit = p.R0 > 1 ? 1 - 1 / p.R0 : 0, vc = p.ve > 0 ? hit / (p.ve / 100) : Infinity;
    const V = vaccinated(p), Re = p.R0 * (N - p.I0 - V) / N;
    const det = deterministic(p);
    let tiles = stat(p.R0.toFixed(1), 'R<sub>0</sub>') + stat(Re.toFixed(2), 'R<sub>e</sub> at the start') +
      stat(p.R0 > 1 ? fmtPct(hit) : 'none', 'herd immunity threshold, 1 − 1/R<sub>0</sub>') +
      stat(p.R0 <= 1 ? 'none' : (vc <= 1 ? fmtPct(vc) : 'over 100%'), 'critical coverage with this vaccine');
    let chart, notes = '', tableRows = [];
    const W = chartWidth($('#sim-out')), ticks = dayTicks(p.days, W);
    if (p.mode === 'det') {
      tiles += stat(fmtInt(det.peak), 'infectious at the peak, day ' + det.peakDay) + stat(fmtPct(det.ever / N), 'ever infected by day ' + p.days);
      const show = $('#sim-show') ? $('#sim-show').value : 'all';
      const series = [];
      const pctS = (arr) => arr.map((v, d) => ({ x: d, y: 100 * v / N }));
      if (show === 'all') {
        series.push({ name: 'Susceptible', cls: 's1', pts: pctS(det.S) });
        if (p.model === 'SEIR') series.push({ name: 'Exposed', cls: 's4', pts: pctS(det.E) });
        series.push({ name: 'Infectious', cls: 's2', pts: pctS(det.I) });
        series.push({ name: 'Recovered', cls: 's3', pts: pctS(det.R) });
      } else {
        series.push({ name: 'Infectious', cls: 's2', pts: pctS(det.I) });
      }
      if (kept) series.push({ name: 'Kept run: infectious', cls: 'kept', dash: true, pts: kept.I.slice(0, p.days + 1).map((v, d) => ({ x: d, y: 100 * v / kept.N })) });
      const ymax = show === 'all' ? 100 : Math.max(0.5, ...series.map((s) => Math.max(...s.pts.map((q) => q.y)))) * 1.1;
      const yt = niceTicks(0, ymax, 5);
      chart = lineChart({
        label: 'Share of the population in each state, by day', W: W, endLabels: W >= 600 && (show === 'all' || !!kept), legend: true,
        x: { min: 0, max: p.days, ticks: ticks, title: 'Day' }, y: { ticks: yt, fmt: (v) => v + '%', title: '% of the population' },
        series: series, bands: p.dist > 0 && p.d1 > p.d0 ? [{ x0: p.d0, x1: p.d1, label: 'contacts cut ' + p.dist + '%' }] : [],
        hits: det.I.map((v, d) => ({ x: d, tip: 'Day ' + d + ': ' + fmtInt(det.S[d]) + ' susceptible, ' + (p.model === 'SEIR' ? fmtInt(det.E[d]) + ' exposed, ' : '') + fmtInt(v) + ' infectious, ' + fmtInt(det.R[d]) + ' recovered' })).filter((h, i) => i % Math.max(1, Math.ceil(p.days / 120)) === 0),
        caption: 'Each line is the share of the population in that state on each day' + (V > 0 ? ' (vaccinated people who were protected, ' + fmtInt(V) + ', are not shown)' : '') + '.' + (det.still ? ' The epidemic is still going at the last day shown: show more days.' : ''),
      });
      for (let d = 0; d <= p.days; d += (p.days > 200 ? 20 : 10)) tableRows.push([String(d), fmtInt(det.S[d])].concat(p.model === 'SEIR' ? [fmtInt(det.E[d])] : []).concat([fmtInt(det.I[d]), fmtInt(det.R[d])]));
      tableRows.push(['Peak (' + det.peakDay + ')', fmtInt(det.S[det.peakDay])].concat(p.model === 'SEIR' ? [fmtInt(det.E[det.peakDay])] : []).concat([fmtInt(det.I[det.peakDay]), fmtInt(det.R[det.peakDay])]));
    } else {
      const runs = stochastic(p), thr = Math.max(10, 0.05 * N);
      const took = runs.filter((r) => r.ever > thr), finals = took.map((r) => r.ever / N).sort((a, b) => a - b);
      const med = finals.length ? finals[Math.floor((finals.length - 1) / 2)] : NaN;
      const theory = p.R0 > 1 ? 1 - Math.pow(1 / p.R0, p.I0) : 0;
      tiles += stat(took.length + ' of ' + runs.length, 'runs that took off (over 5% infected)') + stat(fmtPct(theory, 0), 'theory: chance of a major outbreak') +
        stat(finals.length ? fmtPct(med) : '–', 'median final size when it took off') + stat(fmtPct(det.ever / N), 'deterministic final size');
      const series = runs.map((r, k) => ({ name: '', cls: 's2', thin: true, pts: r.daily.map((v, d) => ({ x: d, y: 100 * v / N })) }));
      series.push({ name: 'Deterministic model', cls: 'kept', dash: true, pts: det.I.map((v, d) => ({ x: d, y: 100 * v / N })) });
      const ymax = Math.max(0.5, ...series.map((s) => Math.max(...s.pts.map((q) => q.y)))) * 1.1;
      chart = lineChart({
        label: 'Infectious people in each stochastic run, by day', W: W, endLabels: false, legend: false,
        x: { min: 0, max: p.days, ticks: ticks, title: 'Day' }, y: { ticks: niceTicks(0, ymax, 5), fmt: (v) => v + '%', title: '% infectious' },
        series: series, bands: p.dist > 0 && p.d1 > p.d0 ? [{ x0: p.d0, x1: p.d1, label: 'contacts cut ' + p.dist + '%' }] : [],
        caption: 'Thin lines: the ' + runs.length + ' chance runs. Dashed line: the deterministic model with the same settings.',
      });
      notes = '<p class="sim-note">Final sizes of the runs (% ever infected): ' + runs.map((r) => (100 * r.ever / N).toFixed(1)).join(', ') + '.</p>';
      tableRows = runs.map((r, k) => ['Run ' + (k + 1), fmtInt(r.ever), fmtPct(r.ever / N), r.ever > thr ? 'took off' : 'died out early']);
    }
    const head = p.mode === 'det' ? ['Day', 'Susceptible'].concat(p.model === 'SEIR' ? ['Exposed'] : []).concat(['Infectious', 'Recovered']) : ['Run', 'Ever infected', 'Share', 'Outcome'];
    return { tiles, chart, notes, tableHtml: table(head, tableRows), det };
  }

  const HELP = ['## The models', '',
    'In the **SIR** model everyone is susceptible, infectious or recovered (immune). Each infectious person infects others at rate $\\beta$ times the share of people still susceptible, and stops being infectious at rate $\\gamma = 1/D$, where $D$ is the mean infectious period, so $R_0 = \\beta / \\gamma$. The **SEIR** model adds an exposed state: infected but not yet infectious, for a mean latent period $L$. Vaccination before the outbreak moves coverage × effectiveness of the population straight to immune. Distancing multiplies $\\beta$ by (1 − the cut) between the two days you choose.', '',
    'A **deterministic** run follows the average course: the same settings always give the same curve, solved day by day with the Runge-Kutta method. A **stochastic** run follows individual infections and recoveries at random (Gillespie\'s method), so small outbreaks can die out by chance; each set of runs uses a fixed seed, and *New chance runs* draws new ones.', '',
    'Real epidemics differ from these models: people mix unevenly, behavior changes, immunity wanes, and $R_0$ is estimated with error. Your settings stay in this browser.'].join('\n');
  App.route(/^sim(?:-([a-z]+))?$/, (m) => {
    let p = load();
    const preset = m && m[1] && PRESETS[m[1]] ? PRESETS[m[1]] : null;
    if (preset) { p = clean(Object.assign({}, BASE, preset.set, { seed: p.seed })); save(p); }
    const presetLinks = Object.keys(PRESETS).map((k) => '<a class="btn btn-sm' + (preset === PRESETS[k] ? ' btn-primary' : '') + '" href="#sim-' + k + '">' + esc(PRESETS[k].name) + '</a>').join('');
    App.mount('<div class="wrap"><div class="section"><span class="eyebrow">Outbreak simulator</span><h1 class="lesson-title">' + (preset ? esc(preset.title) : 'Run an epidemic') + '</h1>' +
      '<p class="lesson-summary">Change the settings and the model reruns. Every outbreak here is invented: these are textbook models that show how transmission works, not forecasts of any real disease.</p>' +
      '<div class="row sim-presets" aria-label="Presets"><span class="faint">Presets:</span>' + presetLinks + '</div></div>' +
      (preset ? '<div class="panel sim-look"><span class="eyebrow">What to look for</span><ul>' + preset.look.map((t) => '<li>' + App.mdi(t) + '</li>').join('') + '</ul></div>' : '') +
      '<div class="panel sim-panel">' + controls(p) + '</div>' +
      '<div class="sim-out" id="sim-out"></div>' +
      '<div class="prose sim-help">' + App.md(HELP) + '</div>' +
      '</div>');
    setForm(p);
    let timer = null;
    const render = () => {
      p = readForm(p); save(p);
      $('#sim-form').classList.toggle('is-seir', p.model === 'SEIR');
      $('#sim-form').classList.toggle('is-sto', p.mode === 'sto');
      const show = $('#sim-show') ? $('#sim-show').value : 'all';
      const r = results(p);
      $('#sim-out').innerHTML =
        '<div class="stats sim-stats' + (p.mode === 'sto' ? ' n8' : '') + '">' + r.tiles + '</div>' +
        (p.mode === 'det' ? '<div class="row sim-tools"><label class="sim-inline">Show <select id="sim-show"><option value="all">all states</option><option value="i">infectious only</option></select></label>' +
          '<button type="button" class="btn btn-sm" id="sim-keep">Keep this run to compare</button>' + (kept ? '<button type="button" class="btn btn-sm btn-quiet" id="sim-unkeep">Clear the kept run</button>' : '') +
          '<span class="spacer"></span><button type="button" class="btn btn-sm" id="sim-copy">Copy as Python</button><button type="button" class="btn btn-sm" id="sim-pad">Open in Python</button></div>' : '') +
        r.chart + r.notes + (kept && p.mode === 'det' ? '<p class="sim-note">Kept run: ' + esc(kept.label) + '.</p>' : '') +
        '<details class="sim-table"><summary>Show the numbers as a table</summary>' + r.tableHtml + '</details>';
      if ($('#sim-show')) $('#sim-show').value = show;
      wireTips($('#sim-out'));
      const on = (id, f) => { const el = $(id); if (el) el.addEventListener('click', f); };
      if ($('#sim-show')) $('#sim-show').addEventListener('change', render);
      on('#sim-keep', () => { kept = { label: p.model + ', R0 ' + p.R0 + ', infectious period ' + p.D + ' days' + (p.model === 'SEIR' ? ', latent ' + p.L : '') + (p.cov ? ', coverage ' + p.cov + '% × ' + p.ve + '%' : '') + (p.dist ? ', contacts cut ' + p.dist + '% on days ' + p.d0 + '–' + p.d1 : ''), I: r.det.I.slice(), N: p.N }; render(); });
      on('#sim-unkeep', () => { kept = null; render(); });
      on('#sim-copy', (e) => copyText(python(p), e.currentTarget));
      on('#sim-pad', () => App.openInPad(python(p)));
    };
    $('#sim-form').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(render, 250); });
    $('#sim-form').addEventListener('change', () => { clearTimeout(timer); render(); });
    $('#sim-reseed').addEventListener('click', () => { p.seed += 1; save(p); render(); });
    let lastW = chartWidth($('#sim-out'));
    const onResize = () => { if (!document.body.contains($('#sim-out'))) { window.removeEventListener('resize', onResize); return; } const w = chartWidth($('#sim-out')); if (w !== lastW) { lastW = w; clearTimeout(timer); timer = setTimeout(render, 200); } };
    window.addEventListener('resize', onResize);
    render();
  }, 'sim');

  App.Sim = { deterministic, stochasticRun, python, clean, PRESETS };
})();
