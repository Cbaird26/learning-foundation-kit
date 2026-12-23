"""Write the element and isotope data into the two places that use them, from the two source files:
work/elements.txt (CIAAW abridged standard atomic weights) and work/isotopes.txt (NIST isotope masses and
representative abundances). Fills the marked blocks of src/mol.js (the structure engine), src/chemlib.js (the
calculations behind the tools) and src/chem.py (the in-page Python module), so that a molar mass is the same number in a drawing, a tool and a learner's program.
Run after changing either source file, then run scripts/embed_chem.py and scripts/pyworker.py."""
import re
ROOT = '/home/claude/chemistry'
els, iso = [], {}
for l in open(f'{ROOT}/work/elements.txt', encoding='utf-8'):
    if l.startswith('#') or not l.strip():
        continue
    z, s, name, w = l.strip().split('|')
    els.append((s, int(z), w, name))
for l in open(f'{ROOT}/work/isotopes.txt', encoding='utf-8'):
    if l.startswith('#') or not l.strip():
        continue
    s, a, m, f = l.strip().split('|')
    iso.setdefault(s, []).append((int(a), m, f))
assert len(els) == 118 and [e[1] for e in els] == list(range(1, 119))
el_data = ';'.join(f'{s},{z},{w},{name}' for s, z, w, name in els)
iso_data = ';'.join(f'{s},{a},{m},{f}' for s, L in iso.items() for a, m, f in L)
# the most abundant isotope of each element, for monoisotopic masses; D is deuterium
mono = {s: max(L, key=lambda t: float(t[2]))[1] for s, L in iso.items()}
mono_js = 'H: ' + mono['H'] + ', D: ' + [m for a, m, f in iso['H'] if a == 2][0] + ', ' + ', '.join(f'{s}: {m}' for s, m in mono.items() if s != 'H')

p = f'{ROOT}/src/mol.js'
s = open(p, encoding='utf-8').read()
s, n = re.subn(r"/\*ELEMENTS-BEGIN\*/.*?/\*ELEMENTS-END\*/", lambda m: "/*ELEMENTS-BEGIN*/\n  const EL_DATA = '" + el_data + "';\n  /*ELEMENTS-END*/", s, count=1, flags=re.S)
assert n == 1, 'no ELEMENTS block in mol.js'
s, n = re.subn(r"/\*MONO-BEGIN\*/.*?/\*MONO-END\*/", lambda m: "/*MONO-BEGIN*/\n  const MONO = { " + mono_js + " };\n  /*MONO-END*/", s, count=1, flags=re.S)
assert n == 1, 'no MONO block in mol.js'
open(p, 'w', encoding='utf-8').write(s)

p = f'{ROOT}/src/chemlib.js'
s = open(p, encoding='utf-8').read()
s, n = re.subn(r"/\*ISOTOPES-BEGIN\*/.*?/\*ISOTOPES-END\*/", lambda m: "/*ISOTOPES-BEGIN*/\n  const ISO_DATA = '" + iso_data + "';\n  /*ISOTOPES-END*/", s, count=1, flags=re.S)
assert n == 1, 'no ISOTOPES block in chemlib.js'
open(p, 'w', encoding='utf-8').write(s)

p = f'{ROOT}/src/chem.py'
s = open(p, encoding='utf-8').read()
s, n = re.subn(r"# ELEMENTS-BEGIN\n.*?# ELEMENTS-END\n", lambda m: "# ELEMENTS-BEGIN\n_EL_DATA = '" + el_data + "'\n_ISO_DATA = '" + iso_data + "'\n# ELEMENTS-END\n", s, count=1, flags=re.S)
assert n == 1, 'no ELEMENTS block in chem.py'
open(p, 'w', encoding='utf-8').write(s)
print(f'{len(els)} elements, {sum(len(L) for L in iso.values())} isotopes of {len(iso)} elements written to src/mol.js, src/chemlib.js and src/chem.py')
