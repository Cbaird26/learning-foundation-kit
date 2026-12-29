"""Formula questions (`expr`) whose answer is printed in the lesson's own article or examples.

A learner who scrolls up and copies the formula has not derived anything. Every formula in the article, the figures' captions and the
worked examples is turned into a Python expression and compared with the answer by numbers, first with the same letters, then with
the letters exchanged (the same formula in other letters). The second kind is often fair (a new setting); read it.
usage: python3 tests/expr_reuse_audit.py [CODE ...]"""
import glob
import itertools
import json
import math
import os
import random
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FN = {'sqrt': math.sqrt, 'ln': math.log, 'log': math.log, 'exp': math.exp, 'sin': math.sin, 'cos': math.cos, 'tan': math.tan, 'arctan': math.atan, 'atan': math.atan,
      'arcsin': math.asin, 'asin': math.asin, 'acos': math.acos, 'arccos': math.acos, 'sinh': math.sinh, 'cosh': math.cosh, 'tanh': math.tanh, 'abs': abs}
GREEK = 'alpha beta gamma delta epsilon varepsilon zeta eta theta vartheta kappa lambda mu nu xi rho sigma tau phi varphi chi psi omega Gamma Delta Theta Lambda Xi Pi Sigma Phi Psi Omega'.split()


def group(s, i):
    """The braces that open at s[i]: the text inside and the place after them."""
    depth, j = 0, i
    while j < len(s):
        depth += (s[j] == '{') - (s[j] == '}')
        if depth == 0:
            return s[i + 1:j], j + 1
        j += 1
    raise ValueError('braces')


def tokens(s):
    """A LaTeX formula as a list of Python tokens; ValueError when it holds anything but algebra."""
    out, i = [], 0
    while i < len(s):
        c = s[i]
        if c.isspace() or s.startswith(('\\,', '\\;', '\\!', '\\:', '\\ '), i):
            i += 1 if c.isspace() else 2
        elif c in '+-*/()':
            out.append(c); i += 1
        elif c in '[]':
            out.append('(' if c == '[' else ')'); i += 1
        elif c == '^':
            inner, i = group(s, i + 1) if s[i + 1:i + 2] == '{' else (s[i + 1:i + 2], i + 2)
            out += ['**', '('] + tokens(inner) + [')']
        elif c.isdigit():
            m = re.match(r'\d+(?:\{,\}\d{3})*(?:\.\d+)?', s[i:])
            out.append(m.group(0).replace('{,}', '')); i += len(m.group(0))
        elif c == '\\':
            m = re.match(r'\\([A-Za-z]+)', s[i:])
            if not m:
                raise ValueError('sign')
            w, i = m.group(1), i + len(m.group(0))
            if w in ('dfrac', 'frac', 'tfrac'):
                if s[i:i + 1] != '{':
                    m = re.match(r'\s*(\d)(\d)', s[i:])
                    if not m:
                        raise ValueError('frac')
                    out += ['(', m.group(1), '/', m.group(2), ')']; i += len(m.group(0))
                else:
                    a, i = group(s, i)
                    b, i = group(s, i)
                    out += ['(', '('] + tokens(a) + [')', '/', '('] + tokens(b) + [')', ')']
            elif w == 'sqrt':
                if s[i:i + 1] == '[':
                    raise ValueError('root')
                a, i = group(s, i)
                out += ['sqrt', '('] + tokens(a) + [')']
            elif w in ('left', 'right', 'bigl', 'bigr', 'Bigl', 'Bigr', 'displaystyle', 'quad', 'big', 'Big'):
                continue
            elif w in ('cdot', 'times'):
                out.append('*')
            elif w == 'pi':
                out.append('pi')
            elif w in FN:
                out.append(w)
            elif w in GREEK:
                sub, i = subscript(s, i)
                out.append(w.replace('var', '') + sub)
            elif w in ('mathrm', 'text', 'mathit', 'operatorname'):
                a, i = group(s, i)
                if a.strip() in FN:
                    out.append(a.strip())
                else:
                    if not re.fullmatch(r"[A-Za-z]{1,3}", a.strip()):
                        raise ValueError('word')
                    sub, i = subscript(s, i)
                    out.append(a.strip() + sub)
            else:
                raise ValueError(w)
        elif c.isalpha():
            sub, i = subscript(s, i + 1)
            out.append(c + sub)
        else:
            raise ValueError(c)
    return out


