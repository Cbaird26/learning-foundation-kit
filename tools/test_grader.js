#!/usr/bin/env node
/* Tests of the answer checker that every school shares (schools/<id>/src/checker.js). Each school has its own copy, so a
   fix has to reach all of them: this runs the same cases on every copy and names the school that fails.

   usage: node tools/test_grader.js [SCHOOL...] */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', 'schools');
const schools = process.argv.length > 2 ? process.argv.slice(2) : fs.readdirSync(ROOT).filter((d) => fs.existsSync(path.join(ROOT, d, 'src', 'checker.js')));
const num = (answer, tol, unit) => ({ type: 'num', answer: String(answer), tol: tol, unit: unit });
const expr = (answer, vars) => ({ type: 'expr', answer: answer, vars: vars });
const CASES = [
  // a tiny key must not accept zero, the wrong sign or a neighboring power of ten
  [num('3.2e-14', '1%'), { right: ['3.2e-14', '3.2x10^-14', '3.2×10⁻¹⁴', '3.21e-14'], wrong: ['0', '-3.2e-14', '3.2e-15', '6.4e-14', '3.3e-14'] }],
  [num('3.98e-19', '1%'), { right: ['3.98e-19', '3.98 × 10^-19'], wrong: ['0', '-3.98e-19', '3.98e-18'] }],
  [num('2.5e-10'), { right: ['2.5e-10'], wrong: ['0', '-2.5e-10', '5e-10'] }],
  [num('0'), { right: ['0', '0.0', 'sin(pi)'], wrong: ['0.001', '-0.001'] }],
  // rounding at the edge of the tolerance
  [num('23.505', '0.005'), { right: ['23.51', '23.50', '23.505'], wrong: ['23.52', '23.49'] }],
  // numbers the way people type them
  [num('1250'), { right: ['1250', '1,250', '1250.0', '+1250', '1.25e3', '1.25x10^3', '1.25 X 10^3', '1.25×10³'], wrong: ['125', '1,251'] }],
  [num('0.25'), { right: ['0.25', '.25', '1/4', '25%'], wrong: ['25', '2.5%'] }],
  [num('7.25', '0.005', '%'), { right: ['7.25', '7.25%', '7.25 %'], wrong: ['0.0725'] }],
  [num('2', undefined, 'per 1,000 client days'), { right: ['2', '2 per 1,000 client days'], wrong: ['3 per 1,000 client days'] }],
  [num('12', undefined, 'cm²'), { right: ['12', '12 cm²'], wrong: ['144'] }],
  // subscripted symbols side by side
  [expr('C_1 + C_2*C_3/(C_2 + C_3)', ['C_1', 'C_2', 'C_3']), { right: ['C_1 + C_2C_3/(C_2 + C_3)', 'C_{1} + C_{2}C_{3}/(C_{2}+C_{3})', '(C_1C_2 + C_1C_3 + C_2C_3)/(C_2+C_3)'], wrong: ['C_1 + C_2C_3', 'C_1C_2C_3/(C_2 + C_3)'] }],
  [expr('p_0*q_0 - p_x*q_x', ['p_0', 'q_0', 'p_x', 'q_x']), { right: ['p_0q_0 - p_xq_x', 'p_0 q_0-p_x q_x'], wrong: ['p_0q_x - p_xq_0'] }],
  [expr('v_0*t', ['v_0', 't']), { right: ['v_0t', 'v_0 t', 'tv_0'], wrong: ['v_0'] }],
];
const TABLE = { type: 'table', answer: [1, -300, 1250], tols: [0.005, 0.5, 0.5] };
let failed = 0, run = 0;
for (const s of schools) {
  const K = require(path.join(ROOT, s, 'src', 'checker.js'));
  const bad = [];
  const want = (item, input, ok) => { run++; const r = K.grade(item, input); if (!!r.correct !== ok) bad.push(JSON.stringify(item.answer) + ' given ' + JSON.stringify(input) + ' should be ' + (ok ? 'right' : 'wrong') + (r.message ? ' (' + r.message + ')' : '')); };
  CASES.forEach(([item, c]) => { c.right.forEach((x) => want(item, x, true)); c.wrong.forEach((x) => want(item, x, false)); });
  if (K.money) {
    [['1', '-300', '1250'], ['+1', '(300)', '+1,250'], ['1.0', '\u2212300', '1.25e3']].forEach((x) => want(TABLE, x, true));
    [['-1', '-300', '1250'], ['+1', '300', '1250'], ['1', '-300', '125']].forEach((x) => want(TABLE, x, false));
  }
  if (bad.length) { failed += bad.length; console.log(s + ': ' + bad.length + ' wrong\n  ' + bad.join('\n  ')); }
}
console.log(schools.length + ' schools, ' + run + ' cases, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
