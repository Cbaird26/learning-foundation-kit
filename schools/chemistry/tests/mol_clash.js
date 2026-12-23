// Lists the structures in the given files that the engine cannot draw cleanly (the validator refuses these in lessons).
// Usage: node tests/mol_clash.js tests/structures/gallery.txt
const fs = require('fs'), M = require('../src/mol.js');
let n = 0, bad = 0;
process.argv.slice(2).forEach((f) => fs.readFileSync(f, 'utf8').split('\n').filter((l) => l.trim() && l[0] !== '#').forEach((l) => {
  const [name, smi] = l.split('|'); n++;
  const m = M.parse(smi);
  if (m.errors.length) { bad++; console.log('ERR', name, smi, m.errors.join('; ')); return; }
  M.layout(m); const a = m.clash;
  const m2 = M.parse(smi); M.layout(m2, { maxW: 9 });
  if (a > 0 || m2.clash > 0) { bad++; console.log('clash', a.toFixed(1), m2.clash.toFixed(1), name, smi); }
}));
console.log(n + ' structures, ' + bad + ' with a problem');
