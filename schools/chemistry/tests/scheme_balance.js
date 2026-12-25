#!/usr/bin/env node
/* Mass balance of every drawn reaction scheme: what the drawn products gain or lose against the drawn reactants, step by
   step. A difference is not a fault in itself (water, a proton, carbon dioxide or a reagent named over the arrow is
   usually missing from the drawing), so read each one: it has to be exactly what the words of the step say was added
   or lost.

   usage: node tests/scheme_balance.js CODE[,CODE...] */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const M = require(path.join(ROOT, 'src', 'mol.js'));
const ARROW = /→|⟶|\\rightarrow|\\longrightarrow/;
let steps = 0;
for (const code of process.argv[2].split(',')) {
  const dir = path.join(ROOT, 'content', code);
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.txt')).sort()) {
    fs.readFileSync(path.join(dir, f), 'utf8').split('\n').forEach((line, i) => {
      if (!ARROW.test(line) || (line.match(/\{\{mol/g) || []).length < 2) return;
      line.split(/(?<=[.;:])\s+(?=[A-Z*])/).forEach((sentence) => {
        const part = sentence.split(ARROW).map((side) => {
          const sum = {}; let n = 0;
          for (const m of side.matchAll(/(?:(\d+)\s*)?\{\{mol\s+(\S+)[^}]*\}\}/g)) {
            const mol = M.parse(m[2]); if (mol.errors.length) continue;
            const c = M.counts(mol); n++;
            Object.keys(c).forEach((e) => { sum[e] = (sum[e] || 0) + (+(m[1] || 1)) * c[e]; });
          }
          return { sum, n };
        });
        for (let j = 0; j + 1 < part.length; j++) {
          const a = part[j], b = part[j + 1]; if (!a.n || !b.n) continue;
          steps++;
          const diff = [...new Set([...Object.keys(a.sum), ...Object.keys(b.sum)])].map((e) => [e, (b.sum[e] || 0) - (a.sum[e] || 0)]).filter((x) => x[1])
            .map(([e, v]) => e + (v > 0 ? '+' : '') + v).join(' ');
          console.log(code + ' ' + f.slice(0, -4) + ' line ' + (i + 1) + ' step ' + (j + 1) + ' (' + (diff || 'balanced') + ') ' +
            sentence.replace(/\{\{mol\s+(\S+?)\s*(?:\|\s*([^}]*))?\}\}/g, (_, s, cap) => '[' + (cap || s) + ']').trim().slice(0, 330));
        }
      });
    });
  }
}
console.log(steps + ' steps');
