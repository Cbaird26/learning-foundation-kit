// node draws.js N OUT.json  LESSON "KIND"  [LESSON "KIND" ...]   : N draws of each kind (only what the learner sees, plus the marked index, hints and solution)
const L = require('../gen_lib.js');
const fs = require('fs'), path = require('path');
const SRC = process.env.MC_SRC || path.join(L.ROOT, 'src', 'gen');
const N = +process.argv[2], OUT = process.argv[3], want = process.argv.slice(4);
const partFor = (id) => { const c = id.split('-')[0].toLowerCase(); const f = 'part_' + c + '.js'; return fs.existsSync(path.join(SRC, f)) ? [f] : fs.readdirSync(SRC).filter((x) => /^part_[0-4]_.*\.js$/.test(x)).sort(); };
const cache = {}, out = [];
for (let i = 0; i < want.length; i += 2) {
  const id = want[i], kind = want[i + 1], fsz = partFor(id), key = fsz.join('+');
  const GEN = cache[key] = cache[key] || L.load(fsz.map((f) => path.join(SRC, f)));
  let got = 0, s = 0;
  while (got < N && s < 400 * N) {
    s++;
    const seed = (s * (+process.env.MC_MUL || 7919) + (+process.env.MC_OFF || 13)) >>> 0;
    const it = GEN.make(id, seed);
    if (it.type !== 'mc' || String(it.meta && it.meta.kind) !== kind) continue;
    got++;
    out.push({ id: id, kind: kind, seed: seed, prompt: it.prompt, choices: it.choices, marked: process.env.MC_BREAK && got % 10 === 0 ? (it.answer + 1 + (got / 10) % 3) % 4 : it.answer, hints: it.hints, solution: it.solution });
  }
  if (got < N) console.error('only', got, 'draws of', id, kind);
}
fs.writeFileSync(OUT, JSON.stringify(out));
