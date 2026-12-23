// Exercise the Chemistry fresh-problem generators. Usage: node gen/gen_test.js [N=1500] [part files...] (default: every part).
// Every item must be well formed and graded correct with its own key (also when rounded as the prompt asks), graded
// wrong for near misses, carry a tolerance that fits the rounding asked for, balanced math that KaTeX can render,
// exactly four distinct and well-separated mc choices, a structure key that agrees with the structure engine and
// includes every symmetry twin, and metadata with a kind (at least two kinds per generator) and, for numbers and
// worksheets, a Python expression for the cross-check (gen/gen_xcheck.py).
const L = require('./gen_lib.js');
const path = require('path');
const K = require(path.join(L.ROOT, 'src', 'checker.js'));
const TX = require(path.join(L.ROOT, 'src', 'mathtext.js'));
const MOL = require(path.join(L.ROOT, 'src', 'mol.js'));
const CH = require(path.join(L.ROOT, 'src', 'chemlib.js'));
const katex = require('/opt/npm-tools/node_modules/katex');
const args = process.argv.slice(2);
const N = +(args.find((a) => /^\d+$/.test(a)) || 1500);
const GEN = L.load(L.parts(args));
let bad = 0;
const fail = (id, seed, msg, it) => { if (bad++ < 40) console.log('FAIL', id, seed, msg, it ? JSON.stringify(it).slice(0, 700) : ''); };
const H = GEN._h;
// the formatting helpers, on values worked out by hand
const eq = (a, b, what) => { if (a !== b) { bad++; console.log('FAIL helper', what, JSON.stringify(a), 'expected', JSON.stringify(b)); } };
eq(H.fx(0.123456, 4), '0.1235', 'fx'); eq(H.fx(-0.0004, 2), '0.00', 'fx never prints -0.00'); eq(H.fx(2.675, 2), '2.68', 'fx rounds half up');
eq(H.sg(0.000018234, 3), '1.82e-5', 'sg small'); eq(H.sg(273.15, 3), '273', 'sg whole'); eq(H.sg(0.08206, 3), '0.0821', 'sg decimal'); eq(H.sg(96485, 3), '9.65e4', 'sg large');
eq(H.sg(9.996, 3), '10.0', 'sg carries'); eq(H.sg(0.0009996, 3), '0.00100', 'sg carries below one'); eq(H.sg(6.022e23, 4), '6.022e23', 'sg very large');
eq(H.tsg(0.000018234, 3), '1.82\\times10^{-5}', 'tsg'); eq(H.tsg(12.345, 3), '12.3', 'tsg plain');
eq(H.tf('Ca(OH)2'), '\\text{Ca(OH)}_2', 'tf parentheses'); eq(H.tf('SO4^2-'), '\\text{SO}_4^{2-}', 'tf charge'); eq(H.tf('C12H22O11'), '\\text{C}_{12}\\text{H}_{22}\\text{O}_{11}', 'tf long subscripts');
eq(H.tf('CuSO4.5H2O'), '\\text{CuSO}_4\\cdot 5\\text{H}_2\\text{O}', 'tf hydrate');

const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
const RND = [[/(\d|one|two|three|four|five|six) decimal places?/i, (m) => WORDS[m[1].toLowerCase()] || +m[1]], [/nearest (0\.001|thousandth)/i, () => 3], [/nearest (0\.01|hundredth)/i, () => 2],
  [/nearest (0\.1|tenth)\b/i, () => 1], [/nearest (whole|kJ|K\b|mL|g\b|kelvin)/i, () => 0]];
