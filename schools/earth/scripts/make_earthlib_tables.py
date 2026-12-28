"""Copy the tables of src/earth.py (time scale, grain sizes, decay constants, tidal periods) into src/earthlib.js."""
import json, os, re, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
sys.path.insert(0, os.path.join(R, 'src'))
import earth
p = os.path.join(R, 'src/earthlib.js')
s = open(p, encoding='utf-8').read()
t = ('/* tables generated from earth.py */\n'
     '  const SCALE = ' + json.dumps([list(r) for r in earth._SCALE], separators=(',', ':')) + ';   // epoch, period, era, age of the base in millions of years\n'
     '  const WENTWORTH = ' + json.dumps([list(r) for r in earth._WENTWORTH], separators=(',', ':')) + ';\n'
     '  const DECAY = ' + json.dumps(earth.DECAY) + ', TIDES = ' + json.dumps(earth.TIDES) + ';\n'
     '  /* end tables */')
s, n = re.subn(r'/\*TABLES\*/|/\* tables generated from earth\.py \*/.*?/\* end tables \*/', lambda m: t, s, count=1, flags=re.S)
assert n == 1
open(p, 'w', encoding='utf-8').write(s)
print('tables written;', len(earth._SCALE), 'rows of time')
