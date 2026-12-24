#!/usr/bin/env node
// Which compounds of the generators' libraries does a lesson already use? A fresh problem on the compound of a worked example, or of
// one of the lesson's own questions, would be half answered by the page above it, so the structure generators leave those compounds out.
//
//     node scripts/gen_used.js            write src/gen/part_7_used.js (scripts/build_generators.py runs this first)
//     node scripts/gen_used.js --list     also print what was found, lesson by lesson
//
// A compound counts as used when the lesson draws it (as {{mol SMILES | name}}, in a smiles: line or in struct('SMILES')), compared by its
// bonds without regard to R/S or E/Z, or when its library name stands in the lesson's text. A lesson that is not written yet uses nothing.
const fs = require('fs'), path = require('path');
const L = require('../gen/gen_lib.js');
const ROOT = L.ROOT, M = globalThis.ToEMol;
const LESSONS = ['C14-01', 'C14-02', 'C14-05', 'C15-01', 'U7-01', 'U7-02', 'U7-08', 'U8-03'];
const OUT = path.join(ROOT, 'src', 'gen', 'part_7_used.js');

function finger(smiles) {
  const m = M.parse(smiles.replace(/@/g, '').replace(/[\/\\]/g, ''));
  if (m.errors.length) return null;
  let k = m.atoms.map((a) => a.el + a.h + (a.charge || '') + (a.ring ? 'r' : ''));
  for (let it = 0; it < 4; it++) k = m.atoms.map((a, i) => k[i].slice(0, 60) + '(' + a.nbrs.map((j) => k[j].slice(0, 60)).sort().join(',') + ')').map(short);
  return M.formula(m) + '|' + k.slice().sort().join(' ');
}
function short(s) { let h = 5381, g = 52711; for (let i = 0; i < s.length; i++) { h = (h * 33 ^ s.charCodeAt(i)) >>> 0; g = (g * 31 + s.charCodeAt(i)) >>> 0; } return h.toString(36) + g.toString(36); }

const parts = L.parts([]).filter((p) => path.basename(p) !== path.basename(OUT));
const mols = L.load(parts)._data().mols;
const lib = mols.map((x) => ({ name: x[0], f: finger(x[1]) }));
const used = {};
LESSONS.forEach((id) => {
  const file = path.join(ROOT, 'content', id.slice(0, id.indexOf('-')), 'L' + id.slice(-2) + '.txt');
  if (!fs.existsSync(file)) return;
  const text = fs.readFileSync(file, 'utf8'), seen = {};
  const re = /\{\{mol\s+([^\s|}]+)|^smiles:\s*(\S+)|struct\(\s*['"]([^'"]+)['"]/gm;
  let m;
  while ((m = re.exec(text))) { const f = finger(m[1] || m[2] || m[3]); if (f) seen[f] = 1; }
  const names = {};
  lib.forEach((x) => {
    const bare = x.name.replace(/\s*\([^)]*\)\s*$/, '').replace(/^(a|an|the) /, '');
    const rx = new RegExp('(^|[^A-Za-z0-9-])' + bare.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-z0-9-])', 'i');
    if (seen[x.f] || rx.test(text)) names[x.name] = 1;
  });
  used[id] = Object.keys(names).sort();
});
const lines = Object.keys(used).map((id) => "    '" + id + "': [" + used[id].map((n) => "'" + n.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'").join(', ') + ']');
fs.writeFileSync(OUT, '  // Written by scripts/gen_used.js; do not edit. The library compounds that each lesson with a structure generator already uses in its own\n' +
  '  // examples, records and questions: its generator leaves them out.\n  const gUsedIn = {\n' + lines.join(',\n') + '\n  };\n' +
  '  const gFree = function (lesson, mol) { return (gUsedIn[lesson] || []).indexOf(mol[0]) < 0; };\n');
if (process.argv.indexOf('--list') > 0) Object.keys(used).forEach((id) => console.log(id + ' (' + used[id].length + '): ' + used[id].join('; ')));
console.log('part_7_used.js: ' + Object.keys(used).map((id) => id + ' ' + used[id].length).join(', ') + ' of ' + new Set(lib.map((x) => x.name)).size + ' compounds left out');
