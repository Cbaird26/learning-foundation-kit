/* Chemistry and Biochemistry Learning Foundation — the chemistry tools (#tools and #tools-NAME): calculators and
   explorers that show their work. Every value is computed here with the same formulas as the site's Python module
   (chem), through chemlib.js and the structure engine, and "Copy as Python" gives code that reproduces it. Only the
   learner's inputs are stored, in this browser. */
(function () {
  'use strict';
  const App = window.ToEApp;
  const { esc, $ } = App;
  const Vz = App.Viz, C = window.ToEChem, M = window.ToEMol;

  // ---------- formatting ----------
  const MINUS = '\u2212';
  const num = (v, d) => (isFinite(v) ? (v < 0 ? MINUS : '') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–');
  // a number to n significant figures, in scientific notation when it is very small or very large
  function sig(v, n) {
    if (!isFinite(v)) return '–';
    if (v === 0) return '0';
    n = n || 4;
    const a = Math.abs(v), ex = Math.floor(Math.log10(a));
    if (ex < -3 || ex >= 6) {
      let m = a / Math.pow(10, ex), e10 = ex;
      if (Number(m.toFixed(n - 1)) >= 10) { m /= 10; e10 += 1; }
      return (v < 0 ? MINUS : '') + m.toFixed(n - 1) + ' × 10<sup>' + (e10 < 0 ? MINUS : '') + Math.abs(e10) + '</sup>';
    }
    return (v < 0 ? MINUS : '') + a.toLocaleString('en-US', { minimumFractionDigits: Math.max(0, n - 1 - ex), maximumFractionDigits: Math.max(0, n - 1 - ex) });
  }
  const sigText = (v, n) => sig(v, n).replace(/<sup>/g, '^').replace(/<\/sup>/g, '');
  const pyf = (v) => { if (!isFinite(v)) return 'None'; const a = Math.abs(v); return a !== 0 && (a < 1e-4 || a >= 1e7) ? v.toExponential(6).replace(/\.?0+e/, 'e') : String(Math.round(v * 1e10) / 1e10); };
  const pys = (s) => JSON.stringify(String(s));
  const pyl = (xs) => '[' + xs.map(pyf).join(', ') + ']';
  const stat = (n, t) => '<div class="stat"><div class="n">' + n + '</div><div class="t">' + t + '</div></div>';
  const stats = (tiles) => '<div class="stats sim-stats n' + Math.min(8, tiles.length) + '">' + tiles.join('') + '</div>';
  const tex = (s) => App.mdi('$' + s + '$');
  const note = (s) => '<p class="sim-note">' + s + '</p>';
  const tf = (v) => String(+Number(v).toPrecision(10));          // a tick label without the noise of binary fractions (0.15000000000000002)
  const ticksFor = (lo, hi, W, k) => Vz.niceTicks(lo, hi, W < 600 ? 4 : (k || 6)).filter((v) => v >= lo - 1e-9 && v <= hi + 1e-9).map((v) => ({ v: v, label: tf(v) }));
  const yTicks = (lo, hi, W) => { if (!(hi > lo)) { hi = lo + 1; lo -= 1; } return Vz.niceTicks(lo, hi, W < 600 ? 4 : 5); };
  // a chemical formula with its subscripts and charge set as they are written by hand
  function fhtml(f) {
    let body = String(f), q = 0;
    try { const r = C.splitCharge(f); body = r[0]; q = r[1]; } catch (e) { /* show it as typed */ }
    body = esc(body).replace(/([A-Za-z)\]}])(\d+)/g, '$1<sub>$2</sub>').replace(/\./g, '·');
    return body + (q ? '<sup>' + (Math.abs(q) > 1 ? Math.abs(q) : '') + (q > 0 ? '+' : MINUS) + '</sup>' : '');
  }

  // ---------- stored inputs ----------
  const KEY = 'chemlf-tools-v1';
  function loadAll() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && typeof s === 'object' ? s : {}; } catch (e) { return {}; } }
  function saveOne(name, p) { try { const all = loadAll(); all[name] = p; localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { /* storage unavailable */ } }

  // ---------- the generic page ----------
  const fld = (id, label, attrs, help) => '<label class="sim-f"><span>' + label + '</span><input id="t-' + id + '" ' + attrs + '>' + (help ? '<small>' + help + '</small>' : '') + '</label>';
  // the number pad that a phone shows for inputmode="decimal" has no minus key, so only a field that cannot be negative asks for it
  const numType = (attrs) => 'type="number" ' + (/min="[\d.]/.test(attrs || '') ? 'inputmode="decimal" ' : '');
  const nfld = (id, label, attrs, help) => fld(id, label, numType(attrs) + 'step="any" ' + (attrs || ''), help);
  const tfld = (id, label, attrs, help) => fld(id, label, 'type="text" autocomplete="off" autocapitalize="off" spellcheck="false" ' + (attrs || ''), help);
  const wide = (html) => html.replace('class="sim-f"', 'class="sim-f sim-wide"');
  const area = (id, label, rows, help) => '<label class="sim-f sim-wide"><span>' + label + '</span><textarea id="t-' + id + '" rows="' + rows + '" spellcheck="false" autocomplete="off" autocapitalize="off"></textarea>' + (help ? '<small>' + help + '</small>' : '') + '</label>';
  const sel = (id, label, opts, help) => '<label class="sim-f"><span>' + label + '</span><select id="t-' + id + '">' + opts.map((o) => '<option value="' + esc(o[0]) + '">' + esc(o[1]) + '</option>').join('') + '</select>' + (help ? '<small>' + help + '</small>' : '') + '</label>';
  const row = (...parts) => '<div class="sim-row">' + parts.join('') + '</div>';

  let live = 0;          // which tool page is on screen: a timer or resize handler left over from an earlier page must not draw into this one
  function page(o) {
    // o: { name, title, summary, form, help, defaults, fields: [ids], numeric: [ids], compute(p, W) -> { html, python }, after(p) }
    const me = ++live;
    let p = Object.assign({}, o.defaults, loadAll()[o.name] || {});
    App.mount('<div class="wrap"><div class="section"><span class="eyebrow"><a href="#tools">Chemistry tools</a></span><h1 class="lesson-title">' + esc(o.title) + '</h1>' +
      '<p class="lesson-summary">' + o.summary + '</p></div>' +
      '<div class="panel sim-panel"><form class="sim-form" id="t-form" autocomplete="off" onsubmit="return false">' + o.form + '</form></div>' +
      '<div class="sim-out" id="t-out" aria-live="polite"></div>' +
      '<div class="prose sim-help">' + App.md(o.help) + '</div></div>');
    o.fields.forEach((k) => { const el = $('#t-' + k); if (el) el.value = p[k] == null ? '' : p[k]; });
    let timer = null;
    const read = () => {
      const q = Object.assign({}, p);
      o.fields.forEach((k) => { const el = $('#t-' + k); if (!el) return; q[k] = o.numeric.indexOf(k) >= 0 ? (el.value === '' ? '' : Number(el.value)) : el.value; });
      return q;
    };
    const render = () => {
      if (me !== live || !$('#t-out')) return;
      p = read(); saveOne(o.name, p);
      let r;
      try { r = o.compute(p, Vz.chartWidth($('#t-out'))); } catch (e) { r = { html: '<p class="sim-note sim-err">' + esc(e.message || String(e)) + '</p>', python: null }; }
      $('#t-out').innerHTML = r.html + (r.python ? '<div class="row sim-tools"><span class="spacer"></span><button type="button" class="btn btn-sm" id="t-copy">Copy as Python</button><button type="button" class="btn btn-sm" id="t-pad">Open in Python</button></div>' : '');
      Vz.wireTips($('#t-out'));
      const on = (id, f) => { const el = $(id); if (el) el.addEventListener('click', f); };
      on('#t-copy', (e) => Vz.copyText(r.python, e.currentTarget));
      on('#t-pad', () => App.openInPad(r.python));
      if (o.after) o.after(p, render);
    };
    $('#t-form').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(render, 300); });
    $('#t-form').addEventListener('change', () => { clearTimeout(timer); render(); });
    let lastW = Vz.chartWidth($('#t-out'));
    const onResize = () => { if (me !== live || !document.body.contains($('#t-out'))) { window.removeEventListener('resize', onResize); return; } const w = Vz.chartWidth($('#t-out')); if (w !== lastW) { lastW = w; clearTimeout(timer); timer = setTimeout(render, 150); } };
    window.addEventListener('resize', onResize);
    render();
  }
  const need = (v, what, lo, hi) => {
    if (v === '' || v == null || !isFinite(v)) throw new Error('Enter ' + what + '.');
    if (lo != null && !(v >= lo)) throw new Error(what.charAt(0).toUpperCase() + what.slice(1) + ' must be at least ' + lo + '.');
    if (hi != null && !(v <= hi)) throw new Error(what.charAt(0).toUpperCase() + what.slice(1) + ' must be at most ' + hi + '.');
    return Number(v);
  };
  const pos = (v, what) => { const x = need(v, what); if (!(x > 0)) throw new Error(what.charAt(0).toUpperCase() + what.slice(1) + ' must be greater than zero.'); return x; };
  const opt = (v, d) => (v === '' || v == null || !isFinite(v) ? d : Number(v));
  const table = (head, rows) => Vz.table(head, rows);
  // numbers typed with commas, spaces or new lines between them
  function numbers(text, what, min) {
    const parts = String(text || '').split(/[\s,;]+/).filter(Boolean), out = parts.map(Number);
    if (out.some((v) => !isFinite(v))) throw new Error('In ' + what + ', "' + parts[out.findIndex((v) => !isFinite(v))] + '" is not a number.');
    if (out.length < (min || 1)) throw new Error('Enter at least ' + (min || 1) + ' value' + ((min || 1) > 1 ? 's' : '') + ' for ' + what + '.');
    return out;
  }
  // lines of "x, y" pairs
  function pairs(text, what, min) {
    const out = [];
    String(text || '').split('\n').forEach((line) => {
      const t = line.trim();
      if (!t) return;
      const p2 = t.split(/[\s,;]+/).filter(Boolean).map(Number);
      if (p2.length !== 2 || p2.some((v) => !isFinite(v))) throw new Error('In ' + what + ', write two numbers on each line (found "' + t + '").');
      out.push(p2);
    });
    if (out.length < (min || 2)) throw new Error('Enter at least ' + (min || 2) + ' lines for ' + what + '.');
    return out;
  }
  // lines of "name = value"
  function assigns(text, what) {
    const out = {};
    String(text || '').split('\n').forEach((line) => {
      const t = line.trim();
      if (!t) return;
      const m = /^(.+?)\s*[=:]\s*([-+0-9.eE]+)\s*$/.exec(t);
      if (!m || !isFinite(Number(m[2]))) throw new Error('In ' + what + ', write each line as a species, an equals sign and a number (found "' + t + '").');
      out[m[1].trim()] = Number(m[2]);
    });
    return out;
  }

  // ---------- small drawings: vertical sticks on a number line, and energy levels ----------
  // o: { W, label, xtitle, ytitle, reverse, lines: [{ x, h, tip }], xmin, xmax, xfmt }
  function sticks(o) {
    const W = o.W || 600, H = W < 600 ? 230 : 250, m = { l: 46, r: 16, t: 14, b: 48 };
    const hi = Math.max.apply(null, o.lines.map((l) => l.h)) || 1;
    const X = (v) => { const f = (v - o.xmin) / (o.xmax - o.xmin || 1); return m.l + (o.reverse ? 1 - f : f) * (W - m.l - m.r); };
    const Y = (v) => H - m.b - v / hi * (H - m.t - m.b);
    let g = '<line class="ref" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + (H - m.b) + '" y2="' + (H - m.b) + '"/>';
    Vz.niceTicks(o.xmin, o.xmax, W < 600 ? 4 : 7).filter((v) => v >= o.xmin - 1e-9 && v <= o.xmax + 1e-9).forEach((v) => {
      g += '<line class="grid" x1="' + X(v).toFixed(1) + '" x2="' + X(v).toFixed(1) + '" y1="' + (H - m.b) + '" y2="' + (H - m.b + 5) + '"/>' +
        '<text class="tick" x="' + X(v).toFixed(1) + '" y="' + (H - m.b + 19) + '" text-anchor="middle">' + esc(o.xfmt ? o.xfmt(v) : String(v)) + '</text>';
    });
    o.lines.forEach((l) => {
      const x = X(l.x).toFixed(1);
      g += '<line class="ln s1 stick" x1="' + x + '" x2="' + x + '" y1="' + (H - m.b) + '" y2="' + Y(l.h).toFixed(1) + '"/>' +
        '<rect class="hit" x="' + (X(l.x) - 7).toFixed(1) + '" y="' + m.t + '" width="14" height="' + (H - m.t - m.b) + '" data-tip="' + esc(l.tip) + '"/>';
    });
    g += '<text class="axis-t" x="' + ((m.l + W - m.r) / 2).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(o.xtitle) + '</text>' +
      '<text class="axis-t" transform="translate(14 ' + ((m.t + H - m.b) / 2).toFixed(1) + ') rotate(-90)" text-anchor="middle">' + esc(o.ytitle || 'Relative height') + '</text>';
    return '<figure class="lab-chart"><div class="lab-plot"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label) + '">' + g + '</svg><div class="lab-tip" hidden></div></div>' +
      (o.caption ? '<figcaption>' + o.caption + '</figcaption>' : '') + '</figure>';
  }
  // o: { W, label, ytitle, levels: [{ e, name, occ }] } : levels within 1e-6 of each other are drawn side by side
  function levels(o) {
    const W = Math.min(o.W || 600, 560), n = o.levels.length, H = Math.max(220, Math.min(420, 60 + 34 * n)), m = { l: 96, r: 20, t: 16, b: 16 };
    const es = o.levels.map((l) => l.e), lo = Math.min.apply(null, es), hi = Math.max.apply(null, es);
    const Y = (v) => (hi > lo ? H - m.b - 8 - (v - lo) / (hi - lo) * (H - m.t - m.b - 16) : H / 2);
    const groups = [];
    o.levels.slice().sort((a, b) => a.e - b.e).forEach((l) => { const g0 = groups[groups.length - 1]; if (g0 && Math.abs(g0[0].e - l.e) < 1e-6 * Math.max(1, Math.abs(l.e))) g0.push(l); else groups.push([l]); });
    let g = '', lastY = Infinity;
    groups.forEach((grp) => {
      const y = Y(grp[0].e), k = grp.length, slot = Math.min(110, (W - m.l - m.r) / k), x0 = m.l + ((W - m.l - m.r) - slot * k) / 2;
      grp.forEach((l, i) => {
        const a = x0 + slot * i + slot * 0.18, b = x0 + slot * (i + 1) - slot * 0.18, cx = (a + b) / 2;
        g += '<line class="lvl" x1="' + a.toFixed(1) + '" x2="' + b.toFixed(1) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '"/>';
        for (let s = 0; s < (l.occ || 0); s++) {
          const ex = cx + (l.occ === 2 ? (s ? 6 : -6) : 0), up = s === 0;
          g += '<path class="spin" d="M' + ex.toFixed(1) + ' ' + (y + 9).toFixed(1) + 'V' + (y - 9).toFixed(1) + (up ? 'm-3.5 4.5l3.5 -4.5l3.5 4.5' : 'm0 18m-3.5 -4.5l3.5 4.5l3.5 -4.5') + '"/>';
        }
      });
      if (lastY - y >= 13) { g += '<text class="tick" x="' + (m.l - 10) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end">' + esc(grp[0].name) + '</text>'; lastY = y; }
    });
    g += '<text class="axis-t" transform="translate(14 ' + (H / 2).toFixed(1) + ') rotate(-90)" text-anchor="middle">' + esc(o.ytitle || 'Energy') + '</text>';
    return '<figure class="lab-chart lab-levels"><div class="lab-plot"><svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="' + esc(o.label) + '">' + g + '</svg></div>' +
      (o.caption ? '<figcaption>' + o.caption + '</figcaption>' : '') + '</figure>';
  }

  // =====================================================================================================================
  // 1. formulas, moles and composition
  // =====================================================================================================================
  const FORMULA = {
    name: 'formula', title: 'Formulas, moles and composition',
    summary: 'The molar mass of any formula, the mass of each element in it, and an amount converted among grams, moles and particles.',
    defaults: { f: 'Ca3(PO4)2', amt: 25, unit: 'g' },
    fields: ['f', 'amt', 'unit'], numeric: ['amt'],
    form: row(tfld('f', 'Formula', '', 'Brackets, hydrates (CuSO4.5H2O) and charges (SO4^2-) are read'), nfld('amt', 'Amount', 'min="0"'),
      sel('unit', 'Unit of the amount', [['g', 'grams'], ['mg', 'milligrams'], ['kg', 'kilograms'], ['mol', 'moles'], ['mmol', 'millimoles'], ['n', 'molecules or formula units']])),
    help: ['## Reading a formula',
      '',
      'A subscript counts the atoms of the element before it, and a subscript after a bracket multiplies everything inside. The molar mass is the sum of the atomic weights, each times its count:',
      '',
      '$$M = \\sum_i n_i A_i, \\qquad n = \\frac{m}{M}, \\qquad N = n N_\\mathrm{A}.$$',
      '',
      'The atomic weights are the standard values of the IUPAC commission, abridged to five significant figures, so a molar mass is good to about four or five figures. The mass percent of an element is the mass it brings to one mole, divided by the molar mass. A measured composition worked backward gives only the simplest whole-number ratio, the empirical formula.',
      '',
      'The monoisotopic mass is the mass of the molecule built from the most abundant isotope of each element. A mass spectrometer measures that, not the molar mass, which averages over all isotopes.'].join('\n'),
    compute(p, W) {
      const f = String(p.f || '').trim();
      if (!f) throw new Error('Enter a formula.');
      const cnt = C.parseFormula(f), Mm = C.molarMass(f), q = C.formulaCharge(f);
      const amt = need(p.amt, 'the amount', 0);
      const mol = p.unit === 'g' ? amt / Mm : p.unit === 'mg' ? amt / 1000 / Mm : p.unit === 'kg' ? amt * 1000 / Mm : p.unit === 'mol' ? amt : p.unit === 'mmol' ? amt / 1000 : amt / C.N_A;
      const pc = C.percentComposition(f), els = Object.keys(cnt).sort((a, b) => pc[b] - pc[a]);
      const rows = els.map((s) => [esc(s === 'D' ? 'D (deuterium)' : s), num(cnt[s], 0), num(C.atomicWeight(s), s === 'D' ? 4 : 3), num(C.atomicWeight(s) * cnt[s], 3), num(pc[s], 2) + '%', sig(mol * cnt[s], 4)]);
      let extra = '';
      try { extra += '<li>Monoisotopic mass: <b>' + num(C.monoisotopicMass(f), 4) + ' u</b>' + (q ? ' for the ion' : '') + '.</li>'; } catch (e) { /* no isotope data for an element */ }
      try { if (!q && cnt.C) extra += '<li>Degrees of unsaturation (rings plus π bonds): <b>' + num(C.unsaturation(f), 1).replace('.0', '') + '</b>.</li>'; } catch (e) { /* not defined for these elements */ }
      const bars = Vz.barChart({ W: W, label: 'Mass percent of each element in ' + f, x: { title: 'Element' }, y: { ticks: yTicks(0, Math.max.apply(null, els.map((s) => pc[s])), W), fmt: (v) => v + '%', title: 'Mass percent' },
        bars: els.map((s) => ({ name: s, v: pc[s], tip: s + ': ' + num(pc[s], 2) + '%' })) });
      return {
        html: stats([stat(num(Mm, Mm < 100 ? 3 : 2), 'g/mol, molar mass of ' + fhtml(f)), stat(sig(mol, 4), 'mol'), stat(sig(mol * Mm, 4), 'g'), stat(sig(mol * C.N_A, 4), 'molecules or formula units')]) +
          '<div class="sim-eq">' + tex('M = ' + els.map((s) => (cnt[s] !== 1 ? cnt[s] + '(' : '') + C.atomicWeight(s) + (cnt[s] !== 1 ? ')' : '')).join(' + ') + ' = ' + Mm.toFixed(3) + '\\ \\text{g/mol}') + '</div>' +
          (els.length > 1 ? bars : '') + table(['Element', 'Atoms', 'Atomic weight', 'Grams in one mole', 'Mass percent', 'Moles in the amount'], rows) +
          (extra ? '<ul class="sim-list">' + extra + '</ul>' : '') + (q ? note('The charge of ' + (q > 0 ? '+' : MINUS) + Math.abs(q) + ' is read but does not change the molar mass at this precision: an electron has a mass of 0.00055 u.') : ''),
        python: ['import chem', '', 'f = ' + pys(f), 'M = chem.molar_mass(f)', 'print(round(M, 3), "g/mol")', 'print(chem.percent_composition(f))',
          'n = ' + (p.unit === 'g' ? pyf(amt) + ' / M' : p.unit === 'mg' ? pyf(amt) + ' / 1000 / M' : p.unit === 'kg' ? pyf(amt) + ' * 1000 / M' : p.unit === 'mol' ? pyf(amt) : p.unit === 'mmol' ? pyf(amt) + ' / 1000' : pyf(amt) + ' / chem.AVOGADRO'),
          'print(n, "mol;", n * M, "g;", n * chem.AVOGADRO, "particles")'].join('\n'),
      };
    },
  };

  // =====================================================================================================================
  // 2. balancing equations and yields
  // =====================================================================================================================
  const BALANCE = {
    name: 'balance', title: 'Balancing equations and yields',
    summary: 'Balance an equation, ions and charges included, then find the limiting reactant, the theoretical yield and what is left over.',
    defaults: { eq: 'Fe2O3 + CO -> Fe + CO2', masses: 'Fe2O3 = 150\nCO = 100', actual: '' },
    fields: ['eq', 'masses', 'actual'], numeric: ['actual'],
    form: row(wide(tfld('eq', 'Equation, unbalanced', '', 'Put a space on each side of every plus sign, so that a charge is not mistaken for one: MnO4^- + Fe^2+ + H+ -> Mn^2+ + Fe^3+ + H2O'))) +
      row(area('masses', 'Grams of reactants you start with (optional)', 3, 'One on each line, as Fe2O3 = 150. A reactant you leave out is taken to be in excess.'),
        nfld('actual', 'Actual yield of the first product (g)', 'min="0"', 'optional, for a percent yield')),
    help: ['## Balancing, then counting in moles',
      '',
      'A balanced equation has the same number of atoms of each element, and the same total charge, on both sides. This page finds the smallest whole-number coefficients by solving those conditions as a set of linear equations. If it reports more than one independent way to balance, the equation mixes two reactions that can run in any proportion, and it has no single answer.',
      '',
      'With starting masses, each reactant is converted to moles and divided by its coefficient:',
      '',
      '$$\\text{extent} = \\frac{m/M}{\\text{coefficient}}.$$',
      '',
      'The reactant with the smallest extent runs out first: it is the limiting reactant, and it sets the theoretical yield of every product. A percent yield compares what was isolated with that limit.'].join('\n'),
    compute(p) {
      const eq = String(p.eq || '').trim();
      if (!eq) throw new Error('Enter an equation.');
      const sides = C.splitEquation(eq), ab = C.balanceCoefficients(eq), left = sides[0], right = sides[1];
      const fmt = (k, s) => (k !== 1 ? k + ' ' : '') + fhtml(s);
      const shown = left.map((s, i) => fmt(ab[0][i], s)).join(' + ') + ' → ' + right.map((s, i) => fmt(ab[1][i], s)).join(' + ');
      const els = {};
      left.concat(right).forEach((s) => Object.keys(C.parseFormula(s)).forEach((e1) => { els[e1] = 1; }));
      const tally = (names, coefs, e1) => names.reduce((t, s, i) => t + coefs[i] * (C.parseFormula(s)[e1] || 0), 0);
      const rows = Object.keys(els).sort().map((e1) => [esc(e1), num(tally(left, ab[0], e1), 0), num(tally(right, ab[1], e1), 0)]);
      const qL = left.reduce((t, s, i) => t + ab[0][i] * C.formulaCharge(s), 0), qR = right.reduce((t, s, i) => t + ab[1][i] * C.formulaCharge(s), 0);
      if (qL || qR) rows.push(['Charge', (qL > 0 ? '+' : qL < 0 ? MINUS : '') + Math.abs(qL), (qR > 0 ? '+' : qR < 0 ? MINUS : '') + Math.abs(qR)]);
      let html = '<p class="sim-big">' + shown + '</p>' + table(['Count', 'Left side', 'Right side'], rows);
      let py = ['import chem', '', 'eq = ' + pys(eq), 'print(chem.balance(eq))'];
      const masses = assigns(p.masses, 'the starting masses');
      const given = Object.keys(masses);
      if (given.length) {
        given.forEach((s) => { if (left.indexOf(s) < 0) throw new Error(s + ' is not a reactant of the equation as you typed it. Reactants: ' + left.join(', ') + '.'); if (!(masses[s] > 0)) throw new Error('The mass of ' + s + ' must be greater than zero.'); });
        const ext = {};
        given.forEach((s) => { ext[s] = masses[s] / C.molarMass(s) / ab[0][left.indexOf(s)]; });
        const lim = given.reduce((a, b) => (ext[b] < ext[a] ? b : a)), xi = ext[lim];
        html += '<h3 class="sim-h">Starting from the masses given</h3>' +
          table(['Reactant', 'Grams', 'Molar mass', 'Moles', 'Moles ÷ coefficient', 'Left over (g)'], given.map((s) => [fhtml(s) + (s === lim ? ' <b>(limiting)</b>' : ''), sig(masses[s], 4), num(C.molarMass(s), 2), sig(masses[s] / C.molarMass(s), 4), sig(ext[s], 4),
            sig(Math.max(0, masses[s] - xi * ab[0][left.indexOf(s)] * C.molarMass(s)), 4)])) +
          table(['Product', 'Moles', 'Theoretical yield (g)'], right.map((s, i) => [fhtml(s), sig(xi * ab[1][i], 4), sig(xi * ab[1][i] * C.molarMass(s), 4)]));
        const ty = xi * ab[1][0] * C.molarMass(right[0]);
        if (p.actual !== '' && isFinite(p.actual)) html += '<p>Percent yield of ' + fhtml(right[0]) + ': ' + sig(p.actual, 4) + ' g ÷ ' + sig(ty, 4) + ' g = <b>' + num(100 * p.actual / ty, 1) + '%</b>' + (p.actual > ty * 1.0005 ? ' (more than the theoretical yield: the product is impure or wet, or a number is wrong)' : '') + '.</p>';
        py = py.concat(['masses = {' + given.map((s) => pys(s) + ': ' + pyf(masses[s])).join(', ') + '}', 'grams, limiting = chem.theoretical_yield(eq, masses, ' + pys(right[0]) + ')', 'print(round(grams, 3), "g of ' + right[0] + '; limiting reactant:", limiting)']);
        if (p.actual !== '' && isFinite(p.actual)) py.push('print(round(chem.percent_yield(' + pyf(p.actual) + ', grams), 1), "percent yield")');
      }
      return { html: html, python: py.join('\n') };
    },
  };

  // =====================================================================================================================
  // 3. equilibrium
  // =====================================================================================================================
  // "N2(g) + 3 H2(g) = 2 NH3(g)" -> [{ name, nu, out }] ; a species marked (s) or (l) is left out of the quotient
  function parseReaction(text) {
    const t = String(text || '');
    const arrow = ['<=>', '<->', '->', '\u2192', '\u21cc', '\u2194', '='].find((a) => t.indexOf(a) >= 0);
    if (!arrow) throw new Error('Write the reaction with an arrow or an equals sign between reactants and products.');
    const k = t.indexOf(arrow), out = [];
    [[t.slice(0, k), -1], [t.slice(k + arrow.length), 1]].forEach((side) => {
      const terms = (side[0].indexOf(' + ') >= 0 ? side[0].split(' + ') : [side[0]]).map((s) => s.trim()).filter(Boolean);
      if (!terms.length) throw new Error('One side of the reaction is empty.');
      terms.forEach((term) => {
        const m = /^(\d+(?:\.\d+)?)?\s*(.+?)\s*(\((s|l|g|aq)\))?$/.exec(term);
        const name = m[2].trim(), coef = m[1] ? Number(m[1]) : 1;
        if (!name || !(coef > 0)) throw new Error('Cannot read the term "' + term + '".');
        if (out.some((x) => x.name === name)) throw new Error(name + ' appears twice; write each species once.');
        out.push({ name: name, nu: side[1] * coef, phase: m[4] || '', out: m[4] === 's' || m[4] === 'l' });
      });
    });
    return out;
  }
  const EQUIL = {
    name: 'equil', title: 'Equilibrium',
    summary: 'Where a reaction comes to rest: the reaction quotient against K, the direction of change, and the equilibrium amounts in a start, change, equilibrium table.',
    defaults: { rx: 'N2(g) + 3 H2(g) = 2 NH3(g)', K: 0.5, start: 'N2 = 1.0\nH2 = 3.0\nNH3 = 0' },
    fields: ['rx', 'K', 'start'], numeric: ['K'],
    form: row(wide(tfld('rx', 'Balanced reaction', '', 'Write the coefficients. Mark a pure solid (s) or liquid (l) to leave it out of the quotient: CaCO3(s) = CaO(s) + CO2(g)'))) +
      row(nfld('K', 'Equilibrium constant K', 'min="0"', 'for concentrations in mol/L or pressures in bar, as your table gives it'),
        area('start', 'Starting concentrations or pressures', 4, 'One species on each line, as N2 = 1.0. A species you leave out starts at zero.')),
    help: ['## Start, change, equilibrium',
      '',
      'For a reaction $a\\mathrm{A} + b\\mathrm{B} \\rightleftharpoons c\\mathrm{C} + d\\mathrm{D}$ the reaction quotient has the same form as the equilibrium constant, with the amounts of the moment in place of the equilibrium amounts:',
      '',
      '$$Q = \\frac{[\\mathrm{C}]^c[\\mathrm{D}]^d}{[\\mathrm{A}]^a[\\mathrm{B}]^b}.$$',
      '',
      'If $Q < K$ the reaction runs forward; if $Q > K$ it runs in reverse. Every amount changes by its coefficient times one unknown, the extent $x$, and the equilibrium condition $Q(x) = K$ fixes $x$. By hand that is a quadratic for the simplest cases and worse for the rest; this page solves it numerically, with no small-$x$ approximation, and checks the answer by putting it back into $Q$.',
      '',
      'Pure solids and liquids do not appear in $Q$: their activity is 1 while any is present. Amounts are treated as ideal, so in concentrated or ionic solutions the real answer differs.'].join('\n'),
    compute(p, W) {
      const sp = parseReaction(p.rx), K = pos(p.K, 'the equilibrium constant');
      const start = assigns(p.start, 'the starting amounts');
      Object.keys(start).forEach((s) => { if (!sp.some((x) => x.name === s)) throw new Error(s + ' is not in the reaction as you typed it. Species: ' + sp.map((x) => x.name).join(', ') + '.'); if (start[s] < 0) throw new Error('A starting amount cannot be negative.'); });
      const inQ = sp.filter((x) => !x.out);
      if (!inQ.some((x) => x.nu < 0) && !inQ.some((x) => x.nu > 0)) throw new Error('Every species is a pure solid or liquid, so there is no quotient to solve.');
      const nu = {}, c0 = {};
      inQ.forEach((x) => { nu[x.name] = x.nu; c0[x.name] = start[x.name] || 0; });
      const zeroP = inQ.some((x) => x.nu > 0 && c0[x.name] === 0), zeroR = inQ.some((x) => x.nu < 0 && c0[x.name] === 0);
      const Q0 = zeroP && zeroR ? NaN : zeroP ? 0 : zeroR ? Infinity : C.quotient(c0, nu);
      let eqm;
      if (!inQ.some((x) => x.nu < 0) || !inQ.some((x) => x.nu > 0)) {
        // only one side appears in Q (a solid decomposing to a gas, say): the amounts are fixed by K alone
        const one = inQ.length === 1 ? inQ[0] : null;
        if (!one) throw new Error('With solids or liquids on one whole side, this page solves the case of a single species in the quotient.');
        eqm = {}; eqm[one.name] = Math.pow(K, 1 / one.nu);
      } else eqm = C.equilibrium(K, c0, nu);
      const first = inQ[0], xi = (eqm[first.name] - c0[first.name]) / first.nu;
      const dir = Math.abs(xi) < 1e-12 * Math.max(1, Math.abs(c0[first.name])) ? 'already at equilibrium' : xi > 0 ? 'forward, toward products' : 'in reverse, toward reactants';
      const rows = sp.map((x) => (x.out ? [fhtml(x.name) + ' (' + x.phase + ')', num(Math.abs(x.nu), 0), '–', (x.nu * xi > 0 ? '+' : MINUS) + sig(Math.abs(x.nu * xi), 4), 'pure ' + (x.phase === 's' ? 'solid' : 'liquid') + ', not in Q']
        : [fhtml(x.name), String(Math.abs(x.nu)), sig(c0[x.name], 4), (eqm[x.name] - c0[x.name] >= 0 ? '+' : MINUS) + sig(Math.abs(eqm[x.name] - c0[x.name]), 4), '<b>' + sig(eqm[x.name], 4) + '</b>']));
      const Qe = C.quotient(eqm, nu);
      const bars = Vz.barChart({ W: W, label: 'Equilibrium amounts', x: { title: 'Species' }, y: { ticks: yTicks(0, Math.max.apply(null, inQ.map((x) => Math.max(c0[x.name], eqm[x.name]))), W), fmt: tf, title: 'Amount at equilibrium' },
        bars: inQ.map((x) => ({ name: x.name, v: eqm[x.name], tip: x.name + ': ' + sigText(c0[x.name], 4) + ' at the start, ' + sigText(eqm[x.name], 4) + ' at equilibrium', hl: x.nu > 0 })) });
      const qexpr = (side) => inQ.filter((x) => x.nu * side > 0).map((x) => '[\\mathrm{' + x.name.replace(/(\d+)/g, '_{$1}').replace(/\^/g, '') + '}]' + (Math.abs(x.nu) !== 1 ? '^{' + Math.abs(x.nu) + '}' : '')).join('') || '1';
      return {
        html: stats([stat(isNaN(Q0) ? 'undefined' : Q0 === Infinity ? '∞' : sig(Q0, 3), 'Q at the start'), stat(sig(K, 3), 'K'), stat(sig(Math.abs(xi), 4), 'extent of change x'), stat(sig(Qe, 3), 'Q at the answer (should equal K)')]) +
          '<p>The reaction runs <b>' + dir + '</b>.</p><div class="sim-eq">' + tex('Q = \\frac{' + qexpr(1) + '}{' + qexpr(-1) + '}') + '</div>' +
          table(['Species', 'Coefficient', 'Start', 'Change', 'Equilibrium'], rows) + bars +
          note('Blue bars are reactants and orange bars are products. Amounts are in the units you entered; K must be in the matching form (Kc for mol/L, Kp for pressures).'),
        python: ['import chem', '', 'K = ' + pyf(K), 'start = {' + inQ.map((x) => pys(x.name) + ': ' + pyf(c0[x.name])).join(', ') + '}', 'nu = {' + inQ.map((x) => pys(x.name) + ': ' + pyf(x.nu)).join(', ') + '}   # negative for reactants',
          inQ.some((x) => x.nu < 0) && inQ.some((x) => x.nu > 0) ? 'print(chem.equilibrium(K, start, nu))' : 'print(K ** (1 / ' + pyf(inQ[0].nu) + '))'].join('\n'),
      };
    },
  };

  // =====================================================================================================================
  // 4. acids, bases and buffers
  // =====================================================================================================================
  const pkList = (text) => { const v = numbers(text, 'the pKa values', 1); if (v.length > 3) throw new Error('Enter at most three pKa values.'); for (let i = 1; i < v.length; i++) if (v[i] <= v[i - 1]) throw new Error('Write the pKa values in rising order.'); return v; };
  // the names of the species of an acid system, from the fully protonated form down
  function speciesNames(n, z0) {
    const out = [];
    for (let j = 0; j <= n; j++) {
      const hs = n - j, q = z0 - j;
      out.push((hs ? 'H' + (hs > 1 ? '<sub>' + hs + '</sub>' : '') : '') + (z0 > 0 ? 'B' : 'A') + (q ? '<sup>' + (Math.abs(q) > 1 ? Math.abs(q) : '') + (q > 0 ? '+' : MINUS) + '</sup>' : ''));
    }
    return out;
  }
  // the same names in plain text, for a chart legend: H₂A, HA⁻, A²⁻
  const SUBS = '₀₁₂₃₄₅₆₇₈₉', SUPS = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', '+': '⁺', '\u2212': '⁻' };
  const plainName = (s) => s.replace(/<sub>(\d+)<\/sub>/g, (m, d) => d.split('').map((c0) => SUBS[+c0]).join('')).replace(/<sup>([^<]*)<\/sup>/g, (m, t) => t.split('').map((c0) => SUPS[c0] || c0).join(''));
  const ACID = {
    name: 'acid', title: 'Acids, bases and buffers',
    summary: 'The pH of an acid, a base, a salt or a buffer from the charge balance, with no approximations, and the share of each species across the pH scale.',
    defaults: { kind: 'ha', pk: '4.76', c1: 0.10, c2: 0.10 },
    fields: ['kind', 'pk', 'c1', 'c2'], numeric: ['c1', 'c2'],
    form: row(sel('kind', 'Solution', [['ha', 'weak acid'], ['b', 'weak base'], ['naa', 'salt of a weak acid (sodium salt)'], ['bhcl', 'salt of a weak base (chloride)'], ['buf', 'buffer: weak acid and its sodium salt'],
      ['bbuf', 'buffer: weak base and its chloride'], ['amph', 'amphiprotic salt (NaHA of a diprotic acid)'], ['sa', 'strong acid'], ['sb', 'strong base']]),
      tfld('pk', 'pKa value or values', '', 'One to three, rising, with commas. For a base, the pKa of its conjugate acid'),
      nfld('c1', 'Concentration (mol/L)', 'min="0"'), nfld('c2', 'Concentration of the salt (mol/L)', 'min="0"', 'buffers only')),
    help: ['## One method for every case',
      '',
      'Each solution here is solved the same way. Every acid system is split among its protonation states by the fractions $\\alpha_j$, which depend only on the pH and the pKa values, and the pH is the one value at which the solution is electrically neutral:',
      '',
      '$$[\\mathrm{H^+}] + \\sum(\\text{positive ions}) = [\\mathrm{OH^-}] + \\sum(\\text{negative ions}).$$',
      '',
      'Textbook formulas are approximations to that balance. For a weak acid, $[\\mathrm{H^+}] \\approx \\sqrt{K_\\mathrm{a} C}$ ignores the acid that ionizes and the water; for a buffer, the Henderson-Hasselbalch equation $\\mathrm{pH} = \\mathrm{p}K_\\mathrm{a} + \\log([\\mathrm{A^-}]/[\\mathrm{HA}])$ takes the amounts mixed as the amounts present. The page prints the approximation beside the exact value, so you can see when it is safe: usually when the acid is neither very dilute nor fairly strong.',
      '',
      'For a base, give the pKa of the conjugate acid: at 25 °C, $\\mathrm{p}K_\\mathrm{a} = 14.00 - \\mathrm{p}K_\\mathrm{b}$. Activities are taken as concentrations and $K_\\mathrm{w} = 1.0 \\times 10^{-14}$.'].join('\n'),
    after(p) { const c2 = $('#t-c2'), pk = $('#t-pk'); if (c2) c2.disabled = !(p.kind === 'buf' || p.kind === 'bbuf'); if (pk) pk.disabled = p.kind === 'sa' || p.kind === 'sb'; },
    compute(p, W) {
      const kind = p.kind, c1 = pos(p.c1, 'the concentration');
      if (kind === 'sa' || kind === 'sb') {
        const pH = kind === 'sa' ? C.pHStrong(c1, 0) : C.pHStrong(0, c1);
        return { html: stats([stat(num(pH, 2), 'pH'), stat(sig(Math.pow(10, -pH), 3), '[H<sup>+</sup>], mol/L'), stat(sig(C.KW / Math.pow(10, -pH), 3), '[OH<sup>' + MINUS + '</sup>], mol/L')]) +
          note('A strong ' + (kind === 'sa' ? 'acid' : 'base') + ' is taken as fully ionized. The ionization of water is included, which matters only below about 10<sup>' + MINUS + '6</sup> mol/L.'),
          python: ['import chem', '', 'print(round(chem.pH_strong(' + (kind === 'sa' ? 'c_acid=' : 'c_base=') + pyf(c1) + '), 2))'].join('\n') };
      }
      const pk = pkList(p.pk), n = pk.length;
      if (kind === 'amph' && n < 2) throw new Error('An amphiprotic salt needs the two pKa values of its diprotic acid.');
      const base = kind === 'b' || kind === 'bhcl' || kind === 'bbuf', z0 = base ? n : 0;
      const c2 = kind === 'buf' || kind === 'bbuf' ? pos(p.c2, 'the concentration of the salt') : 0;
      let Ct = c1, strong = 0, what = '';
      if (kind === 'ha') what = 'the acid, added fully protonated';
      else if (kind === 'b') what = 'the base, added with no extra protons';
      else if (kind === 'naa') { strong = n * c1; what = 'the fully deprotonated salt, with ' + (n > 1 ? n + ' sodium ions' : 'one sodium ion') + ' each'; }
      else if (kind === 'bhcl') { strong = -n * c1; what = 'the fully protonated base, with ' + (n > 1 ? n + ' chloride ions' : 'one chloride ion') + ' each'; }
      else if (kind === 'buf') { Ct = c1 + c2; strong = c2; what = 'the acid and its singly deprotonated sodium salt'; }
      else if (kind === 'bbuf') { Ct = c1 + c2; strong = -c2; what = 'the base and its singly protonated chloride'; }
      else if (kind === 'amph') { strong = c1; what = 'the salt NaHA'; }
      const pH = C.pHSolution([[Ct, pk, z0]], strong), al = C.alpha(pH, pk), names = speciesNames(n, z0);
      const tiles = [stat(num(pH, 2), 'pH'), stat(sig(Math.pow(10, -pH), 3), '[H<sup>+</sup>], mol/L')];
      let approx = '';
      if (kind === 'ha') { const a = -Math.log10(Math.sqrt(Math.pow(10, -pk[0]) * c1)); approx = 'The shortcut √(K<sub>a</sub>C) gives pH ' + num(a, 2) + '; the exact value is ' + num(pH, 2) + '.'; tiles.push(stat(num(100 * (1 - al[0]), 2) + '%', 'of the acid ionized')); }
      else if (kind === 'b') { const a = 14 + Math.log10(Math.sqrt(C.KW / Math.pow(10, -pk[n - 1]) * c1)); approx = 'The shortcut √(K<sub>b</sub>C) gives pH ' + num(a, 2) + '; the exact value is ' + num(pH, 2) + '.'; tiles.push(stat(num(100 * (1 - al[n]), 2) + '%', 'of the base protonated')); }
      else if (kind === 'buf') { const a = pk[0] + Math.log10(c2 / c1); approx = 'The Henderson-Hasselbalch equation gives pH ' + num(a, 2) + '; the exact value is ' + num(pH, 2) + '.'; tiles.push(stat(sig(C.bufferCapacity(pH, Ct, pk[0]), 3), 'buffer capacity, mol/L per pH unit')); }
      else if (kind === 'bbuf') { const a = pk[n - 1] + Math.log10(c1 / c2); approx = 'The Henderson-Hasselbalch equation gives pH ' + num(a, 2) + '; the exact value is ' + num(pH, 2) + '.'; tiles.push(stat(sig(C.bufferCapacity(pH, Ct, pk[n - 1]), 3), 'buffer capacity, mol/L per pH unit')); }
      else if (kind === 'amph') approx = 'The shortcut ½(pK<sub>a1</sub> + pK<sub>a2</sub>) gives pH ' + num((pk[0] + pk[1]) / 2, 2) + '; the exact value is ' + num(pH, 2) + '.';
      const cls = ['s1', 's2', 's3', 's4'], series = names.map((nm, j) => ({ name: plainName(nm), cls: cls[j], pts: [] }));
      for (let x = 0; x <= 14.0001; x += 0.1) { const a = C.alpha(x, pk); a.forEach((f, j) => series[j].pts.push({ x: x, y: f })); }
      const chart = Vz.lineChart({ W: W, label: 'Fraction of each species against pH', x: { min: 0, max: 14, ticks: ticksFor(0, 14, W, 7), title: 'pH' }, y: { ticks: [0, 0.25, 0.5, 0.75, 1], fmt: tf, title: 'Fraction of the total' },
        series: series, vrefs: [{ x: pH, label: 'this solution' }], caption: 'Each curve is one protonation state. Two neighbors cross at a pKa, where they are present in equal amounts.' });
      return {
        html: stats(tiles) + '<p>Entered as ' + what + ', ' + sig(Ct, 3) + ' mol/L in all. ' + approx + '</p>' + chart +
          table(['Species', 'Fraction', 'Concentration (mol/L)'], names.map((nm, j) => [nm, sig(al[j], 3), sig(al[j] * Ct, 3)])),
        python: ['import chem', '', '# (total concentration, pKa values, charge of the fully protonated form); strong = net charge of the ions that do not react',
          'pH = chem.pH_solution([(' + pyf(Ct) + ', ' + pyl(pk) + ', ' + z0 + ')], strong=' + pyf(strong) + ')', 'print(round(pH, 2))', 'print(chem.alpha(pH, ' + pyl(pk) + '))'].join('\n'),
      };
    },
  };

  // =====================================================================================================================
  // 5. titration curves
  // =====================================================================================================================
  const TITR = {
    name: 'titration', title: 'Titration curves',
    summary: 'The whole curve of an acid-base titration, point by point from the charge balance: equivalence points, buffer regions, and whether an indicator would change color in the right place.',
    defaults: { kind: 'wa', pk: '4.76', ca: 0.100, va: 25.0, ct: 0.100, at: 12.5, lo: 8.3, hi: 10.0 },
    fields: ['kind', 'pk', 'ca', 'va', 'ct', 'at', 'lo', 'hi'], numeric: ['ca', 'va', 'ct', 'at', 'lo', 'hi'],
    form: row(sel('kind', 'Titration', [['sa', 'strong acid with strong base'], ['wa', 'weak acid with strong base'], ['sb', 'strong base with strong acid'], ['wb', 'weak base with strong acid']]),
      tfld('pk', 'pKa value or values', '', 'weak analytes: one to three, rising. For a base, of its conjugate acid'),
      nfld('ca', 'Analyte concentration (mol/L)', 'min="0"'), nfld('va', 'Analyte volume (mL)', 'min="0"')) +
      row(nfld('ct', 'Titrant concentration (mol/L)', 'min="0"'), nfld('at', 'Read the pH at this volume (mL)', 'min="0"', 'optional'),
        nfld('lo', 'Indicator range: from pH', '', 'optional, from your table'), nfld('hi', 'to pH', '')),
    help: ['## Four regions of a curve',
      '',
      'Take a weak acid titrated with sodium hydroxide. **Before any base** the flask holds the weak acid alone. **Up to the equivalence point** it is a buffer of the acid and its conjugate base; halfway there the two are equal and $\\mathrm{pH} = \\mathrm{p}K_\\mathrm{a}$. **At the equivalence point** the acid is used up and the flask holds its salt, whose anion is a weak base, so the pH is above 7. **Beyond it** the excess hydroxide sets the pH.',
      '',
      '$$V_\\mathrm{eq} = \\frac{n\\,C_\\mathrm{analyte}V_\\mathrm{analyte}}{C_\\mathrm{titrant}}$$',
      '',
      'for the $n$th proton. This page does not switch formulas from region to region: it solves the charge balance at every volume, which is why the curve is smooth through the points where the regional formulas break down.',
      '',
      'An indicator suits a titration when its color-change range falls on the steep part of the curve. Enter the range from your table: the page reports the volumes at which the curve enters and leaves it, and how far those are from the equivalence point.'].join('\n'),
    after(p) { const pk = $('#t-pk'); if (pk) pk.disabled = p.kind === 'sa' || p.kind === 'sb'; },
    compute(p, W) {
      const kind = p.kind, weak = kind === 'wa' || kind === 'wb', titrant = kind === 'sa' || kind === 'wa' ? 'base' : 'acid';
      const ca = pos(p.ca, 'the analyte concentration'), va = pos(p.va, 'the analyte volume'), ct = pos(p.ct, 'the titrant concentration');
      const pk = weak ? pkList(p.pk) : [], n = Math.max(1, pk.length);
      const pHat = (v) => C.titrationPH(ca, va, ct, v, pk, titrant);
      const veq = []; for (let k = 1; k <= n; k++) veq.push(k * ca * va / ct);
      const vmax = Math.max(veq[n - 1] * 1.6, veq[n - 1] + 5 * veq[0] / 10), pts = [];
      const N = 400;
      for (let i = 0; i <= N; i++) { const v = vmax * i / N; pts.push({ x: v, y: pHat(v) }); }
      veq.forEach((v) => { for (let d = -0.02; d <= 0.0201; d += 0.002) { const x = v * (1 + d); if (x >= 0 && x <= vmax) pts.push({ x: x, y: pHat(x) }); } });
      pts.sort((a, b) => a.x - b.x);
      const tiles = veq.map((v, k) => stat(num(v, 2) + ' mL', (n > 1 ? ['first', 'second', 'third'][k] + ' ' : '') + 'equivalence point, pH ' + num(pHat(v), 2)));
      const rows = [['Start', '0', num(pHat(0), 2)]];
      veq.forEach((v, k) => {
        const half = (k ? veq[k - 1] : 0) + (v - (k ? veq[k - 1] : 0)) / 2;
        rows.push([(n > 1 ? ['First', 'Second', 'Third'][k] + ' h' : 'H') + 'alf-equivalence point', num(half, 2), num(pHat(half), 2) + (weak ? ' (pK<sub>a</sub> ' + num(titrant === 'base' ? pk[k] : pk[n - 1 - k], 2) + ')' : '')]);
        rows.push([(n > 1 ? ['First', 'Second', 'Third'][k] + ' e' : 'E') + 'quivalence point', num(v, 2), '<b>' + num(pHat(v), 2) + '</b>']);
      });
      rows.push(['Well past the end', num(vmax, 2), num(pHat(vmax), 2)]);
      if (p.at !== '' && isFinite(p.at) && p.at >= 0) { tiles.push(stat(num(pHat(p.at), 2), 'pH at ' + num(p.at, 2) + ' mL')); rows.push(['Your volume', num(p.at, 2), num(pHat(p.at), 2)]); }
      let ind = '';
      const refs = [];
      if (p.lo !== '' && p.hi !== '' && isFinite(p.lo) && isFinite(p.hi)) {
        const lo = Math.min(p.lo, p.hi), hi = Math.max(p.lo, p.hi);
        refs.push({ y: lo, label: 'indicator from ' + lo }, { y: hi, label: 'to ' + hi });
        // the volume at which the (monotonic) curve reaches a pH
        const cross = (target) => { const f = (v) => pHat(v) - target, a = f(0), b = f(vmax); return (a > 0) === (b > 0) ? null : C.bisect(f, 0, vmax, 1e-10); };
        const v1 = cross(titrant === 'base' ? lo : hi), v2 = cross(titrant === 'base' ? hi : lo), last = veq[n - 1];
        const near = veq.reduce((a, b) => (Math.abs(b - (v1 == null ? last : v1)) < Math.abs(a - (v1 == null ? last : v1)) ? b : a));
        if (v1 == null || v2 == null) ind = 'The curve does not pass through the whole indicator range, so this indicator would not show a complete color change.';
        else ind = 'The indicator starts to change at ' + num(v1, 2) + ' mL and finishes at ' + num(v2, 2) + ' mL. Against the equivalence point at ' + num(near, 2) + ' mL that is ' + num(100 * (v1 - near) / near, 2) + '% to ' + num(100 * (v2 - near) / near, 2) + '%' +
          (Math.max(Math.abs(v1 - near), Math.abs(v2 - near)) / near <= 0.002 ? ': within 0.2%, a sharp end point.' : Math.max(Math.abs(v1 - near), Math.abs(v2 - near)) / near <= 0.01 ? ': within 1%.' : ': the color change is spread out or misplaced, so this indicator is a poor choice here.');
      }
      const chart = Vz.lineChart({ W: W, label: 'Titration curve: pH against volume of titrant', x: { min: 0, max: vmax, ticks: ticksFor(0, vmax, W), title: 'Volume of titrant added (mL)' },
        y: { ticks: [0, 2, 4, 6, 8, 10, 12, 14], fmt: tf, title: 'pH' }, series: [{ name: 'pH', cls: 's1', pts: pts }], refs: refs, vrefs: veq.map((v) => ({ x: v, label: 'eq.' })),
        hits: Array.from({ length: 41 }, (_, i) => ({ x: vmax * i / 40, tip: num(vmax * i / 40, 2) + ' mL: pH ' + num(pHat(vmax * i / 40), 2) })) });
      return {
        html: stats(tiles) + chart + (ind ? '<p>' + ind + '</p>' : '') + table(['Point', 'Volume (mL)', 'pH'], rows),
        python: ['import chem', '', 'for v in [' + [0].concat(veq.map((v) => v / 2), veq, [vmax]).map((v) => pyf(Math.round(v * 1000) / 1000)).join(', ') + ']:',
          '    pH = chem.titration_pH(' + pyf(ca) + ', ' + pyf(va) + ', ' + pyf(ct) + ', v, pKas=' + pyl(pk) + ", titrant='" + titrant + "')", '    print(v, "mL:", round(pH, 2))'].join('\n'),
      };
    },
  };

  // =====================================================================================================================
  // 6. reaction kinetics
  // =====================================================================================================================
  const KIN = {
    name: 'kinetics', title: 'Reaction kinetics',
    summary: 'Find the order of a reaction and its rate constant from concentrations measured over time, or an activation energy from rate constants at several temperatures.',
    defaults: { mode: 'order', data: '0, 0.500\n10, 0.389\n20, 0.303\n30, 0.236\n40, 0.184\n60, 0.112', unit: 's', arr: '283, 3.52e-7\n293, 1.76e-6\n303, 8.04e-6\n313, 3.37e-5', tq: 298.15 },
    fields: ['mode', 'data', 'unit', 'arr', 'tq'], numeric: ['tq'],
    form: row(sel('mode', 'Work out', [['order', 'the order and rate constant'], ['arr', 'the activation energy']]), tfld('unit', 'Unit of time', '', 'for the labels')) +
      row(area('data', 'Time, concentration (mol/L)', 6, 'One measurement on each line'), area('arr', 'Temperature (K), rate constant', 6, 'One pair on each line, for the activation energy'), nfld('tq', 'Predict k at this temperature (K)', 'min="1"', 'optional')),
    help: ['## Three straight lines',
      '',
      'Each simple rate law, once integrated, turns one function of the concentration into a straight line against time:',
      '',
      '| Order | Rate law | Straight line | Slope | Half-life |',
      '| --- | --- | --- | --- | --- |',
      '| 0 | $-\\mathrm{d}[\\mathrm{A}]/\\mathrm{d}t = k$ | $[\\mathrm{A}]$ against $t$ | $-k$ | $[\\mathrm{A}]_0/2k$ |',
      '| 1 | $-\\mathrm{d}[\\mathrm{A}]/\\mathrm{d}t = k[\\mathrm{A}]$ | $\\ln[\\mathrm{A}]$ against $t$ | $-k$ | $\\ln 2/k$ |',
      '| 2 | $-\\mathrm{d}[\\mathrm{A}]/\\mathrm{d}t = k[\\mathrm{A}]^2$ | $1/[\\mathrm{A}]$ against $t$ | $+k$ | $1/k[\\mathrm{A}]_0$ |',
      '',
      'The page fits all three and reports how straight each one is. Follow the reaction for at least two half-lives before trusting the choice: over a short stretch all three plots look straight. A larger $r^2$ points to the order; it does not prove a mechanism.',
      '',
      'For the temperature dependence, the Arrhenius equation $k = A\\,\\mathrm{e}^{-E_\\mathrm{a}/RT}$ becomes a straight line of $\\ln k$ against $1/T$ with slope $-E_\\mathrm{a}/R$.'].join('\n'),
    after(p) { const d = $('#t-data'), a = $('#t-arr'), q = $('#t-tq'); if (d) d.disabled = p.mode !== 'order'; if (a) a.disabled = p.mode !== 'arr'; if (q) q.disabled = p.mode !== 'arr'; },
    compute(p, W) {
      const tu = esc(String(p.unit || 's').trim() || 's');
      if (p.mode === 'arr') {
        const d = pairs(p.arr, 'the rate constants', 2);
        if (d.some((r) => !(r[0] > 0 && r[1] > 0))) throw new Error('Temperatures and rate constants must be greater than zero.');
        const xs = d.map((r) => 1 / r[0]), ys = d.map((r) => Math.log(r[1])), fit = C.linearFit(xs, ys);
        const Ea = -fit.slope * C.R / 1000, A = Math.exp(fit.intercept);
        const tiles = [stat(num(Ea, 1) + ' kJ/mol', 'activation energy' + (d.length > 2 ? ' ± ' + num(fit.s_slope * C.R / 1000, 1) : '')), stat(sig(A, 3), 'pre-exponential factor A (units of k)')];
        if (d.length > 2) tiles.push(stat(num(fit.r2, 4), 'r² of ln k against 1/T'));
        if (p.tq !== '' && isFinite(p.tq) && p.tq > 0) tiles.push(stat(sig(A * Math.exp(-Ea * 1000 / (C.R * p.tq)), 3), 'k predicted at ' + num(p.tq, 2) + ' K'));
        const x1 = Math.min.apply(null, xs) * 1000, x2 = Math.max.apply(null, xs) * 1000, pad = (x2 - x1) * 0.08 || 0.01;
        const line = [x1 - pad, x2 + pad].map((x) => ({ x: x, y: fit.slope * x / 1000 + fit.intercept }));
        const chart = Vz.lineChart({ W: W, label: 'Arrhenius plot: ln k against 1000/T', x: { min: x1 - pad, max: x2 + pad, ticks: ticksFor(x1 - pad, x2 + pad, W, 5), title: '1000 / T (1/K)' },
          y: { ticks: yTicks(Math.min.apply(null, ys.concat(line.map((q) => q.y))), Math.max.apply(null, ys.concat(line.map((q) => q.y))), W), fmt: tf, title: 'ln k' },
          series: [{ name: 'fitted line', cls: 'fit', pts: line }, { name: 'measured', cls: 's1', noLine: true, markers: true, pts: d.map((r, i) => ({ x: 1000 * xs[i], y: ys[i], tip: r[0] + ' K: k = ' + sigText(r[1], 3) })) }] });
        return { html: stats(tiles) + '<div class="sim-eq">' + tex('\\ln k = \\ln A - \\frac{E_\\mathrm{a}}{R}\\cdot\\frac{1}{T}, \\qquad E_\\mathrm{a} = -R \\times \\text{slope} = ' + Ea.toFixed(1) + '\\ \\text{kJ/mol}') + '</div>' + chart +
            table(['T (K)', 'k', '1000/T', 'ln k'], d.map((r, i) => [num(r[0], 2), sig(r[1], 3), num(1000 * xs[i], 4), num(ys[i], 3)])),
          python: ['import chem, math', '', 'T = ' + pyl(d.map((r) => r[0])), 'k = ' + pyl(d.map((r) => r[1])), 'fit = chem.linear_fit([1 / t for t in T], [math.log(v) for v in k])',
            'Ea = -fit["slope"] * chem.GAS_CONSTANT / 1000', 'print(round(Ea, 1), "kJ/mol; A =", math.exp(fit["intercept"]))'].join('\n') };
      }
      const d = pairs(p.data, 'the measurements', 3);
      if (d.some((r) => !(r[1] > 0))) throw new Error('Every concentration must be greater than zero.');
      const t = d.map((r) => r[0]), c0 = d.map((r) => r[1]);
      const forms = [{ o: 0, name: 'zero', y: c0, lab: '[A]' }, { o: 1, name: 'first', y: c0.map(Math.log), lab: 'ln [A]' }, { o: 2, name: 'second', y: c0.map((v) => 1 / v), lab: '1/[A]' }];
      forms.forEach((f) => { f.fit = C.linearFit(t, f.y); f.k = f.o === 2 ? f.fit.slope : -f.fit.slope; });
      const best = forms.reduce((a, b) => (b.fit.r2 > a.fit.r2 ? b : a));
      const cStart = best.o === 0 ? best.fit.intercept : best.o === 1 ? Math.exp(best.fit.intercept) : 1 / best.fit.intercept;
      const half = best.o === 0 ? cStart / (2 * best.k) : best.o === 1 ? Math.LN2 / best.k : 1 / (best.k * cStart);
      const kunit = best.o === 0 ? 'mol/(L·' + tu + ')' : best.o === 1 ? '1/' + tu : 'L/(mol·' + tu + ')';
      const model = (x) => (best.o === 0 ? Math.max(0, cStart - best.k * x) : best.o === 1 ? cStart * Math.exp(-best.k * x) : 1 / (1 / cStart + best.k * x));
      const tmax = Math.max.apply(null, t), tmin = Math.min.apply(null, t), curve = [];
      for (let i = 0; i <= 80; i++) { const x = tmin + (tmax - tmin) * i / 80; curve.push({ x: x, y: model(x) }); }
      const chart1 = Vz.lineChart({ W: W, label: 'Concentration against time with the fitted ' + best.name + '-order curve', x: { min: tmin, max: tmax, ticks: ticksFor(tmin, tmax, W), title: 'Time (' + tu + ')' },
        y: { ticks: yTicks(0, Math.max.apply(null, c0), W), fmt: tf, title: '[A] (mol/L)' },
        series: [{ name: best.name + '-order fit', cls: 'fit', pts: curve }, { name: 'measured', cls: 's1', noLine: true, markers: true, pts: d.map((r) => ({ x: r[0], y: r[1], tip: 't = ' + r[0] + ': ' + r[1] + ' mol/L' })) }] });
      const ly = best.y, lline = [tmin, tmax].map((x) => ({ x: x, y: best.fit.slope * x + best.fit.intercept }));
      const chart2 = Vz.lineChart({ W: W, label: 'The straight-line plot for ' + best.name + ' order: ' + best.lab + ' against time', x: { min: tmin, max: tmax, ticks: ticksFor(tmin, tmax, W), title: 'Time (' + tu + ')' },
        y: { ticks: yTicks(Math.min.apply(null, ly), Math.max.apply(null, ly), W), fmt: tf, title: best.lab },
        series: [{ name: 'fitted line', cls: 'fit', pts: lline }, { name: best.lab, cls: 's2', noLine: true, markers: true, pts: t.map((x, i) => ({ x: x, y: ly[i], tip: 't = ' + x + ': ' + sigText(ly[i], 4) })) }] });
      const span = Math.max.apply(null, c0) / Math.min.apply(null, c0);
      return {
        html: stats([stat(best.name + ' order', 'straightest of the three plots'), stat(sig(best.k, 3), 'k, ' + kunit), stat(sig(half, 3) + ' ' + tu, (best.o === 1 ? '' : 'first ') + 'half-life'), stat(num(best.fit.r2, 5), 'r² of ' + best.lab + ' against t')]) +
          chart1 + chart2 + table(['Plot', 'Order it tests', 'Slope', 'Intercept', 'r²'], forms.map((f) => [f.lab + ' against t', String(f.o), sig(f.fit.slope, 4), sig(f.fit.intercept, 4), (f === best ? '<b>' : '') + num(f.fit.r2, 5) + (f === best ? '</b>' : '')])) +
          (span < 4 ? note('The concentration falls by a factor of only ' + num(span, 1) + ' in these data, under two half-lives. All three plots can look straight over so short a stretch, so treat the order as tentative.') : ''),
        python: ['import chem, math', '', 't = ' + pyl(t), 'c = ' + pyl(c0), 'for name, y in [("zero", c), ("first", [math.log(v) for v in c]), ("second", [1 / v for v in c])]:',
          '    fit = chem.linear_fit(t, y)', '    print(name, "order: slope", fit["slope"], "r2", round(fit["r2"], 5))'].join('\n'),
      };
    },
  };

  // =====================================================================================================================
  // 7. enzyme kinetics
  // =====================================================================================================================
  const ENZ = {
    name: 'enzyme', title: 'Enzyme kinetics',
    summary: 'Fit the Michaelis-Menten equation to initial rates, compare it with the double-reciprocal plot, and read the kind of inhibition from a second set of rates.',
    defaults: { d1: '0.5, 14.7\n1, 25.2\n2, 39.6\n4, 55.1\n8, 68.9\n16, 78.4', d2: '0.5, 8.1\n1, 14.8\n2, 25.4\n4, 39.3\n8, 54.8\n16, 68.2', I: 2.0, Et: '', su: 'mM', vu: 'µM/min' },
    fields: ['d1', 'd2', 'I', 'Et', 'su', 'vu'], numeric: ['I', 'Et'],
    form: row(area('d1', 'Substrate concentration, initial rate', 6, 'One pair on each line'), area('d2', 'The same with inhibitor present (optional)', 6, 'Leave empty for one data set'),
      nfld('I', 'Inhibitor concentration', 'min="0"', 'in the units of your Ki'), nfld('Et', 'Total enzyme concentration (optional)', 'min="0"', 'in the concentration unit of the rate, for kcat')) +
      row(tfld('su', 'Unit of substrate concentration', ''), tfld('vu', 'Unit of rate', '')),
    help: ['## From rates to constants',
      '',
      '$$v_0 = \\frac{V_\\mathrm{max}[\\mathrm{S}]}{K_\\mathrm{m} + [\\mathrm{S}]}, \\qquad \\frac{1}{v_0} = \\frac{K_\\mathrm{m}}{V_\\mathrm{max}}\\cdot\\frac{1}{[\\mathrm{S}]} + \\frac{1}{V_\\mathrm{max}}.$$',
      '',
      '$K_\\mathrm{m}$ is the substrate concentration at half of $V_\\mathrm{max}$. The double-reciprocal (Lineweaver-Burk) plot makes the curve a straight line, which is how the constants were found before computers, but taking reciprocals stretches the errors of the slowest, least certain rates. This page fits the curve itself by least squares and shows the double-reciprocal values beside it for comparison.',
      '',
      'A reversible inhibitor changes the apparent constants in a pattern:',
      '',
      '| Inhibition | Apparent $V_\\mathrm{max}$ | Apparent $K_\\mathrm{m}$ | Double-reciprocal lines |',
      '| --- | --- | --- | --- |',
      '| Competitive | unchanged | raised by $1 + [\\mathrm{I}]/K_\\mathrm{i}$ | cross on the vertical axis |',
      '| Uncompetitive | lowered by $1 + [\\mathrm{I}]/K_\\mathrm{i}\'$ | lowered by the same factor | parallel |',
      '| Mixed | lowered | raised or lowered | cross to the left of the axis |',
      '',
      'Pure noncompetitive inhibition is the mixed case with $K_\\mathrm{i} = K_\\mathrm{i}\'$: $V_\\mathrm{max}$ falls and $K_\\mathrm{m}$ stays put. Real data carry error, so the page reports the two factors and leaves the judgment to you.'].join('\n'),
    compute(p, W) {
      const su = esc(String(p.su || '').trim()), vu = esc(String(p.vu || '').trim());
      const d1 = pairs(p.d1, 'the rates', 3);
      if (d1.some((r) => !(r[0] > 0 && r[1] > 0))) throw new Error('Concentrations and rates must be greater than zero.');
      const S1 = d1.map((r) => r[0]), v1 = d1.map((r) => r[1]), f1 = C.mmFit(S1, v1), lb1 = C.lineweaverBurk(S1, v1);
      const has2 = String(p.d2 || '').trim() !== '';
      let d2 = null, f2 = null, lb2 = null;
      if (has2) { d2 = pairs(p.d2, 'the rates with inhibitor', 3); if (d2.some((r) => !(r[0] > 0 && r[1] > 0))) throw new Error('Concentrations and rates must be greater than zero.'); f2 = C.mmFit(d2.map((r) => r[0]), d2.map((r) => r[1])); lb2 = C.lineweaverBurk(d2.map((r) => r[0]), d2.map((r) => r[1])); }
      const smax = Math.max.apply(null, S1.concat(has2 ? d2.map((r) => r[0]) : [])), curve = (f) => { const out = []; for (let i = 0; i <= 100; i++) { const s = smax * 1.05 * i / 100; out.push({ x: s, y: f[0] * s / (f[1] + s) }); } return out; };
      const series = [{ name: has2 ? 'no inhibitor' : 'fitted curve', cls: 's1', pts: curve(f1) }, { cls: 's1', noLine: true, markers: true, pts: d1.map((r) => ({ x: r[0], y: r[1], tip: '[S] = ' + r[0] + ': v = ' + r[1] })) }];
      if (has2) series.push({ name: 'with inhibitor', cls: 's2', pts: curve(f2) }, { cls: 's2', noLine: true, markers: true, pts: d2.map((r) => ({ x: r[0], y: r[1], tip: '[S] = ' + r[0] + ': v = ' + r[1] })) });
      const vtop = Math.max(f1[0], Math.max.apply(null, v1));
      const chart = Vz.lineChart({ W: W, label: 'Initial rate against substrate concentration with the fitted curves', x: { min: 0, max: smax * 1.05, ticks: ticksFor(0, smax * 1.05, W), title: '[S]' + (su ? ' (' + su + ')' : '') },
        y: { ticks: yTicks(0, vtop, W), fmt: tf, title: 'Initial rate' + (vu ? ' (' + vu + ')' : '') }, series: series, refs: [{ y: f1[0], label: 'Vmax' }] });
      const xr = 1 / Math.min.apply(null, S1.concat(has2 ? d2.map((r) => r[0]) : [])), xl = has2 ? -Math.max(1 / lb1[1], 1 / Math.max(lb2[1], 1e-9)) * 1.1 : -1.1 / lb1[1];
      const lline = (lb) => [xl, xr * 1.05].map((x) => ({ x: x, y: lb[1] / lb[0] * x + 1 / lb[0] }));
      const lser = [{ name: 'no inhibitor', cls: 's1', pts: lline(lb1) }, { cls: 's1', noLine: true, markers: 'small', pts: d1.map((r) => ({ x: 1 / r[0], y: 1 / r[1] })) }];
      if (has2) lser.push({ name: 'with inhibitor', cls: 's2', pts: lline(lb2) }, { cls: 's2', noLine: true, markers: 'small', pts: d2.map((r) => ({ x: 1 / r[0], y: 1 / r[1] })) });
      const ytop = Math.max.apply(null, lser.map((s) => Math.max.apply(null, s.pts.map((q) => q.y))));
      const lchart = Vz.lineChart({ W: W, label: 'Double-reciprocal plot: 1/v against 1/[S]', x: { min: xl, max: xr * 1.05, ticks: ticksFor(xl, xr * 1.05, W, 5), title: '1 / [S]' }, y: { ticks: yTicks(0, ytop, W), fmt: tf, title: '1 / v' }, series: lser,
        vrefs: [{ x: 0, label: '' }], caption: 'Each line meets the vertical axis at 1/Vmax and the horizontal axis at −1/Km.' });
      const tiles = [stat(sig(f1[0], 3), 'Vmax' + (vu ? ', ' + vu : '')), stat(sig(f1[1], 3), 'Km' + (su ? ', ' + su : ''))];
      if (p.Et !== '' && isFinite(p.Et) && p.Et > 0) tiles.push(stat(sig(f1[0] / p.Et, 3), 'kcat = Vmax / [E], per unit of time'), stat(sig(f1[0] / p.Et / f1[1], 3), 'kcat / Km'));
      const rows = [['No inhibitor, curve fit', sig(f1[0], 4), sig(f1[1], 4)], ['No inhibitor, double-reciprocal line', sig(lb1[0], 4), sig(lb1[1], 4)]];
      let inh = '';
      if (has2) {
        rows.push(['With inhibitor, curve fit', sig(f2[0], 4), sig(f2[1], 4)], ['With inhibitor, double-reciprocal line', sig(lb2[0], 4), sig(lb2[1], 4)]);
        const fv = f1[0] / f2[0], fs = (f2[1] / f2[0]) / (f1[1] / f1[0]);       // alpha' from Vmax; alpha from the slope Km/Vmax
        const I = opt(p.I, null);
        inh = '<p>With the inhibitor, V<sub>max</sub> is lowered by a factor of <b>' + num(fv, 2) + '</b> (this is α′) and the slope K<sub>m</sub>/V<sub>max</sub> is raised by a factor of <b>' + num(fs, 2) + '</b> (this is α). ' +
          (Math.abs(fv - 1) < 0.1 && fs > 1.15 ? 'V<sub>max</sub> is essentially unchanged while the slope rises: the pattern of <b>competitive</b> inhibition.'
            : Math.abs(fs - 1) < 0.1 && fv > 1.15 ? 'The slope is essentially unchanged while V<sub>max</sub> falls: parallel double-reciprocal lines, the pattern of <b>uncompetitive</b> inhibition.'
              : fv > 1.15 && fs > 1.15 ? (Math.abs(fv - fs) / Math.max(fv, fs) < 0.12 ? 'Both change by about the same factor, so K<sub>m</sub> is nearly unchanged: <b>noncompetitive</b> inhibition, the mixed case with equal constants.' : 'Both change, by different factors: <b>mixed</b> inhibition.')
                : 'Neither changes by more than about 10%, so these data do not show clear inhibition.') + '</p>' +
          (I != null && I > 0 ? '<p>With [I] = ' + sig(I, 3) + ': ' + (fs > 1.02 ? 'K<sub>i</sub> = [I]/(α − 1) = <b>' + sig(I / (fs - 1), 3) + '</b>' : 'α is too close to 1 to give K<sub>i</sub>') + '; ' +
            (fv > 1.02 ? 'K<sub>i</sub>′ = [I]/(α′ − 1) = <b>' + sig(I / (fv - 1), 3) + '</b>' : 'α′ is too close to 1 to give K<sub>i</sub>′') + ', in the units of [I].</p>' : '');
      }
      return {
        html: stats(tiles) + chart + lchart + table(['Data and method', 'Vmax', 'Km'], rows) + inh,
        python: ['import chem', '', 'S = ' + pyl(S1), 'v = ' + pyl(v1), 'print("curve fit (Vmax, Km):", chem.mm_fit(S, v))', 'print("double-reciprocal line:", chem.lineweaver_burk(S, v))']
          .concat(has2 ? ['S2 = ' + pyl(d2.map((r) => r[0])), 'v2 = ' + pyl(d2.map((r) => r[1])), 'print("with inhibitor:", chem.mm_fit(S2, v2))'] : []).join('\n'),
      };
    },
  };

  // =====================================================================================================================
  // 8. Gibbs energy and equilibrium constants
  // =====================================================================================================================
  const GIBBS = {
    name: 'gibbs', title: 'Gibbs energy and temperature',
    summary: 'Whether a reaction is favored, and how far, from its enthalpy and entropy changes: ΔG and K at any temperature, and the temperature at which the balance tips.',
    defaults: { dH: -92.2, dS: -198.7, T: 298.15, T2: 500 },
    fields: ['dH', 'dS', 'T', 'T2'], numeric: ['dH', 'dS', 'T', 'T2'],
    form: row(nfld('dH', 'ΔH° (kJ/mol)', ''), nfld('dS', 'ΔS° (J/(mol·K))', ''), nfld('T', 'Temperature (K)', 'min="1"'), nfld('T2', 'Second temperature (K)', 'min="1"', 'optional, for K at another temperature')),
    help: ['## Two terms that can pull opposite ways',
      '',
      '$$\\Delta G^\\circ = \\Delta H^\\circ - T\\Delta S^\\circ, \\qquad K = \\mathrm{e}^{-\\Delta G^\\circ/RT}.$$',
      '',
      'A negative $\\Delta G^\\circ$ means $K > 1$: products are favored when everything is in its standard state. When $\\Delta H^\\circ$ and $\\Delta S^\\circ$ have the same sign, the two terms oppose each other and the reaction changes sides at',
      '',
      '$$T = \\frac{\\Delta H^\\circ}{\\Delta S^\\circ}.$$',
      '',
      'Both terms are treated here as constant with temperature, which is a fair approximation over a modest range and the assumption behind the van \'t Hoff equation. The standard-state $\\Delta G^\\circ$ says where equilibrium lies, not how fast it is reached, and not what happens at other concentrations: for that, $\\Delta G = \\Delta G^\\circ + RT\\ln Q$.',
      '',
      'The default numbers are close to textbook values for making ammonia from its elements, $\\mathrm{N_2 + 3\\,H_2 \\rightarrow 2\\,NH_3}$.'].join('\n'),
    compute(p, W) {
      const dH = need(p.dH, 'ΔH°'), dS = need(p.dS, 'ΔS°'), T = pos(p.T, 'the temperature');
      const dG = (t) => dH - t * dS / 1000, lnK = (t) => -dG(t) * 1000 / (C.R * t);
      const Kstr = (t) => { const l = lnK(t); return Math.abs(l) < 690 ? sig(Math.exp(l), 3) : '10<sup>' + (l < 0 ? MINUS : '') + Math.abs(l / Math.LN10).toFixed(0) + '</sup>'; };
      const tiles = [stat(num(dG(T), 1) + ' kJ/mol', 'ΔG° at ' + num(T, 2) + ' K'), stat(Kstr(T), 'K at ' + num(T, 2) + ' K')];
      const same = dH * dS > 0, Tx = same ? dH * 1000 / dS : null;
      if (same) tiles.push(stat(num(Tx, 0) + ' K', 'ΔG° = 0: favored ' + (dH < 0 ? 'below' : 'above') + ' this temperature'));
      const T2 = opt(p.T2, null);
      if (T2 != null && T2 > 0) tiles.push(stat(Kstr(T2), 'K at ' + num(T2, 2) + ' K'));
      const tlo = Math.max(50, Math.min(T, T2 || T, Tx && Tx > 0 ? Tx : T) * 0.5), thi = Math.max(T, T2 || T, Tx && Tx > 0 && Tx < 5000 ? Tx : T) * 1.4;
      const pts = []; for (let i = 0; i <= 60; i++) { const t = tlo + (thi - tlo) * i / 60; pts.push({ x: t, y: dG(t) }); }
      const ys = pts.map((q) => q.y);
      const chart = Vz.lineChart({ W: W, label: 'Standard Gibbs energy change against temperature', x: { min: tlo, max: thi, ticks: ticksFor(tlo, thi, W), title: 'Temperature (K)' },
        y: { ticks: yTicks(Math.min.apply(null, ys.concat([0])), Math.max.apply(null, ys.concat([0])), W), fmt: tf, title: 'ΔG° (kJ/mol)' },
        series: [{ name: 'ΔG°', cls: 's1', pts: pts }], refs: [{ y: 0, label: 'ΔG° = 0, K = 1' }], vrefs: [{ x: T, label: num(T, 0) + ' K' }],
        hits: Array.from({ length: 31 }, (_, i) => { const t = tlo + (thi - tlo) * i / 30; return { x: t, tip: num(t, 0) + ' K: ΔG° = ' + num(dG(t), 1) + ' kJ/mol' }; }) });
      const verdict = !same ? (dH < 0 ? 'ΔH° is negative and ΔS° is positive: both terms favor products, at every temperature.' : dH > 0 ? 'ΔH° is positive and ΔS° is negative: both terms favor reactants, at every temperature.' : 'With ΔH° or ΔS° at zero, one term alone decides.')
        : dH < 0 ? 'The reaction gives off heat but loses entropy: products are favored at low temperature, and the entropy term wins above ' + num(Tx, 0) + ' K.'
          : 'The reaction takes in heat but gains entropy: products are favored only above ' + num(Tx, 0) + ' K, where the entropy term wins.';
      return {
        html: stats(tiles) + '<div class="sim-eq">' + tex('\\Delta G^\\circ = ' + dH + ' - (' + T + ')(' + dS + ')/1000 = ' + dG(T).toFixed(1) + '\\ \\text{kJ/mol}') + '</div><p>' + verdict + '</p>' + chart,
        python: ['import chem', '', 'dG = chem.gibbs(' + pyf(dH) + ', ' + pyf(dS) + ', ' + pyf(T) + ')', 'print(round(dG, 1), "kJ/mol; K =", chem.K_from_dG(dG, ' + pyf(T) + '))']
          .concat(T2 != null && T2 > 0 ? ['print("K at ' + pyf(T2) + ' K:", chem.K_from_dG(chem.gibbs(' + pyf(dH) + ', ' + pyf(dS) + ', ' + pyf(T2) + '), ' + pyf(T2) + '))'] : []).join('\n'),
      };
    },
  };

  // =====================================================================================================================
  // 9. cell potentials
  // =====================================================================================================================
  const CELL = {
    name: 'cell', title: 'Cell potentials',
    summary: 'The potential of a cell away from standard conditions by the Nernst equation, with the Gibbs energy change and equilibrium constant that the standard potential implies.',
    defaults: { E0: 1.10, n: 2, Q: 0.010, T: 298.15 },
    fields: ['E0', 'n', 'Q', 'T'], numeric: ['E0', 'n', 'Q', 'T'],
    form: row(nfld('E0', 'Standard cell potential E° (V)', '', 'cathode minus anode, from your table'), nfld('n', 'Electrons transferred, n', 'min="1" step="1"'), nfld('Q', 'Reaction quotient Q', 'min="0"'), nfld('T', 'Temperature (K)', 'min="1"')),
    help: ['## From a table of potentials to a working cell',
      '',
      'The standard cell potential is the standard reduction potential of the half-reaction at the cathode minus that at the anode. Away from standard conditions,',
      '',
      '$$E = E^\\circ - \\frac{RT}{nF}\\ln Q, \\qquad \\Delta G^\\circ = -nFE^\\circ, \\qquad K = \\mathrm{e}^{nFE^\\circ/RT}.$$',
      '',
      'At 25 °C the factor $RT\\ln 10/F$ is 0.05916 V, so each tenfold change in $Q$ moves the potential by $0.05916/n$ volts. A cell runs down as $Q$ climbs toward $K$; at equilibrium $E = 0$.',
      '',
      'The default is the Daniell cell, $\\mathrm{Zn + Cu^{2+} \\rightarrow Zn^{2+} + Cu}$, with $Q = [\\mathrm{Zn^{2+}}]/[\\mathrm{Cu^{2+}}]$.'].join('\n'),
    compute(p, W) {
      const E0 = need(p.E0, 'the standard potential'), n = pos(p.n, 'the number of electrons'), Q = pos(p.Q, 'the reaction quotient'), T = pos(p.T, 'the temperature');
      const E = E0 - C.R * T / (n * C.F) * Math.log(Q), dG0 = -n * C.F * E0 / 1000, lnK = n * C.F * E0 / (C.R * T);
      const Kstr = Math.abs(lnK) < 690 ? sig(Math.exp(lnK), 3) : '10<sup>' + (lnK < 0 ? MINUS : '') + Math.abs(lnK / Math.LN10).toFixed(1) + '</sup>';
      const pts = []; for (let i = 0; i <= 60; i++) { const lq = -6 + 12 * i / 60; pts.push({ x: lq, y: E0 - C.R * T / (n * C.F) * lq * Math.LN10 }); }
      const ys = pts.map((q) => q.y);
      const chart = Vz.lineChart({ W: W, label: 'Cell potential against the logarithm of the reaction quotient', x: { min: -6, max: 6, ticks: ticksFor(-6, 6, W, 6), title: 'log₁₀ Q' },
        y: { ticks: yTicks(Math.min.apply(null, ys), Math.max.apply(null, ys), W), fmt: tf, title: 'E (V)' }, series: [{ name: 'E', cls: 's1', pts: pts }],
        refs: [{ y: E0, label: 'E°' }], vrefs: Math.abs(Math.log10(Q)) <= 6 ? [{ x: Math.log10(Q), label: 'this Q' }] : [] });
      return {
        html: stats([stat(num(E, 4) + ' V', 'cell potential E'), stat(num(dG0, 1) + ' kJ/mol', 'ΔG°'), stat(Kstr, 'equilibrium constant K'), stat(num(1000 * C.R * T * Math.LN10 / (n * C.F), 2) + ' mV', 'change in E for each tenfold change in Q')]) +
          '<div class="sim-eq">' + tex('E = ' + E0 + ' - \\frac{(8.314)(' + T + ')}{(' + n + ')(96485)}\\ln(' + Q + ') = ' + E.toFixed(4) + '\\ \\text{V}') + '</div>' +
          '<p>' + (E > 0 ? 'E is positive: the reaction as written runs forward, and the cell can do work.' : E < 0 ? 'E is negative: the reaction as written runs in reverse.' : 'E is zero: the cell is at equilibrium.') + '</p>' + chart,
        python: ['import chem', '', 'E = chem.nernst(' + pyf(E0) + ', ' + pyf(n) + ', ' + pyf(Q) + ', ' + pyf(T) + ')', 'print(round(E, 4), "V")', 'print(round(chem.dG_from_E(' + pyf(n) + ', ' + pyf(E0) + '), 1), "kJ/mol; K =", chem.K_from_E0(' + pyf(n) + ', ' + pyf(E0) + ', ' + pyf(T) + '))'].join('\n'),
      };
    },
  };

  // =====================================================================================================================
  // 10. light and energy
  // =====================================================================================================================
  // Approximate boundaries, in meters of wavelength; sources draw them in slightly different places.
  const REGIONS = [[1e-11, 'gamma rays', 'changes inside the nucleus'], [1e-8, 'X-rays', 'inner electrons of atoms'], [4e-7, 'ultraviolet', 'outer electrons: bonds and conjugated systems'],
    [7.5e-7, 'visible light', 'outer electrons of colored compounds'], [1e-3, 'infrared', 'vibrations of bonds'], [1, 'microwaves', 'rotations of molecules; electron spins in a magnet'], [Infinity, 'radio waves', 'nuclear spins in a magnet (NMR)']];
  const COLORS = [[450, 'violet'], [495, 'blue'], [570, 'green'], [590, 'yellow'], [620, 'orange'], [750, 'red']];
  const LIGHT = {
    name: 'light', title: 'Light and energy',
    summary: 'One photon described every way a chemist needs it: wavelength, wavenumber, frequency and energy per photon and per mole, with the part of the spectrum it belongs to.',
    defaults: { v: 1715, unit: 'cm' },
    fields: ['v', 'unit'], numeric: ['v'],
    form: row(nfld('v', 'Value', 'min="0"'), sel('unit', 'In', [['nm', 'nm (wavelength)'], ['um', 'µm (wavelength)'], ['cm', 'cm⁻¹ (wavenumber)'], ['hz', 'Hz (frequency)'], ['mhz', 'MHz (frequency)'], ['j', 'J per photon'], ['ev', 'eV per photon'], ['kj', 'kJ/mol']])),
    help: ['## One relation, many units',
      '',
      '$$E = h\\nu = \\frac{hc}{\\lambda} = hc\\tilde{\\nu}.$$',
      '',
      'Energy rises with frequency and wavenumber and falls with wavelength. Spectroscopists use the unit that keeps the numbers handy: nanometers for ultraviolet and visible light, wavenumbers (the number of waves in one centimeter) for the infrared, megahertz for NMR. Multiplying the energy of one photon by the Avogadro constant gives the energy of a mole of photons, the number to set beside bond energies.',
      '',
      'The borders between regions are conventions, drawn in slightly different places by different books. What matters is the kind of change each region can cause in a molecule, because that is what each kind of spectroscopy measures.'].join('\n'),
    compute(p) {
      const v = pos(p.v, 'a value'), hc = C.h * C.c;
      const lam = p.unit === 'nm' ? v * 1e-9 : p.unit === 'um' ? v * 1e-6 : p.unit === 'cm' ? 0.01 / v : p.unit === 'hz' ? C.c / v : p.unit === 'mhz' ? C.c / (v * 1e6) : p.unit === 'j' ? hc / v : p.unit === 'ev' ? hc / (v * C.e) : hc * C.N_A / (v * 1000);
      const E = hc / lam, reg = REGIONS.find((r) => lam < r[0]), nm = lam * 1e9;
      const color = nm >= 400 && nm <= 750 ? (COLORS.find((c0) => nm < c0[0]) || COLORS[COLORS.length - 1])[1] : null;
      return {
        html: stats([stat(sig(nm, 4) + ' nm', 'wavelength'), stat(sig(0.01 / lam, 4) + ' cm<sup>' + MINUS + '1</sup>', 'wavenumber'), stat(sig(C.c / lam, 4) + ' Hz', 'frequency'), stat(sig(E * C.N_A / 1000, 4) + ' kJ/mol', 'energy of a mole of photons'),
          stat(sig(E, 4) + ' J', 'energy of one photon'), stat(sig(E / C.e, 4) + ' eV', 'energy of one photon')]) +
          '<p>This is in the region of <b>' + reg[1] + '</b>' + (color ? ' (' + color + ' light)' : '') + ', which acts on ' + reg[2] + '.</p>' +
          table(['Region', 'Wavelengths (about)', 'What it changes in matter'], REGIONS.map((r, i) => [(r === reg ? '<b>' : '') + r[1] + (r === reg ? '</b>' : ''), (i ? sigText(REGIONS[i - 1][0], 2).replace(' × 10^', 'e') + ' m' : 'below') + (r[0] === Infinity ? ' and longer' : ' to ' + sigText(r[0], 2).replace(' × 10^', 'e') + ' m'), r[2]])),
        python: ['import chem', '', 'wavelength_nm = ' + pyf(nm), 'print(chem.wavenumber(wavelength_nm), "1/cm")', 'print(chem.frequency(wavelength_nm), "Hz")', 'print(chem.photon_energy(wavelength_nm), "J per photon")', 'print(chem.photon_kj_per_mol(wavelength_nm), "kJ/mol")'].join('\n'),
      };
    },
  };

  // =====================================================================================================================
  // 11. calibration lines
  // =====================================================================================================================
  const CALIB = {
    name: 'calib', title: 'Calibration and Beer\'s law',
    summary: 'A least-squares line through standards, the concentration of an unknown read from it, and the uncertainty that the scatter of the standards puts on that answer.',
    defaults: { std: '0.000, 0.00\n0.100, 12.36\n0.200, 24.83\n0.300, 35.91\n0.400, 48.79\n0.500, 60.42', unk: '29.32, 29.16, 29.51', conf: '0.95', sb: '', xu: 'mol/L' },
    fields: ['std', 'unk', 'conf', 'sb', 'xu'], numeric: ['sb'],
    form: row(area('std', 'Standards: concentration, signal', 7, 'One standard on each line; include the blank as 0'), tfld('unk', 'Signals of the unknown', '', 'one or more replicates, with commas'),
      sel('conf', 'Confidence level', [['0.90', '90%'], ['0.95', '95%'], ['0.99', '99%']]), nfld('sb', 'Standard deviation of the blank signal', 'min="0"', 'optional, for a detection limit')) + row(tfld('xu', 'Unit of concentration', '')),
    help: ['## A line, and how far to trust it',
      '',
      'For an absorbance that follows Beer\'s law, $A = \\varepsilon b C$, signal is proportional to concentration, and a line through standards turns a signal into a concentration. Least squares chooses the slope $b_1$ and intercept $b_0$ that make the sum of squared vertical distances as small as possible, on the assumption that the error is in the signals and is about the same size for every standard.',
      '',
      'The scatter of the standards about the line, $s_r$, carries through to the unknown:',
      '',
      '$$C = \\frac{\\bar{S} - b_0}{b_1}, \\qquad s_C = \\frac{s_r}{b_1}\\sqrt{\\frac{1}{m} + \\frac{1}{n} + \\frac{(\\bar{S} - \\bar{S}_\\mathrm{std})^2}{b_1^2\\sum(C_i - \\bar{C})^2}},$$',
      '',
      'with $m$ replicate signals of the unknown and $n$ standards, and the confidence interval is $C \\pm t\\,s_C$ with $n - 2$ degrees of freedom. The interval is narrowest for an unknown near the middle of the standards, and it says nothing about an unknown outside them: never extrapolate a calibration.',
      '',
      'The default numbers are the worked calibration example in David Harvey\'s *Analytical Chemistry 2.1* (chapter 5), so you can check the page against the book.'].join('\n'),
    compute(p, W) {
      const d = pairs(p.std, 'the standards', 3), xs = d.map((r) => r[0]), ys = d.map((r) => r[1]), fit = C.linearFit(xs, ys), xu = esc(String(p.xu || '').trim());
      const conf = Number(p.conf) || 0.95, t = C.tCritical(fit.n - 2, conf);
      const tiles = [stat(sig(fit.slope, 5), 'slope ± ' + sig(fit.s_slope, 2)), stat(sig(fit.intercept, 3), 'intercept ± ' + sig(fit.s_intercept, 2)), stat(num(fit.r2, 5), 'r²'), stat(sig(fit.s_y, 3), 'scatter about the line, s<sub>r</sub>')];
      let unkHtml = '', py = ['import chem', '', 'conc = ' + pyl(xs), 'signal = ' + pyl(ys), 'fit = chem.linear_fit(conc, signal)', 'print(fit["slope"], fit["intercept"], fit["r2"])'];
      const vrefs = [], refs = [];
      if (String(p.unk || '').trim()) {
        const sig0 = numbers(p.unk, 'the signals of the unknown', 1), r = C.calibrationUnknown(fit, sig0), x = r[0], sx = r[1];
        tiles.push(stat(sig(x, 4) + (xu ? ' ' + xu : ''), 'unknown, ± ' + sig(t * sx, 2) + ' at ' + (conf * 100).toFixed(0) + '% confidence'));
        const lo = Math.min.apply(null, xs), hi = Math.max.apply(null, xs);
        unkHtml = '<p>Mean signal ' + sig(C.mean(sig0), 4) + ' from ' + sig0.length + ' reading' + (sig0.length > 1 ? 's' : '') + ' gives <b>' + sig(x, 4) + ' ± ' + sig(t * sx, 2) + (xu ? ' ' + xu : '') + '</b> (s = ' + sig(sx, 2) + ', t = ' + num(t, 3) + ' for ' + (fit.n - 2) + ' degrees of freedom).' +
          (x < lo || x > hi ? ' <b>The unknown lies outside the standards</b>: the line has not been tested there, so dilute the sample or make new standards.' : '') + '</p>';
        vrefs.push({ x: x, label: 'unknown' }); refs.push({ y: C.mean(sig0), label: 'its signal' });
        py.push('x, s_x = chem.calibration_unknown(fit, ' + pyl(sig0) + ')', 't = chem.t_critical(fit["n"] - 2, ' + conf + ')', 'print(x, "+/-", t * s_x)');
      }
      if (p.sb !== '' && isFinite(p.sb) && p.sb > 0) { tiles.push(stat(sig(3 * p.sb / Math.abs(fit.slope), 2) + (xu ? ' ' + xu : ''), 'detection limit, 3s of the blank ÷ slope')); py.push('print("detection limit:", chem.detection_limit(' + pyf(p.sb) + ', fit["slope"]))'); }
      const x0 = Math.min.apply(null, xs.concat(vrefs.map((q) => q.x))), x1 = Math.max.apply(null, xs.concat(vrefs.map((q) => q.x))), pad = (x1 - x0) * 0.05;
      const line = [x0 - pad, x1 + pad].map((x) => ({ x: x, y: fit.slope * x + fit.intercept }));
      const chart = Vz.lineChart({ W: W, label: 'Calibration line through the standards', x: { min: x0 - pad, max: x1 + pad, ticks: ticksFor(x0 - pad, x1 + pad, W), title: 'Concentration' + (xu ? ' (' + xu + ')' : '') },
        y: { ticks: yTicks(Math.min.apply(null, ys.concat(line.map((q) => q.y))), Math.max.apply(null, ys.concat(line.map((q) => q.y))), W), fmt: tf, title: 'Signal' },
        series: [{ name: 'fitted line', cls: 'fit', pts: line }, { name: 'standards', cls: 's1', noLine: true, markers: true, pts: d.map((r) => ({ x: r[0], y: r[1], tip: r[0] + ': ' + r[1] })) }], refs: refs, vrefs: vrefs });
      return { html: stats(tiles) + unkHtml + chart + table(['Standard', 'Signal', 'Line', 'Residual'], d.map((r) => [sig(r[0], 4), sig(r[1], 4), sig(fit.slope * r[0] + fit.intercept, 4), (r[1] - fit.slope * r[0] - fit.intercept >= 0 ? '+' : MINUS) + sig(Math.abs(r[1] - fit.slope * r[0] - fit.intercept), 2)])) +
          note('Look at the residuals as well as r²: a curve hides easily behind an r² of 0.999, but it shows as residuals that run positive, negative, positive along the line.'), python: py.join('\n') };
    },
  };

  // =====================================================================================================================
  // 12. replicate measurements
  // =====================================================================================================================
  const STATS = {
    name: 'stats', title: 'Replicate measurements',
    summary: 'What a set of repeated measurements can and cannot tell you: mean and spread, a confidence interval, a test for an outlier, and comparisons with an accepted value or a second set.',
    defaults: { a: '3.080, 3.094, 3.107, 3.056, 3.112, 3.174, 3.198', mu: '', b: '', conf: '0.95' },
    fields: ['a', 'mu', 'b', 'conf'], numeric: ['mu'],
    form: row(wide(tfld('a', 'Measurements', '', 'with commas or spaces')), nfld('mu', 'Accepted or expected value', '', 'optional'), sel('conf', 'Confidence level', [['0.90', '90%'], ['0.95', '95%'], ['0.99', '99%']])) +
      row(wide(tfld('b', 'A second set, to compare with the first', '', 'optional'))),
    help: ['## Saying how sure you are',
      '',
      'Replicates scatter. The mean $\\bar{x}$ estimates the true value and the standard deviation $s$ measures the scatter of single results; the uncertainty of the mean itself is smaller, $s/\\sqrt{n}$. With few measurements the confidence interval uses Student\'s $t$ in place of the 1.96 of the normal curve:',
      '',
      '$$\\mu = \\bar{x} \\pm \\frac{t\\,s}{\\sqrt{n}}.$$',
      '',
      'A significance test asks whether a difference is larger than chance scatter would give. Comparing a mean with an accepted value uses $t = |\\bar{x} - \\mu|\\sqrt{n}/s$; comparing two sets first compares their variances with $F$ and then their means with $t$. If the calculated statistic is larger than the critical one, the difference is significant at the level you chose. That means it is unlikely to be chance; it does not mean it is large or that it matters.',
      '',
      'Dixon\'s $Q$ and Grubbs\' $G$ test whether the most extreme value is an outlier. Use them once, on one suspect value, and prefer finding a cause in the notebook to any test: a value removed for a known blunder needs no statistics, and a value removed only by statistics should be reported.',
      '',
      'The default data are the masses, in grams, of seven United States pennies from David Harvey\'s *Analytical Chemistry 2.1* (chapter 4).'].join('\n'),
    compute(p, W) {
      const a = numbers(p.a, 'the measurements', 2), n = a.length, m = C.mean(a), s = C.stdev(a), conf = Number(p.conf) || 0.95, t = C.tCritical(n - 1, conf), hw = t * s / Math.sqrt(n);
      const dec = Math.max(0, Math.min(8, 2 - Math.floor(Math.log10(s || 1))));
      const tiles = [stat(num(m, dec), 'mean of ' + n), stat(sig(s, 3), 'standard deviation'), stat(num(100 * s / Math.abs(m), 2) + '%', 'relative standard deviation'), stat('± ' + sig(hw, 2), (conf * 100).toFixed(0) + '% confidence interval of the mean')];
      let html = '', py = ['import chem', '', 'x = ' + pyl(a), 'print(chem.mean(x), chem.stdev(x))', 'print(chem.confidence_interval(x, ' + conf + '))'];
      if (n >= 3) {
        const g = C.grubbs(a), gc = C.grubbsCritical(n, 1 - conf);
        let line = 'Most extreme value: <b>' + g[1] + '</b>. Grubbs\' G = ' + num(g[0], 3) + ' against a critical value of ' + num(gc, 3) + ': ' + (g[0] > gc ? '<b>an outlier</b> at this level.' : 'not an outlier at this level.');
        if (n <= 10) { const q = C.qTest(a), qc = C.qCritical(n, conf); line += ' Dixon\'s Q for ' + q[1] + ' is ' + num(q[0], 3) + ' against ' + num(qc, 3) + ': ' + (q[0] > qc ? '<b>an outlier</b>.' : 'retained.'); py.push('print(chem.q_test(x), chem.q_critical(' + n + ', ' + conf + '))'); }
        html += '<p>' + line + '</p>';
        py.push('print(chem.grubbs(x), chem.grubbs_critical(' + n + ', ' + (1 - conf).toFixed(2) + '))');
      }
      if (p.mu !== '' && isFinite(p.mu)) {
        const te = Math.abs(m - p.mu) * Math.sqrt(n) / s;
        html += '<p>Against the accepted value ' + p.mu + ': t = ' + num(te, 3) + ', critical t = ' + num(t, 3) + ' (' + (n - 1) + ' degrees of freedom). ' + (te > t ? 'The difference <b>is significant</b>: the results point to a systematic error, or the accepted value does not apply.' : 'The difference <b>is not significant</b>: scatter alone could explain it.') + '</p>';
        py.push('print(chem.t_test_mean(x, ' + pyf(Number(p.mu)) + '), chem.t_critical(' + (n - 1) + ', ' + conf + '))');
      }
      const series = [{ name: 'first set', cls: 's1', noLine: true, markers: true, pts: a.map((v) => ({ x: v, y: 1, tip: String(v) })) }];
      let all = a.slice();
      if (String(p.b || '').trim()) {
        const b = numbers(p.b, 'the second set', 2), n2 = b.length, m2 = C.mean(b), s2 = C.stdev(b);
        const big = Math.max(s * s, s2 * s2), small = Math.min(s * s, s2 * s2), dn = s >= s2 ? n - 1 : n2 - 1, dd = s >= s2 ? n2 - 1 : n - 1;
        const Fe = small > 0 ? big / small : Infinity, Fc = C.fCritical(dn, dd, 1 - conf), pooled = Fe <= Fc;
        let te, df;
        if (pooled) { const sp = Math.sqrt(((n - 1) * s * s + (n2 - 1) * s2 * s2) / (n + n2 - 2)); te = Math.abs(m - m2) / (sp * Math.sqrt(1 / n + 1 / n2)); df = n + n2 - 2; }
        else { const v1 = s * s / n, v2 = s2 * s2 / n2; te = Math.abs(m - m2) / Math.sqrt(v1 + v2); df = Math.pow(v1 + v2, 2) / (v1 * v1 / (n - 1) + v2 * v2 / (n2 - 1)); }
        const tc = C.tCritical(df, conf);
        html += '<p>Second set: mean ' + num(m2, dec) + ', s = ' + sig(s2, 3) + ' (n = ' + n2 + '). Variances: F = ' + num(Fe, 2) + ' against ' + num(Fc, 2) + ', so the spreads ' + (pooled ? 'do not differ significantly and are pooled' : 'differ significantly and are not pooled') +
          '. Means: t = ' + num(te, 3) + ' against ' + num(tc, 3) + ' (' + num(df, pooled ? 0 : 1) + ' degrees of freedom): the two means ' + (te > tc ? '<b>differ significantly</b>.' : '<b>do not differ significantly</b>.') + '</p>';
        series.push({ name: 'second set', cls: 's2', noLine: true, markers: true, pts: b.map((v) => ({ x: v, y: 2, tip: String(v) })) });
        all = all.concat(b);
        py.push('y = ' + pyl(b), 'print(chem.t_test_two(x, y, pooled=' + (pooled ? 'True' : 'False') + '))');
      }
      const lo = Math.min.apply(null, all), hi = Math.max.apply(null, all), pad = (hi - lo) * 0.08 || 1;
      const chart = Vz.lineChart({ W: W, H: 170, label: 'The measurements on a number line', x: { min: lo - pad, max: hi + pad, ticks: ticksFor(lo - pad, hi + pad, W), title: 'Measured value' }, y: { ticks: [0, 1, 2, 3], fmt: (v) => (v === 1 ? 'first' : v === 2 && series.length > 1 ? 'second' : ''), title: '' },
        series: series, vrefs: [{ x: m, label: 'mean' }] });
      return { html: stats(tiles) + '<div class="sim-eq">' + tex('\\mu = ' + m.toFixed(dec) + ' \\pm \\frac{(' + t.toFixed(3) + ')(' + s.toPrecision(3) + ')}{\\sqrt{' + n + '}} = ' + m.toFixed(dec) + ' \\pm ' + hw.toPrecision(2)) + '</div>' + chart + html, python: py.join('\n') };
    },
  };

  // =====================================================================================================================
  // 13. mass spectra: exact mass and isotope patterns
  // =====================================================================================================================
  const ADDUCTS = { m: ['M (neutral)', {}, 0], h: ['[M+H]⁺', { H: 1 }, 1], na: ['[M+Na]⁺', { Na: 1 }, 1], k: ['[M+K]⁺', { K: 1 }, 1], nh4: ['[M+NH₄]⁺', { N: 1, H: 4 }, 1], mh: ['[M−H]⁻', { H: -1 }, -1], cl: ['[M+Cl]⁻', { Cl: 1 }, -1], rad: ['M⁺• (electron ionization)', {}, 1] };
  const MS = {
    name: 'ms', title: 'Exact mass and isotope patterns',
    summary: 'What a mass spectrometer shows for a molecular formula: the mass of the lightest molecule to four decimal places, and the cluster of isotope peaks above it.',
    defaults: { f: 'C6H4BrCl', ion: 'rad' },
    fields: ['f', 'ion'], numeric: [],
    form: row(tfld('f', 'Molecular formula', '', 'of the neutral molecule'), sel('ion', 'Ion observed', Object.keys(ADDUCTS).map((k) => [k, ADDUCTS[k][0]]))),
    help: ['## Why one compound gives a cluster of peaks',
      '',
      'A mass spectrometer weighs single ions, so it sees each combination of isotopes separately. The **monoisotopic peak** is the ion made only of the most abundant isotope of every element; its exact mass, to a few parts per million, can pin down a molecular formula. The molar mass on a reagent bottle is an average over all the isotopes and matches no single peak.',
      '',
      'The peaks above it come from the heavier isotopes. Carbon-13 is 1.07% of carbon, so the peak one unit up is about 1.1% of the monoisotopic peak for each carbon. Chlorine (³⁵Cl and ³⁷Cl, about 3 to 1) and bromine (⁷⁹Br and ⁸¹Br, nearly 1 to 1) are unmistakable two units up, and sulfur adds 4.5% there for each atom.',
      '',
      'The pattern is worked out by combining the isotope abundances of every atom in the formula (values from the NIST table of isotopic compositions). The **nitrogen rule**: a molecule of C, H, N, O, S and halogens with an odd nominal mass has an odd number of nitrogen atoms.'].join('\n'),
    compute(p, W) {
      const f = String(p.f || '').trim();
      if (!f) throw new Error('Enter a molecular formula.');
      if (C.formulaCharge(f)) throw new Error('Enter the formula of the neutral molecule, and choose the ion from the list.');
      const ad = ADDUCTS[p.ion] || ADDUCTS.m, cnt = C.parseFormula(f), ion = Object.assign({}, cnt);
      Object.keys(ad[1]).forEach((s) => { ion[s] = (ion[s] || 0) + ad[1][s]; if (ion[s] < 0) throw new Error('The molecule has no ' + s + ' to lose.'); if (ion[s] === 0) delete ion[s]; });
      const z = ad[2], me = C.m_e / C.u, mono = C.monoisotopicMass(ion) - z * me, pat = C.isotopePattern(ion, 0.05).map((r) => [r[0], r[1] - z * me, r[2]]);
      const base = pat.reduce((a, b) => (b[2] > a[2] ? b : a));
      const nominal = Object.keys(cnt).reduce((t, s) => t + cnt[s] * (s === 'D' ? 2 : C.isotopes(s).reduce((a, b) => (b[2] > a[2] ? b : a))[0]), 0);
      const chart = sticks({ W: W, label: 'Isotope pattern of ' + f, xtitle: z ? 'm/z' : 'Mass (u)', ytitle: 'Relative height (%)', xmin: pat[0][0] - 1.5, xmax: pat[pat.length - 1][0] + 1.5, xfmt: (v) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : ''),
        lines: pat.map((r) => ({ x: r[0], h: r[2], tip: (z ? 'm/z ' : '') + r[1].toFixed(4) + ': ' + r[2].toFixed(1) + '%' })) });
      const hints = [];
      if (cnt.Cl || cnt.Br) hints.push((cnt.Cl ? cnt.Cl + ' chlorine' + (cnt.Cl > 1 ? 's' : '') : '') + (cnt.Cl && cnt.Br ? ' and ' : '') + (cnt.Br ? cnt.Br + ' bromine' + (cnt.Br > 1 ? 's' : '') : '') + ' spread the cluster over peaks two units apart.');
      if (cnt.C) hints.push('With ' + cnt.C + ' carbon' + (cnt.C > 1 ? 's' : '') + ', carbon-13 alone puts about ' + num(1.0816 * cnt.C, 1) + '% of the lightest peak one unit above it.');
      let dbe = '';
      try { dbe = 'Degrees of unsaturation: <b>' + num(C.unsaturation(cnt), 1).replace('.0', '') + '</b>. '; } catch (e) { /* not defined for these elements */ }
      const nN = cnt.N || 0;
      return {
        html: stats([stat(mono.toFixed(4), (z ? 'm/z of the monoisotopic ' + esc(ad[0]) : 'monoisotopic mass, u')), stat(num(C.molarMass(cnt), 2), 'g/mol, average molar mass'), stat(String(base[0]), 'nominal mass of the tallest peak'), stat(String(pat.length), 'peaks above 0.05%')]) +
          chart + '<p>' + dbe + 'Nominal mass ' + nominal + ' is ' + (nominal % 2 ? 'odd' : 'even') + ' with ' + (nN ? nN : 'no') + ' nitrogen atom' + (nN === 1 ? '' : 's') + '. ' + hints.join(' ') + '</p>' +
          table([z ? 'Nominal m/z' : 'Nominal mass', z ? 'Exact m/z' : 'Exact mass (u)', 'Relative height'], pat.map((r) => [String(r[0]), r[1].toFixed(4), num(r[2], 1) + '%'])) +
          note('Heights are relative to the tallest peak. The ion carries one charge, so m/z equals the mass of the ion; the mass of the electron lost or gained (0.00055 u) is included.'),
        python: ['import chem', '', 'ion = ' + pys(C.hill(ion)), 'print(round(chem.monoisotopic_mass(ion) - (' + z + ') * chem.ELECTRON_MASS / chem.ATOMIC_MASS_UNIT, 4))', 'for nominal, exact, height in chem.isotope_pattern(ion):', '    print(nominal, round(exact, 4), round(height, 1))'].join('\n'),
      };
    },
  };

  // =====================================================================================================================
  // 14. NMR multiplets
  // =====================================================================================================================
  const NMR = {
    name: 'nmr', title: 'NMR multiplets',
    summary: 'The first-order splitting pattern of a proton signal: how many lines, how tall, and where they fall in hertz and in ppm on a spectrometer of your choice.',
    defaults: { d: 2.50, mhz: 400, n1: 3, j1: 7.0, n2: 1, j2: 2.0, n3: 0, j3: 0 },
    fields: ['d', 'mhz', 'n1', 'j1', 'n2', 'j2', 'n3', 'j3'], numeric: ['d', 'mhz', 'n1', 'j1', 'n2', 'j2', 'n3', 'j3'],
    form: row(nfld('d', 'Chemical shift (ppm)', ''), nfld('mhz', 'Spectrometer frequency (MHz)', 'min="1"')) +
      row(nfld('n1', 'Neighbors in the first group', 'min="0" max="9" step="1"'), nfld('j1', 'Coupling constant J (Hz)', 'min="0"'), nfld('n2', 'Neighbors in a second group', 'min="0" max="9" step="1"'), nfld('j2', 'Its J (Hz)', 'min="0"')) +
      row(nfld('n3', 'Neighbors in a third group', 'min="0" max="9" step="1"'), nfld('j3', 'Its J (Hz)', 'min="0"')),
    help: ['## Splitting, one group of neighbors at a time',
      '',
      'A proton with $n$ equivalent neighboring protons appears as $n + 1$ lines, spaced by the coupling constant $J$, with heights given by a row of Pascal\'s triangle: 1:1, 1:2:1, 1:3:3:1 and so on. Neighbors of a second kind, with a different $J$, split every one of those lines again. The page builds the pattern exactly that way, as a splitting tree.',
      '',
      'Coupling constants are fixed in hertz, while chemical shifts are fixed in ppm. On a stronger magnet the same $J$ covers fewer ppm, so multiplets look narrower and overlap less:',
      '',
      '$$\\Delta\\nu\\,(\\text{Hz}) = \\Delta\\delta\\,(\\text{ppm}) \\times \\nu_0\\,(\\text{MHz}).$$',
      '',
      'The $n + 1$ rule is a first-order result. It holds when the coupled protons differ in shift by much more than $J$, roughly $\\Delta\\nu/J > 10$. When they are closer, the inner lines grow at the expense of the outer ones (the pattern "leans" toward its partner) and, closer still, the simple pattern breaks down. Exchangeable OH and NH protons often show no splitting at all.'].join('\n'),
    compute(p, W) {
      const d = need(p.d, 'the chemical shift'), mhz = pos(p.mhz, 'the spectrometer frequency');
      const groups = [[p.n1, p.j1], [p.n2, p.j2], [p.n3, p.j3]].map((g) => [Math.round(opt(g[0], 0)), opt(g[1], 0)]).filter((g) => g[0] > 0 && g[1] > 0);
      groups.forEach((g) => { if (g[0] > 9) throw new Error('This page handles up to nine neighbors in a group.'); });
      groups.sort((a, b) => b[1] - a[1]);
      const pascal = (n) => { let r = [1]; for (let i = 0; i < n; i++) r = [1].concat(r.slice(1).map((v, k) => v + r[k]), [1]); return r; };
      let lines = [[0, 1]];
      groups.forEach((g) => { const row0 = pascal(g[0]), nxt = []; lines.forEach((l) => row0.forEach((h, k) => nxt.push([l[0] + (k - g[0] / 2) * g[1], l[1] * h]))); lines = nxt; });
      // lines that fall at the same place add up
      lines.sort((a, b) => a[0] - b[0]);
      const merged = [];
      lines.forEach((l) => { const last = merged[merged.length - 1]; if (last && Math.abs(last[0] - l[0]) < 1e-6) last[1] += l[1]; else merged.push(l.slice()); });
      const NAMES = ['singlet', 'doublet', 'triplet', 'quartet', 'quintet', 'sextet', 'septet', 'octet', 'nonet', 'decet'];
      const pretty = groups.length ? groups.map((g, i) => NAMES[g[0]] + (i ? 's' : '')).join(' of ') : 'singlet';
      const width = merged[merged.length - 1][0] - merged[0][0], tot = merged.reduce((s, l) => s + l[1], 0), span = Math.max(width * 1.5, 12) / mhz;
      const chart = sticks({ W: W, label: 'Stick spectrum of the multiplet', xtitle: 'Chemical shift (ppm)', ytitle: 'Relative height', reverse: true, xmin: d - span / 2, xmax: d + span / 2, xfmt: (v) => v.toFixed(span < 0.1 ? 3 : 2),
        lines: merged.map((l) => ({ x: d + l[0] / mhz, h: l[1], tip: (d + l[0] / mhz).toFixed(4) + ' ppm (' + (l[0] >= 0 ? '+' : MINUS) + Math.abs(l[0]).toFixed(2) + ' Hz): height ' + l[1] })), caption: 'The ppm axis runs from high values on the left to low on the right, as NMR spectra are drawn.' });
      return {
        html: stats([stat(pretty, 'first-order pattern'), stat(String(merged.length), 'lines'), stat(num(width, 2) + ' Hz', 'from the first line to the last'), stat(num(width / mhz, 4) + ' ppm', 'the same width at ' + num(mhz, 0) + ' MHz')]) + chart +
          table(['Line', 'Offset (Hz)', 'Position (ppm)', 'Relative height', 'Share of the signal'], merged.map((l, i) => [String(i + 1), (l[0] >= 0 ? '+' : MINUS) + Math.abs(l[0]).toFixed(2), (d + l[0] / mhz).toFixed(4), String(l[1]), num(100 * l[1] / tot, 1) + '%'])) +
          (groups.length > 1 && merged.length < groups.reduce((t, g) => t * (g[0] + 1), 1) ? note('Some lines of the splitting tree fall on top of one another and add, so fewer lines show than the ' + groups.reduce((t, g) => t * (g[0] + 1), 1) + ' the tree has.') : ''),
        python: ['import chem', '', 'lines = [(0.0, 1)]'].concat(groups.map((g) => 'lines = [(x + (k - ' + g[0] + ' / 2) * ' + pyf(g[1]) + ', h * w) for x, h in lines for k, w in enumerate(chem.pascal_row(' + g[0] + '))]'),
          ['for hz, height in sorted(lines):', '    print(round(' + pyf(d) + ' + chem.nmr_ppm(hz, ' + pyf(mhz) + '), 4), "ppm", height)']).join('\n'),
      };
    },
  };

  // =====================================================================================================================
  // 15. quantum models
  // =====================================================================================================================
  const SERIES = ['', 'Lyman (ultraviolet)', 'Balmer (visible and near ultraviolet)', 'Paschen (infrared)', 'Brackett (infrared)', 'Pfund (infrared)'];
  const QM = {
    name: 'quantum', title: 'Quantum models',
    summary: 'Four models that can be solved exactly, with their energy levels and the light they absorb or emit: the particle in a box, the one-electron atom, the harmonic oscillator and the rigid rotor.',
    defaults: { model: 'box', L: 0.73, ne: 6, Z: 1, n1: 2, n2: 3, m1: 1.00783, m2: 34.96885, k: 516, r: 127.5, T: 298.15 },
    fields: ['model', 'L', 'ne', 'Z', 'n1', 'n2', 'm1', 'm2', 'k', 'r', 'T'], numeric: ['L', 'ne', 'Z', 'n1', 'n2', 'm1', 'm2', 'k', 'r', 'T'],
    form: row(sel('model', 'Model', [['box', 'particle in a box (π electrons of a chain)'], ['atom', 'one-electron atom or ion'], ['osc', 'harmonic oscillator (a vibrating bond)'], ['rot', 'rigid rotor (a rotating molecule)']]),
      nfld('L', 'Box length (nm)', 'min="0"', 'box'), nfld('ne', 'Electrons in the box', 'min="1" step="1"', 'box: two per level'), nfld('T', 'Temperature (K)', 'min="1"', 'oscillator and rotor: populations')) +
      row(nfld('Z', 'Nuclear charge Z', 'min="1" step="1"', 'atom'), nfld('n1', 'Lower level n', 'min="1" step="1"', 'atom'), nfld('n2', 'Upper level n', 'min="2" step="1"', 'atom')) +
      row(nfld('m1', 'Mass of atom 1 (u)', 'min="0"', 'oscillator and rotor'), nfld('m2', 'Mass of atom 2 (u)', 'min="0"'), nfld('k', 'Force constant (N/m)', 'min="0"', 'oscillator'), nfld('r', 'Bond length (pm)', 'min="0"', 'rotor')),
    help: ['## Four exact answers',
      '',
      '| Model | Energy levels | What it describes |',
      '| --- | --- | --- |',
      '| Particle in a box | $E_n = \\dfrac{n^2h^2}{8mL^2}$, $n = 1, 2, \\ldots$ | π electrons free to move along a conjugated chain |',
      '| One-electron atom | $E_n = -\\dfrac{Z^2 hcR_\\infty}{n^2}$ | H, He⁺, Li²⁺ and their line spectra |',
      '| Harmonic oscillator | $E_v = (v + \\tfrac12)h\\nu$, $\\tilde{\\nu} = \\dfrac{1}{2\\pi c}\\sqrt{\\dfrac{k}{\\mu}}$ | the stretching of a bond, seen in the infrared |',
      '| Rigid rotor | $E_J = hcBJ(J+1)$, $B = \\dfrac{h}{8\\pi^2 c\\,\\mu r^2}$ | the rotation of a diatomic molecule, seen in the microwave |',
      '',
      'Here $\\mu = m_1m_2/(m_1 + m_2)$ is the reduced mass. Each model is an idealization: real bonds are anharmonic and stretch as they spin, and real π electrons repel one another. The models still give the right size of the numbers and the right trends, which is why they come first.',
      '',
      'The defaults are a six-electron chain about the length of hexatriene, the red Balmer line of hydrogen, and ¹H³⁵Cl with a force constant of 516 N/m and a bond length of 127.5 pm.'].join('\n'),
    after(p) {
      const on = { box: ['L', 'ne'], atom: ['Z', 'n1', 'n2'], osc: ['m1', 'm2', 'k', 'T'], rot: ['m1', 'm2', 'r', 'T'] }[p.model] || [];
      ['L', 'ne', 'Z', 'n1', 'n2', 'm1', 'm2', 'k', 'r', 'T'].forEach((id) => { const el = $('#t-' + id); if (el) el.disabled = on.indexOf(id) < 0; });
    },
    compute(p, W) {
      const hc = C.h * C.c, eV = (E) => sig(E / C.e, 4) + ' eV';
      if (p.model === 'box') {
        const L = pos(p.L, 'the box length') * 1e-9, ne = Math.round(pos(p.ne, 'the number of electrons')), E1 = C.h * C.h / (8 * C.m_e * L * L);
        const homo = Math.ceil(ne / 2), lumo = homo + (ne % 2 === 0 ? 1 : 0), top = Math.max(lumo + 1, 4);
        const lv = []; for (let n = 1; n <= top; n++) lv.push({ e: n * n, name: 'n = ' + n, occ: Math.max(0, Math.min(2, ne - 2 * (n - 1))) });
        const dE = (lumo * lumo - homo * homo) * E1, tiles = [stat(sig(E1, 3) + ' J', 'E₁, the lowest level (' + eV(E1) + ')')];
        if (lumo > homo) tiles.push(stat(sig(hc / dE * 1e9, 4) + ' nm', 'absorbed going from n = ' + homo + ' to n = ' + lumo), stat(sig(dE * C.N_A / 1000, 4) + ' kJ/mol', 'energy of that step'));
        return { html: stats(tiles) + levels({ W: W, label: 'Energy levels of the particle in a box with their electrons', levels: lv, ytitle: 'Energy (levels rise as n²)' }) +
            table(['Level n', 'Energy (J)', 'Energy (eV)', 'Electrons'], lv.map((l, i) => [String(i + 1), sig((i + 1) * (i + 1) * E1, 3), sig((i + 1) * (i + 1) * E1 / C.e, 3), String(l.occ)])) +
            note('Electrons fill the levels from the bottom, two to a level with opposite spins. The longest-wavelength absorption lifts one electron from the highest filled level to the lowest empty one. Doubling the box length cuts every energy to a quarter: longer conjugated chains absorb at longer wavelengths.'),
          python: ['import chem', '', 'L = ' + pyf(L), 'gap = chem.particle_in_box(' + lumo + ', L) - chem.particle_in_box(' + homo + ', L)', 'print(chem.wavelength_from_energy(gap), "nm")'].join('\n') };
      }
      if (p.model === 'atom') {
        const Z = Math.round(pos(p.Z, 'the nuclear charge')), n1 = Math.round(pos(p.n1, 'the lower level')), n2 = Math.round(pos(p.n2, 'the upper level'));
        if (n2 <= n1) throw new Error('The upper level must be above the lower level.');
        const En = (n) => -Z * Z * hc * C.RYDBERG / (n * n), dE = En(n2) - En(n1), lam = hc / dE * 1e9;
        const lv = []; for (let n = 1; n <= Math.max(6, n2); n++) lv.push({ e: En(n) / C.e, name: 'n = ' + n, occ: 0 });
        return { html: stats([stat(sig(lam, 5) + ' nm', 'wavelength of the n = ' + n2 + ' → ' + n1 + ' line (vacuum)'), stat(sig(dE / C.e, 4) + ' eV', 'photon energy'), stat(sig(-En(n1) / C.e, 4) + ' eV', 'energy to ionize from n = ' + n1),
            stat(Z === 1 && SERIES[n1] ? SERIES[n1].split(' ')[0] : 'n = ' + n1, Z === 1 && SERIES[n1] ? 'series of hydrogen ' + SERIES[n1].replace(/^\S+ /, '') : 'lower level')]) +
            levels({ W: W, label: 'Energy levels of the one-electron atom', levels: lv, ytitle: 'Energy (eV); levels crowd toward zero' }) +
            table(['Level n', 'Energy (eV)', 'Energy (J)'], lv.map((l, i) => [String(i + 1), sig(l.e, 5), sig(l.e * C.e, 4)])) +
            note('The Rydberg constant used is the one for a nucleus of infinite mass. The measured lines of hydrogen lie about 0.05% to longer wavelength because the proton is not infinitely heavy (the red Balmer line is at 656.3 nm in air against 656.1 nm here).'),
          python: ['import chem', '', 'print(chem.rydberg_wavelength(' + n1 + ', ' + n2 + ', Z=' + Z + '), "nm")', 'print((chem.hydrogen_energy(' + n2 + ', ' + Z + ') - chem.hydrogen_energy(' + n1 + ', ' + Z + ')) / chem.EV, "eV")'].join('\n') };
      }
      const m1 = pos(p.m1, 'the mass of atom 1'), m2 = pos(p.m2, 'the mass of atom 2'), mu = m1 * m2 / (m1 + m2) * C.u, T = pos(p.T, 'the temperature');
      if (p.model === 'osc') {
        const k = pos(p.k, 'the force constant'), wn = Math.sqrt(k / mu) / (2 * Math.PI * C.c * 100), E = hc * wn * 100, ratio = Math.exp(-E / (C.k_B * T));
        const lv = []; for (let v = 0; v <= 4; v++) lv.push({ e: v + 0.5, name: 'v = ' + v, occ: 0 });
        return { html: stats([stat(num(wn, 1) + ' cm<sup>' + MINUS + '1</sup>', 'fundamental wavenumber'), stat(num(1e4 / wn, 3) + ' µm', 'wavelength absorbed'), stat(num(E * C.N_A / 2000, 2) + ' kJ/mol', 'zero-point energy, ½hν'), stat(sig(ratio, 3), 'molecules in v = 1 for each in v = 0 at ' + num(T, 0) + ' K')]) +
            '<div class="sim-eq">' + tex('\\mu = \\frac{(' + m1 + ')(' + m2 + ')}{' + m1 + ' + ' + m2 + '} = ' + (mu / C.u).toFixed(4) + '\\ \\text{u}, \\qquad \\tilde{\\nu} = \\frac{1}{2\\pi c}\\sqrt{\\frac{k}{\\mu}} = ' + wn.toFixed(1) + '\\ \\text{cm}^{-1}') + '</div>' +
            levels({ W: W, label: 'Evenly spaced energy levels of the harmonic oscillator', levels: lv, ytitle: 'Energy in units of hν' }) +
            note('The levels are evenly spaced, so the model predicts one absorption, v = 0 → 1. A heavier isotope lowers the wavenumber by the square root of the ratio of reduced masses; a stiffer bond raises it. Real bonds are anharmonic: the levels close up and weak overtones appear.'),
          python: ['import chem', '', 'print(chem.harmonic_wavenumber(' + pyf(k) + ', ' + pyf(m1) + ', ' + pyf(m2) + '), "1/cm")'].join('\n') };
      }
      const r = pos(p.r, 'the bond length') * 1e-12, I = mu * r * r, B = C.h / (8 * Math.PI * Math.PI * C.c * 100 * I), kT = C.k_B * T / (hc * 100);
      const lv = []; let jmax = 0, best = 0;
      for (let J = 0; J <= 6; J++) lv.push({ e: J * (J + 1), name: 'J = ' + J, occ: 0 });
      for (let J = 0; J < 200; J++) { const pop = (2 * J + 1) * Math.exp(-B * J * (J + 1) / kT); if (pop > best) { best = pop; jmax = J; } }
      return { html: stats([stat(num(B, 3) + ' cm<sup>' + MINUS + '1</sup>', 'rotational constant B'), stat(num(2 * B, 3) + ' cm<sup>' + MINUS + '1</sup>', 'spacing of the lines, 2B'), stat(sig(I, 4) + ' kg·m²', 'moment of inertia'), stat('J = ' + jmax, 'most populated level at ' + num(T, 0) + ' K')]) +
          '<div class="sim-eq">' + tex('I = \\mu r^2 = ' + (mu / C.u).toFixed(4) + '\\ \\text{u} \\times (' + p.r + '\\ \\text{pm})^2, \\qquad B = \\frac{h}{8\\pi^2 c I} = ' + B.toFixed(3) + '\\ \\text{cm}^{-1}') + '</div>' +
          levels({ W: W, label: 'Energy levels of the rigid rotor, which spread apart as J rises', levels: lv, ytitle: 'Energy in units of hcB' }) +
          table(['Transition', 'Wavenumber (cm⁻¹)', 'Frequency (GHz)'], [0, 1, 2, 3].map((J) => ['J = ' + J + ' → ' + (J + 1), num(2 * B * (J + 1), 3), num(2 * B * (J + 1) * 100 * C.c / 1e9, 2)])) +
          note('A pure rotational spectrum needs a permanent dipole moment, and its lines are evenly spaced by 2B. Each level J holds 2J + 1 states, which is why the most populated level is not the lowest.'),
        python: ['import chem', '', 'print(chem.rotational_constant(' + pyf(p.r) + ', ' + pyf(m1) + ', ' + pyf(m2) + '), "1/cm")'].join('\n') };
    },
  };

  // =====================================================================================================================
  // 16. Hueckel orbitals of a conjugated hydrocarbon
  // =====================================================================================================================
  const HUCKEL_EX = [['C=C', 'ethene'], ['C=CC=C', 'buta-1,3-diene'], ['C=CC=CC=C', 'hexa-1,3,5-triene'], ['c1ccccc1', 'benzene'], ['c1ccc2ccccc2c1', 'naphthalene'], ['C=C[CH2+]', 'allyl cation'], ['C=C[CH2-]', 'allyl anion'],
    ['[cH-]1cccc1', 'cyclopentadienyl anion'], ['C1=CC=C1', 'cyclobutadiene'], ['c1ccc2cccc2cc1', 'azulene'], ['C=Cc1ccccc1', 'styrene'], ['C=C1C=CC=C1', 'fulvene']];
  // the carbon atoms that carry a p orbital, the bonds between them, and the electrons each brings
  function piSystem(mol) {
    const A = mol.atoms, isPi = {};
    A.forEach((a) => { if (a.el === 'C' && (a.hyb === 'sp2' || a.aro)) isPi[a.i] = 1; });
    A.forEach((a) => { if (a.el === 'C' && a.charge === -1 && !isPi[a.i] && a.nbrs.some((j) => isPi[j])) isPi[a.i] = 2; });     // a carbanion next to the system joins it
    if (A.some((a) => a.el === 'C' && a.hyb === 'sp')) throw new Error('A triple bond or two double bonds on one carbon make two π systems at right angles. This page handles one planar π system: leave those out.');
    const hetero = A.filter((a) => a.el !== 'C' && a.el !== 'H' && a.nbrs.some((j) => isPi[j]));
    if (hetero.length) throw new Error('This page handles conjugated hydrocarbons. An atom of ' + EL_NAME(hetero[0].el) + ' on the π system needs its own parameters: use chem.huckel in Python with values from your table.');
    const atoms = A.filter((a) => isPi[a.i]).map((a) => a.i);
    if (atoms.length < 2) throw new Error('The structure has no π system: draw at least one carbon-carbon double bond.');
    if (atoms.length > 24) throw new Error('This page handles π systems of up to 24 carbon atoms.');
    const idx = {}; atoms.forEach((x, k) => { idx[x] = k; });
    const bonds = mol.bonds.filter((b) => isPi[b.a] && isPi[b.b]).map((b) => [idx[b.a], idx[b.b]]);
    const el = atoms.map((x) => (A[x].charge === 1 ? 0 : A[x].charge === -1 ? 2 : 1));
    return { atoms: atoms, bonds: bonds, electrons: el.reduce((s, v) => s + v, 0), doubles: mol.bonds.filter((b) => isPi[b.a] && isPi[b.b] && b.order === 2).length };
  }
  const EL_NAME = (s) => (M.EL[s] && M.EL[s].name) || s;
  const HUCKEL = {
    name: 'huckel', title: 'Hückel orbitals',
    summary: 'The π molecular orbitals of a conjugated hydrocarbon from its structure: energy levels and how they fill, the π-bond order of every bond, and what delocalization is worth.',
    defaults: { smi: 'C=CC=C' },
    fields: ['smi'], numeric: [],
    form: row(wide(tfld('smi', 'Structure, as SMILES', '', 'Carbon and hydrogen only. A charged carbon is written in brackets: C=C[CH2+]'))) +
      '<div class="sim-examples"><span>Examples:</span>' + HUCKEL_EX.map((e) => '<button type="button" class="btn btn-sm" data-smi="' + esc(e[0]) + '">' + esc(e[1]) + '</button>').join('') + '</div>',
    help: ['## The simplest molecular orbital theory',
      '',
      'Hückel theory treats only the π electrons of a planar conjugated molecule. Each carbon contributes one p orbital; every carbon has the same energy $\\alpha$, every pair of bonded neighbors interacts with the same energy $\\beta$ (a negative number), and nothing else is counted. The orbital energies are then',
      '',
      '$$E = \\alpha + x\\beta,$$',
      '',
      'where the values of $x$ are the eigenvalues of the molecule\'s connection table, the matrix with a 1 for every bonded pair. Positive $x$ means lower in energy than an isolated p orbital (bonding); negative $x$, higher (antibonding).',
      '',
      'An isolated double bond holds its two electrons at $\\alpha + \\beta$ each, $2\\beta$ of bonding in all. The **delocalization energy** is how much more bonding the real molecule has than that many separate double bonds. A ring with $4n + 2$ π electrons fills its bonding levels exactly and gains much (benzene: $2\\beta$); a ring with $4n$ gains nothing and has two half-filled levels at the same energy.',
      '',
      'The π-bond order between two neighbors, summed over the filled orbitals, runs from 1 in ethene to $\\tfrac23$ in benzene: a single number for how much double-bond character a bond has. The theory ignores electron repulsion and bond-length changes, so its numbers are for comparing molecules, not for predicting spectra.'].join('\n'),
    after(p, render) { App.$$('.sim-examples [data-smi]').forEach((b) => b.addEventListener('click', () => { $('#t-smi').value = b.dataset.smi; render(); })); },
    compute(p, W) {
      const smi = String(p.smi || '').trim();
      if (!smi) throw new Error('Enter a structure as SMILES, or choose an example.');
      const mol = M.parse(smi);
      if (mol.errors.length) throw new Error('This SMILES cannot be read: ' + mol.errors.join('; ') + '.');
      const pi = piSystem(mol), n = pi.atoms.length, res = C.huckel(n, pi.bonds), x = res.x, vec = res.vectors;
      // fill from the most bonding level up, two per level; a level shared by several orbitals shares its electrons
      const occ = new Array(n).fill(0);
      let left = pi.electrons, k = 0;
      while (k < n && left > 0) {
        let j = k; while (j + 1 < n && Math.abs(x[j + 1] - x[k]) < 1e-7) j++;
        const deg = j - k + 1, take = Math.min(left, 2 * deg);
        for (let t = k; t <= j; t++) occ[t] = take / deg;
        left -= take; k = j + 1;
      }
      const Epi = occ.reduce((s, o, i) => s + o * x[i], 0), loc = 2 * pi.doubles, homo = occ.reduce((a, o, i) => (o > 0 ? i : a), 0), lumo = occ.findIndex((o) => o < 2);
      const open = occ.some((o) => o > 0 && o < 2);
      const num2 = {}; pi.atoms.forEach((a, i) => { num2[a] = String(i + 1); });
      M.layout(mol, {});
      const drawing = mol.clash > 0 ? '' : '<div class="mol-scroll mol-big">' + M.svg(mol, { numbers: num2, label: 'Structure with its π carbons numbered' }) + '</div>';
      const q = pi.atoms.map((a, i) => (mol.atoms[a].charge === 1 ? 0 : mol.atoms[a].charge === -1 ? 2 : 1) - occ.reduce((s, o, kk) => s + o * vec[kk][i] * vec[kk][i], 0));
      const bo = pi.bonds.map((b) => occ.reduce((s, o, kk) => s + o * vec[kk][b[0]] * vec[kk][b[1]], 0));
      // beta is negative, so the largest x is the lowest energy: draw the levels by -x, bonding at the bottom
      const lv = x.map((v, i) => ({ e: -v, name: (v >= 0 ? 'α + ' : 'α ' + MINUS + ' ') + Math.abs(v).toFixed(3) + 'β', occ: Math.round(occ[i]) }));
      const tiles = [stat(String(pi.electrons), 'π electrons on ' + n + ' carbons'), stat(num(Epi, 3) + 'β', 'total π energy, beyond ' + pi.electrons + 'α'), stat(num(Epi - loc, 3) + 'β', 'delocalization energy, against ' + pi.doubles + ' separate double bond' + (pi.doubles === 1 ? '' : 's'))];
      if (lumo >= 0 && lumo > homo) tiles.push(stat(num(x[homo] - x[lumo], 3) + '|β|', 'gap between the highest filled and lowest empty orbital'));
      return {
        html: stats(tiles) + drawing + levels({ W: W, label: 'Hückel energy levels with their electrons', levels: lv, ytitle: 'Energy (bonding at the bottom)' }) +
          (open ? note('Two or more orbitals share the highest occupied energy and are not full. By Hund\'s rule the electrons go one to each with parallel spins, so the simple theory predicts an open-shell molecule: a sign of instability, as in rings with 4n π electrons.') : '') +
          table(['Orbital', 'x', 'Energy', 'Electrons'].concat(n <= 10 ? pi.atoms.map((_, i) => 'c' + (i + 1)) : []), x.map((v, i) => [String(i + 1), v.toFixed(4), lv[i].name, String(+occ[i].toFixed(2))].concat(n <= 10 ? vec[i].map((c0) => (Math.abs(c0) < 5e-5 ? '0' : c0.toFixed(3))) : []))) +
          table(['Bond', 'Pi bond order'], pi.bonds.map((b, i) => ['C' + (b[0] + 1) + '–C' + (b[1] + 1), bo[i].toFixed(3)])) +
          table(['Carbon', 'Pi charge'], pi.atoms.map((_, i) => ['C' + (i + 1), (Math.abs(q[i]) < 5e-4 ? '0.000' : (q[i] > 0 ? '+' : MINUS) + Math.abs(q[i]).toFixed(3))])) +
          note('Coefficients c1, c2, … give each carbon\'s share of an orbital; the sign of an orbital as a whole is arbitrary. Orbitals of equal energy can be mixed with one another, so their separate coefficients are not unique, but bond orders and charges are.'),
        python: ['import chem', '', 'bonds = [' + pi.bonds.map((b) => '(' + b[0] + ', ' + b[1] + ')').join(', ') + ']   # carbons numbered from 0', 'levels = chem.huckel(' + n + ', bonds)', 'print(levels)', 'print(chem.huckel_pi_energy(levels, ' + pi.electrons + '), "beta")'].join('\n'),
      };
    },
  };

  // =====================================================================================================================
  // 17. structure explorer
  // =====================================================================================================================
  const STRUCT_EX = [['CC(=O)Oc1ccccc1C(=O)O', 'aspirin'], ['Cn1cnc2c1c(=O)n(C)c(=O)n2C', 'caffeine'], ['N[C@@H](Cc1ccccc1)C(=O)O', 'L-phenylalanine'], ['OC[C@H]1O[C@@H](O)[C@H](O)[C@@H](O)[C@@H]1O', 'β-D-glucose'],
    ['CC(C)Cc1ccc(cc1)[C@H](C)C(=O)O', '(S)-ibuprofen'], ['C[C@H](CCCC(C)C)[C@H]1CC[C@@H]2[C@@]1(CC[C@H]3[C@H]2CC=C4[C@@]3(CC[C@@H](C4)O)C)C', 'cholesterol'], ['CCCCCCCC/C=C\\CCCCCCCC(=O)O', 'oleic acid'],
    ['Nc1ncnc2c1ncn2[C@@H]1O[C@H](COP(=O)(O)OP(=O)(O)OP(=O)(O)O)[C@@H](O)[C@H]1O', 'ATP'], ['C[C@@H]1CC[C@H]([C@@H](C1)O)C(C)C', '(−)-menthol'], ['CC(=O)NCCC1=CNc2c1cc(OC)cc2', 'melatonin']];
  const SHOW = [['', 'nothing'], ['groups', 'functional groups'], ['chirality-centers', 'chirality centers'], ['sp3-carbons', 'sp³ carbons'], ['sp2-carbons', 'sp² carbons'], ['aromatic-atoms', 'aromatic atoms'], ['hbond-donors', 'hydrogen-bond donors'],
    ['hbond-acceptors', 'hydrogen-bond acceptors (N and O)'], ['rotatable-bonds', 'rotatable single bonds'], ['ez-bonds', 'double bonds that can be E or Z']];
  const STRUCT = {
    name: 'structure', title: 'Structure explorer',
    summary: 'Type a structure as SMILES and see it drawn, with its formula and masses, its functional groups, its chirality centers with R and S, how many different carbons it has, and the parts a question might ask you to find.',
    defaults: { smi: 'CC(C)Cc1ccc(cc1)[C@H](C)C(=O)O', show: 'groups' },
    fields: ['smi', 'show'], numeric: [],
    form: row(wide(tfld('smi', 'Structure, as SMILES', '')), sel('show', 'Mark on the drawing', SHOW)) +
      '<div class="sim-examples"><span>Examples:</span>' + STRUCT_EX.map((e) => '<button type="button" class="btn btn-sm" data-smi="' + esc(e[0]) + '">' + esc(e[1]) + '</button>').join('') + '</div>',
    help: ['## Writing a structure on one line',
      '',
      'SMILES is a way to type a structure. The drawings in this school\'s lessons are all made from it, by the same program that draws them here.',
      '',
      '- **Atoms** are their symbols; hydrogens on C, N, O, S, P and the halogens are filled in for you. `CCO` is ethanol.',
      '- **Bonds**: single bonds are understood, `=` is double and `#` is triple. `C=O` is formaldehyde, `CC#N` is acetonitrile.',
      '- **Branches** go in parentheses: `CC(C)O` is propan-2-ol, `CC(=O)O` is acetic acid.',
      '- **Rings** are closed by a matching digit on the two atoms that join: `C1CCCCC1` is cyclohexane.',
      '- **Aromatic rings** may be written in lower case: `c1ccccc1` is benzene, `c1ccncc1` is pyridine. A ring nitrogen that carries a hydrogen is `[nH]`.',
      '- **Charges and unusual atoms** go in square brackets with their hydrogens: `[NH4+]`, `[O-]`, `[Na+]`.',
      '- **Double-bond geometry** uses slashes: `C/C=C/C` is (*E*)-but-2-ene and `C/C=C\\C` is (*Z*).',
      '- **Chirality centers** are marked `@` or `@@`: looking from the first neighbor written, the others run counterclockwise for `@` and clockwise for `@@`. `N[C@@H](C)C(=O)O` is L-alanine.',
      '',
      'R and S are assigned here by the first sequence rule (atomic number, explored outward sphere by sphere), which settles nearly every case in a first course. Where two groups differ only in their own configuration or isotopes, the page says it cannot decide. Cage and many bridged ring systems cannot be drawn flat without overlaps; the page still reports their formula and counts.'].join('\n'),
    after(p, render) { App.$$('.sim-examples [data-smi]').forEach((b) => b.addEventListener('click', () => { $('#t-smi').value = b.dataset.smi; render(); })); },
    compute(p) {
      const smi = String(p.smi || '').trim();
      if (!smi) throw new Error('Enter a structure as SMILES, or choose an example.');
      const mol = M.parse(smi);
      if (mol.errors.length) throw new Error('This SMILES cannot be read: ' + mol.errors.join('; ') + '.');
      M.layout(mol, {});
      const f = M.formula(mol), d = M.descriptors(mol), groups = M.groups(mol), cnt = M.counts(mol);
      const state = {}, nums = {};
      let pick = 'atom', marked = '';
      if (p.show === 'groups') { pick = 'group'; groups.forEach((g, k) => { state['g' + k] = 'sel'; }); marked = groups.length + ' functional group' + (groups.length === 1 ? '' : 's') + ' marked.'; }
      else if (p.show) {
        const ids = M.derive(mol, p.show) || [];
        if (ids.length && ids[0][0] === 'b') pick = 'bond';
        ids.forEach((id) => { state[id] = 'sel'; });
        marked = ids.length + ' marked.' + (ids.unsure ? ' One atom has two groups of the same constitution that differ only in configuration; it gets a wedge but is not counted here.' : '');
      }
      mol.atoms.forEach((a) => { if (a.stereo || a.para) nums[a.i] = String(a.i + 1); });
      const drawing = mol.clash > 0 ? note('This ring system cannot be drawn flat without atoms or bonds overlapping (most cages and many bridged rings cannot), so no drawing is shown. The numbers below still hold.')
        : '<div class="mol-scroll mol-big">' + M.svg(mol, { state: state, pick: pick, numbers: nums, label: 'Structure, formula ' + f }) + '</div>' + (marked ? note(marked) : '');
      let mono = null; try { mono = C.monoisotopicMass(f); } catch (e) { /* no isotope data */ }
      const tiles = [stat(fhtml(f), 'molecular formula'), stat(num(M.mass(mol), 2), 'g/mol, molar mass')];
      if (mono != null) tiles.push(stat(mono.toFixed(4), 'monoisotopic mass, u'));
      tiles.push(stat(String(M.unsaturation(mol)), 'degrees of unsaturation'));
      const byName = {}; groups.forEach((g) => { byName[g.name] = (byName[g.name] || 0) + 1; });
      const centers = mol.atoms.filter((a) => a.stereo || a.para);
      const nC = (h) => mol.atoms.filter((a) => a.el === 'C' && a.hyb === h).length, don = M.derive(mol, 'hbond-donors').length, acc = M.derive(mol, 'hbond-acceptors').length;
      const ez = mol.bonds.filter((b) => b.ez);
      // what a carbon-13 spectrum counts: carbons in the same surroundings in space give one signal
      const S = M.shape(mol), carbons = mol.atoms.filter((a) => a.el === 'C'), kinds = {}, flat = {};
      carbons.forEach((a) => { kinds[S.cls[a.i]] = a.h; flat[a.sym] = 1; });
      const byH = [0, 0, 0, 0]; Object.keys(kinds).forEach((k) => { byH[Math.min(3, kinds[k])]++; });
      const nKinds = Object.keys(kinds).length, nFlat = Object.keys(flat).length;
      const nmr = !carbons.length ? '' : S.unsure ? note('Different carbons: not counted for this structure, because ' + S.unsure + '.')
        : table(['Different carbons (carbon-13 signals)', 'CH₃', 'CH₂', 'CH', 'No hydrogen'], [[nKinds + ' of ' + carbons.length + ' carbon' + (carbons.length === 1 ? '' : 's'), String(byH[3]), String(byH[2]), String(byH[1]), String(byH[0])]]) +
          (nKinds > nFlat ? note('Some of these carbons carry the same groups but sit in different surroundings: cis or trans to another group across a double bond or an amide bond, or beside a chirality center. In a measured spectrum such a pair can lie very close together or on one line; counting by the groups alone gives ' + nFlat + '.') : '');
      return {
        html: stats(tiles) + drawing +
          (Object.keys(byName).length ? table(['Functional group', 'Count'], Object.keys(byName).map((k) => [esc(k), String(byName[k])])) : note('No functional group from this page\'s list: a hydrocarbon skeleton only, or an inorganic species.')) +
          (centers.length ? table(['Atom (numbered in the drawing)', 'What it is', 'Configuration'], centers.map((a) => [String(a.i + 1), esc(M.atomWords(mol, a.i)), a.para ? 'fixes cis or trans; no R or S by the first rule' : d.atoms[a.i] === '?' ? 'the first sequence rule cannot decide' : d.atoms[a.i] ? '<b>' + d.atoms[a.i] + '</b>' : 'a chirality center, not specified in this SMILES'])) : '') +
          (ez.length ? table(['Double bond', 'Geometry'], ez.map((b) => ['between atoms ' + (b.a + 1) + ' and ' + (b.b + 1), d.bonds[b.i] ? '<b>' + d.bonds[b.i] + '</b>' : 'can be E or Z; not specified in this SMILES'])) : '') +
          table(['Count', 'Value'], [['Atoms other than hydrogen', String(mol.atoms.filter((a) => a.el !== 'H').length)], ['Hydrogens', String(cnt.H || 0)], ['Rings', String((mol.rings || []).length)], ['sp³, sp², sp carbons', nC('sp3') + ', ' + nC('sp2') + ', ' + nC('sp')],
            ['Hydrogen-bond donors (N–H and O–H)', String(don)], ['Hydrogen-bond acceptors (N and O)', String(acc)], ['Rotatable single bonds', String(M.derive(mol, 'rotatable-bonds').length)], ['Net charge', String(mol.atoms.reduce((s, a) => s + a.charge, 0))]]) + nmr,
        python: ['import chem', '', 'f = ' + pys(f.replace(/[+\u2212-]\d*$|\d*[+\u2212-]$/, '')), 'print(chem.molar_mass(f), "g/mol")', 'print(chem.percent_composition(f))', 'print(chem.unsaturation(f), "degrees of unsaturation")'].join('\n'),
      };
    },
  };

  const TOOLS = { formula: FORMULA, balance: BALANCE, equil: EQUIL, acid: ACID, titration: TITR, kinetics: KIN, enzyme: ENZ, gibbs: GIBBS, cell: CELL, light: LIGHT, calib: CALIB, stats: STATS, ms: MS, nmr: NMR, quantum: QM, huckel: HUCKEL, structure: STRUCT };
  const CARDS = [
    ['Amounts and reactions', [
      ['#tools-formula', 'Formulas, moles and composition', 'Molar mass, mass percent of each element, and grams, moles and particles.', 'M, n, N'],
      ['#tools-balance', 'Balancing equations and yields', 'Balanced equations with charges, the limiting reactant, and theoretical and percent yield.', 'Stoichiometry'],
      ['#tools-structure', 'Structure explorer', 'A structure drawn from SMILES, with its functional groups, chirality centers and formula.', 'Organic structures']]],
    ['Equilibrium', [
      ['#tools-equil', 'Equilibrium', 'Q against K, the direction of change, and a start, change, equilibrium table solved exactly.', 'K and Q'],
      ['#tools-acid', 'Acids, bases and buffers', 'Exact pH of acids, bases, salts and buffers, with the share of each species across the pH scale.', 'pH and pKa'],
      ['#tools-titration', 'Titration curves', 'The whole curve, its equivalence points and buffer regions, and a check of an indicator.', 'Acid-base titrations'],
      ['#tools-gibbs', 'Gibbs energy and temperature', 'ΔG and K from ΔH and ΔS at any temperature, and where the balance tips.', 'Thermodynamics'],
      ['#tools-cell', 'Cell potentials', 'The Nernst equation, with ΔG and K from a standard potential.', 'Electrochemistry']]],
    ['Rates', [
      ['#tools-kinetics', 'Reaction kinetics', 'Order and rate constant from concentration against time, and activation energy from an Arrhenius plot.', 'Rate laws'],
      ['#tools-enzyme', 'Enzyme kinetics', 'Vmax and Km by curve fit and by double-reciprocal plot, and the pattern of an inhibitor.', 'Michaelis-Menten']]],
    ['Spectra and quantum models', [
      ['#tools-light', 'Light and energy', 'Wavelength, wavenumber, frequency and energy of a photon, and its region of the spectrum.', 'E = hν'],
      ['#tools-ms', 'Exact mass and isotope patterns', 'Monoisotopic mass of a formula or ion and the cluster of isotope peaks.', 'Mass spectrometry'],
      ['#tools-nmr', 'NMR multiplets', 'First-order splitting patterns as stick spectra, in hertz and ppm.', 'The n + 1 rule'],
      ['#tools-quantum', 'Quantum models', 'Particle in a box, one-electron atom, harmonic oscillator and rigid rotor, with level diagrams.', 'Exact models'],
      ['#tools-huckel', 'Hückel orbitals', 'π orbital energies, bond orders and delocalization energy of a conjugated hydrocarbon.', 'Molecular orbitals']]],
    ['Measurements', [
      ['#tools-stats', 'Replicate measurements', 'Mean, standard deviation and confidence interval, outlier tests, and t and F tests.', 'Statistics'],
      ['#tools-calib', 'Calibration and Beer\'s law', 'A least-squares line through standards and an unknown with its confidence interval.', 'Calibration']]],
  ];
  App.route(/^tools(?:-([a-z]+))?$/, (m) => {
    const t = m && m[1] ? TOOLS[m[1]] : null;
    if (t) { page(t); return; }
    App.mount('<div class="wrap"><div class="section"><span class="eyebrow">Chemistry tools</span><h1 class="lesson-title">Chemistry tools</h1>' +
      '<p class="lesson-summary">Calculators and explorers that show their work: every result comes with its formula and numbers, a table and, where it helps, a chart, and Python code that reproduces it with the site\'s chem module. Use them to check your own work and to see how an answer moves when one number changes. Measured constants (pKa values, standard potentials, enthalpies) are yours to supply from a table: the tools hold none.</p></div>' +
      CARDS.map((sec) => '<h2 class="lab-h">' + esc(sec[0]) + '</h2><div class="lab-grid">' + sec[1].map((c0) => '<a class="lab-card" href="' + c0[0] + '"><span class="lab-card-t">' + esc(c0[1]) + '</span><span class="lab-card-d">' + esc(c0[2]) + '</span><span class="lab-card-m">' + esc(c0[3]) + '</span></a>').join('') + '</div>').join('') +
      '<p class="sim-note">The tools run in your browser and remember your last inputs on this device only.</p></div>');
  }, 'tools');

  App.Tools = { TOOLS, parseReaction, piSystem };
})();
