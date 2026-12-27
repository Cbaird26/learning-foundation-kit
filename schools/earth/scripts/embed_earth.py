"""Embed src/earth.py (the one source of the in-page `earth` module) into src/pyharness.py.
The harness carries the module's text between the EARTH markers and installs it as `earth` the first time a program
mentions it. The real records (src/records.json) are not in the harness: scripts/pyworker.py hands them to it at start.
Run after every change to earth.py, then rebuild the worker (scripts/pyworker.py)."""
import re
ROOT = '/home/claude/earth'
src = open(f'{ROOT}/src/earth.py', encoding='utf-8').read()
assert "'''" not in src, "earth.py must not contain three single quotes in a row (the harness holds it in r'''...''')"
h = open(f'{ROOT}/src/pyharness.py', encoding='utf-8').read()
block = ("# ---------- earth: rocks, water, air, sea, climate, statistics and real records "
         "(generated from src/earth.py by scripts/embed_earth.py; edit earth.py, not this) ----------\n"
         "EARTH_SRC = r'''" + src + "'''\n"
         "_RECORDS = [None]                             # the text of records.json, handed over when the page starts Python\n\n\n"
         "def _install_earth(*texts):\n"
         "    \"\"\"Put the module in place the first time a program mentions it, and clear the pictures of the last run.\"\"\"\n"
         "    if 'earth' not in sys.modules:\n"
         "        if not any(t and 'earth' in t for t in texts):\n"
         "            return\n"
         "        if _RECORDS[0] is None and not IN_BROWSER:       # on the build machine: from the file beside this one\n"
         "            import os\n"
         "            with io.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'records.json'), encoding='utf-8') as f:\n"
         "                _RECORDS[0] = f.read()\n"
         "        m = types.ModuleType('earth')\n"
         "        m.__file__ = 'earth.py'\n"
         "        exec(compile(EARTH_SRC, 'earth.py', 'exec'), m.__dict__)\n"
         "        m.__dict__['_TEXT'] = _RECORDS[0]\n"
         "        m.__dict__['_LOADS'] = json.loads        # in the browser, the runner's fast reader\n"
         "        sys.modules['earth'] = m\n"
         "    del sys.modules['earth']._FIGURES[:]\n\n\n"
         "def _figures():\n"
         "    m = sys.modules.get('earth')\n"
         "    return list(m._FIGURES) if m is not None else []\n"
         "# ---------- end earth ----------\n")
h2, n = re.subn(r'# ---------- (?:chem|earth): .*?# ---------- end (?:chem|earth) ----------\n', lambda m: block, h, count=1, flags=re.S)
assert n == 1, 'no module block in the harness to replace'       # re-embedding unchanged source leaves h2 == h
open(f'{ROOT}/src/pyharness.py', 'w', encoding='utf-8').write(h2)
print('embedded earth.py:', len(src), 'characters; harness now', len(h2), 'characters')
