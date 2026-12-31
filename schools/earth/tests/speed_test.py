"""How long the page's Python takes for every program of a course: the programs printed in articles and examples (Run stops after 6 s) and
every model solution with its tests (Check stops after 10 s). A learner's phone can be three to five times slower than the machine that runs
this test, so a program that takes over 1.5 s here is listed, and one over 2.5 s has to be made faster.

usage: python3 tests/speed_test.py [CODE ...]      (no codes: every course written for this school)"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'toolkit'))
import lessonfmt                            # noqa: E402
from pycheck import run_requests            # noqa: E402

FENCE = re.compile(r'(?m)^```python\n([\s\S]*?)^```')


def programs(path):
    text = open(path, encoding='utf-8').read()
    for s in lessonfmt.parse_sections(text):
        if s['kind'] in ('practice', 'quiz', 'exam') and s['arg'] == 'code':
            it = lessonfmt.build_item(s)
            req = {'mode': 'check', 'src': it['model'], 'tests': it.get('tests', ''), 'expect': it.get('stdout'), 'stdin': it.get('stdin'), 'limit': 20000}
            if it.get('cases'):
                req['cases'] = it['cases']
            yield s['line'], s['kind'] + ' code, model solution with its tests', req
    skip = re.compile(r'(?ms)^@(?:practice|quiz|exam) code.*?(?=^@|\Z)')      # starters, tests and models are not run as they stand
    bare = skip.sub(lambda m: '\n' * m.group(0).count('\n'), text)
    for m in FENCE.finditer(bare):
        if re.search(r'\binput\s*\(', m.group(1)):
            continue
        yield bare[:m.start()].count('\n') + 1, 'printed program', {'mode': 'run', 'src': m.group(1), 'stdin': None, 'limit': 20000}


def main(codes):
    codes = codes or [c['code'] for c in json.load(open(os.path.join(ROOT, 'work', 'courses_raw.json'), encoding='utf-8')) if not c.get('reusedFrom')]
    jobs = [(code, os.path.basename(p)[:-4], line, what, req) for code in codes for p in sorted(glob.glob(os.path.join(ROOT, 'content', code, '*.txt'))) for line, what, req in programs(p)]
    res = run_requests([dict(j[4]) for j in jobs])
    ms = [r.get('wall_ms', 0) for r in res]
    again = [i for i, r in enumerate(res) if ms[i] > 1000 or r.get('result') == 'timeout']      # the machine may have been busy: the shorter of two readings counts
    for i, r in zip(again, run_requests([dict(jobs[i][4]) for i in again], use_cache=False) if again else []):
        ms[i] = min(ms[i], r.get('wall_ms', 10 ** 6))
        res[i] = r
    slow = sorted((-ms[i], i) for i in range(len(jobs)) if ms[i] > 1500 or res[i].get('result') == 'timeout')
    for t, i in slow:
        print('%5.1f s  %s %s line %d: %s (%s)' % (-t / 1000, jobs[i][0], jobs[i][1], jobs[i][2], jobs[i][3], res[i].get('result')))
    print('%d programs timed in the page\'s Python; %d take more than 1.5 s' % (len(jobs), len(slow)))


main(sys.argv[1:])
