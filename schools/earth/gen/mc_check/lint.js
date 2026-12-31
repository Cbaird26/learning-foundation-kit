// text faults that a solver does not see: a plural after 1, a wrong article before a number, doubled words, stray signs
const L = require('../gen_lib.js');
const fs = require('fs'), path = require('path');
const SKIP = ['part_a11.js','part_a12.js','part_s12.js','part_g1.js','part_g2.js','part_g3.js','part_g4.js','part_g5.js','part_r1.js','part_r2.js'];
const SRC = path.join(L.ROOT, 'src', 'gen');
const mine = fs.readdirSync(SRC).filter(f => /^part_.*\.js$/.test(f) && !SKIP.includes(f)).sort();
const groups = [mine.filter(f => /^part_[0-4]_/.test(f))].concat(mine.filter(f => !/^part_[0-4]_/.test(f)).map(f => [f]));
const N = +process.argv[2] || 12000;
const tests = [
  ['plural after 1', /(?<![\d.,^{])\b1 (minutes|years|hours|days|meters|kilometers|layers|times|degrees|months|seconds|weeks|tonnes|wells|feet|halvings|half-lives|deposits|inches)\b/],
  ['one + plural', /\bone (layers|years|minutes|days|halvings|half-lives)\b/],
  ['article a before a vowel number', /\b[Aa] (8|11|18|8\d|8\.\d|11\.\d|18\.\d)\b(?![,\d])/],
  ['article an before a consonant number', /\b[Aa]n (?:[2-79]|1[02-79]|[2-79]\d)\b/],
  ['doubled word', /\b(\w+) \1\b/],
  ['space before punctuation', / [,.;:?](?!\d)/],
  ['double space', /\S  \S/],
  ['hyphen as a minus in text', /(?:^|[\s(])-\d/],
  ['exclamation or please', /!(?!\\)|\bplease\b/i],
  ['em dash', /—/],
  ['zero change', /by (?:about )?0(?:\.0+)? /],
  ['unfilled slot', /\{[a-z]\}(?!\$)|\bundefined\b|\bNaN\b/]
];
const seen = {};
for (const g of groups) {
  const GEN = L.load(g.map(f => path.join(SRC, f)));
  for (const id of Object.keys(GEN.generators)) for (let s = 1; s <= N; s++) {
    const it = GEN.make(id, (s * 6151 + 77) >>> 0);
    if (it.type !== 'mc') continue;
    const all = [['Q', it.prompt], ['S', it.solution]].concat(it.choices.map(c => ['C', c]), it.hints.map(h => ['H', h]));
    for (const [w, t] of all) {
      const plain = String(t).replace(/\$[^$]*\$/g, '#');
      for (const [name, re] of tests) { const m = re.exec(plain); if (m) { const k = id + ' | ' + it.meta.kind + ' | ' + w + ' | ' + name + ' | ' + m[0].trim(); seen[k] = seen[k] || [0, plain.slice(Math.max(0, m.index - 50), m.index + 60).replace(/\n/g, ' ')]; seen[k][0]++; } }
    }
  }
}
Object.keys(seen).sort().forEach(k => console.log(seen[k][0], k, '::', seen[k][1]));
console.log('done');
