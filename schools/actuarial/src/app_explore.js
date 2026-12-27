/* Actuarial Science Learning Foundation — the explorers: the life table explorer (#explore-life) and the loss model
   explorer (#explore-loss). Values are computed with the formulas of the site's Python module (actuarial: a Makeham
   life table with UDD between ages; Loss Models parametrizations; Panjer's recursion), and "Copy as Python" gives code
   that reproduces them. Only the learner's inputs are stored, in this browser. */
(function () {
  'use strict';
  const App = window.ToEApp;
  const { esc, $, $$ } = App;
  const Vz = App.Viz;

  // ---------- special functions (as in the site's psystats module) ----------
  function lgamma(x) {
    const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
      12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
    x -= 1;
    let a = c[0];
    const t = x + 7.5;
    for (let i = 1; i < 9; i++) a += c[i] / (x + i);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }
  function gammaP(a, x) {
    if (x <= 0) return 0;
    const gln = lgamma(a);
    if (x < a + 1) {
      let ap = a, tot = 1 / a, del = 1 / a;
      for (let i = 0; i < 1000; i++) { ap += 1; del *= x / ap; tot += del; if (Math.abs(del) < Math.abs(tot) * 1e-16) break; }
      return tot * Math.exp(-x + a * Math.log(x) - gln);
    }
    const tiny = 1e-300;
    let b = x + 1 - a, c = 1 / tiny, d = 1 / b, h = d;
    for (let i = 1; i < 1000; i++) {
      const an = -i * (i - a);
      b += 2;
      d = an * d + b; if (Math.abs(d) < tiny) d = tiny;
      c = b + an / c; if (Math.abs(c) < tiny) c = tiny;
      d = 1 / d;
      const de = d * c;
      h *= de;
      if (Math.abs(de - 1) < 1e-16) break;
    }
    return 1 - Math.exp(-x + a * Math.log(x) - gln) * h;
  }
  const Phi = (z) => { const p = 0.5 * gammaP(0.5, z * z / 2); return z >= 0 ? 0.5 + p : 0.5 - p; };
  function invert(F, p, lo, hi) { while (F(hi) < p && hi < 1e15) hi *= 2; for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (F(mid) < p) lo = mid; else hi = mid; } return (lo + hi) / 2; }
  const PhiInv = (p) => invert(Phi, p, -40, 40);

  // ---------- formatting ----------
  const money = (v, d) => (isFinite(v) ? (v < 0 ? '−$' : '$') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d }) : '–');
  const num = (v, d) => (isFinite(v) ? v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–');
  const pct = (v, d) => (isFinite(v) ? (100 * v).toFixed(d == null ? 2 : d) + '%' : '–');
  const pyf = (v) => (isFinite(v) ? String(Math.round(v * 1e12) / 1e12) : 'None');
  const stat = (n, t) => '<div class="stat"><div class="n">' + n + '</div><div class="t">' + t + '</div></div>';
  const KEY = 'aslf-explore-v1';
  function loadAll() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && typeof s === 'object' ? s : {}; } catch (e) { return {}; } }
  function saveOne(name, p) { try { const all = loadAll(); all[name] = p; localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { /* storage unavailable */ } }
  const fld = (id, label, attrs, help) => '<label class="sim-f"><span>' + label + '</span><input id="x-' + id + '" ' + attrs + '>' + (help ? '<small>' + help + '</small>' : '') + '</label>';
  // the number pad that a phone shows for inputmode="decimal" has no minus key, so only a field that cannot be negative asks for it
  const numType = (attrs) => 'type="number" ' + (/min="[\d.]/.test(attrs || '') ? 'inputmode="decimal" ' : '');
  const nfld = (id, label, attrs, help) => fld(id, label, numType(attrs) + attrs, help);
  const sel = (id, label, opts, help) => '<label class="sim-f"><span>' + label + '</span><select id="x-' + id + '">' + opts.map((o) => '<option value="' + o[0] + '">' + esc(o[1]) + '</option>').join('') + '</select>' + (help ? '<small>' + help + '</small>' : '') + '</label>';
  const val = (id) => $('#x-' + id).value;
  const setv = (id, v) => { $('#x-' + id).value = v == null ? '' : v; };
  const ticksFor = (lo, hi, W, k) => Vz.niceTicks(lo, hi, W < 600 ? 4 : (k || 6)).filter((v) => v >= lo - 1e-9 && v <= hi + 1e-9).map((v) => ({ v: v, label: String(v) }));

  function page(o) {
    let p = Object.assign({}, o.defaults, loadAll()[o.name] || {});
    App.mount('<div class="wrap"><div class="section"><span class="eyebrow"><a href="#explore">Explorers</a></span><h1 class="lesson-title">' + esc(o.title) + '</h1>' +
      '<p class="lesson-summary">' + o.summary + '</p>' + (o.extra || '') + '</div>' +
      '<div class="panel sim-panel"><form class="sim-form" id="x-form" autocomplete="off" onsubmit="return false">' + o.form + '</form></div>' +
      '<div class="sim-out" id="x-out"></div><div class="prose sim-help">' + App.md(o.help) + '</div></div>');
    o.write(p);
    let timer = null;
    const render = () => {
      p = o.read(p); saveOne(o.name, p);
      let r;
      try { r = o.compute(p); } catch (e) { r = { html: '<p class="sim-note">' + esc(e.message || String(e)) + '</p>', python: null }; }
      $('#x-out').innerHTML = r.html + (r.python ? '<div class="row sim-tools"><span class="spacer"></span><button type="button" class="btn btn-sm" id="x-copy">Copy as Python</button><button type="button" class="btn btn-sm" id="x-pad">Open in Python</button></div>' : '');
      Vz.wireTips($('#x-out'));
      const on = (id, f) => { const el = $(id); if (el) el.addEventListener('click', f); };
      on('#x-copy', (e) => Vz.copyText(r.python, e.currentTarget));
      on('#x-pad', () => App.openInPad(r.python));
    };
    $('#x-form').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(render, 300); });
    $('#x-form').addEventListener('change', () => { clearTimeout(timer); render(); });
    if (o.wire) o.wire(() => { p = Object.assign({}, o.defaults); o.write(p); render(); });
    let lastW = Vz.chartWidth($('#x-out'));
    const onResize = () => { if (!document.body.contains($('#x-out'))) { window.removeEventListener('resize', onResize); return; } const w = Vz.chartWidth($('#x-out')); if (w !== lastW) { lastW = w; clearTimeout(timer); timer = setTimeout(render, 200); } };
    window.addEventListener('resize', onResize);
    render();
  }

  // =============================================== the life table explorer ===============================================
  const X0 = 20, OMEGA = 130;
  function makehamTable(A, B, c) {
    const lc = Math.log(c), lx = [];
    for (let k = 0; k <= OMEGA - X0; k++) lx.push(100000 * Math.exp(-A * k - B * Math.pow(c, X0) * (Math.pow(c, k) - 1) / lc));
    return lx;
  }
  function lifeFns(lx, i) {
    const l = (x) => (x - X0 < lx.length ? lx[x - X0] : 0), v = 1 / (1 + i);
    const top = (x, n) => Math.min(n == null ? OMEGA - x : n, OMEGA + 1 - x);
    const A = (x, n) => { let s = 0; for (let k = 0; k < top(x, n); k++) s += Math.pow(v, k + 1) * (l(x + k) - l(x + k + 1)); return s / l(x); };
    const E = (x, n) => Math.pow(v, n) * l(x + n) / l(x);
    const a = (x, n) => { let s = 0; for (let k = 0; k < top(x, n); k++) s += Math.pow(v, k) * l(x + k); return s / l(x); };
    const e = (x) => { let s = 0; for (let k = 1; x + k <= OMEGA; k++) s += l(x + k) / l(x); return s; };
    return { l, A, E, a, e };
  }
  const SULT = { A: 0.00022, B: 0.0000027, c: 1.124 };
  const LIFE = {
    name: 'life', title: 'Life table explorer',
    summary: 'A life table from Makeham\'s law (the Standard Ultimate Life Table by default): survival, the force of mortality, life expectancy, insurance and annuity values, premiums, and how a policy value grows over the term.',
    extra: '<p class="sim-note">Insurance pays at the end of the year of death; annuities and premiums are paid at the start of each year; fractional ages assume a uniform distribution of deaths. Every policy here is invented.</p>',
    defaults: { A: SULT.A, B: SULT.B, c: SULT.c, i: 5, x: 45, product: 'endow', n: 20, prem: 'level', S: 100000 },
    form: '<div class="sim-row">' + nfld('A', 'Makeham A', 'step="0.00001" min="0"') + nfld('B', 'Makeham B', 'step="0.0000001" min="0"') + nfld('c', 'Makeham c', 'step="0.001" min="1.0001"') +
      '<div class="sim-f sim-btns"><button type="button" class="btn btn-sm" id="x-sult">Use the SULT</button></div></div>' +
      '<div class="sim-row">' + nfld('i', 'Interest rate (% annual effective)', 'step="0.1"') + nfld('x', 'Age at issue, x', 'step="1" min="20" max="100"') +
      sel('product', 'Benefit', [['whole', 'whole life insurance'], ['term', 'n-year term insurance'], ['endow', 'n-year endowment insurance']]) + nfld('n', 'Term n (years)', 'step="1" min="1" max="80"') + '</div>' +
      '<div class="sim-row">' + sel('prem', 'Premiums', [['level', 'level, each year of the term'], ['single', 'one single premium']]) + nfld('S', 'Sum insured (\u0024)', 'step="1000" min="0"') + '</div>',
    help: ['## The formulas', '',
      'Makeham\'s law gives the force of mortality $\\mu_x = A + Bc^x$ and ${}_tp_x = \\exp\\!\\big(-At - \\tfrac{B}{\\ln c}c^x(c^t - 1)\\big)$; the table starts with $l_{20} = 100{,}000$. With $v = 1/(1+i)$,', '',
      '$$A_x = \\sum_{k \\ge 0} v^{k+1}\\,{}_{k|}q_x, \\qquad \\ddot{a}_x = \\sum_{k \\ge 0} v^k\\,{}_kp_x,$$', '',
      '$$A^{\\;1}_{x:\\angl{n}} = \\sum_{k=0}^{n-1} v^{k+1}\\,{}_{k|}q_x, \\qquad A_{x:\\angl{n}} = A^{\\;1}_{x:\\angl{n}} + {}_nE_x.$$', '',
      'The net premium follows from the equivalence principle: the expected present value of premiums equals that of benefits, so a level premium is $P = S A / \\ddot{a}$. The net premium policy value at time $t$ is the expected present value of future benefits minus that of future premiums, ${}_tV = S\\,A_{x+t} - P\\,\\ddot{a}_{x+t}$ (with the remaining term for term and endowment insurance). The Standard Ultimate Life Table uses $A = 0.00022$, $B = 2.7 \\times 10^{-6}$ and $c = 1.124$; at 5% it gives $\\ddot{a}_{65} = 13.5498$ and $A_{65} = 0.35477$.'].join('\n'),
    read(prev) { const q = Object.assign({}, prev); q.product = val('product'); q.prem = val('prem'); ['A', 'B', 'c', 'i', 'x', 'n', 'S'].forEach((k) => { if (val(k) !== '') q[k] = Number(val(k)); }); q.x = Math.min(100, Math.max(20, Math.round(q.x))); q.n = Math.min(80, Math.max(1, Math.round(q.n))); return q; },
    write(p) { ['A', 'B', 'c', 'i', 'x', 'product', 'n', 'prem', 'S'].forEach((k) => setv(k, p[k])); },
    wire(reset) { $('#x-sult').addEventListener('click', () => { setv('A', SULT.A); setv('B', SULT.B); setv('c', SULT.c); $('#x-form').dispatchEvent(new Event('change')); }); },
    compute(p) {
      $('#x-n').disabled = p.product === 'whole';
      if (!(p.B > 0) || !(p.c > 1) || !(p.A >= 0)) throw new Error('Makeham\'s law needs A ≥ 0, B > 0 and c > 1.');
      const i = p.i / 100;
      if (!(i > -1)) throw new Error('The interest rate must be greater than −100%.');
      const lx = makehamTable(p.A, p.B, p.c), F = lifeFns(lx, i), x = p.x;
      const n = p.product === 'whole' ? null : Math.min(p.n, OMEGA - x);
      const ben = (age, rem) => (p.product === 'whole' ? F.A(age) : p.product === 'term' ? F.A(age, rem) : F.A(age, rem) + F.E(age, rem));
      const ann = (age, rem) => (p.product === 'whole' ? F.a(age) : F.a(age, rem));
      const Ab = ben(x, n), ad = ann(x, n), NSP = p.S * Ab, P = p.prem === 'level' ? NSP / ad : NaN;
      const q = (age) => 1 - F.l(age + 1) / F.l(age), eComplete = F.e(x) + 0.5;
      const prodName = p.product === 'whole' ? 'whole life insurance' : p.product === 'term' ? n + '-year term insurance' : n + '-year endowment insurance';
      const tiles = stat(num(F.l(x), 1), 'l<sub>' + x + '</sub>') + stat(num(q(x), 6), 'q<sub>' + x + '</sub>') + stat(num(eComplete, 2) + ' years', 'complete expectation of life (UDD)') +
        stat(num(Ab, 5), 'APV of 1 of ' + esc(prodName)) + stat(num(ad, 4), 'annuity-due ' + (p.product === 'whole' ? 'for life' : 'for ' + n + ' years')) +
        stat(p.prem === 'level' ? money(P) : money(NSP), p.prem === 'level' ? 'net level annual premium' : 'net single premium');
      const W = Vz.chartWidth($('#x-out'));
      // survival from age x
      const ages = []; for (let a = x; a <= Math.min(OMEGA, 120); a++) ages.push(a);
      const chart1 = Vz.lineChart({ label: 'Probability of surviving from age ' + x, W: W, endLabels: false, legend: false,
        x: { min: x, max: ages[ages.length - 1], ticks: ticksFor(x, ages[ages.length - 1], W), title: 'Age' }, y: { ticks: [0, 0.25, 0.5, 0.75, 1], fmt: (v) => v.toFixed(2), title: 'Probability alive' },
        series: [{ name: 'Survival', cls: 's1', pts: ages.map((a) => ({ x: a, y: F.l(a) / F.l(x) })) }],
        hits: ages.filter((a, k) => k % 2 === 0).map((a) => ({ x: a, tip: 'Age ' + a + ': ' + (a - x) + 'p' + x + ' = ' + num(F.l(a) / F.l(x), 5) })),
        caption: 'The probability that a life aged ' + x + ' is still alive at each later age: l(age) / l(' + x + ').' });
      // mortality on a log scale
      const qa = []; for (let a = X0; a <= 110; a++) qa.push({ x: a, y: Math.log10(q(a)) });
      const lo = Math.floor(Math.min(...qa.map((r) => r.y))), hi = 0;
      const yt = []; for (let k = lo; k <= hi; k++) yt.push(k);
      const chart2 = Vz.lineChart({ label: 'Probability of dying within a year, by age (log scale)', W: W, endLabels: false, legend: false,
        x: { min: X0, max: 110, ticks: ticksFor(X0, 110, W), title: 'Age' }, y: { ticks: yt, fmt: (v) => (v === 0 ? '1' : '0.' + '0'.repeat(-v - 1) + '1'), title: 'q (log scale)' },
        series: [{ name: 'q', cls: 's2', pts: qa }], hits: qa.filter((r, k) => k % 2 === 0).map((r) => ({ x: r.x, tip: 'Age ' + r.x + ': q = ' + num(Math.pow(10, r.y), 6) })),
        caption: 'On a log scale Gompertz\'s part of the law is a straight line: mortality rises by a constant factor (about c) each year of age, while Makeham\'s constant A dominates at young ages.' });
      // policy values
      const T = p.product === 'whole' ? OMEGA - x : n, pv = [];
      for (let t = 0; t <= Math.min(T, 100); t++) {
        const age = x + t, rem = p.product === 'whole' ? null : n - t;
        let V;
        if (p.product !== 'whole' && t === n) V = p.product === 'endow' ? p.S : 0;
        else V = p.S * ben(age, rem) - (p.prem === 'level' ? P * ann(age, rem) : 0);
        pv.push({ x: t, y: V });
      }
      const vmax = Math.max(...pv.map((r) => r.y), 1);
      const chart3 = Vz.lineChart({ label: 'Net premium policy value by policy year', W: W, endLabels: false, legend: false,
        x: { min: 0, max: pv[pv.length - 1].x, ticks: ticksFor(0, pv[pv.length - 1].x, W), title: 'Years since issue, t' }, y: { ticks: Vz.niceTicks(Math.min(0, ...pv.map((r) => r.y)), vmax, 5), fmt: (v) => '$' + Vz.fmtInt(v), title: 'Policy value ($)' },
        series: [{ name: 'Policy value', cls: 's1', markers: pv.length <= 41 ? 'small' : false, pts: pv }],
        hits: pv.map((r) => ({ x: r.x, tip: 'At time ' + r.x + ': policy value ' + money(r.y) })),
        caption: p.prem === 'level' ? 'Level premiums are more than the cost of insurance early on and less later, so the insurer must hold a reserve: the policy value.' + (p.product === 'endow' ? ' For endowment insurance it grows to the sum insured at maturity.' : p.product === 'term' ? ' For term insurance it rises and then falls back to zero at the end of the term.' : '') : 'With a single premium, the policy value is the value of the future benefits.' });
      const rows = []; for (let a = x; a <= Math.min(x + 10, OMEGA - 1); a++) rows.push([String(a), num(F.l(a), 1), num(q(a), 6), num(F.a(a), 4), num(F.A(a), 5), num(F.E(a, 10), 5)]);
      const tbl = '<details class="sim-table"><summary>Show the life table near age ' + x + '</summary>' + Vz.table(['Age', 'l', 'q', 'ä (whole life)', 'A (whole life)', '10E'], rows) + '</details>';
      const meth = p.product === 'whole' ? 'T.A(x, i)' : p.product === 'term' ? 'T.A(x, i, n)' : 'T.A_endow(x, n, i)';
      const annm = p.product === 'whole' ? 'T.a_due(x, i)' : 'T.a_due(x, i, n)';
      const py = ['# Reproduce the life table explorer', 'import actuarial as act', '',
        'T = act.MakehamLaw(' + pyf(p.A) + ', ' + pyf(p.B) + ', ' + pyf(p.c) + ').table(20, 130)   # l20 = 100,000' + (p.A === SULT.A && p.B === SULT.B && p.c === SULT.c ? ' (the SULT: act.sult())' : ''),
        'i, x' + (p.product === 'whole' ? '' : ', n') + ', S = ' + pyf(i) + ', ' + x + (p.product === 'whole' ? '' : ', ' + n) + ', ' + pyf(p.S), '',
        'A = ' + meth + '        # ' + prodName, 'a = ' + annm, 'print(f"l_x = {T.l(x):,.1f}, q_x = {T.q(x):.6f}, complete expectation = {T.e_complete(x):.2f}")',
        'print(f"A = {A:.5f}, annuity-due = {a:.4f}")'];
      if (p.prem === 'level') py.push('P = S * A / a', 'print(f"Net level premium: {P:,.2f}")'); else py.push('print(f"Net single premium: {S * A:,.2f}")');
      return { html: '<div class="stats sim-stats">' + tiles + '</div>' + chart1 + chart2 + chart3 + tbl, python: py.join('\n') + '\n' };
    },
  };

  // =============================================== the loss model explorer ===============================================
  const SEV = {
    exponential: { name: 'Exponential (θ)', params: [['θ (mean)', 1000]], make: (a) => {
      const t = a[0]; return { cdf: (x) => (x <= 0 ? 0 : 1 - Math.exp(-x / t)), pdf: (x) => (x < 0 ? 0 : Math.exp(-x / t) / t), mean: t, m2: 2 * t * t,
        lev: (d) => (d <= 0 ? 0 : t * (1 - Math.exp(-d / t))), q: (p) => -t * Math.log(1 - p), py: 'act.Exponential(' + pyf(t) + ')' }; } },
    gamma: { name: 'Gamma (α, θ)', params: [['α', 2], ['θ', 500]], make: (a) => {
      const al = a[0], t = a[1], cdf = (x) => (x <= 0 ? 0 : gammaP(al, x / t));
      return { cdf: cdf, pdf: (x) => (x <= 0 ? 0 : Math.exp((al - 1) * Math.log(x) - x / t - lgamma(al) - al * Math.log(t))), mean: al * t, m2: al * (al + 1) * t * t,
        lev: (d) => (d <= 0 ? 0 : al * t * gammaP(al + 1, d / t) + d * (1 - gammaP(al, d / t))), q: (p) => invert(cdf, p, 0, al * t * 4 + t), py: 'act.Gamma(' + pyf(al) + ', ' + pyf(t) + ')' }; } },
    pareto: { name: 'Pareto (α, θ)', params: [['α', 3], ['θ', 2000]], make: (a) => {
      const al = a[0], t = a[1];
      return { cdf: (x) => (x <= 0 ? 0 : 1 - Math.pow(t / (x + t), al)), pdf: (x) => (x < 0 ? 0 : al * Math.pow(t, al) / Math.pow(x + t, al + 1)), mean: al > 1 ? t / (al - 1) : Infinity, m2: al > 2 ? 2 * t * t / ((al - 1) * (al - 2)) : Infinity,
        lev: (d) => (d <= 0 ? 0 : Math.abs(al - 1) < 1e-12 ? -t * Math.log(t / (d + t)) : t / (al - 1) * (1 - Math.pow(t / (d + t), al - 1))), q: (p) => t * (Math.pow(1 - p, -1 / al) - 1), py: 'act.Pareto(' + pyf(al) + ', ' + pyf(t) + ')' }; } },
    lognormal: { name: 'Lognormal (μ, σ)', params: [['μ', 6.5], ['σ', 0.8]], make: (a) => {
      const mu = a[0], s = a[1];
      return { cdf: (x) => (x <= 0 ? 0 : Phi((Math.log(x) - mu) / s)), pdf: (x) => (x <= 0 ? 0 : Math.exp(-Math.pow((Math.log(x) - mu) / s, 2) / 2) / (x * s * Math.sqrt(2 * Math.PI))),
        mean: Math.exp(mu + s * s / 2), m2: Math.exp(2 * mu + 2 * s * s),
        lev: (d) => (d <= 0 ? 0 : Math.exp(mu + s * s / 2) * Phi((Math.log(d) - mu - s * s) / s) + d * (1 - Phi((Math.log(d) - mu) / s))), q: (p) => Math.exp(mu + s * PhiInv(p)), py: 'act.Lognormal(' + pyf(mu) + ', ' + pyf(s) + ')' }; } },
    weibull: { name: 'Weibull (τ, θ)', params: [['τ', 1.5], ['θ', 900]], make: (a) => {
      const ta = a[0], t = a[1], G = Math.exp(lgamma(1 + 1 / ta));
      return { cdf: (x) => (x <= 0 ? 0 : 1 - Math.exp(-Math.pow(x / t, ta))), pdf: (x) => { if (x <= 0) return 0; const z = Math.pow(x / t, ta); return ta * z * Math.exp(-z) / x; },
        mean: t * G, m2: t * t * Math.exp(lgamma(1 + 2 / ta)),
        lev: (d) => { if (d <= 0) return 0; const z = Math.pow(d / t, ta); return t * G * gammaP(1 + 1 / ta, z) + d * Math.exp(-z); }, q: (p) => t * Math.pow(-Math.log(1 - p), 1 / ta), py: 'act.Weibull(' + pyf(ta) + ', ' + pyf(t) + ')' }; } },
  };
  function freqObj(p) {
    if (p.freq === 'poisson') { const l = p.lam; return { a: 0, b: l, pgf: (z) => Math.exp(l * (z - 1)), mean: l, varN: l, py: 'act.Poisson(' + pyf(l) + ')', name: 'Poisson (λ = ' + l + ')' }; }
    const r = p.nbr, be = p.nbb;
    return { a: be / (1 + be), b: (r - 1) * be / (1 + be), pgf: (z) => Math.pow(1 - be * (z - 1), -r), mean: r * be, varN: r * be * (1 + be), py: 'act.NegBinomial(' + pyf(r) + ', ' + pyf(be) + ')', name: 'negative binomial (r = ' + r + ', β = ' + be + ')' };
  }
  const LOSS = {
    name: 'loss', title: 'Loss model explorer',
    summary: 'A claim severity distribution with a deductible, a maximum covered loss, coinsurance and inflation: the expected payment per loss and per payment, the loss elimination ratio, tail measures, and the distribution of aggregate payments by Panjer\'s recursion.',
    extra: '<p class="sim-note">Parameters follow the Loss Models text used for Exams FAM and ASTAM. Every portfolio here is invented.</p>',
    defaults: { dist: 'pareto', a1: 3, a2: 2000, d: 500, franchise: 'no', u: 10000, alpha: 1, r: 0, freq: 'poisson', lam: 3, nbr: 2, nbb: 1.5, level: 0.99, ret: '' },
    form: '<div class="sim-row">' + sel('dist', 'Severity distribution', Object.keys(SEV).map((k) => [k, SEV[k].name])) + nfld('a1', 'Parameter 1', 'step="any"') + nfld('a2', 'Parameter 2', 'step="any"') + nfld('level', 'Tail level p', 'step="0.005" min="0.5" max="0.9995"', 'for VaR and TVaR') + '</div>' +
      '<div class="sim-row">' + nfld('d', 'Deductible d (\u0024)', 'step="any" min="0"') + sel('franchise', 'Deductible type', [['no', 'ordinary'], ['yes', 'franchise']]) + nfld('u', 'Maximum covered loss u (\u0024)', 'step="any" min="0"', 'blank: no limit') + nfld('alpha', 'Coinsurance α', 'step="0.05" min="0" max="1"') + '</div>' +
      '<div class="sim-row">' + nfld('r', 'Inflation (%)', 'step="0.5"', 'applied to every loss') + sel('freq', 'Number of losses', [['poisson', 'Poisson (λ)'], ['negbin', 'negative binomial (r, β)']]) + nfld('lam', 'λ', 'step="any" min="0"') +
      '<label class="sim-f"><span>r and β</span><span class="sim-pair"><input type="number" id="x-nbr" step="any" min="0" aria-label="r"><input type="number" id="x-nbb" step="any" min="0" aria-label="beta"></span></label></div>' +
      '<div class="sim-row">' + nfld('ret', 'Stop-loss retention (\u0024)', 'step="any" min="0"', 'blank: the expected aggregate payment') + '</div>',
    help: ['## Coverage modifications', '',
      'For a loss $X$ (after inflation $r$, the loss is $(1+r)X$), an ordinary deductible $d$, a maximum covered loss $u$ and coinsurance $\\alpha$, the insurer pays $\\alpha\\,[\\min((1+r)X, u) - d]$ when the loss exceeds $d$. The expected payment **per loss** and **per payment** are', '',
      '$$E[Y^L] = \\alpha(1+r)\\Big(E\\big[X \\wedge \\tfrac{u}{1+r}\\big] - E\\big[X \\wedge \\tfrac{d}{1+r}\\big]\\Big),$$', '',
      '$$E[Y^P] = \\frac{E[Y^L]}{1 - F\\big(\\tfrac{d}{1+r}\\big)}.$$', '',
      'A **franchise** deductible pays the whole loss once it exceeds $d$, adding $\\alpha\\,d\\,(1 - F(d/(1+r)))\\,(1+r)$ to the expected payment per loss. The **loss elimination ratio** is $E[X \\wedge d]/E[X]$. $\\text{VaR}_p$ is the $p$ quantile and $\\text{TVaR}_p = \\text{VaR}_p + (E[X] - E[X \\wedge \\text{VaR}_p])/(1 - p)$.', '',
      '## Aggregate payments', '',
      'With $N$ losses in a year, aggregate payments are $S = Y_1 + \\dots + Y_N$, with $E[S] = E[N]E[Y]$. The explorer discretizes the payment per loss by the rounding method and applies **Panjer\'s recursion** for the (a,b,0) class:', '',
      '$$g_k = \\frac{1}{1 - a f_0}\\sum_{j=1}^{k}\\Big(a + \\frac{bj}{k}\\Big) f_j\\,g_{k-j}, \\qquad g_0 = P_N(f_0),$$', '',
      'where $P_N$ is the probability generating function of $N$. The stop-loss premium $E[(S - R)_+]$ is the expected payment of reinsurance that pays aggregate losses above the retention $R$. Discretization makes these values approximate; a finer span is more accurate.'].join('\n'),
    read(prev) {
      const q = Object.assign({}, prev); ['dist', 'franchise', 'freq'].forEach((k) => { q[k] = val(k); });
      ['a1', 'a2', 'd', 'alpha', 'r', 'lam', 'nbr', 'nbb', 'level'].forEach((k) => { if (val(k) !== '') q[k] = Number(val(k)); });
      q.u = val('u'); q.ret = val('ret');
      if (q.dist !== prev.dist) { const pr = SEV[q.dist].params; q.a1 = pr[0][1]; q.a2 = pr[1] ? pr[1][1] : ''; setv('a1', q.a1); setv('a2', q.a2); }
      return q;
    },
    write(p) { ['dist', 'a1', 'a2', 'd', 'franchise', 'u', 'alpha', 'r', 'freq', 'lam', 'nbr', 'nbb', 'level', 'ret'].forEach((k) => setv(k, p[k])); },
    compute(p) {
      const S = SEV[p.dist], pr = S.params;
      $('#x-a1').previousElementSibling.textContent = pr[0][0]; $('#x-a2').previousElementSibling.textContent = pr[1] ? pr[1][0] : '—'; $('#x-a2').disabled = !pr[1];
      $('#x-lam').disabled = p.freq !== 'poisson'; $('#x-nbr').disabled = $('#x-nbb').disabled = p.freq === 'poisson';
      const args = pr.length > 1 ? [p.a1, p.a2] : [p.a1];
      if (args.some((v) => !isFinite(v)) || (p.dist !== 'lognormal' && args.some((v) => !(v > 0))) || (p.dist === 'lognormal' && !(p.a2 > 0))) throw new Error('Enter positive parameters.');
      const X = S.make(args), infl = 1 + p.r / 100, d = Math.max(0, p.d || 0), u = p.u === '' ? Infinity : Number(p.u), al = Math.min(1, Math.max(0, p.alpha));
      if (u < d) throw new Error('The maximum covered loss must be at least the deductible.');
      if (!(infl > 0)) throw new Error('Inflation must be greater than −100%.');
      const lev = (y) => (y === Infinity ? X.mean : X.lev(y));
      const Sd = 1 - X.cdf(d / infl);
      let YL = al * infl * (lev(u / infl) - lev(d / infl));
      if (p.franchise === 'yes') YL += al * infl * (d / infl) * Sd;
      const YP = Sd > 0 ? YL / Sd : NaN, ler = d > 0 && isFinite(X.mean) ? X.lev(d) / X.mean : 0;
      const pl = Math.min(0.9995, Math.max(0.5, p.level)), varp = X.q(pl), tvar = isFinite(X.mean) ? varp + (X.mean - X.lev(varp)) / (1 - pl) : Infinity;
      const sdX = isFinite(X.m2) ? Math.sqrt(X.m2 - X.mean * X.mean) : Infinity;
      const tiles = stat(money(X.mean), 'E[X], the mean loss before inflation') + stat(isFinite(sdX) ? money(sdX) : 'infinite', 'standard deviation of X') + stat(pct(ler, 2), 'loss elimination ratio at d') +
        stat(money(YL), 'expected payment per loss, E[Y<sup>L</sup>]') + stat(money(YP), 'expected payment per payment, E[Y<sup>P</sup>]') + stat(pct(Sd, 2), 'chance a loss is paid') +
        stat(money(varp), 'VaR<sub>' + pl + '</sub> of X') + stat(isFinite(tvar) ? money(tvar) : 'infinite', 'TVaR<sub>' + pl + '</sub> of X');
      const W = Vz.chartWidth($('#x-out'));
      // density of X with the covered layer
      const top = Math.max(X.q(0.995), d * 1.2, isFinite(u) ? Math.min(u * 1.1, X.q(0.9995)) : 0), pts = [];
      for (let k = 0; k <= 200; k++) { const x = top * k / 200; pts.push({ x: x, y: X.pdf(x) }); }
      const U = Math.pow(10, Math.max(0, Math.floor(Math.log10(top / 10))));          // show the density per band of U dollars
      const ymax = (Math.max(...pts.filter((q) => isFinite(q.y)).map((q) => q.y)) || 1) * U, ycap = Math.min(ymax, 50 * U / top) * 1.05;
      const chart1 = Vz.lineChart({ label: 'Density of a loss before inflation', W: W, endLabels: false, legend: false,
        x: { min: 0, max: top, ticks: Vz.niceTicks(0, top, W < 600 ? 4 : 6).filter((v) => v <= top).map((v) => ({ v: v, label: '$' + Vz.fmtInt(v) })), title: 'Loss ($)' },
        y: { ticks: Vz.niceTicks(0, ycap, 4), fmt: (v) => String(+v.toPrecision(3)), title: 'Density × ' + Vz.fmtInt(U) },
        series: [{ name: 'Density', cls: 's1', pts: pts.map((q) => ({ x: q.x, y: Math.min(q.y * U, ycap) })) }],
        bands: [{ x0: d / infl, x1: Math.min(top, u / infl), label: 'losses the policy pays on' }],
        hits: pts.filter((q, k) => k % 4 === 0).map((q) => ({ x: q.x, tip: 'Loss ' + money(q.x, 0) + ': F = ' + num(X.cdf(q.x), 4) })),
        caption: 'The density times ' + Vz.fmtInt(U) + ' is roughly the chance that a loss falls in a band $' + Vz.fmtInt(U) + ' wide. The shaded band runs from the deductible to the maximum covered loss (both divided by 1 + inflation, in pre-inflation dollars).' });
      // aggregate payments: discretize the payment per loss and run Panjer
      const F = freqObj(p);
      if (!(F.mean > 0)) return { html: '<div class="stats sim-stats n8">' + tiles + '</div>' + chart1, python: null };
      const cap = isFinite(u) ? (p.franchise === 'yes' ? al * u : al * (u - d)) : Infinity;
      const yq = (prob) => { // quantile of the payment per loss
        const Fy = (y) => (y < 0 ? 0 : (cap !== Infinity && y >= cap) ? 1 : X.cdf((y / (al || 1) + d) / infl));
        return invert(Fy, prob, 0, Math.max(1, X.q(0.5) * 4));
      };
      const ymaxPay = cap !== Infinity ? cap : yq(0.9999);
      const h = Math.max(ymaxPay / 250, 1e-6), nf = Math.ceil(ymaxPay / h) + 2;
      const Fy = (y) => { if (y < 0) return 0; if (cap !== Infinity && y >= cap) return 1; if (p.franchise === 'yes' && y < al * d) return X.cdf(d / infl); return X.cdf(((p.franchise === 'yes' ? y / (al || 1) : y / (al || 1) + d)) / infl); };
      const f = [Fy(h / 2)];
      for (let j = 1; j < nf - 1; j++) f.push(Fy(j * h + h / 2) - Fy(j * h - h / 2));
      f.push(1 - Fy((nf - 1) * h - h / 2));
      const ES = F.mean * YL, kmax = Math.min(6000, Math.ceil((ES + 8 * Math.sqrt(F.varN * YL * YL + F.mean * ((isFinite(X.m2) ? X.m2 * infl * infl : 0)) + 1)) / h) + 50);
      const g = [F.pgf(f[0])], den = 1 - F.a * f[0];
      let cum = g[0], k = 1;
      for (; k <= kmax; k++) {
        let s = 0; const top_ = Math.min(k, f.length - 1);
        for (let j = 1; j <= top_; j++) s += (F.a + F.b * j / k) * f[j] * g[k - j];
        g.push(s / den); cum += g[k];
        if (cum > 0.99995 && k * h > ES) break;
      }
      const cdf = []; let c = 0; g.forEach((v) => { c += v; cdf.push(c); });
      const EShat = g.reduce((s, v, k2) => s + k2 * h * v, 0);
      const ret = p.ret === '' ? ES : Number(p.ret);
      const stopLoss = EShat - g.reduce((s, v, k2) => s + Math.min(k2 * h, ret) * v, 0);
      let vS = NaN; for (let k2 = 0; k2 < cdf.length; k2++) if (cdf[k2] >= pl) { vS = k2 * h; break; }
      const aggTiles = stat(money(ES), 'E[S] = E[N] E[Y<sup>L</sup>]') + stat(money(vS), 'VaR<sub>' + pl + '</sub> of S (discretized)') + stat(money(stopLoss), 'stop-loss premium above ' + money(ret, 0)) + stat(num(g[0], 4), 'P(S = 0)');
      const step = Math.max(1, Math.floor(cdf.length / 200));
      const cpts = cdf.filter((v, k2) => k2 % step === 0).map((v, k2) => ({ x: k2 * step * h, y: v }));
      const chart2 = Vz.lineChart({ label: 'Distribution function of aggregate payments', W: W, endLabels: false, legend: false,
        x: { min: 0, max: cpts[cpts.length - 1].x, ticks: Vz.niceTicks(0, cpts[cpts.length - 1].x, W < 600 ? 4 : 6).filter((v) => v <= cpts[cpts.length - 1].x).map((v) => ({ v: v, label: '$' + Vz.fmtInt(v) })), title: 'Aggregate payments in a year ($)' },
        y: { ticks: [0, 0.25, 0.5, 0.75, 1], fmt: (v) => v.toFixed(2), title: 'P(S ≤ s)' },
        series: [{ name: 'F_S', cls: 's1', pts: cpts }], refs: [{ y: pl, label: 'p = ' + pl }],
        hits: cpts.filter((q, k2) => k2 % 3 === 0).map((q) => ({ x: q.x, tip: 'P(S ≤ ' + money(q.x, 0) + ') = ' + num(q.y, 4) })),
        caption: 'Number of losses: ' + F.name + '. Payments per loss discretized with a span of ' + money(h) + '; the jump at zero is the chance of no payment in the year.' });
      const py = ['# Reproduce the loss model explorer', 'import actuarial as act', '',
        'X = ' + X.py + '              # severity of one loss, before inflation', 'd, u, alpha, infl = ' + pyf(d) + ', ' + (isFinite(u) ? pyf(u) : 'None') + ', ' + pyf(al) + ', ' + pyf(p.r / 100), '',
        'per_loss = act.expected_payment(X, d, u, alpha, infl' + (p.franchise === 'yes' ? ', franchise=True' : '') + ')',
        'per_payment = act.expected_payment(X, d, u, alpha, infl, per="payment"' + (p.franchise === 'yes' ? ', franchise=True' : '') + ')',
        'print(f"E[Y^L] = {per_loss:,.2f}, E[Y^P] = {per_payment:,.2f}, LER = {act.loss_elimination_ratio(X, d):.4f}")' ,
        'print(f"VaR = {X.VaR(' + pyf(pl) + '):,.2f}, TVaR = {X.TVaR(' + pyf(pl) + '):,.2f}")', '',
        '# aggregate payments: Panjer\'s recursion on payments per loss discretized with span h (here for an ordinary deductible)',
        'N = ' + F.py, 'h = ' + pyf(h)];
      if (p.franchise !== 'yes') {
        py.push('cap = ' + (isFinite(u) ? 'alpha * (u - d)' : 'None'), 'def F_pay(y):',
          '    """Distribution function of the payment per loss."""', '    if y < 0:', '        return 0.0', '    if cap is not None and y >= cap:', '        return 1.0', '    return X.cdf((y / alpha + d) / (1 + infl))',
          'n = ' + nf, 'f = [F_pay(h / 2)] + [F_pay(j * h + h / 2) - F_pay(j * h - h / 2) for j in range(1, n - 1)] + [1 - F_pay((n - 1) * h - h / 2)]',
          'g = act.panjer(N, f, ' + (g.length - 1) + ')', 'print(f"P(S = 0) = {g[0]:.4f}, E[S] is about {sum(k * h * q for k, q in enumerate(g)):,.2f}")',
          'R = ' + pyf(ret) + '   # the stop-loss retention',
          'print(f"stop-loss premium above {R:,.0f}: {act.stop_loss(g, R, h):,.2f}")');
      }
      return { html: '<div class="stats sim-stats n8">' + tiles + '</div>' + chart1 + '<div class="stats sim-stats n4">' + aggTiles + '</div>' + chart2, python: py.join('\n') + '\n' };
    },
  };

  const CARDS = [
    ['#explore-life', 'Life table explorer', 'Makeham\'s law and the Standard Ultimate Life Table: survival, mortality, insurance and annuity values, premiums and policy values.', 'Exams FAM and ALTAM'],
    ['#explore-loss', 'Loss model explorer', 'Severity distributions, deductibles, limits, coinsurance and inflation, tail measures, and aggregate payments by Panjer\'s recursion.', 'Exams P, FAM and ASTAM'],
  ];
  App.route(/^explore(?:-([a-z]+))?$/, (m) => {
    const t = m && m[1] === 'life' ? LIFE : m && m[1] === 'loss' ? LOSS : null;
    if (t) { page(t); return; }
    App.mount('<div class="wrap"><div class="section"><span class="eyebrow">Explorers</span><h1 class="lesson-title">Explore mortality and losses</h1>' +
      '<p class="lesson-summary">Change a model\'s parameters and watch the values an actuary computes respond. Each explorer shows its formulas and copies Python that reproduces the numbers with the site\'s actuarial module.</p></div>' +
      '<div class="lab-grid">' + CARDS.map((c) => '<a class="lab-card" href="' + c[0] + '"><span class="lab-card-t">' + esc(c[1]) + '</span><span class="lab-card-d">' + esc(c[2]) + '</span><span class="lab-card-m">' + esc(c[3]) + '</span></a>').join('') + '</div>' +
      '<p class="sim-note">The explorers run in your browser and remember your last inputs on this device only.</p></div>');
  }, 'explore');

  App.Explore = { makehamTable, lifeFns, SEV, freqObj, Phi, gammaP, lgamma };
})();
