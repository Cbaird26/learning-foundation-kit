// Fresh problems whose tolerance accepts the very mistake that their solution warns about.
// Usage: node gen/gen_traps.js [N=600] [part files...]
// Reads each solution of a number problem for sentences that speak of a mistake ("would give", "instead", "forgetting ...") and asks whether a
// number printed there would be accepted as the answer. A hit in many draws is a fault: refuse such draws with again(), or change the numbers.
const L = require('./gen_lib.js');
const args = process.argv.slice(2), GEN = L.load(L.parts(args)), N = +(args.find((a) => /^\d+$/.test(a)) || 600);
const WARN = /\b(would|instead|mistake|forget\w*|wrong\w*|leav\w+ out|without|ignor\w+|had you|if you|confus\w+|mix\w* up|not the)\b/i;
const numbers = (s) => {
  const t = s.replace(/\{,\}/g, '').replace(/(\d),(?=\d{3}\b)/g, '$1').replace(/−/g, '-'), out = [];
  const re = /(\d+(?:\.\d+)?)(?:\s*\\times\s*10\^\{?(-?\d+)\}?)?/g;
  let m;
  while ((m = re.exec(t))) out.push(+m[1] * Math.pow(10, +(m[2] || 0)));
  return out;
};
const st = {};
for (const g of Object.keys(GEN.generators).sort()) for (let s = 1; s <= N; s++) {
  const it = GEN.make(g, s * 7907 + 3);
  if (it.type !== 'num') continue;
  const kind = g + ' ' + ((it.meta || {}).kind || ''), k = st[kind] = st[kind] || { n: 0, bad: 0, ex: '' };
  k.n++;
  const sentences = it.solution.split(/(?<=[.!?;:])\s+(?=[A-Z$])|(?<=;)\s+/).filter((x) => WARN.test(x));
  const ans = Math.abs(Number(it.answer));
  for (const x of sentences) for (const v of numbers(x)) {
    if (Math.abs(v - ans) <= (it.tol || 0) + 1e-12 && Math.abs(v - ans) > 1e-9 * Math.max(1, ans)) { k.bad++; if (!k.ex) k.ex = 'answer ' + it.answer + ' ± ' + it.tol + ' | ' + x.slice(0, 240); break; }
  }
}
let hits = 0;
for (const [k, v] of Object.entries(st)) if (v.bad) { hits++; console.log((100 * v.bad / v.n).toFixed(1) + '% of ' + v.n + '  ' + k + '\n      ' + v.ex); }
console.log(Object.keys(st).length + ' kinds of number problems read; ' + hits + ' to look at');
