/* Pharmacy Learning Foundation — the pharmacy calculation tools (#tools, #tools-dose, #tools-conc, #tools-infuse,
   #tools-elec, #tools-kidney, #tools-pk, #tools-stats). Every value is computed here with the formulas of the site's
   Python module (pharmacy), and "Copy as Python" gives code that reproduces it. Only the learner's inputs are stored,
   in this browser. */
(function () {
  'use strict';
  const App = window.ToEApp;
  const { esc, $ } = App;
  const Vz = App.Viz;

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
  const KEY = 'rxlf-tools-v1';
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
    App.mount('<div class="wrap"><div class="section"><span class="eyebrow"><a href="#tools">Pharmacy calculation tools</a></span><h1 class="lesson-title">' + esc(o.title) + '</h1>' +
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
  // 1. doses and quantities
  // =====================================================================================================================
  const DOSE = {
    name: 'dose', title: 'Doses and quantities',
    summary: 'A dose from a per-kilogram or per-square-metre order, the quantity to dispense and the days a supply lasts, with the body size the dose depends on.',
    defaults: { basis: 'kg', per: 25, wt: 18.2, wtu: 'kg', ht: 108, cap: '', freq: 3, days: 10, strength: 250, form: 'per 5 mL' },
    fields: ['basis', 'per', 'wt', 'wtu', 'ht', 'cap', 'freq', 'days', 'strength', 'form'],
    numeric: ['per', 'wt', 'ht', 'cap', 'freq', 'days', 'strength'],
    form: '<div class="sim-row">' + sel('basis', 'Dose ordered', [['kg', 'per kg of body weight'], ['m2', 'per m² of body surface area'], ['flat', 'a flat dose']]) +
      nfld('per', 'Dose (mg/kg, mg/m² or mg)', 'step="any" min="0"') + nfld('cap', 'Maximum single dose (mg)', 'step="any" min="0"', 'optional') + '</div>' +
      '<div class="sim-row">' + nfld('wt', 'Body weight', 'step="any" min="0.1"') + sel('wtu', 'Weight unit', [['kg', 'kilograms'], ['lb', 'pounds']]) +
      nfld('ht', 'Height (cm)', 'step="any" min="10"', 'for body surface area') + '</div>' +
      '<div class="sim-row">' + nfld('freq', 'Doses a day', 'step="any" min="0.1"') + nfld('days', 'Days of therapy', 'step="any" min="0.1"') +
      nfld('strength', 'Product strength (mg)', 'step="any" min="0.0001"') + sel('form', 'Product', [['per 5 mL', 'liquid, per 5 mL'], ['per mL', 'liquid, per mL'], ['tablet', 'per tablet or capsule']]) + '</div>',
    help: ['## Working a dose',
      '',
      'Set the dose up as a chain of units that cancel, so the answer can only come out in the unit you want:',
      '',
      '$$\\text{dose} = \\frac{\\text{mg}}{\\text{kg}} \\times \\text{kg}, \\qquad \\text{volume} = \\text{dose (mg)} \\times \\frac{\\text{mL}}{\\text{mg}}.$$',
      '',
      'Pounds become kilograms at 1 kg = 2.2 lb. Body surface area uses the Mosteller formula',
      '',
      '$$\\text{BSA (m}^2) = \\sqrt{\\frac{\\text{height (cm)} \\times \\text{weight (kg)}}{3600}}.$$',
      '',
      'Check the result against the product you have: a dose that needs 2.4 tablets or 0.3 mL of a liquid for an infant is a sign to re-read the order, pick another strength or ask the prescriber. A maximum dose caps the calculated dose, and a dose far above or below the usual range is a reason to stop and check, not to round.'].join('\n'),
    after(p) {
      const h = $('#t-ht'); if (h) h.disabled = p.basis !== 'm2';
      const q = $('#t-per'); if (q) q.setAttribute('aria-label', p.basis === 'kg' ? 'Dose in mg per kg' : p.basis === 'm2' ? 'Dose in mg per square metre' : 'Dose in mg');
    },
    compute(p, W) {
      const wraw = need(p.wt, 'the body weight', 0.1, 1000);
      const kg = p.wtu === 'lb' ? wraw / 2.2 : wraw;
      const per = need(p.per, 'the dose', 0);
      const freq = need(p.freq, 'the doses a day', 0.1, 48), days = need(p.days, 'the days of therapy', 0.1, 400);
      const strength = need(p.strength, 'the product strength', 1e-6);
      let raw, basisTxt, bsaV = null;
      if (p.basis === 'kg') { raw = per * kg; basisTxt = num(per, 3) + ' mg/kg × ' + num(kg, 2) + ' kg'; }
      else if (p.basis === 'm2') {
        const ht = need(p.ht, 'the height', 10, 260);
        bsaV = Math.sqrt(ht * kg / 3600);
        raw = per * bsaV; basisTxt = num(per, 3) + ' mg/m² × ' + num(bsaV, 3) + ' m²';
      } else { raw = per; basisTxt = 'a flat dose'; }
      const cap = opt(p.cap, null);
      const dose = cap != null && cap > 0 ? Math.min(raw, cap) : raw;
      const capped = cap != null && cap > 0 && raw > cap;
      const perMl = p.form === 'per 5 mL' ? strength / 5 : p.form === 'per mL' ? strength : null;
      const each = perMl != null ? dose / perMl : dose / strength;
      const unit = perMl != null ? 'mL' : (p.form === 'tablet' ? 'tablets' : 'units');
      const perDay = dose * freq, total = each * freq * days;
      const bmiV = p.basis === 'm2' || p.ht !== '' ? (isFinite(Number(p.ht)) && Number(p.ht) > 0 ? kg / Math.pow(Number(p.ht) / 100, 2) : null) : null;
      let tiles = stat(num(dose, dose < 10 ? 3 : 2) + ' mg', 'dose' + (capped ? ' (capped)' : '')) +
        stat(num(each, 2) + ' ' + unit, 'each dose as ' + (perMl != null ? 'volume' : 'units')) +
        stat(num(perDay, 2) + ' mg', 'a day (' + num(freq, 0) + ' doses)') +
        stat(num(total, 2) + ' ' + unit, 'to dispense for ' + num(days, 0) + ' days');
      if (bsaV != null) tiles += stat(num(bsaV, 3) + ' m²', 'body surface area (Mosteller)');
      tiles += stat(num(kg, 2) + ' kg', 'weight used' + (p.wtu === 'lb' ? ' (from ' + num(wraw, 1) + ' lb)' : ''));
      if (bmiV) tiles += stat(num(bmiV, 1), 'body mass index');
      const eq = tex('\\text{dose} = ' + (p.basis === 'kg' ? tnum(per, 3) + '\\,\\frac{\\text{mg}}{\\text{kg}} \\times ' + tnum(kg, 2) + '\\text{ kg}'
        : p.basis === 'm2' ? tnum(per, 3) + '\\,\\frac{\\text{mg}}{\\text{m}^2} \\times ' + tnum(bsaV, 3) + '\\text{ m}^2'
          : tnum(per, 3) + '\\text{ mg}') + ' = ' + tnum(raw, 3) + '\\text{ mg}');
      const eq2 = tex('\\text{volume} = ' + tnum(dose, 3) + '\\text{ mg} \\times \\frac{' + (p.form === 'per 5 mL' ? '5\\text{ mL}}{' + tnum(strength, 2) + '\\text{ mg}' : p.form === 'per mL' ? '1\\text{ mL}}{' + tnum(strength, 2) + '\\text{ mg}' : '1\\text{ unit}}{' + tnum(strength, 2) + '\\text{ mg}') + '} = ' + tnum(each, 3) + '\\text{ ' + unit + '}');
      const rows = [
        ['Ordered', basisTxt],
        ['Calculated dose', num(raw, 3) + ' mg' + (capped ? ' (above the maximum ' + num(cap, 2) + ' mg, so the maximum is given)' : '')],
        ['Dose given', num(dose, 3) + ' mg'],
        ['Each dose as product', num(each, 3) + ' ' + unit + ' of ' + num(strength, 2) + ' mg ' + (p.form === 'tablet' ? 'per unit' : p.form)],
        ['Daily dose', num(perDay, 3) + ' mg in ' + num(freq, 0) + ' doses' + (p.basis === 'kg' ? ' (' + num(perDay / kg, 3) + ' mg/kg/day)' : '')],
        ['Quantity for ' + num(days, 0) + ' days', num(total, 2) + ' ' + unit],
      ];
      const warn = [];
      if (perMl != null && each < 0.2) warn.push('Each dose is under 0.2 mL. Measuring that accurately is hard: look for a more dilute product or check the order.');
      if (p.form === 'tablet' && Math.abs(each - Math.round(each)) > 0.01 && Math.abs(each * 2 - Math.round(each * 2)) > 0.01) warn.push('This dose is not a whole or half unit. Check whether the product can be split, or choose another strength.');
      if (capped) warn.push('The weight-based dose exceeds the maximum you entered, so the maximum is used.');
      const python = ['import pharmacy as rx', '',
        'weight = ' + pyf(kg) + '                 # kg' + (p.wtu === 'lb' ? '  (rx.lb_to_kg(' + pyf(wraw) + '))' : ''),
        p.basis === 'm2' ? 'bsa = rx.bsa(height=' + pyf(Number(p.ht)) + ', weight=weight)' : null,
        p.basis === 'kg' ? 'dose = rx.dose_by_weight(' + pyf(per) + ', weight' + (cap != null && cap > 0 ? ', max_dose=' + pyf(cap) : '') + ')'
          : p.basis === 'm2' ? 'dose = rx.dose_by_bsa(' + pyf(per) + ', bsa' + (cap != null && cap > 0 ? ', max_dose=' + pyf(cap) : '') + ')'
            : 'dose = ' + pyf(dose),
        perMl != null ? 'volume = dose / ' + pyf(perMl) + '                 # mL, product ' + pyf(strength) + ' mg ' + p.form
          : 'units = dose / ' + pyf(strength),
        'total = rx.quantity_needed(' + (perMl != null ? 'volume' : 'units') + ', ' + pyf(freq) + ', ' + pyf(days) + ')',
        'print(round(dose, 3), round(' + (perMl != null ? 'volume' : 'units') + ', 3), round(total, 2))'].filter(Boolean).join('\n');
      return {
        html: '<div class="stats">' + tiles + '</div><div class="sim-eq">' + eq + eq2 + '</div>' +
          table(['Step', 'Value'], rows) + warn.map((w) => '<p class="sim-note">' + esc(w) + '</p>').join(''),
        python: python,
      };
    },
  };

  // =====================================================================================================================
  // 2. concentration, dilution and alligation
  // =====================================================================================================================
  const CONC = {
    name: 'conc', title: 'Concentration, dilution and alligation',
    summary: 'A strength written every way pharmacy writes it, the volume of stock a dilution needs, and the parts of two preparations that make a third.',
    defaults: { mode: 'convert', pct: 2, pctu: 'percent', ratio: 1000, mgml: 20, ppm: 500, c1: 70, v1: '', c2: 20, v2: 500, high: 70, low: 5, target: 20, total: 500 },
    fields: ['mode', 'pct', 'pctu', 'ratio', 'mgml', 'ppm', 'c1', 'v1', 'c2', 'v2', 'high', 'low', 'target', 'total'],
    numeric: ['pct', 'ratio', 'mgml', 'ppm', 'c1', 'v1', 'c2', 'v2', 'high', 'low', 'target', 'total'],
    form: '<div class="sim-row">' + sel('mode', 'What to work out', [['convert', 'the same strength, written every way'], ['dilute', 'a dilution (C₁V₁ = C₂V₂)'], ['alligation', 'alligation: mixing two strengths']]) + '</div>' +
      '<div class="sim-row" id="t-grp-convert">' + sel('pctu', 'Given as', [['percent', 'percent w/v'], ['ratio', 'ratio strength 1:x'], ['mgml', 'mg/mL'], ['ppm', 'parts per million']]) +
      nfld('pct', 'Percent w/v (% g per 100 mL)', 'step="any" min="0"') + nfld('ratio', 'Ratio strength 1:x', 'step="any" min="1"') +
      nfld('mgml', 'mg per mL', 'step="any" min="0"') + nfld('ppm', 'Parts per million', 'step="any" min="0"') + '</div>' +
      '<div class="sim-row" id="t-grp-dilute">' + nfld('c1', 'C₁, stock strength (%)', 'step="any" min="0"') + nfld('v1', 'V₁, stock volume (mL)', 'step="any" min="0"', 'leave one box empty') +
      nfld('c2', 'C₂, final strength (%)', 'step="any" min="0"') + nfld('v2', 'V₂, final volume (mL)', 'step="any" min="0"') + '</div>' +
      '<div class="sim-row" id="t-grp-alligation">' + nfld('high', 'Stronger preparation (%)', 'step="any" min="0"') + nfld('low', 'Weaker preparation (%)', 'step="any" min="0"') +
      nfld('target', 'Strength wanted (%)', 'step="any" min="0"') + nfld('total', 'Total to prepare (mL or g)', 'step="any" min="0"') + '</div>',
    help: ['## The three jobs',
      '',
      '**One strength, written several ways.** Percent weight in volume means grams per 100 mL, so 1% w/v is 10 mg/mL. A ratio strength 1:x means 1 g in x mL, so',
      '',
      '$$\\text{percent} = \\frac{100}{x}, \\qquad \\text{mg/mL} = 10 \\times \\text{percent}, \\qquad \\text{ppm} = 10{,}000 \\times \\text{percent}.$$',
      '',
      '**Dilution.** The drug does not change when you add a vehicle, so',
      '',
      '$$C_1 V_1 = C_2 V_2.$$',
      '',
      'Leave one of the four boxes empty and it is solved for. The vehicle to add is $V_2 - V_1$.',
      '',
      '**Alligation.** To mix a stronger and a weaker preparation to a strength between them, take the differences across the diagonal:',
      '',
      '$$\\text{parts of the stronger} = \\text{target} - \\text{weaker}, \\qquad \\text{parts of the weaker} = \\text{stronger} - \\text{target}.$$',
      '',
      'The target must lie between the two strengths; water counts as 0%, and a pure solid as 100%. Always finish by checking that the amounts you calculated really do add up to the strength you wanted.'].join('\n'),
    after(p) {
      ['convert', 'dilute', 'alligation'].forEach((g) => { const el = $('#t-grp-' + g); if (el) el.hidden = p.mode !== g; });
      if (p.mode === 'convert') {
        [['pct', 'percent'], ['ratio', 'ratio'], ['mgml', 'mgml'], ['ppm', 'ppm']].forEach(([id, k]) => { const el = $('#t-' + id); if (el) el.disabled = p.pctu !== k; });
      }
    },
    compute(p, W) {
      if (p.mode === 'convert') {
        let pct;
        if (p.pctu === 'percent') pct = need(p.pct, 'the percent strength', 0);
        else if (p.pctu === 'ratio') pct = 100 / need(p.ratio, 'the ratio strength', 1e-9);
        else if (p.pctu === 'mgml') pct = need(p.mgml, 'the mg/mL', 0) / 10;
        else pct = need(p.ppm, 'the parts per million', 0) / 10000;
        if (!(pct > 0)) throw new Error('Enter a strength above zero.');
        const ratio = 100 / pct, mgml = pct * 10, ppm = pct * 10000;
        const tiles = stat(num(pct, pct < 0.01 ? 5 : 3) + '%', 'percent w/v') + stat('1:' + num(ratio, ratio < 100 ? 1 : 0), 'ratio strength') +
          stat(num(mgml, mgml < 1 ? 3 : 2) + ' mg/mL', 'mg per mL') + stat(num(ppm, 0), 'parts per million') +
          stat(num(pct * 10, 2) + ' g/L', 'grams per litre') + stat(num(pct, 3) + ' g', 'in 100 mL');
        const rows = [['In 1 mL', num(mgml, 4) + ' mg'], ['In 5 mL (a teaspoonful)', num(mgml * 5, 3) + ' mg'], ['In 100 mL', num(pct, 4) + ' g'],
          ['In 500 mL', num(pct * 5, 3) + ' g'], ['In 1 L', num(pct * 10, 3) + ' g']];
        return {
          html: '<div class="stats">' + tiles + '</div><div class="sim-eq">' +
            tex('\\text{mg/mL} = 10 \\times ' + tnum(pct, 4) + ' = ' + tnum(mgml, 4)) + tex('1\\!:\\!x,\\quad x = \\frac{100}{' + tnum(pct, 4) + '} = ' + tnum(ratio, 1)) + '</div>' +
            table(['Volume', 'Drug it contains'], rows),
          python: ['import pharmacy as rx', '',
            'percent = ' + pyf(pct),
            'print(rx.mg_per_ml(percent), rx.percent_to_ratio(percent), rx.percent_to_ppm(percent))',
            'print(rx.grams_from_percent(percent, 500), "g in 500 mL")'].join('\n'),
        };
      }
      if (p.mode === 'dilute') {
        const given = ['c1', 'v1', 'c2', 'v2'].map((k) => (p[k] === '' || !isFinite(p[k]) ? null : Number(p[k])));
        const miss = given.map((v, i) => (v == null ? i : -1)).filter((i) => i >= 0);
        if (miss.length !== 1) throw new Error('Fill in exactly three of C₁, V₁, C₂ and V₂, and leave the fourth empty.');
        const [c1, v1, c2, v2] = given;
        let out, name;
        if (miss[0] === 0) { out = c2 * v2 / v1; name = 'C₁'; }
        else if (miss[0] === 1) { out = c2 * v2 / c1; name = 'V₁'; }
        else if (miss[0] === 2) { out = c1 * v1 / v2; name = 'C₂'; }
        else { out = c1 * v1 / c2; name = 'V₂'; }
        if (!isFinite(out) || out < 0) throw new Error('Those numbers do not give a sensible answer: check them.');
        const C1 = miss[0] === 0 ? out : c1, V1 = miss[0] === 1 ? out : v1, C2 = miss[0] === 2 ? out : c2, V2 = miss[0] === 3 ? out : v2;
        if (C2 > C1) throw new Error('A dilution cannot be stronger than its stock. Check C₁ and C₂ (to concentrate, swap them).');
        const vehicle = V2 - V1, drug = C1 * V1 / 100;
        const tiles = stat(num(out, 3) + (name.charAt(0) === 'C' ? '%' : ' mL'), name + ', the box you left empty') +
          stat(num(V1, 2) + ' mL', 'stock to measure') + stat(num(vehicle, 2) + ' mL', 'vehicle to add') +
          stat(num(V2, 2) + ' mL', 'final volume') + stat(num(drug, 4) + ' g', 'drug in it, before and after') +
          stat(num(C1 / C2, 2) + '-fold', 'dilution');
        const rows = [['Stock', num(C1, 4) + '% w/v, measure ' + num(V1, 3) + ' mL'],
          ['Vehicle to add', num(vehicle, 3) + ' mL'],
          ['Final preparation', num(V2, 3) + ' mL of ' + num(C2, 4) + '% w/v'],
          ['Drug present (unchanged)', num(drug, 4) + ' g, that is ' + num(drug * 1000, 2) + ' mg'],
          ['Check', num(C1, 4) + '% × ' + num(V1, 3) + ' mL = ' + num(C1 * V1, 2) + ' = ' + num(C2, 4) + '% × ' + num(V2, 3) + ' mL = ' + num(C2 * V2, 2)]];
        return {
          html: '<div class="stats">' + tiles + '</div><div class="sim-eq">' +
            tex('C_1 V_1 = C_2 V_2 \\;\\Rightarrow\\; ' + tnum(C1, 3) + ' \\times ' + tnum(V1, 2) + ' = ' + tnum(C2, 3) + ' \\times ' + tnum(V2, 2)) + '</div>' +
            table(['Step', 'What to do'], rows) +
            (vehicle < 0 ? '<p class="sim-note">The stock volume is larger than the final volume: this would concentrate, not dilute. Check the numbers.</p>' : ''),
          python: ['import pharmacy as rx', '',
            'v = rx.dilute(' + ['c1=' + pyf(C1), 'v1=' + pyf(V1), 'c2=' + pyf(C2), 'v2=' + pyf(V2)].filter((_, i) => i !== miss[0]).join(', ') + ')',
            'print(round(v, 3), "' + (name.charAt(0) === 'C' ? '%' : 'mL') + '")',
            'print("vehicle to add:", round(' + pyf(V2) + ' - ' + pyf(V1) + ', 3), "mL")'].join('\n'),
        };
      }
      // alligation
      const high = need(p.high, 'the stronger strength', 0), low = need(p.low, 'the weaker strength', 0), target = need(p.target, 'the strength wanted', 0);
      if (!(low < target && target < high)) throw new Error('The strength you want must lie between the weaker and the stronger preparation (water is 0%, a pure solid 100%).');
      const ph = target - low, pl = high - target, tot = ph + pl;
      const total = opt(p.total, null);
      const ah = total ? total * ph / tot : null, al = total ? total * pl / tot : null;
      let tiles = stat(num(ph, 2) + ' : ' + num(pl, 2), 'parts, stronger : weaker') +
        stat(num(100 * ph / tot, 1) + '%', 'of the mixture is the stronger') + stat(num(100 * pl / tot, 1) + '%', 'is the weaker');
      if (total) tiles += stat(num(ah, 2), 'of the ' + num(high, 3) + '% to take') + stat(num(al, 2), 'of the ' + num(low, 3) + '% to take') +
        stat(num(total, 2), 'total prepared');
      const rows = [['Stronger preparation', num(high, 4) + '% — ' + num(ph, 3) + ' parts' + (total ? ', ' + num(ah, 3) : '')],
        ['Weaker preparation', num(low, 4) + '% — ' + num(pl, 3) + ' parts' + (total ? ', ' + num(al, 3) : '')],
        ['Mixture', num(tot, 3) + ' parts at ' + num(target, 4) + '%' + (total ? ', ' + num(total, 3) : '')],
        ['Check', total ? '(' + num(high, 3) + '% × ' + num(ah, 3) + ' + ' + num(low, 3) + '% × ' + num(al, 3) + ') ÷ ' + num(total, 3) + ' = ' + num((high * ah + low * al) / total, 4) + '%'
          : '(' + num(high, 3) + '% × ' + num(ph, 3) + ' + ' + num(low, 3) + '% × ' + num(pl, 3) + ') ÷ ' + num(tot, 3) + ' = ' + num((high * ph + low * pl) / tot, 4) + '%']];
      return {
        html: '<div class="stats">' + tiles + '</div><div class="sim-eq">' +
          tex('\\text{parts of } ' + tnum(high, 2) + '\\% = ' + tnum(target, 2) + ' - ' + tnum(low, 2) + ' = ' + tnum(ph, 2)) +
          tex('\\text{parts of } ' + tnum(low, 2) + '\\% = ' + tnum(high, 2) + ' - ' + tnum(target, 2) + ' = ' + tnum(pl, 2)) + '</div>' +
          table(['Component', 'Amount'], rows),
        python: ['import pharmacy as rx', '',
          'parts = rx.alligation(high=' + pyf(high) + ', low=' + pyf(low) + ', target=' + pyf(target) + ')',
          'print("parts (stronger : weaker):", parts)',
          total ? 'amounts = rx.alligation_amounts(' + pyf(high) + ', ' + pyf(low) + ', ' + pyf(target) + ', ' + pyf(total) + ')\nprint("amounts:", [round(a, 3) for a in amounts])' : null].filter(Boolean).join('\n'),
      };
    },
  };

  // =====================================================================================================================
  // 3. infusion and intravenous rates
  // =====================================================================================================================
  const INFUSE = {
    name: 'infuse', title: 'Infusion and intravenous rates',
    summary: 'Pump rates and drip rates, the dose a running rate delivers, and how long a bag lasts, for weight-based and flat infusions.',
    defaults: { mode: 'rate', dose: 5, doseu: 'mcg/kg/min', wt: 76, amt: 400, vol: 250, rate: '', vtotal: 1000, hours: 8, dropf: 15, minutes: 480 },
    fields: ['mode', 'dose', 'doseu', 'wt', 'amt', 'vol', 'rate', 'vtotal', 'hours', 'dropf', 'minutes'],
    numeric: ['dose', 'wt', 'amt', 'vol', 'rate', 'vtotal', 'hours', 'dropf', 'minutes'],
    form: '<div class="sim-row">' + sel('mode', 'What to work out', [['rate', 'the pump rate for a dose'], ['dose', 'the dose a rate delivers'], ['drip', 'a drip rate and how long a bag lasts']]) + '</div>' +
      '<div class="sim-row" id="t-grp-rate">' + nfld('dose', 'Dose ordered', 'step="any" min="0"') +
      sel('doseu', 'Dose unit', [['mcg/kg/min', 'mcg/kg/min'], ['mg/kg/h', 'mg/kg/h'], ['mcg/min', 'mcg/min'], ['mg/h', 'mg/h'], ['units/h', 'units/h']]) +
      nfld('wt', 'Body weight (kg)', 'step="any" min="0.1"') + '</div>' +
      '<div class="sim-row" id="t-grp-bag">' + nfld('amt', 'Drug in the bag (mg or units)', 'step="any" min="0"') + nfld('vol', 'Bag volume (mL)', 'step="any" min="1"') +
      nfld('rate', 'Running rate (mL/h)', 'step="any" min="0"', 'for the dose a rate delivers') + '</div>' +
      '<div class="sim-row" id="t-grp-drip">' + nfld('vtotal', 'Volume to infuse (mL)', 'step="any" min="1"') + nfld('hours', 'Over how many hours', 'step="any" min="0.01"') +
      nfld('dropf', 'Drop factor (drops/mL)', 'step="any" min="1"', 'macrodrip 10, 15 or 20; microdrip 60') + '</div>',
    help: ['## Rates',
      '',
      'A pump is set in millilitres an hour, so every dose must be turned into a volume an hour through the bag\'s concentration:',
      '',
      '$$\\text{mL/h} = \\frac{\\text{dose} \\times \\text{weight} \\times 60}{\\text{concentration (per mL)}}\\quad\\text{(for a dose per kg per minute)}.$$',
      '',
      'Keep the units in the working and they will tell you whether to multiply or divide by 60. A drip set counts drops instead:',
      '',
      '$$\\text{drops/min} = \\frac{\\text{volume (mL)} \\times \\text{drop factor (drops/mL)}}{\\text{time (min)}}.$$',
      '',
      'Drops are counted as whole drops, so round the drip rate to the nearest whole number. Check the result for sense: a rate of 300 mL/h for a vasopressor, or a drip you could not count, usually means a unit slipped somewhere.'].join('\n'),
    after(p) {
      const perKg = p.doseu.indexOf('/kg') >= 0;
      const w = $('#t-wt'); if (w) w.disabled = p.mode !== 'rate' && p.mode !== 'dose' ? true : !perKg && p.mode === 'rate';
      [['rate', p.mode === 'rate'], ['bag', p.mode === 'rate' || p.mode === 'dose'], ['drip', p.mode === 'drip']].forEach(([g, on]) => { const el = $('#t-grp-' + g); if (el) el.hidden = !on; });
    },
    compute(p, W) {
      if (p.mode === 'drip') {
        const v = need(p.vtotal, 'the volume', 0.1), h = need(p.hours, 'the hours', 0.001), df = need(p.dropf, 'the drop factor', 1);
        const mlh = v / h, gtt = v * df / (h * 60);
        const tiles = stat(num(mlh, 1) + ' mL/h', 'pump rate') + stat(num(Math.round(gtt), 0) + ' drops/min', 'drip rate, rounded') +
          stat(num(gtt, 2), 'drops/min, exact') + stat(num(h, 2) + ' h', 'infusion time') + stat(num(60 / gtt, 1) + ' s', 'between drops') +
          stat(num(v, 0) + ' mL', 'volume');
        return {
          html: '<div class="stats">' + tiles + '</div><div class="sim-eq">' +
            tex('\\frac{' + tnum(v, 0) + '\\text{ mL}}{' + tnum(h, 2) + '\\text{ h}} = ' + tnum(mlh, 2) + '\\text{ mL/h}') +
            tex('\\frac{' + tnum(v, 0) + '\\text{ mL} \\times ' + tnum(df, 0) + '\\,\\frac{\\text{drops}}{\\text{mL}}}{' + tnum(h * 60, 0) + '\\text{ min}} = ' + tnum(gtt, 2) + '\\text{ drops/min}') + '</div>' +
            table(['Step', 'Value'], [['Pump rate', num(mlh, 2) + ' mL/h'], ['Drip rate', num(gtt, 2) + ' drops/min, set ' + num(Math.round(gtt), 0)],
              ['One drop every', num(60 / gtt, 2) + ' seconds'], ['Time for the bag', num(h, 3) + ' hours (' + num(h * 60, 0) + ' minutes)']]),
          python: ['import pharmacy as rx', '',
            'print(rx.flow_rate(' + pyf(v) + ', ' + pyf(h) + '), "mL/h")',
            'print(rx.drip_rate(' + pyf(v) + ', ' + pyf(h * 60) + ', ' + pyf(df) + '), "drops/min")',
            'print(rx.infusion_time(' + pyf(v) + ', ' + pyf(mlh) + '), "h")'].join('\n'),
        };
      }
      const amt = need(p.amt, 'the drug in the bag', 1e-9), vol = need(p.vol, 'the bag volume', 0.1);
      const conc = amt / vol;                        // amount per mL (mg/mL or units/mL)
      const perKg = p.doseu.indexOf('/kg') >= 0, perMin = p.doseu.indexOf('/min') >= 0;
      const mcg = p.doseu.indexOf('mcg') === 0;
      const wt = perKg ? need(p.wt, 'the body weight', 0.1, 1000) : 1;
      if (p.mode === 'rate') {
        const d = need(p.dose, 'the dose', 0);
        const amountPerH = d * wt * (perMin ? 60 : 1) / (mcg ? 1000 : 1);    // in the bag's unit per hour
        const mlh = amountPerH / conc;
        const tiles = stat(num(mlh, 2) + ' mL/h', 'pump rate') + stat(num(conc, 3) + (mcg ? ' mg/mL' : ' per mL'), 'bag concentration') +
          stat(num(amountPerH, 3) + (mcg ? ' mg/h' : '/h'), 'delivered an hour') + stat(num(vol / mlh, 2) + ' h', 'the bag lasts') +
          stat(num(mlh / 60, 3) + ' mL/min', 'per minute') + (perKg ? stat(num(wt, 1) + ' kg', 'weight used') : stat(num(amt, 0) + (mcg ? ' mg' : ' units'), 'in the bag'));
        const eq = tex('\\text{mL/h} = \\frac{' + tnum(d, 3) + (perKg ? ' \\times ' + tnum(wt, 1) : '') + (perMin ? ' \\times 60' : '') + (mcg ? ' \\div 1000' : '') + '}{' + tnum(conc, 4) + '} = ' + tnum(mlh, 3));
        return {
          html: '<div class="stats">' + tiles + '</div><div class="sim-eq">' + eq + '</div>' +
            table(['Step', 'Value'], [['Bag', num(amt, 2) + (mcg ? ' mg' : ' units') + ' in ' + num(vol, 0) + ' mL = ' + num(conc, 4) + (mcg ? ' mg/mL' : ' units/mL')],
              ['Dose ordered', num(d, 3) + ' ' + p.doseu + (perKg ? ' for ' + num(wt, 1) + ' kg' : '')],
              ['Amount an hour', num(amountPerH, 4) + (mcg ? ' mg/h' : ' units/h')],
              ['Pump rate', num(mlh, 3) + ' mL/h'],
              ['The bag lasts', num(vol / mlh, 2) + ' hours']]) +
            (mlh > 500 ? '<p class="sim-note">Over 500 mL/h is a very fast infusion: check the concentration and the dose.</p>' : ''),
          python: ['import pharmacy as rx', '',
            'conc = ' + pyf(amt) + ' / ' + pyf(vol) + '            # ' + (mcg ? 'mg' : 'units') + ' per mL',
            mcg ? 'dose = ' + pyf(d) + ' / 1000            # mcg to mg' : 'dose = ' + pyf(d),
            'rate = rx.rate_for_dose(dose, conc' + (perKg ? ', weight=' + pyf(wt) : ', weight=None') + ", per='" + (perMin ? 'min' : 'h') + "')",
            'print(round(rate, 3), "mL/h")'].join('\n'),
        };
      }
      // the dose a rate delivers
      const r = need(p.rate, 'the running rate', 0);
      const amountPerH2 = r * conc;
      const dosePerMin = amountPerH2 / 60 / wt, dosePerH = amountPerH2 / wt;
      const tiles = stat(num(dosePerMin * (mcg ? 1000 : 1), 3) + (mcg ? ' mcg' : '') + '/' + (perKg ? 'kg/' : '') + 'min', 'dose delivered a minute') +
        stat(num(dosePerH * (mcg ? 1000 : 1), 3) + (mcg ? ' mcg' : '') + '/' + (perKg ? 'kg/' : '') + 'h', 'dose delivered an hour') +
        stat(num(conc, 4) + (mcg ? ' mg/mL' : ' per mL'), 'bag concentration') + stat(num(r, 2) + ' mL/h', 'running rate') +
        stat(num(amountPerH2, 3) + (mcg ? ' mg/h' : '/h'), 'amount an hour') + stat(num(vol / r, 2) + ' h', 'the bag lasts');
      return {
        html: '<div class="stats">' + tiles + '</div><div class="sim-eq">' +
          tex('\\text{dose} = \\frac{' + tnum(r, 2) + '\\text{ mL/h} \\times ' + tnum(conc, 4) + '}{' + (perKg ? tnum(wt, 1) + ' \\times ' : '') + '60} = ' + tnum(dosePerMin, 5)) + '</div>' +
          table(['Step', 'Value'], [['Bag', num(amt, 2) + ' in ' + num(vol, 0) + ' mL = ' + num(conc, 4) + ' per mL'],
            ['Running at', num(r, 3) + ' mL/h'], ['Amount an hour', num(amountPerH2, 4)],
            ['Dose', num(dosePerMin * (mcg ? 1000 : 1), 4) + (mcg ? ' mcg' : '') + '/' + (perKg ? 'kg/' : '') + 'min'],
            ['The bag lasts', num(vol / r, 2) + ' hours']]),
        python: ['import pharmacy as rx', '',
          'conc = ' + pyf(amt) + ' / ' + pyf(vol),
          'dose = rx.dose_for_rate(' + pyf(r) + ', conc' + (perKg ? ', weight=' + pyf(wt) : ', weight=None') + ", per='min')",
          'print(round(dose' + (mcg ? ' * 1000' : '') + ', 4), "' + (mcg ? 'mcg' : 'mg') + '/' + (perKg ? 'kg/' : '') + 'min")'].join('\n'),
      };
    },
  };

  // =====================================================================================================================
  // 4. electrolytes, osmolarity and isotonicity
  // =====================================================================================================================
  const SALTS = [
    ['nacl', 'sodium chloride, NaCl', 58.5, 1, 2],
    ['kcl', 'potassium chloride, KCl', 74.5, 1, 2],
    ['cacl2', 'calcium chloride, CaCl₂ (anhydrous)', 111, 2, 3],
    ['mgso4', 'magnesium sulfate, MgSO₄ (anhydrous)', 120.4, 2, 2],
    ['nahco3', 'sodium bicarbonate, NaHCO₃', 84, 1, 2],
    ['kphos', 'potassium phosphate, monobasic KH₂PO₄', 136.1, 1, 2],
    ['custom', 'another salt'],
  ];
  const ELEC = {
    name: 'elec', title: 'Electrolytes, osmolarity and isotonicity',
    summary: 'Milliequivalents, millimoles and milliosmoles from a weight of salt, and the sodium chloride an isotonic solution needs.',
    defaults: { mode: 'meq', salt: 'nacl', mw: 58.5, val: 1, parts: 2, mg: 1000, meq: '', vol: 1000, iso: 30, drugg: 0.3, ev: 0.2 },
    fields: ['mode', 'salt', 'mw', 'val', 'parts', 'mg', 'meq', 'vol', 'iso', 'drugg', 'ev'],
    numeric: ['mw', 'val', 'parts', 'mg', 'meq', 'vol', 'iso', 'drugg', 'ev'],
    form: '<div class="sim-row">' + sel('mode', 'What to work out', [['meq', 'milliequivalents, millimoles and milliosmoles'], ['iso', 'isotonicity: the sodium chloride to add']]) + '</div>' +
      '<div class="sim-row" id="t-grp-meq">' + sel('salt', 'Salt', SALTS.map((s) => [s[0], s[1]])) +
      nfld('mw', 'Molecular weight (g/mol)', 'step="any" min="1"') + nfld('val', 'Total valence', 'step="any" min="1"') +
      nfld('parts', 'Particles in solution', 'step="any" min="1"', 'NaCl gives 2; dextrose 1') + '</div>' +
      '<div class="sim-row" id="t-grp-amt">' + nfld('mg', 'Weight of salt (mg)', 'step="any" min="0"', 'leave empty to work back from mEq') +
      nfld('meq', 'Milliequivalents', 'step="any" min="0"', 'leave empty to work out from the weight') + nfld('vol', 'In what volume (mL)', 'step="any" min="1"') + '</div>' +
      '<div class="sim-row" id="t-grp-iso">' + nfld('iso', 'Volume to make isotonic (mL)', 'step="any" min="0.1"') +
      nfld('drugg', 'Drug in it (g)', 'step="any" min="0"') + nfld('ev', 'Its sodium chloride equivalent E', 'step="any" min="0"') + '</div>',
    help: ['## Equivalents, moles and osmoles',
      '',
      'A milliequivalent counts charge, a millimole counts molecules and a milliosmole counts particles:',
      '',
      '$$\\text{mEq} = \\frac{\\text{mg} \\times \\text{valence}}{\\text{molecular weight}}, \\qquad \\text{mmol} = \\frac{\\text{mg}}{\\text{molecular weight}}, \\qquad \\text{mOsm} = \\text{mmol} \\times \\text{particles}.$$',
      '',
      'Sodium chloride has a valence of 1 and splits into 2 particles, so 1 g gives about 17.1 mEq and about 34.2 mOsm; calcium chloride has a valence of 2 and gives 3 particles. A solution of about 290 mOsm/L is close to the body\'s own, and much above that irritates a vein.',
      '',
      '## Isotonicity',
      '',
      'The sodium chloride equivalent $E$ of a drug is the grams of sodium chloride that lower the freezing point as much as 1 g of the drug. An isotonic solution needs 0.9 g of sodium chloride (or its equivalent) per 100 mL, so',
      '',
      '$$\\text{NaCl to add (g)} = 0.009 \\times \\text{volume (mL)} - \\sum (\\text{grams} \\times E).$$',
      '',
      'A negative answer means the drug alone already makes the solution hypertonic, so no sodium chloride is added and the preparation is diluted instead, if the drug allows it.'].join('\n'),
    after(p) {
      ['meq', 'amt', 'iso'].forEach((g) => { const el = $('#t-grp-' + g); if (el) el.hidden = (g === 'iso') !== (p.mode === 'iso'); });
      const known = SALTS.filter((s) => s[0] === p.salt && s.length > 2)[0];
      [['mw', 2], ['val', 3], ['parts', 4]].forEach(([id, i]) => { const el = $('#t-' + id); if (el) { el.disabled = !!known; if (known) el.value = known[i]; } });
    },
    compute(p, W) {
      if (p.mode === 'iso') {
        const v = need(p.iso, 'the volume', 0.1), g = need(p.drugg, 'the drug amount', 0), e = need(p.ev, 'the sodium chloride equivalent', 0);
        const equiv = g * e, needed = 0.009 * v, add = needed - equiv;
        const isoVol = e > 0 ? g * e / 0.009 : 0;
        const tiles = stat(num(add, 4) + ' g', add >= 0 ? 'sodium chloride to add' : 'already hypertonic') +
          stat(num(needed, 4) + ' g', 'NaCl an isotonic ' + num(v, 0) + ' mL needs') + stat(num(equiv, 4) + ' g', 'the drug is worth in NaCl') +
          stat(num(isoVol, 1) + ' mL', 'isotonic volume the drug alone makes') + stat(num(100 * equiv / needed, 1) + '%', 'of the tonicity the drug supplies') +
          stat(num(add * 1000, 1) + ' mg', 'NaCl to weigh');
        return {
          html: '<div class="stats">' + tiles + '</div><div class="sim-eq">' +
            tex('0.009 \\times ' + tnum(v, 0) + ' - (' + tnum(g, 3) + ' \\times ' + tnum(e, 3) + ') = ' + tnum(add, 4) + '\\text{ g}') + '</div>' +
            table(['Step', 'Value'], [['Isotonic requirement', '0.009 g/mL × ' + num(v, 1) + ' mL = ' + num(needed, 4) + ' g'],
              ['Drug contributes', num(g, 4) + ' g × E ' + num(e, 3) + ' = ' + num(equiv, 4) + ' g of NaCl equivalent'],
              ['Sodium chloride to add', num(add, 4) + ' g (' + num(add * 1000, 2) + ' mg)'],
              ['If made isotonic with water alone', num(isoVol, 2) + ' mL would be isotonic']]) +
            (add < 0 ? '<p class="sim-note">The drug alone exceeds isotonicity in this volume, so no sodium chloride is added. A hypertonic preparation can still be correct, and some routes tolerate it; check the formula.</p>' : ''),
          python: ['import pharmacy as rx', '',
            'add = rx.nacl_to_add(' + pyf(v) + ', [(' + pyf(g) + ', ' + pyf(e) + ')])',
            'print(round(add, 4), "g of sodium chloride")',
            'print(round(rx.isotonic_volume(' + pyf(g) + ', ' + pyf(e) + '), 2), "mL isotonic from the drug alone")'].join('\n'),
        };
      }
      const known = SALTS.filter((s) => s[0] === p.salt && s.length > 2)[0];
      const mw = known ? known[2] : need(p.mw, 'the molecular weight', 1);
      const val = known ? known[3] : need(p.val, 'the valence', 1);
      const parts = known ? known[4] : need(p.parts, 'the particles', 1);
      const vol = need(p.vol, 'the volume', 0.1);
      const haveMg = !(p.mg === '' || !isFinite(p.mg)), haveMeq = !(p.meq === '' || !isFinite(p.meq));
      if (!haveMg && !haveMeq) throw new Error('Enter either a weight of salt or a number of milliequivalents.');
      const mg = haveMg ? Number(p.mg) : Number(p.meq) * mw / val;
      const meqV = mg * val / mw, mmolV = mg / mw, mosmV = mmolV * parts;
      const tiles = stat(num(meqV, 3) + ' mEq', 'milliequivalents') + stat(num(mmolV, 3) + ' mmol', 'millimoles') +
        stat(num(mosmV, 3) + ' mOsm', 'milliosmoles (ideal)') + stat(num(mg, 2) + ' mg', haveMg ? 'weight entered' : 'weight that gives those mEq') +
        stat(num(meqV / (vol / 1000), 2) + ' mEq/L', 'concentration') + stat(num(mosmV / (vol / 1000), 1) + ' mOsm/L', 'osmolarity');
      const osml = mosmV / (vol / 1000);
      const rows = [['Salt', (known ? known[1] : 'molecular weight ' + num(mw, 2) + ', valence ' + num(val, 0) + ', ' + num(parts, 0) + ' particles')],
        ['Weight', num(mg, 3) + ' mg in ' + num(vol, 1) + ' mL'],
        ['Milliequivalents', num(mg, 2) + ' × ' + num(val, 0) + ' ÷ ' + num(mw, 2) + ' = ' + num(meqV, 4) + ' mEq'],
        ['Millimoles', num(mg, 2) + ' ÷ ' + num(mw, 2) + ' = ' + num(mmolV, 4) + ' mmol'],
        ['Milliosmoles', num(mmolV, 4) + ' × ' + num(parts, 0) + ' = ' + num(mosmV, 4) + ' mOsm'],
        ['Osmolarity', num(osml, 1) + ' mOsm/L' + (osml > 900 ? ' — well above what a peripheral vein tolerates' : osml > 600 ? ' — high for a peripheral vein' : '')]];
      return {
        html: '<div class="stats">' + tiles + '</div><div class="sim-eq">' +
          tex('\\text{mEq} = \\frac{' + tnum(mg, 2) + ' \\times ' + tnum(val, 0) + '}{' + tnum(mw, 2) + '} = ' + tnum(meqV, 3)) +
          tex('\\text{mOsm} = \\frac{' + tnum(mg, 2) + '}{' + tnum(mw, 2) + '} \\times ' + tnum(parts, 0) + ' = ' + tnum(mosmV, 3)) + '</div>' +
          table(['Step', 'Value'], rows),
        python: ['import pharmacy as rx', '',
          'mg, mw, valence, particles = ' + pyf(mg) + ', ' + pyf(mw) + ', ' + pyf(val) + ', ' + pyf(parts),
          'print(rx.meq(mg, mw, valence), "mEq")',
          'print(rx.mmol(mg, mw), "mmol")',
          'print(rx.mosmol(mg, mw, particles), "mOsm")'].join('\n'),
      };
    },
  };

  // =====================================================================================================================
  // 5. kidney function and dose adjustment
  // =====================================================================================================================
  const KIDNEY = {
    name: 'kidney', title: 'Kidney function and body size',
    summary: 'Creatinine clearance and estimated GFR, with the body weights a dose may be based on, and what a dose reduction for kidney function comes to.',
    defaults: { age: 68, sex: 'f', wt: 82, wtu: 'kg', ht: 163, scr: 1.3, basis: 'tbw', dose: 500, tau: 12, factor: '' },
    fields: ['age', 'sex', 'wt', 'wtu', 'ht', 'scr', 'basis', 'dose', 'tau', 'factor'],
    numeric: ['age', 'wt', 'ht', 'scr', 'dose', 'tau', 'factor'],
    form: '<div class="sim-row">' + nfld('age', 'Age (years)', 'step="any" min="1" max="120"') + sel('sex', 'Sex at birth, as the equations use it', [['f', 'female'], ['m', 'male']]) +
      nfld('scr', 'Serum creatinine (mg/dL)', 'step="any" min="0.1"') + '</div>' +
      '<div class="sim-row">' + nfld('wt', 'Body weight', 'step="any" min="1"') + sel('wtu', 'Weight unit', [['kg', 'kilograms'], ['lb', 'pounds']]) +
      nfld('ht', 'Height (cm)', 'step="any" min="100" max="230"') + sel('basis', 'Weight for Cockcroft-Gault', [['tbw', 'total body weight'], ['ibw', 'ideal body weight'], ['adj', 'adjusted body weight (0.4)']]) + '</div>' +
      '<div class="sim-row">' + nfld('dose', 'A dose to adjust (mg)', 'step="any" min="0"', 'optional') + nfld('tau', 'Its interval (hours)', 'step="any" min="0.5"', 'optional') +
      nfld('factor', 'Reduce the dose to this fraction', 'step="any" min="0.05" max="1"', 'optional, for example 0.5') + '</div>',
    help: ['## Estimating kidney function',
      '',
      'Cockcroft-Gault estimates creatinine clearance, and most drug labels were written against it:',
      '',
      '$$\\mathrm{CrCl} = \\frac{(140 - \\text{age}) \\times \\text{weight (kg)}}{72 \\times \\mathrm{SCr}} \\times 0.85 \\text{ if female}.$$',
      '',
      'Which weight to use is a clinical choice: total body weight, ideal body weight (Devine: 50 kg for a male or 45.5 kg for a female, plus 2.3 kg an inch over 60 inches), or adjusted body weight (IBW + 0.4 × (TBW − IBW)) for a patient well above ideal weight. Institutions differ, and so do labels, so follow the protocol the dose came from and say which weight you used.',
      '',
      'The 2021 CKD-EPI creatinine equation estimates GFR for 1.73 m² of body surface, without a race term. It is the equation used to stage chronic kidney disease, while drug dosing usually follows the creatinine clearance a label was studied against. For a small or large patient, an eGFR in mL/min/1.73 m² can be de-indexed to the patient\'s own surface area before it is compared with a dosing threshold.',
      '',
      'A creatinine that is still rising or falling does not describe the kidney yet: in acute kidney injury these equations overestimate what the kidney is clearing.'].join('\n'),
    compute(p, W) {
      const age = need(p.age, 'the age', 1, 120), scr = need(p.scr, 'the serum creatinine', 0.1, 25);
      const wraw = need(p.wt, 'the weight', 1), kg = p.wtu === 'lb' ? wraw / 2.2 : wraw;
      const ht = need(p.ht, 'the height', 100, 230);
      const female = p.sex === 'f';
      const inches = ht / 2.54;
      const ibwV = (female ? 45.5 : 50) + 2.3 * (inches - 60);
      const adjV = ibwV + 0.4 * (kg - ibwV);
      const useW = p.basis === 'ibw' ? ibwV : p.basis === 'adj' ? adjV : kg;
      const crclV = (140 - age) * useW / (72 * scr) * (female ? 0.85 : 1);
      const kappa = female ? 0.7 : 0.9, alpha = female ? -0.241 : -0.302, rr = scr / kappa;
      const egfr = 142 * Math.pow(Math.min(rr, 1), alpha) * Math.pow(Math.max(rr, 1), -1.200) * Math.pow(0.9938, age) * (female ? 1.012 : 1);
      const bsaV = Math.sqrt(ht * kg / 3600), bmiV = kg / Math.pow(ht / 100, 2);
      const deind = egfr * bsaV / 1.73;
      const stage = egfr >= 90 ? 'G1 (90 or above)' : egfr >= 60 ? 'G2 (60 to 89)' : egfr >= 45 ? 'G3a (45 to 59)' : egfr >= 30 ? 'G3b (30 to 44)' : egfr >= 15 ? 'G4 (15 to 29)' : 'G5 (under 15)';
      let tiles = stat(num(crclV, 1) + ' mL/min', 'creatinine clearance (Cockcroft-Gault)') +
        stat(num(egfr, 1), 'eGFR mL/min/1.73 m² (CKD-EPI 2021)') + stat(num(deind, 1) + ' mL/min', 'eGFR for this body size') +
        stat(num(ibwV, 1) + ' kg', 'ideal body weight') + stat(num(adjV, 1) + ' kg', 'adjusted body weight') +
        stat(num(bsaV, 2) + ' m²', 'body surface area');
      tiles += stat(num(bmiV, 1), 'body mass index') + stat(esc(stage), 'GFR category');
      const dose = opt(p.dose, null), tau = opt(p.tau, null), f = opt(p.factor, null);
      let adjRows = [];
      if (dose && tau) {
        const daily = dose * 24 / tau;
        adjRows.push(['Current regimen', num(dose, 1) + ' mg every ' + num(tau, 1) + ' h = ' + num(daily, 1) + ' mg a day']);
        if (f && f > 0 && f <= 1) {
          adjRows.push(['Dose cut to ' + num(100 * f, 0) + '%', num(dose * f, 1) + ' mg every ' + num(tau, 1) + ' h = ' + num(daily * f, 1) + ' mg a day']);
          adjRows.push(['Or the interval stretched instead', num(dose, 1) + ' mg every ' + num(tau / f, 1) + ' h = ' + num(daily * f, 1) + ' mg a day']);
        }
      }
      const eq = tex('\\mathrm{CrCl} = \\frac{(140 - ' + tnum(age, 0) + ') \\times ' + tnum(useW, 1) + '}{72 \\times ' + tnum(scr, 2) + '}' + (female ? ' \\times 0.85' : '') + ' = ' + tnum(crclV, 1) + '\\text{ mL/min}');
      const rows = [['Weight used in Cockcroft-Gault', num(useW, 2) + ' kg (' + (p.basis === 'ibw' ? 'ideal' : p.basis === 'adj' ? 'adjusted' : 'total') + ' body weight)'],
        ['Total body weight', num(kg, 2) + ' kg' + (p.wtu === 'lb' ? ' (from ' + num(wraw, 1) + ' lb)' : '')],
        ['Ideal body weight (Devine)', num(ibwV, 2) + ' kg'],
        ['Adjusted body weight', num(adjV, 2) + ' kg'],
        ['Creatinine clearance', num(crclV, 2) + ' mL/min'],
        ['eGFR (CKD-EPI 2021)', num(egfr, 2) + ' mL/min/1.73 m², category ' + stage],
        ['eGFR for this body size', num(deind, 2) + ' mL/min (eGFR × BSA ÷ 1.73)']].concat(adjRows);
      return {
        html: '<div class="stats">' + tiles + '</div><div class="sim-eq">' + eq + '</div>' + table(['Step', 'Value'], rows) +
          '<p class="sim-note">Which estimate and which weight a dose should use is set by the product label or protocol, not by this page. Doses are not adjusted on these numbers alone.</p>',
        python: ['import pharmacy as rx', '',
          'kg, height, age, scr = ' + pyf(kg) + ', ' + pyf(ht) + ', ' + pyf(age) + ', ' + pyf(scr),
          'ibw = rx.ibw(height, female=' + (female ? 'True' : 'False') + ')',
          'adj = rx.adjbw(ibw, kg)',
          'crcl = rx.crcl(age=age, weight=' + (p.basis === 'ibw' ? 'ibw' : p.basis === 'adj' ? 'adj' : 'kg') + ', scr=scr, female=' + (female ? 'True' : 'False') + ')',
          'egfr = rx.egfr_ckd_epi_2021(scr, age, female=' + (female ? 'True' : 'False') + ')',
          'print(round(crcl, 1), "mL/min;", round(egfr, 1), "mL/min/1.73 m2")',
          'print("IBW", round(ibw, 1), "AdjBW", round(adj, 1), "BSA", round(rx.bsa(height, kg), 2))'].join('\n'),
      };
    },
  };

  // =====================================================================================================================
  // 6. pharmacokinetics
  // =====================================================================================================================
  const PK = {
    name: 'pk', title: 'Pharmacokinetics',
    summary: 'A one-compartment drug through time: a bolus, an infusion or an oral dose, steady state on repeated doses, and the parameters two measured levels give.',
    defaults: { mode: 'regimen', dose: 1000, vd: 45, khalf: 'half', k: 0.12, thalf: 5.8, tau: 12, tinf: 1, route: 'inf', ka: 1.2, f: 0.9, c1: 24.6, t1: 2, c2: 7.1, t2: 9 },
    fields: ['mode', 'dose', 'vd', 'khalf', 'k', 'thalf', 'tau', 'tinf', 'route', 'ka', 'f', 'c1', 't1', 'c2', 't2'],
    numeric: ['dose', 'vd', 'k', 'thalf', 'tau', 'tinf', 'ka', 'f', 'c1', 't1', 'c2', 't2'],
    form: '<div class="sim-row">' + sel('mode', 'What to work out', [['regimen', 'concentrations from a regimen'], ['levels', 'parameters from two measured levels']]) + '</div>' +
      '<div class="sim-row" id="t-grp-reg">' + sel('route', 'How it is given', [['bolus', 'intravenous bolus'], ['inf', 'intermittent infusion'], ['cont', 'continuous infusion'], ['oral', 'oral']]) +
      nfld('dose', 'Dose (mg, or mg/h if continuous)', 'step="any" min="0"') + nfld('vd', 'Volume of distribution (L)', 'step="any" min="0.1"') + '</div>' +
      '<div class="sim-row" id="t-grp-k">' + sel('khalf', 'Elimination given as', [['half', 'a half-life'], ['k', 'a rate constant k']]) +
      nfld('thalf', 'Half-life (h)', 'step="any" min="0.01"') + nfld('k', 'k (1/h)', 'step="any" min="0.0001"') + '</div>' +
      '<div class="sim-row" id="t-grp-tau">' + nfld('tau', 'Interval between doses (h)', 'step="any" min="0.1"') + nfld('tinf', 'Infusion time (h)', 'step="any" min="0.01"') +
      nfld('ka', 'Absorption rate ka (1/h)', 'step="any" min="0.01"') + nfld('f', 'Bioavailability F', 'step="any" min="0.01" max="1"') + '</div>' +
      '<div class="sim-row" id="t-grp-lv">' + nfld('c1', 'First level (mg/L)', 'step="any" min="0.0001"') + nfld('t1', 'Hours after the infusion started', 'step="any" min="0"') +
      nfld('c2', 'Second level (mg/L)', 'step="any" min="0.0001"') + nfld('t2', 'Hours after the infusion started', 'step="any" min="0"') + '</div>',
    help: ['## One compartment',
      '',
      'After an intravenous bolus the concentration falls exponentially:',
      '',
      '$$C(t) = \\frac{D}{V_d} e^{-kt}, \\qquad t_{1/2} = \\frac{\\ln 2}{k}, \\qquad \\mathrm{CL} = k V_d.$$',
      '',
      'During a constant infusion it climbs toward $R/\\mathrm{CL}$, reaching half of it in one half-life and about 94% in four. Repeated doses accumulate by the factor $1/(1 - e^{-k\\tau})$, and at steady state an intermittent infusion of dose $D$ over $t_{inf}$ every $\\tau$ hours has',
      '',
      '$$C_{max} = \\frac{D/t_{inf}}{k V_d}\\cdot\\frac{1 - e^{-k t_{inf}}}{1 - e^{-k\\tau}}, \\qquad C_{min} = C_{max}e^{-k(\\tau - t_{inf})}.$$',
      '',
      'An oral dose follows the Bateman equation, peaking at $t_{max} = \\ln(k_a/k)/(k_a - k)$.',
      '',
      '## From two levels',
      '',
      'With two levels on the elimination phase, $k = \\ln(C_1/C_2)/(t_2 - t_1)$, and the peak and trough extrapolate from there (the Sawchuk-Zaske method). The levels must both be drawn after the infusion has ended and distribution is over, or the parameters they give will be wrong: a vancomycin level drawn too early, for instance, reads the distribution phase, not elimination.'].join('\n'),
    after(p) {
      const reg = p.mode === 'regimen';
      [['reg', reg], ['k', true], ['tau', reg], ['lv', !reg]].forEach(([g, on]) => { const el = $('#t-grp-' + g); if (el) el.hidden = !on; });
      const dis = (id, off) => { const el = $('#t-' + id); if (el) el.disabled = off; };
      dis('thalf', p.khalf !== 'half'); dis('k', p.khalf !== 'k');
      dis('tau', reg && (p.route === 'cont'));
      dis('tinf', !(reg && p.route === 'inf'));
      dis('ka', !(reg && p.route === 'oral')); dis('f', !(reg && p.route === 'oral'));
    },
    compute(p, W) {
      const kv = p.khalf === 'half' ? Math.LN2 / need(p.thalf, 'the half-life', 0.01, 1000) : need(p.k, 'k', 1e-5, 50);
      const th = Math.LN2 / kv;
      if (p.mode === 'levels') {
        const c1 = need(p.c1, 'the first level', 1e-6), t1 = need(p.t1, 'the first time', 0);
        const c2 = need(p.c2, 'the second level', 1e-6), t2 = need(p.t2, 'the second time', 0);
        const dose = need(p.dose, 'the dose', 0.001), tinf = need(p.tinf, 'the infusion time', 0.01), tau = need(p.tau, 'the interval', 0.1);
        if (!(t2 > t1)) throw new Error('The second level must be drawn later than the first.');
        if (!(c1 > c2)) throw new Error('For two levels on the elimination phase the second must be lower than the first.');
        if (t1 < tinf) throw new Error('Both levels must be drawn after the infusion has ended (at or after ' + num(tinf, 2) + ' h).');
        if (!(tau > tinf)) throw new Error('The interval must be longer than the infusion time.');
        const k = Math.log(c1 / c2) / (t2 - t1);
        const cmax = c1 * Math.exp(k * (t1 - tinf)), cmin = cmax * Math.exp(-k * (tau - tinf));
        const vd = (dose / tinf) * (1 - Math.exp(-k * tinf)) / (k * (cmax - cmin * Math.exp(-k * tinf)));
        const cl = k * vd, auc24 = (tinf * (cmin + cmax) / 2 + (cmax - cmin) / k) * 24 / tau;
        const tiles = stat(num(k, 4) + ' /h', 'elimination rate constant k') + stat(num(Math.LN2 / k, 2) + ' h', 'half-life') +
          stat(num(cmax, 2) + ' mg/L', 'peak at the end of the infusion') + stat(num(cmin, 2) + ' mg/L', 'trough at the end of the interval') +
          stat(num(vd, 2) + ' L', 'volume of distribution') + stat(num(cl, 3) + ' L/h', 'clearance') + stat(num(auc24, 1), 'AUC₂₄ (mg·h/L)');
        // the curve through one interval
        const pts = [];
        for (let i = 0; i <= 120; i++) {
          const t = tau * i / 120;
          pts.push({ x: t, y: t <= tinf ? cmin + (cmax - cmin) * (1 - Math.exp(-k * t)) / (1 - Math.exp(-k * tinf)) : cmax * Math.exp(-k * (t - tinf)) });
        }
        const c = chart({ W: W, label: 'Concentration through one dosing interval', x: { min: 0, max: tau, ticks: ticksFor(0, tau, W), title: 'Hours after the infusion started' },
          y: { ticks: yTicks(0, cmax * 1.1, W), fmt: (v) => num(v, 1), title: 'Concentration (mg/L)' },
          series: [{ name: 'Concentration', cls: 's1', pts: pts },
            { name: 'Measured levels', cls: 's2', noLine: true, markers: true, pts: [{ x: t1, y: c1, tip: 'level 1: ' + num(c1, 2) + ' mg/L at ' + num(t1, 2) + ' h' }, { x: t2, y: c2, tip: 'level 2: ' + num(c2, 2) + ' mg/L at ' + num(t2, 2) + ' h' }] }] });
        return {
          html: '<div class="stats">' + tiles + '</div><div class="sim-eq">' +
            tex('k = \\frac{\\ln(' + tnum(c1, 2) + '/' + tnum(c2, 2) + ')}{' + tnum(t2, 2) + ' - ' + tnum(t1, 2) + '} = ' + tnum(k, 4) + '\\text{ h}^{-1}') +
            tex('C_{max} = ' + tnum(c1, 2) + 'e^{' + tnum(k, 4) + '(' + tnum(t1, 2) + ' - ' + tnum(tinf, 2) + ')} = ' + tnum(cmax, 2)) + '</div>' + c +
            table(['Parameter', 'Value'], [['k', num(k, 5) + ' /h'], ['Half-life', num(Math.LN2 / k, 3) + ' h'],
              ['Peak (end of infusion)', num(cmax, 3) + ' mg/L'], ['Trough (end of interval)', num(cmin, 3) + ' mg/L'],
              ['Volume of distribution', num(vd, 3) + ' L'], ['Clearance', num(cl, 4) + ' L/h'],
              ['AUC over 24 h (trapezoidal)', num(auc24, 2) + ' mg·h/L'],
              ['AUC over 24 h (daily dose ÷ CL)', num(dose * 24 / tau / cl, 2) + ' mg·h/L']]),
          python: ['import pharmacy as rx', '',
            'p = rx.levels_to_parameters(c1=' + pyf(c1) + ', t1=' + pyf(t1) + ', c2=' + pyf(c2) + ', t2=' + pyf(t2) + ',',
            '                            dose=' + pyf(dose) + ', tinf=' + pyf(tinf) + ', tau=' + pyf(tau) + ')',
            'print({k: round(v, 4) for k, v in p.items()})',
            "print('AUC24', round(rx.auc24_from_levels(p['cmax'], p['cmin'], p['k'], " + pyf(tinf) + ', ' + pyf(tau) + '), 1))'].join('\n'),
        };
      }
      // a regimen
      const vd = need(p.vd, 'the volume of distribution', 0.01);
      const cl = kv * vd;
      const dose = need(p.dose, 'the dose', 0);
      let tiles = '', eqs = '', rows = [], pts = [], xmax, pyLines;
      if (p.route === 'cont') {
        const css = dose / cl;
        xmax = Math.max(4 * th, 1);
        for (let i = 0; i <= 160; i++) { const t = xmax * i / 160; pts.push({ x: t, y: css * (1 - Math.exp(-kv * t)) }); }
        tiles = stat(num(css, 2) + ' mg/L', 'steady-state concentration') + stat(num(th, 2) + ' h', 'half-life') +
          stat(num(cl, 3) + ' L/h', 'clearance') + stat(num(th * 4, 1) + ' h', 'to about 94% of steady state') +
          stat(num(css * vd, 1) + ' mg', 'loading dose for that level') + stat(num(dose, 2) + ' mg/h', 'infusion rate');
        eqs = tex('C_{ss} = \\frac{R}{\\mathrm{CL}} = \\frac{' + tnum(dose, 2) + '}{' + tnum(cl, 3) + '} = ' + tnum(css, 2) + '\\text{ mg/L}');
        rows = [['Infusion rate', num(dose, 3) + ' mg/h'], ['Clearance', num(cl, 4) + ' L/h'], ['Steady state', num(css, 3) + ' mg/L'],
          ['After one half-life', num(css * 0.5, 3) + ' mg/L (50%)'], ['After four half-lives', num(css * (1 - Math.pow(0.5, 4)), 3) + ' mg/L (94%)'],
          ['Loading dose to reach it at once', num(css * vd, 2) + ' mg']];
        pyLines = ['rate = ' + pyf(dose) + '          # mg/h', 'cl = ' + pyf(kv) + ' * ' + pyf(vd),
          'print(rx.css_infusion(rate, cl), "mg/L at steady state")', 'print(rx.loading_dose(rx.css_infusion(rate, cl), ' + pyf(vd) + '), "mg loading dose")'];
      } else if (p.route === 'bolus') {
        const tau = need(p.tau, 'the interval', 0.1);
        const c0 = dose / vd, acc = 1 / (1 - Math.exp(-kv * tau));
        const cmax = c0 * acc, cmin = cmax * Math.exp(-kv * tau);
        xmax = tau * 4;
        for (let i = 0; i <= 240; i++) {
          const t = xmax * i / 240, n = Math.floor(t / tau), rem = t - n * tau;
          pts.push({ x: t, y: c0 * (1 - Math.exp(-kv * (n + 1) * tau)) / (1 - Math.exp(-kv * tau)) * Math.exp(-kv * rem) });
        }
        tiles = stat(num(cmax, 2) + ' mg/L', 'steady-state peak') + stat(num(cmin, 2) + ' mg/L', 'steady-state trough') +
          stat(num(c0, 2) + ' mg/L', 'after the first dose') + stat(num(acc, 2) + '×', 'accumulation factor') +
          stat(num(th, 2) + ' h', 'half-life') + stat(num(dose * 24 / tau / cl, 1), 'AUC₂₄ (mg·h/L)');
        eqs = tex('C_{max,ss} = \\frac{D/V_d}{1 - e^{-k\\tau}} = \\frac{' + tnum(c0, 2) + '}{1 - e^{-' + tnum(kv, 4) + ' \\times ' + tnum(tau, 1) + '}} = ' + tnum(cmax, 2));
        rows = [['First dose peak', num(c0, 3) + ' mg/L'], ['Accumulation factor', num(acc, 3)],
          ['Steady-state peak', num(cmax, 3) + ' mg/L'], ['Steady-state trough', num(cmin, 3) + ' mg/L'],
          ['Half-life', num(th, 3) + ' h'], ['Time to steady state (about 4 half-lives)', num(4 * th, 1) + ' h'],
          ['Average steady state', num(dose / (cl * tau), 3) + ' mg/L']];
        pyLines = ['peak, trough = rx.ss_bolus(dose=' + pyf(dose) + ', vd=' + pyf(vd) + ', k=' + pyf(kv) + ', tau=' + pyf(need(p.tau, 'tau', 0.1)) + ')',
          'print(round(peak, 2), round(trough, 2), "mg/L")',
          'print("accumulation", round(rx.accumulation(' + pyf(kv) + ', ' + pyf(need(p.tau, 'tau', 0.1)) + '), 2))'];
      } else if (p.route === 'inf') {
        const tau = need(p.tau, 'the interval', 0.1), tinf = need(p.tinf, 'the infusion time', 0.01);
        if (!(tinf < tau)) throw new Error('The infusion time must be shorter than the interval.');
        const r = dose / tinf;
        const cmax = r / (kv * vd) * (1 - Math.exp(-kv * tinf)) / (1 - Math.exp(-kv * tau));
        const cmin = cmax * Math.exp(-kv * (tau - tinf));
        const auc24 = (tinf * (cmin + cmax) / 2 + (cmax - cmin) / kv) * 24 / tau;
        xmax = tau * 3;
        for (let i = 0; i <= 240; i++) {
          const t = xmax * i / 240, n = Math.floor(t / tau), rem = t - n * tau;
          const base = cmin + (cmax - cmin) * 0;            // steady-state shape, repeated
          pts.push({ x: t, y: rem <= tinf ? cmin + (cmax - cmin) * (1 - Math.exp(-kv * rem)) / (1 - Math.exp(-kv * tinf)) : cmax * Math.exp(-kv * (rem - tinf)) });
        }
        tiles = stat(num(cmax, 2) + ' mg/L', 'steady-state peak') + stat(num(cmin, 2) + ' mg/L', 'steady-state trough') +
          stat(num(auc24, 1), 'AUC₂₄ (mg·h/L)') + stat(num(th, 2) + ' h', 'half-life') +
          stat(num(cl, 3) + ' L/h', 'clearance') + stat(num(dose * 24 / tau, 0) + ' mg', 'daily dose');
        eqs = tex('C_{max,ss} = \\frac{' + tnum(r, 1) + '/(' + tnum(kv, 4) + ' \\times ' + tnum(vd, 1) + ')(1 - e^{-' + tnum(kv * tinf, 3) + '})}{1 - e^{-' + tnum(kv * tau, 3) + '}} = ' + tnum(cmax, 2));
        rows = [['Dose', num(dose, 2) + ' mg over ' + num(tinf, 2) + ' h every ' + num(tau, 2) + ' h'],
          ['Daily dose', num(dose * 24 / tau, 2) + ' mg'], ['Steady-state peak', num(cmax, 3) + ' mg/L'],
          ['Steady-state trough', num(cmin, 3) + ' mg/L'], ['AUC over 24 h (trapezoidal)', num(auc24, 2) + ' mg·h/L'],
          ['AUC over 24 h (daily dose ÷ CL)', num(dose * 24 / tau / cl, 2) + ' mg·h/L'],
          ['Time to steady state', num(4 * th, 1) + ' h (about 4 half-lives)']];
        pyLines = ['peak, trough = rx.ss_infusion(dose=' + pyf(dose) + ', vd=' + pyf(vd) + ', k=' + pyf(kv) + ', tau=' + pyf(tau) + ', tinf=' + pyf(tinf) + ')',
          'print(round(peak, 2), round(trough, 2), "mg/L")',
          'print("AUC24", round(rx.auc24_from_levels(peak, trough, ' + pyf(kv) + ', ' + pyf(tinf) + ', ' + pyf(tau) + '), 1))'];
      } else {
        const ka = need(p.ka, 'the absorption rate', 0.01), f = need(p.f, 'the bioavailability', 0.01, 1);
        if (Math.abs(ka - kv) < 1e-9) throw new Error('The absorption rate and the elimination rate must differ.');
        const tmax = Math.log(ka / kv) / (ka - kv);
        const conc = (t) => f * dose * ka / (vd * (ka - kv)) * (Math.exp(-kv * t) - Math.exp(-ka * t));
        const cmax = conc(tmax);
        xmax = Math.max(tmax * 6, 4 * th);
        for (let i = 0; i <= 200; i++) { const t = xmax * i / 200; pts.push({ x: t, y: conc(t) }); }
        const auc = f * dose / cl;
        tiles = stat(num(cmax, 2) + ' mg/L', 'peak concentration') + stat(num(tmax, 2) + ' h', 'time of the peak') +
          stat(num(auc, 1), 'AUC (mg·h/L)') + stat(num(th, 2) + ' h', 'half-life') +
          stat(num(ka, 2) + ' /h', 'absorption rate') + stat(num(f, 2), 'bioavailability');
        eqs = tex('t_{max} = \\frac{\\ln(' + tnum(ka, 2) + '/' + tnum(kv, 4) + ')}{' + tnum(ka, 2) + ' - ' + tnum(kv, 4) + '} = ' + tnum(tmax, 2) + '\\text{ h}');
        rows = [['Dose', num(dose, 2) + ' mg, F = ' + num(f, 3)], ['Peak', num(cmax, 3) + ' mg/L at ' + num(tmax, 3) + ' h'],
          ['AUC to infinity', num(auc, 2) + ' mg·h/L'], ['Half-life', num(th, 3) + ' h'],
          ['Absorption half-life', num(Math.LN2 / ka, 3) + ' h'], ['Clearance (apparent, CL/F)', num(cl / f, 3) + ' L/h']];
        pyLines = ['tmax = rx.oral_tmax(ka=' + pyf(ka) + ', k=' + pyf(kv) + ')',
          'cmax = rx.oral_cmax(dose=' + pyf(dose) + ', vd=' + pyf(vd) + ', ka=' + pyf(ka) + ', k=' + pyf(kv) + ', f=' + pyf(f) + ')',
          'print(round(tmax, 2), "h;", round(cmax, 2), "mg/L")'];
      }
      const top = Math.max.apply(null, pts.map((q) => q.y));
      const c = chart({ W: W, label: 'Concentration against time', x: { min: 0, max: xmax, ticks: ticksFor(0, xmax, W), title: 'Hours' },
        y: { ticks: yTicks(0, top * 1.08, W), fmt: (v) => num(v, top < 10 ? 1 : 0), title: 'Concentration (mg/L)' },
        series: [{ name: 'Concentration', cls: 's1', pts: pts }] });
      return {
        html: '<div class="stats">' + tiles + '</div><div class="sim-eq">' + eqs + '</div>' + c + table(['Parameter', 'Value'], rows),
        python: ['import pharmacy as rx', ''].concat(pyLines).join('\n'),
      };
    },
  };

  // =====================================================================================================================
  // 7. trial and test statistics
  // =====================================================================================================================
  const STATS = {
    name: 'stats', title: 'Trial and test statistics',
    summary: 'What a two-by-two table says: relative and absolute risk, the number needed to treat, the odds ratio with confidence intervals, and a diagnostic test\'s operating characteristics.',
    defaults: { mode: 'trial', a: 18, b: 94, c: 31, d: 79, prev: '' },
    fields: ['mode', 'a', 'b', 'c', 'd', 'prev'],
    numeric: ['a', 'b', 'c', 'd', 'prev'],
    form: '<div class="sim-row">' + sel('mode', 'The table is', [['trial', 'a trial or cohort (events and non-events)'], ['test', 'a diagnostic test against a reference standard']]) + '</div>' +
      '<div class="sim-row" id="t-grp-trial">' + nfld('a', 'Treated with the event', 'step="1" min="0"') + nfld('b', 'Treated without it', 'step="1" min="0"') +
      nfld('c', 'Control with the event', 'step="1" min="0"') + nfld('d', 'Control without it', 'step="1" min="0"') + '</div>' +
      '<div class="sim-row" id="t-grp-test">' + nfld('prev', 'Pre-test probability (%)', 'step="any" min="0" max="100"', 'optional: applies the likelihood ratios') + '</div>',
    help: ['## From a two-by-two table',
      '',
      'With $a$ events among $a+b$ treated and $c$ among $c+d$ controls,',
      '',
      '$$\\mathrm{RR} = \\frac{a/(a+b)}{c/(c+d)}, \\qquad \\mathrm{ARR} = \\frac{c}{c+d} - \\frac{a}{a+b}, \\qquad \\mathrm{NNT} = \\frac{1}{|\\mathrm{ARR}|},$$',
      '',
      'and the odds ratio is $ad/bc$. The number needed to treat is rounded up to a whole patient and always quoted with the trial\'s length: 25 over three years is not 25 over three months. A relative risk reduction sounds larger than the same result stated absolutely, which is why both belong in any honest summary.',
      '',
      'Confidence intervals here use the log method with $z = 1.96$, so an interval that crosses 1 means the result is compatible with no effect at this sample size.',
      '',
      '## A diagnostic test',
      '',
      'Sensitivity and specificity belong to the test; predictive values depend on how common the disease is. Likelihood ratios let you move from a pre-test probability to a post-test one:',
      '',
      '$$\\text{post-test odds} = \\text{pre-test odds} \\times \\mathrm{LR}.$$',
      '',
      'A positive likelihood ratio above 10, or a negative one below 0.1, usually changes what you would do; one near 1 does not.'].join('\n'),
    after(p) {
      ['trial', 'test'].forEach((g) => { const el = $('#t-grp-' + g); if (el) el.hidden = (g === 'test') !== (p.mode === 'test'); });
      const lab = p.mode === 'test' ? ['True positives', 'False positives', 'False negatives', 'True negatives'] : ['Treated with the event', 'Treated without it', 'Control with the event', 'Control without it'];
      ['a', 'b', 'c', 'd'].forEach((id, i) => { const el = $('#t-' + id); if (el && el.parentNode) { const s = el.parentNode.querySelector('span'); if (s) s.textContent = lab[i]; } });
    },
    compute(p, W) {
      const A = need(p.a, 'the first cell', 0), B = need(p.b, 'the second cell', 0), C = need(p.c, 'the third cell', 0), D = need(p.d, 'the fourth cell', 0);
      if (p.mode === 'test') {
        if (!(A + C > 0 && B + D > 0 && A + B > 0 && C + D > 0)) throw new Error('Every row and column of the table needs at least one patient.');
        const sens = A / (A + C), spec = D / (D + B), ppv = A / (A + B), npv = D / (D + C);
        const lrp = spec < 1 ? sens / (1 - spec) : Infinity, lrn = spec > 0 ? (1 - sens) / spec : Infinity;
        const acc = (A + D) / (A + B + C + D), prevT = (A + C) / (A + B + C + D);
        const pre = opt(p.prev, null);
        let tiles = stat(num(100 * sens, 1) + '%', 'sensitivity') + stat(num(100 * spec, 1) + '%', 'specificity') +
          stat(num(100 * ppv, 1) + '%', 'positive predictive value') + stat(num(100 * npv, 1) + '%', 'negative predictive value') +
          stat(isFinite(lrp) ? num(lrp, 2) : '∞', 'likelihood ratio, positive') + stat(num(lrn, 3), 'likelihood ratio, negative') +
          stat(num(100 * acc, 1) + '%', 'accuracy') + stat(num(100 * prevT, 1) + '%', 'prevalence in this sample');
        const rows = [['Sensitivity', num(A, 0) + ' / ' + num(A + C, 0) + ' = ' + num(100 * sens, 2) + '%'],
          ['Specificity', num(D, 0) + ' / ' + num(D + B, 0) + ' = ' + num(100 * spec, 2) + '%'],
          ['Positive predictive value', num(A, 0) + ' / ' + num(A + B, 0) + ' = ' + num(100 * ppv, 2) + '%'],
          ['Negative predictive value', num(D, 0) + ' / ' + num(D + C, 0) + ' = ' + num(100 * npv, 2) + '%'],
          ['Likelihood ratios', (isFinite(lrp) ? num(lrp, 3) : 'infinite') + ' positive, ' + num(lrn, 4) + ' negative']];
        if (pre != null && pre > 0 && pre < 100) {
          const o = pre / (100 - pre);
          const post1 = o * lrp / (1 + o * lrp), post0 = o * lrn / (1 + o * lrn);
          rows.push(['From a ' + num(pre, 1) + '% pre-test probability', 'a positive result gives ' + num(100 * post1, 1) + '%, a negative result ' + num(100 * post0, 1) + '%']);
        }
        return {
          html: '<div class="stats">' + tiles + '</div><div class="sim-eq">' +
            tex('\\text{sensitivity} = \\frac{' + tnum(A, 0) + '}{' + tnum(A + C, 0) + '} = ' + tnum(100 * sens, 1) + '\\%') +
            tex('\\mathrm{LR}^{+} = \\frac{' + tnum(sens, 3) + '}{1 - ' + tnum(spec, 3) + '} = ' + (isFinite(lrp) ? tnum(lrp, 2) : '\\infty')) + '</div>' +
            table(['Measure', 'Value'], rows),
          python: ['import pharmacy as rx', '',
            'd = rx.Diagnostic(tp=' + pyf(A) + ', fp=' + pyf(B) + ', fn=' + pyf(C) + ', tn=' + pyf(D) + ')',
            'print(round(d.sensitivity, 4), round(d.specificity, 4), round(d.ppv, 4), round(d.npv, 4))',
            'print("LR+", round(d.lr_pos, 3), "LR-", round(d.lr_neg, 3))'].join('\n'),
        };
      }
      if (!(A > 0 && B > 0 && C > 0 && D > 0)) throw new Error('Every cell needs at least one patient for the confidence intervals; enter all four.');
      const rt = A / (A + B), rc = C / (C + D);
      const rr = rt / rc, arr = rc - rt, rrr = arr / rc, or = (A * D) / (B * C);
      const nntV = arr !== 0 ? 1 / Math.abs(arr) : Infinity;
      const seRR = Math.sqrt(1 / A - 1 / (A + B) + 1 / C - 1 / (C + D));
      const seOR = Math.sqrt(1 / A + 1 / B + 1 / C + 1 / D);
      const rrLo = rr * Math.exp(-1.96 * seRR), rrHi = rr * Math.exp(1.96 * seRR);
      const orLo = or * Math.exp(-1.96 * seOR), orHi = or * Math.exp(1.96 * seOR);
      const n = A + B + C + D;
      const chi2 = n * Math.pow(A * D - B * C, 2) / ((A + B) * (C + D) * (A + C) * (B + D));
      const pv = erfc(Math.sqrt(chi2 / 2));
      const benefit = arr > 0;
      const tiles = stat(num(100 * rt, 1) + '%', 'risk with treatment') + stat(num(100 * rc, 1) + '%', 'risk in the control group') +
        stat(num(rr, 3), 'relative risk') + stat(num(100 * Math.abs(arr), 2) + '%', 'absolute risk ' + (benefit ? 'reduction' : 'increase')) +
        stat(isFinite(nntV) ? num(Math.ceil(nntV - 1e-9), 0) : '∞', benefit ? 'number needed to treat' : 'number needed to harm') +
        stat(num(or, 3), 'odds ratio') + stat(num(100 * Math.abs(rrr), 1) + '%', 'relative risk ' + (benefit ? 'reduction' : 'increase')) +
        stat(pv < 0.001 ? '<0.001' : num(pv, 3), 'p (chi-square, 1 df)');
      const rows = [['Risk with treatment', num(A, 0) + ' / ' + num(A + B, 0) + ' = ' + num(100 * rt, 2) + '%'],
        ['Risk in the control group', num(C, 0) + ' / ' + num(C + D, 0) + ' = ' + num(100 * rc, 2) + '%'],
        ['Relative risk', num(rr, 4) + ' (95% CI ' + num(rrLo, 3) + ' to ' + num(rrHi, 3) + ')'],
        ['Absolute risk difference', num(100 * Math.abs(arr), 3) + '% ' + (benefit ? 'lower' : 'higher') + ' with treatment'],
        ['Relative risk ' + (benefit ? 'reduction' : 'increase'), num(100 * Math.abs(rrr), 2) + '%'],
        ['Number needed to ' + (benefit ? 'treat' : 'harm'), !isFinite(nntV) ? 'no difference' : num(nntV, 2) + ', rounded up to ' + num(Math.ceil(nntV - 1e-9), 0) +
          (!benefit && Math.floor(nntV + 1e-9) !== Math.ceil(nntV - 1e-9) ? ' (or down to ' + num(Math.floor(nntV + 1e-9), 0) + ' by the more cautious convention for a harm)' : '')],
        ['Odds ratio', num(or, 4) + ' (95% CI ' + num(orLo, 3) + ' to ' + num(orHi, 3) + ')'],
        ['Chi-square (1 df)', num(chi2, 3) + ', p = ' + (pv < 0.0001 ? '<0.0001' : num(pv, 4))]];
      const bars = Vz.barChart({ W: W, label: 'Risk in each group', x: { title: '', rotate: false },
        y: { ticks: yTicks(0, Math.max(rt, rc) * 118, W), fmt: (v) => num(v, 0) + '%', title: 'Risk (%)' },
        bars: [{ name: 'Treated', v: 100 * rt, tip: num(100 * rt, 2) + '%' }, { name: 'Control', v: 100 * rc, tip: num(100 * rc, 2) + '%', hl: true }] });
      return {
        html: '<div class="stats">' + tiles + '</div><div class="sim-eq">' +
          tex('\\mathrm{RR} = \\frac{' + tnum(A, 0) + '/' + tnum(A + B, 0) + '}{' + tnum(C, 0) + '/' + tnum(C + D, 0) + '} = ' + tnum(rr, 3)) +
          tex('\\mathrm{' + (benefit ? 'NNT' : 'NNH') + '} = \\frac{1}{|' + tnum(rc, 4) + ' - ' + tnum(rt, 4) + '|} = ' + (isFinite(nntV) ? tnum(nntV, 1) : '\\infty')) + '</div>' + bars +
          table(['Measure', 'Value'], rows) +
          '<p class="sim-note">A number needed to treat means nothing without the length of the trial and the outcome it counted: always quote both. A number needed to treat is rounded up. References differ on a number needed to harm: this page rounds it up as well, and the more cautious convention rounds it down so that the harm is not understated.</p>',
        python: ['import pharmacy as rx', '',
          't = rx.TwoByTwo(a=' + pyf(A) + ', b=' + pyf(B) + ', c=' + pyf(C) + ', d=' + pyf(D) + ')',
          'print("RR", round(t.rr, 4), t.rr_ci())',
          'print("ARR", round(t.arr, 4), "NNT", rx.nnt(t.arr))',
          'print("OR", round(t.odds_ratio, 4), t.or_ci())'].join('\n'),
      };
    },
  };

  // the complementary error function, for the chi-square p value (Abramowitz and Stegun 7.1.26 form used by Python's math.erfc)
  function erfc(x) {
    const z = Math.abs(x), t = 1 / (1 + z / 2);
    const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 +
      t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
    return x >= 0 ? r : 2 - r;
  }

  const TOOLS = { dose: DOSE, conc: CONC, infuse: INFUSE, elec: ELEC, kidney: KIDNEY, pk: PK, stats: STATS };
  const CARDS = [
    ['#tools-dose', 'Doses and quantities', 'A dose by weight or body surface area, the volume or units it comes to, and the quantity to dispense.', 'mg, mL and days'],
    ['#tools-conc', 'Concentration, dilution and alligation', 'One strength written every way, dilutions by C₁V₁ = C₂V₂, and mixing two strengths to a third.', 'Percent, ratio, mg/mL'],
    ['#tools-infuse', 'Infusion and intravenous rates', 'Pump rates for weight-based doses, the dose a rate delivers, drip rates and how long a bag lasts.', 'mL/h and drops/min'],
    ['#tools-elec', 'Electrolytes and isotonicity', 'Milliequivalents, millimoles and milliosmoles, and the sodium chloride an isotonic preparation needs.', 'mEq, mOsm, E values'],
    ['#tools-kidney', 'Kidney function and body size', 'Creatinine clearance and eGFR, with ideal and adjusted body weight, body surface area and dose adjustment.', 'Cockcroft-Gault, CKD-EPI'],
    ['#tools-pk', 'Pharmacokinetics', 'Bolus, infusion and oral concentrations, steady state and accumulation, and the parameters two levels give.', 'One compartment'],
    ['#tools-stats', 'Trial and test statistics', 'Relative and absolute risk, the number needed to treat, odds ratios, and a diagnostic test\'s operating characteristics.', 'NNT, LR, 95% CI'],
  ];
  App.route(/^tools(?:-([a-z]+))?$/, (m) => {
    const t = m && m[1] ? TOOLS[m[1]] : null;
    if (t) { page(t); return; }
    App.mount('<div class="wrap"><div class="section"><span class="eyebrow">Pharmacy calculation tools</span><h1 class="lesson-title">Pharmacy calculation tools</h1>' +
      '<p class="lesson-summary">Calculators that show their work: every result comes with its formula and numbers, a table and, where it helps, a chart, and Python code that reproduces it with the site\'s pharmacy module. Use them to check your own work and to build intuition, not in place of it: on the NAPLEX you work with the on-screen calculator and type the answer yourself, and a real dose is set by a prescriber and checked by a pharmacist against the product and the patient in front of them.</p></div>' +
      '<div class="lab-grid">' + CARDS.map((c) => '<a class="lab-card" href="' + c[0] + '"><span class="lab-card-t">' + esc(c[1]) + '</span><span class="lab-card-d">' + esc(c[2]) + '</span><span class="lab-card-m">' + esc(c[3]) + '</span></a>').join('') + '</div>' +
      '<p class="sim-note">The tools run in your browser and remember your last inputs on this device only.</p></div>');
  }, 'tools');

  App.Tools = { TOOLS, erfc };
})();
