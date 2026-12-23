// A page of click-the-structure drawings in every state (idle, chosen, right, wrong, missed), with the site's own
// stylesheet, to look at. Usage: node tests/mol_states.js out.html [dark]
const fs = require('fs'), M = require('../src/mol.js');
const css = fs.readFileSync(__dirname + '/../src/app.css', 'utf8');
const dark = process.argv[3] === 'dark';
const cases = [
  ['atoms, idle', 'CC(=O)Oc1ccccc1C(=O)O', { hot: true, pick: 'atom' }],
  ['atoms, chosen', 'CC(=O)Oc1ccccc1C(=O)O', { hot: true, pick: 'atom', state: { a1: 'sel', a12: 'sel', a5: 'sel' } }],
  ['atoms, marked', 'CC(=O)Oc1ccccc1C(=O)O', { pick: 'atom', state: { a1: 'right', a12: 'wrong', a10: 'missed' } }],
  ['bonds, idle', 'CC=CC(C)=C(C)C(=O)OC', { hot: true, pick: 'bond' }],
  ['bonds, chosen', 'CC=CC(C)=C(C)C(=O)OC', { hot: true, pick: 'bond', state: { b1: 'sel', b7: 'sel' } }],
  ['bonds, marked', 'CC=CC(C)=C(C)C(=O)OC', { pick: 'bond', state: { b1: 'right', b4: 'wrong', b7: 'missed' } }],
  ['groups, idle', 'CC(=O)Oc1ccc(cc1)C(=O)NCCO', { hot: true, pick: 'group' }],
  ['groups, chosen', 'CC(=O)Oc1ccc(cc1)C(=O)NCCO', { hot: true, pick: 'group', state: { g0: 'sel' } }],
  ['groups, marked', 'CC(=O)Oc1ccc(cc1)C(=O)NCCO', { pick: 'group', state: { g0: 'right', g1: 'wrong', g2: 'missed' } }],
  ['all carbons shown', 'CC(C)C(=O)C', { hot: true, pick: 'atom', carbons: 'all' }],
  ['explicit hydrogens', '[H]C([H])([H])C(=O)C([H])([H])C(=O)OC', { hot: true, pick: 'atom', state: { a5: 'sel' } }],
  ['penicillin atoms', 'CC1([C@@H](N2[C@H](S1)[C@@H](C2=O)NC(=O)CC3=CC=CC=C3)C(=O)O)C', { hot: true, pick: 'atom', maxW: 9 }],
  ['glucose groups', 'OC[C@H]1O[C@@H](O)[C@H](O)[C@@H](O)[C@@H]1O', { hot: true, pick: 'group' }],
  ['ATP groups', 'Nc1ncnc2c1ncn2[C@@H]1O[C@H](COP(=O)(O)OP(=O)(O)OP(=O)(O)O)[C@@H](O)[C@H]1O', { hot: true, pick: 'group', maxW: 9 }],
];
let html = '<!doctype html><meta charset="utf-8"><style>' + css + '\nbody{padding:16px;background:var(--bg)} .card{display:inline-block;vertical-align:top;margin:6px;padding:10px;border:1px solid var(--rule);border-radius:8px;background:var(--surface)} .cap{font:12px var(--f-ui);color:var(--ink-2)}</style>' +
  '<body' + (dark ? ' data-theme="dark"' : '') + '>';
cases.forEach(([name, smi, o]) => {
  const m = M.parse(smi); M.layout(m, o.maxW ? { maxW: o.maxW } : {});
  const sz = M.size(m, o);
  html += '<div class="card"><div class="mol-scroll">' + M.svg(m, o) + '</div><div class="cap">' + name + ' · ' + sz.w + '×' + sz.h + ' · ' + M.targets(m, o.pick).length + ' targets</div></div>';
});
fs.writeFileSync(process.argv[2], html + '</body>');
