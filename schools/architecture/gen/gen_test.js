// Exercise the Architecture ARE-style generators. Usage: node gen_test.js [N=2000] [part files...] (default: every part).
// Every item must be well formed and graded correct with its own key (also when rounded as the prompt asks), graded
// wrong for near misses, carry a sensible tolerance, balanced math with money written \$, TeX that KaTeX can render,
// exactly four distinct and well-separated mc choices, metadata with a kind, at least three kinds per generator, and
// (hotspots) a drawing whose answer region can be clicked and whose other regions grade wrong.
const L = require('./gen_lib.js');
const K = require('/home/claude/architecture/src/checker.js');
const TX = require('/home/claude/architecture/src/mathtext.js');
const katex = require('/opt/npm-tools/node_modules/katex');
const args = process.argv.slice(2);
const N = +(args.find((a) => /^\d+$/.test(a)) || 2000);
const GEN = L.load(L.parts(args));
let bad = 0;
const fail = (id, seed, msg, it) => { if (bad++ < 40) console.log('FAIL', id, seed, msg, it ? JSON.stringify(it).slice(0, 700) : ''); };
const near = (a, b, t, what) => { if (!(Math.abs(a - b) <= t)) { bad++; console.log('FAIL helper', what, a, b); } };
// shared helpers against closed forms and the building module's values
const B = GEN._bld;
{ const b = B.beam(20, [['w', 0, 20, 1.5], ['P', 10, 6]], [0, 20]); near(b.reactions.A, 18, 1e-9, 'beam RA'); near(b.maxM, 105, 1e-9, 'beam Mmax'); near(b.maxV, 18, 1e-9, 'beam Vmax'); }
{ const b = B.beam(25, [['w', 0, 25, 1.2], ['P', 23, 5]], [0, 20]); near(b.reactions.B, 24.5, 1e-9, 'overhang RB'); near(b.minM, -30, 1e-9, 'overhang Mmin'); near(b.maxM, 45.9375, 1e-9, 'overhang Mmax'); }
{ const b = B.beam(10, [['w', 0, 10, 0.5], ['P', 10, 3]], 'cantilever'); near(b.minM, -55, 1e-9, 'cantilever M'); }
near(B.dewPoint(70, 35), 41.0903155, 1e-6, 'dew point 70/35'); near(B.satP(68), 2333.44, 0.05, 'psat 68F');
near(B.solarAlt(40, 23.45, 12), 73.45, 1e-9, 'noon altitude'); near(B.solarAz(42.36, B.declination(355), 10.5), 157.912, 0.005, 'azimuth');
near(B.declination(172), 23.45, 0.01, 'declination June 21'); near(B.profileT([0.68, 0.45, 13, 0.62, 0.17], 70, 10)[3], 13.18, 0.005, 'profile');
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
  const xs = texts(it).map((x) => x.replace(/```drawingjson\n[\s\S]*?\n```/g, ' '));
  const all = xs.join('\n');
  if (/undefined|NaN|Infinity|\[object|\+ -|- -/.test(all)) fail(id, s, 'bad text', it);
  for (const x of xs) {
    const plain = x.replace(/\\\$/g, '');
    if ((plain.match(/\$/g) || []).length % 2) { fail(id, s, 'odd number of $ (after removing \\$): ' + x.slice(0, 120), null); break; }
    if (/\$\$/.test(plain)) { fail(id, s, 'display math or empty math: ' + x.slice(0, 120), null); break; }
    if (/(^|[^\\])\$\d{1,3}(,\d{3})+/.test(x)) { fail(id, s, 'money without its backslash: ' + x.slice(0, 120), null); break; }
  }
  // figures in the text must be valid drawing JSON
  for (const x of texts(it)) for (const m of x.matchAll(/```drawingjson\n([\s\S]*?)\n```/g)) { try { const d = JSON.parse(m[1]); if (!(d.w > 0 && d.h > 0 && Array.isArray(d.shapes))) throw 0; } catch (e) { fail(id, s, 'a figure is not valid drawing JSON', null); } }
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
const numOf = (c) => { const t = String(c).replace(/\\\$|\$|,|\s|%|\{,\}|°F|°|ft²|ft|in\.|in|kips|kip-ft|psf|plf|Btu\/h|fc|cfm|dB|lb/g, ''); return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null; };
function hotCheck(id, s, it) {
  const d = it.drawing;
  if (!d || !(d.w > 0 && d.h > 0) || !Array.isArray(d.shapes)) { fail(id, s, 'hotspot without a drawing', it); return; }
  const regs = d.shapes.filter((q) => q.id && /^(rect|poly|circle|zone)$/.test(q.k));
  const ans = it.answer || [];
  if (!ans.length || ans.some((a) => !regs.some((q) => q.id === a))) { fail(id, s, 'answer ids are not regions of the drawing: ' + JSON.stringify(ans), it); return; }
  const others = regs.filter((q) => ans.indexOf(q.id) < 0);
  if (others.length < 2) fail(id, s, 'fewer than two wrong regions', it);
  const M = Math.max(d.w, d.h);
  for (const q of d.shapes) {
    const b = /^(rect|zone|poly|circle)$/.test(q.k) ? B.shapeBounds(q) : null;
    if (b && (b[0] < -0.02 * d.w || b[1] < -0.02 * d.h || b[2] > 1.02 * d.w || b[3] > 1.02 * d.h)) { fail(id, s, 'shape outside the drawing: ' + (q.id || q.k), null); break; }
    if ((q.text || q.label || '').match(/\$[^$]+\$|\\[A-Za-z]+/)) { fail(id, s, 'math in drawing text: ' + (q.text || q.label), null); break; }
  }
  const area = (q) => (q.k === 'rect' || q.k === 'zone' ? q.w * q.h : q.k === 'circle' ? Math.PI * q.r * q.r : Math.abs(q.pts.reduce((t, p, i) => { const n = q.pts[(i + 1) % q.pts.length]; return t + p[0] * n[1] - n[0] * p[1]; }, 0)) / 2);
  let tot = 0;
  for (const a of ans) {
    const q = regs.find((x) => x.id === a), b = B.shapeBounds(q);
    if (Math.min(b[2] - b[0], b[3] - b[1]) < 0.025 * M - 1e-9) fail(id, s, 'answer region ' + a + ' is smaller than 2.5% of the drawing across', null);
    tot += area(q);
    // the share of the answer region that grades right
    let ins = 0, ok = 0;
    for (let i = 0; i < 30; i++) for (let j = 0; j < 30; j++) {
      const x = b[0] + (i + 0.5) * (b[2] - b[0]) / 30, y = b[1] + (j + 0.5) * (b[3] - b[1]) / 30;
      if (B.hotHit({ w: d.w, h: d.h, shapes: [q] }, x, y) !== a) continue;
      ins++; if (ans.indexOf(B.hotHit(d, x, y)) >= 0) ok++;
    }
    if (ins && ok < 0.95 * ins) fail(id, s, 'answer region ' + a + ' is partly covered by other regions (' + Math.round(100 * ok / ins) + '% of it grades right)', null);
  }
  if (tot > 0.30 * d.w * d.h) fail(id, s, 'the answer covers ' + Math.round(100 * tot / (d.w * d.h)) + '% of the drawing', null);
  const kp = B.hotKeyPoint(d, ans);
  if (!kp || !K.grade(it, { x: kp[0], y: kp[1] }).correct) fail(id, s, 'the key point does not grade right', it);
  for (const q of others) {
    const p = B.hotKeyPoint(d, [q.id]);
    if (p && K.grade(it, { x: p[0], y: p[1] }).correct) { fail(id, s, 'a click in the wrong region ' + q.id + ' grades right', null); break; }
  }
  if (!/\b(click|mark|select|tap)\b/i.test(it.prompt)) fail(id, s, 'a hotspot prompt should say what to click', null);
}
const ids = Object.keys(GEN.generators).sort();
const totals = { num: 0, table: 0, mc: 0, hotspot: 0 };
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
    } else if (it.type === 'hotspot') {
      hotCheck(id, s, it);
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
