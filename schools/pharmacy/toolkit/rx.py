#!/usr/bin/env python3
"""Compute with the site's pharmacy module while writing: python3 rx.py '<code>'
The code runs after `import math` and `from pharmacy import *` (and `import pharmacy as rx`)."""
import sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src'))
import pharmacy as rx
from pharmacy import *
if len(sys.argv) < 2:
    sys.exit(__doc__)
code = sys.argv[1]
try:
    print(eval(code, globals()))
except SyntaxError:
    exec(code, globals())
