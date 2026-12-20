// Dump generated items as JSON for a cross-check. Usage: node gen_dump.js N OUT.json [part files...]
const fs = require('fs');
const L = require('./gen_lib.js');
const args = process.argv.slice(2);
const N = +args[0], OUT = args[1];
const GEN = L.load(L.parts(args.slice(2)));
const out = [];
for (const id of Object.keys(GEN.generators).sort()) {
  for (let s = 1; s <= N; s++) {
    const it = GEN.make(id, s * 7919);
    const o = { id: id, seed: s * 7919, type: it.type, prompt: it.prompt, answer: it.answer, tol: it.tol, tols: it.tols, header: it.header, choices: it.choices,
      hints: it.hints, solution: it.solution, meta: it.meta };
    if (it.type === 'mc') o.right = it.choices[it.answer];
    if (it.type === 'table') o.grid = it.grid.map((row) => row.map((c) => (c.t != null ? c.t : { blank: c.k })));
    if (it.type === 'hotspot') { o.drawing = it.drawing; o.kp = it.kp; }
    out.push(o);
  }
}
fs.writeFileSync(OUT, JSON.stringify(out));
console.log('dumped', out.length, 'items to', OUT);
