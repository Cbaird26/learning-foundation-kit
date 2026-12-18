#!/usr/bin/env python3
"""Compute with the site's building module while writing: python3 bld.py '<code>'
The code runs after `import math` and `from building import *` (and `import building as bld`)."""
import sys, math
sys.path.insert(0, '/home/claude/architecture/src')
import building as bld
from building import *
if len(sys.argv) < 2:
    print(__doc__)
    sys.exit(2)
exec(compile(sys.argv[1], '<code>', 'exec'))
