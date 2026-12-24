#!/usr/bin/env python3
"""Build src/generators.good.js from src/gen/head.js, the part files (src/gen/part_*.js, in name order) and
src/gen/tail.js, then check that it parses. The site build (build_site.py) embeds src/generators.good.js."""
import glob
import os
import subprocess

SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src')


def main():
    # first the list of compounds each lesson already uses, from the lessons as they stand now
    subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gen_used.js')], check=True)
    parts = sorted(glob.glob(os.path.join(SRC, 'gen', 'part_*.js')))
    out = open(os.path.join(SRC, 'gen', 'head.js')).read()
    for p in parts:
        out += '\n' + open(p).read().rstrip('\n') + '\n'
    out += '\n' + open(os.path.join(SRC, 'gen', 'tail.js')).read()
    path = os.path.normpath(os.path.join(SRC, 'generators.good.js'))
    with open(path, 'w') as f:
        f.write(out)
    subprocess.run(['node', '--check', path], check=True)
    print('generators.good.js: %d parts, %d lines' % (len(parts), out.count('\n')))


if __name__ == '__main__':
    main()
