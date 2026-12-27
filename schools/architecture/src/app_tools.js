/* Architecture Learning Foundation — the structures and building science tools (#tools, #tools-beam, #tools-column,
   #tools-wall, #tools-heat, #tools-sun, #tools-light). Every value is computed here with the formulas of the site's
   Python module (building), and "Copy as Python" gives code that reproduces it. Only the learner's inputs are stored,
   in this browser. */
(function () {
  'use strict';
  const App = window.ToEApp;
  const { esc, $ } = App;
  const Vz = App.Viz;
  const DR = window.ToEDraw;

  // ---------- formatting ----------
  const num = (v, d) => (isFinite(v) ? (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–');
  const tnum = (v, d) => { if (!isFinite(v)) return '?'; const t = Math.abs(v).toFixed(d).split('.'); return (v < 0 ? '-' : '') + t[0].replace(/\B(?=(\d{3})+(?!\d))/g, '{,}') + (t[1] ? '.' + t[1] : ''); };
  const pyf = (v) => { if (!isFinite(v)) return 'None'; return String(Math.round(v * 1e10) / 1e10); };
  const pys = (s) => JSON.stringify(String(s));
  const stat = (n, t) => '<div class="stat"><div class="n">' + n + '</div><div class="t">' + t + '</div></div>';
  const tex = (s) => App.mdi('$' + s + '$');
  const ticksFor = (lo, hi, W, k) => Vz.niceTicks(lo, hi, W < 600 ? 4 : (k || 6)).filter((v) => v >= lo - 1e-9 && v <= hi + 1e-9).map((v) => ({ v: v, label: String(v) }));
  const yTicks = (lo, hi, W) => { if (!(hi > lo)) { hi = lo + 1; lo -= 1; } return Vz.niceTicks(lo, hi, W < 600 ? 4 : 5); };
  const round = (v, d) => Math.round(v * Math.pow(10, d)) / Math.pow(10, d);

  // ---------- stored inputs ----------
  const KEY = 'archlf-tools-v1';
  function loadAll() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && typeof s === 'object' ? s : {}; } catch (e) { return {}; } }
  function saveOne(name, p) { try { const all = loadAll(); all[name] = p; localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { /* storage unavailable */ } }

  // ---------- the generic page ----------
  const fld = (id, label, attrs, help) => '<label class="sim-f"><span>' + label + '</span><input id="t-' + id + '" ' + attrs + '>' + (help ? '<small>' + help + '</small>' : '') + '</label>';
  // the number pad that a phone shows for inputmode="decimal" has no minus key, so only a field that cannot be negative asks for it
  const numType = (attrs) => 'type="number" ' + (/min="[\d.]/.test(attrs || '') ? 'inputmode="decimal" ' : '');
  const nfld = (id, label, attrs, help) => fld(id, label, numType(attrs) + attrs, help);
  const tfld = (id, label, attrs, help) => fld(id, label, 'type="text" autocomplete="off" spellcheck="false" ' + attrs, help);
  const area = (id, label, rows, help) => '<label class="sim-f sim-wide"><span>' + label + '</span><textarea id="t-' + id + '" rows="' + rows + '" spellcheck="false" autocomplete="off"></textarea>' + (help ? '<small>' + help + '</small>' : '') + '</label>';
  const sel = (id, label, opts, help) => '<label class="sim-f"><span>' + label + '</span><select id="t-' + id + '">' + opts.map((o) => '<option value="' + o[0] + '">' + esc(o[1]) + '</option>').join('') + '</select>' + (help ? '<small>' + help + '</small>' : '') + '</label>';

  function page(o) {
    // o: { name, title, summary, form, help, defaults, fields: [ids], numeric: [ids], compute(p) -> { html, python, after } }
    let p = Object.assign({}, o.defaults, loadAll()[o.name] || {});
    App.mount('<div class="wrap"><div class="section"><span class="eyebrow"><a href="#tools">Structures and building science tools</a></span><h1 class="lesson-title">' + esc(o.title) + '</h1>' +
      '<p class="lesson-summary">' + o.summary + '</p></div>' +
      '<div class="panel sim-panel"><form class="sim-form" id="t-form" autocomplete="off" onsubmit="return false">' + o.form + '</form></div>' +
      '<div class="sim-out" id="t-out"></div>' +
      '<div class="prose sim-help">' + App.md(o.help) + '</div></div>');
    o.fields.forEach((k) => { const el = $('#t-' + k); if (el) el.value = p[k] == null ? '' : p[k]; });
    let timer = null;
    const read = () => {
      const q = Object.assign({}, p);
      o.fields.forEach((k) => { const el = $('#t-' + k); if (!el) return; q[k] = o.numeric.indexOf(k) >= 0 ? (el.value === '' ? '' : Number(el.value)) : el.value; });
      return q;
    };
    const render = () => {
      p = read(); saveOne(o.name, p);
      let r;
      try { r = o.compute(p, Vz.chartWidth($('#t-out'))); } catch (e) { r = { html: '<p class="sim-note">' + esc(e.message || String(e)) + '</p>', python: null }; }
      $('#t-out').innerHTML = r.html + (r.python ? '<div class="row sim-tools"><span class="spacer"></span><button type="button" class="btn btn-sm" id="t-copy">Copy as Python</button><button type="button" class="btn btn-sm" id="t-pad">Open in Python</button></div>' : '');
      Vz.wireTips($('#t-out'));
      const on = (id, f) => { const el = $(id); if (el) el.addEventListener('click', f); };
      on('#t-copy', (e) => Vz.copyText(r.python, e.currentTarget));
      on('#t-pad', () => App.openInPad(r.python));
      if (o.after) o.after(p);
    };
    $('#t-form').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(render, 250); });
    $('#t-form').addEventListener('change', () => { clearTimeout(timer); render(); });
    let lastW = Vz.chartWidth($('#t-out'));
    const onResize = () => { if (!document.body.contains($('#t-out'))) { window.removeEventListener('resize', onResize); return; } const w = Vz.chartWidth($('#t-out')); if (w !== lastW) { lastW = w; clearTimeout(timer); timer = setTimeout(render, 200); } };
    window.addEventListener('resize', onResize);
    render();
  }
  const need = (v, what, lo, hi) => {
    if (v === '' || !isFinite(v)) throw new Error('Enter ' + what + '.');
    if (lo != null && !(v >= lo)) throw new Error(what.charAt(0).toUpperCase() + what.slice(1) + ' must be at least ' + lo + '.');
    if (hi != null && !(v <= hi)) throw new Error(what.charAt(0).toUpperCase() + what.slice(1) + ' must be at most ' + hi + '.');
    return Number(v);
  };
  const opt = (v, d) => (v === '' || !isFinite(v) ? d : Number(v));
  const table = (head, rows) => Vz.table(head, rows);
  const chart = (o) => Vz.lineChart(o);

  // =====================================================================================================================
  // the same beam method as building.Beam: statics, then the exact piecewise double integration of M/EI
  // =====================================================================================================================
  function Beam(L, loads, supports) {
    const F = loads.reduce((s, l) => s + (l[0] === 'P' ? l[2] : l[0] === 'w' ? l[3] * (l[2] - l[1]) : 0), 0);
    const M0 = loads.reduce((s, l) => s + (l[0] === 'P' ? l[2] * l[1] : l[0] === 'w' ? l[3] * (l[2] - l[1]) * (l[1] + l[2]) / 2 : l[2]), 0);
    let reactions, pts, fixed = 0;
    if (supports === 'cantilever') { reactions = { R: F, M: M0 }; pts = [[0, F]]; fixed = M0; }
    else if (supports === 'cantilever-right') { reactions = { R: F, M: F * L - M0 }; pts = [[L, F]]; }
    else {
      const a = supports[0], b = supports[1];
      if (!(a >= 0 && a < b && b <= L)) throw new Error('The supports must lie on the beam, the first before the second.');
      const RB = (M0 - F * a) / (b - a);
      reactions = { A: F - RB, B: RB }; pts = [[a, F - RB], [b, RB]];
    }
    const V = (x, left) => {
      const inc = left ? (q) => q < x : (q) => q <= x;
      let v = 0;
      pts.forEach((r) => { if (inc(r[0])) v += r[1]; });
      loads.forEach((l) => {
        if (l[0] === 'P' && inc(l[1])) v -= l[2];
        else if (l[0] === 'w' && x > l[1]) v -= l[3] * (Math.min(x, l[2]) - l[1]);
      });
      return v;
    };
    const M = (x, right) => {
      let m = 0;
      pts.forEach((r) => { if (r[0] < x) m += r[1] * (x - r[0]); });
      loads.forEach((l) => {
        if (l[0] === 'P' && l[1] < x) m -= l[2] * (x - l[1]);
        else if (l[0] === 'w' && x > l[1]) { const e = Math.min(x, l[2]); m -= l[3] * (e - l[1]) * (x - (l[1] + e) / 2); }
        else if (l[0] === 'M' && (l[1] < x || (right && l[1] === x))) m += l[2];
      });
      if (supports === 'cantilever' && (x > 0 || right)) m -= fixed;
      return m;
    };
    let crit = [0, L];
    loads.forEach((l) => { crit.push(l[1]); if (l[0] === 'w') crit.push(l[2]); });
    pts.forEach((r) => crit.push(r[0]));
    crit = Array.from(new Set(crit.map(Number))).sort((a, b) => a - b);
    const all = crit.slice();
    for (let i = 0; i < crit.length - 1; i++) {
      const a = crit[i], b = crit[i + 1], va = V(a), vb = V(b, true);
      if (va * vb < 0) all.push(a + (b - a) * va / (va - vb));
    }
    all.sort((a, b) => a - b);
    const maxM = Math.max(...all.map((x) => Math.max(M(x), M(x, true))));
    const minM = Math.min(...all.map((x) => Math.min(M(x), M(x, true))));
    const atM = all.reduce((best, x) => (Math.max(Math.abs(M(x)), Math.abs(M(x, true))) > Math.max(Math.abs(M(best)), Math.abs(M(best, true))) ? x : best), all[0]);
    const maxV = Math.max(...all.map((x) => Math.max(Math.abs(V(x)), Math.abs(V(x, true)))));
    let cache = null;
    const step = (a, b, tha, ya, EI) => {
      const h = b - a;
      if (h <= 0) return [tha, ya];
      const ma = M(a, true), mb = M(b);
      const thb = tha + h / 6 * (ma + 4 * M(a + h / 2) + mb) / EI;
      return [thb, ya + h / 2 * (tha + thb) + h * h / 12 * (ma - mb) / EI];
    };
    const setup = (EI) => {
      if (cache && cache.EI === EI) return cache;
      const th = [0], y = [0];
      for (let i = 0; i < all.length - 1; i++) { const r = step(all[i], all[i + 1], th[i], y[i], EI); th.push(r[0]); y.push(r[1]); }
      cache = { EI: EI, th: th, y: y };
      const raw = (x) => { let i = 0; for (let k = 0; k < all.length; k++) if (all[k] <= x) i = k; return step(all[i], x, cache.th[i], cache.y[i], EI)[1]; };
      let C1, C2;
      if (supports === 'cantilever') { C1 = 0; C2 = 0; }
      else if (supports === 'cantilever-right') { C1 = -th[th.length - 1]; C2 = -(y[y.length - 1] + C1 * L); }
      else { const a = supports[0], b = supports[1], ya = raw(a), yb = raw(b); C1 = -(yb - ya) / (b - a); C2 = -ya - C1 * a; }
      cache.raw = raw; cache.C1 = C1; cache.C2 = C2;
      return cache;
    };
    const defl = (x, EI) => { const c = setup(EI); return -(c.raw(x) + c.C1 * x + c.C2); };
    const maxDefl = (EI) => {
      const f = (x) => defl(x, EI), n = 400;
      const xs = []; for (let i = 0; i <= n; i++) xs.push(L * i / n);
      all.forEach((x) => xs.push(x));
      let best = xs[0]; xs.forEach((x) => { if (f(x) > f(best)) best = x; });
      let a = Math.max(0, best - L / n), b = Math.min(L, best + L / n);
      const g = (Math.sqrt(5) - 1) / 2;
      for (let k = 0; k < 80; k++) { const c = b - g * (b - a), d = a + g * (b - a); if (f(c) > f(d)) b = d; else a = c; }
      const mid = (a + b) / 2;
      return f(mid) > f(best) ? { v: f(mid), x: mid } : { v: f(best), x: best };
    };
    return { L, loads, supports, reactions, V, M, crit: all, maxM, minM, atM, maxV, defl, maxDefl, total: F };
  }

  function parsePoints(s) {
    const out = [];
    String(s || '').split(/[;\n]+/).map((t) => t.trim()).filter(Boolean).forEach((t) => {
      const m = /^(-?[\d.]+)\s*(?:@|at)\s*(-?[\d.]+)$/i.exec(t);
      if (!m) throw new Error('Write point loads as P @ x (kips at feet from the left end), separated by semicolons: "6 @ 10; 4 @ 15". "' + t + '" is not in that form.');
      out.push(['P', Number(m[2]), Number(m[1])]);
    });
    return out;
  }
  function parsePartials(s) {
    const out = [];
    String(s || '').split(/[;\n]+/).map((t) => t.trim()).filter(Boolean).forEach((t) => {
      const m = /^(-?[\d.]+)\s*from\s*(-?[\d.]+)\s*to\s*(-?[\d.]+)$/i.exec(t);
      if (!m) throw new Error('Write partial uniform loads as w from x1 to x2 (kips per foot, feet from the left end): "1.2 from 0 to 8". "' + t + '" is not in that form.');
      out.push(['w', Number(m[2]), Number(m[3]), Number(m[1])]);
    });
    return out;
  }

  // ---------- 1. beams ----------
  const BEAM = {
    name: 'beam', title: 'Beams',
    summary: 'A simple span, a beam with overhangs or a cantilever, with uniform and point loads: the reactions by statics, the shear and bending moment diagrams, the largest moment and shear, and the deflection from the modulus of elasticity and the moment of inertia.',
    defaults: { kind: 'simple', L: 20, a: 0, b: 20, w: 1.5, pts: '6 @ 10', parts: '', E: 29000, I: 500, bw: '', dd: '', lim: 360 },
    fields: ['kind', 'L', 'a', 'b', 'w', 'pts', 'parts', 'E', 'I', 'bw', 'dd', 'lim'],
    numeric: ['L', 'a', 'b', 'w', 'E', 'I', 'bw', 'dd', 'lim'],
    form: '<div class="sim-row">' + sel('kind', 'Supports', [['simple', 'simple span: pin and roller at the ends'], ['overhang', 'pin and roller anywhere (overhangs)'], ['cantilever', 'cantilever: fixed at the left end']]) +
      nfld('L', 'Length L (ft)', 'step="any" min="0.1"') + nfld('a', 'Pin at (ft)', 'step="any" min="0"', 'overhangs only') + nfld('b', 'Roller at (ft)', 'step="any" min="0"', 'overhangs only') + '</div>' +
      '<div class="sim-row">' + nfld('w', 'Uniform load w (kips/ft)', 'step="any"', 'over the whole length; 0 for none') +
      tfld('pts', 'Point loads (kips @ ft)', '', 'for example 6 @ 10; 4 @ 15') + tfld('parts', 'Partial uniform loads', '', 'for example 1.2 from 0 to 8') + '</div>' +
      '<div class="sim-row">' + nfld('E', 'E (ksi)', 'step="any" min="1"', 'steel 29,000') + nfld('I', 'I (in⁴)', 'step="any" min="0"', 'or give a rectangle') +
      nfld('bw', 'Rectangle width b (in)', 'step="any" min="0"') + nfld('dd', 'Rectangle depth d (in)', 'step="any" min="0"') + nfld('lim', 'Deflection limit L/…', 'step="any" min="1"') + '</div>',
    help: ['## How the tool works', '',
      'Loads act downward and lengths are measured from the left end. The reactions come from statics: the sum of vertical forces and the sum of moments about a support are zero. The shear just right of a point is the reactions to its left minus the loads to its left, and the bending moment is the moment of the forces to its left; a moment that bends the beam into a smile (sagging) is positive. The largest moment occurs where the shear passes through zero or under a point load, or over a support of an overhang.', '',
      'For a simple span with a uniform load $w$, the reactions are $wL/2$, the largest moment is $wL^2/8$ at midspan and the largest deflection is $\\Delta = 5wL^4/(384EI)$. The tool integrates $M/EI$ exactly between the points where the loading changes, so it handles any combination of loads; for deflection it works in kips and inches, so $w$ becomes $w/12$ kips per inch and $L$ becomes $12L$ inches. The bending stress is $f_b = M/S$ with $M$ in kip-inches.'].join('\n'),
    after(p) { ['a', 'b'].forEach((k) => { const el = $('#t-' + k); if (el) el.disabled = p.kind !== 'overhang'; }); },
    compute(p, W) {
      const L = need(p.L, 'the length', 0.1, 1e4);
      let sup;
      if (p.kind === 'cantilever') sup = 'cantilever';
      else if (p.kind === 'overhang') sup = [need(p.a, 'the pin position', 0, L), need(p.b, 'the roller position', 0, L)];
      else sup = [0, L];
      const loads = [];
      const w = opt(p.w, 0);
      if (w) loads.push(['w', 0, L, w]);
      parsePoints(p.pts).forEach((l) => { if (!(l[1] >= 0 && l[1] <= L)) throw new Error('A point load at ' + l[1] + ' ft is off the beam.'); loads.push(l); });
      parsePartials(p.parts).forEach((l) => { if (!(l[1] >= 0 && l[1] < l[2] && l[2] <= L)) throw new Error('A partial load from ' + l[1] + ' to ' + l[2] + ' ft is off the beam or runs backward.'); loads.push(l); });
      if (!loads.length) throw new Error('Add a load: a uniform load, a point load or a partial uniform load.');
      const B = Beam(L, loads, sup);
      // section
      let I = opt(p.I, NaN), S = NaN;
      const bw = opt(p.bw, NaN), dd = opt(p.dd, NaN);
      if (bw > 0 && dd > 0) { I = bw * Math.pow(dd, 3) / 12; S = bw * dd * dd / 6; }
      const E = opt(p.E, NaN), lim = opt(p.lim, 360);
      const loadsIn = loads.map((l) => (l[0] === 'w' ? ['w', l[1] * 12, l[2] * 12, l[3] / 12] : ['P', l[1] * 12, l[2]]));
      const supIn = sup === 'cantilever' ? 'cantilever' : [sup[0] * 12, sup[1] * 12];
      let dmax = null;
      if (E > 0 && I > 0) dmax = Beam(L * 12, loadsIn, supIn).maxDefl(E * I);
      const R = B.reactions;
      let tiles = (sup === 'cantilever' ? stat(num(R.R, 2) + ' k', 'reaction at the fixed end') + stat(num(R.M, 2) + ' k-ft', 'fixed-end moment') :
        stat(num(R.A, 2) + ' k', 'reaction at the pin (' + num(sup[0], 2) + ' ft)') + stat(num(R.B, 2) + ' k', 'reaction at the roller (' + num(sup[1], 2) + ' ft)')) +
        stat(num(B.maxM, 2) + ' k-ft', 'largest sagging moment') + stat(num(B.minM, 2) + ' k-ft', 'most negative (hogging) moment') + stat(num(B.maxV, 2) + ' k', 'largest shear');
      if (dmax) tiles += stat(num(dmax.v, 3) + ' in', 'largest downward deflection, at ' + num(dmax.x / 12, 2) + ' ft') + stat('L/' + num(L * 12 / dmax.v, 0), 'span over deflection (limit L/' + num(lim, 0) + ': ' + (L * 12 / dmax.v >= lim ? 'meets it' : 'does not meet it') + ')');
      const Mabs = Math.max(Math.abs(B.maxM), Math.abs(B.minM));
      if (S > 0) tiles += stat(num(Mabs * 12 / S, 3) + ' ksi', 'bending stress M/S (S = ' + num(S, 1) + ' in³)');
      // the beam drawn
      const X = (x) => 40 + 520 * x / L, sh = [];
      sh.push({ k: 'line', x1: X(0), y1: 100, x2: X(L), y2: 100, weight: 4 });
      if (sup === 'cantilever') sh.push({ k: 'rect', x: 22, y: 70, w: 18, h: 60, fill: 'concrete' });
      else {
        sh.push({ k: 'poly', pts: [[X(sup[0]), 102], [X(sup[0]) - 11, 122], [X(sup[0]) + 11, 122]], fill: 'white' });
        sh.push({ k: 'line', x1: X(sup[0]) - 16, y1: 122, x2: X(sup[0]) + 16, y2: 122, weight: 1 });
        sh.push({ k: 'poly', pts: [[X(sup[1]), 102], [X(sup[1]) - 11, 118], [X(sup[1]) + 11, 118]], fill: 'white' });
        sh.push({ k: 'circle', cx: X(sup[1]) - 6, cy: 122, r: 3.5, fill: 'white' }, { k: 'circle', cx: X(sup[1]) + 6, cy: 122, r: 3.5, fill: 'white' });
        sh.push({ k: 'line', x1: X(sup[1]) - 16, y1: 127, x2: X(sup[1]) + 16, y2: 127, weight: 1 });
        sh.push({ k: 'text', x: X(sup[0]), y: 140, text: 'A', anchor: 'middle' }, { k: 'text', x: X(sup[1]), y: 140, text: 'B', anchor: 'middle' });
      }
      loads.filter((l) => l[0] === 'w').forEach((l, i) => {
        const y0 = 62 - 10 * (i % 3), n = Math.max(2, Math.round((X(l[2]) - X(l[1])) / 34));
        sh.push({ k: 'line', x1: X(l[1]), y1: y0, x2: X(l[2]), y2: y0, weight: 1 });
        for (let k = 0; k <= n; k++) { const x = X(l[1]) + (X(l[2]) - X(l[1])) * k / n; sh.push({ k: 'arrow', x1: x, y1: y0, x2: x, y2: 97 }); }
        sh.push({ k: 'text', x: X(l[1]), y: y0 - 9, text: num(l[3], 2) + ' k/ft' });
      });
      loads.filter((l) => l[0] === 'P').forEach((l) => {
        sh.push({ k: 'arrow', x1: X(l[1]), y1: 14, x2: X(l[1]), y2: 97, weight: 2 });
        sh.push({ k: 'text', x: X(l[1]) + 5, y: 18, text: num(l[2], 2) + ' k' });
      });
      sh.push({ k: 'dim', x1: X(0), y1: 165, x2: X(L), y2: 165, text: num(L, 2) + ' ft', off: 0 });
      const fig = DR.figure({ w: 600, h: 185, title: 'The beam and its loads (not to scale)', shapes: sh });
      // shear and moment diagrams
      const vp = [], mp = [], samples = [];
      for (let i = 0; i <= 240; i++) samples.push(L * i / 240);
      const xs = Array.from(new Set(samples.concat(B.crit))).sort((a, b) => a - b);
      xs.forEach((x) => {
        vp.push({ x: x, y: B.V(x, true) }); vp.push({ x: x, y: B.V(x) });
        mp.push({ x: x, y: B.M(x) }); mp.push({ x: x, y: B.M(x, true) });
      });
      vp[0].y = 0; vp.push({ x: L, y: 0 });
      const vlo = Math.min(0, ...vp.map((q) => q.y)), vhi = Math.max(0, ...vp.map((q) => q.y));
      const mlo = Math.min(0, ...mp.map((q) => q.y)), mhi = Math.max(0, ...mp.map((q) => q.y));
      const xt = ticksFor(0, L, W);
      const vChart = chart({ W: W, label: 'Shear diagram', x: { min: 0, max: L, ticks: xt, title: 'Distance from the left end (ft)' }, y: { ticks: yTicks(vlo, vhi, W), fmt: (v) => num(v, 0), title: 'Shear V (kips)' },
        series: [{ name: 'Shear', cls: 's1', pts: vp }], refs: [{ y: 0, label: '' }], hits: B.crit.map((x) => ({ x: x, tip: 'x = ' + num(x, 2) + ' ft: V = ' + num(B.V(x, true), 2) + ' to ' + num(B.V(x), 2) + ' kips' })) });
      const mChart = chart({ W: W, label: 'Bending moment diagram', x: { min: 0, max: L, ticks: xt, title: 'Distance from the left end (ft)' }, y: { ticks: yTicks(mlo, mhi, W), fmt: (v) => num(v, 0), title: 'Moment M (kip-ft)' },
        series: [{ name: 'Moment', cls: 's2', pts: mp }], refs: [{ y: 0, label: '' }], hits: B.crit.map((x) => ({ x: x, tip: 'x = ' + num(x, 2) + ' ft: M = ' + num(B.M(x), 2) + ' kip-ft' })) });
      let dChart = '';
      if (dmax) {
        const BI = Beam(L * 12, loadsIn, supIn), dp = samples.map((x) => ({ x: x, y: -BI.defl(x * 12, E * I) }));
        const dlo = Math.min(0, ...dp.map((q) => q.y)), dhi = Math.max(0, ...dp.map((q) => q.y));
        dChart = chart({ W: W, label: 'Deflected shape', x: { min: 0, max: L, ticks: xt, title: 'Distance from the left end (ft)' }, y: { ticks: yTicks(dlo, dhi, W), fmt: (v) => num(v, 2), title: 'Deflection (in, up positive)' },
          series: [{ name: 'Deflected shape', cls: 's3', pts: dp }], refs: [{ y: 0, label: '' }] });
      }
      const rows = B.crit.map((x) => [num(x, 3) + ' ft', num(B.V(x, true), 3) + ' / ' + num(B.V(x), 3), num(B.M(x), 3) + (Math.abs(B.M(x) - B.M(x, true)) > 1e-9 ? ' / ' + num(B.M(x, true), 3) : '')]);
      const eq = sup !== 'cantilever' ? tex('R_B = \\frac{\\sum F_i x_i - F\\,a}{b - a} = ' + tnum(R.B, 3) + '\\text{ k}, \\quad R_A = F - R_B = ' + tnum(B.total, 3) + ' - ' + tnum(R.B, 3) + ' = ' + tnum(R.A, 3) + '\\text{ k}') :
        tex('R = F = ' + tnum(R.R, 3) + '\\text{ k}, \\quad M_{fixed} = \\sum F_i x_i = ' + tnum(R.M, 3) + '\\text{ k-ft}');
      const fmtL = (l) => (l[0] === 'w' ? "('w', " + pyf(l[1]) + ', ' + pyf(l[2]) + ', ' + pyf(l[3]) + ')' : "('P', " + pyf(l[1]) + ', ' + pyf(l[2]) + ')');
      const supPy = sup === 'cantilever' ? "'cantilever'" : '(' + pyf(sup[0]) + ', ' + pyf(sup[1]) + ')';
      const supInPy = sup === 'cantilever' ? "'cantilever'" : '(' + pyf(supIn[0]) + ', ' + pyf(supIn[1]) + ')';
      const py = ['# Reproduce the beam tool (kips and feet; deflection in kips and inches)', 'import building as bld', '',
        'L = ' + pyf(L) + '                                  # length (ft)', 'loads = [' + loads.map(fmtL).join(', ') + ']   # kips, kips/ft; x in ft',
        'b = bld.beam(L, loads, ' + supPy + ')',
        'print("reactions (kips):", {k: round(v, 3) for k, v in b.reactions.items()})',
        'print("largest sagging moment (kip-ft):", round(b.max_moment(), 3))',
        'print("most negative moment (kip-ft):", round(b.min_moment(), 3))',
        'print("largest shear (kips):", round(b.max_shear(), 3))'];
      if (dmax) py.push('', '# the same beam in kips and inches for the deflection', 'E, I = ' + pyf(E) + ', ' + pyf(I) + '                 # ksi, in^4',
        'loads_in = [' + loadsIn.map(fmtL).join(', ') + ']', 'bi = bld.beam(L * 12, loads_in, ' + supInPy + ')',
        'print("largest deflection (in):", round(bi.max_deflection(E, I), 4))');
      if (S > 0) py.push('', 'S = bld.rect_section(' + pyf(bw) + ', ' + pyf(dd) + ')["Sx"]   # in^3', 'M = max(abs(b.max_moment()), abs(b.min_moment()))', 'print("bending stress (ksi):", round(bld.bending_stress(M * 12, S), 3))');
      return {
        html: '<div class="stats sim-stats">' + tiles + '</div><p class="sim-eq">' + eq + '</p>' + fig + vChart + mChart + dChart +
          '<h2 class="sim-h">Shear and moment at the key points</h2>' + table(['x', 'Shear just left / right (kips)', 'Moment (kip-ft)'], rows),
        python: py.join('\n') + '\n',
      };
    },
  };

  // ---------- 2. columns ----------
  const KS = [['1', 'pinned at both ends (K = 1.0)'], ['0.5', 'fixed at both ends (K = 0.5)'], ['0.7', 'fixed and pinned (K = 0.7)'], ['2', 'fixed and free, a flagpole (K = 2.0)'], ['c', 'another K']];
  const COLUMN = {
    name: 'column', title: 'Columns',
    summary: 'Euler\'s buckling load for an axially loaded column: how the length, the end conditions, the stiffness of the material and the shape of the section decide when a slender column bows sideways.',
    defaults: { L: 12, kk: '1', K: 1, E: 1600, shape: 'rect', b: 5.5, d: 5.5, D: 6, Do: 6.625, Di: 6.065, I: '', A: '', P: 20 },
    fields: ['L', 'kk', 'K', 'E', 'shape', 'b', 'd', 'D', 'Do', 'Di', 'I', 'A', 'P'],
    numeric: ['L', 'K', 'E', 'b', 'd', 'D', 'Do', 'Di', 'I', 'A', 'P'],
    form: '<div class="sim-row">' + nfld('L', 'Unbraced length L (ft)', 'step="any" min="0.1"') + sel('kk', 'End conditions', KS) + nfld('K', 'K (another K)', 'step="any" min="0.1"') +
      nfld('E', 'E (ksi)', 'step="any" min="1"', 'steel 29,000; give wood and concrete values') + nfld('P', 'Axial load P (kips)', 'step="any" min="0"', 'optional') + '</div>' +
      '<div class="sim-row">' + sel('shape', 'Section', [['rect', 'solid rectangle'], ['round', 'solid round'], ['pipe', 'round tube (pipe)'], ['custom', 'I and A given']]) +
      nfld('b', 'b (in)', 'step="any" min="0"') + nfld('d', 'd (in)', 'step="any" min="0"') + nfld('D', 'Diameter (in)', 'step="any" min="0"') + '</div>' +
      '<div class="sim-row">' + nfld('Do', 'Tube outside diameter (in)', 'step="any" min="0"') + nfld('Di', 'Tube inside diameter (in)', 'step="any" min="0"') +
      nfld('I', 'I (in⁴), least axis', 'step="any" min="0"') + nfld('A', 'A (in²)', 'step="any" min="0"') + '</div>',
    help: ['## Euler buckling', '',
      'A slender column fails by buckling: it bows sideways at the load', '',
      '$$P_{cr} = \\frac{\\pi^2 E I}{(K L)^2},$$', '',
      'where $I$ is the moment of inertia about the axis it bends around (the weak axis, the smaller $I$), $L$ the unbraced length and $K$ the effective length factor of its end conditions (theoretical values: 1.0 pinned at both ends, 0.5 fixed at both ends, 0.7 fixed and pinned, 2.0 fixed and free; design codes recommend somewhat larger values for real connections). The slenderness ratio $KL/r$, with $r = \\sqrt{I/A}$, decides whether a column buckles elastically; stocky columns crush or yield first, and design codes use curves that join the two behaviors, so Euler\'s formula alone overstates the strength of stocky columns.'].join('\n'),
    after(p) { const k = $('#t-K'); if (k) k.disabled = p.kk !== 'c'; },
    compute(p, W) {
      const L = need(p.L, 'the length', 0.1, 1e4), K = p.kk === 'c' ? need(p.K, 'K', 0.1, 10) : Number(p.kk), E = need(p.E, 'the modulus E', 1);
      let I, A, label;
      if (p.shape === 'rect') { const b = need(p.b, 'the width b', 0.01), d = need(p.d, 'the depth d', 0.01); I = Math.min(b * d * d * d, d * b * b * b) / 12; A = b * d; label = num(b, 2) + ' × ' + num(d, 2) + ' in rectangle'; }
      else if (p.shape === 'round') { const D = need(p.D, 'the diameter', 0.01); I = Math.PI * Math.pow(D, 4) / 64; A = Math.PI * D * D / 4; label = num(D, 2) + ' in round'; }
      else if (p.shape === 'pipe') { const o = need(p.Do, 'the outside diameter', 0.01), i = need(p.Di, 'the inside diameter', 0); if (!(i < o)) throw new Error('The inside diameter must be smaller than the outside diameter.'); I = Math.PI * (Math.pow(o, 4) - Math.pow(i, 4)) / 64; A = Math.PI * (o * o - i * i) / 4; label = num(o, 3) + ' in tube'; }
      else { I = need(p.I, 'I', 1e-6); A = need(p.A, 'A', 1e-6); label = 'given section'; }
      const r = Math.sqrt(I / A), Pcr = Math.PI * Math.PI * E * I / Math.pow(K * L * 12, 2), KLr = K * L * 12 / r, P = opt(p.P, 0);
      let tiles = stat(num(Pcr, 1) + ' k', 'Euler buckling load P<sub>cr</sub>') + stat(num(Pcr / A, 2) + ' ksi', 'buckling stress P<sub>cr</sub>/A') + stat(num(KLr, 1), 'slenderness KL/r') +
        stat(num(I, 2) + ' in⁴', 'least moment of inertia') + stat(num(A, 2) + ' in²', 'area') + stat(num(r, 3) + ' in', 'radius of gyration r');
      if (P > 0) tiles += stat(num(Pcr / P, 2), 'P<sub>cr</sub> / P (' + (Pcr > P ? 'above' : 'below') + ' the load)');
      const eq = tex('P_{cr} = \\frac{\\pi^2 (' + tnum(E, 0) + ')(' + tnum(I, 3) + ')}{(' + tnum(K, 2) + ' \\times ' + tnum(L * 12, 1) + ')^2} = ' + tnum(Pcr, 2) + '\\text{ kips}');
      // Pcr against length
      const pts = [];
      for (let i = 1; i <= 60; i++) { const Lx = L * 2 * i / 60; pts.push({ x: Lx, y: Math.PI * Math.PI * E * I / Math.pow(K * Lx * 12, 2) }); }
      const top = Math.min(Pcr * 4, Math.max(...pts.map((q) => q.y)));
      const c = chart({ W: W, label: 'Buckling load against length', x: { min: 0, max: 2 * L, ticks: ticksFor(0, 2 * L, W), title: 'Unbraced length (ft)' },
        y: { ticks: yTicks(0, top, W), fmt: (v) => num(v, 0), title: 'Buckling load (kips)' },
        series: [{ name: 'P cr', cls: 's1', pts: pts.filter((q) => q.y <= top * 1.05) }, { name: 'This column', cls: 's2', noLine: true, markers: true, pts: [{ x: L, y: Pcr, tip: 'L = ' + num(L, 1) + ' ft: ' + num(Pcr, 1) + ' kips' }] }],
        refs: P > 0 ? [{ y: P, label: 'load P' }] : [] });
      // the column drawn with its buckled shape
      const sh = [{ k: 'line', x1: 100, y1: 20, x2: 100, y2: 240, weight: 1, dash: true }], bow = [];
      const ends = { '1': ['pin', 'pin'], '0.5': ['fix', 'fix'], '0.7': ['pin', 'fix'], '2': ['free', 'fix'] }[p.kk] || ['pin', 'pin'];
      for (let i = 0; i <= 40; i++) {
        const t = i / 40, y = 20 + 220 * t;
        let s;
        if (ends[0] === 'fix' && ends[1] === 'fix') s = 0.5 * (1 - Math.cos(2 * Math.PI * t));
        else if (ends[0] === 'free') s = 1 - Math.sin(Math.PI / 2 * t);
        else if (ends[1] === 'fix') { const u = 1 - t, k = 4.4934; s = -Math.sin(k * u) / k + Math.cos(k * u) + u - 1; }
        else s = Math.sin(Math.PI * t);
        bow.push([100 + 30 * s, y]);
      }
      const mx = Math.max(...bow.map((q) => Math.abs(q[0] - 100))) || 1;
      sh.push({ k: 'pline', pts: bow.map((q) => [100 + (q[0] - 100) * 30 / mx, q[1]]), weight: 3 });
      const endShape = (y, kind, top) => {
        if (kind === 'fix') sh.push({ k: 'rect', x: 70, y: top ? y - 14 : y, w: 60, h: 14, fill: 'concrete' });
        else if (kind === 'pin') sh.push({ k: 'circle', cx: 100, cy: y, r: 5, fill: 'white' });
      };
      endShape(20, ends[0], true); endShape(240, ends[1], false);
      sh.push({ k: 'arrow', x1: 100, y1: 0, x2: 100, y2: ends[0] === 'fix' ? 5 : 14, weight: 2 });
      sh.push({ k: 'text', x: 150, y: 130, text: 'K = ' + K + ', L = ' + num(L, 1) + ' ft' }, { k: 'text', x: 150, y: 150, text: label });
      const fig = DR.figure({ w: 300, h: 260, title: 'The column and its buckled shape (not to scale)', shapes: sh });
      const sec = p.shape === 'rect' ? 's = bld.rect_section(' + pyf(p.b) + ', ' + pyf(p.d) + ')\nI, A = min(s["Ix"], s["Iy"]), s["A"]' :
        p.shape === 'round' ? 's = bld.circle_section(' + pyf(p.D) + ')\nI, A = s["I"], s["A"]' :
          p.shape === 'pipe' ? 's = bld.pipe_section(' + pyf(p.Do) + ', ' + pyf(p.Di) + ')\nI, A = s["I"], s["A"]' : 'I, A = ' + pyf(I) + ', ' + pyf(A);
      const py = ['# Reproduce the column tool (kips and inches)', 'import math', 'import building as bld', '',
        'E, L, K = ' + pyf(E) + ', ' + pyf(L) + ' * 12, ' + pyf(K) + '   # ksi, inches, effective length factor', sec,
        'Pcr = bld.euler_load(E, I, L, K)', 'r = math.sqrt(I / A)',
        'print("Euler buckling load (kips):", round(Pcr, 2))', 'print("buckling stress (ksi):", round(Pcr / A, 3))', 'print("slenderness KL/r:", round(bld.slenderness(L, r, K), 2))'];
      return { html: '<div class="stats sim-stats">' + tiles + '</div><p class="sim-eq">' + eq + '</p><div class="sim-two">' + fig + c + '</div>', python: py.join('\n') + '\n' };
    },
  };

  // =====================================================================================================================
  // heat and moisture: the same formulas as building.py
  // =====================================================================================================================
  const fToC = (f) => (f - 32) * 5 / 9, cToF = (c) => c * 9 / 5 + 32;
  const satP = (tF) => { const c = fToC(tF); return 610.94 * Math.exp(17.625 * c / (c + 243.04)); };
  const dewPoint = (tF, rh) => { const c = fToC(tF), g = Math.log(rh / 100) + 17.625 * c / (243.04 + c); return cToF(243.04 * g / (17.625 - g)); };
  function parseLayers(s, perms) {
    const out = [];
    String(s || '').split('\n').map((t) => t.trim()).filter(Boolean).forEach((t, k) => {
      const parts = t.split(',').map((x) => x.trim());
      if (parts.length < 2 || !isFinite(Number(parts[1])) || parts[1] === '') throw new Error('Line ' + (k + 1) + ': write each layer as name, R-value' + (perms ? ', perms' : '') + ' ("' + t + '").');
      const R = Number(parts[1]);
      if (!(R >= 0)) throw new Error('Line ' + (k + 1) + ': an R-value cannot be negative.');
      let perm = 1e6;
      if (perms && parts.length > 2 && parts[2] !== '') { perm = Number(parts[2]); if (!(perm > 0)) throw new Error('Line ' + (k + 1) + ': a permeance must be a positive number of perms (leave it out for an air film or an air space).'); }
      out.push({ name: parts[0] || 'layer ' + (k + 1), R: R, perm: perm });
    });
    if (!out.length) throw new Error('List the layers, one per line, from inside to outside.');
    if (!(out.reduce((s, l) => s + l.R, 0) > 0)) throw new Error('The layers need a total R-value above zero.');
    return out;
  }
  function profile(layers, tin, tout) {
    const tot = layers.reduce((s, l) => s + l.R, 0), out = [tin];
    let t = tin;
    layers.forEach((l) => { t -= (tin - tout) * l.R / tot; out.push(t); });
    return out;
  }

  // ---------- 3. wall and roof assemblies ----------
  const WALL = {
    name: 'wall', title: 'Wall and roof assemblies',
    summary: 'Layers in series: the total R-value and the U-factor, the temperature at every face from the room to the outdoors, the dew point of the indoor air, and where condensation can begin by the dew point method and the Glaser method.',
    defaults: { layers: 'Inside air film, 0.68\nGypsum board 1/2 in., 0.45, 50\nBatts in 2x4 studs, 13, 100\nOSB sheathing 7/16 in., 0.62, 2\nOutside air film, 0.17', tin: 70, rhin: 35, tout: 10, rhout: 70 },
    fields: ['layers', 'tin', 'rhin', 'tout', 'rhout'], numeric: ['tin', 'rhin', 'tout', 'rhout'],
    form: '<div class="sim-row">' + area('layers', 'Layers from inside to outside: name, R-value, perms', 6, 'Include the air films. Leave out the perms of air films and air spaces (they are vapor-open).') + '</div>' +
      '<div class="sim-row">' + nfld('tin', 'Indoor temperature (°F)', 'step="any"') + nfld('rhin', 'Indoor relative humidity (%)', 'step="any" min="1" max="100"') +
      nfld('tout', 'Outdoor temperature (°F)', 'step="any"') + nfld('rhout', 'Outdoor relative humidity (%)', 'step="any" min="1" max="100"') + '</div>',
    help: ['## How the tool works', '',
      'Resistances in series add: $R_{total} = \\sum R$, and the U-factor is $U = 1/R_{total}$ in Btu/(h·ft²·°F). The same heat flows through every layer, so the temperature falls across each layer in proportion to its R-value: $\\Delta T = (T_i - T_o)\\,R/R_{total}$.', '',
      '**Dew point method.** The dew point of the indoor air (from the Magnus formula) is compared with the temperature of each face, going outward; the first face colder than the dew point is where vapor moving outward can first condense.', '',
      '**Glaser method.** The vapor pressure falls in a straight line through the vapor resistances ($1/\\text{perm}$ of each layer), from the indoor vapor pressure to the outdoor one. Wherever it exceeds the saturation pressure at that face\'s temperature, condensation is predicted. Both are steady-state screening methods: they leave out air leakage (often the larger moisture source), stored moisture, drying and solar heating.'].join('\n'),
    compute(p, W) {
      const L = parseLayers(p.layers, true), tin = need(p.tin, 'the indoor temperature', -60, 150), tout = need(p.tout, 'the outdoor temperature', -80, 150);
      const rhin = need(p.rhin, 'the indoor relative humidity', 1, 100), rhout = need(p.rhout, 'the outdoor relative humidity', 1, 100);
      const R = L.reduce((s, l) => s + l.R, 0), U = 1 / R, T = profile(L, tin, tout), dew = dewPoint(tin, rhin);
      const pin = rhin / 100 * satP(tin), pout = rhout / 100 * satP(tout), res = L.map((l) => 1 / l.perm), rtot = res.reduce((s, v) => s + v, 0);
      let acc = 0;
      const faces = T.map((t, i) => { if (i > 0) acc += res[i - 1]; const pv = pin - (pin - pout) * acc / rtot, ps = satP(t); return { name: i === 0 ? 'inside air' : L[i - 1].name, T: t, ps: ps, p: pv, cond: pv > ps + 1e-9 }; });
      const firstCold = T.findIndex((t, i) => i < L.length && t < dew);
      const firstGlaser = faces.findIndex((f) => f.cond);
      const tiles = stat(num(R, 2), 'total R-value (h·ft²·°F/Btu)') + stat(num(U, 4), 'U-factor, Btu/(h·ft²·°F)') + stat(num(U * 5.6783, 3), 'U-factor, W/(m²·K)') +
        stat(num(dew, 1) + '°F', 'dew point of the indoor air') + stat(num(pin, 0) + ' Pa', 'indoor vapor pressure') + stat(num(pout, 0) + ' Pa', 'outdoor vapor pressure');
      const finding = '<p class="sim-find">' + (firstCold >= 0 ? 'Dew point method: the first layer whose inside face is colder than the indoor dew point is <b>' + esc(L[firstCold].name) + '</b> (its inside face is at ' + num(T[firstCold], 1) + '°F).' :
        'Dew point method: no face inside the assembly is colder than the indoor dew point.') + ' ' +
        (firstGlaser >= 0 ? 'Glaser method: condensation is predicted first between <b>' + esc(L[firstGlaser - 1].name) + '</b> and <b>' + esc(firstGlaser < L.length ? L[firstGlaser].name : 'the outdoors') + '</b>, where the vapor pressure (' + num(faces[firstGlaser].p, 0) + ' Pa) exceeds the saturation pressure (' + num(faces[firstGlaser].ps, 0) + ' Pa).' :
          'Glaser method: the vapor pressure stays below the saturation pressure at every face, so no condensation is predicted by diffusion.') + '</p>';
      const eq = tex('U = \\frac{1}{' + L.map((l) => tnum(l.R, 2)).join(' + ') + '} = \\frac{1}{' + tnum(R, 2) + '} = ' + tnum(U, 4));
      let x = 0;
      const tp = T.map((t, i) => { const q = { x: x, y: t, tip: (i === 0 ? 'room air' : 'outside face of ' + L[i - 1].name) + ': ' + num(t, 1) + '°F' }; if (i < L.length) x += L[i].R; return q; });
      const lo = Math.min(tout, dew, ...T), hi = Math.max(tin, ...T);
      const c1 = chart({ W: W, label: 'Temperature through the assembly', x: { min: 0, max: R, ticks: ticksFor(0, R, W), title: 'Thermal resistance from the room (h·ft²·°F/Btu)' },
        y: { ticks: yTicks(lo, hi, W), fmt: (v) => num(v, 0), title: 'Temperature (°F)' },
        series: [{ name: 'Temperature', cls: 's1', markers: 'small', pts: tp }], refs: [{ y: dew, label: 'indoor dew point ' + num(dew, 1) + '°F' }] });
      const gp = faces.map((f, i) => ({ x: i, y: f.p, tip: f.name + ': vapor pressure ' + num(f.p, 0) + ' Pa' })), sp = faces.map((f, i) => ({ x: i, y: f.ps, tip: f.name + ': saturation ' + num(f.ps, 0) + ' Pa' }));
      const c2 = chart({ W: W, label: 'Vapor pressure and saturation pressure at each face', x: { min: 0, max: faces.length - 1, ticks: faces.map((f, i) => ({ v: i, label: String(i) })), title: 'Face number, from the room (0) to the outdoors' },
        y: { ticks: yTicks(0, Math.max(...faces.map((f) => Math.max(f.p, f.ps))), W), fmt: (v) => num(v, 0), title: 'Pressure (Pa)' },
        series: [{ name: 'Vapor pressure (Glaser)', cls: 's2', markers: 'small', pts: gp }, { name: 'Saturation pressure', cls: 's1', markers: 'small', pts: sp }] });
      const rows = faces.map((f, i) => [String(i), i === 0 ? 'room air' : 'outside face of ' + esc(f.name), num(f.T, 2), num(f.ps, 0), num(f.p, 0), f.cond ? '<b>condensation</b>' : '']);
      const lay = L.map((l) => '(' + pys(l.name) + ', ' + pyf(l.R) + ', ' + pyf(l.perm) + ')');
      const py = ['# Reproduce the wall and roof assembly tool', 'import building as bld', '',
        'layers = [  # (name, R-value, perms), inside to outside; 1e6 perms for air films', '    ' + lay.join(',\n    ') + ',', ']',
        't_in, rh_in, t_out, rh_out = ' + [tin, rhin, tout, rhout].map(pyf).join(', '), '',
        'print("total R:", round(bld.r_total([(n, r) for n, r, p in layers]), 3))', 'print("U-factor:", round(bld.u_factor([(n, r) for n, r, p in layers]), 5))',
        'dew = bld.dew_point(t_in, rh_in)', 'print("indoor dew point (F):", round(dew, 2))',
        'temps = bld.temperature_profile([(n, r) for n, r, p in layers], t_in, t_out)',
        'for (name, r, perm), t in zip(layers, temps):', '    flag = "  <- below the dew point" if t < dew else ""', '    print(f"inside face of {name}: {t:.2f} F{flag}")',
        'for face in bld.glaser(layers, t_in, rh_in, t_out, rh_out):', '    print(f"after {face[\'after\']}: T {face[\'T\']:.2f}, p {face[\'p\']:.0f} Pa, p_sat {face[\'p_sat\']:.0f} Pa, condensing {face[\'condensing\']}")'];
      return { html: '<div class="stats sim-stats">' + tiles + '</div>' + finding + '<p class="sim-eq">' + eq + '</p>' + c1 + c2 + '<h2 class="sim-h">Every face</h2>' + table(['Face', 'Where', 'Temperature (°F)', 'Saturation pressure (Pa)', 'Vapor pressure (Pa)', 'Glaser'], rows), python: py.join('\n') + '\n' };
    },
  };

  // ---------- 4. heat loss ----------
  const HEAT = {
    name: 'heat', title: 'Heat loss',
    summary: 'The design heat loss of a building in winter: conduction through each part of the envelope (U × A × ΔT), air leakage and ventilation (1.08 × cfm × ΔT), and the annual heating energy by the degree-day method.',
    defaults: { parts: 'Walls, 0.064, 2400\nRoof, 0.032, 1800\nWindows, 0.30, 360\nDoors, 0.35, 60', ach: 0.35, vol: 16200, vent: 150, tin: 70, tout: 5, hdd: 6500, eff: 0.92 },
    fields: ['parts', 'ach', 'vol', 'vent', 'tin', 'tout', 'hdd', 'eff'], numeric: ['ach', 'vol', 'vent', 'tin', 'tout', 'hdd', 'eff'],
    form: '<div class="sim-row">' + area('parts', 'Envelope: name, U-factor, area (ft²)', 5, 'One line for each assembly.') + '</div>' +
      '<div class="sim-row">' + nfld('ach', 'Air leakage (air changes per hour)', 'step="any" min="0"') + nfld('vol', 'Heated volume (ft³)', 'step="any" min="0"') + nfld('vent', 'Ventilation air (cfm)', 'step="any" min="0"', 'outdoor air brought in by the system; 0 if none') + '</div>' +
      '<div class="sim-row">' + nfld('tin', 'Indoor design temperature (°F)', 'step="any"') + nfld('tout', 'Outdoor design temperature (°F)', 'step="any"') + nfld('hdd', 'Heating degree days (base 65°F)', 'step="any" min="0"') + nfld('eff', 'Heating efficiency (0–1)', 'step="any" min="0.05" max="6"', 'AFUE as a fraction, or a COP') + '</div>',
    help: ['## How the tool works', '',
      'Conduction through each assembly is $Q = U A \\Delta T$; their sum is $UA \\times \\Delta T$. Air that leaks in or is brought in for ventilation must be heated from the outdoor temperature: $Q = 1.08 \\times \\text{cfm} \\times \\Delta T$, where 1.08 Btu/(h·cfm·°F) is the density of standard air times its specific heat times 60 minutes, and leakage in cfm is $\\text{ACH} \\times V / 60$.', '',
      'The annual heating energy by the degree-day method is $(UA + 1.08 \\times \\text{cfm}) \\times 24 \\times \\text{HDD} / \\text{efficiency}$, in Btu. Degree days on a base of 65°F assume that internal and solar gains cover the load down to about 65°F outdoors; a well-insulated building with large gains balances at a lower temperature, so the method overstates its energy. Heat recovery on the ventilation air would cut that part of the load.'].join('\n'),
    compute(p, W) {
      const parts = String(p.parts || '').split('\n').map((t) => t.trim()).filter(Boolean).map((t, k) => {
        const a = t.split(',').map((x) => x.trim());
        if (a.length < 3 || !isFinite(Number(a[1])) || !isFinite(Number(a[2])) || a[1] === '' || a[2] === '') throw new Error('Line ' + (k + 1) + ': write each assembly as name, U-factor, area ("' + t + '").');
        return { name: a[0] || 'part ' + (k + 1), U: Number(a[1]), A: Number(a[2]) };
      });
      if (!parts.length) throw new Error('List the parts of the envelope.');
      const tin = need(p.tin, 'the indoor temperature'), tout = need(p.tout, 'the outdoor temperature'), dT = tin - tout;
      const ach = opt(p.ach, 0), vol = opt(p.vol, 0), vent = opt(p.vent, 0), hdd = opt(p.hdd, 0), eff = need(p.eff, 'the efficiency', 0.05, 6);
      const UA = parts.reduce((s, q) => s + q.U * q.A, 0), cfmInf = ach * vol / 60;
      const qCond = UA * dT, qInf = 1.08 * cfmInf * dT, qVent = 1.08 * vent * dT, total = qCond + qInf + qVent;
      const annual = (UA + 1.08 * (cfmInf + vent)) * 24 * hdd / eff;
      const tiles = stat(num(UA, 1), 'UA of the envelope, Btu/(h·°F)') + stat(num(qCond, 0), 'conduction, Btu/h') + stat(num(cfmInf, 1) + ' cfm', 'air leakage') +
        stat(num(qInf + qVent, 0), 'air leakage and ventilation, Btu/h') + stat(num(total, 0), 'design heat loss, Btu/h') + stat(num(total / 3412.14, 2) + ' kW', 'the same in kilowatts') +
        stat(num(annual / 1e6, 1) + ' MMBtu', 'annual heating energy (' + num(annual / 3412.14, 0) + ' kWh)');
      const eq = tex('Q = (UA + 1.08\\,\\text{cfm})\\,\\Delta T = (' + tnum(UA, 1) + ' + 1.08 \\times ' + tnum(cfmInf + vent, 1) + ') \\times ' + tnum(dT, 1) + ' = ' + tnum(total, 0) + '\\text{ Btu/h}');
      const bars = parts.map((q) => ({ name: q.name, v: q.U * q.A * dT, tip: q.name + ': ' + num(q.U * q.A * dT, 0) + ' Btu/h' })).concat([
        { name: 'Air leakage', v: qInf, tip: 'Air leakage: ' + num(qInf, 0) + ' Btu/h', hl: true }, { name: 'Ventilation', v: qVent, tip: 'Ventilation: ' + num(qVent, 0) + ' Btu/h', hl: true }]);
      const c = Vz.barChart({ W: W, label: 'Design heat loss by component', bars: bars, x: { title: 'Component', rotate: bars.length > 5 }, y: { ticks: yTicks(0, Math.max(...bars.map((b) => b.v)), W), fmt: (v) => num(v, 0), title: 'Heat loss (Btu/h)' } });
      const rows = parts.map((q) => [esc(q.name), num(q.U, 3), num(q.A, 0), num(q.U * q.A, 2), num(q.U * q.A * dT, 0), num(100 * q.U * q.A * dT / total, 1) + '%'])
        .concat([['Air leakage', '', '', num(1.08 * cfmInf, 2), num(qInf, 0), num(100 * qInf / total, 1) + '%'], ['Ventilation', '', '', num(1.08 * vent, 2), num(qVent, 0), num(100 * qVent / total, 1) + '%']]);
      const py = ['# Reproduce the heat loss tool', 'import building as bld', '',
        'parts = [' + parts.map((q) => '(' + pys(q.name) + ', ' + pyf(q.U) + ', ' + pyf(q.A) + ')').join(', ') + ']   # name, U, area (ft^2)',
        't_in, t_out = ' + pyf(tin) + ', ' + pyf(tout), 'dT = t_in - t_out',
        'UA = bld.ua_total([(u, a) for n, u, a in parts])', 'cfm_leak = bld.infiltration_cfm(' + pyf(ach) + ', ' + pyf(vol) + ')', 'cfm_vent = ' + pyf(vent), '',
        'q_cond = UA * dT', 'q_air = bld.sensible_air(cfm_leak + cfm_vent, dT)',
        'print("UA (Btu/h F):", round(UA, 2))', 'print("conduction (Btu/h):", round(q_cond))', 'print("air leakage and ventilation (Btu/h):", round(q_air))', 'print("design heat loss (Btu/h):", round(q_cond + q_air))',
        'annual = bld.annual_heating_btu(UA + 1.08 * (cfm_leak + cfm_vent), ' + pyf(hdd) + ', ' + pyf(eff) + ')', 'print("annual heating energy (MMBtu):", round(annual / 1e6, 2))'];
      return { html: '<div class="stats sim-stats">' + tiles + '</div><p class="sim-eq">' + eq + '</p>' + c + table(['Component', 'U', 'Area (ft²)', 'UA or 1.08 × cfm', 'Heat loss (Btu/h)', 'Share'], rows), python: py.join('\n') + '\n' };
    },
  };

  // =====================================================================================================================
  // the sun: the same textbook method as building.py (Cooper's declination, solar time)
  // =====================================================================================================================
  const RAD = Math.PI / 180, MD = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const doy = (m, d) => MD.slice(0, m - 1).reduce((s, v) => s + v, 0) + d;
  const decl = (n) => 23.45 * Math.sin(RAD * 360 * (284 + n) / 365);
  const altitude = (lat, dc, h) => Math.asin(Math.max(-1, Math.min(1, Math.sin(lat * RAD) * Math.sin(dc * RAD) + Math.cos(lat * RAD) * Math.cos(dc * RAD) * Math.cos(15 * (h - 12) * RAD)))) / RAD;
  const azimuth = (lat, dc, h) => { const H = 15 * (h - 12) * RAD, f = lat * RAD, d = dc * RAD; const e = -Math.cos(d) * Math.sin(H), nn = Math.cos(f) * Math.sin(d) - Math.sin(f) * Math.cos(d) * Math.cos(H); return ((Math.atan2(e, nn) / RAD) % 360 + 360) % 360; };
  const sunrise = (lat, dc) => { const c = -Math.tan(lat * RAD) * Math.tan(dc * RAD); return c <= -1 ? 0 : c >= 1 ? 12 : 12 - Math.acos(c) / RAD / 15; };
  const profileAngle = (alt, az, wall) => { const g = (az - wall) * RAD; return Math.cos(g) <= 1e-12 ? null : Math.atan(Math.tan(alt * RAD) / Math.cos(g)) / RAD; };
  const hhmm = (h) => { const m = Math.round(h * 60); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };

  const SUN = {
    name: 'sun', title: 'Sun and shading',
    summary: 'The sun\'s altitude and azimuth through a day at a latitude and date, the sun path, the profile angle on a facade, and the overhang that shades a window.',
    defaults: { lat: 40, month: 6, day: 21, wall: 180, hour: 12, win: 5, proj: 2 },
    fields: ['lat', 'month', 'day', 'wall', 'hour', 'win', 'proj'], numeric: ['lat', 'month', 'day', 'wall', 'hour', 'win', 'proj'],
    form: '<div class="sim-row">' + nfld('lat', 'Latitude (°, north positive)', 'step="any" min="-66" max="66"') + nfld('month', 'Month', 'step="1" min="1" max="12"') + nfld('day', 'Day', 'step="1" min="1" max="31"') +
      nfld('hour', 'Solar time for the shading check (h)', 'step="any" min="0" max="24"', '12 is solar noon') + '</div>' +
      '<div class="sim-row">' + nfld('wall', 'Facade faces (compass bearing, °)', 'step="any" min="0" max="360"', '180 south, 90 east, 270 west') +
      nfld('win', 'Window height below the overhang (ft)', 'step="any" min="0"', 'from the overhang down to the sill') + nfld('proj', 'Overhang projection (ft)', 'step="any" min="0"') + '</div>',
    help: ['## The method', '',
      'This tool uses the textbook method of architectural courses: solar time (12:00 is solar noon), the declination $\\delta = 23.45^\\circ \\sin(360^\\circ (284 + n)/365)$ on day $n$, the hour angle $h = 15^\\circ \\times (\\text{hour} - 12)$, and', '',
      '$$\\sin \\alpha = \\sin\\phi \\sin\\delta + \\cos\\phi \\cos\\delta \\cos h$$', '',
      'for the altitude $\\alpha$ at latitude $\\phi$. The azimuth is a compass bearing (180° is due south). The **profile angle** on a facade is the sun\'s altitude seen in a section cut perpendicular to the facade: $\\tan\\Omega = \\tan\\alpha / \\cos\\gamma$, where $\\gamma$ is the difference between the sun\'s azimuth and the direction the facade faces. A horizontal overhang of projection $P$ shades the wall down to $P\\tan\\Omega$ below it, so shading a window whose sill is $H$ below the overhang needs $P = H/\\tan\\Omega$. To convert clock time to solar time, correct for the longitude within the time zone, the equation of time and daylight saving time.'].join('\n'),
    compute(p, W) {
      const lat = need(p.lat, 'the latitude', -66, 66), m = Math.round(need(p.month, 'the month', 1, 12)), d = Math.round(need(p.day, 'the day', 1, 31));
      if (d > MD[m - 1]) throw new Error('That month has ' + MD[m - 1] + ' days.');
      const n = doy(m, d), dc = decl(n), wall = need(p.wall, 'the facade bearing', 0, 360), hour = need(p.hour, 'the solar time', 0, 24);
      const win = opt(p.win, 0), proj = opt(p.proj, 0);
      const rise = sunrise(lat, dc), alt = altitude(lat, dc, hour), az = azimuth(lat, dc, hour), prof = alt > 0 ? profileAngle(alt, az, wall) : null;
      const noon = 90 - Math.abs(lat - dc);
      let tiles = stat(String(n), 'day of the year') + stat(num(dc, 2) + '°', 'declination') + stat(rise >= 12 ? 'no sunrise' : rise <= 0 ? 'no sunset' : hhmm(rise) + '–' + hhmm(24 - rise), 'sunrise to sunset (solar time)') +
        stat(num(2 * (12 - rise), 2) + ' h', 'day length') + stat(num(noon, 2) + '°', 'noon altitude') + stat(num(alt, 2) + '° / ' + num(az, 1) + '°', 'altitude / azimuth at ' + hhmm(hour));
      let shade = '';
      if (prof != null && prof > 0) {
        const depth = proj * Math.tan(prof * RAD), need2 = win / Math.tan(prof * RAD);
        tiles += stat(num(prof, 2) + '°', 'profile angle on the facade') + stat(num(depth, 2) + ' ft', 'shadow depth below the overhang') + stat(num(need2, 2) + ' ft', 'projection that shades the whole window');
        shade = Math.min(1, win > 0 ? depth / win : 1);
        tiles += stat(num(100 * shade, 0) + '%', 'share of the window\'s height shaded');
      } else tiles += stat('—', alt <= 0 ? 'the sun is below the horizon' : 'the sun is behind the facade');
      // altitude through the day for this date and the solstices
      const curve = (dd, cls, name, thin) => { const pts = []; for (let h = 0; h <= 24.0001; h += 0.25) { const a = altitude(lat, dd, h); if (a >= 0) pts.push({ x: h, y: a, tip: name + ' ' + hhmm(h) + ': altitude ' + num(a, 1) + '°, azimuth ' + num(azimuth(lat, dd, h), 0) + '°' }); } return { name: name, cls: cls, thin: thin, pts: pts }; };
      const c = chart({ W: W, label: 'Sun altitude through the day', x: { min: 4, max: 20, ticks: [4, 6, 8, 10, 12, 14, 16, 18, 20].map((v) => ({ v: v, label: v + ':00' })), title: 'Solar time' },
        y: { ticks: [0, 15, 30, 45, 60, 75, 90], fmt: (v) => v + '°', title: 'Altitude' },
        series: [curve(dc, 's1', 'This date', false), Object.assign(curve(23.45, 's3', 'June solstice', false), { dash: true }), Object.assign(curve(-23.45, 's4', 'December solstice', false), { dash: true })] });
      const rows = [];
      for (let h = Math.ceil(rise); h <= Math.floor(24 - rise); h++) {
        const a = altitude(lat, dc, h), z = azimuth(lat, dc, h), pa = a > 0 ? profileAngle(a, z, wall) : null;
        if (a > 0) rows.push([hhmm(h), num(a, 2), num(z, 1), pa == null ? 'behind the facade' : num(pa, 2)]);
      }
      // the section drawn: wall, window, overhang and the sun's ray at the profile angle
      let fig = '';
      if (prof != null && prof > 0 && win > 0) {
        const s = 200 / Math.max(win + 2, proj + 3), x0 = 240, y0 = 40, sh = [];
        sh.push({ k: 'rect', x: x0, y: 20, w: 14, h: 230, fill: 'concrete' });
        sh.push({ k: 'rect', x: x0 + 2, y: y0, w: 10, h: win * s, fill: 'glass' });
        sh.push({ k: 'rect', x: x0 - proj * s, y: y0 - 8, w: proj * s, h: 8, fill: 'solid' });
        // the ray through the overhang's edge, from the top or left edge of the drawing to the wall (or the drawing's foot)
        const sx = x0 - proj * s, dx = Math.cos(prof * RAD), dy = Math.sin(prof * RAD);
        const tb = Math.min(180, (y0 - 4) / dy, dx > 1e-9 ? (sx - 4) / dx : 1e9), tf = Math.min(dx > 1e-9 ? (x0 - sx) / dx : 1e9, (250 - y0) / dy);
        sh.push({ k: 'arrow', x1: sx - tb * dx, y1: y0 - tb * dy, x2: sx + tf * dx, y2: y0 + tf * dy, weight: 1 });
        sh.push({ k: 'line', x1: x0 - 70, y1: y0, x2: x0, y2: y0, weight: 1, dash: true });
        sh.push({ k: 'text', x: 20, y: 270, text: 'Profile angle ' + num(prof, 1) + '°; shadow reaches ' + num(proj * Math.tan(prof * RAD), 2) + ' ft below the overhang' });
        fig = DR.figure({ w: 420, h: 285, title: 'Section through the window at ' + hhmm(hour) + ' (outside on the left)', shapes: sh });
      }
      const py = ['# Reproduce the sun and shading tool', 'import building as bld', '',
        'lat, n = ' + pyf(lat) + ', bld.day_of_year(' + m + ', ' + d + ')', 'decl = bld.declination(n)',
        'print("declination:", round(decl, 3))', 'print("sunrise (solar time):", round(bld.sunrise_hour(lat, decl), 3), "day length:", round(bld.day_length(lat, decl), 3))',
        'print("noon altitude:", round(bld.noon_altitude(lat, decl), 3))',
        'hour, wall = ' + pyf(hour) + ', ' + pyf(wall) + '   # solar time; the facade faces this compass bearing',
        'alt, az = bld.sun_position(lat, n, hour)', 'print("altitude and azimuth:", round(alt, 3), round(az, 3))',
        'prof = bld.profile_angle(alt, az, wall)', 'if alt > 0 and prof is not None and prof > 0:',
        '    print("profile angle:", round(prof, 3))', '    print("shadow depth (ft):", round(bld.shadow_depth(' + pyf(proj) + ', prof), 3))',
        '    print("projection to shade the window (ft):", round(bld.overhang_depth(' + pyf(win) + ', prof), 3))'];
      return { html: '<div class="stats sim-stats">' + tiles + '</div>' + c + fig + '<h2 class="sim-h">Hour by hour</h2>' + table(['Solar time', 'Altitude (°)', 'Azimuth (°)', 'Profile angle on the facade (°)'], rows), python: py.join('\n') + '\n' };
    },
  };

  // ---------- 6. daylight and lighting ----------
  const LIGHT = {
    name: 'light', title: 'Daylight and lighting',
    summary: 'The average daylight factor of a side-lit room, and the lumen method: how many luminaires give a target illuminance, with a layout drawn in plan.',
    defaults: { L: 30, Wd: 20, H: 10, glass: 60, tau: 0.6, theta: 70, refl: 0.5, maint: 0.9, E: 40, wp: 2.5, lum: 4000, cu: 0.65, llf: 0.8 },
    fields: ['L', 'Wd', 'H', 'glass', 'tau', 'theta', 'refl', 'maint', 'E', 'wp', 'lum', 'cu', 'llf'],
    numeric: ['L', 'Wd', 'H', 'glass', 'tau', 'theta', 'refl', 'maint', 'E', 'wp', 'lum', 'cu', 'llf'],
    form: '<div class="sim-row">' + nfld('L', 'Room length (ft)', 'step="any" min="1"') + nfld('Wd', 'Room width (ft)', 'step="any" min="1"') + nfld('H', 'Ceiling height (ft)', 'step="any" min="1"') + '</div>' +
      '<p class="sim-sub">Daylight</p><div class="sim-row">' + nfld('glass', 'Glass area (ft²)', 'step="any" min="0"') + nfld('tau', 'Glass transmittance (0–1)', 'step="any" min="0" max="1"') +
      nfld('theta', 'Visible sky angle (°)', 'step="any" min="0" max="90"', 'seen from the middle of the window') + nfld('refl', 'Mean reflectance (0–1)', 'step="any" min="0" max="0.95"') + nfld('maint', 'Maintenance factor', 'step="any" min="0" max="1"') + '</div>' +
      '<p class="sim-sub">Electric lighting</p><div class="sim-row">' + nfld('E', 'Target illuminance (fc)', 'step="any" min="1"') + nfld('wp', 'Work plane height (ft)', 'step="any" min="0"') +
      nfld('lum', 'Lumens per luminaire', 'step="any" min="1"') + nfld('cu', 'Coefficient of utilization', 'step="any" min="0.01" max="1.5"') + nfld('llf', 'Light loss factor', 'step="any" min="0.01" max="1"') + '</div>',
    help: ['## The formulas', '',
      '**Average daylight factor** (BRE): $DF = \\dfrac{T\\,W\\,\\theta\\,M}{A\\,(1 - R^2)}$ percent, with $W$ the glass area, $A$ the total area of the room\'s surfaces (floor, ceiling and walls, windows included), $T$ the glass transmittance, $\\theta$ the angle of visible sky in degrees, $R$ the area-weighted mean reflectance and $M$ a maintenance factor. An average of about 2% looks daylit; about 5% looks well daylit; side lighting reaches roughly one and a half to two times the window head height into the room.', '',
      '**Lumen method**: the room cavity ratio $RCR = 5h(L + W)/(LW)$, with $h$ the height from the work plane to the luminaires, selects the coefficient of utilization (CU) from a manufacturer\'s table; then $N = E A / (\\text{lumens} \\times CU \\times LLF)$ luminaires give an average maintained illuminance $E$. Round up and arrange them in a regular grid, no farther apart than the luminaire\'s spacing criterion allows.'].join('\n'),
    compute(p, W) {
      const L = need(p.L, 'the room length', 1), Wd = need(p.Wd, 'the room width', 1), H = need(p.H, 'the ceiling height', 1);
      const A = 2 * (L * Wd + L * H + Wd * H), glass = opt(p.glass, 0), tau = need(p.tau, 'the transmittance', 0, 1), th = need(p.theta, 'the sky angle', 0, 90), R = need(p.refl, 'the mean reflectance', 0, 0.95), M = need(p.maint, 'the maintenance factor', 0, 1);
      const adf = tau * glass * th * M / (A * (1 - R * R));
      const E = need(p.E, 'the target illuminance', 1), wp = opt(p.wp, 2.5), lum = need(p.lum, 'the lumens per luminaire', 1), cu = need(p.cu, 'the coefficient of utilization', 0.01), llf = need(p.llf, 'the light loss factor', 0.01, 1);
      if (!(wp < H)) throw new Error('The work plane must be below the ceiling.');
      const hrc = H - wp, rcr = 5 * hrc * (L + Wd) / (L * Wd), Nraw = E * L * Wd / (lum * cu * llf), N = Math.ceil(Nraw - 1e-9);
      // a grid of at least N luminaires shaped like the room
      let best = null;
      for (let nx = 1; nx <= N; nx++) { const ny = Math.ceil(N / nx), score = Math.abs(Math.log((L / nx) / (Wd / ny))) + 0.02 * (nx * ny - N); if (!best || score < best.s) best = { nx: nx, ny: ny, s: score }; }
      const n = best.nx * best.ny, Eg = n * lum * cu * llf / (L * Wd);
      const tiles = stat(num(A, 0) + ' ft²', 'total surface area of the room') + stat(num(adf, 2) + '%', 'average daylight factor') + stat(num(rcr, 2), 'room cavity ratio') +
        stat(num(Nraw, 2), 'luminaires by the lumen method') + stat(best.nx + ' × ' + best.ny + ' = ' + n, 'grid used') + stat(num(Eg, 1) + ' fc', 'average maintained illuminance with the grid') +
        stat(num(L / best.nx, 2) + ' × ' + num(Wd / best.ny, 2) + ' ft', 'luminaire spacing');
      const eq = tex('DF = \\frac{' + tnum(tau, 2) + ' \\times ' + tnum(glass, 1) + ' \\times ' + tnum(th, 1) + ' \\times ' + tnum(M, 2) + '}{' + tnum(A, 1) + ' \\times (1 - ' + tnum(R, 2) + '^2)} = ' + tnum(adf, 2) + '\\%, \\quad N = \\frac{' + tnum(E, 1) + ' \\times ' + tnum(L * Wd, 1) + '}{' + tnum(lum, 0) + ' \\times ' + tnum(cu, 2) + ' \\times ' + tnum(llf, 2) + '} = ' + tnum(Nraw, 2));
      const s = 500 / Math.max(L, Wd * 1.6), sh = [{ k: 'rect', x: 40, y: 30, w: L * s, h: Wd * s, weight: 3 }];
      for (let i = 0; i < best.nx; i++) for (let j = 0; j < best.ny; j++) sh.push({ k: 'circle', cx: 40 + (i + 0.5) * L * s / best.nx, cy: 30 + (j + 0.5) * Wd * s / best.ny, r: 5, fill: 'white' });
      sh.push({ k: 'dim', x1: 40, y1: 30 + Wd * s + 22, x2: 40 + L * s, y2: 30 + Wd * s + 22, text: num(L, 1) + ' ft', off: 0 });
      sh.push({ k: 'dim', x1: 40 + L * s + 22, y1: 30, x2: 40 + L * s + 22, y2: 30 + Wd * s, text: num(Wd, 1) + ' ft', off: 0 });
      const fig = DR.figure({ w: Math.max(240, 40 + L * s + 60), h: 30 + Wd * s + 50, title: 'Reflected ceiling plan: ' + n + ' luminaires (not to scale)', shapes: sh });
      const py = ['# Reproduce the daylight and lighting tool', 'import math', 'import building as bld', '',
        'L, W, H = ' + pyf(L) + ', ' + pyf(Wd) + ', ' + pyf(H) + '   # room (ft)', 'A = 2 * (L * W + L * H + W * H)   # all surfaces (ft^2)',
        'print("average daylight factor (%):", round(bld.average_daylight_factor(' + pyf(glass) + ', A, ' + pyf(tau) + ', ' + pyf(th) + ', ' + pyf(R) + ', ' + pyf(M) + '), 3))',
        'print("room cavity ratio:", round(bld.room_cavity_ratio(L, W, H - ' + pyf(wp) + '), 3))',
        'n = bld.lumen_fixtures(' + pyf(E) + ', L * W, ' + pyf(lum) + ', ' + pyf(cu) + ', ' + pyf(llf) + ')', 'print("luminaires:", round(n, 3), "-> at least", math.ceil(n))',
        'print("illuminance with ' + n + ' luminaires (fc):", round(bld.lumen_illuminance(' + n + ', ' + pyf(lum) + ', ' + pyf(cu) + ', ' + pyf(llf) + ', L * W), 2))'];
      return { html: '<div class="stats sim-stats">' + tiles + '</div><p class="sim-eq">' + eq + '</p>' + fig, python: py.join('\n') + '\n' };
    },
  };

  const TOOLS = { beam: BEAM, column: COLUMN, wall: WALL, heat: HEAT, sun: SUN, light: LIGHT };
  const CARDS = [
    ['#tools-beam', 'Beams', 'Reactions, shear and moment diagrams and deflection for simple spans, overhangs and cantilevers.', 'Kips and feet'],
    ['#tools-column', 'Columns', 'Euler buckling, slenderness and the effect of the end conditions.', 'Rectangles, rounds, tubes'],
    ['#tools-wall', 'Wall and roof assemblies', 'U-factors, the temperature at every face, the dew point and where condensation can begin.', 'Dew point and Glaser methods'],
    ['#tools-heat', 'Heat loss', 'Conduction, air leakage and ventilation at design conditions, and the annual heating energy.', 'Degree-day method'],
    ['#tools-sun', 'Sun and shading', 'Sun angles through the day, the profile angle on a facade and the overhang that shades a window.', 'Solar time'],
    ['#tools-light', 'Daylight and lighting', 'The average daylight factor and the lumen method, with a luminaire layout.', 'Footcandles'],
  ];
  App.route(/^tools(?:-([a-z]+))?$/, (m) => {
    const t = m && m[1] ? TOOLS[m[1]] : null;
    if (t) { page(t); return; }
    App.mount('<div class="wrap"><div class="section"><span class="eyebrow">Structures and building science tools</span><h1 class="lesson-title">Structures and building science tools</h1>' +
      '<p class="lesson-summary">Calculators that show their work: every result comes with its formula and numbers, a diagram or chart and a table, and Python code that reproduces it with the site\'s building module. Use them to check your own work and to build intuition, not in place of it: on the ARE you work with the on-screen calculator and the reference formulas, and real buildings are designed by licensed professionals under the code in force.</p></div>' +
      '<div class="lab-grid">' + CARDS.map((c) => '<a class="lab-card" href="' + c[0] + '"><span class="lab-card-t">' + esc(c[1]) + '</span><span class="lab-card-d">' + esc(c[2]) + '</span><span class="lab-card-m">' + esc(c[3]) + '</span></a>').join('') + '</div>' +
      '<p class="sim-note">The tools run in your browser and remember your last inputs on this device only.</p></div>');
  }, 'tools');

  App.Tools = { Beam, satP, dewPoint, profile, decl, altitude, azimuth, sunrise, profileAngle, doy, TOOLS };
})();
