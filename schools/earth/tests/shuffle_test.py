#!/usr/bin/env python3
"""Does the page shuffle the choices of every multiple-choice question it should?

    python3 tests/shuffle_test.py [SITE.html] [CODE,CODE ...]

The page keeps the written order of a question whose own solution names a choice by its place ("the second choice"). In the
written courses the right choice is usually typed first, so a question kept in order by mistake shows its answer on top every
time. This test opens each lesson's practice session of the given courses (default: every new course that is built) several
times in a browser and reports every mc question whose choices never changed places, and how often the right one came first.
"""
import json, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = [a for a in sys.argv[1:]]
site = args[0] if args and args[0].endswith('.html') else os.path.join(ROOT, 'site', 'earth-and-climate-learning-foundation.html')
want = args[-1].split(',') if args and not args[-1].endswith('.html') else None
cat = json.load(open(os.path.join(ROOT, 'work', 'courses_raw.json'), encoding='utf-8'))
codes = want or [c['code'] for c in cat if not c.get('reusedFrom') and os.path.exists(os.path.join(ROOT, 'build', c['code'] + '.json'))]


with sync_playwright() as pw:
    b = pw.chromium.launch()
    pg = b.new_page()
    pg.goto('file://' + os.path.abspath(site))
    pg.wait_for_function('!!window.ToEApp || !!window.App', timeout=30000)
    names = pg.evaluate('Object.keys(window.ToEApp || window.App)')
    hook = 'newQ' in names
    if not hook:
        print('the page does not offer newQ to tests'); b.close(); sys.exit(2)
    fixed, first, total = [], 0, 0
    for code in codes:
        course = json.load(open(os.path.join(ROOT, 'build', code + '.json'), encoding='utf-8'))
        for L in course['lessons']:
            for pool in ('practice', 'quiz'):
                for i, it in enumerate(L.get(pool) or []):
                    if it.get('type') not in ('mc', 'ms'): continue
                    key = '%s-%02d:%s%d' % (code, L['week'], pool[0], i)
                    orders = pg.evaluate('([it, key]) => { const A = window.ToEApp || window.App, r = []; for (let k = 0; k < 24; k++) r.push(A.newQ({ item: it, key: key, lessonId: key.split(":")[0] }, 1).order.join("")); return r; }', [it, key])
                    if len(set(orders)) == 1: fixed.append(key)
                    if it['type'] == 'mc':
                        total += len(orders); first += sum(1 for o in orders if o[0] == str(it['answer']))
    b.close()
print('%d courses; the right choice came first in %.1f%% of %d draws (chance: about a quarter); %d questions never shuffled%s'
      % (len(codes), 100 * first / max(1, total), total, len(fixed), ': ' + ', '.join(fixed) if fixed else ''))
sys.exit(1 if fixed else 0)
