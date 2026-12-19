const fs = require('fs'), L = require('/home/claude/architecture/gen/gen_lib.js');
const GEN = L.load(L.parts(['/home/claude/architecture/src/gen/part_c12.js']));
const N = +process.argv[2], out = [];
for (const id of Object.keys(GEN.generators).sort()) for (let s = 1; s <= N; s++) { const it = GEN.make(id, s * 7919); if (it.type === 'table') out.push({ id: id, seed: s * 7919, answer: it.answer, tols: it.tols }); }
fs.writeFileSync(process.argv[3], JSON.stringify(out));
