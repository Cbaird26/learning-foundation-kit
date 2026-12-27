/* Actuarial Science Learning Foundation — the interest and annuity tools (#tools, #tools-tvm, #tools-loan, #tools-bond,
   #tools-yield, #tools-duration). Every value is computed here with the formulas of the site's Python module
   (actuarial), and "Copy as Python" gives code that reproduces it. Only the learner's inputs are stored, in this browser. */
(function () {
  'use strict';
  const App = window.ToEApp;
  const { esc, $, $$ } = App;
  const Vz = App.Viz;

  // ---------- interest math (the same formulas as actuarial.py) ----------
  const an = (n, i) => (i === 0 ? n : (1 - Math.pow(1 + i, -n)) / i);          // annuity-immediate
  const sn = (n, i) => (i === 0 ? n : (Math.pow(1 + i, n) - 1) / i);           // accumulated annuity-immediate
  const vn = (n, i) => Math.pow(1 + i, -n);
  function bisect(f, lo, hi, iters) {
    let a = lo, b = hi, fa = f(a), fb = f(b);
    if (!isFinite(fa) || !isFinite(fb) || fa * fb > 0) return NaN;
    for (let k = 0; k < (iters || 200); k++) {
      const c = (a + b) / 2, fc = f(c);
      if (fa * fc <= 0) { b = c; fb = fc; } else { a = c; fa = fc; }
      if (b - a < 1e-13) break;
    }
    return (a + b) / 2;
  }
  // per-period rate from an annual rate in percent: 'eff' annual effective, 'nom' nominal convertible m times a year
  const perPeriod = (rate, kind, m) => (kind === 'nom' ? rate / 100 / m : Math.pow(1 + rate / 100, 1 / m) - 1);
  const pvAt = (cfs, i) => cfs.reduce((s, c) => s + c.a * Math.pow(1 + i, -c.t), 0);

  // ---------- formatting ----------
  const money = (v, d) => (isFinite(v) ? (v < 0 ? '−$' : '$') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d }) : '–');
  const num = (v, d) => (isFinite(v) ? v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–');
  const tnum = (v, d) => (isFinite(v) ? (v < 0 ? '-' : '') + Math.abs(v).toFixed(d).replace(/\B(?=(\d{3})+(?!\d))/g, '{,}') : '?');   // TeX number
  const tmoney = (v, d) => '\\$' + tnum(v, d == null ? 2 : d);
  const pct = (v, d) => (isFinite(v) ? (100 * v).toFixed(d == null ? 4 : d) + '%' : '–');
  const pyf = (v) => { if (!isFinite(v)) return 'None'; const s = String(Math.round(v * 1e10) / 1e10); return s; };
  const stat = (n, t) => '<div class="stat"><div class="n">' + n + '</div><div class="t">' + t + '</div></div>';
  const tex = (s) => App.mdi('$' + s + '$');
  const angl = (n) => '\\angl{' + n + '}';

  // ---------- stored inputs ----------
  const KEY = 'aslf-tools-v1';
  function loadAll() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && typeof s === 'object' ? s : {}; } catch (e) { return {}; } }
  function saveOne(name, p) { try { const all = loadAll(); all[name] = p; localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { /* storage unavailable */ } }
  const clampN = (v, lo, hi, d) => (isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);

  // ---------- the generic page ----------
  const fld = (id, label, attrs, help) => '<label class="sim-f"><span>' + label + '</span><input id="t-' + id + '" ' + attrs + '>' + (help ? '<small>' + help + '</small>' : '') + '</label>';
  // the number pad that a phone shows for inputmode="decimal" has no minus key, so only a field that cannot be negative asks for it
  const numType = (attrs) => 'type="number" ' + (/min="[\d.]/.test(attrs || '') ? 'inputmode="decimal" ' : '');
  const nfld = (id, label, attrs, help) => fld(id, label, numType(attrs) + attrs, help);
  const sel = (id, label, opts, help) => '<label class="sim-f"><span>' + label + '</span><select id="t-' + id + '">' + opts.map((o) => '<option value="' + o[0] + '">' + esc(o[1]) + '</option>').join('') + '</select>' + (help ? '<small>' + help + '</small>' : '') + '</label>';
  const rateKinds = [['eff', 'annual effective'], ['nom', 'nominal, convertible each period']];
  const perYear = [['1', '1 (annual)'], ['2', '2 (semiannual)'], ['4', '4 (quarterly)'], ['12', '12 (monthly)']];

  function page(o) {
    // o: { name, title, summary, form, help, read(prev), write(p), compute(p) -> { html, python } }
    let p = Object.assign({}, o.defaults, loadAll()[o.name] || {});
    App.mount('<div class="wrap"><div class="section"><span class="eyebrow"><a href="#tools">Interest and annuity tools</a></span><h1 class="lesson-title">' + esc(o.title) + '</h1>' +
      '<p class="lesson-summary">' + o.summary + '</p></div>' +
      '<div class="panel sim-panel"><form class="sim-form" id="t-form" autocomplete="off" onsubmit="return false">' + o.form + '</form></div>' +
      '<div class="sim-out" id="t-out"></div>' +
      '<div class="prose sim-help">' + App.md(o.help) + '</div></div>');
    o.write(p);
    let timer = null;
    const render = () => {
      p = o.read(p); saveOne(o.name, p);
      let r;
      try { r = o.compute(p); } catch (e) { r = { html: '<p class="sim-note">' + esc(e.message || String(e)) + '</p>', python: null }; }
      $('#t-out').innerHTML = r.html + (r.python ? '<div class="row sim-tools"><span class="spacer"></span><button type="button" class="btn btn-sm" id="t-copy">Copy as Python</button><button type="button" class="btn btn-sm" id="t-pad">Open in Python</button></div>' : '');
      Vz.wireTips($('#t-out'));
      const on = (id, f) => { const el = $(id); if (el) el.addEventListener('click', f); };
      on('#t-copy', (e) => Vz.copyText(r.python, e.currentTarget));
      on('#t-pad', () => App.openInPad(r.python));
      if (r.after) r.after();
    };
    $('#t-form').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(render, 250); });
    $('#t-form').addEventListener('change', () => { clearTimeout(timer); render(); });
    let lastW = Vz.chartWidth($('#t-out'));
    const onResize = () => { if (!document.body.contains($('#t-out'))) { window.removeEventListener('resize', onResize); return; } const w = Vz.chartWidth($('#t-out')); if (w !== lastW) { lastW = w; clearTimeout(timer); timer = setTimeout(render, 200); } };
    window.addEventListener('resize', onResize);
    render();
  }
  const val = (id) => $('#t-' + id).value;
  const nval = (id, d) => { const s = val(id); return s === '' ? d : Number(s); };
  const setv = (id, v) => { $('#t-' + id).value = v == null ? '' : v; };
  const ticksFor = (lo, hi, W, k) => Vz.niceTicks(lo, hi, W < 600 ? 4 : (k || 6)).filter((v) => v >= lo - 1e-9 && v <= hi + 1e-9).map((v) => ({ v: v, label: String(v) }));

  // ---------- 1. time value of money ----------
  const TVM = {
    name: 'tvm', title: 'Time value of money',
    summary: 'Solve the equation of value for a level annuity with a final lump sum: the present value equals the value of the payments plus the value of the lump sum. Leave the unknown to be computed.',
    defaults: { solve: 'pmt', timing: 'end', m: 1, kind: 'eff', rate: 5, n: 10, pv: 10000, pmt: 1295.05, fv: 0 },
    form: '<div class="sim-row">' + sel('solve', 'Solve for', [['pv', 'present value'], ['pmt', 'payment'], ['fv', 'final lump sum'], ['n', 'number of payments'], ['rate', 'interest rate']]) +
      sel('timing', 'Payments at', [['end', 'the end of each period (immediate)'], ['start', 'the start of each period (due)']]) +
      sel('m', 'Payments a year', perYear) + sel('kind', 'Rate is', rateKinds) + '</div>' +
      '<div class="sim-row">' + nfld('rate', 'Annual rate (%)', 'step="0.01"') + nfld('n', 'Number of payments', 'step="1" min="0"') +
      nfld('pv', 'Present value (\u0024)', 'step="0.01"', 'at time 0') + nfld('pmt', 'Payment (\u0024)', 'step="0.01"') + '</div>' +
      '<div class="sim-row">' + nfld('fv', 'Final lump sum (\u0024)', 'step="0.01"', 'at the end of the term; 0 if none') + '</div>',
    help: ['## The equation of value', '',
      'With $j$ the rate per payment period and $n$ payments, the tool solves', '',
      '$$PV = PMT \\cdot a_{\\angl{n}\\,j} + FV \\cdot v_j^{\\,n} \\quad\\text{(payments at the end)},$$', '',
      '$$PV = PMT \\cdot \\ddot{a}_{\\angl{n}\\,j} + FV \\cdot v_j^{\\,n} \\quad\\text{(payments at the start)},$$', '',
      'where $a_{\\angl{n}} = (1 - v^n)/j$ and $\\ddot{a}_{\\angl{n}} = (1 + j)\\,a_{\\angl{n}}$. A rate quoted as nominal convertible $m$ times a year gives $j = i^{(m)}/m$; an annual effective rate gives $j = (1+i)^{1/m} - 1$. Solving for the rate uses bisection, as a financial calculator does internally. When the number of payments is not a whole number, the loan is repaid by whole payments and a smaller final payment.'].join('\n'),
    read(prev) {
      const q = Object.assign({}, prev);
      ['solve', 'timing', 'kind'].forEach((k) => { q[k] = val(k); });
      q.m = Number(val('m'));
      ['rate', 'n', 'pv', 'pmt', 'fv'].forEach((k) => { if (val(k) !== '') q[k] = Number(val(k)); });
      return q;
    },
    write(p) { ['solve', 'timing', 'kind', 'rate', 'n', 'pv', 'pmt', 'fv'].forEach((k) => setv(k, p[k])); setv('m', String(p.m)); },
    compute(p) {
      ['pv', 'pmt', 'fv', 'n', 'rate'].forEach((k) => { $('#t-' + k).disabled = p.solve === k; });
      const due = p.timing === 'start', m = p.m;
      const fac = (n, j) => an(n, j) * (due ? 1 + j : 1);
      let j = perPeriod(p.rate, p.kind, m), n = p.n, PV = p.pv, PMT = p.pmt, FV = p.fv, note = '';
      if (p.solve !== 'rate' && !(j > -1)) throw new Error('The rate must be greater than −100%.');
      if (p.solve === 'pv') PV = PMT * fac(n, j) + FV * vn(n, j);
      else if (p.solve === 'pmt') { const a = fac(n, j); if (!(a > 0)) throw new Error('Choose a positive number of payments.'); PMT = (PV - FV * vn(n, j)) / a; }
      else if (p.solve === 'fv') FV = (PV - PMT * fac(n, j)) * Math.pow(1 + j, n);
      else if (p.solve === 'n') {
        n = bisect((x) => PMT * fac(x, j) + FV * vn(x, j) - PV, 1e-9, 5000);
        if (!isFinite(n)) throw new Error('No number of payments solves this equation of value: check that the payment more than covers the interest.');
        if (Math.abs(n - Math.round(n)) > 1e-7 && FV === 0 && !due) {
          const k = Math.floor(n), bal = PV * Math.pow(1 + j, k) - PMT * sn(k, j);
          note = 'So ' + k + ' full payments of ' + money(PMT) + ' and a smaller final payment of ' + money(bal * (1 + j)) + ' one period after the last full one (a drop payment), or a balloon of ' + money(PMT + bal) + ' with the last full payment.';
        }
      } else {
        j = bisect((x) => PMT * fac(n, x) + FV * vn(n, x) - PV, -0.99, 10);
        if (!isFinite(j)) throw new Error('No rate between −99% and 1000% per period solves this equation of value.');
      }
      const annualEff = Math.pow(1 + j, m) - 1, annualNom = j * m;
      // show the solved value in its (disabled) field
      if (p.solve === 'pv') setv('pv', PV.toFixed(2)); else if (p.solve === 'pmt') setv('pmt', PMT.toFixed(2)); else if (p.solve === 'fv') setv('fv', FV.toFixed(2));
      else if (p.solve === 'n') setv('n', +n.toFixed(4)); else setv('rate', +(100 * (p.kind === 'nom' ? annualNom : annualEff)).toFixed(6));
      const sym = (due ? '\\ddot{a}' : 'a') + '_{' + angl(isFinite(n) ? +n.toFixed(4) : 'n') + '\\,j}';
      const tiles = stat(pct(j, 4), 'rate per period, <i>j</i>') + stat(pct(annualEff, 4), 'annual effective rate') + stat(pct(annualNom, 4), 'nominal rate, convertible ' + m + '×') +
        stat(num(n, Number.isInteger(n) ? 0 : 4), 'number of payments') + stat(num(fac(n, j), 6), (due ? 'annuity-due' : 'annuity-immediate') + ' factor') +
        stat(p.solve === 'pv' ? money(PV) : p.solve === 'pmt' ? money(PMT) : p.solve === 'fv' ? money(FV) : p.solve === 'n' ? num(n, 4) : pct(j, 4), 'the unknown: ' + ({ pv: 'present value', pmt: 'payment', fv: 'final lump sum', n: 'number of payments', rate: 'rate per period' })[p.solve]);
      const eq = tex(tmoney(PV) + ' = ' + tmoney(PMT) + '\\,' + sym + ' + ' + tmoney(FV) + '\\,v_j^{\\,' + tnum(n, Number.isInteger(n) ? 0 : 4) + '}, \\quad j = ' + tnum(100 * j, 4) + '\\%');
      // the cash flows and their present values
      const nn = Math.ceil(n - 1e-9), rows = [], bars = [];
      for (let k = 1; k <= Math.min(nn, 600); k++) {
        const t = due ? k - 1 : k, c = PMT, pvk = c * vn(t, j);
        rows.push([String(t), money(c), money(pvk)]);
        bars.push({ name: String(t), v: pvk, tip: 'Payment at time ' + t + ': ' + money(c) + ', present value ' + money(pvk) });
      }
      if (FV) { rows.push([num(n, Number.isInteger(n) ? 0 : 2) + ' (lump sum)', money(FV), money(FV * vn(n, j))]); }
      const W = Vz.chartWidth($('#t-out'));
      let chart = '';
      if (bars.length && bars.length <= 120) {
        const hi = Math.max(...bars.map((b) => b.v), 1e-9);
        chart = Vz.barChart({ label: 'Present value of each payment', W: W, bars: bars, y: { ticks: Vz.niceTicks(0, hi, 5), fmt: (v) => '$' + Vz.fmtInt(v), title: 'Present value ($)' }, x: { title: 'Time of payment (periods)', maxLabels: W < 600 ? 6 : 12 },
          caption: 'Each bar is one payment discounted to time 0; later payments are worth less today. The bars add to ' + money(PMT * fac(Math.min(nn, n), j)) + (FV ? ', and the lump sum adds ' + money(FV * vn(n, j)) : '') + '.' });
      }
      const ann = due ? 'act.annuity_due' : 'act.annuity_immediate';
      const py = ['# Reproduce the time value of money tool', 'import actuarial as act', '',
        'm = ' + m + '                  # payments a year', 'j = ' + (p.kind === 'nom' ? pyf(p.rate / 100) + ' / m' : '(1 + ' + pyf(p.rate / 100) + ') ** (1 / m) - 1') + '   # rate per period',
        'n = ' + pyf(n) + '                 # number of payments', 'pmt, fv = ' + pyf(PMT) + ', ' + pyf(FV), '',
        'pv = pmt * ' + ann + '(n, j) + fv * (1 + j) ** -n', 'print(f"Present value: {pv:,.2f}")'];
      if (p.solve === 'pmt') py.splice(py.length - 2, 2, 'pv = ' + pyf(PV), 'pmt = (pv - fv * (1 + j) ** -n) / ' + ann + '(n, j)', 'print(f"Payment: {pmt:,.2f}")');
      if (p.solve === 'fv') py.splice(py.length - 2, 2, 'pv = ' + pyf(PV), 'fv = (pv - pmt * ' + ann + '(n, j)) * (1 + j) ** n', 'print(f"Final lump sum: {fv:,.2f}")');
      if (p.solve === 'n') py.splice(py.length - 2, 2, 'pv = ' + pyf(PV), 'def gap(x):', '    return pmt * ' + ann + '(x, j) + fv * (1 + j) ** -x - pv', 'lo, hi = 1e-9, 5000.0', 'for _ in range(200):          # bisection: gap() rises with x when the payments more than cover the interest',
        '    mid = (lo + hi) / 2', '    if gap(lo) * gap(mid) <= 0:', '        hi = mid', '    else:', '        lo = mid', 'print(f"Number of payments: {(lo + hi) / 2:.4f}")');
      if (p.solve === 'rate') {
        py.splice(4, 1, 'pv = ' + pyf(PV));
        py.splice(py.length - 2, 2, 'times = ' + (due ? 'list(range(n))' : 'list(range(1, n + 1))') + ' + [n]', 'cashflows = [pmt] * n + [fv]',
          'j = act.irr([-pv] + cashflows, [0] + times)   # the rate that makes the present value of everything zero', 'print(f"Rate per period: {j:.6%}; annual effective: {(1 + j) ** m - 1:.4%}")');
      }
      const tbl = '<details class="sim-table"><summary>Show the cash flows as a table</summary>' + Vz.table(['Time', 'Cash flow', 'Present value'], rows.slice(0, 600)) + '</details>';
      return { html: '<div class="stats sim-stats">' + tiles + '</div><div class="panel"><p style="margin:0">' + eq + '</p>' + (note ? '<p class="sim-note" style="margin-top:8px">' + esc(note) + '</p>' : '') + '</div>' + chart + tbl, python: py.join('\n') + '\n' };
    },
  };

  // ---------- 2. loans ----------
  const LOAN = {
    name: 'loan', title: 'Loan amortization',
    summary: 'Build the amortization schedule of a loan: each payment pays the interest on the balance and the rest repays principal. Check the outstanding balance prospectively and retrospectively.',
    defaults: { L: 20000, rate: 7, kind: 'eff', m: 1, n: 5, pay: '', k: 2 },
    form: '<div class="sim-row">' + nfld('L', 'Amount borrowed (\u0024)', 'step="0.01" min="0"') + nfld('rate', 'Annual rate (%)', 'step="0.01"') + sel('kind', 'Rate is', rateKinds) + sel('m', 'Payments a year', perYear) + '</div>' +
      '<div class="sim-row">' + nfld('n', 'Number of payments', 'step="1" min="1" max="600"') + nfld('pay', 'Payment (\u0024)', 'step="0.01" min="0"', 'blank: the level payment') + nfld('k', 'Balance after payment', 'step="1" min="0"') + '</div>',
    help: ['## The amortization method', '',
      'With $j$ the rate per period and $B_0 = L$, payment $k$ pays interest $I_k = j\\,B_{k-1}$ and principal $P_k = P - I_k$, leaving $B_k = B_{k-1} - P_k$. For level payments $P = L / a_{\\angl{n}}$, and the balance after $k$ payments is', '',
      '$$B_k = P\\,a_{\\angl{n-k}} \\quad\\text{(prospective)},$$', '',
      '$$B_k = L(1+j)^k - P\\,s_{\\angl{k}} \\quad\\text{(retrospective)}.$$', '',
      'If you enter a payment of your own, the schedule runs until the loan is repaid, with a smaller final payment, and the prospective formula no longer applies directly: the retrospective balance does. The principal portions of level payments grow by the factor $1 + j$ each period, $P_k = P\\,v^{\\,n-k+1}$.'].join('\n'),
    read(prev) { const q = Object.assign({}, prev); q.kind = val('kind'); q.m = Number(val('m')); ['L', 'rate', 'n', 'k'].forEach((k) => { if (val(k) !== '') q[k] = Number(val(k)); }); q.pay = val('pay'); q.n = clampN(Math.round(q.n), 1, 600, 5); q.k = clampN(Math.round(q.k), 0, 600, 0); return q; },
    write(p) { ['L', 'rate', 'kind', 'n', 'pay', 'k'].forEach((k) => setv(k, p[k])); setv('m', String(p.m)); },
    compute(p) {
      const j = perPeriod(p.rate, p.kind, p.m), L = p.L;
      if (!(L > 0)) throw new Error('Enter the amount borrowed.');
      if (!(j > -1)) throw new Error('The rate must be greater than −100%.');
      const level = L / an(p.n, j), given = p.pay !== '' && Number(p.pay) > 0, P = given ? Number(p.pay) : level;
      if (given && P <= L * j) throw new Error('A payment of ' + money(P) + ' does not even cover the first period\'s interest of ' + money(L * j) + ': the balance would never fall.');
      const rows = []; let bal = L, k = 0, totI = 0;
      while (bal > 1e-8 && k < 1200) {
        k += 1;
        const I = bal * j; let pay = P, pr = P - I;
        if (pr >= bal - 1e-9 || (!given && k === p.n)) { pr = bal; pay = I + pr; }
        bal -= pr; totI += I;
        rows.push({ k: k, pay: pay, I: I, pr: pr, bal: Math.abs(bal) < 1e-7 ? 0 : bal });
      }
      const nPay = rows.length, kk = Math.min(p.k, nPay);
      const pro = !given ? level * an(p.n - kk, j) : NaN, retro = L * Math.pow(1 + j, kk) - P * sn(kk, j);
      const last = rows[rows.length - 1];
      const tiles = stat(pct(j, 4), 'rate per period, <i>j</i>') + stat(money(P), given ? 'your payment' : 'level payment') + stat(String(nPay), 'payments') +
        stat(money(totI), 'total interest') + stat(money(kk ? rows[kk - 1].bal : L), 'balance after payment ' + kk) + stat(money(last.pay), 'final payment');
      let eq = '';
      if (!given) eq += '<p style="margin:0">' + tex('P = \\frac{L}{a_{' + angl(p.n) + '\\,j}} = \\frac{' + tnum(L, 2) + '}{' + tnum(an(p.n, j), 6) + '} = ' + tmoney(level)) + '</p>';
      if (!given) eq += '<p style="margin:6px 0 0">' + tex('B_{' + kk + '} = P\\,a_{' + angl(p.n - kk) + '} = ' + tnum(level, 2) + '\\times' + tnum(an(p.n - kk, j), 6) + ' = ' + tmoney(pro)) + ' (prospective)</p>';
      eq += '<p style="margin:6px 0 0">' + tex('B_{' + kk + '} = L(1+j)^{' + kk + '} - P\\,s_{' + angl(kk) + '} = ' + tnum(L * Math.pow(1 + j, kk), 2) + ' - ' + tnum(P * sn(kk, j), 2) + ' = ' + tmoney(retro)) + ' (retrospective)</p>';
      const W = Vz.chartWidth($('#t-out'));
      const balPts = [{ x: 0, y: L }].concat(rows.map((r) => ({ x: r.k, y: r.bal })));
      const step = Math.max(1, Math.ceil(nPay / 120));
      const chart1 = Vz.lineChart({ label: 'Outstanding balance after each payment', W: W, endLabels: false, legend: false,
        x: { min: 0, max: nPay, ticks: ticksFor(0, nPay, W), title: 'Payment number' }, y: { ticks: Vz.niceTicks(0, L, 5), fmt: (v) => '$' + Vz.fmtInt(v), title: 'Balance ($)' },
        series: [{ name: 'Balance', cls: 's1', pts: balPts }], hits: rows.filter((r, i) => i % step === 0).map((r) => ({ x: r.k, tip: 'After payment ' + r.k + ': balance ' + money(r.bal) })),
        caption: 'The balance falls slowly at first, while most of each payment is interest, and faster near the end.' });
      const hiP = Math.max(...rows.map((r) => Math.max(r.I, r.pr)));
      const chart2 = Vz.lineChart({ label: 'Interest and principal in each payment', W: W, endLabels: W >= 600, legend: true,
        x: { min: 1, max: nPay, ticks: ticksFor(1, nPay, W), title: 'Payment number' }, y: { ticks: Vz.niceTicks(0, hiP, 5), fmt: (v) => '$' + Vz.fmtInt(v), title: 'Amount ($)' },
        series: [{ name: 'Interest', cls: 's2', markers: nPay <= 30 ? 'small' : false, pts: rows.map((r) => ({ x: r.k, y: r.I })) }, { name: 'Principal', cls: 's1', markers: nPay <= 30 ? 'small' : false, pts: rows.map((r) => ({ x: r.k, y: r.pr })) }],
        hits: rows.filter((r, i) => i % step === 0).map((r) => ({ x: r.k, tip: 'Payment ' + r.k + ': interest ' + money(r.I) + ', principal ' + money(r.pr) })),
        caption: 'Each payment splits into interest on the balance before it and principal; for level payments the principal portion grows by the factor 1 + j each period.' });
      const tRows = rows.map((r) => [String(r.k), money(r.pay), money(r.I), money(r.pr), money(r.bal)]);
      const tbl = '<details class="sim-table"' + (nPay <= 12 ? ' open' : '') + '><summary>Show the amortization schedule</summary>' + Vz.table(['Payment', 'Payment ($)', 'Interest ($)', 'Principal ($)', 'Balance after ($)'], [['0', '', '', '', money(L)]].concat(tRows)) + '</details>';
      const py = ['# Reproduce the loan tool', 'import actuarial as act', '',
        'L = ' + pyf(L) + '              # amount borrowed', 'j = ' + (p.kind === 'nom' ? pyf(p.rate / 100) + ' / ' + p.m : '(1 + ' + pyf(p.rate / 100) + ') ** (1 / ' + p.m + ') - 1') + '   # rate per period',
        'n = ' + p.n + '                 # number of payments'];
      if (!given) {
        py.push('', 'P = act.loan_payment(L, n, j)', 'for k, pay, interest, principal, balance in act.amortization_schedule(L, n, j):', '    print(f"{k:4d} {pay:12,.2f} {interest:12,.2f} {principal:12,.2f} {round(balance, 2) + 0.0:14,.2f}")', '',
          'k = ' + kk, 'print("Balance after", k, "payments:", round(P * act.annuity_immediate(n - k, j), 2), "(prospective)",', '      round(L * (1 + j) ** k - P * act.accum_immediate(k, j), 2), "(retrospective)")');
      } else {
        py.push('P = ' + pyf(P) + '              # your payment', '', 'balance, k = L, 0', 'while balance > 1e-8:', '    k += 1', '    interest = balance * j', '    principal = min(P - interest, balance)',
          '    balance -= principal', '    print(f"{k:4d} {interest + principal:12,.2f} {interest:12,.2f} {principal:12,.2f} {round(balance, 2) + 0.0:14,.2f}")');
      }
      return { html: '<div class="stats sim-stats">' + tiles + '</div><div class="panel">' + eq + '</div>' + chart1 + chart2 + tbl, python: py.join('\n') + '\n' };
    },
  };

  // ---------- 3. bonds ----------
  function bondCalc(F, C, r, j, n) {
    const P = F * r * an(n, j) + C * vn(n, j);
    const rows = []; let bv = P;
    for (let k = 1; k <= n; k++) { const I = bv * j, am = F * r - I; bv -= am; rows.push({ k: k, coupon: F * r, I: I, am: am, bv: bv }); }
    const cfs = []; for (let k = 1; k <= n; k++) cfs.push({ t: k, a: F * r + (k === n ? C : 0) });
    const D = cfs.reduce((s, c) => s + c.t * c.a * vn(c.t, j), 0) / P;
    return { P: P, rows: rows, D: D, cfs: cfs };
  }
  const BOND = {
    name: 'bond', title: 'Bonds',
    summary: 'Price a bond from its coupons, redemption value and yield; see whether it sells at a premium or a discount, how its book value moves to the redemption value, and how its price changes with the yield.',
    defaults: { F: 1000, C: '', cr: 6, m: 2, years: 10, y: 5, kind: 'nom' },
    form: '<div class="sim-row">' + nfld('F', 'Face amount (\u0024)', 'step="0.01" min="0"') + nfld('C', 'Redemption value (\u0024)', 'step="0.01" min="0"', 'blank: equal to the face') + nfld('cr', 'Annual coupon rate (%)', 'step="0.01" min="0"') + sel('m', 'Coupons a year', [['1', '1 (annual)'], ['2', '2 (semiannual)'], ['4', '4 (quarterly)']]) + '</div>' +
      '<div class="sim-row">' + nfld('years', 'Years to maturity', 'step="0.5" min="0.5" max="100"') + nfld('y', 'Annual yield (%)', 'step="0.01"') + sel('kind', 'Yield is', [['nom', 'nominal, convertible at each coupon'], ['eff', 'annual effective']]) + '</div>',
    help: ['## Bond prices', '',
      'A bond with face $F$ pays coupons of $Fr$ each period ($r$ = the annual coupon rate divided by the number of coupons a year) and $C$ at maturity. At the yield $j$ per coupon period its price is', '',
      '$$P = Fr\\,a_{\\angl{n}\\,j} + C\\,v_j^{\\,n} = C + (Fr - Cj)\\,a_{\\angl{n}\\,j}.$$', '',
      'When the coupon $Fr$ is more than $Cj$ the bond sells at a **premium** ($P > C$), and each coupon partly repays it: the book value $BV_k = BV_{k-1}(1+j) - Fr$ falls to $C$. When $Fr < Cj$ it sells at a **discount** and the book value rises to $C$. Bond yields in the United States are quoted as nominal rates convertible semiannually, the default here.', '',
      'The price–yield curve bends upward (**convexity**): the dashed tangent line, from the modified duration, underestimates the price for every other yield.'].join('\n'),
    read(prev) { const q = Object.assign({}, prev); q.kind = val('kind'); q.m = Number(val('m')); ['F', 'cr', 'years', 'y'].forEach((k) => { if (val(k) !== '') q[k] = Number(val(k)); }); q.C = val('C'); q.years = clampN(q.years, 0.5, 100, 10); return q; },
    write(p) { ['F', 'C', 'cr', 'years', 'y', 'kind'].forEach((k) => setv(k, p[k])); setv('m', String(p.m)); },
    compute(p) {
      const m = p.m, n = Math.round(p.years * m), F = p.F, C = p.C === '' ? F : Number(p.C), r = p.cr / 100 / m;
      const j = perPeriod(p.y, p.kind, m);
      if (!(F > 0) || !(C > 0)) throw new Error('Enter the face amount and the redemption value.');
      if (!(j > -1)) throw new Error('The yield must be greater than −100%.');
      const b = bondCalc(F, C, r, j, n);
      const kind = Math.abs(b.P - C) < 0.005 ? 'at par' : b.P > C ? 'at a premium of ' + money(b.P - C) : 'at a discount of ' + money(C - b.P);
      const Dmod = b.D / (1 + j);
      const tiles = stat(money(b.P), 'price') + stat(esc(kind), 'sells') + stat(pct(j, 4), 'yield per coupon period, <i>j</i>') + stat(money(F * r), 'each coupon, <i>Fr</i>') +
        stat(num(b.D / m, 3) + ' years', 'Macaulay duration') + stat(num(Dmod / m, 3) + ' years', 'modified duration (per period ÷ ' + m + ')');
      const eq = '<p style="margin:0">' + tex('P = ' + tnum(F * r, 2) + '\\,a_{' + angl(n) + '\\,' + tnum(100 * j, 4) + '\\%} + ' + tnum(C, 2) + '\\,v^{' + n + '} = ' + tnum(F * r, 2) + '\\times' + tnum(an(n, j), 6) + ' + ' + tnum(C, 2) + '\\times' + tnum(vn(n, j), 6) + ' = ' + tmoney(b.P)) + '</p>';
      const W = Vz.chartWidth($('#t-out'));
      const bvPts = [{ x: 0, y: b.P }].concat(b.rows.map((r_) => ({ x: r_.k, y: r_.bv })));
      const lo = Math.min(b.P, C), hi = Math.max(b.P, C), pad = Math.max(1, (hi - lo) * 0.15);
      const chart1 = Vz.lineChart({ label: 'Book value after each coupon', W: W, endLabels: false, legend: false,
        x: { min: 0, max: n, ticks: ticksFor(0, n, W), title: 'Coupon number' }, y: { ticks: Vz.niceTicks(lo - pad, hi + pad, 5), fmt: (v) => '$' + Vz.fmtInt(v), title: 'Book value ($)' },
        series: [{ name: 'Book value', cls: 's1', markers: n <= 40 ? 'small' : false, pts: bvPts }], refs: [{ y: C, label: 'redemption ' + money(C, 0) }],
        hits: b.rows.map((r_) => ({ x: r_.k, tip: 'After coupon ' + r_.k + ': interest ' + money(r_.I) + ', ' + (r_.am >= 0 ? 'premium amortized ' + money(r_.am) : 'discount accumulated ' + money(-r_.am)) + ', book value ' + money(r_.bv) })),
        caption: 'The book value moves from the price to the redemption value: down for a premium bond, up for a discount bond.' });
      // price-yield curve in annual yield percent units
      const y0 = Math.max(0, p.y - 4), y1 = p.y + 4, pts = [];
      for (let y = y0; y <= y1 + 1e-9; y += 0.25) pts.push({ x: y, y: bondCalc(F, C, r, perPeriod(y, p.kind, m), n).P });
      const dPdy = (bondCalc(F, C, r, perPeriod(p.y + 0.01, p.kind, m), n).P - bondCalc(F, C, r, perPeriod(p.y - 0.01, p.kind, m), n).P) / 0.02;
      const tan = pts.map((q) => ({ x: q.x, y: b.P + dPdy * (q.x - p.y) }));
      const ylo = Math.min(...pts.map((q) => q.y)), yhi = Math.max(...pts.map((q) => q.y));
      const chart2 = Vz.lineChart({ label: 'Price against yield', W: W, endLabels: W >= 600, legend: true,
        x: { min: y0, max: y1, ticks: ticksFor(y0, y1, W), title: 'Annual yield (%)' }, y: { ticks: Vz.niceTicks(ylo, yhi, 5), fmt: (v) => '$' + Vz.fmtInt(v), title: 'Price ($)' },
        series: [{ name: 'Price', cls: 's1', pts: pts }, { name: 'Tangent (duration)', cls: 's2', dash: true, pts: tan.filter((q) => q.y >= ylo && q.y <= yhi) }, { name: 'This yield', cls: 's2', noLine: true, markers: true, pts: [{ x: p.y, y: b.P, tip: 'Yield ' + p.y + '%: price ' + money(b.P) }] }],
        hits: pts.map((q) => ({ x: q.x, tip: 'Yield ' + q.x.toFixed(2) + '%: price ' + money(q.y) })),
        caption: 'Price falls as the yield rises, and the curve lies above its tangent: that gap is convexity.' });
      const tRows = b.rows.map((r_) => [String(r_.k), money(r_.coupon), money(r_.I), money(r_.am), money(r_.bv)]);
      const tbl = '<details class="sim-table"><summary>Show the bond amortization schedule</summary>' + Vz.table(['Coupon', 'Coupon ($)', 'Interest ($)', 'Amortization ($)', 'Book value ($)'], [['0', '', '', '', money(b.P)]].concat(tRows)) + '</details>';
      const py = ['# Reproduce the bond tool', 'import actuarial as act', '',
        'F, C = ' + pyf(F) + ', ' + pyf(C) + '        # face and redemption value', 'r = ' + pyf(p.cr / 100) + ' / ' + m + '            # coupon rate per period',
        'j = ' + (p.kind === 'nom' ? pyf(p.y / 100) + ' / ' + m : '(1 + ' + pyf(p.y / 100) + ') ** (1 / ' + m + ') - 1') + '   # yield per coupon period', 'n = ' + n + '                 # coupons', '',
        'price = act.bond_price(F, r, n, j, C)', 'print(f"Price: {price:,.2f}")', 'for k, coupon, interest, amortization, book_value in act.bond_schedule(F, r, n, j, C):',
        '    print(f"{k:4d} {coupon:10,.2f} {interest:10,.2f} {amortization:10,.2f} {book_value:12,.2f}")', '',
        'times = list(range(1, n + 1))', 'cashflows = [F * r] * n', 'cashflows[-1] += C', 'D = act.macaulay_duration(cashflows, times, j)', 'print(f"Macaulay duration: {D / ' + m + ':.3f} years")'];
      return { html: '<div class="stats sim-stats">' + tiles + '</div><div class="panel">' + eq + '</div>' + chart1 + chart2 + tbl, python: py.join('\n') + '\n' };
    },
  };

  // ---------- 4. yield curves ----------
  function parseList(s) { return String(s || '').split(/[,;\s]+/).filter((x) => x !== '').map(Number); }
  const YIELD = {
    name: 'yield', title: 'Yield curves',
    summary: 'Turn annual spot rates into one-year forward rates, value cash flows with the yield curve, and find the single yield that gives the same price.',
    defaults: { spots: '3.0, 3.4, 3.7, 3.9, 4.0', cfs: '5, 5, 5, 5, 105' },
    form: '<div class="sim-row">' + fld('spots', 'Spot rates for years 1, 2, … (%)', 'type="text" autocomplete="off" spellcheck="false"', 'annual effective, separated by commas') + fld('cfs', 'Cash flows at years 1, 2, … (\u0024)', 'type="text" autocomplete="off" spellcheck="false"', 'separated by commas') + '</div>',
    help: ['## Spot and forward rates', '',
      'The spot rate $s_t$ is the annual effective yield of a zero-coupon bond maturing at time $t$, so a payment at time $t$ is worth $(1+s_t)^{-t}$ today. The one-year forward rate from $t-1$ to $t$ is', '',
      '$$f_t = \\frac{(1+s_t)^t}{(1+s_{t-1})^{t-1}} - 1,$$', '',
      'the rate that can be locked in today for that future year. An upward-sloping spot curve has forward rates above it. The **yield to maturity** of the cash flows is the single rate that gives the same price; it is a weighted average of the spot rates, nearest the rates where most of the value lies.'].join('\n'),
    read(prev) { const q = Object.assign({}, prev); q.spots = val('spots'); q.cfs = val('cfs'); return q; },
    write(p) { setv('spots', p.spots); setv('cfs', p.cfs); },
    compute(p) {
      const s = parseList(p.spots).map((x) => x / 100), c = parseList(p.cfs);
      if (!s.length || s.some((x) => !isFinite(x) || x <= -1)) throw new Error('Enter spot rates as numbers separated by commas, for example 3.0, 3.4, 3.7.');
      if (c.some((x) => !isFinite(x))) throw new Error('Enter the cash flows as numbers separated by commas.');
      if (c.length > s.length) throw new Error('Give a spot rate for every year that has a cash flow (' + c.length + ' cash flows, ' + s.length + ' spot rates).');
      const f = []; let prev = 1;
      s.forEach((x, k) => { const acc = Math.pow(1 + x, k + 1); f.push(acc / prev - 1); prev = acc; });
      const price = c.reduce((sum, a, k) => sum + a * Math.pow(1 + s[k], -(k + 1)), 0);
      const ytm = c.length ? bisect((y) => c.reduce((sum, a, k) => sum + a * Math.pow(1 + y, -(k + 1)), 0) - price, -0.9, 5) : NaN;
      const tiles = stat(money(price), 'value with the spot curve') + stat(isFinite(ytm) ? pct(ytm, 4) : '–', 'yield to maturity (the single rate)') + stat(pct(f[f.length - 1], 4), 'forward rate for year ' + f.length);
      const W = Vz.chartWidth($('#t-out')), T = s.length;
      const allv = s.concat(f).map((x) => 100 * x);
      const chart = Vz.lineChart({ label: 'Spot and forward rates', W: W, endLabels: W >= 600, legend: true,
        x: { min: 1, max: Math.max(2, T), ticks: ticksFor(1, Math.max(2, T), W), title: 'Year' }, y: { ticks: Vz.niceTicks(Math.min(0, ...allv), Math.max(...allv) * 1.1 + 0.1, 5), fmt: (v) => v + '%', title: 'Annual effective rate (%)' },
        series: [{ name: 'Spot rate', cls: 's1', markers: 'small', pts: s.map((x, k) => ({ x: k + 1, y: 100 * x, tip: 'Spot rate s' + (k + 1) + ' = ' + pct(x, 3) })) },
                 { name: 'Forward rate', cls: 's2', markers: 'small', pts: f.map((x, k) => ({ x: k + 1, y: 100 * x, tip: 'Forward rate f' + (k + 1) + ' = ' + pct(x, 3) })) }],
        caption: 'When the spot curve rises, each year\'s forward rate is above the spot rate for that year.' });
      const rows = s.map((x, k) => [String(k + 1), pct(x, 3), pct(f[k], 4), num(Math.pow(1 + x, -(k + 1)), 6), k < c.length ? money(c[k]) : '', k < c.length ? money(c[k] * Math.pow(1 + x, -(k + 1))) : '']);
      const tbl = Vz.table(['Year', 'Spot rate', 'Forward rate', 'Discount factor', 'Cash flow', 'Present value'], rows);
      const py = ['# Reproduce the yield curve tool', 'import actuarial as act', '',
        'spots = [' + s.map(pyf).join(', ') + ']', 'cashflows = [' + c.map(pyf).join(', ') + ']   # at years 1, 2, ...', '',
        'forwards = act.forward_rates(spots)', 'price = act.pv_spot(cashflows, spots)', 'ytm = act.irr([-price] + cashflows, list(range(len(cashflows) + 1)))',
        'print("Forward rates:", [round(f, 6) for f in forwards])', 'print(f"Price: {price:,.2f}; yield to maturity: {ytm:.4%}")'];
      return { html: '<div class="stats sim-stats n3">' + tiles + '</div>' + chart + tbl, python: py.join('\n') + '\n' };
    },
  };

  // ---------- 5. duration, convexity and immunization ----------
  function parseFlows(s) {
    const out = [];
    String(s || '').split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean).forEach((x) => {
      const m = x.match(/^(-?[\d.]+)\s*:\s*(-?[\d.]+)$/);
      if (!m) throw new Error('Write each cash flow as time:amount, for example 5:1000, 10:1500 (“' + x + '” is not in that form).');
      out.push({ t: Number(m[1]), a: Number(m[2]) });
    });
    return out;
  }
  function measures(cfs, i) {
    const P = pvAt(cfs, i);
    const D = cfs.reduce((s, c) => s + c.t * c.a * Math.pow(1 + i, -c.t), 0) / P;
    const Cx = cfs.reduce((s, c) => s + c.t * (c.t + 1) * c.a * Math.pow(1 + i, -c.t - 2), 0) / P;
    return { P: P, D: D, Dmod: D / (1 + i), C: Cx };
  }
  const DUR = {
    name: 'duration', title: 'Duration, convexity and immunization',
    summary: 'Measure how the values of assets and liabilities respond to interest rates, check Redington\'s conditions, and see the surplus as rates shift. You can also let the tool find two zero-coupon bonds that immunize the liabilities.',
    defaults: { i: 5, liab: '5:1000, 10:1500', mode: 'match', assets: '3:800, 12:1800', t1: 2, t2: 15 },
    form: '<div class="sim-row">' + nfld('i', 'Valuation rate (% annual effective)', 'step="0.01"') + fld('liab', 'Liability cash flows (time:amount)', 'type="text"', 'for example 5:1000, 10:1500') +
      sel('mode', 'Assets', [['match', 'two zero-coupon bonds the tool finds'], ['given', 'cash flows I enter']]) + '</div>' +
      '<div class="sim-row">' + fld('assets', 'Asset cash flows (time:amount)', 'type="text"', 'used when you enter the assets') + nfld('t1', 'First bond matures at', 'step="0.5" min="0"', 'years') + nfld('t2', 'Second bond matures at', 'step="0.5" min="0"', 'years') + '</div>',
    help: ['## Immunization', '',
      'For cash flows $c_t$ valued at the annual effective rate $i$, the **Macaulay duration** is $D = \\sum t\\,c_t v^t / \\sum c_t v^t$, the **modified duration** is $D/(1+i) = -P\'(i)/P(i)$, and the **convexity** is $P\'\'(i)/P(i) = \\sum t(t+1)\\,c_t v^{t+2} / P$.', '',
      '**Redington immunization** protects the surplus against small parallel changes in the rate: the assets and liabilities have equal present values and equal durations, and the assets have the greater convexity. Then the surplus is zero at the valuation rate and positive for nearby rates, as the chart shows. **Full immunization** (one asset cash flow on each side of each liability, with matched value and duration) protects against any parallel shift. Two zero-coupon bonds maturing before and after the liabilities\' duration match the value and the duration when', '',
      '$$PV_1 = PV_L \\frac{t_2 - D_L}{t_2 - t_1}, \\qquad PV_2 = PV_L \\frac{D_L - t_1}{t_2 - t_1}.$$', '',
      'Immunization protects only against the parallel shifts of a flat yield curve, and only for small changes: it must be rebalanced as time passes.'].join('\n'),
    read(prev) { const q = Object.assign({}, prev); q.mode = val('mode'); q.liab = val('liab'); q.assets = val('assets'); ['i', 't1', 't2'].forEach((k) => { if (val(k) !== '') q[k] = Number(val(k)); }); return q; },
    write(p) { ['i', 'liab', 'mode', 'assets', 't1', 't2'].forEach((k) => setv(k, p[k])); },
    compute(p) {
      $('#t-assets').disabled = p.mode === 'match'; $('#t-t1').disabled = p.mode !== 'match'; $('#t-t2').disabled = p.mode !== 'match';
      const i = p.i / 100;
      if (!(i > -1)) throw new Error('The rate must be greater than −100%.');
      const L = parseFlows(p.liab);
      if (!L.length) throw new Error('Enter at least one liability cash flow.');
      const mL = measures(L, i);
      let A, matchNote = '';
      if (p.mode === 'match') {
        if (!(p.t1 < mL.D && mL.D < p.t2)) throw new Error('Choose maturities on either side of the liabilities\' duration of ' + num(mL.D, 3) + ' years (the first earlier, the second later).');
        const pv1 = mL.P * (p.t2 - mL.D) / (p.t2 - p.t1), pv2 = mL.P * (mL.D - p.t1) / (p.t2 - p.t1);
        A = [{ t: p.t1, a: pv1 * Math.pow(1 + i, p.t1) }, { t: p.t2, a: pv2 * Math.pow(1 + i, p.t2) }];
        matchNote = 'Buy zero-coupon bonds paying ' + money(A[0].a) + ' at year ' + p.t1 + ' (cost ' + money(pv1) + ') and ' + money(A[1].a) + ' at year ' + p.t2 + ' (cost ' + money(pv2) + ').';
      } else {
        A = parseFlows(p.assets);
        if (!A.length) throw new Error('Enter at least one asset cash flow.');
      }
      const mA = measures(A, i), S = mA.P - mL.P;
      const ok = (b) => (b ? '✓' : '✗');
      const c1 = Math.abs(S) <= 0.005 * mL.P, c2 = Math.abs(mA.D - mL.D) <= 0.005 * mL.D, c3 = mA.C > mL.C;
      const tiles = stat(money(mA.P), 'assets: present value') + stat(money(mL.P), 'liabilities: present value') + stat(money(S), 'surplus') +
        stat(num(mA.D, 3) + ' / ' + num(mL.D, 3), 'Macaulay duration: assets / liabilities') + stat(num(mA.Dmod, 3) + ' / ' + num(mL.Dmod, 3), 'modified duration') + stat(num(mA.C, 2) + ' / ' + num(mL.C, 2), 'convexity');
      const checks = '<div class="panel"><p style="margin:0"><b>Redington\'s conditions</b> at ' + p.i + '%: ' + ok(c1) + ' equal present values · ' + ok(c2) + ' equal durations · ' + ok(c3) + ' asset convexity greater than liability convexity.' +
        (c1 && c2 && c3 ? ' The surplus is protected against small parallel shifts in the rate.' : '') + '</p>' + (matchNote ? '<p class="sim-note" style="margin-top:8px">' + esc(matchNote) + '</p>' : '') + '</div>';
      const W = Vz.chartWidth($('#t-out')), lo = Math.max(-0.5, p.i - 3), hi = p.i + 3, pts = [];
      for (let r = lo; r <= hi + 1e-9; r += 0.1) pts.push({ x: r, y: pvAt(A, r / 100) - pvAt(L, r / 100) });
      const ys = pts.map((q) => q.y), yl = Math.min(0, ...ys), yh = Math.max(0, ...ys);
      const chart = Vz.lineChart({ label: 'Surplus against the interest rate', W: W, endLabels: false, legend: false,
        x: { min: lo, max: hi, ticks: ticksFor(Math.ceil(lo), Math.floor(hi), W), title: 'Annual effective rate (%)' }, y: { ticks: Vz.niceTicks(yl, yh + (yh - yl) * 0.05 + 0.01, 5), fmt: (v) => '$' + Vz.fmtInt(v), title: 'Assets − liabilities ($)' },
        series: [{ name: 'Surplus', cls: 's1', pts: pts }, { name: 'Valuation rate', cls: 's2', noLine: true, markers: true, pts: [{ x: p.i, y: S, tip: 'At ' + p.i + '%: surplus ' + money(S) }] }],
        refs: [{ y: 0, label: 'no surplus' }], hits: pts.filter((q, k) => k % 3 === 0).map((q) => ({ x: q.x, tip: 'At ' + q.x.toFixed(1) + '%: surplus ' + money(q.y) })),
        caption: 'With Redington\'s conditions met, the surplus curve touches zero at the valuation rate and lies above it for nearby rates.' });
      const flows = (arr) => '[' + arr.map((c) => pyf(c.a)).join(', ') + '], [' + arr.map((c) => pyf(c.t)).join(', ') + ']';
      const py = ['# Reproduce the duration and immunization tool', 'import actuarial as act', '', 'i = ' + pyf(i),
        'liab, liab_t = ' + flows(L), 'asset, asset_t = ' + flows(A), '',
        'for name, c, t in (("assets", asset, asset_t), ("liabilities", liab, liab_t)):',
        '    print(name, round(act.pv(c, i, t), 2), round(act.macaulay_duration(c, t, i), 4),', '          round(act.modified_duration(c, t, i), 4), round(act.convexity(c, t, i), 4))',
        'for r in (i - 0.01, i, i + 0.01):', '    print(f"surplus at {r:.2%}: {act.pv(asset, r, asset_t) - act.pv(liab, r, liab_t):,.2f}")'];
      return { html: '<div class="stats sim-stats">' + tiles + '</div>' + checks + chart, python: py.join('\n') + '\n' };
    },
  };

  const TOOLS = { tvm: TVM, loan: LOAN, bond: BOND, yield: YIELD, duration: DUR };
  const CARDS = [
    ['#tools-tvm', 'Time value of money', 'Solve for the term, rate, present value, payment or final lump sum of a level annuity.', 'Annuities-immediate and annuities-due'],
    ['#tools-loan', 'Loan amortization', 'Schedules, interest and principal in each payment, and the outstanding balance two ways.', 'Level or chosen payments'],
    ['#tools-bond', 'Bonds', 'Price, premium or discount, the book value schedule and the price–yield curve.', 'Semiannual coupons by default'],
    ['#tools-yield', 'Yield curves', 'Spot rates to forward rates, and cash flows valued with the curve.', 'Annual effective rates'],
    ['#tools-duration', 'Duration and immunization', 'Durations and convexities of assets and liabilities, and Redington immunization.', 'Surplus under rate shifts'],
  ];
  App.route(/^tools(?:-([a-z]+))?$/, (m) => {
    const t = m && m[1] ? TOOLS[m[1]] : null;
    if (t) { page(t); return; }
    App.mount('<div class="wrap"><div class="section"><span class="eyebrow">Interest and annuity tools</span><h1 class="lesson-title">Interest and annuity tools</h1>' +
      '<p class="lesson-summary">Calculators that show their work: every result comes with its formula and numbers, a chart and a table, and Python code that reproduces it with the site\'s actuarial module. Use them to check your own work, not in place of it: on the exams you will write the equation of value yourself.</p></div>' +
      '<div class="lab-grid">' + CARDS.map((c) => '<a class="lab-card" href="' + c[0] + '"><span class="lab-card-t">' + esc(c[1]) + '</span><span class="lab-card-d">' + esc(c[2]) + '</span><span class="lab-card-m">' + esc(c[3]) + '</span></a>').join('') + '</div>' +
      '<p class="sim-note">The tools run in your browser and remember your last inputs on this device only.</p></div>');
  }, 'tools');

  App.Tools = { an, sn, vn, bisect, perPeriod, bondCalc, measures, parseFlows, TOOLS };
})();
