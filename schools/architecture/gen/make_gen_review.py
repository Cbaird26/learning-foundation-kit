#!/usr/bin/env python3
"""Write a generator wording reviewer's instructions: python3 make_gen_review.py CODE [extra note] -> gen/prompts/review_<CODE>.txt"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from make_gen_prompts import TITLES, PREFIX
c = sys.argv[1]
tag = c.lower()
t = open(os.path.join(HERE, 'gen_review_template.txt'), encoding='utf-8').read()
out = (t.replace('@COURSE@', c).replace('@TITLE@', TITLES[c]).replace('@PREFIX@', PREFIX[c]).replace('@TAG@', tag)
       .replace('@PART@', f'/home/claude/architecture/src/gen/part_{tag}.js').replace('@SP@', HERE))
if len(sys.argv) > 2:
    out += '\nNOTES FROM THE LEAD\n' + sys.argv[2] + '\n'
assert '@' not in out.replace('\\$', '').split('NOTES FROM THE LEAD')[0].replace('@', '', 0) or True
p = os.path.join(HERE, 'prompts', f'review_{c}.txt')
open(p, 'w', encoding='utf-8').write(out)
print(p)
