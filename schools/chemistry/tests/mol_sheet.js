// A page of drawn structures to look at (the engine's drawings are checked by eye as well as by tests).
// Usage: node tests/mol_sheet.js out.html "name|SMILES" ...   or   node tests/mol_sheet.js out.html @tests/structures/gallery.txt
// Then: python3 tests/shot.py out.html out.png 1500   to make a picture of the page.
const fs = require('fs'), M = require('../src/mol.js');
const out = process.argv[2];
let items = process.argv.slice(3);
if (items[0] && items[0][0] === '@') items = fs.readFileSync(items[0].slice(1), 'utf8').split('\n').filter((l) => l.trim() && l[0] !== '#');
let html = '<!doctype html><meta charset="utf-8"><style>body{font:13px system-ui;margin:10px;background:#fff;color:#111}.c{display:inline-block;vertical-align:top;border:1px solid #ccc;margin:4px;padding:4px;text-align:center}.c small{display:block;max-width:260px;color:#555}.mol-wedge{fill:currentColor;stroke:none}.bad{color:#b00}.mol-hit{fill:rgba(0,90,200,.10);stroke:rgba(0,90,200,.5)}.mol-hl{fill:rgba(255,190,0,.5);stroke:rgba(255,190,0,.5);stroke-width:14;stroke-linecap:round}</style>';
items.forEach((it) => {
  const k = it.indexOf('|'), name = it.slice(0, k), smi = it.slice(k + 1).split('|')[0], opt = it.slice(k + 1).split('|')[1] || '';
  const m = M.parse(smi);
  if (m.errors.length) { html += '<div class="c bad">' + name + '<small>' + m.errors.join('; ') + '</small></div>'; return; }
  const o = {}; if (opt.indexOf('hot') >= 0) { o.hot = true; o.maxW = 9; } if (opt.indexOf('group') >= 0) o.pick = 'group'; if (opt.indexOf('bond') >= 0) o.pick = 'bond';
  M.layout(m, o);
  const d = M.descriptors(m);
  html += '<div class="c">' + M.svg(m, o) + '<small>' + name + ' · ' + M.formula(m) + (m.clash ? ' · <b class="bad">clash ' + m.clash.toFixed(1) + '</b>' : '') + ' ' + Object.keys(d.atoms).map((x) => d.atoms[x]).join('') + Object.keys(d.bonds).map((x) => d.bonds[x]).join('') + '</small></div>';
});
fs.writeFileSync(out, html);
