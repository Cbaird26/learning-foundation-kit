"""Compute with the site's Python modules (psystats, phstats and actuarial) from the shell.

usage: python3 /home/claude/actuarial/toolkit/act.py 'T = sult(); print(round(T.a_due(65, 0.05), 4))'
The code runs with `import math` and `from actuarial import *` already done (the same module learners import).
"""
import sys
sys.path.insert(0, '/home/claude/actuarial/src')
import pyharness  # noqa: F401  (installs the modules)
import math  # noqa: F401
from actuarial import *  # noqa: F401,F403

if len(sys.argv) < 2:
    print(__doc__)
    sys.exit(1)
exec(compile(sys.argv[1], '<act>', 'exec'))
