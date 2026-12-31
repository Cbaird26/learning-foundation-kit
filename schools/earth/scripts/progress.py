"""Where the new courses stand, read from the files (nothing is typed in by hand).
    python3 scripts/progress.py            print the table
    python3 scripts/progress.py --status   also write rows 3 and 4 of this school's table in the kit's STATUS.md
    add --fresh to run the validator on every course; without it, a course whose files have not changed since its last clean
    run keeps that result (work/validator_says.json), because a full round takes ten minutes while helpers are at work
For each course written for this school: the files on disk, what the validator says, whether its fresh problems exist, and
whether a different helper has reviewed it (a line "CODE reviewed: N fixes" in work/review_log.txt)."""
import glob, hashlib, json, os, re, subprocess, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(R, 'work'))
from make_gen_prompts import promised
LOG = open(os.path.join(R, 'work', 'review_log.txt'), encoding='utf-8').read()
CACHE = os.path.join(R, 'work', 'validator_says.json')
SAID = json.load(open(CACHE, encoding='utf-8')) if os.path.exists(CACHE) and '--fresh' not in sys.argv else {}
rows, done = [], [0, 0]
for c in json.load(open(os.path.join(R, 'work', 'courses_raw.json'), encoding='utf-8')):
    code = c['code']
    if c.get('reusedFrom'):
        continue
    n = len(glob.glob(os.path.join(R, 'content', code, 'L*.txt'))) + os.path.exists(os.path.join(R, 'content', code, 'project.txt'))
    say = 'not begun'
    mark = hashlib.sha1(b''.join(open(p, 'rb').read() for p in sorted(glob.glob(os.path.join(R, 'content', code, '*.txt'))))).hexdigest()
    if n and SAID.get(code, ['', ''])[0] == mark:
        say = SAID[code][1]
    elif n:
        out = subprocess.run([sys.executable, os.path.join(R, 'toolkit', 'validate.py'), code], capture_output=True, text=True).stdout.strip().splitlines()
        say = out[-1].split(': ', 1)[-1] if out else 'the validator said nothing'
        if ' 0 errors, 0 warnings' in say:
            SAID[code] = [mark, say]
            json.dump(SAID, open(CACHE, 'w', encoding='utf-8'), indent=0)
    good = n == 13 and ' 0 errors' in say
    reviewed = bool(re.search(r'^%s reviewed:' % code, LOG, re.M))
    done[0] += good
    done[1] += good and reviewed
    fresh = '' if promised(code)[0] is None else 'yes' if os.path.exists(os.path.join(R, 'src', 'gen', 'part_%s.js' % code.lower())) else 'to do'
    rows.append((code, '%d of 13' % n, say, fresh or 'none', 'yes' if reviewed else 'no'))
print('| Course | Files | Validator | Fresh problems | Reviewed |\n|---|---|---|---|---|')
for r in rows:
    print('| ' + ' | '.join(r) + ' |')
print('\n%d of %d courses are written and pass the validator; %d of them have been reviewed.' % (done[0], len(rows), done[1]))
if '--status' in sys.argv:
    p = '/home/claude/learning-foundation-kit/STATUS.md'
    t = open(p, encoding='utf-8').read()
    whole = [r[0] for r in rows if r[1].startswith('13') and ' 0 errors' in r[2]]
    part = ['%s (%s)' % (r[0], r[1]) for r in rows if r[0] not in whole and not r[1].startswith('0 of')]
    read = [r[0] for r in rows if r[4] == 'yes']
    fresh = [r[0] for r in rows if r[3] == 'to do']
    r3 = '| 3 Write | %d of %d courses complete and passing the validator: %s. Begun: %s. Fresh problems still to write: %s. `python3 scripts/progress.py` prints this table for each course |' % (
        len(whole), len(rows), ', '.join(whole) or 'none', ', '.join(part) or 'none', ', '.join(fresh) or 'none')
    r4 = '| 4 Review, by a different helper than the writer | %d of %d done: %s. Tasks are in `work/review_prompts/`, reports in `work/reviews/` |' % (len(read), len(rows), ', '.join(read) or 'none yet')
    a = t.index('**In progress: the Earth and Climate Science')
    tail = t[a:]
    tail = re.sub(r'^\| 3 Write.*\n(\| 4 [Rr]eview.*\n)?', lambda m: r3 + '\n' + r4 + '\n', tail, count=1, flags=re.M)
    if '| 5 Build' not in tail:
        tail = tail.replace(r4 + '\n', r4 + '\n| 5 Build, 6 test, then ask the owner before publishing | to do |\n', 1)
    open(p, 'w', encoding='utf-8').write(t[:a] + tail)