def subscript(s, i):
    m = re.match(r'_(?:\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}|(\\?[A-Za-z0-9]+?))(?![a-z]{2})', s[i:])
    if not m:
        return '', i
    t = re.sub(r'\\(?:mathrm|text)|[{}\\\s,]', '', m.group(1) or m.group(2) or '')
    return '_' + re.sub(r'\W', '', t), i + len(m.group(0))


def python(s):
    t = tokens(s)
    out = []
    for k, x in enumerate(t):
        if out:
            a = out[-1]
            ends = a == ')' or re.fullmatch(r'[\w.]+', a) and a not in FN
            starts = x == '(' or re.fullmatch(r'[\w.]+', x)
            if ends and starts:
                out.append('*')
        out.append(x)
    for k in range(len(out) - 1):            # sin x, ln x: a function without its parentheses takes the next token
        if out[k] in FN and out[k + 1] != '(':
            out[k + 1] = '(' + out[k + 1] + ')'
    return ' '.join(out)


def names(e):
    return sorted({n for n in re.findall(r'[A-Za-z_]\w*', e) if n not in FN and n not in ('pi', 'e')})


def value(e, env):
    return float(eval(compile(e, 'f', 'eval'), {'__builtins__': {}}, {**FN, 'pi': math.pi, 'e': math.e, **env}))


def same(e, f, names_e, order, env):
    for k in range(4):
        v = {n: env[k][n] for n in order}
        a = value(e, dict(zip(names_e, [v[n] for n in order])))
        b = value(f, env[k])
        if not (abs(a - b) <= 1e-9 * max(abs(a), abs(b), 1e-300)):
            return False
    return True


def main(codes):
    if not codes:
        codes = [c['code'] for c in json.load(open(os.path.join(ROOT, 'work', 'courses_raw.json'), encoding='utf-8')) if not c.get('reusedFrom')]
    n = hits = 0
    for code in codes:
        for path in sorted(glob.glob(os.path.join(ROOT, 'content', code, '*.txt'))):
            text = open(path, encoding='utf-8').read()
            parts = re.split(r'(?m)^@(\w+(?: \w+)?)\s*$', text)
            shown, asked = [], []
            for sec, body in zip(parts[1::2], parts[2::2]):
                if sec in ('article', 'example'):
                    shown += re.findall(r'\$\$(.+?)\$\$|\$([^$]+)\$', re.sub(r'```.*?```', '', body, flags=re.S), flags=re.S)
                elif sec.endswith(' expr'):
                    f = {k: v.strip() for k, v in re.findall(r'(?m)^(prompt|vars|answer|domain): ?(.*)$', body)}
                    asked.append(f)
            for f in asked:
                if 'answer' not in f or 'vars' not in f:
                    continue
                n += 1
                order = [v.strip() for v in f['vars'].split(',')]
                answer = f['answer'].replace('^', '**')
                dom = {m[0]: (float(m[1]), float(m[2])) for m in re.findall(r'(\w+)\s*:\s*(-?[\d.e+-]+?)\.\.(-?[\d.e+-]+)', f.get('domain', ''))}
                rng = random.Random(7)
                env = [{v: rng.uniform(*dom.get(v, (0.5, 2))) for v in order} for _ in range(4)]
                try:
                    for e in env:
                        value(answer, e)
                except Exception:
                    continue
                told = None
                for a, b in shown:
                    for side in re.split(r'(?<![<>\\])=|\\approx', a or b):
                        side = side.strip().rstrip('.,;')
                        try:
                            e = python(side)
                            ns = names(e)
                            if len(ns) != len(order) or len(ns) < 2:
                                continue
                            if set(ns) == set(order):
                                if same(e, answer, order, order, env):
                                    told = ('the same formula', side)
                            elif told is None and len(ns) <= 5:
                                for perm in itertools.permutations(order):
                                    if same(e, answer, ns, perm, env):
                                        told = ('the formula in other letters', side)
                                        break
                        except Exception:
                            continue
                        if told and told[0].startswith('the same'):
                            break
                    if told and told[0].startswith('the same'):
                        break
                if told:
                    hits += told[0].startswith('the same')
                    print('%s %s: %s stands in the article or an example: $%s$ | answer %s | %s' % (code, os.path.basename(path)[:-4], told[0], told[1][:90], f['answer'][:60], f['prompt'][:80]))
    print('%d formula questions read; %d print their answer above' % (n, hits))


if __name__ == '__main__':
    main(sys.argv[1:])
