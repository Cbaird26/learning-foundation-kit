// Exercise the Pharmacy exam-style generators. Usage: node gen_test.js [N=2000] [part files...] (default: every part).
// Every item must be well formed and graded correct with its own key (also when rounded as the prompt asks), graded
// wrong for near misses, carry a sensible tolerance, balanced math with money written \$, TeX that KaTeX can render,
// exactly four distinct and well-separated mc choices, and metadata with a kind, at least three kinds per generator.
const L = require('./gen_lib.js');
const K = require('/home/claude/chemistry/src/checker.js');
const TX = require('/home/claude/chemistry/src/mathtext.js');
const katex = require('/opt/npm-tools/node_modules/katex');
const args = process.argv.slice(2);
const N = +(args.find((a) => /^\d+$/.test(a)) || 2000);
const GEN = L.load(L.parts(args));
let bad = 0;
const fail = (id, seed, msg, it) => { if (bad++ < 40) console.log('FAIL', id, seed, msg, it ? JSON.stringify(it).slice(0, 700) : ''); };
const near = (a, b, t, what) => { if (!(Math.abs(a - b) <= t)) { bad++; console.log('FAIL helper', what, a, b); } };
// the shared helpers against values worked out independently (the same cases the Python module is checked on)
const B = GEN._rx;
near(B.crcl(60, 70, 1.0, false), 5600 / 72, 1e-9, 'crcl male');
near(B.crcl(60, 70, 1.0, true), 5600 / 72 * 0.85, 1e-9, 'crcl female');
near(B.egfr(1.0, 60, true), 142 * Math.pow(1 / 0.7, -1.2) * Math.pow(0.9938, 60) * 1.012, 1e-9, 'egfr');
near(B.bsaMosteller(170, 70), Math.sqrt(170 * 70 / 3600), 1e-12, 'bsa');
near(B.ibw(177.8, false), 73, 1e-9, 'ibw');
near(B.maintenanceFluid(25), 65, 1e-12, 'maintenance fluid');
near(B.alligation(20, 5, 10)[0], 5, 1e-12, 'alligation high parts');
near(B.alligation(20, 5, 10)[1], 10, 1e-12, 'alligation low parts');
near(B.meq(1000, 58.5, 1), 1000 / 58.5, 1e-12, 'meq');
near(B.mosmol(585, 58.5, 2), 20, 1e-12, 'mosmol');
near(B.naclToAdd(30, [[0.3, 0.2]]), 0.21, 1e-12, 'nacl to add');
near(B.dripRate(1000, 480, 15), 1000 * 15 / 480, 1e-12, 'drip rate');
near(B.rateForDose(5 / 1000, 3200 / 1000, 80, 'min'), 7.5, 1e-9, 'rate for dose');
near(B.halfLife(Math.LN2 / 8), 8, 1e-12, 'half-life');
near(B.ssBolus(500, 36, Math.LN2 / 6, 6)[0], 2 * 500 / 36, 1e-9, 'ss bolus peak');
near(B.accumulation(Math.LN2 / 6, 6), 2, 1e-12, 'accumulation');
near(B.auc24FromDose(2000, 5.684), 2000 / 5.684, 1e-12, 'auc from dose');
{ const p = B.levelsToParameters(22.8, 2, 11.4, 8, 1000, 1, 12);
  near(p.k, Math.LN2 / 6, 1e-9, 'sz k'); near(p.tHalf, 6, 1e-9, 'sz half-life');
  near(p.cmax, 22.8 * Math.exp(p.k), 1e-9, 'sz peak');
  near(B.clearance(p.k, p.vd), p.cl, 1e-12, 'sz clearance'); }
near(B.oralTmax(1.2, 0.15), Math.log(1.2 / 0.15) / (1.2 - 0.15), 1e-12, 'oral tmax');
near(B.fractionIonized(4.5, 4.5), 0.5, 1e-12, 'fraction ionized at pKa');
near(B.t90FirstOrder(0.01), Math.log(10 / 9) / 0.01, 1e-12, 't90');
near(B.q10ShelfLife(24, 25, 35), 12, 1e-12, 'q10 shelf life');
near(B.minWeighable(6), 120, 1e-12, 'minimum weighable quantity');
{ const t = B.twoByTwo(15, 85, 25, 75); near(t.rr, 0.6, 1e-12, 'rr'); near(t.arr, 0.1, 1e-12, 'arr'); near(t.nnt, 10, 1e-9, 'nnt'); }
{ const d = B.diagnostic(90, 20, 10, 180); near(d.sensitivity, 0.9, 1e-12, 'sensitivity'); near(d.lrPos, 9, 1e-9, 'lr+');
  near(B.postTest(d.prevalence, d.lrPos), d.ppv, 1e-12, 'post-test probability'); }
