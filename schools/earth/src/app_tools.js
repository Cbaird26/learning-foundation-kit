/* Earth and Climate Science Learning Foundation — the Earth and climate tools (#tools and #tools-NAME): calculators and
   explorers that show their work. Every value is computed here with the same formulas as the site's Python module (earth),
   through earthlib.js, and "Copy as Python" gives code that reproduces it (tests/tools_test.py compares the two). Only the
   learner's inputs are stored, in this browser. */
(function () {
  'use strict';
  const App = window.ToEApp;
  const { esc, $ } = App;
  const Vz = App.Viz, E = window.ToEEarth, Dw = window.ToEDraw;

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
  const stat = (n, t) => '<div class="stat"><div class="n' + (/[A-Za-z]{5}/.test(String(n).replace(/<[^>]*>/g, '')) ? ' n-word' : '') + '">' + n + '</div><div class="t">' + t + '</div></div>';
  const stats = (tiles) => '<div class="stats sim-stats n' + Math.min(8, tiles.length) + '">' + tiles.join('') + '</div>';
  const tex = (s) => App.mdi('$' + s + '$');
  const note = (s) => '<p class="sim-note">' + s + '</p>';
  const tf = (v) => String(+Number(v).toPrecision(10));          // a tick label without the noise of binary fractions (0.15000000000000002)
  const ticksFor = (lo, hi, W, k) => Vz.niceTicks(lo, hi, W < 600 ? 4 : (k || 6)).filter((v) => v >= lo - 1e-9 && v <= hi + 1e-9).map((v) => ({ v: v, label: tf(v) }));
  const yTicks = (lo, hi, W) => { if (!(hi > lo)) { hi = lo + 1; lo -= 1; } return Vz.niceTicks(lo, hi, W < 600 ? 4 : 5); };
  // ---------- stored inputs ----------
  const KEY = 'earthlf-tools-v1';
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
  const sel = (id, label, opts, help) => '<label class="sim-f' + (opts.some((o) => String(o[1]).length > 15) ? ' sim-long' : '') + '"><span>' + label + '</span><select id="t-' + id + '">' + opts.map((o) => '<option value="' + esc(o[0]) + '">' + esc(o[1]) + '</option>').join('') + '</select>' + (help ? '<small>' + help + '</small>' : '') + '</label>';
  const row = (...parts) => '<div class="sim-row">' + parts.join('') + '</div>';
  const when = (field, values, ...parts) => '<div data-when="' + field + '=' + values + '">' + parts.join('') + '</div>';

  let live = 0;          // which tool page is on screen: a timer or resize handler left over from an earlier page must not draw into this one
  function page(o) {
    // o: { name, title, summary, form, help, defaults, fields: [ids], numeric: [ids], compute(p, W) -> { html, python }, after(p) }
    const me = ++live;
    let p = Object.assign({}, o.defaults, loadAll()[o.name] || {});
    App.mount('<div class="wrap"><div class="section"><span class="eyebrow"><a href="#tools">Earth and climate tools</a></span><h1 class="lesson-title">' + esc(o.title) + '</h1>' +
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
    // a field wrapped by when('mode', 'a b', ...) shows only while that choice is made
    const showFields = () => App.$$('[data-when]').forEach((el) => { const w = el.dataset.when.split('='); el.hidden = w[1].split(' ').indexOf(String(p[w[0]])) < 0; });
    const render = () => {
      if (me !== live || !$('#t-out')) return;
      p = read(); saveOne(o.name, p); showFields();
      let r;
      try { r = o.compute(p, Vz.chartWidth($('#t-out'))); } catch (e) { r = { html: '<p class="sim-note sim-err">' + esc(e.message || String(e)) + '</p>', python: null }; }
      $('#t-out').innerHTML = r.html + (r.python ? '<div class="row sim-tools"><span class="spacer"></span><button type="button" class="btn btn-sm" id="t-copy">Copy as Python</button><button type="button" class="btn btn-sm" id="t-pad">Open in Python</button></div>' : '');
      Vz.wireTips($('#t-out'));
      const on = (id, f) => { const el = $('#t-out').querySelector(id); if (el) el.addEventListener('click', f); };      // the tutor panel has a #t-copy of its own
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

  // ---------- pictures: frames laid out like those of toolkit/drawfmt.py ----------
  const r2 = (v) => Math.round(v * 100) / 100;
  // a graph with equal or unequal scales; returns the frame and a function that places a point
  function axes(o) {
    const fs = 10.6, s = { k: 'axes', x: o.x, y: o.y, w: o.w, h: o.h, gx: [], gy: [], tx: [] };
    const X = (v) => o.x + (v - o.x0) / (o.x1 - o.x0) * o.w, Y = (v) => o.y + o.h - (v - o.y0) / (o.y1 - o.y0) * o.h;
    const tick = (lo, hi, k) => { const a = Math.min(lo, hi), b = Math.max(lo, hi); return Vz.niceTicks(a, b, k).filter((v) => v >= a - 1e-9 && v <= b + 1e-9); };
    tick(o.x0, o.x1, o.nx || 5).forEach((v) => { s.gx.push(r2(X(v))); s.tx.push([tf(v).replace('-', MINUS), r2(X(v)), o.y + o.h + 10, 'middle', fs, 0]); });
    tick(o.y0, o.y1, o.ny || 5).forEach((v) => { s.gy.push(r2(Y(v))); s.tx.push([tf(v).replace('-', MINUS), o.x - 5, r2(Y(v)), 'end', fs, 0]); });
    s.tx.push([o.xl, o.x + o.w / 2, o.y + o.h + 24, 'middle', fs, 0], [o.yl, o.x - 38, o.y + o.h / 2, 'middle', fs, -90]);
    return { shape: s, X: X, Y: Y, at: (x, y) => [r2(X(x)), r2(Y(y))] };
  }
  const fig = (w, h, title, shapes, scale) => '<div class="sim-draw">' + Dw.figure({ w: w, h: h, title: title, scale: scale, shapes: shapes }) + '</div>';
  const T = (x, y, text, o) => Object.assign({ k: 'text', x: r2(x), y: r2(y), text: text, size: 11 }, o || {});
  const NET = { k: 'net', cx: 160, cy: 160, r: 138, kind: 'area' };
  NET.tx = [['N', 160, 14, 'middle', 11, 0], ['S', 160, 307, 'middle', 11, 0], ['E', 305, 160, 'middle', 11, 0], ['W', 14, 160, 'middle', 11, 0]];
  const onNet = (trend, plunge) => { const c = E.rad((90 - plunge) / 2), r = NET.r * Math.SQRT2 * Math.sin(c); return [r2(NET.cx + r * Math.sin(E.rad(trend))), r2(NET.cy - r * Math.cos(E.rad(trend)))]; };
  function greatCircle(strike, dip) {
    const pts = [];
    if (dip >= 89.99) return [onNet(strike, 0), onNet(E.mod(strike + 180, 360), 0)];
    for (let i = 0; i <= 60; i++) { const a = i * 3, pl = E.apparentDip(dip, a); pts.push(onNet(E.mod(strike + a, 360), Math.max(0, pl))); }
    return pts;
  }
  // the world, centered on a longitude
  function worldFrame(lon0) {
    const s = { k: 'map', x: 6, y: 6, w: 388, h: 176, x0: lon0 - 180, x1: lon0 + 180, y0: -80, y1: 83, land: true, plates: true, gx: [], gy: [], tx: [] };
    const X = (lo) => s.x + (E.mod(lo - s.x0, 360)) / 360 * s.w, Y = (la) => s.y + (s.y1 - la) / (s.y1 - s.y0) * s.h;
    return { shape: s, at: (la, lo) => [r2(X(lo)), r2(Y(la))] };
  }
  // "a b c" on each line, any separators
  function rowsOf(text, what, k, min) {
    const out = [];
    String(text || '').split('\n').forEach((line) => {
      const t = line.trim(); if (!t) return;
      const v = t.split(/[\s,;/]+/).filter(Boolean).map(Number);
      if (v.length !== k || v.some((x) => !isFinite(x))) throw new Error('In ' + what + ', write ' + k + ' numbers on each line (found "' + t + '").');
      out.push(v);
    });
    if (out.length < min) throw new Error('Enter at least ' + min + ' line' + (min > 1 ? 's' : '') + ' for ' + what + '.');
    return out;
  }
  const deg3 = (v) => String(Math.round(E.mod(v, 360)) % 360).padStart(3, '0');
  const COMPASS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
  const toward = (az) => COMPASS[Math.round(E.mod(az, 360) / 45) % 8];

  // =====================================================================================================================
  // 1. geologic time
  // =====================================================================================================================
  const EVENTS = [[4567, 'The solar system forms'], [4400, 'Oldest dated mineral grains (zircons, Western Australia)'], [4030, 'Oldest dated rocks (Canada)'], [2400, 'Oxygen begins to build up in the air (about)'], [538.8, 'The Cambrian begins; animals leave many hard parts soon after'],
    [470, 'First land plants (about)'], [365, 'First four-legged animals (about)'], [251.9, 'The largest known extinction ends the Permian'], [233, 'First dinosaurs (about)'], [66.0, 'An asteroid strikes and the Cretaceous ends'], [34, 'Large ice sheets form on Antarctica (about)'], [0.3, 'Homo sapiens (about)'], [0.021, 'The last ice age is at its coldest (about)'], [0.0117, 'The Holocene begins']];
  const PERIODS = [['Cambrian', 'Cm', 538.8, 486.85, 'pink'], ['Ordovician', 'O', 486.85, 443.1, 'green'], ['Silurian', 'S', 443.1, 419.62, 'purple'], ['Devonian', 'D', 419.62, 358.86, 'orange'], ['Carboniferous', 'C', 358.86, 298.9, 'gray'], ['Permian', 'P', 298.9, 251.902, 'pink'],
    ['Triassic', 'Tr', 251.902, 201.4, 'purple'], ['Jurassic', 'J', 201.4, 143.1, 'blue'], ['Cretaceous', 'K', 143.1, 66, 'green'], ['Paleogene', 'Pg', 66, 23.04, 'orange'], ['Neogene', 'N', 23.04, 2.58, 'yellow'], ['Quaternary', '', 2.58, 0, 'gray']];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function inOneYear(ma) {
    const sec = (1 - ma / 4567) * 365 * 86400, d = new Date(Date.UTC(2001, 0, 1) + Math.min(sec, 365 * 86400 - 1) * 1000), two = (v) => String(v).padStart(2, '0');
    return MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate() + (ma < 60 ? ', ' + two(d.getUTCHours()) + ':' + two(d.getUTCMinutes()) + (ma < 0.5 ? ':' + two(d.getUTCSeconds()) : '') : '');
  }
  const ageText = (ma) => (ma >= 1000 ? num(ma / 1000, 3).replace(/0+$/, '').replace(/\.$/, '') + ' billion' : ma >= 1 ? num(ma, ma < 100 ? 1 : 0).replace(/\.0$/, '') + ' million' : num(ma * 1e6, 0)) + ' years ago';
  const TIME = {
    name: 'time', title: 'Geologic time',
    summary: 'Name the eon, era, period and epoch of any age, see where it falls on the time scale, and see what day it would be if Earth\'s whole history were one year.',
    defaults: { age: 68, unit: 'Ma' }, fields: ['age', 'unit'], numeric: ['age'],
    form: row(nfld('age', 'Age', 'min="0"'), sel('unit', 'Unit', [['Ga', 'billion years ago (Ga)'], ['Ma', 'million years ago (Ma)'], ['ka', 'thousand years ago (ka)']])),
    help: ['## Names for time', '',
      'The names come from the International Chronostratigraphic Chart, version 2026/06. Boundaries are ages of real layers of rock, dated and redated, so they move a little with new measurements: older books print 145.0 million years for the base of the Cretaceous, where the chart now has 143.1.', '',
      'An **age** is a point in time and is written in ka, Ma or Ga: thousand, million or billion years ago. A length of time is written in words: the Cretaceous began 143.1 Ma and lasted 77 million years.', '',
      '**One year.** Dividing an age by the 4,567 million years since the solar system formed, and counting back from midnight on December 31, gives the calendar date. On that calendar one day is 12.5 million years and one second is 145 years.'].join('\n'),
    compute(p) {
      const a = need(p.age, 'the age', 0), ma = p.unit === 'Ga' ? a * 1000 : p.unit === 'ka' ? a / 1000 : a;
      if (ma > 4567) throw new Error('The solar system is 4,567 million years old. Enter a smaller age.');
      const w = E.whenParts(ma), X = (v) => 10 + (538.8 - v) / 538.8 * 380, shapes = [];
      PERIODS.forEach((q) => { const x0 = X(q[2]), x1 = X(q[3]); shapes.push({ k: 'rect', x: r2(x0), y: 34, w: r2(x1 - x0), h: 34, fill: q[4] }); if (x1 - x0 > 11) shapes.push(T((x0 + x1) / 2, 51, q[1], { anchor: 'middle' })); });
      [[538.8, '538.8'], [400, '400'], [300, '300'], [200, '200'], [100, '100'], [0, '0']].forEach((t) => shapes.push(T(X(t[0]), 82, t[1], { anchor: t[0] > 500 ? 'start' : t[0] ? 'middle' : 'end', size: 10 })));
      if (ma <= 538.8) shapes.push({ k: 'arrow', x1: r2(X(ma)), y1: 10, x2: r2(X(ma)), y2: 33, weight: 3, tone: 'red' });
      const at = { a: ma, t: '<b>Your age: ' + esc(ageText(ma)) + '</b>' }, list = EVENTS.map((e) => ({ a: e[0], t: esc(e[1]) })).concat([at]).sort((x, y) => y.a - x.a);
      return {
        html: stats([stat(esc(w.epoch || w.period || w.eon), w.epoch ? 'epoch' : w.period ? 'period' : 'eon'), stat(esc(w.era || w.eon), w.era ? 'era' : 'eon'), stat(inOneYear(ma), 'if Earth\'s history were one year'), stat(num(100 * (1 - ma / 4567), ma < 5 ? 3 : 1) + '%', 'of Earth\'s history had passed')]) +
          '<p class="sim-big">' + esc(ageText(ma)) + ': ' + esc(E.when(ma)) + '</p>' +
          fig(400, 92, 'The periods of the last 539 million years, to scale (ages in millions of years)', shapes) + (ma > 538.8 ? note('This age is older than the strip: seven eighths of Earth\'s history came before the Cambrian.') : '') +
          table(['Event', 'Age', 'On the one-year calendar'], list.map((e) => [e.t, ageText(e.a), inOneYear(e.a)])),
        python: ['import earth', '', 'age = ' + pyf(ma) + '                      # million years ago', 'print(earth.when(age))', 'day = 365 * (1 - age / 4567)', 'print(f"day {day:.4f} of a 365-day year")'].join('\n'),
      };
    },
  };

  // =====================================================================================================================
  // 2. dating rocks
  // =====================================================================================================================
  const SYSTEMS = [['Rb87', 'Rubidium–strontium'], ['Sm147', 'Samarium–neodymium'], ['Lu176', 'Lutetium–hafnium'], ['Re187', 'Rhenium–osmium']];
  const RATIO = { Rb87: ['⁸⁷Rb/⁸⁶Sr', '⁸⁷Sr/⁸⁶Sr'], Sm147: ['¹⁴⁷Sm/¹⁴⁴Nd', '¹⁴³Nd/¹⁴⁴Nd'], Lu176: ['¹⁷⁶Lu/¹⁷⁷Hf', '¹⁷⁶Hf/¹⁷⁷Hf'], Re187: ['¹⁸⁷Re/¹⁸⁸Os', '¹⁸⁷Os/¹⁸⁸Os'] };
  const DATING = {
    name: 'dating', title: 'Dating rocks',
    summary: 'An isochron with its age and initial ratio, uranium–lead ages against the concordia curve, radiocarbon ages, and simple decay.',
    defaults: { mode: 'iso', sys: 'Rb87', pairs: '0.52 0.70915\n1.10 0.71492\n1.86 0.72251\n2.75 0.73136\n3.60 0.73985\n4.42 0.74800', r68: 0.4570, r75: 11.24, f14: 0.312, half: 1250, left: 40 },
    fields: ['mode', 'sys', 'pairs', 'r68', 'r75', 'f14', 'half', 'left'], numeric: ['r68', 'r75', 'f14', 'half', 'left'],
    form: row(sel('mode', 'Method', [['iso', 'Isochron'], ['upb', 'Uranium–lead'], ['c14', 'Radiocarbon'], ['one', 'One decay, from the parent left']])) +
      when('mode', 'iso', row(sel('sys', 'Isotope system', SYSTEMS), area('pairs', 'Samples: parent ratio and daughter ratio, one sample on each line', 6, 'Both divided by the same stable isotope, as ⁸⁷Rb/⁸⁶Sr and ⁸⁷Sr/⁸⁶Sr'))) +
      when('mode', 'upb', row(nfld('r68', '²⁰⁶Pb/²³⁸U', 'min="0"', 'radiogenic lead only'), nfld('r75', '²⁰⁷Pb/²³⁵U', 'min="0"', 'radiogenic lead only'))) +
      when('mode', 'c14', row(nfld('f14', 'Fraction modern', 'min="0"', 'the share of modern carbon-14 left, corrected for fractionation'))) +
      when('mode', 'one', row(nfld('left', 'Parent left (%)', 'min="0"'), nfld('half', 'Half-life', 'min="0"', 'the age comes out in the same unit'))),
    help: ['## Isochrons', '', 'Minerals that crystallize together start with the same daughter ratio $(D/S)_0$ and different amounts of parent. After a time $t$ each has gained in proportion to its parent:', '',
      '$$\\frac{D}{S} = \\left(\\frac{D}{S}\\right)_0 + \\frac{P}{S}\\left(e^{\\lambda t} - 1\\right).$$', '',
      'So the samples lie on a line whose slope gives the age, $t = \\ln(1 + \\text{slope})/\\lambda$, and whose intercept is the initial ratio. The line means an age only if every sample formed at one time from one well-mixed source and has been closed since. Points that scatter by more than their errors are telling you that something in that sentence is false.', '',
      '## Uranium–lead', '', 'Uranium keeps two clocks. A closed crystal gives the same age by both and plots on the **concordia** curve. One that has lost lead, or that holds an old core, plots off it, and the two ages disagree.', '',
      '## Radiocarbon', '', 'By convention laboratories report $t = -8033\\,\\ln F$, in years before 1950, with a mean life known to be 3% too short. A calibration curve built from tree rings, corals and lake muds then turns that number into calendar years; the page does not calibrate.'].join('\n'),
    compute(p, W) {
      if (p.mode === 'iso') {
        const q = rowsOf(p.pairs, 'the samples', 2, 3), x = q.map((v) => v[0]), y = q.map((v) => v[1]), lam = E.DECAY[p.sys], f = E.isochron(x, y, lam);
        if (!(f.slope > -1)) throw new Error('This line falls too steeply to be an isochron.');
        const xm = Math.max.apply(null, x) * 1.08, lo = Math.min(f.initial, Math.min.apply(null, y)), hi = Math.max.apply(null, y), nm = RATIO[p.sys];
        const yt = Vz.niceTicks(lo, hi + (hi - lo) * 0.03, W < 600 ? 4 : 5), dec = Math.max(0, Math.min(6, Math.ceil(-Math.log10(yt[1] - yt[0])) + 1));
        return {
          html: stats([stat(num(f.age / 1e6, 1), 'million years, age'), stat('± ' + num(f.sAge / 1e6, 1), 'million years, one standard error'), stat(f.initial.toFixed(5), 'initial ' + nm[1]), stat(f.r2.toFixed(5), 'r² of the line')]) +
            (f.slope < 0 ? note('The slope is negative, so this line is not an isochron of any age. Check which column is the parent.') : '') +
            '<div class="sim-eq">' + tex('t = \\frac{\\ln(1 + ' + f.slope.toPrecision(5) + ')}{' + sigText(lam, 5).replace('×', '\\times').replace('^' + MINUS, '^{-').replace(/(\{-\d+)$/, '$1}') + '\\ \\text{per year}} = ' + num(f.age / 1e6, 1).replace(MINUS, '-') + '\\ \\text{million years}') + '</div>' +
            Vz.lineChart({ W: W, label: 'Isochron', legend: false, x: { min: 0, max: xm, ticks: ticksFor(0, xm, W), title: nm[0] }, y: { ticks: yt, fmt: (v) => v.toFixed(dec), title: nm[1] },
              series: [{ name: 'fit', cls: 's1', pts: [{ x: 0, y: f.initial }, { x: xm, y: f.initial + f.slope * xm }] }, { name: 'samples', cls: 's2', noLine: true, markers: true, pts: q.map((v, i) => ({ x: v[0], y: v[1], tip: 'Sample ' + (i + 1) + ': ' + v[0] + ', ' + v[1] })) }] }) +
            table(['Sample', nm[0], nm[1], 'Distance from the line'], q.map((v, i) => [String(i + 1), tf(v[0]), v[1].toFixed(5), sig(v[1] - f.initial - f.slope * v[0], 2)])),
          python: ['import earth', '', 'parent = ' + pyl(x), 'daughter = ' + pyl(y), "fit = earth.isochron(parent, daughter, earth.DECAY['" + p.sys + "'])", 'print(f"{fit[\'age\'] / 1e6:.1f} +/- {fit[\'s_age\'] / 1e6:.1f} million years")', 'print(f"initial ratio {fit[\'initial\']:.5f}")'].join('\n'),
        };
      }
      if (p.mode === 'upb') {
        const a = pos(p.r68, 'the 206Pb/238U ratio'), b = pos(p.r75, 'the 207Pb/235U ratio'), t1 = E.age206238(a), t2 = E.age207235(b), r76 = b / a / E.U238_U235;
        let t3 = null; try { t3 = E.age207206(r76); } catch (e) { /* no age between 0 and 4.6 billion years */ }
        const top = Math.min(4.6e9, Math.max(t1, t2, t3 || 0) * 1.25), curve = [], xm = Math.max(E.concordia(top)[0], b * 1.1);
        for (let k = 0; k <= 80; k++) { const t = top * k / 80, c = E.concordia(t); curve.push({ x: c[0], y: c[1] }); }
        const step = Vz.niceTicks(0, top / 1e6, 5)[1], marks = []; for (let t = step; t <= top / 1e6; t += step) { const c = E.concordia(t * 1e6); marks.push({ x: c[0], y: c[1], tip: num(t, 0) + ' million years' }); }
        const ym = Math.max(E.concordia(top)[1], a * 1.1), dis = 100 * (1 - t1 / (t3 || t2));
        return {
          html: stats([stat(num(t1 / 1e6, 1), 'million years by ²⁰⁶Pb/²³⁸U'), stat(num(t2 / 1e6, 1), 'million years by ²⁰⁷Pb/²³⁵U'), stat(t3 == null ? '–' : num(t3 / 1e6, 1), 'million years by ²⁰⁷Pb/²⁰⁶Pb'), stat(num(dis, 1) + '%', 'discordant')]) +
            note(Math.abs(dis) < 2 ? 'The clocks agree within 2%: the point lies on the curve, and the age is a good candidate for the time the crystal formed.' : dis > 0 ? 'The point lies below the curve. Lead loss does this, and so does a mixture with older crystal; several grains from one rock on one straight line tell the two apart.' : 'The point lies above the curve, which closed crystals do not do: uranium loss or an error in the measurement.') +
            Vz.lineChart({ W: W, label: 'Concordia diagram', legend: false, x: { min: 0, max: xm, ticks: ticksFor(0, xm, W), title: '²⁰⁷Pb/²³⁵U' }, y: { ticks: Vz.niceTicks(0, ym, W < 600 ? 4 : 5), fmt: (v) => tf(v), title: '²⁰⁶Pb/²³⁸U' },
              series: [{ name: 'concordia', cls: 's1', pts: curve }, { name: 'ages', cls: 's1', noLine: true, thin: true, markers: 'small', pts: marks }, { name: 'sample', cls: 's2', noLine: true, markers: true, pts: [{ x: b, y: a, tip: 'Your sample' }] }] }) + note('Dots on the curve are ' + num(step, 0) + ' million years apart.'),
          python: ['import earth', '', 'print(earth.age_206_238(' + pyf(a) + ') / 1e6, "million years, 206Pb/238U")', 'print(earth.age_207_235(' + pyf(b) + ') / 1e6, "million years, 207Pb/235U")', 'print(earth.age_207_206(' + pyf(b) + ' / ' + pyf(a) + ' / earth.U238_U235) / 1e6, "million years, 207Pb/206Pb")'].join('\n'),
        };
      }
      if (p.mode === 'c14') {
        const f = pos(p.f14, 'the fraction modern'); if (f > 2) throw new Error('A fraction modern is a share of the modern level, usually between 0 and 1.');
        const t = E.radiocarbonAge(f);
        return { html: stats([stat(num(t, 0), 'radiocarbon years before 1950'), stat(num(-Math.log(f) * 5700 / Math.LN2, 0), 'years with the measured half-life of 5,700')]) + '<div class="sim-eq">' + tex('t = -8033\\,\\ln(' + pyf(f) + ') = ' + num(t, 0).replace(MINUS, '-').replace(',', '{,}')) + '</div>' +
          note(f > 1 ? 'More carbon-14 than the 1950 standard: the sample grew after atmospheric bomb tests began.' : t > 50000 ? 'Close to the limit of the method, about 50,000 years: a trace of modern carbon would explain so little carbon-14 as well as great age does.' : 'A conventional age. Calibrate it with the current curve before comparing it with calendar dates; the difference can pass 2,000 years in the last ice age.'),
          python: ['import earth', '', 'print(round(earth.radiocarbon_age(' + pyf(f) + ')), "radiocarbon years before 1950")'].join('\n') };
      }
      const l = pos(p.left, 'the share of parent left'), h = pos(p.half, 'the half-life'); if (l > 100) throw new Error('No more than 100% of the parent can be left.');
      const lam = E.decayConstant(h), t = E.decayAge((100 - l) / l, lam), pts = []; for (let k = 0; k <= 60; k++) pts.push({ x: 5 * h * k / 60, y: 100 * E.fractionLeft(5 * h * k / 60, h) });
      return { html: stats([stat(sig(t, 4), 'age, in the unit of the half-life'), stat(num(t / h, 2), 'half-lives passed'), stat(sig((100 - l) / l, 3), 'daughter atoms for each parent')]) + '<div class="sim-eq">' + tex('t = \\frac{t_{1/2}}{\\ln 2}\\,\\ln\\frac{100}{' + pyf(l) + '}') + '</div>' +
        Vz.lineChart({ W: W, label: 'Decay curve', legend: false, x: { min: 0, max: 5 * h, ticks: [0, 1, 2, 3, 4, 5].map((k) => ({ v: k * h, label: String(+(k * h).toPrecision(4)) })), title: 'Time' }, y: { ticks: [0, 25, 50, 75, 100], fmt: (v) => v + '%', title: 'Parent left' }, series: [{ name: 'parent', cls: 's1', pts: pts }, { name: 'sample', cls: 's2', noLine: true, markers: true, pts: t <= 5 * h ? [{ x: t, y: l, tip: 'Your sample' }] : [] }] }),
        python: ['import earth', '', 'lam = earth.decay_constant(' + pyf(h) + ')', 'left = ' + pyf(l) + ' / 100', 'print(earth.decay_age((1 - left) / left, lam))'].join('\n') };
    },
  };

  // =====================================================================================================================
  // 3. stereonet
  // =====================================================================================================================
  const STEREO = {
    name: 'stereonet', title: 'Stereonet',
    summary: 'Plot planes and lines on a lower-hemisphere equal-area net, read their poles and the line where two planes meet, and find a fold axis from bedding readings.',
    defaults: { planes: '030 50\n120 70', lines: '', show: 'planes' }, fields: ['planes', 'lines', 'show'], numeric: [],
    form: row(area('planes', 'Planes: strike and dip, one on each line', 5, 'Right-hand rule: the plane dips to the right of its strike direction. 030 50 dips southeast.'), area('lines', 'Lines: trend and plunge (optional)', 3)) +
      row(sel('show', 'Draw planes as', [['planes', 'great circles'], ['poles', 'poles only, for many readings'], ['both', 'great circles and poles']])),
    help: ['## Reading the net', '', 'The net is the lower half of a sphere seen from above. A plane through its center cuts the sphere in a **great circle**; a line pierces it at a point. Steep planes plot near a straight line through the center, gentle ones hug the rim on the side they dip toward. A horizontal line plots on the rim and a vertical one at the center.', '',
      'A plane is also fixed by its **pole**, the line at right angles to it: trend = strike − 90°, plunge = 90° − dip. Many readings are easier to see as poles.', '',
      'Where two great circles cross is the line both planes contain. For the two limbs of a fold it is close to the **fold axis**. With many bedding readings the poles spread along one great circle, and the pole of that circle is the axis: the page finds it as the direction the poles share least.'].join('\n'),
    compute(p) {
      const pl = String(p.planes || '').trim() ? rowsOf(p.planes, 'the planes', 2, 1) : [], ln = String(p.lines || '').trim() ? rowsOf(p.lines, 'the lines', 2, 1) : [];
      if (!pl.length && !ln.length) throw new Error('Enter at least one plane or one line.');
      pl.forEach((v) => { if (v[0] < 0 || v[0] > 360 || v[1] < 0 || v[1] > 90) throw new Error('A strike runs from 0 to 360 and a dip from 0 to 90 (found ' + v.join(' ') + ').'); });
      ln.forEach((v) => { if (v[0] < 0 || v[0] > 360 || v[1] < 0 || v[1] > 90) throw new Error('A trend runs from 0 to 360 and a plunge from 0 to 90 (found ' + v.join(' ') + ').'); });
      const shapes = [NET], circles = p.show !== 'poles', poles = p.show !== 'planes';
      pl.forEach((v, i) => { if (circles) shapes.push({ k: 'pline', pts: greatCircle(v[0], v[1]), weight: 2, dash: i % 2 === 1 }); if (poles) { const q = onNet.apply(null, E.pole(v[0], v[1])); shapes.push({ k: 'mark', kind: 'dot', x: q[0], y: q[1], size: 9, tone: 'blue' }); } });
      ln.forEach((v) => { const q = onNet(v[0], v[1]); shapes.push({ k: 'mark', kind: 'triangle', x: q[0], y: q[1], size: 10, tone: 'green' }); });
      const tiles = [], py = ['import earth', '', 'planes = [' + pl.map((v) => '(' + v.map(pyf).join(', ') + ')').join(', ') + ']'];
      let extra = '';
      if (pl.length === 2) {
        const x = E.intersection(pl[0][0], pl[0][1], pl[1][0], pl[1][1]), q = onNet(x[0], x[1]);
        const a = E.lineVec.apply(null, E.pole(pl[0][0], pl[0][1])), b = E.lineVec.apply(null, E.pole(pl[1][0], pl[1][1])), ang = E.deg(Math.acos(Math.min(1, Math.abs(E.sum(a.map((v, i) => v * b[i]))))));
        if (isFinite(x[0])) { shapes.push({ k: 'mark', kind: 'star', x: q[0], y: q[1], size: 13, tone: 'red' }); tiles.push(stat(deg3(x[0]) + '°', 'trend of the line where they meet'), stat(num(x[1], 1) + '°', 'its plunge'), stat(num(ang, 1) + '°', 'angle between the planes')); py.push('print(earth.intersection(*planes[0], *planes[1]))      # trend, plunge'); }
      }
      if (pl.length >= 4) {
        const ax = E.foldAxis(pl), q = onNet(ax[0], ax[1]), g = E.planeOfPole(ax[0], ax[1]);
        shapes.push({ k: 'pline', pts: greatCircle(g[0], g[1]), weight: 1, tone: 'red' }, { k: 'mark', kind: 'star', x: q[0], y: q[1], size: 13, tone: 'red' });
        tiles.push(stat(deg3(ax[0]) + '°', 'trend of the best fold axis'), stat(num(ax[1], 1) + '°', 'its plunge'), stat(num(100 * ax.shares[0], 1) + '%', 'spread left off the girdle (0 is a perfect fold)'));
        extra = note('Red: the great circle that best fits the poles, and the axis at right angles to it. If the readings come from one tilted bed and not from a fold, the poles cluster and this axis means nothing.');
        py.push('print(earth.fold_axis(planes))      # trend, plunge');
      }
      const rows = pl.map((v, i) => { const q = E.pole(v[0], v[1]); return ['Plane ' + (i + 1), deg3(v[0]) + ' / ' + num(v[1], 0), toward(v[0] + 90), deg3(q[0]) + ' / ' + num(q[1], 0)]; });
      return { html: (tiles.length ? stats(tiles) : '') + '<div class="sim-two sim-net">' + fig(320, 320, pl.length + ' plane' + (pl.length === 1 ? '' : 's') + (ln.length ? ', ' + ln.length + ' line' + (ln.length === 1 ? '' : 's') : ''), shapes) + '<div>' + (rows.length ? table(['', 'Strike / dip', 'Dips toward the', 'Pole: trend / plunge'], rows) : '') + (ln.length ? table(['', 'Trend / plunge'], ln.map((v, i) => ['Line ' + (i + 1), deg3(v[0]) + ' / ' + num(v[1], 0)])) : '') + extra + note((circles ? 'Lines: planes. ' : '') + (poles ? 'Blue dots: poles. ' : '') + (ln.length ? 'Green triangles: lines. ' : '') + (tiles.length ? 'Red star: the line worked out.' : '')) + '</div></div>',
        python: pl.length ? py.concat(['for s, d in planes:', '    print(s, d, "pole", earth.pole(s, d))']).join('\n') : null };
    },
  };

  // =====================================================================================================================
  // 4. stress and failure
  // =====================================================================================================================
  const STRESS = {
    name: 'stress', title: 'Stress and failure',
    summary: 'A Mohr circle for two principal stresses, the stress on any plane, a failure line, and how much pore pressure it would take to break the rock.',
    defaults: { s1: 120, s3: 40, th: 60, pw: 0, c: 15, phi: 32 }, fields: ['s1', 's3', 'th', 'pw', 'c', 'phi'], numeric: ['s1', 's3', 'th', 'pw', 'c', 'phi'],
    form: row(nfld('s1', 'Largest stress σ₁ (MPa)', '', 'compression is positive'), nfld('s3', 'Smallest stress σ₃ (MPa)', ''), nfld('th', 'Plane: angle θ (°)', 'min="0" max="90"', 'from the direction of σ₁ to the normal of the plane')) +
      row(nfld('pw', 'Pore pressure (MPa)', 'min="0"'), nfld('c', 'Cohesion (MPa)', 'min="0"'), nfld('phi', 'Friction angle (°)', 'min="0" max="60"')),
    help: ['## The circle', '', 'On a plane whose normal makes the angle $\\theta$ with the largest stress, the normal and shear stresses are', '', '$$\\sigma_n = \\frac{\\sigma_1 + \\sigma_3}{2} + \\frac{\\sigma_1 - \\sigma_3}{2}\\cos 2\\theta,$$', '', '$$\\tau = \\frac{\\sigma_1 - \\sigma_3}{2}\\sin 2\\theta.$$', '',
      'As $\\theta$ goes from 0 to 90° the point travels half way round a circle. Shear is greatest at 45°.', '', '## Breaking', '', 'Rock slips where the shear stress reaches $c + (\\sigma_n - p)\\tan\\varphi$. Water pressure $p$ in the pores carries part of the load, so it moves the whole circle to the left, toward the line, without changing its size. That is how water filling behind a dam or pumped down a well can set off earthquakes on faults that were already close to slipping.', '',
      'A new fault forms where the line first touches the circle, at $\\theta = 45° + \\varphi/2$: about 30° between the fault and the largest stress for most rock.'].join('\n'),
    compute(p, W) {
      const s1 = need(p.s1, 'the largest stress'), s3 = need(p.s3, 'the smallest stress'), th = need(p.th, 'the angle', 0, 90), pw = need(p.pw, 'the pore pressure', 0), c = need(p.c, 'the cohesion', 0), phi = need(p.phi, 'the friction angle', 0, 60);
      if (!(s1 >= s3)) throw new Error('The largest stress must be at least as large as the smallest.');
      const a = s1 - pw, b = s3 - pw, m = E.mohr(a, b, th), str = Math.max(0, E.coulombStrength(m[0], c, phi)), lim = E.failureS1(b, c, phi), N = Math.pow(Math.tan(E.rad(45 + phi / 2)), 2);
      const pf = N > 1 ? (s3 * N + 2 * c * Math.sqrt(N) - s1) / (N - 1) : Infinity, broken = a >= lim;
      const x0 = Math.min(0, b) * 1.1 - (b < 0 ? 2 : 0), x1 = Math.max(a * 1.15, 10), y1 = Math.max((a - b) / 2 * 1.35, 0.3 * (x1 - x0)), w = 330, h = w * y1 / (x1 - x0), A = axes({ x: 56, y: 10, w: w, h: h, x0: x0, x1: x1, y0: 0, y1: y1, nx: 5, ny: 3, xl: 'Effective normal stress (MPa)', yl: 'Shear (MPa)' });
      const cen = A.at((a + b) / 2, 0), rr = (a - b) / 2 / (x1 - x0) * w, L = [], yOf = (x) => c + x * Math.tan(E.rad(phi)), xa = Math.max(x0, phi > 0 ? -c / Math.tan(E.rad(phi)) : x0), xb = phi > 0 ? Math.min(x1, (y1 - c) / Math.tan(E.rad(phi))) : x1;
      if (c <= y1 && xb > xa) L.push(A.at(xa, yOf(xa)), A.at(xb, yOf(xb)));
      const q = A.at(m[0], m[1]), shapes = [A.shape, { k: 'circle', cx: cen[0], cy: cen[1], r: r2(rr), half: true, weight: 3 }];
      if (L.length) shapes.push({ k: 'pline', pts: L, weight: 2, tone: 'red' });
      shapes.push({ k: 'line', x1: cen[0], y1: cen[1], x2: q[0], y2: q[1], weight: 1, dash: true }, { k: 'mark', kind: 'dot', x: q[0], y: q[1], size: 10, tone: 'blue' });
      return {
        html: stats([stat(num(m[0], 1), 'MPa, effective normal stress on the plane'), stat(num(m[1], 1), 'MPa, shear stress on the plane'), stat(str > 0 && m[1] > 0 ? num(str / m[1], 2) : '–', 'strength over shear on this plane'), stat(isFinite(pf) ? num(pf, 1) : '–', 'MPa of pore pressure would break it')]) +
          note(broken ? '<b>The circle reaches the failure line:</b> with these stresses the rock fails, on a plane near θ = ' + num(45 + phi / 2, 0) + '°, whether or not the plane you chose is the one.' : 'The circle stays under the failure line. σ₁ could rise to ' + num(lim + pw, 1) + ' MPa before the rock fails, on a plane at θ = ' + num(45 + phi / 2, 0) + '°.') +
          fig(400, Math.round(h + 48), 'Mohr circle and failure line', shapes) + note('Blue dot: your plane. Red line: strength. Both scales are the same, so angles are true.'),
        python: ['import earth', '', 's1, s3, pore = ' + [s1, s3, pw].map(pyf).join(', '), 'normal, shear = earth.mohr(s1 - pore, s3 - pore, ' + pyf(th) + ')', 'print(f"normal {normal:.1f} MPa, shear {shear:.1f} MPa")', 'print("fails at s1 =", round(earth.failure_s1(s3 - pore, ' + pyf(c) + ', ' + pyf(phi) + ') + pore, 1), "MPa")'].join('\n'),
      };
    },
  };

  // =====================================================================================================================
  // 5. slope stability
  // =====================================================================================================================
  const SLOPE = {
    name: 'slope', title: 'Slope stability',
    summary: 'The factor of safety of a long, uniform slope over a slip plane parallel to its surface, against its angle, the strength of the soil and the height of the water in it.',
    defaults: { sl: 28, z: 3, gam: 19, c: 5, phi: 32, m: 0.5 }, fields: ['sl', 'z', 'gam', 'c', 'phi', 'm'], numeric: ['sl', 'z', 'gam', 'c', 'phi', 'm'],
    form: row(nfld('sl', 'Slope angle (°)', 'min="0"'), nfld('z', 'Depth of the slip plane (m)', 'min="0"', 'measured straight down'), nfld('gam', 'Unit weight of soil (kN/m³)', 'min="0"', 'water is 9.81')) +
      row(nfld('c', 'Effective cohesion (kPa)', 'min="0"'), nfld('phi', 'Friction angle (°)', 'min="0"'), nfld('m', 'Share of the depth under water', 'min="0" max="1"', '0 dry, 1 water up to the surface')),
    help: ['## The balance', '', 'The weight of a slice of soil has a part along the slope, which drives it, and a part across it, which presses the slip plane together and gives friction. Water flowing down the slope buoys the soil and takes some of that pressure away:', '',
      '$$FS = \\frac{c\' + (\\gamma - m\\gamma_w)\\,z\\cos^2\\beta\\,\\tan\\varphi\'}{\\gamma z\\sin\\beta\\cos\\beta}.$$', '', 'Below 1 the slope cannot stand. For dry soil without cohesion the formula shrinks to $\\tan\\varphi/\\tan\\beta$: a pile of dry sand rests at its friction angle whatever its size.', '',
      'This is a teaching model of a very long slope with one kind of soil. Real slopes have layers, ends, roots, cracks and changing water, and a real one is judged by a licensed engineer or geologist who has seen it.'].join('\n'),
    compute(p, W) {
      const sl = need(p.sl, 'the slope angle', 0.5, 80), z = pos(p.z, 'the depth'), g = pos(p.gam, 'the unit weight'), c = need(p.c, 'the cohesion', 0), phi = need(p.phi, 'the friction angle', 0, 60), m = need(p.m, 'the share under water', 0, 1);
      const FS = (s, mm) => E.infiniteSlope(c, phi, g, z, s, mm), f = FS(sl, m), ser = [[0, 's1', 'dry'], [1, 's2', 'water to the surface']].map((q) => ({ name: q[2], cls: q[1], dash: q[0] === 1, pts: [] }));
      for (let s = 5; s <= 60; s += 1) ser.forEach((q, i) => q.pts.push({ x: s, y: Math.min(4, FS(s, i)) }));
      let crit = null; try { crit = E.bisect((s) => FS(s, m) - 1, 1, 80); } catch (e) { /* safe or unsafe at every angle */ }
      let mc = null; if (FS(sl, 0) >= 1 && FS(sl, 1) < 1) mc = E.bisect((x) => FS(sl, x) - 1, 0, 1);
      return {
        html: stats([stat(num(f, 2), 'factor of safety'), stat(num(FS(sl, 0), 2), 'if it were dry'), stat(num(FS(sl, 1), 2), 'with water to the surface'), stat(crit == null ? '–' : num(crit, 0) + '°', 'steepest angle that stands, with this water')]) +
          note(f < 1 ? '<b>Below 1: the driving force is larger than the strength.</b>' : f < 1.3 ? 'Above 1, but by little. Designs usually ask for a good deal more, because soils and water are never known exactly.' : 'Comfortably above 1 with these numbers.') + (mc != null ? note('This slope would reach a factor of safety of 1 with water in ' + num(100 * mc, 0) + '% of the depth.') : '') +
          Vz.lineChart({ W: W, label: 'Factor of safety against slope angle', x: { min: 5, max: 60, ticks: ticksFor(5, 60, W, 6), title: 'Slope angle (°)' }, y: { ticks: [0, 1, 2, 3, 4], fmt: (v) => String(v), title: 'Factor of safety' }, refs: [{ y: 1, label: 'below 1 it slides', left: true, below: true }], series: ser.concat([{ name: 'your slope', cls: 's3', noLine: true, markers: true, pts: sl >= 5 && sl <= 60 ? [{ x: sl, y: Math.min(4, f), tip: 'Your slope: ' + num(f, 2) }] : [] }]) }),
        python: ['import earth', '', 'fs = earth.infinite_slope(cohesion_kpa=' + pyf(c) + ', friction_angle=' + pyf(phi) + ', unit_weight=' + pyf(g) + ', depth=' + pyf(z) + ',', '                          slope=' + pyf(sl) + ', water_fraction=' + pyf(m) + ')', 'print(f"factor of safety {fs:.2f}")'].join('\n'),
      };
    },
  };

  // =====================================================================================================================
  // 6. earthquakes
  // =====================================================================================================================
  const QUAKES = {
    name: 'quakes', title: 'Earthquakes',
    summary: 'Find an epicenter from the P and S times at three stations or more, or find a magnitude from the size of a fault and how far it slipped.',
    defaults: { mode: 'loc', st: '0 0 21.3 27.9\n90 20 19.4 24.7\n30 95 22.6 30.3', vp: 6.0, vs: 3.5, len: 35, wid: 14, slip: 1.1, mu: 30 },
    fields: ['mode', 'st', 'vp', 'vs', 'len', 'wid', 'slip', 'mu'], numeric: ['vp', 'vs', 'len', 'wid', 'slip', 'mu'],
    form: row(sel('mode', 'Work out', [['loc', 'where it happened'], ['mag', 'how big it was']])) +
      when('mode', 'loc', row(area('st', 'Stations: east (km), north (km), P time (s), S time (s)', 4, 'One station on each line. Times are seconds after the same minute.'), nfld('vp', 'P speed (km/s)', 'min="0"'), nfld('vs', 'S speed (km/s)', 'min="0"'))) +
      when('mode', 'mag', row(nfld('len', 'Rupture length (km)', 'min="0"'), nfld('wid', 'Rupture width, down the fault (km)', 'min="0"'), nfld('slip', 'Average slip (m)', 'min="0"'), nfld('mu', 'Rigidity (GPa)', 'min="0"', 'about 30 in the crust'))),
    help: ['## Where', '', 'P waves outrun S waves, so the lag between them grows with distance: $d = (t_S - t_P)\\,V_P V_S/(V_P - V_S)$, 8.4 km for each second with the usual crustal speeds. Each station gives a circle. Three circles that meet in one place give the epicenter; circles that miss each other are telling you about errors in the readings, a deep source, or speeds that are not what you assumed.', '',
      'The page also finds the point and the origin time that fit all the P times best, which is closer to what networks do. They use many stations, layered speeds and a depth as well.', '', '## How big', '',
      '$$M_0 = \\mu A \\bar{D},$$', '', '$$M_w = \\tfrac{2}{3}(\\log_{10} M_0 - 9.1).$$', '', 'One step of magnitude is 32 times the moment and the energy; two steps are a thousand times. Magnitude belongs to the earthquake. The shaking at a place is its intensity, which also depends on distance and on the ground.'].join('\n'),
    compute(p, W) {
      if (p.mode === 'mag') {
        const L = pos(p.len, 'the rupture length'), w = pos(p.wid, 'the rupture width'), D = pos(p.slip, 'the slip'), mu = pos(p.mu, 'the rigidity') * 1e9, m0 = E.seismicMoment(L * w, D, mu), M = E.momentMagnitude(m0), en = E.quakeEnergy(M);
        const real = [[9.5, 'Chile, 1960'], [9.1, 'Tohoku, Japan, 2011'], [7.9, 'San Francisco, 1906'], [7.0, 'Haiti, 2010'], [6.7, 'Northridge, California, 1994']], list = real.map((q) => ({ m: q[0], t: esc(q[1]) })).concat([{ m: M, t: '<b>Your earthquake</b>' }]).sort((a, b) => b.m - a.m);
        return { html: stats([stat(num(M, 1), 'moment magnitude'), stat(sig(m0, 3), 'N·m, seismic moment'), stat(sig(en, 2), 'joules, radiated as waves')]) + '<div class="sim-eq">' + tex('M_0 = (' + pyf(mu / 1e9) + '\\times10^{9})(' + pyf(L) + '\\times ' + pyf(w) + '\\times10^{6})(' + pyf(D) + ')') + '</div>' +
          table(['Earthquake', 'Magnitude', 'Energy compared with yours'], list.map((q) => [q.t, num(q.m, 1), q.m === M ? '1' : sig(Math.pow(10, 1.5 * (q.m - M)), 2)])) + note('Magnitudes of real earthquakes: U.S. Geological Survey.'),
          python: ['import earth', '', 'm0 = earth.seismic_moment(' + pyf(L) + ' * ' + pyf(w) + ', ' + pyf(D) + ', rigidity=' + pyf(mu) + ')', 'print(f"{m0:.2e} N m, magnitude {earth.moment_magnitude(m0):.2f}")', 'print(f"{earth.quake_energy(earth.moment_magnitude(m0)):.1e} J")'].join('\n') };
      }
      const st = rowsOf(p.st, 'the stations', 4, 3), vp = pos(p.vp, 'the P speed'), vs = pos(p.vs, 'the S speed'); if (!(vp > vs)) throw new Error('P waves are faster than S waves.');
      st.forEach((s, i) => { if (!(s[3] > s[2])) throw new Error('At station ' + (i + 1) + ' the S wave must arrive after the P wave.'); });
      const d = st.map((s) => E.spDistance(s[3] - s[2], vp, vs)), q = E.locate(st.map((s) => s.slice(0, 3)), vp);
      const xs = st.map((s, i) => [s[0] - d[i], s[0] + d[i]]).concat([[q.x, q.x]]), ys = st.map((s, i) => [s[1] - d[i], s[1] + d[i]]).concat([[q.y, q.y]]), lo = (a) => Math.min.apply(null, a.map((v) => v[0])), hi = (a) => Math.max.apply(null, a.map((v) => v[1]));
      const half = Math.max(hi(xs) - lo(xs), hi(ys) - lo(ys)) / 2 * 1.04, cx = (hi(xs) + lo(xs)) / 2, cy = (hi(ys) + lo(ys)) / 2, A = axes({ x: 52, y: 10, w: 330, h: 330, x0: cx - half, x1: cx + half, y0: cy - half, y1: cy + half, xl: 'East (km)', yl: 'North (km)' }), shapes = [A.shape], k = 330 / (2 * half);
      st.forEach((s, i) => { const c = A.at(s[0], s[1]); shapes.push({ k: 'circle', cx: c[0], cy: c[1], r: r2(d[i] * k), weight: 2, dash: i % 2 === 1 }, { k: 'mark', kind: 'triangle', x: c[0], y: c[1], size: 12 }, T(c[0] + 8, c[1], String(i + 1), { size: 12 })); });
      const e0 = A.at(q.x, q.y); shapes.push({ k: 'mark', kind: 'star', x: e0[0], y: e0[1], size: 16, tone: 'red' });
      const miss = st.map((s, i) => Math.hypot(q.x - s[0], q.y - s[1]) - d[i]);
      return { html: stats([stat(num(q.x, 1) + ', ' + num(q.y, 1), 'km east, km north: the best epicenter'), stat(num(q.t0, 1), 'seconds, origin time'), stat(num(q.rms, 2), 'seconds, typical misfit of the P times'), stat(num(vp * vs / (vp - vs), 1), 'km for each second between P and S')]) +
        fig(400, 376, 'Distance circles from the lag between P and S', shapes) + table(['Station', 'Lag S − P (s)', 'Distance (km)', 'Circle misses the star by (km)'], st.map((s, i) => [String(i + 1), num(s[3] - s[2], 1), num(d[i], 1), num(miss[i], 1)])) + note('The star is the least-squares solution from the P times alone, for a source at the surface; the circles come from the lags. When the two disagree, look at the readings again.'),
        python: ['import earth', '', 'stations = [' + st.map((s) => '(' + s.map(pyf).join(', ') + ')').join(', ') + ']', 'for x, y, p, s in stations:', '    print(round(earth.sp_distance(s - p, ' + pyf(vp) + ', ' + pyf(vs) + '), 1), "km")', 'print(earth.locate([s[:3] for s in stations], vp=' + pyf(vp) + '))'].join('\n') };
    },
  };

  // =====================================================================================================================
  // 7. plate motion
  // =====================================================================================================================
  // poles of the NUVEL-1A model (DeMets and others, 1994); the first plate moves relative to the second, counterclockwise positive
  const PAIRS = [['own', 'your own pole', null], ['pa-na', 'Pacific relative to North America', [48.7, -78.2, -0.749, 35.9, -120.4]], ['nz-sa', 'Nazca relative to South America', [56.0, -94.0, 0.72, -20, -71]], ['af-sa', 'Africa relative to South America', [62.5, -39.4, 0.31, 0, -20]],
    ['eu-na', 'Eurasia relative to North America', [62.4, 135.8, 0.21, 65, -19]], ['in-eu', 'India relative to Eurasia', [24.4, 17.7, 0.51, 28, 84]], ['pa-au', 'Pacific relative to Australia', [-60.1, -178.3, 1.07, -38, 178]]];
  const PLATES = {
    name: 'plates', title: 'Plate motion',
    summary: 'The speed and direction of a plate at any place, from its pole of rotation, drawn on a map of the plates.',
    defaults: { pair: 'pa-na', lat: 35.9, lon: -120.4, pla: 48.7, plo: -78.2, rate: -0.749 }, fields: ['pair', 'lat', 'lon', 'pla', 'plo', 'rate'], numeric: ['lat', 'lon', 'pla', 'plo', 'rate'],
    form: row(sel('pair', 'Plates', PAIRS.map((q) => [q[0], q[1]]), 'choosing a pair fills in its pole and a place on its boundary')) +
      row(nfld('lat', 'Place: latitude (°)', '', 'north positive'), nfld('lon', 'Place: longitude (°)', '', 'east positive')) + row(nfld('pla', 'Pole: latitude (°)', ''), nfld('plo', 'Pole: longitude (°)', ''), nfld('rate', 'Rate (° per million years)', '', 'counterclockwise positive, seen from above the pole')),
    help: ['## Turning about a pole', '', 'A rigid plate on a sphere can only turn about an axis through the center of Earth. The axis comes out at the **pole of rotation**, and the speed at a place is', '', '$$v = \\omega R \\sin\\Delta,$$', '', 'with $\\Delta$ the angle from the pole to the place and $R$ = 6,371 km. So one plate moves at different speeds in different places: slowest near its pole, fastest 90° away. The motion is at right angles to the line toward the pole.', '',
      'The poles listed are those of the model NUVEL-1A (DeMets and others, 1994), averages over about the last 3 million years. Satellite positioning gives today\'s motions, which are close to them and differ by a few millimeters a year in places.', '', '100 mm a year is 100 km in a million years.'].join('\n'),
    after(p, render) { const s = $('#t-pair'); if (s && !s.dataset.on) { s.dataset.on = '1'; s.addEventListener('input', () => { const q = PAIRS.find((x) => x[0] === s.value); if (q && q[2]) { ['pla', 'plo', 'rate', 'lat', 'lon'].forEach((k, i) => { $('#t-' + k).value = q[2][i]; }); render(); } }); } },
    compute(p) {
      const la = need(p.lat, 'the latitude', -90, 90), lo = need(p.lon, 'the longitude', -360, 360), pa = need(p.pla, 'the latitude of the pole', -90, 90), po = need(p.plo, 'the longitude of the pole', -360, 360), w = need(p.rate, 'the rate');
      const v = E.plateVelocity(la, lo, pa, po, w), dist = E.distance(la, lo, pa, po) / E.EARTH_RADIUS, F = worldFrame(lo), a = F.at(la, lo), b = F.at(pa, po), len = Math.min(60, 14 + v[0] * 0.35), az = E.rad(v[1]);
      const shapes = [F.shape, { k: 'mark', kind: 'cross', x: b[0], y: b[1], size: 15, halo: true }];
      F.shape.plates = 'fine';
      if (v[0] > 0.05) shapes.push({ k: 'arrow', x1: a[0], y1: a[1], x2: r2(a[0] + len * Math.sin(az)), y2: r2(a[1] - len * Math.cos(az)), weight: 3, halo: true });
      shapes.push({ k: 'mark', kind: 'dot', x: a[0], y: a[1], size: 11, halo: true });
      return { html: stats([stat(num(v[0], 1), 'mm a year'), stat(deg3(v[1]) + '°', 'toward the ' + toward(v[1])), stat(num(E.deg(dist), 1) + '°', 'from the pole of rotation'), stat(num(v[0], 0), 'km in a million years')]) + '<div class="sim-eq">' + tex('v = ' + pyf(Math.abs(w)) + '^\\circ\\times\\frac{\\pi}{180}\\times 6371\\ \\text{km}\\times\\sin ' + num(E.deg(dist), 1) + '^\\circ = ' + num(v[0], 1) + '\\ \\text{km per million years}') + '</div>' +
        fig(400, 188, 'Arrow: the motion of the place at its dot. Cross: the pole of rotation', shapes),
        python: ['import earth', '', 'speed, azimuth = earth.plate_velocity(' + [la, lo, pa, po, w].map(pyf).join(', ') + ')', 'print(f"{speed:.1f} mm a year toward {azimuth:.0f} degrees")'].join('\n') };
    },
  };

  // =====================================================================================================================
  // 8. seismic refraction and gravity surveys
  // =====================================================================================================================
  const SURVEY = {
    name: 'survey', title: 'Seismic and gravity surveys',
    summary: 'The travel-time graph of a two-layer refraction survey and the depth it gives, or the gravity over a buried body.',
    defaults: { mode: 'seis', v1: 800, v2: 2600, h: 9, z: 60, r: 25, dr: -500 }, fields: ['mode', 'v1', 'v2', 'h', 'z', 'r', 'dr'], numeric: ['v1', 'v2', 'h', 'z', 'r', 'dr'],
    form: row(sel('mode', 'Survey', [['seis', 'seismic refraction over two layers'], ['grav', 'gravity over a buried sphere']])) +
      when('mode', 'seis', row(nfld('v1', 'Speed in the upper layer (m/s)', 'min="0"'), nfld('v2', 'Speed below it (m/s)', 'min="0"'), nfld('h', 'Depth to the lower layer (m)', 'min="0"'))) +
      when('mode', 'grav', row(nfld('z', 'Depth to the center (m)', 'min="0"'), nfld('r', 'Radius (m)', 'min="0"'), nfld('dr', 'Density contrast (kg/m³)', '', 'body minus surroundings; negative for a cave'))),
    help: ['## Refraction', '', 'Near the shot the first wave to arrive has run straight along the surface. Farther away a wave that dived into the faster layer, ran along its top and came back up gets there first. The first arrivals make two straight lines: the slope of each is one over a speed, and the place where they cross or the time where the second line meets the axis gives the depth:', '',
      '$$h = \\frac{x_c}{2}\\sqrt{\\frac{v_2 - v_1}{v_2 + v_1}} = \\frac{t_i}{2}\\,\\frac{v_1 v_2}{\\sqrt{v_2^2 - v_1^2}}.$$', '', 'It works only where each layer is faster than the one above. A slower layer sends no head wave and stays hidden.', '',
      '## Gravity', '', 'A buried sphere pulls hardest straight above it. The pull falls to half at 0.766 times the depth of its center to either side, whatever its size, so the width of an anomaly limits its depth. Its height depends only on the mass that is missing or extra: a small dense body and a large, slightly dense one can look the same.'].join('\n'),
    compute(p, W) {
      if (p.mode === 'grav') {
        const z = pos(p.z, 'the depth'), r = pos(p.r, 'the radius'), dr = need(p.dr, 'the density contrast'); if (r >= z) throw new Error('The body must be buried: make its radius smaller than the depth of its center.');
        const g0 = E.gravitySphere(0, z, r, dr), pts = [], xm = 4 * z; for (let k = -60; k <= 60; k++) { const x = xm * k / 60; pts.push({ x: x, y: E.gravitySphere(x, z, r, dr) }); }
        const yt = yTicks(Math.min(0, g0) * 1.05, Math.max(0, g0) * 1.05, W), dec = Math.max(0, Math.min(6, Math.ceil(-Math.log10(Math.abs(yt[1] - yt[0])) + 0.01) + 1));
        return { html: stats([stat(sig(g0, 3), 'mGal, straight above'), stat(num(Math.sqrt(Math.cbrt(4) - 1) * z, 1), 'm to each side, where it is half as strong'), stat(sig(4 / 3 * Math.PI * r * r * r * dr, 3), 'kg, extra or missing mass')]) +
          Vz.lineChart({ W: W, label: 'Gravity anomaly along a line over the body', x: { min: -xm, max: xm, ticks: ticksFor(-xm, xm, W), title: 'Distance along the line (m)' }, y: { ticks: yt, fmt: (v) => tf(+v.toFixed(dec)), title: 'Gravity anomaly (mGal)' }, series: [{ name: 'anomaly', cls: 's1', pts: pts }], refs: [{ y: g0 / 2, label: 'half' }] }) + note('Good field gravimeters read to about 0.01 mGal, and the errors of a survey are usually a few times that.'),
          python: ['import earth', '', 'for x in range(0, ' + Math.round(3 * z) + ', ' + Math.max(1, Math.round(z / 4)) + '):', '    print(x, round(earth.gravity_sphere(x, ' + [z, r, dr].map(pyf).join(', ') + '), 5), "mGal")'].join('\n') };
      }
      const v1 = pos(p.v1, 'the upper speed'), v2 = pos(p.v2, 'the lower speed'), h = pos(p.h, 'the depth'); if (!(v2 > v1)) throw new Error('A head wave needs a faster layer below. With v₂ no larger than v₁ the lower layer stays hidden from this method.');
      const xc = 2 * h * Math.sqrt((v2 + v1) / (v2 - v1)), ti = 2 * h * Math.sqrt(v2 * v2 - v1 * v1) / (v1 * v2), ic = E.deg(Math.asin(v1 / v2)), x0 = 2 * h * Math.tan(E.rad(ic)), xm = 3 * xc, ms = (t) => t * 1000;
      const rows = [0.25, 0.5, 0.75, 1, 1.5, 2, 3].map((k) => { const x = k * xc, a = x / v1, b = ti + x / v2; return [num(x, 1), num(ms(a), 1), x >= x0 ? num(ms(b), 1) : 'none yet', Math.abs(a - b) < 1e-9 ? 'both' : a < b ? 'direct' : 'refracted']; });
      const line = (f, a, b) => [{ x: a, y: ms(f(a)) }, { x: b, y: ms(f(b)) }], yt = Vz.niceTicks(0, ms(xm / v1), W < 600 ? 4 : 5);
      return { html: stats([stat(num(xc, 1), 'm, crossover distance'), stat(num(ms(ti), 1), 'ms, intercept time'), stat(num(ic, 1) + '°', 'critical angle'), stat(num(x0, 1), 'm, nearest refracted arrival')]) +
        Vz.lineChart({ W: W, label: 'Travel times of the direct and refracted waves', x: { min: 0, max: xm, ticks: ticksFor(0, xm, W), title: 'Distance from the shot (m)' }, y: { ticks: yt, fmt: (v) => tf(v), title: 'Time (ms)' }, vrefs: [{ x: xc, label: 'crossover' }],
          series: [{ name: 'direct wave', cls: 's1', pts: line((x) => x / v1, 0, xm) }, { name: 'refracted wave', cls: 's2', pts: line((x) => ti + x / v2, x0, xm) }, { name: '', cls: 's2', dash: true, thin: true, pts: line((x) => ti + x / v2, 0, x0) }] }) +
        table(['Distance (m)', 'Direct (ms)', 'Refracted (ms)', 'First to arrive'], rows) + note('Shoot from both ends of a line: if the lower layer slopes, the two directions give different lower speeds, and neither is the true one.'),
        python: ['import earth', '', 'v1, v2 = ' + pyf(v1) + ', ' + pyf(v2), 'print(earth.refraction_depth(v1, v2, crossover=' + pyf(xc) + '), "m from the crossover distance")', 'print(earth.refraction_depth(v1, v2, intercept=' + pyf(ti) + '), "m from the intercept time")'].join('\n') };
    },
  };

  // =====================================================================================================================
  // 9. rivers and sediment
  // =====================================================================================================================
  const RIVERS = {
    name: 'rivers', title: 'Rivers and sediment',
    summary: 'From a channel\'s width, depth, slope and roughness to the speed and discharge of the water, the shear on its bed, and the largest grain that moves.',
    defaults: { w: 18, h: 1.4, S: 0.0022, n: 0.035, d: 16, tc: 0.045 }, fields: ['w', 'h', 'S', 'n', 'd', 'tc'], numeric: ['w', 'h', 'S', 'n', 'd', 'tc'],
    form: row(nfld('w', 'Width (m)', 'min="0"'), nfld('h', 'Depth (m)', 'min="0"'), nfld('S', 'Slope (m per m)', 'min="0"', '0.002 falls 2 m in a kilometer')) +
      row(nfld('n', 'Manning\'s n', 'min="0"', 'about 0.03 clean natural channel, 0.05 with boulders'), nfld('d', 'Grain diameter on the bed (mm)', 'min="0"'), nfld('tc', 'Critical Shields number', 'min="0"', '0.03 to 0.06')),
    help: ['## Speed and discharge', '', 'Manning\'s equation gives the mean speed of steady, even flow in a channel from its **hydraulic radius** $R$ (the area of the flow over the length of bed and banks it touches) and its slope:', '', '$$V = \\frac{1}{n}R^{2/3}S^{1/2}, \\qquad Q = VA.$$', '', 'The page treats the channel as a rectangle.', '', '## Moving the bed', '',
      'The water drags on its bed with a shear stress $\\tau = \\rho g R S$, close to $\\rho g h S$ for a wide channel. The **Shields number** compares it with the weight of a grain, $\\tau_* = \\tau/((\\rho_s - \\rho)gD)$, and grains begin to move when it passes about 0.045. Fine silt and clay are harder to move than the formula says, because they stick together.', '', '## Froude number', '', '$Fr = V/\\sqrt{gh}$: below 1 a ripple can travel upstream, above 1 it cannot.'].join('\n'),
    compute(p, W) {
      const w = pos(p.w, 'the width'), h = pos(p.h, 'the depth'), S = pos(p.S, 'the slope'), n = pos(p.n, 'the roughness'), d = pos(p.d, 'the grain size'), tc = pos(p.tc, 'the critical Shields number');
      const at = (y) => { const A = w * y, R = A / (w + 2 * y), V = E.manning(n, R, S); return { A: A, R: R, V: V, Q: V * A }; }, q = at(h), tau = 1000 * E.GRAVITY * q.R * S, th = E.shields(tau, d), dm = tau / (1650 * E.GRAVITY * tc) * 1000, Fr = E.froude(q.V, h), ws = E.settlingVelocity(d);
      const pts = []; for (let k = 1; k <= 50; k++) { const y = 2 * h * k / 50; pts.push({ x: at(y).Q, y: y }); }
      const xm = pts[49].x;
      return { html: stats([stat(sig(q.V, 3), 'm/s, mean speed'), stat(sig(q.Q, 3), 'm³/s, discharge'), stat(num(Fr, 2), 'Froude number: ' + (Fr < 1 ? 'tranquil' : 'rapid') + ' flow'), stat(sig(tau, 3), 'Pa, shear on the bed'), stat(sig(dm, 3), 'mm, largest grain that moves'), stat(sig(th, 2), 'Shields number of your grain')]) +
        note('Your grain is ' + E.wentworth(d) + (th >= tc ? ', and this flow moves it.' : ', and this flow leaves it at rest.') + ' In still water it would settle at ' + sig(ws, 2) + ' m/s.') + '<div class="sim-eq">' + tex('V = \\frac{1}{' + pyf(n) + '}(' + q.R.toFixed(3) + ')^{2/3}(' + pyf(S) + ')^{1/2} = ' + q.V.toFixed(2) + '\\ \\text{m/s}') + '</div>' +
        Vz.lineChart({ W: W, label: 'Rating curve: depth against discharge', x: { min: 0, max: xm, ticks: ticksFor(0, xm, W), title: 'Discharge (m³/s)' }, y: { ticks: Vz.niceTicks(0, 2 * h, 4), fmt: (v) => tf(v), title: 'Depth (m)' }, legend: false, series: [{ name: 'rating', cls: 's1', pts: pts }, { name: 'now', cls: 's2', noLine: true, markers: true, pts: [{ x: q.Q, y: h, tip: 'Your channel: ' + num(q.Q, 1) + ' m³/s' }] }] }) +
        table(['Quantity', 'Value'], [['Area of the flow', num(q.A, 2) + ' m²'], ['Hydraulic radius', num(q.R, 3) + ' m'], ['Stream power', sig(E.streamPower(q.Q, S), 3) + ' W for each meter of channel']]),
        python: ['import earth', '', 'w, h, S = ' + [w, h, S].map(pyf).join(', '), 'R = w * h / (w + 2 * h)', 'V = earth.manning(' + pyf(n) + ', R, S)', 'print(f"{V:.2f} m/s, {V * w * h:.1f} m3/s, Froude {earth.froude(V, h):.2f}")', 'tau = earth.bed_shear(R, S)', 'print(f"shear {tau:.1f} Pa, Shields {earth.shields(tau, ' + pyf(d) + '):.3f}")'].join('\n') };
    },
  };

  // =====================================================================================================================
  // 10. floods
  // =====================================================================================================================
  const FLOODS = {
    name: 'floods', title: 'Floods',
    summary: 'Return periods from a list of yearly peak flows, two fitted curves, and the chance of a flood of any size in a number of years.',
    defaults: { q: '212 148 390 175 96 268 520 133 187 241 305 118 164 432 226 199 141 287 350 158', T: 100, n: 30 }, fields: ['q', 'T', 'n'], numeric: ['T', 'n'],
    form: row(area('q', 'Highest flow of each year', 4, 'Any unit, at least ten years; separate the numbers with spaces or new lines')) + row(nfld('T', 'Return period (years)', 'min="0"'), nfld('n', 'Years ahead', 'min="0"')),
    help: ['## Ranking the years', '', 'List the largest flow of every year from high to low. The one ranked $m$ out of $n$ years has been reached or passed about once in $T = (n + 1)/m$ years. To say anything about rarer floods than the record holds, a curve has to be fitted and stretched beyond the data: U.S. agencies use the log-Pearson type III distribution, and the Gumbel distribution is another common choice. Where the two curves part, trust neither very far.', '',
      '## What a 100-year flood is', '', 'A flow with a 1% chance of being reached or passed in any one year. It says nothing about waiting 100 years: the chance of at least one in $n$ years is', '', '$$1 - \\left(1 - \\frac{1}{T}\\right)^n,$$', '', 'which is 26% for a 100-year flood in the 30 years of a home loan. The estimate assumes that the river\'s behavior has not changed. Paving, dams and a changing climate all break that assumption.', '',
      'The flows filled in are invented. Never plan around this page: use the official flood map and data for a real river.'].join('\n'),
    compute(p, W) {
      const v = numbers(p.q, 'the flows', 10); if (v.some((x) => !(x > 0))) throw new Error('Every flow must be greater than zero.');
      const Ty = need(p.T, 'the return period', 1.01, 10000), n = need(p.n, 'the number of years', 1, 1000), lp = E.logPearson(v, Ty), gb = E.gumbel(v, Ty), rk = E.returnPeriod(v), Tm = Math.max(200, Ty * 1.3), lx = Math.log10, a = [], b = [];
      for (let k = 0; k <= 60; k++) { const t = Math.pow(10, lx(1.05) + (lx(Tm) - lx(1.05)) * k / 60); a.push({ x: lx(t), y: E.logPearson(v, t).q }); b.push({ x: lx(t), y: E.gumbel(v, t) }); }
      const ymax = Math.max(a[60].y, b[60].y, rk[0][0]), pr = E.risk(Ty, n);
      return { html: stats([stat(sig(lp.q, 3), 'flow, log-Pearson III'), stat(sig(gb, 3), 'flow, Gumbel'), stat(num(100 / Ty, Ty >= 100 ? 1 : 0) + '%', 'chance in any one year'), stat(num(100 * pr, 0) + '%', 'chance of at least one in ' + num(n, 0) + ' years')]) +
        Vz.lineChart({ W: W, label: 'Flood frequency', x: { min: lx(1.05), max: lx(Tm), ticks: [1.1, 2, 5, 10, 25, 50, 100, 200, 500, 1000, 5000].filter((t) => t <= Tm && (W >= 600 || [2, 10, 100, 1000].indexOf(t) >= 0)).map((t) => ({ v: lx(t), label: String(t) })), title: 'Return period (years, logarithmic)' }, y: { ticks: Vz.niceTicks(0, ymax, W < 600 ? 4 : 5), fmt: (y) => y.toLocaleString('en-US'), title: 'Yearly peak flow' }, vrefs: [{ x: lx(Ty), label: num(Ty, 0) + ' years' }],
          series: [{ name: 'log-Pearson III', cls: 's1', pts: a }, { name: 'Gumbel', cls: 's2', dash: true, pts: b }, { name: 'the record', cls: 's3', noLine: true, markers: 'small', pts: rk.map((r) => ({ x: lx(r[2]), y: r[0], tip: r[0] + ', once in ' + num(r[2], 1) + ' years' })) }] }) +
        note('The record covers ' + v.length + ' years. ' + (Ty > 2 * v.length ? 'You are asking for a flood rarer than twice its length: the answer is mostly the shape of the curve, not the data.' : '')) + table(['Rank', 'Flow', 'Return period (years)'], rk.slice(0, 8).map((r) => [String(r[1]), tf(r[0]), num(r[2], 1)])) + (rk.length > 8 ? note('The eight largest of ' + rk.length + ' years.') : ''),
        python: ['import earth', '', 'peaks = ' + pyl(v), 'fit = earth.log_pearson(peaks, ' + pyf(Ty) + ')', 'print(round(fit["q"]), "by log-Pearson III, skew", round(fit["skew"], 2))', 'print(round(earth.gumbel(peaks, ' + pyf(Ty) + ')), "by Gumbel")', 'print(f"{earth.risk(' + pyf(Ty) + ', ' + pyf(n) + '):.0%} chance in ' + pyf(n) + ' years")'].join('\n') };
    },
  };

  // =====================================================================================================================
  // 11. wells
  // =====================================================================================================================
  const WELLS = {
    name: 'wells', title: 'Wells',
    summary: 'How far the water level falls around a pumped well, over distance and time, or what a pumping test says about the aquifer.',
    defaults: { mode: 'theis', Q: 1500, T: 420, S: 0.0003, r: 80, t: 1, Qt: 1500, rt: 60, test: '5 0.42\n10 0.58\n20 0.75\n40 0.91\n80 1.08\n160 1.25\n320 1.41\n640 1.58' },
    fields: ['mode', 'Q', 'T', 'S', 'r', 't', 'Qt', 'rt', 'test'], numeric: ['Q', 'T', 'S', 'r', 't', 'Qt', 'rt'],
    form: row(sel('mode', 'Question', [['theis', 'how far will the water level fall?'], ['test', 'what does a pumping test show?']])) +
      when('mode', 'theis', row(nfld('Q', 'Pumping rate (m³/day)', 'min="0"'), nfld('T', 'Transmissivity (m²/day)', 'min="0"'), nfld('S', 'Storativity', 'min="0"', '0.00005 to 0.005 confined')) + row(nfld('r', 'Distance from the well (m)', 'min="0"'), nfld('t', 'Time since pumping began (days)', 'min="0"'))) +
      when('mode', 'test', row(nfld('Qt', 'Pumping rate (m³/day)', 'min="0"'), nfld('rt', 'Distance of the observation well (m)', 'min="0"'), area('test', 'Test: time (minutes) and drawdown (m), one reading on each line', 7))),
    help: ['## The Theis equation', '', 'Pump a well in a wide, even, confined aquifer and the head falls everywhere, most near the well and more with time:', '', '$$s = \\frac{Q}{4\\pi T}W(u), \\qquad u = \\frac{r^2 S}{4Tt}.$$', '', '$W(u)$ is the well function. The **transmissivity** $T$ says how easily water moves through the whole thickness of the aquifer; the **storativity** $S$ says how much it gives up when the head falls.', '',
      '## The straight line', '', 'Once $u$ is below about 0.01, drawdown plotted against the logarithm of time is a straight line. Its rise over one tenfold step of time, $\\Delta s$, gives $T = 2.303\\,Q/(4\\pi\\,\\Delta s)$, and the time $t_0$ where it meets zero gives $S = 2.25\\,T t_0/r^2$ (Cooper and Jacob, 1946). Readings too early, a boundary, leakage or an unconfined aquifer bend the line.'].join('\n'),
    compute(p, W) {
      if (p.mode === 'test') {
        const Q = pos(p.Qt, 'the pumping rate'), r = pos(p.rt, 'the distance'), d = pairs(p.test, 'the test', 3); if (d.some((q) => !(q[0] > 0))) throw new Error('Times must be greater than zero.');
        const f = E.linearFit(d.map((q) => Math.log10(q[0])), d.map((q) => q[1])); if (!(f.slope > 0)) throw new Error('The drawdown must grow with time.');
        const T0 = E.cooperJacobT(Q, f.slope), t0 = Math.pow(10, -f.intercept / f.slope), S = 2.25 * T0 * t0 / 1440 / (r * r), u = r * r * S / (4 * T0 * d[0][0] / 1440), lo = Math.floor(Math.log10(d[0][0])), hi = Math.ceil(Math.log10(d[d.length - 1][0])), tk = []; for (let k = lo; k <= hi; k++) tk.push({ v: k, label: tf(Math.pow(10, k)) });
        return { html: stats([stat(num(f.slope, 3), 'm of drawdown for each tenfold step of time'), stat(sig(T0, 3), 'm²/day, transmissivity'), stat(sig(S, 2), 'storativity'), stat(num(f.r2, 4), 'r² of the line')]) +
          Vz.lineChart({ W: W, label: 'Pumping test', legend: false, x: { min: lo, max: hi, ticks: tk, title: 'Time (minutes, logarithmic)' }, y: { ticks: Vz.niceTicks(0, Math.max.apply(null, d.map((q) => q[1])), 4), fmt: (v) => tf(v), title: 'Drawdown (m)' }, series: [{ name: 'line', cls: 's1', pts: [Math.max(lo, Math.log10(t0)), hi].map((x) => ({ x: x, y: f.intercept + f.slope * x })) }, { name: 'readings', cls: 's2', noLine: true, markers: true, pts: d.map((q) => ({ x: Math.log10(q[0]), y: q[1], tip: q[0] + ' min: ' + q[1] + ' m' })) }] }) +
          note(u > 0.01 ? 'At the first reading u = ' + sig(u, 2) + ', above 0.01' + (u > 0.05 ? ': the earliest points are too early for this method.' : ', where the straight line is up to 2% off.') + ' Leave out the earliest points and see whether the answer moves.' : 'At the first reading u = ' + sig(u, 2) + ', small enough for the straight line.'),
          python: ['import earth, math', '', 'times = ' + pyl(d.map((q) => q[0])) + '      # minutes', 'drawdowns = ' + pyl(d.map((q) => q[1])), 'fit = earth.linear_fit([math.log10(t) for t in times], drawdowns)', "T = earth.cooper_jacob_T(" + pyf(Q) + ", fit['slope'])", "t0 = 10 ** (-fit['intercept'] / fit['slope'])", 'print(f"T = {T:.0f} m2/day, S = {2.25 * T * t0 / 1440 / ' + pyf(r) + ' ** 2:.2e}")'].join('\n') };
      }
      const Q = pos(p.Q, 'the pumping rate'), Tr = pos(p.T, 'the transmissivity'), S = pos(p.S, 'the storativity'), r = pos(p.r, 'the distance'), t = pos(p.t, 'the time'), s = (rr, tt) => E.theis(Q, Tr, S, rr, tt), u = r * r * S / (4 * Tr * t), A = [], B = [], lr = Math.log10;
      for (let k = 0; k <= 60; k++) { const x = -2 + 5 * k / 60, y = 4 * k / 60; A.push({ x: x, y: s(r, Math.pow(10, x)) }); B.push({ x: y, y: s(Math.pow(10, y), t) }); }
      const dec = (a, b) => { const o = []; for (let k = a; k <= b; k++) o.push({ v: k, label: tf(Math.pow(10, k)) }); return o; }, ch = (pts, lab, xt, xl, now) => Vz.lineChart({ W: W, label: lab, legend: false, x: { min: xt[0].v, max: xt[xt.length - 1].v, ticks: xt, title: xl }, y: { ticks: Vz.niceTicks(0, Math.max.apply(null, pts.map((q) => q.y)), 4), fmt: (v) => tf(v), title: 'Drawdown (m)' }, series: [{ name: 'drawdown', cls: 's1', pts: pts }, { name: 'now', cls: 's2', noLine: true, markers: true, pts: now }] });
      const ans = s(r, t);
      return { html: stats([stat(num(ans, 2), 'm of drawdown, ' + tf(r) + ' m away after ' + tf(t) + ' day' + (t === 1 ? '' : 's')), stat(sig(u, 3), 'u'), stat(num(E.wellFunction(u), 3), 'W(u)'), stat(num(s(r, 10 * t) - ans, 2), 'm more after ten times as long')]) + '<div class="sim-eq">' + tex('s = \\frac{' + pyf(Q) + '}{4\\pi(' + pyf(Tr) + ')}\\times ' + num(E.wellFunction(u), 3) + ' = ' + num(ans, 2) + '\\ \\text{m}') + '</div>' +
        '<p class="sim-sub">At your distance, over time</p>' + ch(A, 'Drawdown over time', dec(-2, 3), 'Days since pumping began (logarithmic)', lr(t) >= -2 && lr(t) <= 3 ? [{ x: lr(t), y: ans, tip: num(ans, 2) + ' m' }] : []) + '<p class="sim-sub">At your time, away from the well</p>' + ch(B, 'Drawdown over distance', dec(0, 4), 'Distance from the well (m, logarithmic)', lr(r) >= 0 && lr(r) <= 4 ? [{ x: lr(r), y: ans, tip: num(ans, 2) + ' m' }] : []),
        python: ['import earth', '', 's = earth.theis(' + [Q, Tr, S, r, t].map(pyf).join(', ') + ')', 'print(f"{s:.2f} m of drawdown")', 'days = [0.01 * 1.3 ** k for k in range(45)]', 'earth.plot(days, [earth.theis(' + [Q, Tr, S, r].map(pyf).join(', ') + ', t) for t in days], xlabel="Days", ylabel="Drawdown (m)")'].join('\n') };
    },
  };

  // =====================================================================================================================
  // 12. contaminants in groundwater
  // =====================================================================================================================
  const PLUME = {
    name: 'plume', title: 'Contaminants in groundwater',
    summary: 'How long a dissolved contaminant takes to reach a well, and how its concentration rises there, with spreading, sorption and decay.',
    defaults: { K: 12, i: 0.004, n: 0.28, x: 150, a: 8, Kd: 0.25, rb: 1.8, hl: '' }, fields: ['K', 'i', 'n', 'x', 'a', 'Kd', 'rb', 'hl'], numeric: ['K', 'i', 'n', 'x', 'a', 'Kd', 'rb', 'hl'],
    form: row(nfld('K', 'Hydraulic conductivity (m/day)', 'min="0"'), nfld('i', 'Hydraulic gradient', 'min="0"', 'fall of the water table over distance'), nfld('n', 'Effective porosity', 'min="0" max="1"')) +
      row(nfld('x', 'Distance to the well (m)', 'min="0"'), nfld('a', 'Dispersivity (m)', 'min="0"', 'often taken near a tenth of the distance'), nfld('Kd', 'Partition coefficient K_d (mL/g)', 'min="0"', '0 if it does not stick')) + row(nfld('rb', 'Dry bulk density (g/cm³)', 'min="0"'), nfld('hl', 'Half-life (years, optional)', 'min="0"')),
    help: ['## Three speeds', '', 'Darcy\'s law gives $q = Ki$, a volume of water for each square meter of ground. The water itself moves faster, because it has only the pores to move in: $v = Ki/n$. A substance that spends part of its time stuck to grains moves more slowly than the water by the **retardation factor** $R = 1 + \\rho_b K_d/n$.', '',
      '## Spreading', '', 'Water in different pores takes paths of different lengths, so a sharp front smears out. With the dispersion coefficient $D = \\alpha v$, the concentration downstream of a steady source rises along a smooth curve (Ogata and Banks, 1961), and the first traces arrive well before the average.', '', 'If it decays, the share that survives the trip is $e^{-\\lambda x/v_c}$: a rough figure that leaves out the spreading.', '',
      'One layer, one direction, one constant source: enough to see what matters most, and never enough to judge a real site.'].join('\n'),
    compute(p, W) {
      const K = pos(p.K, 'the conductivity'), i = pos(p.i, 'the gradient'), n = need(p.n, 'the porosity', 0.001, 1), x = pos(p.x, 'the distance'), a = pos(p.a, 'the dispersivity'), Kd = need(p.Kd, 'the partition coefficient', 0), rb = pos(p.rb, 'the bulk density'), hl = opt(p.hl, 0);
      const v = K * i / n, R = E.retardation(Kd, rb, n), vc = v / R, D = a * vc, tt = x / vc, yr = 365.25, keep = hl > 0 ? Math.pow(0.5, tt / yr / hl) : 1, c = (t) => keep * E.ogataBanks(x, t, vc, D), pts = [], tm = 3 * tt;
      for (let k = 1; k <= 80; k++) { const t = tm * k / 80; pts.push({ x: t / yr, y: 100 * c(t) }); }
      const first = E.bisect((t) => c(t) / keep - 0.01, tt * 1e-3, tt * 3);
      return { html: stats([stat(sig(v, 3), 'm/day, speed of the water'), stat(num(R, 2), 'retardation factor'), stat(sig(tt / yr, 3), 'years, average arrival'), stat(sig(first / yr, 3), 'years until 1% of the source strength')].concat(hl > 0 ? [stat(num(100 * keep, keep < 0.1 ? 2 : 0) + '%', 'survives decay on the way')] : [])) +
        '<div class="sim-eq">' + tex('v = \\frac{' + pyf(K) + '\\times ' + pyf(i) + '}{' + pyf(n) + '} = ' + sigText(v, 3) + '\\ \\text{m/day}') + tex('R = 1 + \\frac{' + pyf(rb) + '\\times ' + pyf(Kd) + '}{' + pyf(n) + '} = ' + num(R, 2)) + '</div>' +
        Vz.lineChart({ W: W, label: 'Concentration at the well over time', legend: false, x: { min: 0, max: tm / yr, ticks: ticksFor(0, tm / yr, W), title: 'Years since the source began' }, y: { ticks: Vz.niceTicks(0, Math.max(100 * keep, 1e-6), 4), fmt: (y) => tf(y) + '%', title: 'Share of the source strength' }, vrefs: [{ x: tt / yr, label: 'average arrival', low: true }], series: [{ name: 'concentration', cls: 's1', pts: pts }] }) +
        note('Conductivity is the great unknown. It varies by factors of ten within one site, and the arrival time varies with it: try half and double.'),
        python: ['import earth', '', 'v = earth.seepage_velocity(' + [K, i, n].map(pyf).join(', ') + ')', 'R = earth.retardation(' + [Kd, rb, n].map(pyf).join(', ') + ')', 'vc = v / R', 'print(f"water {v:.3f} m/day, R {R:.2f}, arrival {' + pyf(x) + ' / vc / 365.25:.1f} years")', 'for years in (' + [0.5, 1, 1.5, 2].map((k) => pyf(+(k * tt / yr).toPrecision(3))).join(', ') + '):', '    print(years, round(earth.ogata_banks(' + pyf(x) + ', years * 365.25, vc, ' + pyf(a) + ' * vc), 3))'].join('\n') };
    },
  };

  // =====================================================================================================================
  // 13. moist air
  // =====================================================================================================================
  const AIR = {
    name: 'air', title: 'Moist air',
    summary: 'Every common measure of the moisture in air from a temperature and a dew point or a relative humidity, the height of cloud base, and how the air feels.',
    defaults: { T: 29, by: 'Td', Td: 21, rh: 60, p: 1005, wind: 3 }, fields: ['T', 'by', 'Td', 'rh', 'p', 'wind'], numeric: ['T', 'Td', 'rh', 'p', 'wind'],
    form: row(nfld('T', 'Temperature (°C)', ''), sel('by', 'Moisture given as', [['Td', 'dew point'], ['rh', 'relative humidity']]), nfld('p', 'Pressure (hPa)', 'min="0"')) + row(when('by', 'Td', nfld('Td', 'Dew point (°C)', '')), when('by', 'rh', nfld('rh', 'Relative humidity (%)', 'min="0" max="100"')), nfld('wind', 'Wind (m/s)', 'min="0"', 'for wind chill')),
    help: ['## One quantity, many names', '', 'The amount of water vapor can be given as a **vapor pressure** $e$, a **mixing ratio** (grams of vapor for each kilogram of dry air) or a **dew point** (the temperature at which the air, cooled at the same pressure, becomes saturated). Relative humidity is different: it compares the vapor with the most the air could hold, $RH = e/e_s(T)$, so it falls on a warming morning while the amount of vapor stays the same.', '',
      'The saturation vapor pressure is Bolton\'s (1980) formula, $e_s = 6.112\\,\\exp\\!\\left(\\dfrac{17.67\\,T}{T + 243.5}\\right)$ hPa with $T$ in °C.', '', '## Lifting', '', 'Lifted air cools at 9.8 °C/km until it is saturated, at the **lifted condensation level**. A handy rule puts cloud base 125 m up for each degree between temperature and dew point.', '',
      '## How it feels', '', 'The heat index and wind chill are the U.S. National Weather Service formulas. In a heat wave the danger grows with the dew point, because sweat cannot evaporate. Heat stroke is an emergency: call 911 or your local number.'].join('\n'),
    compute(p, W) {
      const T0 = need(p.T, 'the temperature', -60, 60), pr = need(p.p, 'the pressure', 300, 1100), es = E.satVapor(T0), rhIn = p.by === 'rh' ? need(p.rh, 'the relative humidity', 0.5, 100) : null, Td = rhIn != null ? E.dewPoint(es * rhIn / 100) : need(p.Td, 'the dew point', -80, 60);
      if (Td > T0 + 1e-9) throw new Error('A dew point cannot be higher than the temperature.');
      const e = E.satVapor(Td), rh = 100 * e / es, w = E.mixingRatio(e, pr), L = E.lcl(T0, Td, pr), tw = E.wetBulb(T0, Td, pr), z = E.R_DRY * (E.virtualTemperature((T0 + L[1]) / 2, w) + 273.15) / E.GRAVITY * Math.log(pr / L[0]), F = T0 * 9 / 5 + 32, mph = opt(p.wind, 0) * 2.23694, feel = [];
      if (F >= 80) feel.push(['Heat index', num((E.heatIndex(F, rh) - 32) * 5 / 9, 1) + ' °C (' + num(E.heatIndex(F, rh), 0) + ' °F)']);
      if (F <= 50 && mph >= 3) feel.push(['Wind chill', num((E.windChill(F, mph) - 32) * 5 / 9, 1) + ' °C (' + num(E.windChill(F, mph), 0) + ' °F)']);
      const pts = []; for (let t = -20; t <= 45; t++) pts.push({ x: t, y: E.mixingRatio(E.satVapor(t), pr) });
      return { html: stats([stat(num(rh, 0) + '%', 'relative humidity'), stat(num(Td, 1) + ' °C', 'dew point'), stat(num(w, 1), 'g/kg, mixing ratio'), stat(num(tw, 1) + ' °C', 'wet-bulb temperature'), stat(num(z, 0), 'm above here, lifted condensation level'), stat(num(E.cloudBase(T0, Td), 0), 'm, by the 125 m rule')]) +
        table(['Quantity', 'Value'], [['Vapor pressure, saturation vapor pressure', num(e, 2) + ' hPa, ' + num(es, 2) + ' hPa'], ['Saturation mixing ratio', num(E.mixingRatio(es, pr), 1) + ' g/kg'], ['Virtual temperature', num(E.virtualTemperature(T0, w), 1) + ' °C'], ['Density of the air', E.airDensity(pr, T0, w).toFixed(3) + ' kg/m³'], ['Potential temperature', num(E.potentialTemperature(T0, pr), 1) + ' K'], ['Equivalent potential temperature', num(E.thetaE(T0, Td, pr), 1) + ' K'], ['Condensation level', num(L[0], 0) + ' hPa, ' + num(L[1], 1) + ' °C']].concat(feel)) +
        Vz.lineChart({ W: W, label: 'Saturation mixing ratio against temperature', legend: false, x: { min: -20, max: 45, ticks: ticksFor(-20, 45, W, 7), title: 'Temperature (°C)' }, y: { ticks: Vz.niceTicks(0, 70, 4), fmt: (v) => String(v), title: 'Vapor (g/kg)' }, series: [{ name: 'saturated', cls: 's1', pts: pts.filter((q) => q.y <= 80) }, { name: 'your air', cls: 's2', noLine: true, markers: true, pts: [{ x: T0, y: w, tip: 'Your air' }, { x: Td, y: w, tip: 'Cooled to its dew point' }] }] }) + note('Curve: the most vapor air can hold at this pressure. Your air is the dot on the right; cool it at the same pressure and it meets the curve at its dew point.'),
        python: ['import earth', '', 'T, Td, p = ' + [T0, +Td.toFixed(3), pr].map(pyf).join(', '), 'print(f"{earth.relative_humidity(T, Td):.0f}% humidity, {earth.mixing_ratio(earth.saturation_vapor_pressure(Td), p):.1f} g/kg")', 'print("condensation level (hPa, deg C):", earth.lcl(T, Td, p))', 'print("wet bulb:", round(earth.wet_bulb(T, Td, p), 1))', 'print("theta-e:", round(earth.equivalent_potential_temperature(T, Td, p), 1), "K")'].join('\n') };
    },
  };

  // =====================================================================================================================
  // 14. soundings
  // =====================================================================================================================
  const SKEW = { k: 'skewt', x: 46, y: 10, w: 342, h: 330, gx: [46, 88.75, 131.5, 174.25, 217, 259.75, 302.5, 345.25, 388], gy: [333.15, 310.34, 283.1, 235.87, 204.56, 164.18, 138.6, 107.28, 66.9, 10],
    tx: [[-40, 46], [-20, 131.5], [0, 217], [20, 302.5], [40, 388]].map((q) => [String(q[0]).replace('-', MINUS), q[1], 350, 'middle', 11, 0]).concat([[1000, 333.15], [850, 310.34], [700, 283.1], [500, 235.87], [400, 204.56], [300, 164.18], [200, 107.28], [150, 66.9], [100, 12]].map((q) => [String(q[0]), 41, q[1], 'end', 11, 0]), [['Temperature (°C)', 217, 364, 'middle', 11, 0], ['Pressure (hPa)', 5, 175, 'middle', 11, -90]]) };
  const onSkew = (t, pr) => { const v = Math.log(1050 / pr) / Math.log(10.5); return [r2(SKEW.x + SKEW.w * (t + 40) / 80 + v * SKEW.h), r2(SKEW.y + SKEW.h * (1 - v))]; };
  const SOUNDING = {
    name: 'sounding', title: 'Soundings',
    summary: 'A skew-T diagram of a sounding you type, with a parcel lifted from its lowest level: where cloud forms, where the parcel rises on its own, and how much energy it gains.',
    defaults: { s: '1000 30 22\n925 24 20\n850 19 15\n700 8 -2\n500 -11 -26\n400 -22 -38\n300 -37 -52\n250 -47 -60\n200 -56 -68\n150 -62 -76\n100 -66 -82' }, fields: ['s'], numeric: [],
    form: row(area('s', 'Levels: pressure (hPa), temperature (°C), dew point (°C), from the ground up', 11, 'One level on each line. The sounding filled in is invented.')),
    help: ['## Reading a skew-T', '', 'Pressure falls upward on a logarithmic scale. Lines of equal temperature lean to the right. The red line is the temperature of the air, the green line its dew point: where they nearly touch the air is close to saturated, and a wide gap means dry air.', '', '## The parcel', '', 'The dashed line follows a parcel lifted from the lowest level. It cools along a dry adiabat until it is saturated, at the **lifted condensation level** (LCL), and along a moist adiabat after that. Where it becomes warmer than the air around it, at the **level of free convection** (LFC), it rises on its own, until the **equilibrium level** (EL).', '',
      'The area between the parcel and the air where the parcel is warmer is **CAPE**, the energy it can gain; the area where it is colder below the LFC is **CIN**, the push it needs first. The greatest upward speed the energy could give is $\\sqrt{2\\,\\text{CAPE}}$; mixing and the weight of rain keep real storms to about half of it.', '',
      'CAPE is an ingredient and not a forecast: it says what a storm could use if one starts. For real weather see your national weather service.'].join('\n'),
    compute(p) {
      const v = rowsOf(p.s, 'the levels', 3, 3), P = v.map((q) => q[0]), TT = v.map((q) => q[1]), DD = v.map((q) => q[2]);
      for (let k = 0; k < v.length; k++) { if (k && !(P[k] < P[k - 1])) throw new Error('Pressure must fall from one line to the next (look at ' + P[k] + ').'); if (DD[k] > TT[k]) throw new Error('At ' + P[k] + ' hPa the dew point is higher than the temperature.'); if (P[k] > 1050 || P[k] < 100) throw new Error('Pressures run from 1050 to 100 hPa here (found ' + P[k] + ').'); }
      const c = E.cape(P, TT, DD), par = [], L = E.lcl(TT[0], DD[0], P[0]); let tm = L[1], pm = L[0];
      for (let pr = P[0]; pr > P[P.length - 1]; pr -= 10) { if (pr >= L[0]) par.push(onSkew(E.parcel(TT[0], DD[0], P[0], pr), pr)); else { if (par.length && pm === L[0]) par.push(onSkew(L[1], L[0])); tm = E.moistAdiabat(tm, pm, pr); pm = pr; par.push(onSkew(tm, pr)); } }
      // precipitable water: the integral of the mixing ratio (as specific humidity) over pressure
      const sp = (t, q) => { const w = E.mixingRatio(E.satVapor(t), q) / 1000; return w / (1 + w); }; let pw = 0; for (let k = 0; k < v.length - 1; k++) pw += (sp(DD[k], P[k]) + sp(DD[k + 1], P[k + 1])) / 2 * (P[k] - P[k + 1]) * 100 / E.GRAVITY;
      const shapes = [SKEW, { k: 'pline', pts: v.map((q) => onSkew(q[1], q[0])), weight: 4, tone: 'red' }, { k: 'pline', pts: v.map((q) => onSkew(q[2], q[0])), weight: 4, tone: 'green' }, { k: 'pline', pts: par, weight: 2, dash: true }];
      const lapse = v.slice(1).map((q, k) => { const Tv = (E.virtualTemperature(TT[k], E.mixingRatio(E.satVapor(DD[k]), P[k])) + E.virtualTemperature(q[1], E.mixingRatio(E.satVapor(q[2]), q[0]))) / 2, dz = E.layerThickness(P[k], q[0], Tv); return [P[k] + ' to ' + q[0], num(dz, 0), num((TT[k] - q[1]) / dz * 1000, 1), (TT[k] - q[1]) / dz * 1000 > 9.8 ? 'absolutely unstable' : (TT[k] - q[1]) / dz * 1000 > E.moistLapseRate((TT[k] + q[1]) / 2, (P[k] + q[0]) / 2) ? 'conditionally unstable' : TT[k] < q[1] ? 'inversion: very stable' : 'stable']; });
      return { html: stats([stat(num(c.cape, 0), 'J/kg, CAPE'), stat(num(c.cin, 0), 'J/kg, CIN'), stat(num(c.lcl, 0), 'hPa, condensation level'), stat(c.lfc == null ? '–' : num(c.lfc, 0), 'hPa, free convection'), stat(c.el == null ? '–' : num(c.el, 0), c.el == null && c.lfc != null ? 'hPa, equilibrium level: above the top of this sounding' : 'hPa, equilibrium level'), stat(num(pw, 0), 'mm, precipitable water')]) +
        note(c.cape < 1 ? 'The parcel never becomes warmer than the air around it: lifted from the ground, it would sink back.' : 'If all of it turned into motion, CAPE would give an upward speed of ' + num(Math.sqrt(2 * c.cape), 0) + ' m/s; real updrafts reach about half.') + fig(400, 374, 'Temperature (red), dew point (green) and the lifted parcel (dashed)', shapes) +
        table(['Layer (hPa)', 'Thickness (m)', 'Lapse rate (°C/km)', 'Stability'], lapse),
        python: ['import earth', '', 'p = ' + pyl(P), 't = ' + pyl(TT), 'td = ' + pyl(DD), 'print(earth.cape(p, t, td))', 'print("condensation level (hPa, deg C):", earth.lcl(t[0], td[0], p[0]))'].join('\n') };
    },
  };

  // =====================================================================================================================
  // 15. wind
  // =====================================================================================================================
  const WIND = {
    name: 'wind', title: 'Wind',
    summary: 'The wind that balances a pressure gradient, how a curved path changes it, how it grows with height over a temperature gradient, and whether Earth\'s rotation matters at all.',
    defaults: { dp: 8, L: 500, lat: 45, rho: 1.2, R: 800, cur: 'low', dT: 12, dL: 1000 }, fields: ['dp', 'L', 'lat', 'rho', 'R', 'cur', 'dT', 'dL'], numeric: ['dp', 'L', 'lat', 'rho', 'R', 'dT', 'dL'],
    form: row(nfld('dp', 'Pressure difference (hPa)', 'min="0"'), nfld('L', 'over a distance of (km)', 'min="0"'), nfld('lat', 'Latitude (°)', '', 'south negative'), nfld('rho', 'Air density (kg/m³)', 'min="0"')) +
      row(sel('cur', 'Curving around a', [['low', 'low (cyclone)'], ['high', 'high (anticyclone)']]), nfld('R', 'Radius of the curve (km)', 'min="0"')) + row(nfld('dT', 'Temperature difference (°C)', '', 'warm side minus cold side'), nfld('dL', 'over a distance of (km)', 'min="0"')),
    help: ['## Balance', '', 'Away from the ground and the equator the wind settles where the pressure gradient force and the Coriolis force cancel. It blows along the isobars, with low pressure on its left in the Northern Hemisphere and on its right in the Southern:', '', '$$V_g = \\frac{1}{\\rho f}\\frac{\\Delta p}{\\Delta n}, \\qquad f = 2\\Omega\\sin\\varphi.$$', '',
      'On a curved path part of the force turns the air. Around a low the wind is slower than geostrophic, around a high faster, and the gradient around a high has a limit: beyond it no balanced flow exists.', '', '## Thermal wind', '', 'Where the air is colder on one side, pressure falls faster with height there, so the gradient and the wind grow upward. The change of the geostrophic wind between two pressure levels is', '', '$$\\Delta V = \\frac{R_d}{f}\\,\\frac{\\Delta T}{\\Delta n}\\ln\\frac{p_1}{p_2}.$$', '', '## Rossby number', '', '$Ro = V/(fL)$ compares turning with acceleration. Far below 1 the balance is good; near 1 or above (a tornado, a sea breeze, a bathtub) it is not.'].join('\n'),
    compute(p, W) {
      const dp = pos(p.dp, 'the pressure difference'), L = pos(p.L, 'the distance'), la = need(p.lat, 'the latitude', -90, 90), rho = pos(p.rho, 'the density'), R = pos(p.R, 'the radius'), dT = need(p.dT, 'the temperature difference'), dL = pos(p.dL, 'the distance of the temperature difference');
      if (Math.abs(la) < 5) throw new Error('Within about 5° of the equator the Coriolis force is too weak for this balance. Choose a higher latitude.');
      const g = dp * 100 / (L * 1000), vg = E.geostrophic(g, la, rho); let vr = null, why = '';
      try { vr = E.gradientWind(vg, R, la, p.cur === 'low'); } catch (e) { why = 'No balanced flow exists around a high this tight with this gradient.'; }
      const vt = E.thermalWind(dT, dL, la, 1000, 500), pts = []; for (let k = 10; k <= 85; k++) pts.push({ x: k, y: E.geostrophic(g, k, rho) });
      const top = Math.min(pts[0].y, 4 * vg + 10);
      return { html: stats([stat(num(vg, 1), 'm/s, geostrophic wind'), stat(num(vg / 0.514444, 0), 'knots'), stat(vr == null ? '–' : num(vr, 1), 'm/s, around the ' + p.cur), stat(sig(E.rossbyNumber(vg, L, la), 2), 'Rossby number'), stat(num(vt, 1), 'm/s more at 500 hPa than at 1000')]) + (why ? note(why) : '') +
        '<div class="sim-eq">' + tex('V_g = \\frac{' + num(dp * 100, 0).replace(',', '{,}') + '\\ \\text{Pa} / ' + num(L * 1000, 0).replace(/,/g, '{,}') + '\\ \\text{m}}{(' + pyf(rho) + ')(' + sigText(Math.abs(E.coriolis(la)), 3).replace('×', '\\times').replace('^' + MINUS + '4', '^{-4}').replace('^' + MINUS + '5', '^{-5}') + ')} = ' + num(vg, 1) + '\\ \\text{m/s}') + '</div>' +
        Vz.lineChart({ W: W, label: 'Geostrophic wind of the same gradient at other latitudes', legend: false, x: { min: 10, max: 85, ticks: [10, 30, 45, 60, 85].map((v) => ({ v: v, label: v + '°' })), title: 'Latitude' }, y: { ticks: Vz.niceTicks(0, top, 4), fmt: (v) => tf(v), title: 'Wind (m/s)' }, series: [{ name: 'wind', cls: 's1', pts: pts.filter((q) => q.y <= Vz.niceTicks(0, top, 4).slice(-1)[0]) }, { name: 'here', cls: 's2', noLine: true, markers: true, pts: Math.abs(la) >= 10 && Math.abs(la) <= 85 ? [{ x: Math.abs(la), y: vg, tip: num(vg, 1) + ' m/s' }] : [] }] }) +
        note('Within about a kilometer of the ground friction slows the wind and turns it across the isobars toward the low.'),
        python: ['import earth', '', 'gradient = ' + pyf(dp) + ' * 100 / ' + pyf(L * 1000) + '      # Pa per m', 'vg = earth.geostrophic(gradient, ' + pyf(la) + ', density=' + pyf(rho) + ')', 'print(f"geostrophic {vg:.1f} m/s")', 'print(f"around the ' + p.cur + ' {earth.gradient_wind(vg, ' + pyf(R) + ', ' + pyf(la) + ', low=' + (p.cur === 'low' ? 'True' : 'False') + '):.1f} m/s")', 'print(f"thermal wind {earth.thermal_wind(' + [dT, dL, la].map(pyf).join(', ') + ', 1000, 500):.1f} m/s, 1000 to 500 hPa")'].join('\n') };
    },
  };

  // =====================================================================================================================
  // 16. smoke plumes
  // =====================================================================================================================
  const CLASSES = [['A', 'A: strong sun, light wind'], ['B', 'B: moderate sun, light wind'], ['C', 'C: slight sun or more wind'], ['D', 'D: overcast or windy, day or night'], ['E', 'E: night, some cloud'], ['F', 'F: clear, calm night']];
  const SMOKE = {
    name: 'smoke', title: 'Smoke plumes',
    summary: 'The concentration of smoke at the ground downwind of a steady stack, for each kind of air from a sunny afternoon to a clear, still night.',
    defaults: { Q: 60, u: 4, H: 60, s: 'D' }, fields: ['Q', 'u', 'H', 's'], numeric: ['Q', 'u', 'H'],
    form: row(nfld('Q', 'Emission rate (g/s)', 'min="0"'), nfld('u', 'Wind (m/s)', 'min="0"'), nfld('H', 'Effective stack height (m)', 'min="0"', 'the stack plus the rise of its hot smoke')) + row(sel('s', 'Stability class', CLASSES)),
    help: ['## A plume as a bell curve', '', 'Eddies spread smoke sideways and up and down, so across the plume its concentration looks like a bell curve that widens downwind. At the ground, straight downwind,', '', '$$c = \\frac{Q}{\\pi u \\sigma_y \\sigma_z}\\exp\\!\\left(-\\frac{H^2}{2\\sigma_z^2}\\right).$$', '', 'The spreads $\\sigma_y$ and $\\sigma_z$ grow with distance, fast in sunny, churning air (class A) and slowly on a clear, still night (class F). The page uses the curves of Briggs (1973) for open country.', '',
      'So a tall stack in stable air sends its smoke far away nearly undiluted, high above the ground; in unstable air some comes down close by. The result is an average over about an hour on flat land with steady wind. It is a teaching model and no basis for a decision about anyone\'s health: air agencies measure, and use far better models.'].join('\n'),
    compute(p, W) {
      const Q = pos(p.Q, 'the emission rate'), u = pos(p.u, 'the wind'), H = pos(p.H, 'the stack height'), f = (s, x) => { const z = E.plumeSpread(x, s); return E.plume(Q, u, z[0], z[1], H) * 1e6; }, xs = []; for (let k = 0; k <= 160; k++) xs.push(Math.pow(10, 1.7 + 3.0 * k / 160));
      const best = (s) => xs.reduce((a, x) => { const c = f(s, x); return c > a.c ? { x: x, c: c } : a; }, { x: 0, c: -1 }), b = best(p.s), comp = p.s === 'A' ? 'D' : p.s === 'F' ? 'D' : p.s === 'D' ? 'B' : 'F', all = CLASSES.map((q) => { const m = best(q[0]); return ['<b>' + q[0] + '</b>' + (q[0] === p.s ? ' (yours)' : ''), sig(m.c, 3), m.x >= 49000 ? 'beyond 50 km' : num(m.x / 1000, 1) + ' km', sig(f(q[0], 2000), 2)]; });
      const lx = Math.log10, top = Math.max(b.c, best(comp).c);
      return { html: stats([stat(sig(b.c, 3), 'µg/m³, highest at the ground'), stat(num(b.x / 1000, 1), 'km downwind of the stack'), stat(sig(f(p.s, 1000), 2), 'µg/m³ at 1 km'), stat(sig(f(p.s, 10000), 2), 'µg/m³ at 10 km')]) +
        Vz.lineChart({ W: W, label: 'Ground-level concentration downwind', x: { min: lx(50), max: lx(50000), ticks: [100, 1000, 10000].map((v) => ({ v: lx(v), label: v >= 1000 ? v / 1000 + ' km' : v + ' m' })), title: 'Distance downwind (logarithmic)' }, y: { ticks: Vz.niceTicks(0, top, 4), fmt: (v) => tf(v), title: 'µg/m³ at the ground' }, series: [{ name: 'class ' + p.s, cls: 's1', pts: xs.map((x) => ({ x: lx(x), y: f(p.s, x) })) }, { name: 'class ' + comp + ', to compare', cls: 's2', dash: true, pts: xs.map((x) => ({ x: lx(x), y: f(comp, x) })) }] }) +
        table(['Class', 'Highest at the ground (µg/m³)', 'Where', 'At 2 km (µg/m³)'], all),
        python: ['import earth', '', 'for x in (500, 1000, 2000, 5000, 10000):', "    sy, sz = earth.plume_spread(x, '" + p.s + "')", '    c = earth.plume(' + pyf(Q) + ', ' + pyf(u) + ', sy, sz, ' + pyf(H) + ')      # g per m3', '    print(x, "m", round(c * 1e6, 2), "micrograms per m3")'].join('\n') };
    },
  };

  // =====================================================================================================================
  // 17. sunlight
  // =====================================================================================================================
  const dayName = (d) => { const t = new Date(Date.UTC(2001, 0, Math.round(d))); return MONTHS[t.getUTCMonth()].slice(0, 3) + ' ' + t.getUTCDate(); };
  // the Sun's longitude for a day of the year, by Kepler's equation with today's orbit (March equinox near day 79.3)
  function sunLongitude(day) {
    const e = 0.0167, peri = 283, nu2M = (nu) => { const E0 = 2 * Math.atan(Math.sqrt((1 - e) / (1 + e)) * Math.tan(nu / 2)); return E0 - e * Math.sin(E0); }, M0 = nu2M(E.rad(-peri + 360));
    let M = M0 + 2 * Math.PI * (day - 79.3) / 365.2422, x = M; for (let k = 0; k < 20; k++) x = M + e * Math.sin(x);
    return E.mod(E.deg(2 * Math.atan(Math.sqrt((1 + e) / (1 - e)) * Math.tan(x / 2))) + peri, 360);
  }
  const SUN = {
    name: 'sun', title: 'Sunlight',
    summary: 'Day length, the height of the noon Sun and the sunlight that reaches the top of the air at any latitude and date, and what a different orbit would change.',
    defaults: { lat: 40, day: 172, e: 0.0167, ob: 23.44, pe: 283 }, fields: ['lat', 'day', 'e', 'ob', 'pe'], numeric: ['lat', 'day', 'e', 'ob', 'pe'],
    form: row(nfld('lat', 'Latitude (°)', '', 'south negative'), nfld('day', 'Day of the year', 'min="1" max="365"', '80 March equinox, 172 June solstice, 355 December solstice')) +
      row(nfld('e', 'Eccentricity of the orbit', 'min="0" max="0.1"', 'today 0.0167; past range 0 to 0.06'), nfld('ob', 'Tilt of the axis (°)', 'min="0" max="60"', 'today 23.44; past range 22.1 to 24.5'), nfld('pe', 'Longitude of perihelion (°)', 'min="0" max="360"', 'today 283: closest in early January')),
    help: ['## Why there are seasons', '', 'Earth is closest to the Sun in early January, in the middle of the northern winter, so distance is not the reason. The axis is tilted, and the hemisphere that leans toward the Sun has longer days and a higher Sun. Both raise the sunlight that a level square meter receives in a day:', '',
      '$$Q = \\frac{S_0}{\\pi}\\left(\\frac{a}{r}\\right)^2\\left(h_0\\,s + c\\sin h_0\\right),$$', '', 'with $s = \\sin\\varphi\\sin\\delta$, $c = \\cos\\varphi\\cos\\delta$, $\\delta$ the declination of the Sun and $h_0$ half the length of the day as an angle. At the solstice the pole gets more in 24 hours than the equator.', '', '## Orbits and ice ages', '',
      'Over tens of thousands of years the pull of the other planets changes the shape of the orbit (about 100,000 and 400,000 years), the tilt (41,000) and the season of closest approach (about 19,000 to 23,000). The total for the year hardly changes; its share among seasons and latitudes does. Sunlight at 65° N in June is the usual yardstick, because snow that survives the summer there can grow into an ice sheet.', '',
      'This is light at the top of the air. Clouds and haze let about half of it through to the ground.'].join('\n'),
    compute(p, W) {
      const la = need(p.lat, 'the latitude', -90, 90), day = need(p.day, 'the day of the year', 1, 365), e = need(p.e, 'the eccentricity', 0, 0.1), ob = need(p.ob, 'the tilt', 0, 60), pe = need(p.pe, 'the longitude of perihelion', 0, 360), now = Math.abs(e - 0.0167) < 1e-9 && Math.abs(ob - 23.44) < 1e-9 && Math.abs(pe - 283) < 1e-9;
      const q = (lam, own) => (own ? E.insolation(la, lam, e, ob, pe) : E.insolation(la, lam)), lam = sunLongitude(day), noon = E.noonSun(la, day), dl = E.dayLength(la, day), A = [], B = [];
      for (let d = 1; d <= 365; d += 4) { const L = sunLongitude(d); A.push({ x: d, y: q(L, false) }); B.push({ x: d, y: q(L, true) }); }
      const j65 = E.insolation(65, 90, e, ob, pe), j0 = E.insolation(65, 90);
      return { html: stats([stat(num(q(lam, !now), 0), 'W/m², averaged over this day'), stat(num(dl, 1), 'hours of daylight'), stat(num(noon, 1) + '°', noon > 0 ? 'height of the Sun at noon' : 'below the horizon at noon'), stat(dayName(day), 'day ' + num(day, 0) + ' of the year')]) + (now ? '' : note('Day length and noon Sun are for today\'s tilt; the sunlight uses your orbit.')) +
        Vz.lineChart({ W: W, label: 'Daily sunlight through the year at latitude ' + la, x: { min: 1, max: 365, ticks: (W < 600 ? [1, 91, 182, 274] : [1, 60, 121, 182, 244, 305]).map((d) => ({ v: d, label: dayName(d).split(' ')[0] })), title: 'Month' }, y: { ticks: Vz.niceTicks(0, Math.max.apply(null, A.concat(B).map((v) => v.y)), W < 600 ? 4 : 5), fmt: (v) => tf(v), title: 'W/m², top of the air' }, vrefs: [{ x: day, label: '' }],
          series: [{ name: 'today\'s orbit', cls: 's1', pts: A }].concat(now ? [] : [{ name: 'your orbit', cls: 's2', dash: true, pts: B }]) }) +
        note('At 65° N on the June solstice: ' + num(j65, 0) + ' W/m²' + (now ? ' with today\'s orbit.' : ', against ' + num(j0, 0) + ' with today\'s orbit (' + (j65 >= j0 ? '+' : MINUS) + num(Math.abs(j65 - j0), 0) + ').')) +
        table(['Latitude', 'June solstice (W/m²)', 'December solstice (W/m²)', 'Day length in June (h)'], [90, 60, 30, 0, -30, -60, -90].map((x) => [x === 0 ? 'Equator' : Math.abs(x) + '° ' + (x > 0 ? 'N' : 'S'), num(E.insolation(x, 90, e, ob, pe), 0), num(E.insolation(x, 270, e, ob, pe), 0), num(E.dayLength(Math.max(-89.9, Math.min(89.9, x)), 172), 1)])),
        python: ['import earth', '', 'lat, day = ' + pyf(la) + ', ' + pyf(day), 'print(f"{earth.day_length(lat, day):.1f} h of daylight, noon Sun {earth.noon_sun(lat, day):.1f} degrees up")', 'print("June solstice:", round(earth.insolation(lat, 90, ' + [e, ob, pe].map(pyf).join(', ') + ')), "W/m2")', 'print("65 N in June:", round(earth.insolation(65, 90, ' + [e, ob, pe].map(pyf).join(', ') + ')), "W/m2")'].join('\n') };
    },
  };

  // =====================================================================================================================
  // 18. waves and tides
  // =====================================================================================================================
  const WAVES = {
    name: 'waves', title: 'Waves and tides',
    summary: 'The length and speed of a wave at any depth, from ripples to tsunamis, or a tide built from its main constituents.',
    defaults: { mode: 'wave', per: 10, h: 8, M2: 1.2, S2: 0.4, K1: 0.3, O1: 0.2, pS: 40, pK: 120, pO: 100 }, fields: ['mode', 'per', 'h', 'M2', 'S2', 'K1', 'O1', 'pS', 'pK', 'pO'], numeric: ['per', 'h', 'M2', 'S2', 'K1', 'O1', 'pS', 'pK', 'pO'],
    form: row(sel('mode', 'Show', [['wave', 'a wave of one period'], ['tide', 'a tide']])) + when('mode', 'wave', row(nfld('per', 'Period (s)', 'min="0"', 'wind waves 3 to 20; a tsunami 600 to 3,000'), nfld('h', 'Water depth (m)', 'min="0"'))) +
      when('mode', 'tide', row(nfld('M2', 'M₂ amplitude (m)', 'min="0"', 'Moon, 12.42 h'), nfld('S2', 'S₂ amplitude (m)', 'min="0"', 'Sun, 12.00 h'), nfld('K1', 'K₁ amplitude (m)', 'min="0"', '23.93 h'), nfld('O1', 'O₁ amplitude (m)', 'min="0"', '25.82 h')) + row(nfld('pS', 'S₂ phase (°)', ''), nfld('pK', 'K₁ phase (°)', ''), nfld('pO', 'O₁ phase (°)', ''))),
    help: ['## Waves', '', 'A wave keeps its period as it travels. Its length follows from the period and the depth:', '', '$$L = \\frac{gT^2}{2\\pi}\\tanh\\frac{2\\pi h}{L}.$$', '', 'In water deeper than half its length a wave does not feel the bottom, and long waves outrun short ones. In water shallower than a twentieth of its length only depth matters, $c = \\sqrt{gh}$, and every wave travels at the same speed. A tsunami is hundreds of kilometers long, so the deepest ocean is shallow water to it: it crosses at the speed of a jet and slows and grows near shore. **On a coast, if the ground shakes strongly or for a long time, go to high ground at once.**', '',
      'Energy travels at the **group speed**: half the speed of the crests in deep water, all of it in shallow.', '', '## Tides', '', 'The tide at a port is a sum of cosines, one for each rhythm of the Moon and the Sun. M₂ and S₂ drift in and out of step every 14.8 days, which makes spring and neap tides. K₁ and O₁ come once a day and make one high tide of the day higher than the other. The amplitudes and phases are measured at each port; the ones filled in are invented. Never use this page for navigation.'].join('\n'),
    compute(p, W) {
      if (p.mode === 'tide') {
        const con = [['M2', need(p.M2, 'the M₂ amplitude', 0), 0], ['S2', need(p.S2, 'the S₂ amplitude', 0), need(p.pS, 'the S₂ phase')], ['K1', need(p.K1, 'the K₁ amplitude', 0), need(p.pK, 'the K₁ phase')], ['O1', need(p.O1, 'the O₁ amplitude', 0), need(p.pO, 'the O₁ phase')]], tot = E.sum(con.map((c) => c[1])); if (!(tot > 0)) throw new Error('Give at least one constituent an amplitude.');
        const f = (t) => E.tide(t, con), ser = (a, b, n) => { const o = []; for (let k = 0; k <= n; k++) { const t = a + (b - a) * k / n; o.push({ x: t / 24, y: f(t) }); } return o; }, turns = []; for (let t = 0.1; t < 48; t += 0.1) { const a = f(t - 0.1), b = f(t), c = f(t + 0.1); if ((b >= a && b > c) || (b <= a && b < c)) turns.push([t, b]); }
        const F = (p.K1 * 1 + p.O1 * 1) / ((p.M2 * 1 + p.S2 * 1) || 1e-9), chart = (pts, x1, lab) => Vz.lineChart({ W: W, label: lab, legend: false, x: { min: 0, max: x1, ticks: ticksFor(0, x1, W, 8), title: 'Days' }, y: { ticks: yTicks(-tot, tot, W), fmt: (v) => tf(v).replace('-', MINUS), title: 'Height (m)' }, series: [{ name: 'tide', cls: 's1', pts: pts }] });
        return { html: stats([stat(num(2 * (con[0][1] + con[1][1]), 2), 'm, largest twice-daily range (spring)'), stat(num(2 * Math.abs(con[0][1] - con[1][1]), 2), 'm, smallest (neap)'), stat(num(F, 2), 'form number: ' + (F < 0.25 ? 'twice a day' : F < 1.5 ? 'mixed, mostly twice a day' : F < 3 ? 'mixed, mostly once a day' : 'once a day'))]) + '<p class="sim-sub">Thirty days</p>' + chart(ser(0, 720, 720), 30, 'Tide over thirty days') + '<p class="sim-sub">The first two days</p>' + chart(ser(0, 48, 160), 2, 'Tide over two days') +
          table(['Time (h)', 'Height (m)', ''], turns.slice(0, 8).map((q) => [num(q[0], 1), num(q[1], 2), f(q[0] + 1) < q[1] ? 'high' : 'low'])),
          python: ['import earth', '', 'con = [' + con.map((c) => "('" + c[0] + "', " + pyf(c[1]) + ', ' + pyf(c[2]) + ')').join(', ') + ']', 'hours = range(0, 721)', 'earth.plot([h / 24 for h in hours], [earth.tide(h, con) for h in hours], xlabel="Days", ylabel="Height (m)")'].join('\n') };
      }
      const T0 = pos(p.per, 'the period'), h = pos(p.h, 'the depth'), L = E.waveLength(T0, h), c = L / T0, cg = E.groupSpeed(T0, h), L0 = E.GRAVITY * T0 * T0 / (2 * Math.PI), rel = h / L, kind = rel >= 0.5 ? 'deep water' : rel <= 0.05 ? 'shallow water' : 'in between', dm = Math.max(1.2 * h, Math.min(L0 * 0.6, 5000)), pts = [], gr = [], lx = Math.log10;
      const a0 = Math.max(0.1, dm / 2000); for (let k = 0; k <= 60; k++) { const d = Math.pow(10, lx(a0) + (lx(dm) - lx(a0)) * k / 60); pts.push({ x: lx(d), y: E.waveSpeed(T0, d) }); gr.push({ x: lx(d), y: E.groupSpeed(T0, d) }); }
      const tk = []; for (let k = Math.ceil(lx(a0)); k <= lx(dm); k++) tk.push({ v: k, label: tf(Math.pow(10, k)) });
      return { html: stats([stat(sig(L, 3), 'm, wavelength'), stat(num(c, 1), 'm/s, speed of the crests'), stat(num(cg, 1), 'm/s, speed of the energy'), stat(kind, 'depth is ' + sig(rel, 2) + ' of a wavelength')]) + note('The same wave in deep water would be ' + sig(L0, 3) + ' m long and move at ' + num(L0 / T0, 1) + ' m/s.' + (c > 100 ? ' At this speed (' + num(c * 3.6, 0) + ' km/h) it crosses 5,000 km in ' + num(5e6 / c / 3600, 1) + ' hours.' : '')) +
        Vz.lineChart({ W: W, label: 'Wave speed against depth', x: { min: lx(a0), max: lx(dm), ticks: tk, title: 'Depth (m, logarithmic)' }, y: { ticks: Vz.niceTicks(0, pts[60].y, 4), fmt: (v) => tf(v), title: 'Speed (m/s)' }, series: [{ name: 'crests', cls: 's1', pts: pts }, { name: 'energy', cls: 's2', dash: true, pts: gr }], vrefs: [{ x: lx(h), label: 'your depth' }] }),
        python: ['import earth', '', 'T, h = ' + pyf(T0) + ', ' + pyf(h), 'print(f"{earth.wavelength(T, h):.1f} m long, crests {earth.wave_speed(T, h):.2f} m/s, energy {earth.group_speed(T, h):.2f} m/s")'].join('\n') };
    },
  };

  // =====================================================================================================================
  // 19. seawater and carbon
  // =====================================================================================================================
  const CPAIRS = [['tadic', 'alkalinity and total carbon'], ['tapco2', 'alkalinity and carbon dioxide'], ['taph', 'alkalinity and pH'], ['dicph', 'total carbon and pH'], ['dicpco2', 'total carbon and carbon dioxide'], ['phpco2', 'pH and carbon dioxide']];
  const SEA = {
    name: 'sea', title: 'Seawater and carbon',
    summary: 'The density of seawater from its salinity, temperature and pressure, and its whole carbonate system from any two of its measures.',
    defaults: { S: 35, T: 18, dep: 0, pair: 'tapco2', ta: 2300, dic: 2050, co2: 425, ph: 8.05 }, fields: ['S', 'T', 'dep', 'pair', 'ta', 'dic', 'co2', 'ph'], numeric: ['S', 'T', 'dep', 'ta', 'dic', 'co2', 'ph'],
    form: row(nfld('S', 'Salinity', 'min="0" max="42"'), nfld('T', 'Temperature (°C)', ''), nfld('dep', 'Pressure for the density (dbar)', 'min="0"', 'about the depth in meters')) + row(sel('pair', 'Carbon measured as', CPAIRS)) +
      row(when('pair', 'tadic tapco2 taph', nfld('ta', 'Alkalinity (µmol/kg)', 'min="0"')), when('pair', 'tadic dicph dicpco2', nfld('dic', 'Total dissolved carbon (µmol/kg)', 'min="0"')), when('pair', 'tapco2 dicpco2 phpco2', nfld('co2', 'pCO₂ (µatm)', 'min="0"', 'the air is near 425')), when('pair', 'taph dicph phpco2', nfld('ph', 'pH', 'min="5" max="10"', 'total scale'))),
    help: ['## Density', '', 'Cold and salty water is dense, and small differences drive the deep circulation: the numbers after 1,000 matter, so oceanographers write $\\sigma = \\rho - 1000$. The page uses the 1980 international equation of state.', '', '## Carbon in the sea', '', 'Carbon dioxide reacts with water. Of every hundred carbon atoms dissolved at the surface about one is carbon dioxide, ninety bicarbonate and nine carbonate. Any two of four measures fix the rest: total carbon, **alkalinity** (the charge balanced by weak acids), pH and pCO₂.', '',
      'Added carbon dioxide takes up carbonate: $\\mathrm{CO_2 + H_2O + CO_3^{2-} \\to 2\\,HCO_3^-}$. So as the air\'s carbon dioxide rises, pH falls, carbonate falls, and shells of aragonite and calcite become easier to dissolve. $\\Omega$ above 1 means the water is supersaturated with the mineral. Alkalinity does not change when gas goes in or out, which is why it is the best thing to hold fixed in the chart.', '',
      'Constants: Lueker and others (2000), Weiss (1974), Dickson (1990) and Mucci (1983), for water at the surface.'].join('\n'),
    compute(p, W) {
      const S = need(p.S, 'the salinity', 0, 42), T0 = need(p.T, 'the temperature', -2, 40), P = need(p.dep, 'the pressure', 0, 11000), rho = E.seawaterDensity(S, T0, P), r0 = E.seawaterDensity(S, T0, 0); if (S < 5) return { html: stats([stat(num(rho, 2), 'kg/m³, density')]) + note('The carbonate constants used here are for seawater: choose a salinity of 5 or more to see its carbon.'), python: 'import earth\n\nprint(earth.seawater_density(' + [S, T0, P].map(pyf).join(', ') + '))' };
      const on = { ta: /ta/.test(p.pair), dic: /dic/.test(p.pair), pco2: /pco2/.test(p.pair), ph: /ph/.test(p.pair) }, o = {};
      if (on.ta) o.ta = pos(p.ta, 'the alkalinity'); if (on.dic) o.dic = pos(p.dic, 'the total carbon'); if (on.pco2) o.pco2 = pos(p.co2, 'the carbon dioxide'); if (on.ph) o.ph = need(p.ph, 'the pH', 5, 10);
      const c = E.carbonate(T0, S, o); if (!(c.dic > 0) || !(c.co3 > 0) || !(c.pco2 > 0)) throw new Error('No seawater has these two values together. Check the units: µmol/kg and µatm.');
      const pts = [], ar = []; for (let k = 0; k <= 45; k++) { const x = 180 + 20 * k, q = E.carbonate(T0, S, { ta: c.ta, pco2: x }); pts.push({ x: x, y: q.ph }); ar.push({ x: x, y: q.aragonite }); }
      const tot = c.co2 + c.hco3 + c.co3, bar = (nm, v) => ({ name: nm, v: 100 * v / tot, tip: nm + ': ' + num(100 * v / tot, 1) + '%, ' + num(v, 1) + ' µmol/kg' });
      const yt = Vz.niceTicks(pts[45].y, pts[0].y, 4);
      return { html: stats([stat(num(rho, 2), 'kg/m³, density' + (P ? ' at depth' : '')), stat(num(c.ph, 2), 'pH, total scale'), stat(num(c.pco2, 0), 'µatm, carbon dioxide'), stat(num(c.dic, 0), 'µmol/kg, total carbon'), stat(num(c.ta, 0), 'µmol/kg, alkalinity'), stat(num(c.aragonite, 1), 'Ω, aragonite')]) + (P ? note('At the surface the same water would have a density of ' + num(r0, 2) + ' kg/m³: pressure adds the rest.') : '') +
        table(['Form of carbon', 'µmol/kg', 'Share'], [['CO₂, dissolved', num(c.co2, 1), num(100 * c.co2 / tot, 1) + '%'], ['HCO₃⁻, bicarbonate', num(c.hco3, 0), num(100 * c.hco3 / tot, 1) + '%'], ['CO₃²⁻, carbonate', num(c.co3, 0), num(100 * c.co3 / tot, 1) + '%']]) +
        Vz.lineChart({ W: W, label: 'pH against carbon dioxide at fixed alkalinity', legend: false, x: { min: 180, max: 1080, ticks: ticksFor(200, 1000, W), title: 'pCO₂ (µatm), alkalinity held fixed' }, y: { ticks: yt, fmt: (v) => v.toFixed(1), title: 'pH' }, series: [{ name: 'pH', cls: 's1', pts: pts }, { name: 'your water', cls: 's2', noLine: true, markers: true, pts: c.pco2 >= 180 && c.pco2 <= 1080 ? [{ x: c.pco2, y: c.ph, tip: 'Your water: pH ' + num(c.ph, 2) }] : [] }] }) +
        note('With this alkalinity, water in balance with 278 ppm (about 1750) would have pH ' + num(E.carbonate(T0, S, { ta: c.ta, pco2: 278 }).ph, 2) + ' and Ω of aragonite ' + num(E.carbonate(T0, S, { ta: c.ta, pco2: 278 }).aragonite, 1) + '.'),
        python: ['import earth', '', 'print(earth.seawater_density(' + [S, T0, P].map(pyf).join(', ') + '))', 'water = earth.carbonate(' + pyf(T0) + ', ' + pyf(S) + ', ' + Object.keys(o).map((k) => k + '=' + pyf(o[k])).join(', ') + ')', 'for name, value in water.items():', '    print(f"{name}: {value:.4g}")'].join('\n') };
    },
  };

  // ---------- the real records of the page ----------
  let RECS = null;
  function records() { if (!RECS) RECS = JSON.parse(document.getElementById('records').textContent); return RECS; }
  const column = (name, c) => { const r = records()[name]; return r.data[r.columns.indexOf(c)]; };

  // =====================================================================================================================
  // 20. a small climate model
  // =====================================================================================================================
  // carbon dioxide before the Mauna Loa record, rounded values from Antarctic ice; straight lines between them
  const ICE = [[1750, 278], [1800, 283], [1850, 285], [1875, 289], [1900, 296], [1925, 305], [1950, 311.5], [1959, 315.98]];
  function pastPpm() {
    const obs = {}; column('co2', 'year').forEach((y, i) => { obs[y] = column('co2', 'ppm')[i]; });
    const out = []; for (let y = 1750; y <= 2025; y++) { if (obs[y] != null) { out.push(obs[y]); continue; } const k = ICE.findIndex((q, i) => i < ICE.length - 1 && y >= q[0] && y < ICE[i + 1][0]), a = ICE[k], b = ICE[k + 1]; out.push(a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0])); }
    return out;
  }
  const CLIMATE = {
    name: 'climate', title: 'A small climate model',
    summary: 'From a path of future emissions to carbon dioxide, to forcing, to the warming of the air and the deep ocean, set against the measured record.',
    defaults: { path: 'zero', rate: 1, year: 2070, sens: 3, other: 1.2 }, fields: ['path', 'rate', 'year', 'sens', 'other'], numeric: ['rate', 'year', 'sens', 'other'],
    form: row(sel('path', 'Emissions after 2025', [['hold', 'stay at the 2025 level'], ['zero', 'fall in a straight line to zero'], ['rate', 'change by the same percentage every year'], ['stop', 'stop at once']]), when('path', 'zero', nfld('year', 'Zero in the year', 'min="2027" max="2300"')), when('path', 'rate', nfld('rate', 'Change each year (%)', '', 'negative to fall'))) +
      row(nfld('sens', 'Equilibrium climate sensitivity (°C)', 'min="1" max="8"', 'warming for doubled carbon dioxide; assessed best estimate 3, likely 2.5 to 4'), nfld('other', 'All forcings over carbon dioxide alone', 'min="0.5" max="2"', 'near 1.2 to 1.3 today: methane and others add, haze takes away')),
    help: ['## Three steps', '', '1. **Emissions to carbon dioxide.** Each year\'s emissions decay out of the air on several time scales, the average of many models (Joos and others, 2013): about half is gone in 30 years, and a fifth is still there after a thousand.', '2. **Carbon dioxide to forcing.** $F = 5.35\\,\\ln(C/278)$ in W/m², multiplied by your factor for everything else.', '3. **Forcing to warming.** A mixed layer of ocean and air feels the forcing and loses heat to space in proportion to its warming; it also passes heat to a deep ocean that warms slowly:', '',
      '$$C\\frac{dT}{dt} = F - \\lambda T - \\gamma(T - T_d),$$', '', '$$C_d\\frac{dT_d}{dt} = \\gamma(T - T_d),$$', '', '$$\\lambda = \\frac{5.35\\ln 2}{\\text{sensitivity}}.$$', '', '## What to look for', '', 'Warming stops growing only when emissions come close to zero, and it does not fall back for centuries. Higher sensitivity and a stronger pull of heat into the ocean can fit the past record about equally well, which is one reason sensitivity is hard to pin down from the record alone.', '',
      'This model has one number for the whole Earth. It leaves out volcanoes, El Niño, regions, rainfall, ice sheets and the carbon that thawing ground may add. It is a way to think and not a forecast: for projections see the reports of the Intergovernmental Panel on Climate Change. What emissions ought to be is a question the model cannot answer.'].join('\n'),
    compute(p, W) {
      const sens = need(p.sens, 'the sensitivity', 1, 8), oth = need(p.other, 'the factor for other forcings', 0.5, 2), past = pastPpm(), N0 = past.length, end = 2150, years = [], em = [], IRF = []; for (let k = 0; k <= end - 1750; k++) IRF.push(E.airborneFraction(k));
      // the emissions that would have made the measured record, one year after another
      const carry = (n) => { let s = 0; for (let j = 0; j < n; j++) s += em[j] * IRF[n - j]; return s; };
      for (let n = 0; n < N0; n++) em.push(((past[n] - 278) * E.GTC_PER_PPM - carry(n)) / IRF[0]);
      const e25 = E.mean(em.slice(-5)), ppm = past.slice(), zero = p.path === 'zero' ? need(p.year, 'the year of zero emissions', 2027, 2300) : 0, rt = p.path === 'rate' ? need(p.rate, 'the yearly change', -20, 5) : 0;
      for (let y = 2026; y <= end; y++) { const k = y - 2025, e = p.path === 'stop' ? 0 : p.path === 'zero' ? Math.max(0, e25 * (zero - y) / (zero - 2025)) : p.path === 'rate' ? e25 * Math.pow(1 + rt / 100, k) : e25; const n = ppm.length, c = carry(n); em.push(e); ppm.push(278 + (c + e * IRF[0]) / E.GTC_PER_PPM); }
      for (let y = 1750; y <= end; y++) years.push(y);
      const F = ppm.map((c) => oth * E.co2Forcing(c)), lam = 5.35 * Math.LN2 / sens, m = E.twoLayer(F, lam, { C: 8, Cd: 100, exchange: 0.7 }), base = E.mean(m.top.slice(100, 151)), top = m.top.map((v) => v - base), deep = m.deep.map((v) => v - E.mean(m.deep.slice(100, 151)));
      const hy = column('temperature_hadcrut', 'year'), ha = column('temperature_hadcrut', 'anomaly'), hb = E.mean(ha.filter((_, i) => hy[i] >= 1850 && hy[i] <= 1900)), at = (y) => y - 1750, from = 1850, pick = (arr) => years.map((y, i) => ({ x: y, y: arr[i] })).filter((q) => q.x >= from);
      const err = Math.sqrt(E.mean(hy.map((y, i) => (y <= 2025 ? Math.pow(top[at(y)] - (ha[i] - hb), 2) : null)))), peak = top.reduce((a, v, i) => (v > a.v ? { v: v, y: 1750 + i } : a), { v: -9, y: 0 }), sum26 = E.sum(em.slice(at(2026))) * 3.664, xt = (W < 600 ? [1850, 1950, 2050, 2150] : [1850, 1900, 1950, 2000, 2050, 2100, 2150]).map((y) => ({ v: y, label: String(y) }));
      const ch = (lab, yt, series, hi, lo) => Vz.lineChart({ W: W, label: lab, x: { min: from, max: end, ticks: xt, title: 'Year' }, y: { ticks: Vz.niceTicks(Math.min(0, lo || 0), hi, W < 600 ? 4 : 5), fmt: (v) => tf(v).replace('-', MINUS), title: yt }, vrefs: [{ x: 2025, label: '' }], series: series }), mx = (a) => Math.max.apply(null, a.slice(100));
      const ct = Vz.niceTicks(250, mx(ppm), 4);
      return { html: stats([stat(num(top[at(2100)], 1) + ' °C', 'above 1850–1900 in 2100'), stat(num(ppm[at(2100)], 0), 'ppm of carbon dioxide in 2100'), stat(peak.y >= end ? 'not by ' + end : String(peak.y), 'warmest year of the run'), stat(num(sum26, 0), 'Gt of CO₂ emitted from 2026 to ' + end)]) +
        ch('Warming in the model and in the record', '°C above 1850–1900', [{ name: 'model: air and upper ocean', cls: 's1', pts: pick(top) }, { name: 'model: deep ocean', cls: 's1', dash: true, pts: pick(deep) }, { name: 'measured (HadCRUT5)', cls: 's2', pts: hy.map((y, i) => ({ x: y, y: ha[i] - hb })) }], Math.max(mx(top), 1.6), Math.min.apply(null, ha.map((v) => v - hb))) +
        note('Over 1850–2025 the model misses the measured yearly values by ' + num(err, 2) + ' °C on average. Year-to-year weather, volcanoes and El Niño, which it leaves out, account for most of that when sensitivity and the other forcings are well chosen; a large, lasting gap says they are not.') +
        '<p class="sim-sub">Carbon dioxide</p>' + Vz.lineChart({ W: W, label: 'Carbon dioxide', legend: false, x: { min: from, max: end, ticks: xt, title: 'Year' }, y: { ticks: ct, fmt: (v) => tf(v), title: 'ppm' }, vrefs: [{ x: 2025, label: '' }], series: [{ name: 'carbon dioxide', cls: 's1', pts: pick(ppm) }] }) +
        '<p class="sim-sub">Emissions</p>' + ch('Emissions', 'Gt of CO₂ a year', [{ name: 'emissions', cls: 's1', pts: pick(em.map((e, i) => (i < 100 ? null : 3.664 * E.mean(em.slice(Math.max(0, i - 2), i > at(2025) ? i + 1 : Math.min(em.length, i + 1))))) ) }], Math.max(48, 3.664 * mx(em)) ) +
        note('Emissions to 2025 are worked back from the measured carbon dioxide, so they include the land; the model puts the last five years at ' + num(e25 * 3.664, 0) + ' Gt a year, and the Global Carbon Budget counts about 42.'),
        python: ['import earth', '', '# warming for any list of yearly forcings (W/m2), here from the real record of carbon dioxide', "years, ppm = earth.data('co2_global')", 'forcing = [' + pyf(oth) + ' * earth.co2_forcing(c) for c in ppm]', 'top, deep = earth.two_layer(forcing, feedback=' + pyf(+lam.toFixed(4)) + ')', '# started cold in 1979, so read the change and not the level', 'earth.plot(years, top, label="air and upper ocean", xlabel="Year", ylabel="deg C")', 'earth.plot(years, deep, label="deep ocean", new=False)', 'print("share of a pulse left after 30 and 1000 years:", round(earth.airborne_fraction(30), 2), round(earth.airborne_fraction(1000), 2))'].join('\n') };
    },
  };

  // =====================================================================================================================
  // 21. the real records
  // =====================================================================================================================
  const RLIST = [['temperature', 'Global temperature, NASA'], ['temperature_hadcrut', 'Global temperature, HadCRUT5'], ['temperature_monthly', 'Global temperature, NASA, monthly'], ['co2', 'Carbon dioxide at Mauna Loa, yearly'], ['co2_monthly', 'Carbon dioxide at Mauna Loa, monthly'], ['co2_global', 'Carbon dioxide, world average'], ['sea_level', 'Sea level, tide gauges'], ['sea_level_satellite', 'Sea level, satellites'], ['ocean_heat_700', 'Ocean heat, upper 700 m'], ['ocean_heat_2000', 'Ocean heat, upper 2,000 m'],
    ['sea_ice_north', 'Arctic sea ice'], ['sea_ice_south', 'Antarctic sea ice'], ['snow', 'Northern snow cover'], ['glaciers', 'Glacier mass balance'], ['enso', 'El Niño index, to March 2022'], ['hurricanes', 'Atlantic hurricane seasons'], ['quakes_per_year', 'Large earthquakes each year'], ['icecore_co2', 'Carbon dioxide from ice cores, 800,000 years'], ['icecore_temperature', 'Antarctic temperature, 800,000 years'], ['greenland', 'Greenland ice, 60,000 years'], ['benthic', 'Deep-sea oxygen isotopes, 5.3 million years'], ['cenozoic', 'Deep-sea isotopes, 67 million years'], ['quakes', 'Earthquakes of magnitude 6.5 and more, a map']];
  const valueCols = (name) => { const r = records()[name]; return r.columns.filter((c) => ['year', 'month', 'age', 'date', 'uncertainty', 'error'].indexOf(c) < 0); };
  const COLNAME = { ppm: 'carbon dioxide', anomaly: 'temperature anomaly', mm: 'sea level', heat: 'heat content', minimum: 'smallest extent of the year', maximum: 'largest extent of the year', january: 'January', june: 'June', balance: 'balance of the year', cumulative: 'sum since 1956', oni: 'Oceanic Niño Index', named: 'named storms', hurricanes: 'hurricanes', major: 'major hurricanes', ace: 'accumulated cyclone energy', m6: 'magnitude 6 and more', m7: 'magnitude 7 and more', m8: 'magnitude 8 and more', temperature: 'temperature', deuterium: 'deuterium', d18o: 'oxygen isotopes δ¹⁸O', d13c: 'carbon isotopes δ¹³C' };
  const RECORDS = {
    name: 'records', title: 'The real records',
    summary: 'Twenty-three measured records of Earth, to plot, smooth, fit and read. Each names who measured it and on what terms it is shared.',
    defaults: { rec: 'temperature', col: '', from: '', to: '', win: '11', y: '' }, fields: ['rec', 'col', 'from', 'to', 'win', 'y'], numeric: ['from', 'to', 'y'],
    form: row(sel('rec', 'Record', RLIST), sel('col', 'Column', [['', 'the main one']])) + row(nfld('from', 'From (year or age)', 'min="0"', 'empty for the start'), nfld('to', 'To', 'min="0"', 'empty for the end'), sel('win', 'Running mean over', [['1', 'nothing: the values as measured'], ['5', '5 values'], ['11', '11 values'], ['13', '13 values (a year of months)'], ['31', '31 values']]), nfld('y', 'Read the value at', 'min="0"', 'a year or an age, optional')),
    help: ['## Reading a record honestly', '', '- **Look at the zero.** Temperature is given as an anomaly, a difference from the average of a base period: 1951–1980 for NASA, 1961–1990 for HadCRUT5. Never subtract one from the other, and never call either "above pre-industrial" without converting it. The zero of a sea-level record is arbitrary: use differences.', '- **Ask how it was measured.** Hurricanes far from land were missed before satellites (about 1966), and small earthquakes before there were many seismographs, so early counts are too low.', '- **Do not trust a short stretch.** Choose your start and end years to make a point and you can make nearly any point.', '',
      '## The trend', '', 'The line is fitted by least squares. Neighboring years resemble each other, so a record holds fewer independent values than it has points; the page widens the error to allow for that, using the correlation from one value to the next. If the range given for the slope includes zero, this stretch alone does not show a trend.', '', 'A straight line is a summary and not a law: it says nothing about what comes after the last point.'].join('\n'),
    after(p, render) {
      const rs = $('#t-rec'), cs = $('#t-col'); if (!rs || rs.dataset.on) return; rs.dataset.on = '1';
      const fill = (keep) => { const c = valueCols(rs.value); cs.innerHTML = c.map((x) => '<option value="' + x + '">' + esc(COLNAME[x] || x) + '</option>').join(''); cs.disabled = rs.value === 'quakes' || c.length < 2; if (keep && c.indexOf(keep) >= 0) cs.value = keep; };
      fill(p.col); rs.addEventListener('input', () => { fill(''); ['from', 'to', 'y'].forEach((k) => { $('#t-' + k).value = ''; }); render(); });
    },
    compute(p, W) {
      const r = records()[p.rec] || records().temperature, name = records()[p.rec] ? p.rec : 'temperature', src = '<p class="sim-note"><b>' + esc(r.title) + '.</b> ' + esc(r.source).replace(/https?:\/\/\S+/g, (u) => u) + '. Terms: ' + esc(r.terms) + '. Copied ' + esc(r.read) + '; the publisher has newer values.' + (r.note ? ' ' + esc(r.note) : '') + '</p>';
      if (name === 'quakes') {
        const F = worldFrame(200), la = column(name, 'lat'), lo = column(name, 'lon'), mg = column(name, 'magnitude'), dt = column(name, 'date'), dp = column(name, 'depth'), a = opt(p.from, 2000), b = opt(p.to, 2026), idx = dt.map((_, i) => i).filter((i) => +dt[i].slice(0, 4) >= a && +dt[i].slice(0, 4) <= b); if (!idx.length) throw new Error('This record runs from 2000 to 2026.');
        const big = idx.slice().sort((x, y) => mg[y] - mg[x]).slice(0, 10);
        return { html: stats([stat(num(idx.length, 0), 'earthquakes'), stat(num(mg[big[0]], 1), 'the largest'), stat(num(100 * idx.filter((i) => dp[i] < 70).length / idx.length, 0) + '%', 'shallower than 70 km'), stat(num(idx.filter((i) => mg[i] >= 8).length, 0), 'of magnitude 8 and more')]) + fig(400, 188, 'Every earthquake of magnitude 6.5 and more, ' + a + ' to ' + b, [F.shape, { k: 'dots', pts: idx.map((i) => F.at(la[i], lo[i])), tone: 'red' }]) + table(['Date', 'Magnitude', 'Latitude, longitude', 'Depth (km)'], big.map((i) => [esc(dt[i]), num(mg[i], 1), num(la[i], 1) + ', ' + num(lo[i], 1), num(dp[i], 0)])) + src,
          python: ['import earth', '', "date, lat, lon, depth, magnitude = earth.data('quakes')", 'earth.world_map(lat, lon, size=magnitude, color=depth, title="Earthquakes of magnitude 6.5 and more; color shows depth")', 'print(max(zip(magnitude, date)))'].join('\n') };
      }
      const cols = valueCols(name), col = cols.indexOf(p.col) >= 0 ? p.col : cols[0], unit = r.units[r.columns.indexOf(col)] || '', monthly = r.columns.indexOf('month') >= 0, ages = r.columns[0] === 'age', x0 = monthly ? column(name, 'year').map((y, i) => y + (column(name, 'month')[i] - 0.5) / 12) : r.data[0], y0 = column(name, col);
      const all = x0.map((x, i) => [x, y0[i]]).filter((q) => q[1] != null), lo = all[0][0], hi = all[all.length - 1][0], a = opt(p.from, Math.min(lo, hi)), b = opt(p.to, Math.max(lo, hi)), d = all.filter((q) => q[0] >= Math.min(a, b) - 1e-9 && q[0] <= Math.max(a, b) + (monthly ? 1 : 0) + 1e-9); if (d.length < 3) throw new Error('This record runs from ' + tf(Math.min(lo, hi)) + ' to ' + tf(Math.max(lo, hi)) + '. Choose a longer stretch of it.');
      const x = d.map((q) => q[0]), y = d.map((q) => q[1]), w = Math.min(+p.win || 1, d.length % 2 ? d.length : d.length - 1), sm = w > 1 ? E.runningMean(y, w) : null; let tr = null, why = ''; try { tr = E.trend(x, y); } catch (e) { why = e.message; }
      const thin = d.length > 400 ? Math.ceil(d.length / 400) : 1, P = (arr) => { const o = []; for (let i = 0; i < arr.length; i += thin) { const s = arr.slice(i, i + thin).filter((v) => v != null); if (s.length) o.push({ x: E.mean(x.slice(i, i + thin)), y: E.mean(s) }); } return o; }, xa = Math.min.apply(null, x), xb = Math.max.apply(null, x), ymn = Math.min.apply(null, y), ymx = Math.max.apply(null, y), yt = Vz.niceTicks(ymn, ymx, W < 600 ? 4 : 5);
      // an age axis runs from old at the left to young at the right: draw it on negative ages and label it with positive ones
      const sg = ages ? -1 : 1, flip = (pts) => (ages ? pts.map((q) => ({ x: -q.x, y: q.y, tip: q.tip })).reverse() : pts), per = ages ? '' : monthly || xb - xa > 15 ? 10 : 1, ageU = ages ? (name === 'cenozoic' ? 'million years ago' : 'thousand years ago') : 'Year', f1 = (v) => tf(+v.toPrecision(5)).replace('-', MINUS);
      const hits = []; const st = Math.max(1, Math.ceil(d.length / 60)); for (let i = 0; i < d.length; i += st) hits.push({ x: sg * x[i], tip: (ages ? tf(x[i]) + ' ' + ageU : monthly ? num(x[i], 1).replace(',', '') : String(x[i])) + ': ' + f1(y[i]) + ' ' + unit }); if (ages) hits.reverse();
      const tl = ticksFor(xa, xb, W, 7).map((t) => ({ v: sg * t.v, label: t.label })), read = p.y === '' || p.y == null || !isFinite(p.y) ? null : d.reduce((m, q) => (Math.abs(q[0] - p.y) < Math.abs(m[0] - p.y) ? q : m), d[0]);
      const slope = tr ? (ages ? -tr.slope : tr.slope) * (per || 1) : null, half = tr ? (tr.high - tr.low) / 2 * (per || 1) : null, wide = tr && tr.low * tr.high <= 0;
      return { html: stats([stat(f1(y[0]) + ' → ' + f1(y[y.length - 1]), 'first and last value' + (unit ? ', ' + esc(unit) : ''))].concat(tr && !ages ? [stat((slope > 0 ? '+' : '') + sig(slope, 3), esc(unit || 'units') + (per === 10 ? ' in ten years' : ' a year')), stat('± ' + sig(half, 2), '95% range of the trend'), stat(num(tr.nEff, 0) + ' of ' + tr.n, 'values that count as independent')] : [stat(f1(ymn), 'lowest'), stat(f1(ymx), 'highest'), stat(num(d.length, 0), 'values')])) +
        (read ? note('<b>At ' + (monthly ? num(read[0], 2).replace(',', '') : tf(read[0])) + ':</b> ' + f1(read[1]) + ' ' + esc(unit)) : '') + (tr && !ages && wide ? note('The range of the trend includes zero: this stretch alone does not show a rise or a fall.') : why && !ages ? note(esc(why)) : '') +
        Vz.lineChart({ W: W, label: r.title, x: { min: ages ? -xb : xa, max: ages ? -xa : xb, ticks: tl, title: ages ? ageU.charAt(0).toUpperCase() + ageU.slice(1) + ' (older to the left)' : 'Year' }, y: { ticks: yt, fmt: (v) => tf(v).replace('-', MINUS), title: (COLNAME[col] || col).charAt(0).toUpperCase() + (COLNAME[col] || col).slice(1) + (unit && unit.length < 14 ? ' (' + unit + ')' : '') }, hits: hits,
          series: [{ name: sm ? 'as measured' : 'values', cls: 's1', thin: false, pts: flip(P(y)) }].concat(sm ? [{ name: 'running mean', cls: 's2', pts: flip(P(sm)) }] : [], tr && !ages ? [{ name: 'trend', cls: 's3', dash: true, pts: [{ x: xa, y: tr.intercept + tr.slope * xa }, { x: xb, y: tr.intercept + tr.slope * xb }] }] : []) }) + src,
        python: ['import earth', '', "earth.about('" + name + "')", r.columns.join(', ') + " = earth.data('" + name + "')"].concat(monthly ? ['t = [y + (m - 0.5) / 12 for y, m in zip(year, month)]'] : ['t = ' + r.columns[0]], ['keep = [(a, b) for a, b in zip(t, ' + col + ') if b is not None and ' + pyf(Math.min(a, b)) + ' <= a <= ' + pyf(Math.max(a, b) + (monthly ? 1 : 0)) + ']', 't, v = [a for a, b in keep], [b for a, b in keep]', 'earth.plot(t, v, title=' + pys(r.title.slice(0, 70)) + ')'], ages ? [] : ['fit = earth.trend(t, v)', 'print(f"slope {fit[\'slope\']:.4g} a year, 95% range {fit[\'low\']:.4g} to {fit[\'high\']:.4g}")']).join('\n') };
    },
  };

  const TOOLS = { time: TIME, dating: DATING, stereonet: STEREO, stress: STRESS, slope: SLOPE, quakes: QUAKES, plates: PLATES, survey: SURVEY, rivers: RIVERS, floods: FLOODS, wells: WELLS, plume: PLUME, air: AIR, sounding: SOUNDING, wind: WIND, smoke: SMOKE, sun: SUN, waves: WAVES, sea: SEA, climate: CLIMATE, records: RECORDS };
  const CARDS = [
    ['Real data', [
      ['#tools-records', 'The real records', 'Twenty-three measured records to plot, smooth, fit and read, from last month to 67 million years ago.', 'Records and trends'],
      ['#tools-climate', 'A small climate model', 'Emissions to carbon dioxide to forcing to warming, against the measured record.', 'Climate']]],
    ['Rock and time', [
      ['#tools-time', 'Geologic time', 'The name of any age, its place on the time scale, and its date if Earth\'s history were one year.', 'The time scale'],
      ['#tools-dating', 'Dating rocks', 'Isochrons, uranium–lead ages on the concordia curve, and radiocarbon.', 'Radiometric ages'],
      ['#tools-stereonet', 'Stereonet', 'Planes, poles, lines and intersections, and the axis of a fold from bedding readings.', 'Structure'],
      ['#tools-stress', 'Stress and failure', 'A Mohr circle, the stress on any plane, and what pore pressure does.', 'Rock mechanics'],
      ['#tools-slope', 'Slope stability', 'A factor of safety against the angle, the soil and the water.', 'Landslides']]],
    ['Earthquakes and the deep Earth', [
      ['#tools-quakes', 'Earthquakes', 'An epicenter from P and S times, or a magnitude from a fault and its slip.', 'Location and size'],
      ['#tools-plates', 'Plate motion', 'Speed and direction from a pole of rotation, drawn on a map.', 'Plate tectonics'],
      ['#tools-survey', 'Seismic and gravity surveys', 'Travel times over two layers and the depth they give; the pull of a buried body.', 'Geophysics']]],
    ['Water on the land and under it', [
      ['#tools-rivers', 'Rivers and sediment', 'Speed, discharge and shear in a channel, and the largest grain that moves.', 'Manning and Shields'],
      ['#tools-floods', 'Floods', 'Return periods, fitted curves and the chance of a flood in a number of years.', 'Flood frequency'],
      ['#tools-wells', 'Wells', 'Drawdown over distance and time, and what a pumping test shows.', 'Theis; Cooper and Jacob'],
      ['#tools-plume', 'Contaminants in groundwater', 'Travel time and a breakthrough curve with spreading, sorption and decay.', 'Transport']]],
    ['Air and weather', [
      ['#tools-air', 'Moist air', 'Humidity in all its forms, cloud base, wet bulb, heat index and wind chill.', 'Moisture'],
      ['#tools-sounding', 'Soundings', 'A skew-T diagram with a lifted parcel and its energy.', 'Stability'],
      ['#tools-wind', 'Wind', 'Geostrophic, gradient and thermal wind, and the Rossby number.', 'Balance'],
      ['#tools-smoke', 'Smoke plumes', 'Concentration downwind of a stack for each stability class.', 'Dispersion']]],
    ['Sun and sea', [
      ['#tools-sun', 'Sunlight', 'Day length, noon Sun and daily sunlight anywhere, with today\'s orbit or another.', 'Seasons and orbits'],
      ['#tools-waves', 'Waves and tides', 'Length and speed at any depth, and a tide from its constituents.', 'Waves'],
      ['#tools-sea', 'Seawater and carbon', 'Density, and the carbonate system from any two of its measures.', 'Ocean chemistry']]],
  ];
  App.route(/^tools(?:-([a-z]+))?$/, (m) => {
    const t = m && m[1] ? TOOLS[m[1]] : null;
    if (t) { page(t); return; }
    App.mount('<div class="wrap"><div class="section"><span class="eyebrow">Earth and climate tools</span><h1 class="lesson-title">Earth and climate tools</h1>' +
      '<p class="lesson-summary">Calculators and explorers that show their work: every result comes with its formula and numbers, a table and, where it helps, a chart or a map, and Python code that reproduces it with the site\'s earth module. Use them to check your own work and to see how an answer moves when one number changes. The numbers filled in are invented unless the page says otherwise; none of this is a forecast, a warning or a judgment about a real place.</p></div>' +
      CARDS.map((sec) => '<h2 class="lab-h">' + esc(sec[0]) + '</h2><div class="lab-grid">' + sec[1].map((c0) => '<a class="lab-card" href="' + c0[0] + '"><span class="lab-card-t">' + esc(c0[1]) + '</span><span class="lab-card-d">' + esc(c0[2]) + '</span><span class="lab-card-m">' + esc(c0[3]) + '</span></a>').join('') + '</div>').join('') +
      '<p class="sim-note">The tools run in your browser and remember your last inputs on this device only.</p></div>');
  }, 'tools');

  App.Tools = { TOOLS, records, sunLongitude };
})();
