"""Embed src/building.py (the one source of the in-page `building` module) into src/pyharness.py.
The harness carries the module's text between the BUILDING markers and installs it as `building` (and `bld` is the
usual alias learners give it). Run after every change to building.py, then rebuild the worker (scripts/pyworker.py)."""
import re
ROOT = '/home/claude/architecture'
src = open(f'{ROOT}/src/building.py', encoding='utf-8').read()
assert "'''" not in src, "building.py must not contain ''' (the harness holds it in r'''...''')"
h = open(f'{ROOT}/src/pyharness.py', encoding='utf-8').read()
block = ("# ---------- building: structures, building science, sun, light, sound, egress, cost and schedule "
         "(generated from src/building.py by scripts/embed_building.py; edit building.py, not this) ----------\n"
         "BUILDING_SRC = r'''" + src + "'''\n\n\n"
         "def _install_building():\n"
         "    if 'building' in sys.modules:\n"
         "        return\n"
         "    m = types.ModuleType('building')\n"
         "    m.__file__ = 'building.py'\n"
         "    exec(compile(BUILDING_SRC, 'building.py', 'exec'), m.__dict__)\n"
         "    sys.modules['building'] = m\n\n\n"
         "_install_building()\n"
         "# ---------- end building ----------\n")
if '# ---------- end building ----------' in h:
    h2 = re.sub(r'# ---------- building: .*?# ---------- end building ----------\n', lambda m: block, h, count=1, flags=re.S)
else:
    a = h.index('# ---------- psystats:')
    b = h.index('_install_actuarial()\n') + len('_install_actuarial()\n')
    h2 = h[:a] + block + h[b:]
h2 = h2.replace('"""Actuarial Science Learning Foundation: runs a learner\'s Python code and checks it against tests (with the psystats, phstats and actuarial helper modules).',
                '"""Architecture Learning Foundation: runs a learner\'s Python code and checks it against tests (with the building helper module).')
open(f'{ROOT}/src/pyharness.py', 'w', encoding='utf-8').write(h2)
print('embedded building.py:', len(src), 'characters; harness now', len(h2), 'characters')
