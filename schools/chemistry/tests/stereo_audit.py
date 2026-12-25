"""List every drawing that carries stereochemistry on a line about a reaction, with the R/S and E/Z labels the structure
engine gives it, so that a reader can hold each one against the text. No program can say whether the drawn isomer is the
one the reaction gives: this list is for reading. In the school's first reading it turned up an aldol product drawn as
the wrong diastereomer (its caption gave no descriptor, so nothing had checked it) and a triene drawn with an E middle
double bond that could not close to a ring. Both had passed two reviews.

usage: python3 tests/stereo_audit.py CODE[,CODE...]
"""
import glob
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = '''const M = require(process.argv[1]);
const L = JSON.parse(require('fs').readFileSync(0, 'utf8'));
console.log(JSON.stringify(L.map((s) => { const m = M.parse(s); if (m.errors.length) return 'cannot be read: ' + m.errors.join('; ');
  M.layout(m, {}); const d = M.descriptors(m);
  return Object.entries(d.atoms).map(([i, v]) => 'atom ' + (+i + 1) + ' ' + v).concat(Object.values(d.bonds)).join(', ') || 'no label (cis and trans on a ring need reading)'; })));'''
REACTION = re.compile(r'→|⟶|\\rightarrow|\\longrightarrow|\bgives?\b|\byields?\b|\bproducts?\b|\bcloses\b|\bforms\b')
rows = []
for code in sys.argv[1].split(','):
    for f in sorted(glob.glob(f'{ROOT}/content/{code}/*.txt')):
        for i, line in enumerate(open(f, encoding='utf-8'), 1):
            if REACTION.search(line):
                for m in re.finditer(r'\{\{mol\s+(\S+)\s*(?:\|\s*([^}]*))?\}\}', line):
                    if re.search(r'[@/\\]', m.group(1)):
                        rows.append((code, os.path.basename(f)[:-4], i, m.group(1), m.group(2) or '', line.strip()))
run = subprocess.run(['node', '-e', NODE, f'{ROOT}/src/mol.js'], input=json.dumps([r[3] for r in rows]), capture_output=True, text=True)
assert run.returncode == 0, run.stderr[-400:]
last = None
for r, label in zip(rows, json.loads(run.stdout)):
    if r[:3] != last:
        print('\n%s %s line %d: %s' % (*r[:3], r[5][:1200]))
        last = r[:3]
    print('   drawn: %s | caption: %s | engine: %s' % (r[3], r[4], label))
print('\n%d drawings on %d lines' % (len(rows), len({r[:3] for r in rows})))