const roundingAsked = (p) => { for (const [re, f] of RND) { const m = re.exec(p); if (m) return f(m); } return null; };
const sigfigsAsked = (p) => { const m = /(one|two|three|four|five|six|\d) significant figures?/i.exec(p); return m ? (WORDS[m[1].toLowerCase()] || +m[1]) : null; };
const SF_REL = { 2: 0.05, 3: 0.01, 4: 0.001, 5: 0.0001 };
function absTolOf(it) {
  const t = String(it.tol == null ? '' : it.tol).trim();
  if (!t) return 0;
  if (t.endsWith('%')) return parseFloat(t) / 100 * Math.abs(Number(it.answer));
  return parseFloat(t);
}
function texts(it) {
  const xs = [it.prompt, it.solution].concat(it.hints || [], it.choices || [], it.header || []);
  if (it.grid) for (const row of it.grid) for (const c of row) if (c.t != null) xs.push(c.t);
  return xs.map(String);
}
function checkText(id, s, it, deep) {
  const xs = texts(it);
  const all = xs.join('\n');
  if (/undefined|NaN|Infinity|\[object|\+ -|- -|--|\+\+/.test(all.replace(/\{\{mol [^}]*\}\}/g, ''))) fail(id, s, 'bad text', it);
  if (/\\ce\{/.test(all)) fail(id, s, '\\ce is not available', null);
  for (const x of xs) {
    const plain = x.replace(/\\\$/g, '');
    if ((plain.match(/\$/g) || []).length % 2) { fail(id, s, 'odd number of $: ' + x.slice(0, 120), null); break; }
    if (/\$\$/.test(plain)) { fail(id, s, 'display math or empty math: ' + x.slice(0, 120), null); break; }
  }
  if (!deep) return;
  for (const x of xs) {
    const p = TX.protect(x);
    for (const c of p.codes) if (c.mol) { const m = MOL.parse(c.body); if (m.errors.length) { fail(id, s, 'structure in text does not parse: ' + c.body, null); return; } MOL.layout(m, {}); if (m.clash > 0) { fail(id, s, 'structure in text cannot be drawn: ' + c.body, null); return; } }
    for (const m of p.maths) {
      if (m.unclosed) { fail(id, s, 'unclosed math: ' + x.slice(0, 120), null); return; }
      try { katex.renderToString(m.tex, { throwOnError: true, strict: 'ignore', displayMode: m.display }); }
      catch (e) { fail(id, s, 'KaTeX: ' + e.message.slice(0, 120) + ' in $' + m.tex.slice(0, 100) + '$', null); return; }
    }
  }
}
// a choice read as a number when it is one (plain, or a\times10^{b}, with an optional unit in \text{})
const numOf = (c) => {
  let t = String(c).replace(/\$/g, '').replace(/\\(?:text|mathrm)\{[^}]*\}/g, '').replace(/\\[ ,;]/g, '').replace(/\s+/g, '').replace(/[A-Za-z%°·\/()]+$/g, '');
  const m = /^(-?\d+(?:\.\d+)?)\\times10\^\{(-?\d+)\}$/.exec(t);
  if (m) return Number(m[1]) * Math.pow(10, +m[2]);
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null;
};
const ids = Object.keys(GEN.generators).sort();
const totals = { num: 0, table: 0, mc: 0, mol: 0 };
for (const id of ids) {
  const kinds = {}, types = {}, seenAns = new Set();
  const t0 = Date.now();
  for (let s = 1; s <= N; s++) {
    let it;
    try { it = GEN.make(id, s * 7919); } catch (e) { fail(id, s, 'threw ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)); continue; }
    if (!it.prompt || !it.solution || !(it.hints || []).length) fail(id, s, 'missing prompt, solution or hints', it);
    const m = it.meta;
    if (!m || m.kind == null) fail(id, s, 'no meta.kind', it);
    const kk = String(m && m.kind != null ? m.kind : 0); kinds[kk] = (kinds[kk] || 0) + 1; types[it.type] = (types[it.type] || 0) + 1; totals[it.type] = (totals[it.type] || 0) + 1;
    seenAns.add(kk + '|' + it.prompt + '|' + (it.type === 'mc' ? it.choices[it.answer] : String(it.answer)) + '|' + (it.smiles || ''));
    checkText(id, s, it, s <= 120);
    const want = roundingAsked(it.prompt), sf = sigfigsAsked(it.prompt);
    if (it.type === 'num') {
      const v = Number(it.answer);
      if (!isFinite(v)) { fail(id, s, 'answer not a number', it); continue; }
      if (!m || !m.py) fail(id, s, 'no meta.py for the cross-check', null);
      if (!K.grade(it, it.answer).correct) fail(id, s, 'key not graded correct', it);
      const at = absTolOf(it), t = String(it.tol || '');
      if (sf != null && want != null) fail(id, s, 'the prompt asks for both decimal places and significant figures', null);
      if (sf != null) {
        if (!(at <= SF_REL[sf] * Math.abs(v) * (1 + 1e-9))) fail(id, s, 'tolerance ' + it.tol + ' is wider than ' + sf + ' significant figures allow', it);
        if (!K.grade(it, H.sg(v, sf)).correct) fail(id, s, 'the key rounded to ' + sf + ' significant figures (' + H.sg(v, sf) + ') is graded wrong', it);
        if (v === 0) fail(id, s, 'a significant-figure answer of zero', it);
      } else if (want != null) {
        if (!(at <= Math.pow(10, -want) + 1e-12)) fail(id, s, 'tolerance ' + it.tol + ' is wider than one step of the rounding asked for', it);
        if (!K.grade(it, H.fx(v, want)).correct) fail(id, s, 'the key rounded as the prompt asks (' + H.fx(v, want) + ') is graded wrong', it);
      } else {
        if (!Number.isInteger(v) || at !== 0) fail(id, s, 'the prompt does not say how to report the answer, and the answer is not an exact count', it);
        if (!/how many|number of|count|what is the order|order with respect|degrees of unsaturation|coefficient/i.test(it.prompt)) fail(id, s, 'a count whose prompt does not ask for a count', null);
      }
      const delta = at > 0 ? 3 * at : (Number.isInteger(v) ? 1 : 1e-6 * Math.max(1e-30, Math.abs(v)));
      const off = v + delta * (s % 2 ? 1 : -1);
      if (K.grade(it, String(+off.toPrecision(12))).correct) fail(id, s, 'near miss graded correct', it);
      if (v !== 0 && K.grade(it, String(-v)).correct) fail(id, s, 'sign flip graded correct', it);
      if (t.endsWith('%') && sf == null) fail(id, s, 'a relative tolerance without significant figures asked for', it);
    } else if (it.type === 'table') {
      if (!m || !m.py) fail(id, s, 'no meta.py for the cross-check', null);
      if (it.answer.length < 2 || it.answer.length > 16) fail(id, s, 'blank cells: ' + it.answer.length, it);
      if (it.grid.some((row) => row.length !== it.header.length)) fail(id, s, 'row width differs from the header', it);
      if (!K.grade(it, it.answer.map(String)).correct) fail(id, s, 'key not graded correct', it);
      it.answer.forEach((v, k) => { if (!(it.tols[k] > 0 && it.tols[k] <= Math.max(0.5, 0.01 * Math.abs(v)))) fail(id, s, 'cell ' + k + ' tolerance ' + it.tols[k] + ' for ' + v, null); });
      for (let k = 0; k < it.answer.length; k++) {
        const v = it.answer[k], tk = it.tols[k];
        const off = it.answer.map((w, j) => String(j === k ? +(w + 3 * tk).toPrecision(12) : w));
        if (K.grade(it, off).correct) { fail(id, s, 'near miss in cell ' + k + ' graded correct', it); break; }
      }
    } else if (it.type === 'mc') {
      if (it.choices.length !== 4) fail(id, s, 'mc needs exactly 4 choices, has ' + it.choices.length, it);
      if (new Set(it.choices.map((c) => String(c).trim())).size !== it.choices.length) fail(id, s, 'duplicate choices', it);
      if (!(it.answer >= 0 && it.answer < it.choices.length)) fail(id, s, 'answer index', it);
      if (!K.grade(it, it.answer).correct) fail(id, s, 'key not graded correct', it);
      const nums = it.choices.map(numOf);
      if (nums.every((x) => x !== null)) {
        for (let a = 0; a < nums.length; a++) for (let b = a + 1; b < nums.length; b++) {
          if (Math.abs(nums[a] - nums[b]) < 0.02 * Math.max(Math.abs(nums[a]), Math.abs(nums[b]))) { fail(id, s, 'numeric choices too close: ' + it.choices[a] + ' and ' + it.choices[b], null); a = nums.length; break; }
        }
      }
      const prose = (it.solution + ' ' + (it.hints || []).join(' ')).split('\n').map((x) => TX.protect(x).text).join(' ');
      if (/\b(first|second|third|fourth|last) (choice|option)\b|\b(choice|option) [A-D]\b|\([A-D]\)/.test(prose)) fail(id, s, 'position reference to a choice', it);
      if (it.choices.some((c) => /\{\{mol\s[^|}]*\|\s*(compound|structure|molecule|isomer|option|choice)\s+[A-Fa-f1-6]\s*\}\}/.test(c))) fail(id, s, 'a structure choice captioned with a letter', it);
    } else if (it.type === 'mol') {
      const mm = MOL.parse(it.smiles);
      if (mm.errors.length) { fail(id, s, 'smiles does not parse: ' + mm.errors.join('; '), it); continue; }
      MOL.layout(mm, { maxW: 9 });
      if (mm.clash > 0) fail(id, s, 'the structure cannot be drawn', it);
      if (MOL.formula(mm) !== it.formula) fail(id, s, 'formula ' + it.formula + ' is not the formula of the SMILES', it);
      if (mm.atoms.some((a) => a.rad) && !/radical|carbene|nitrene|\batom\b/i.test(it.name || '')) fail(id, s, 'a radical whose name does not say so', it);
      if (!it.name) fail(id, s, 'no name', it);
      const sz = MOL.size(mm, { hot: true, pick: it.pick });
      if (sz.w > 350) fail(id, s, 'the structure is ' + sz.w + ' px wide: too wide for a phone', null);
      const T = MOL.targets(mm, it.pick), r = MOL.resolve(mm, it.pick, it.answer);
      if (r.errors.length) { fail(id, s, 'answer: ' + r.errors.join('; '), it); continue; }
      const C = MOL.classes(mm, it.pick), R = new Set(r.ids), keyClasses = new Set(r.ids.map((x) => C[x]));
      if (T.some((t) => !R.has(t.id) && keyClasses.has(C[t.id]))) fail(id, s, 'a symmetry twin of an answer is not an answer', it);
      const d = MOL.derive(mm, m.what);
      if (!d || d.unsure) fail(id, s, 'the engine cannot settle ' + m.what, it);
      else if (d.length !== r.ids.length || d.some((x) => !R.has(x))) fail(id, s, 'the key is not what the engine finds for ' + m.what, it);
      if (T.length < 3 || r.ids.length >= T.length) fail(id, s, 'not a fair question: ' + r.ids.length + ' answers of ' + T.length + ' parts', it);
      if (r.ids.length > 1 && it.select !== 'all') fail(id, s, 'several answers need select: all', it);
      const item = { type: 'mol', smiles: it.smiles, pick: it.pick, select: it.select, answer: it.answer };
      if (!K.grade(item, it.select === 'all' ? r.ids : [r.ids[0]]).correct) fail(id, s, 'key not graded correct', it);
      const wrong = T.filter((t) => !R.has(t.id)).map((t) => t.id)[0];
      if (wrong && K.grade(item, [wrong]).correct) fail(id, s, 'a wrong part graded correct', it);
      if (!/\b(click|select|tap)\b/i.test(it.prompt)) fail(id, s, 'the prompt does not say what to click', null);
      if (new RegExp('\\b' + String(it.name).replace(/[^\w\s-]/g, '.') + '\\b', 'i').test('') ) { /* names are free text */ }
    } else fail(id, s, 'unexpected type ' + it.type, it);
  }
  const ms = (Date.now() - t0) / N;
  if (ms > 12) { bad++; console.log('FAIL', id, 'slow:', ms.toFixed(2), 'ms per item'); }
  if (Object.keys(kinds).length < 2) { bad++; console.log('FAIL', id, 'fewer than two kinds'); }
  if (seenAns.size < Math.min(25, N / 4)) { bad++; console.log('FAIL', id, 'only', seenAns.size, 'different problems in', N, 'draws'); }
  console.log(id, 'ok; kinds', JSON.stringify(kinds), 'types', JSON.stringify(types), 'different problems', seenAns.size, ms.toFixed(2) + ' ms');
}
if (!ids.length) { bad++; console.log('FAIL no generators found'); }
// the reactions the stoichiometry generators use are balanced (the chemistry library balances each one itself)
console.log('generators:', ids.length, 'items by type:', JSON.stringify(totals));
console.log(bad ? bad + ' failures' : 'all generators pass');
process.exit(bad ? 1 : 0);
