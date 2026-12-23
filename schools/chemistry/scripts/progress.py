#!/usr/bin/env python3
"""Where each new course stands, read from the files (nothing is typed in by hand).

    python3 scripts/progress.py            print the table
    python3 scripts/progress.py --status   also write rows 3 and 4 of this school's table in the kit's STATUS.md

A course is
  drafted    when its thirteen files exist in content/CODE/;
  validated  when build/CODE.json holds twelve lessons and a project and is newer than every one of those files
             (the validator writes a lesson into the build only when it has no errors);
  reviewed   when work/reviews/CODE.md exists and work/review_log.txt has a line "CODE reviewed: N fixes".
A reviewed course whose files changed after its build must be validated again before it counts.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WAVES = [['U7', 'U8', 'U1', 'U3', 'C3', 'C11', 'B1'], ['U2', 'U4', 'U6', 'U13', 'U14', 'B2', 'B3'],
         ['U5', 'U9', 'U10', 'U11', 'U12', 'B4', 'B5', 'B6'], ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8', 'G9'], ['R1', 'R2', 'R3']]


def new_courses():
    cat = json.load(open(os.path.join(ROOT, 'work', 'courses_raw.json'), encoding='utf-8'))
    return [c['code'] for c in cat if not c.get('reusedFrom')]


def state(code):
    d = os.path.join(ROOT, 'content', code)
    want = ['L%02d.txt' % k for k in range(1, 13)] + ['project.txt']
    have = [f for f in want if os.path.exists(os.path.join(d, f))]
    s = {'code': code, 'files': len(have), 'drafted': len(have) == 13, 'validated': False, 'reviewed': False, 'fixes': None, 'items': None}
    b = os.path.join(ROOT, 'build', code + '.json')
    if s['drafted'] and os.path.exists(b):
        newest = max(os.path.getmtime(os.path.join(d, f)) for f in want)
        try:
            built = json.load(open(b, encoding='utf-8'))
        except Exception:
            built = {}
        lessons = built.get('lessons') or []
        s['items'] = sum(len(L.get('practice') or []) + len(L.get('quiz') or []) for L in lessons) + len((built.get('project') or {}).get('exam') or [])
        s['validated'] = len(lessons) == 12 and bool(built.get('project')) and os.path.getmtime(b) >= newest
    log = os.path.join(ROOT, 'work', 'review_log.txt')
    if os.path.exists(log) and os.path.exists(os.path.join(ROOT, 'work', 'reviews', code + '.md')):
        m = re.findall(r'^%s reviewed: (\d+) fix' % re.escape(code), open(log, encoding='utf-8').read(), re.M)
        if m:
            s['reviewed'] = True
            s['fixes'] = int(m[-1])
    return s


def main():
    codes = new_courses()
    order = [c for w in WAVES for c in w]
    assert sorted(order) == sorted(codes), (sorted(set(codes) - set(order)), sorted(set(order) - set(codes)))
    st = {c: state(c) for c in order}
    for k, w in enumerate(WAVES):
        print('wave %d:' % (k + 1))
        for c in w:
            s = st[c]
            what = ('reviewed (%d fixes)' % s['fixes'] if s['reviewed'] else 'drafted' if s['drafted'] else '%d of 13 files' % s['files'] if s['files'] else 'not started')
            if s['drafted']:
                what += ', validates' if s['validated'] else ', NOT validated since its last change'
            print('  %-4s %s%s' % (c, what, (' (%d items)' % s['items']) if s['items'] else ''))
    drafted = [c for c in order if st[c]['drafted']]
    done = [c for c in order if st[c]['reviewed'] and st[c]['validated']]
    reviewed = [c for c in order if st[c]['reviewed']]
    waiting = [c for c in drafted if not st[c]['reviewed']]
    started = [c for c in order if 0 < st[c]['files'] < 13]
    print('%d new courses: %d drafted, %d reviewed, %d reviewed and validating; %d being written; %d not started'
          % (len(order), len(drafted), len(reviewed), len(done), len(started), len(order) - len(drafted) - len(started)))
    if '--status' in sys.argv[1:]:
        sys.path.insert(0, os.path.join(ROOT, 'scripts'))
        import status_row as S
        lst = lambda xs: ', '.join(xs) if xs else 'none'
        S.set_row(3, 'in progress. Owner\'s choice of writers, Dec 23: "Claude with helper agents (Recommended)". Writers run a few at a time from '
                     '`work/prompts/<CODE>.txt`, in the waves `work/WRITERS.md` lists. **Drafted (all thirteen files):** %s. **Being written:** %s. '
                     '**Not started:** %s. `python3 scripts/progress.py` prints where every course stands, from the files'
                  % (lst(drafted), lst(started), lst([c for c in order if st[c]['files'] == 0])))
        S.set_row(4, ('not started' if not reviewed and not waiting else
                      'in progress. A course is reviewed by a different agent from its writer, from `work/review_prompts/<CODE>.txt`, with the writer\'s own '
                      'doubts from `work/review_notes.txt`; findings go to `work/reviews/<CODE>.md` and a line to `work/review_log.txt`. **Reviewed:** %s. '
                      '**Drafted and waiting for, or in, review:** %s' % (lst(['%s (%d fixes)' % (c, st[c]['fixes']) for c in reviewed]), lst(waiting))))
        print('STATUS.md rows 3 and 4 written')


if __name__ == '__main__':
    main()
