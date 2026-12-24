const K = require('/home/claude/chemistry/src/checker.js');
let fails = 0;
function t(item, input, expect) {
  const r = K.grade(item, input);
  if (r.correct !== expect) { fails++; console.log('FAIL', JSON.stringify(item), JSON.stringify(input), '->', JSON.stringify(r)); }
}
const num = (a, extra) => Object.assign({ type: 'num', answer: a }, extra || {});
t(num('7'), '7', true); t(num('7'), 'x = 7', true); t(num('7'), '7.0', true); t(num('7'), '8', false);
t(num('3/4'), '0.75', true); t(num('3/4'), '6/8', true); t(num('sqrt(2)/2'), '1/sqrt2', true); t(num('sqrt(2)/2'), '0.7071', false);
t(num('2pi'), '2π', true); t(num('2pi'), '6.2832', false); t(num('2pi'), '6.28', true && false);
t(num('9.81', { tol: '1%' }), '9.8', true); t(num('3.14', { tol: '0.005' }), '3.142', true);
t(num('-2'), '(-8)^(1/3)', true); t(num('120'), '5!', true); t(num('-i/2'), '-0.5i', true); t(num('1+2i'), '1 + 2i', true);
t(num('inf'), '∞', true); t(num('dne'), 'DNE', true); t(num('e^2'), 'exp(2)', true); t(num('ln(2)'), 'log(2)/log(e)', true);
t(num('3'), 'log_2(8)', true); t(num('3'), 'log2(8)', true); t(num('2'), 'log(100)', true);
t(num('6', { unit: 'm/s' }), '6 m/s', true);
t(num('1.5e3'), '1500', true); t(num('1500'), '1.5*10^3', true); t(num('1500'), '1.5×10^3', true);
// a tiny key: the grader's small fixed allowances must shrink with it, or zero and the wrong sign would count
t(num('2.455e-13', { tol: '5%' }), '2.5e-13', true); t(num('2.455e-13', { tol: '5%' }), '0', false); t(num('2.455e-13', { tol: '5%' }), '-2.455e-13', false);
t(num('2.455e-13', { tol: '5%' }), '3.5e-13', false); t(num('6.626e-34'), '6.626e-34', true); t(num('6.626e-34'), '0', false); t(num('6.626e-34'), '6.7e-34', false);
t(num('1.8e-5', { tol: '5%' }), '1.8x10^-5', true); t(num('1.8e-5', { tol: '5%' }), '1.8e-6', false); t(num('6.022e23', { tol: '1%' }), '6.02e23', true); t(num('6.022e23', { tol: '1%' }), '6.02e22', false);
// a key on a rounding boundary accepts both neighbors: half a unit means half a unit, whatever the binary arithmetic makes of it
t(num('23.505', { tol: '0.005' }), '23.51', true); t(num('23.505', { tol: '0.005' }), '23.50', true); t(num('23.505', { tol: '0.005' }), '23.52', false); t(num('23.505', { tol: '0.005' }), '23.49', false);
t(num('0.125', { tol: '0.005' }), '0.13', true); t(num('0.125', { tol: '0.005' }), '0.12', true); t(num('0.125', { tol: '0.005' }), '0.14', false); t(num('2.455e-13', { tol: '5%' }), '2.60e-13', false);
// a key of exactly zero keeps them, so floating-point noise still counts as zero
t(num('0'), 'sin(pi)', true); t(num('0'), 'cos(pi/2)', true); t(num('0', { tol: '1%' }), 'sin(pi)', true); t(num('0'), '0.001', false);
const ex = (a, vars, extra) => Object.assign({ type: 'expr', answer: a, vars: vars }, extra || {});
// worksheet blanks: a tiny key does not accept zero or its neighbor in size, and a blank on a rounding edge accepts the listed neighbor only
{
  const T = { type: 'table', answer: [1.33e-10, 4.76], tols: [0.005e-10, 0.005], alts: { 1: 4.75 } };
  t(T, ['1.33e-10', '4.76'], true); t(T, ['1.33x10^-10', '4.75'], true); t(T, ['0', '4.76'], false); t(T, ['-1.33e-10', '4.76'], false);
  t(T, ['1.5e-10', '4.76'], false); t(T, ['1.33e-10', '4.77'], false); t(T, ['1.33e-10', '4.74'], false); t(T, ['1.33e-10', '4.755'], true);
  t({ type: 'table', answer: [21.7], tols: [0.05] }, ['21.6'], false); t({ type: 'table', answer: [21.7], tols: [0.05], alts: { 0: 21.6 } }, ['21.6'], true);
  t({ type: 'table', answer: [0, 23.505], tols: [0.5, 0.005] }, ['0', '23.51'], true);
  t({ type: 'table', answer: [1, -2, 0], tols: [0.5, 0.5, 0.5] }, ['+1', '-2', '0'], true); t({ type: 'table', answer: [-1], tols: [0.5] }, ['+1'], false); t({ type: 'table', answer: [1], tols: [0.5] }, ['+-1'], false);
  t({ type: 'num', answer: '3', tol: '0' }, '+3', true); t({ type: 'num', answer: '-3', tol: '0' }, '+3', false);
}
// subscripted symbols typed side by side, with no multiplication sign between them
t(ex('R*T_1*T_2/(T_2 - T_1)', ['R', 'T_1', 'T_2']), 'RT_1T_2/(T_2-T_1)', true); t(ex('T_1*T_2', ['T_1', 'T_2']), 'T_1T_2', true); t(ex('T_1*T_2', ['T_1', 'T_2']), 'T_2T_1', true);
t(ex('T_1*T_2', ['T_1', 'T_2']), 'T_1+T_2', false); t(ex('k_B*T', ['k_B', 'T']), 'k_BT', true); t(ex('x_1*x_2', ['x_1', 'x_2']), 'x_1x_2', true); t(ex('T_1*T_2', ['T_1', 'T_2']), 'T_{1}T_{2}', true);
t(ex('P_1*V_1/T_1', ['P_1', 'V_1', 'T_1']), 'P_1V_1/T_1', true); t(ex('x_A*P_A', ['x_A', 'P_A']), 'x_AP_A', true); t(ex('n*R*T_1*ln(V_2/V_1)', ['n', 'R', 'T_1', 'V_1', 'V_2']), 'nRT_1ln(V_2/V_1)', true);
{ const r = K.grade(ex('T_1*T_2', ['T_1', 'T_2']), '_2'); if (!r.invalid || /null|undefined|Cannot read/.test(r.message || '')) { fails++; console.log('FAIL: a stray underscore must give a message a learner can read, got', JSON.stringify(r)); } }
{ const r = K.grade(ex('T_1*T_2', ['T_1', 'T_2']), 'T_1T_3'); if (!r.invalid || !/Unknown symbol/.test(r.message || '')) { fails++; console.log('FAIL: an unknown subscripted symbol must be named, got', JSON.stringify(r)); } }
t(ex('x + 8', ['x']), '8+x', true); t(ex('x + 8', ['x']), 'x+9', false);
t(ex('3x^2 sin(x) + x^3 cos(x)', ['x']), 'x^3cos x + 3x^2 sin x', true);
t(ex('sin(2x)', ['x']), 'sin2x', true); t(ex('sin(2x)', ['x']), '2sin(x)cos(x)', true);
t(ex('x(x+1)', ['x'], { form: 'factored' }), 'x^2+x', false); t(ex('x(x+1)', ['x'], { form: 'factored' }), '(x+1)x', true);
t(ex('x^2+5x+6', ['x'], { form: 'expanded' }), '(x+2)(x+3)', false); t(ex('x^2+5x+6', ['x'], { form: 'expanded' }), '6+5x+x^2', true);
t(ex('x^3/3', ['x'], { const: true }), 'x^3/3 + 5', true);
t(ex('m*g*h', ['m', 'g', 'h']), 'mgh', true); t(ex('v_0 t + g t^2/2', ['v_0', 't', 'g']), 'v_0t + 0.5g t^2', true);
t(ex('e^(-x)', ['x']), 'exp(-x)', true); t(ex('e^(-x)', ['x']), 'e^-x', true); t(ex('1/(2pi)', ['x']), '1/(2pi)', true);
t(ex('omega^2', ['omega']), 'ω^2', true); t(ex('sqrt(x-3)', ['x'], { domain: 'x: 3.5..6' }), '(x-3)^(1/2)', true);
t(ex('x', ['x']), 'y', false); t(ex('abs(x-1)', ['x']), '|x-1|', true); t(ex('sin(x)^2', ['x']), 'sin^2(x)', true);
const li = (a, extra) => Object.assign({ type: 'list', answer: a }, extra || {});
t(li('2, 3'), '3, 2', true); t(li('2, 3'), 'x = 3 or x = 2', true); t(li('2, 3'), '2', false); t(li('2, 3'), '{2, 3}', true);
t(li('none'), 'no solution', true); t(li('-sqrt(2), sqrt(2)'), '±? '.replace('±? ', '-1.41421356237, 1.41421356237'), true);
t(li('0, 2'), '2, sin(pi)', true); t(li('1e-13, 2e-13'), '2e-13, 1e-13', true); t(li('1e-13, 2e-13'), '0, 0', false);
const tu = (a, extra) => Object.assign({ type: 'tuple', answer: a }, extra || {});
t(tu('(2, -1)'), '(2,-1)', true); t(tu('(2, -1)'), '(-1, 2)', false); t(tu('(2, -1)'), 'x=2, y=-1', true); t(tu('(3, 4, 0)'), '<3,4,0>', true);
t({ type: 'mc', answer: 2 }, 2, true); t({ type: 'ms', answer: [0, 2] }, [2, 0], true);
console.log('previews:', K.preview('3x^2 sin x + sqrt(2)/2', { vars: ['x'] }), '|', K.preview('e^-x/(2pi)', { vars: ['x'] }));
console.log(fails ? fails + ' failures' : 'all passed');
