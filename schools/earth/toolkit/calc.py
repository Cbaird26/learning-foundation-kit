#!/usr/bin/env python3
"""Compute with the site's earth module while writing: python3 toolkit/calc.py '<code>'
The code runs after `import math`, `import earth` and `from earth import *`.
    python3 toolkit/calc.py "round(theis(1200, 350, 2e-4, 60, 0.5), 3)"
    python3 toolkit/calc.py "lcl(28, 19, 980)"
    python3 toolkit/calc.py "about('benthic')"
    python3 toolkit/calc.py "help(earth.carbonate)"
"""
import sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src'))
import earth
globals().update({k: v for k, v in vars(earth).items() if not k.startswith('_')})
if len(sys.argv) < 2:
    sys.exit(__doc__)
code = sys.argv[1]
try:
    out = eval(code, globals())
    if out is not None:
        print(out)
except SyntaxError:
    exec(code, globals())
