// Print sample problems from the generators, to read them as a learner would.
// Usage: node gen/gen_sample.js ID [count=6] [--kind TEXT]    (ID such as C2-05, or "all" for one of every kind)
const L = require('./gen_lib.js');
const GEN = L.load(L.parts([]));
const args = process.argv.slice(2), id = args[0] || 'all', count = +(args.find((a) => /^\d+$/.test(a)) || 6);
const ki = args.indexOf('--kind'), want = ki >= 0 ? args[ki + 1] : null;
const show = (it) => {
  console.log('[' + it.gen + ' seed ' + it.seed + ' | ' + it.type + ' | ' + (it.meta && it.meta.kind) + ']');
  console.log('  Q: ' + it.prompt);
  if (it.type === 'mc') it.choices.forEach((c, i) => console.log('     ' + (i === it.answer ? '*' : ' ') + ' ' + c));
  else if (it.type === 'mol') console.log('     smiles ' + it.smiles + ' | name ' + it.name + ' | formula ' + it.formula + ' | pick ' + it.pick + (it.select ? ' | select ' + it.select : '') + ' | answer ' + it.answer);
  else if (it.type === 'table') { console.log('     ' + it.header.join(' | ')); it.grid.forEach((row) => console.log('     ' + row.map((c) => (c.t != null ? c.t : '{' + it.answer[c.k] + ' ±' + it.tols[c.k] + '}')).join(' | '))); }
  else console.log('     answer ' + it.answer + ' tol ' + it.tol + (it.unit ? ' unit ' + it.unit : ''));
  (it.hints || []).forEach((h) => console.log('  H: ' + h));
  console.log('  S: ' + it.solution);
  if (it.meta && it.meta.py) console.log('  py: ' + it.meta.py);
  console.log();
};
const ids = id === 'all' ? Object.keys(GEN.generators).sort() : [id];
for (const g of ids) {
  const seen = new Set();
  let shown = 0;
  for (let s = 1; s < 4000 && shown < (id === 'all' ? 99 : count); s++) {
    const it = GEN.make(g, s * 104729);
    const k = String(it.meta && it.meta.kind);
    if (want && k.indexOf(want) < 0) continue;
    if (id === 'all' && seen.has(k)) continue;
    seen.add(k); shown++; show(it);
  }
}
