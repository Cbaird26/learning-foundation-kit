// list every kind of multiple-choice problem in the given parts, with its count
const L = require('../gen_lib.js');
const fs = require('fs'), path = require('path');
const SKIP = ['part_a11.js','part_a12.js','part_s12.js','part_g1.js','part_g2.js','part_g3.js','part_g4.js','part_g5.js','part_r1.js','part_r2.js'];
const SRC = path.join(L.ROOT, 'src', 'gen');
const mine = fs.readdirSync(SRC).filter(f => /^part_.*\.js$/.test(f) && !SKIP.includes(f)).sort();
const N = +(process.argv[2] || 3000);
// general chemistry parts together
const groups = [mine.filter(f => /^part_[0-4]_/.test(f))].concat(mine.filter(f => !/^part_[0-4]_/.test(f)).map(f => [f]));
let total = 0;
for (const g of groups) {
  let GEN;
  try { GEN = L.load(g.map(f => path.join(SRC, f))); } catch (e) { console.log('LOAD FAIL', g, e.message); continue; }
  for (const id of Object.keys(GEN.generators).sort()) {
    const k = {}; const t = {};
    for (let s = 1; s <= N; s++) { const it = GEN.make(id, s * 7919); const kk = String(it.meta && it.meta.kind); t[it.type]=(t[it.type]||0)+1; if (it.type === 'mc') k[kk] = (k[kk] || 0) + 1; }
    const ks = Object.keys(k);
    total += ks.length;
    if (ks.length) console.log(g.length > 1 ? 'chem' : g[0], id, JSON.stringify(k));
  }
}
console.log('kinds', total);
