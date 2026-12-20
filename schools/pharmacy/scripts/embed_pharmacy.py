"""Embed src/pharmacy.py (the one source of the in-page `pharmacy` module) into src/pyharness.py.
The harness carries the module's text between the PHARMACY markers and installs it as `pharmacy` (and `rx` is the
usual alias learners give it). Run after every change to pharmacy.py, then rebuild the worker (scripts/pyworker.py)."""
import re
ROOT = '/home/claude/pharmacy'
src = open(f'{ROOT}/src/pharmacy.py', encoding='utf-8').read()
assert "'''" not in src, "pharmacy.py must not contain ''' (the harness holds it in r'''...''')"
h = open(f'{ROOT}/src/pyharness.py', encoding='utf-8').read()
block = ("# ---------- pharmacy: calculations, pharmacokinetics, clinical formulas, biostatistics, pharmacoeconomics "
         "(generated from src/pharmacy.py by scripts/embed_pharmacy.py; edit pharmacy.py, not this) ----------\n"
         "PHARMACY_SRC = r'''" + src + "'''\n\n\n"
         "def _install_pharmacy():\n"
         "    if 'pharmacy' in sys.modules:\n"
         "        return\n"
         "    m = types.ModuleType('pharmacy')\n"
         "    m.__file__ = 'pharmacy.py'\n"
         "    exec(compile(PHARMACY_SRC, 'pharmacy.py', 'exec'), m.__dict__)\n"
         "    sys.modules['pharmacy'] = m\n\n\n"
         "_install_pharmacy()\n"
         "# ---------- end pharmacy ----------\n")
if '# ---------- end pharmacy ----------' in h:
    h2 = re.sub(r'# ---------- pharmacy: .*?# ---------- end pharmacy ----------\n', lambda m: block, h, count=1, flags=re.S)
else:
    h2 = re.sub(r'# ---------- building: .*?# ---------- end building ----------\n', lambda m: block, h, count=1, flags=re.S)
    assert h2 != h, 'no module block found to replace'
h2 = h2.replace("""\"\"\"Architecture Learning Foundation: runs a learner's Python code and checks it against tests (with the building helper module).""",
                """\"\"\"Pharmacy Learning Foundation: runs a learner's Python code and checks it against tests (with the pharmacy helper module).""")
open(f'{ROOT}/src/pyharness.py', 'w', encoding='utf-8').write(h2)
print('embedded pharmacy.py:', len(src), 'characters; harness now', len(h2), 'characters')
