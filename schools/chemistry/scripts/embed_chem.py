"""Embed src/chem.py (the one source of the in-page `chem` module) into src/pyharness.py.
The harness carries the module's text between the CHEM markers and installs it as `chem`. Run after every change to
chem.py (and after scripts/make_elements.py), then rebuild the worker (scripts/pyworker.py)."""
import re
ROOT = '/home/claude/chemistry'
src = open(f'{ROOT}/src/chem.py', encoding='utf-8').read()
assert "'''" not in src, "chem.py must not contain three single quotes in a row (the harness holds it in r'''...''')"
h = open(f'{ROOT}/src/pyharness.py', encoding='utf-8').read()
block = ("# ---------- chem: formulas, stoichiometry, equilibrium, acids and bases, kinetics, spectroscopy, statistics "
         "(generated from src/chem.py by scripts/embed_chem.py; edit chem.py, not this) ----------\n"
         "CHEM_SRC = r'''" + src + "'''\n\n\n"
         "def _install_chem():\n"
         "    if 'chem' in sys.modules:\n"
         "        return\n"
         "    m = types.ModuleType('chem')\n"
         "    m.__file__ = 'chem.py'\n"
         "    exec(compile(CHEM_SRC, 'chem.py', 'exec'), m.__dict__)\n"
         "    sys.modules['chem'] = m\n\n\n"
         "_install_chem()\n"
         "# ---------- end chem ----------\n")
h2, n = re.subn(r'# ---------- chem: .*?# ---------- end chem ----------\n', lambda m: block, h, count=1, flags=re.S)
assert n == 1, 'no chem block in the harness to replace'       # re-embedding unchanged source leaves h2 == h
open(f'{ROOT}/src/pyharness.py', 'w', encoding='utf-8').write(h2)
print('embedded chem.py:', len(src), 'characters; harness now', len(h2), 'characters')