const RND = [[/nearest cent/i, 2], [/nearest dollar/i, 0], [/nearest (0\.001|thousandth)/i, 3], [/nearest (0\.01|hundredth)/i, 2], [/nearest (0\.1|tenth)\b/i, 1],
  [/nearest (10|ten)\b/i, -1], [/nearest (100|hundred)\b/i, -2], [/nearest (1,000|1000|thousand)\b/i, -3],
  [/four decimal places/i, 4], [/three decimal places/i, 3], [/two decimal places/i, 2], [/one decimal place/i, 1], [/nearest (whole|[a-z]+)\b/i, 0]];
const roundingAsked = (p) => { for (const [re, d] of RND) if (re.test(p)) return d; return null; };
const fx = (v, d) => (d >= 0 ? B.fx(v, d) : String(B.roundTo(v, d)));
function absTolOf(it) {
  const t = String(it.tol == null ? '' : it.tol).trim();
  if (!t) return 0;
  if (t.endsWith('%')) return parseFloat(t) / 100 * Math.abs(Number(it.answer));
  return parseFloat(t);
}
// an absolute tolerance at most the largest of 0.0015, 1% of the answer and one step of the rounding the prompt asks for
// (0.1 for "to the nearest 0.1"), or 0.5 for a whole-number answer
const tolOk = (v, at, d) => at >= 0 && (at <= Math.max(0.0015, 0.01 * Math.abs(v), d == null ? 0 : Math.pow(10, -d) + 1e-12) || (Number.isInteger(v) && at <= 0.5));
function texts(it) {
  const xs = [it.prompt, it.solution].concat(it.hints || [], it.choices || [], it.header || []);
  if (it.grid) for (const row of it.grid) for (const c of row) if (c.t != null) xs.push(c.t);
  return xs.map(String);
}
function checkText(id, s, it, deep) {
  const xs = texts(it);
  const all = xs.join('\n');
  if (/undefined|NaN|Infinity|\[object|\+ -|- -/.test(all)) fail(id, s, 'bad text', it);
  for (const x of xs) {
    const plain = x.replace(/\\\$/g, '');
    if ((plain.match(/\$/g) || []).length % 2) { fail(id, s, 'odd number of $ (after removing \\$): ' + x.slice(0, 120), null); break; }
    if (/\$\$/.test(plain)) { fail(id, s, 'display math or empty math: ' + x.slice(0, 120), null); break; }
    if (/(^|[^\\])\$\d{1,3}(,\d{3})+/.test(x)) { fail(id, s, 'money without its backslash: ' + x.slice(0, 120), null); break; }
  }
  if (!deep) return;
  for (const x of xs) {
    const p = TX.protect(x);
    for (const m of p.maths) {
      if (m.unclosed) { fail(id, s, 'unclosed math: ' + x.slice(0, 120), null); return; }
      try { katex.renderToString(m.tex, { throwOnError: true, strict: 'ignore', displayMode: m.display }); }
      catch (e) { fail(id, s, 'KaTeX: ' + e.message.slice(0, 120) + ' in $' + m.tex.slice(0, 100) + '$', null); return; }
      const bare = m.tex.replace(/\\(text|mathrm|textrm|operatorname|textit|textbf)\{[^}]*\}/g, ' ').replace(/\\[a-zA-Z]+/g, ' ');
      if (/[a-zA-Z]{3,}\s+[a-zA-Z]{3,}/.test(bare)) { fail(id, s, 'math reads like text (a money dollar sign without its backslash?): $' + m.tex.slice(0, 100) + '$', null); return; }
    }
  }
}
const numOf = (c) => { const t = String(c).replace(/\\\$|\$|,|\s|%|\{,\}|mg\/kg|mg\/L|mg\/dL|mg\/mL|mcg\/kg|mL\/h|mL\/min|mEq\/L|mOsm\/L|L\/h|mg|mcg|mL|kg|mEq|mmol|mOsm|units|tablets|days|hours|h\b|drops\/min|g\b/g, ''); return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null; };
const ids = Object.keys(GEN.generators).sort();
const totals = { num: 0, table: 0, mc: 0 };
for (const id of ids) {
  const kinds = {}, types = {};
  const t0 = Date.now();
  for (let s = 1; s <= N; s++) {
    let it;
    try { it = GEN.make(id, s * 7919); } catch (e) { fail(id, s, 'threw ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)); continue; }
    if (!it.prompt || !it.solution || !(it.hints || []).length) fail(id, s, 'missing prompt, solution or hints', it);
    const m = it.meta;
    if (!m || m.kind == null) fail(id, s, 'no meta.kind', it);
    const kk = JSON.stringify(m && m.kind != null ? m.kind : 0); kinds[kk] = (kinds[kk] || 0) + 1; types[it.type] = (types[it.type] || 0) + 1; totals[it.type] = (totals[it.type] || 0) + 1;
    checkText(id, s, it, s <= 150);
    const want = roundingAsked(it.prompt);
    if (it.type === 'num') {
      const v = Number(it.answer);
      if (!isFinite(v)) { fail(id, s, 'answer not a number', it); continue; }
      if (!K.grade(it, it.answer).correct) fail(id, s, 'key not graded correct', it);
      const at = absTolOf(it);
      const t = String(it.tol || '');
      if (t.endsWith('%') && parseFloat(t) > 0.5) fail(id, s, 'relative tolerance above 0.5%: ' + t, it);
      if (!tolOk(v, at, want)) fail(id, s, 'tolerance too wide or invalid: ' + it.tol + ' for ' + it.answer, it);
      if (want != null && !K.grade(it, fx(v, want)).correct) fail(id, s, 'the key rounded as the prompt asks (' + fx(v, want) + ') is graded wrong', it);
      if (want == null && !/exact|whole|count|how many|number of/i.test(it.prompt)) fail(id, s, 'the prompt does not say how to round', null);
      const delta = at > 0 ? 3 * at : (Number.isInteger(v) ? 1 : 1e-6 * Math.max(1, Math.abs(v)));
      const off = v + delta * (s % 2 ? 1 : -1);
      if (K.grade(it, String(+off.toPrecision(12))).correct) fail(id, s, 'near miss graded correct', it);
      if (v !== 0 && K.grade(it, String(-v)).correct) fail(id, s, 'sign flip graded correct', it);
    } else if (it.type === 'table') {
      if (it.answer.length < 2 || it.answer.length > 16) fail(id, s, 'blank cells: ' + it.answer.length, it);
      if (it.grid.some((row) => row.length !== it.header.length)) fail(id, s, 'row width differs from the header', it);
      if (!K.grade(it, it.answer.map(String)).correct) fail(id, s, 'key not graded correct', it);
      it.answer.forEach((v, k) => { if (!tolOk(v, it.tols[k], want)) fail(id, s, 'cell ' + k + ' tolerance ' + it.tols[k] + ' for ' + v, null); });
      if (want != null && !K.grade(it, it.answer.map((v) => fx(v, want))).correct) fail(id, s, 'the keys rounded as the prompt asks are graded wrong', it);
      for (let k = 0; k < it.answer.length; k++) {
        const v = it.answer[k], tk = it.tols[k];
        const delta = tk > 0 ? 3 * tk : (Number.isInteger(v) ? 1 : 1e-6 * Math.max(1, Math.abs(v)));
        const off = it.answer.map((w, j) => String(j === k ? +(w + delta).toPrecision(12) : w));
        if (K.grade(it, off).correct) { fail(id, s, 'near miss in cell ' + k + ' graded correct', it); break; }
      }
    } else if (it.type === 'mc') {
      if (it.choices.length !== 4) fail(id, s, 'mc needs exactly 4 choices (the ARE form), has ' + it.choices.length, it);
      if (new Set(it.choices.map((c) => String(c).trim())).size !== it.choices.length) fail(id, s, 'duplicate choices', it);
      if (!(it.answer >= 0 && it.answer < it.choices.length)) fail(id, s, 'answer index', it);
      if (!K.grade(it, it.answer).correct) fail(id, s, 'key not graded correct', it);
      const nums = it.choices.map(numOf);
      if (nums.every((x) => x !== null)) {
        for (let a = 0; a < nums.length; a++) for (let b = a + 1; b < nums.length; b++) {
          if (Math.abs(nums[a] - nums[b]) < Math.max(1e-4, 0.01 * Math.max(Math.abs(nums[a]), Math.abs(nums[b])))) { fail(id, s, 'numeric choices too close: ' + it.choices[a] + ' and ' + it.choices[b], null); a = nums.length; break; }
        }
      }
      const prose = (it.solution + ' ' + (it.hints || []).join(' ')).split('\n').map((x) => TX.protect(x).text).join(' ');
      if (/\b(first|second|third|fourth|last) (choice|option)\b|\b(choice|option) [A-D]\b|\([A-D]\)/.test(prose)) fail(id, s, 'position reference to a choice', it);
    } else fail(id, s, 'unexpected type ' + it.type, it);
  }
  const ms = (Date.now() - t0) / N;
  if (ms > 10) { bad++; console.log('FAIL', id, 'slow:', ms.toFixed(2), 'ms per item'); }
  if (Object.keys(kinds).length < 3) { bad++; console.log('FAIL', id, 'fewer than three kinds'); }
  console.log(id, 'ok; kinds', JSON.stringify(kinds), 'types', JSON.stringify(types), ms.toFixed(2) + ' ms');
}
if (!ids.length) { bad++; console.log('FAIL no generators found'); }
console.log('generators:', ids.length, 'items by type:', JSON.stringify(totals));
console.log(bad ? bad + ' failures' : 'all generators pass');
process.exit(bad ? 1 : 0);
