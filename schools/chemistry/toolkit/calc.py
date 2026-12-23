#!/usr/bin/env python3
"""Compute with the site's chem module while writing: python3 calc.py '<code>'
The code runs after `import math`, `import chem` and `from chem import *`.
    python3 calc.py "molar_mass('C9H8O4')"
    python3 calc.py "round(pH_weak_acid(0.050, 3.75), 2)"
    python3 calc.py "help(chem.titration_pH)"
"""
import sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src'))
import chem
from chem import *
if len(sys.argv) < 2:
    sys.exit(__doc__)
code = sys.argv[1]
try:
    print(eval(code, globals()))
except SyntaxError:
    exec(code, globals())
