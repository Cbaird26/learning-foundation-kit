"""Runner for the solvers. A solver gets (prompt, choices) and returns the index of the right choice, or raises.
It may also return (index, note) where note names a doubt (a near tie, a second true choice).
A solution checker gets (prompt, choices, marked, solution) and returns None or a text that says what is wrong."""
import json, math, os, re, subprocess, sys, tempfile, collections
S, C = {}, {}


def solver(lesson, kind):
    def d(f):
        S[(lesson, kind)] = f
        return f
    return d


def checks(lesson, kind):
    def d(f):
        C[(lesson, kind)] = f
        return f
    return d


def plain(t):
    """math text to plain text: $ removed, thin spaces, \\times -> *, 10^{-3} kept as 10^-3, {,} -> nothing"""
    t = t.replace('{,}', '').replace('\\,', ' ').replace('\\ ', ' ').replace('\\;', ' ').replace('−', '-')
    t = re.sub(r'\\(?:mathrm|text|operatorname)\{((?:[^{}]|\{[^{}]*\})*)\}', r'\1', t)
    t = t.replace('$', '')
    t = re.sub(r'(?<=\d),(?=\d{3}\b)', '', t)
    t = t.replace('\\times', '*').replace('^\\circ', '°').replace('^{\\circ}', '°').replace('\\approx', '≈').replace('\\%', '%')
    return t


def num(x):
    x = x.strip().replace(',', '').replace('−', '-').replace('–', '-')
    return float(x)


def nums(t):
    t = re.sub(r'(?<=\d),(?=\d{3}\b)', '', t.replace('{,}', ''))
    return [float(x) for x in re.findall(r'(?<![\w.])-?\d+(?:\.\d+)?', t)]


def close(a, b, rel):
    return abs(a - b) <= rel * max(abs(a), abs(b))


def main(n=1500, only=None, show=4, extra=None):
    keys = [k for k in S if not only or any(o in (k[0], k[1], k[0] + ' ' + k[1]) for o in only)]
    out = os.path.join(tempfile.gettempdir(), 'mc_draws_%d.json' % os.getpid())
    args = []
    for k in keys:
        args += [k[0], k[1]]
    env = dict(os.environ)
    subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'draws.js'), str(n), out] + args, check=True, env=env)
    items = json.load(open(out))
    os.unlink(out)
    by = collections.defaultdict(list)
    for it in items:
        by[(it['id'], it['kind'])].append(it)
    res = {}
    for k in keys:
        its = by[k]
        wrong, err, notes, sol = [], [], [], []
        for it in its:
            try:
                r = S[k](it['prompt'], list(it['choices']))
                note = None
                if isinstance(r, tuple):
                    r, note = r
                if note:
                    notes.append((it, note))
                if r != it['marked']:
                    wrong.append((it, r))
            except Exception as e:
                err.append((it, '%s: %s' % (type(e).__name__, e)))
            if k in C:
                try:
                    c = C[k](it['prompt'], list(it['choices']), it['marked'], it['solution'])
                except Exception as e:
                    c = 'checker %s: %s' % (type(e).__name__, e)
                if c:
                    sol.append((it, c))
        res[k] = (len(its), len(wrong), len(err), len(notes), len(sol))
        print('%s | %s | draws %d | disagree %d | errors %d | doubts %d | solution %d%s' % (k[0], k[1], len(its), len(wrong), len(err), len(notes), len(sol), '' if k in C else ' (no solution check)'))
        for title, lst in (('DISAGREE', wrong), ('ERROR', err), ('DOUBT', notes), ('SOLUTION', sol)):
            for it, what in lst[:show]:
                print('   %s seed %d: %s' % (title, it['seed'], what))
                print('      Q:', it['prompt'])
                for i, c in enumerate(it['choices']):
                    print('        %s %s' % ('*' if i == it['marked'] else ' ', c))
                print('      S:', it['solution'])
    return res


def cli():
    a = sys.argv[1:]
    n = int(next((x for x in a if x.isdigit()), 1500))
    show = 4
    if '--show' in a:
        i = a.index('--show'); show = int(a[i + 1]); del a[i:i + 2]
        n = int(next((x for x in a if x.isdigit()), 1500))
    main(n, [x for x in a if not x.isdigit()] or None, show)
