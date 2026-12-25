#!/usr/bin/env python3
"""Validate one course's lesson sources and build its JSON.

usage: python3 /home/claude/chemistry/toolkit/validate.py CODE [L03 ...]
Reads  /home/claude/chemistry/content/CODE/L01.txt ... L12.txt and project.txt
Writes /home/claude/chemistry/build/CODE.json (always) and prints every problem found.
Exit status 0 only when there are no errors.
"""
import sys, os, json, re, math, cmath, random, subprocess, tempfile, warnings, time, hashlib
for _v in ('OPENBLAS_NUM_THREADS', 'OMP_NUM_THREADS', 'MKL_NUM_THREADS'):
    os.environ.setdefault(_v, '1')  # many validators run at once; threaded BLAS can crash them
import numpy as np
from scipy import integrate, optimize, special
from fractions import Fraction

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lessonfmt import parse_lesson, parse_project, FormatError
import drawfmt

CONTENT = '/home/claude/chemistry/content'
BUILD = '/home/claude/chemistry/build'
CATALOG = json.load(open(os.environ.get('TOE_CATALOG', '/home/claude/chemistry/work/courses_raw.json')))
# courses taken unchanged from other schools: the rules for what a new course must contain do not apply to them
try:
    REUSED = {c['code'] for c in json.load(open('/home/claude/chemistry/work/courses_raw.json', encoding='utf-8')) if c.get('reusedFrom')}
except Exception:
    REUSED = set()
# courses whose lessons feed the placement practice exams and the written biochemistry set (keep in step with MOCKS in src/app_ex.js;
# tests/practice_exam_test.py compares the two)
EXAM_FEED = {'U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'U7', 'U8', 'U9', 'B1', 'B2', 'B3', 'R1', 'R2', 'R3'}
WRITTEN_FEED = {'B1', 'B2', 'B3', 'B6', 'R3'}
warnings.filterwarnings('ignore')

# ---------------- check-expression environment ----------------
def _real_if_close(z):
    z = complex(z)
    return z.real if abs(z.imag) <= 1e-10 * max(1.0, abs(z.real)) else z

def sqrt(x):
    return np.emath.sqrt(x) if np.any(np.asarray(x, dtype=complex).real < 0) and not np.iscomplexobj(x) else np.sqrt(x)

def log(x):
    return np.emath.log(x) if not np.iscomplexobj(x) and np.any(np.asarray(x) <= 0) else np.log(x)

def quad(f, a, b):
    return integrate.quad(f, a, b, limit=400, epsabs=1e-13, epsrel=1e-12)[0]

def quad2(f, x0, x1, y0, y1):
    """Integral over x0<=x<=x1 and y0(x)<=y<=y1(x) of f(x, y); y bounds may be numbers or functions of x."""
    g = y0 if callable(y0) else (lambda x, c=y0: c)
    h = y1 if callable(y1) else (lambda x, c=y1: c)
    return integrate.dblquad(lambda y, x: f(x, y), x0, x1, g, h, epsabs=1e-12, epsrel=1e-11)[0]

def quad3(f, x0, x1, y0, y1, z0, z1):
    return integrate.tplquad(lambda z, y, x: f(x, y, z), x0, x1, y0, y1, z0, z1, epsabs=1e-11, epsrel=1e-10)[0]

def nderiv(f, x, n=1):
    """Numerical derivative of order 1, 2 or 3 at x (Richardson-extrapolated central differences)."""
    def d(h):
        if n == 1: return (-f(x + 2*h) + 8*f(x + h) - 8*f(x - h) + f(x - 2*h)) / (12*h)
        if n == 2: return (-f(x + 2*h) + 16*f(x + h) - 30*f(x) + 16*f(x - h) - f(x - 2*h)) / (12*h*h)
        if n == 3: return (f(x + 2*h) - 2*f(x + h) + 2*f(x - h) - f(x - 2*h)) / (2*h**3)
        raise ValueError('nderiv supports n = 1, 2, 3')
    h = {1: 1e-3, 2: 2e-3, 3: 1e-2}[n] * max(1.0, abs(x))
    order = {1: 4, 2: 4, 3: 2}[n]
    a, b = d(h), d(h / 2)
    return b + (b - a) / (2**order - 1)

def pderiv(f, point, var_index, n=1):
    """Partial derivative of f(*point) with respect to argument var_index."""
    point = list(point)
    def g(t):
        p = point.copy(); p[var_index] = t; return f(*p)
    return nderiv(g, point[var_index], n)

def root(f, a, b=None):
    if b is None:
        return optimize.newton(f, a, tol=1e-14, maxiter=500)
    fa, fb = f(a), f(b)
    if fa == 0: return a
    if fb == 0: return b
    if fa * fb < 0:
        return optimize.brentq(f, a, b, xtol=1e-15, rtol=1e-15, maxiter=500)
    r = allroots(f, a, b)
    if len(r) != 1:
        raise ValueError(f'root(f, {a}, {b}): expected exactly one root in the interval, found {len(r)}')
    return r[0]

def allroots(f, a, b, n=20001):
    """All roots of f in [a, b] found by sign changes on a fine grid (does not find double roots)."""
    xs = np.linspace(a, b, n)
    vals = np.array([f(x) for x in xs], dtype=float)
    out = []
    for i in range(n - 1):
        if vals[i] == 0:
            out.append(xs[i])
        elif vals[i] * vals[i + 1] < 0:
            out.append(optimize.brentq(f, xs[i], xs[i + 1], xtol=1e-15, rtol=1e-15))
    if vals[-1] == 0: out.append(xs[-1])
    return out

def roots(coeffs):
    r = np.roots(coeffs)
    r = [_real_if_close(z) for z in r]
    return sorted(r, key=lambda z: (complex(z).real, complex(z).imag))

def lin(A, b):
    return [_real_if_close(v) for v in np.linalg.solve(np.array(A, dtype=complex), np.array(b, dtype=complex))]

def eig(A):
    w = np.linalg.eigvals(np.array(A, dtype=complex))
    w = [_real_if_close(z) for z in w]
    return sorted(w, key=lambda z: (complex(z).real, complex(z).imag))

def det(A): return _real_if_close(np.linalg.det(np.array(A, dtype=complex)))
def inv(A): return np.linalg.inv(np.array(A, dtype=float)).tolist()
def rank(A): return int(np.linalg.matrix_rank(np.array(A, dtype=float)))
def mat(A): return np.array(A, dtype=float)
def dot(u, v): return _real_if_close(np.dot(np.array(u, dtype=complex), np.array(v, dtype=complex)))
def cross(u, v): return np.cross(np.array(u, dtype=float), np.array(v, dtype=float)).tolist()
def norm(u): return float(np.linalg.norm(np.array(u, dtype=complex)))

def lim(f, x0, side=0):
    """Numerical limit of f at x0: side=0 two-sided (average), +1 from the right, -1 from the left."""
    def R(h):
        if side > 0: return f(x0 + h)
        if side < 0: return f(x0 - h)
        return (f(x0 + h) + f(x0 - h)) / 2
    h = 1e-3 * max(1.0, abs(x0))
    a, b, c = R(h), R(h / 2), R(h / 4)
    if side == 0:
        return (16 * c - 4 * b) / 12 + ((16 * c - 4 * b) / 12 - (4 * b - a) / 3) / 15
    # one-sided: error is O(h); two Richardson steps
    r1, r2 = 2 * b - a, 2 * c - b
    return (4 * r2 - r1) / 3

def liminf(f, sign=1):
    """Numerical limit as x -> +infinity (sign=1) or -infinity (sign=-1)."""
    x = 1e5 * sign
    a, b, c = f(x), f(2 * x), f(4 * x)
    r1, r2 = 2 * b - a, 2 * c - b
    return (4 * r2 - r1) / 3

def nsum(f, a, b):
    return sum(f(k) for k in range(int(a), int(b) + 1))

def series(f, a=0, maxn=2_000_000):
    """Sum of a FAST-converging series f(a) + f(a+1) + ... (stops when terms fall below 1e-17 of the sum)."""
    s, small = 0.0, 0
    for k in range(int(a), int(a) + maxn):
        t = f(k); s += t
        small = small + 1 if abs(t) <= 1e-17 * max(1.0, abs(s)) else 0
        if small >= 20: return s
    raise ValueError('series() did not converge fast enough; use a closed form checked another way')

def ivp(f, y0, t0, t1):
    """State at t1 of y' = f(t, y), y(t0) = y0 (y0 a number or list). Returns a number or list."""
    scalar = np.isscalar(y0)
    y0v = [y0] if scalar else list(y0)
    fun = (lambda t, y: [f(t, y[0])]) if scalar else (lambda t, y: f(t, y))
    sol = integrate.solve_ivp(fun, (t0, t1), y0v, method='DOP853', rtol=1e-12, atol=1e-13)
    yv = sol.y[:, -1].tolist()
    return yv[0] if scalar else yv

ENV = {
    '__builtins__': {'sum': sum, 'range': range, 'min': min, 'max': max, 'round': round, 'len': len, 'abs': abs,
                     'int': int, 'float': float, 'complex': complex, 'sorted': sorted, 'list': list, 'tuple': tuple,
                     'map': map, 'zip': zip, 'enumerate': enumerate, 'pow': pow, 'divmod': divmod, 'all': all, 'any': any,
                     'reversed': reversed, 'set': set, 'dict': dict, 'str': str, 'bool': bool, 'bin': bin, 'hex': hex, 'oct': oct, 'ord': ord, 'chr': chr, 'repr': repr, 'format': format, 'next': next, 'iter': iter, 'frozenset': frozenset, '__import__': __import__, 'hasattr': hasattr, 'getattr': getattr, 'isinstance': isinstance, 'filter': filter, 'True': True, 'False': False, 'None': None},
    'math': math, 'cmath': cmath, 'np': np, 'special': special, 'Fraction': Fraction,
    'sin': np.sin, 'cos': np.cos, 'tan': np.tan, 'arcsin': np.arcsin, 'arccos': np.arccos, 'arctan': np.arctan,
    'arctan2': np.arctan2, 'sinh': np.sinh, 'cosh': np.cosh, 'tanh': np.tanh, 'exp': np.exp, 'log': log, 'ln': log,
    'log10': np.log10, 'log2': np.log2, 'sqrt': sqrt, 'cbrt': np.cbrt, 'floor': math.floor, 'ceil': math.ceil,
    'sec': lambda x: 1 / np.cos(x), 'csc': lambda x: 1 / np.sin(x), 'cot': lambda x: 1 / np.tan(x),
    'pi': math.pi, 'e': math.e, 'inf': math.inf, 'I': 1j,
    'comb': math.comb, 'perm': math.perm, 'factorial': math.factorial, 'gamma': math.gamma, 'erf': math.erf,
    'quad': quad, 'quad2': quad2, 'quad3': quad3, 'nderiv': nderiv, 'pderiv': pderiv, 'root': root,
    'allroots': allroots, 'roots': roots, 'lin': lin, 'eig': eig, 'det': det, 'inv': inv, 'rank': rank, 'mat': mat,
    'dot': dot, 'cross': cross, 'norm': norm, 'lim': lim, 'liminf': liminf, 'nsum': nsum, 'series': series, 'ivp': ivp,
}
ENV['run'] = lambda src, stdin=None: run(src, stdin)
# names the architecture brief promises in check expressions (degrees, the inverse trig names of Python's math, hypot)
ENV.update({'radians': math.radians, 'degrees': math.degrees, 'asin': math.asin, 'acos': math.acos, 'atan': math.atan, 'atan2': math.atan2,
            'hypot': math.hypot, 'statistics': __import__('statistics')})

# ---------------- finance helpers for check expressions ----------------
# Spreadsheet sign conventions: money paid out is negative, money received positive; when=0 payments at the end of
# each period, when=1 at the beginning. npv() takes the first cash flow at time 0 (unlike a spreadsheet's NPV()).
import statistics as _stats
from decimal import Decimal as _Decimal, ROUND_HALF_UP as _RHU

def tvm_fv(rate, nper, pmt=0.0, pv=0.0, when=0):
    if rate == 0: return -(pv + pmt * nper)
    g = (1 + rate) ** nper
    return -(pv * g + pmt * (1 + rate * when) * (g - 1) / rate)

def tvm_pv(rate, nper, pmt=0.0, fv=0.0, when=0):
    if rate == 0: return -(fv + pmt * nper)
    g = (1 + rate) ** nper
    return -(fv + pmt * (1 + rate * when) * (g - 1) / rate) / g

def tvm_pmt(rate, nper, pv, fv=0.0, when=0):
    if rate == 0: return -(pv + fv) / nper
    g = (1 + rate) ** nper
    return -(fv + pv * g) * rate / ((1 + rate * when) * (g - 1))

def tvm_nper(rate, pmt, pv, fv=0.0, when=0):
    if rate == 0: return -(pv + fv) / pmt
    z = pmt * (1 + rate * when) / rate
    return math.log((z - fv) / (pv + z)) / math.log(1 + rate)

def tvm_rate(nper, pmt, pv, fv=0.0, when=0):
    f = lambda r: (pv + pmt * nper + fv) if abs(r) < 1e-12 else pv * (1 + r) ** nper + pmt * (1 + r * when) * ((1 + r) ** nper - 1) / r + fv
    rs = [x for x in allroots(f, -0.99, 2.0, 40001) if abs(x) > 1e-9 or abs(f(0.0)) < 1e-9]
    if len(rs) != 1:
        raise ValueError(f'tvm_rate: expected exactly one rate between -99% and 200% per period, found {len(rs)}')
    return rs[0]

def npv(rate, cashflows):
    return sum(cf / (1 + rate) ** t for t, cf in enumerate(cashflows))

def irr(cashflows, lo=-0.99, hi=10.0):
    rs = allroots(lambda r: npv(r, cashflows), lo, hi, 40001)
    if len(rs) != 1:
        raise ValueError(f'irr: expected exactly one IRR between {lo} and {hi}, found {len(rs)}')
    return rs[0]

def ncdf(x):
    return 0.5 * (1 + math.erf(x / math.sqrt(2)))

def ninv(p):
    return _stats.NormalDist().inv_cdf(p)

def bsm(S, K, T, r, sigma, q=0.0, kind='call'):
    """Black-Scholes-Merton price of a European option; r and q continuously compounded, T in years."""
    d1 = (math.log(S / K) + (r - q + sigma ** 2 / 2) * T) / (sigma * math.sqrt(T))
    d2 = d1 - sigma * math.sqrt(T)
    if kind == 'call':
        return S * math.exp(-q * T) * ncdf(d1) - K * math.exp(-r * T) * ncdf(d2)
    if kind == 'put':
        return K * math.exp(-r * T) * ncdf(-d2) - S * math.exp(-q * T) * ncdf(-d1)
    raise ValueError("kind must be 'call' or 'put'")

def bond_price(face, coupon_rate, ytm, years, freq=2):
    """Price on a coupon date (no accrued interest); coupon_rate and ytm are annual rates paid and compounded freq times a year."""
    n = round(years * freq)
    c, y = face * coupon_rate / freq, ytm / freq
    return sum(c / (1 + y) ** t for t in range(1, n + 1)) + face / (1 + y) ** n

def bond_ytm(price, face, coupon_rate, years, freq=2):
    return root(lambda y: bond_price(face, coupon_rate, y, years, freq) - price, -0.5, 5.0)

def mac_duration(face, coupon_rate, ytm, years, freq=2):
    """Macaulay duration in years."""
    n = round(years * freq)
    c, y = face * coupon_rate / freq, ytm / freq
    cfs = [c] * n
    cfs[-1] += face
    pvs = [cf / (1 + y) ** t for t, cf in enumerate(cfs, 1)]
    return sum(t * v for t, v in enumerate(pvs, 1)) / sum(pvs) / freq

def mod_duration(face, coupon_rate, ytm, years, freq=2):
    return mac_duration(face, coupon_rate, ytm, years, freq) / (1 + ytm / freq)

def cents(x):
    """Round half up to the cent, as a float (for checks of money that the prompt says to round)."""
    return float(_Decimal(repr(x)).quantize(_Decimal('0.01'), rounding=_RHU))

ENV.update({'tvm_fv': tvm_fv, 'tvm_pv': tvm_pv, 'tvm_pmt': tvm_pmt, 'tvm_nper': tvm_nper, 'tvm_rate': tvm_rate,
            'npv': npv, 'irr': irr, 'ncdf': ncdf, 'ninv': ninv, 'bsm': bsm, 'bond_price': bond_price,
            'bond_ytm': bond_ytm, 'mac_duration': mac_duration, 'mod_duration': mod_duration, 'cents': cents,
            'statistics': _stats, 'NormalDist': _stats.NormalDist, 'Decimal': _Decimal})

# ---------------- logic helpers for check expressions ----------------
# A formula is a Python function of its sentence letters, e.g. lambda p, q: implies(p, q). Rows run in the
# standard order: all True first, then the last letter alternating fastest (TT, TF, FT, FF).
import itertools as _it

def implies(a, b): return (not a) or bool(b)
def iff(a, b): return bool(a) == bool(b)
def xor(a, b): return bool(a) != bool(b)

def _arity(fs):
    ns = {f.__code__.co_argcount for f in fs}
    if len(ns) != 1: raise ValueError('all formulas must take the same sentence letters, in the same order')
    return ns.pop()

def tt_rows(n): return list(_it.product([True, False], repeat=n))
def count_models(f): return sum(1 for v in tt_rows(_arity([f])) if f(*v))
def tautology(f): return all(f(*v) for v in tt_rows(_arity([f])))
def satisfiable(f): return any(f(*v) for v in tt_rows(_arity([f])))
def contradiction(f): return not satisfiable(f)
def contingent(f): return satisfiable(f) and not tautology(f)
def equivalent(f, g): return all(bool(f(*v)) == bool(g(*v)) for v in tt_rows(_arity([f, g])))

def _prem(premises): return list(premises) if isinstance(premises, (list, tuple)) else [premises]

def entails(premises, conclusion):
    """True when every row that makes all the premises true makes the conclusion true."""
    ps = _prem(premises)
    return all(conclusion(*v) for v in tt_rows(_arity(ps + [conclusion])) if all(p(*v) for p in ps))

def count_countermodels(premises, conclusion):
    """The number of rows that make every premise true and the conclusion false."""
    ps = _prem(premises)
    return sum(1 for v in tt_rows(_arity(ps + [conclusion])) if all(p(*v) for p in ps) and not conclusion(*v))

def tt_column(f):
    """The formula's truth-table column as a string of T and F in the standard row order, e.g. 'TFTT'."""
    return ''.join('T' if f(*v) else 'F' for v in tt_rows(_arity([f])))

ENV.update({'implies': implies, 'iff': iff, 'xor': xor, 'tt_rows': tt_rows, 'count_models': count_models,
            'tautology': tautology, 'satisfiable': satisfiable, 'contradiction': contradiction, 'contingent': contingent,
            'equivalent': equivalent, 'entails': entails, 'count_countermodels': count_countermodels,
            'tt_column': tt_column, 'product': _it.product, 'itertools': _it})

def run_c(src, stdin=None):
    """Compile a C program with gcc (C17) and return what it prints. For checks of C predict-the-output items."""
    with tempfile.TemporaryDirectory() as d:
        c, exe = os.path.join(d, 'prog.c'), os.path.join(d, 'prog')
        open(c, 'w').write(src)
        r = subprocess.run(['gcc', '-std=c17', '-O0', '-w', '-o', exe, c, '-lm'], capture_output=True, text=True, timeout=30)
        if r.returncode != 0:
            raise ValueError('the C program did not compile: ' + r.stderr.strip().split('\n')[0][:200])
        r = subprocess.run([exe], input=stdin or '', capture_output=True, text=True, timeout=10, cwd=d)
        return r.stdout

def sql(setup, query):
    """Run SQL setup statements in a fresh in-memory SQLite database, then one query; return its rows as a list of tuples."""
    import sqlite3
    con = sqlite3.connect(':memory:')
    try:
        con.executescript(setup)
        return [tuple(r) for r in con.execute(query).fetchall()]
    finally:
        con.close()

ENV['run_c'] = run_c
ENV['sql'] = sql

# ---------------- the chem module for check expressions: chem.molar_mass('C6H12O6'), chem.pH_weak_acid(0.10, 4.76) ----------------
sys.path.insert(0, '/home/claude/chemistry/src')
import pyharness as _pyharness  # installs the chem module (the same code the site runs)
import chem as _chem
ENV['chem'] = _chem
# what the structure engine makes of a SMILES, so that counts read off a structure are checked by machine:
# struct('CC(C)C(C)=O').different_carbons, struct(s).count('chirality-centers')
from structinfo import struct as _struct
ENV['struct'] = _struct

HARNESS = '/home/claude/chemistry/src/pyharness.py'

def harness(req, timeout=20):
    """Run one request through the exercise harness under CPython (isolated subprocess)."""
    t = time.time()
    try:
        r = subprocess.run([sys.executable, '-I', HARNESS], input=json.dumps(req), capture_output=True, text=True,
                           timeout=timeout, cwd=tempfile.gettempdir())
    except subprocess.TimeoutExpired:
        return {'result': 'timeout', 'out': '', 'tb': f'ran longer than {timeout} s', 'secs': timeout}
    if r.returncode != 0 or not r.stdout.strip():
        return {'result': 'error', 'out': '', 'tb': 'harness failed: ' + r.stderr[-300:], 'secs': time.time() - t}
    res = json.loads(r.stdout)
    res['secs'] = time.time() - t
    return res

def run(src, stdin=None):
    """Run a Python program (CPython) and return what it prints. For checks of predict-the-output items."""
    res = harness({'mode': 'run', 'src': src, 'stdin': stdin})
    if res['result'] != 'ok':
        raise ValueError('the program in run() failed: ' + (res.get('tb') or res['result']).strip().split('\n')[-1])
    return res['out']

def norm_text(s):
    """How text answers are compared: line by line, runs of spaces count as one, outer blank lines ignored."""
    lines = [re.sub(r'[ \t]+', ' ', l).strip() for l in str(s).replace('\r\n', '\n').split('\n')]
    while lines and not lines[0]: lines.pop(0)
    while lines and not lines[-1]: lines.pop()
    return '\n'.join(lines)

def run_check(code):
    return eval(code, dict(ENV))

def to_json_num(v):
    if isinstance(v, str):
        return v
    z = complex(v)
    if not (math.isfinite(z.real) and math.isfinite(z.imag)):
        if z.imag == 0 and math.isinf(z.real):
            return z.real
        return None
    return z.real if abs(z.imag) <= 1e-10 * max(1.0, abs(z.real)) else [z.real, z.imag]

def flatten_vals(v):
    if isinstance(v, (str,)):
        return [v]
    if isinstance(v, dict):
        v = list(v.values())
    if hasattr(v, 'tolist'):
        v = v.tolist()
    if isinstance(v, (list, tuple, set)):
        out = []
        for x in v:
            out.extend(flatten_vals(x))
        return out
    return [v]

def parse_domain(spec):
    out = {}
    if not spec: return out
    for part in re.split(r'[;,]', spec):
        m = re.match(r'^\s*([A-Za-z_][A-Za-z0-9_]*)\s*:\s*(-?[\d.]+)\s*\.\.\s*(-?[\d.]+)\s*$', part)
        if m: out[m.group(1)] = (float(m.group(2)), float(m.group(3)))
    return out

# ---------------- validation ----------------
WORDS = lambda s: len(re.findall(r'\w+', re.sub(r'\$\$[\s\S]*?\$\$|\$[^$]*\$', ' m ', re.sub(r'\{\{mol\s[^}]*\}\}', ' fig ', re.sub(r'```drawing(json)?\n[\s\S]*?\n```', ' fig ', s or '')).replace('\\$', ' D '))))
QUOTED = lambda t: len(t) > 2 and t.strip()[0] in '"\u201c' and t.strip()[-1] in '"\u201d'
NGN = {'matrix', 'cloze', 'highlight', 'order', 'journal', 'table'}
SIM = NGN                      # simulation formats: these, plus any item that joins a @case
# the five steps of the Pharmacists' Patient Care Process, for case items (ppcp:)
PPCP = {'collect', 'assess', 'plan', 'implement', 'follow up'}
AUTO = {'num', 'expr', 'list', 'tuple', 'mc', 'ms', 'code', 'text', 'hotspot', 'mol'} | NGN
NEEDS_CHECK = {'num', 'expr', 'list', 'tuple'}
MODEL_SECS = 2.0       # CPython time limit for a model solution with its tests
BROWSER_MS = 4000      # browser (Brython) time limit for the same; the site allows 8 s

def check_code(item, key, errs, warns, batch):
    if not item.get('model', '').strip(): errs.append(f'{key}: code item needs a model: block (the reference solution)'); return
    if not (item.get('tests', '').strip() or 'stdout' in item):
        errs.append(f'{key}: code item needs tests: (asserts) or stdout: (the exact expected output), or both'); return
    tests = item.get('tests', '')
    if tests.strip():
        try:
            compile(tests, '<tests>', 'exec')
        except SyntaxError as e:
            errs.append(f'{key}: tests do not compile: {e}'); return
        if not re.search(r'^assert\b', tests, re.M): errs.append(f'{key}: tests need at least one top-level assert line')
    if item.get('starter', '').strip():
        try:
            compile(item['starter'], '<starter>', 'exec')
        except SyntaxError as e:
            errs.append(f'{key}: starter does not compile (learners must be able to run it): {e}')
    req = {'mode': 'check', 'src': item['model'], 'tests': tests, 'expect': item.get('stdout'), 'stdin': item.get('stdin'), 'cases': item.get('cases')}
    if item.get('stdin') and 'stdout' in item and not item.get('cases') and not tests.strip():
        warns.append(f'{key}: a program that reads input is checked on one input only; add a second stdin:/stdout: pair so that a program ignoring its input cannot pass')
    res = harness(req)
    if res['result'] != 'pass':
        why = res.get('tb') or res.get('stdout_msg') or '; '.join(t['msg'] for t in res.get('tests', []) if not t['ok']) or res['result']
        errs.append(f'{key}: the model solution does not pass its own tests under CPython: {why.strip()[-400:]}'); return
    if res['secs'] > MODEL_SECS: errs.append(f"{key}: model solution plus tests take {res['secs']:.1f} s under CPython; keep the work small (the browser is slower)")
    sres = harness(dict(req, src=item.get('starter', '')))
    if sres['result'] == 'pass': errs.append(f'{key}: the starter code already passes the tests; the tests must require the learner\'s work')
    batch.setdefault('browser', []).append((key, dict(req, limit=8000)))
    for fld in ('starter', 'model', 'tests'):
        for ln in item.get(fld, '').split('\n'):
            if len(ln) > 100: warns.append(f'{key}: {fld} has a line longer than 100 characters'); break
        if '\t' in item.get(fld, ''): errs.append(f'{key}: {fld} contains a tab; indent with 4 spaces')

def check_text(item, key, errs, warns):
    ans = item.get('answer', '')
    if not str(ans).strip(): errs.append(f'{key}: text item needs an answer'); return
    if len(norm_text(ans).split('\n')) > 12: warns.append(f'{key}: text answer is long; keep predicted output to a few lines')
    if 'check' not in item:
        if 'nocheck' in item: warns.append(f"{key}: nocheck ({item['nocheck'][:60]})")
        else: errs.append(f'{key}: needs a check (usually run("...the program...")) or nocheck: <reason>')
        return
    try:
        val = run_check(item['check'])
    except Exception as e:
        errs.append(f"{key}: check failed to run: {type(e).__name__}: {str(e)[:200]}"); return
    if norm_text(val) != norm_text(ans):
        errs.append(f'{key}: answer {norm_text(ans)!r} does not match the check, which gives {norm_text(val)!r}')
    for a in item.get('accept', []):
        if norm_text(a) == norm_text(ans): warns.append(f'{key}: accept: {a!r} is the same as the answer after spacing is normalized')

POSRE = re.compile(r'\b(first|second|third|fourth|fifth|sixth|last|final|top|bottom)\s+(two\s+|three\s+)?(choice|choices|option|options)\b'
                   r'|\b(choice|option)\s+\(?[A-F1-6]\)?(?=[\s.,;:)]|$)|\b(choices|options)\s+[A-F1-6]\s+(and|or)\s+[A-F1-6]\b', re.I)


# how close to a rounding boundary, in units of the last place, the exact value of a worksheet blank may lie before the build
# accepts the neighboring value as well (the tolerance audit uses the same figure for single numbers)
EDGE = 0.15


def edge_neighbors(val, ans, tols):
    """The blanks whose exact value (from the check) lies near a rounding boundary, with the value on the other side of it.

    A blank is graded to half a unit of the last place it is written to. When the exact answer is 21.66 and the blank reads
    {{21.7}}, a learner who rounds along the way gets 21.6 and would be marked wrong for sound work, so the page accepts that
    neighbor too. Returns {'0': 21.6}, keyed by the number of the blank, for the build's item['alts']."""
    out = {}
    for k, (v, a, t) in enumerate(zip(val, ans, tols)):
        unit = 2 * t
        if unit <= 0 or not math.isfinite(v): continue
        # where v lies within its unit: 0.5 is the boundary between the two values it could be rounded to
        d = (v / unit) % 1.0
        if abs(d - 0.5) >= EDGE: continue
        lo, hi = math.floor(v / unit) * unit, (math.floor(v / unit) + 1) * unit
        other = hi if abs(a - lo) < abs(a - hi) else lo
        if abs(abs(other - a) - unit) > 1e-6 * unit + 1e-12 * abs(a): continue
        out[str(k)] = float('%.12g' % other)
    return out


def shown_length(c):
    """How long a choice reads on the page: a structure counts as its caption, and math without its commands and braces."""
    c = re.sub(r'\{\{mol\s+\S+\s*(?:\|\s*([^}]*))?\}\}', lambda m: m.group(1) or 'structure', c)
    c = re.sub(r'\\(mathrm|text|dfrac|frac|left|right|times|cdot|rightarrow|longrightarrow|rightleftharpoons|circ|quad|,|;|!)', '', c)
    return len(re.sub(r'[\\${}^_*]', '', c).strip())


def shortest_key(choices, k):
    """Whether the right choice is clearly the shortest: at least a tenth shorter than every wrong one, among choices that are phrases."""
    n = [shown_length(c) for c in choices]
    rest = min(n[:k] + n[k + 1:])
    return rest > 25 and n[k] < 0.9 * rest


def longest_key(choices, k):
    """How long the right choice reads, and how long the longest wrong one does, in characters as they appear on the page."""
    n = [shown_length(c) for c in choices]
    return n[k], max(n[:k] + n[k + 1:])


# "suicide substrate" and "suicide inhibitor" are the older literature's names for an inhibitor the enzyme makes
# reactive on itself. They are not about a person, so they do not call for the crisis line.
ENZYME_TERM = re.compile(r'\bsuicide[ -](?:substrate|inhibitor|inactivator|inhibition)s?\b', re.I)


def telling_order(seq):
    """How the right columns run down a matrix item's rows, when they run in a way that gives the later rows away; else None."""
    n, k = len(seq), len(set(seq))
    if n < 4 or k < 2: return None
    if seq == sorted(seq) or seq == sorted(seq, reverse=True): return 'follow the order of the columns'
    if k == 2 and all(a != b for a, b in zip(seq, seq[1:])): return 'alternate between two columns'
    if k >= 3 and n >= k + 1 and len(set(seq[:k])) == k and all(seq[i] == seq[i - k] for i in range(k, n)): return 'cycle through the columns'
    if k >= 3 and n >= 4 and seq[:k] == sorted(set(seq)): return 'start by taking the columns in order'
    if k == n >= 3:
        # every column used once, in the column order but started elsewhere: 2,3,4,1 tells a learner as much as 1,2,3,4
        up, down = sorted(seq), sorted(seq, reverse=True)
        for base in (up, down):
            if any(seq == base[i:] + base[:i] for i in range(1, n)): return 'run through the columns in order, starting part way down'
    return None


def check_ngn(item, key, errs, warns, batch):
    t = item['type']
    def uniq(vals, what):
        if len(set(v.strip().lower() for v in vals)) != len(vals): errs.append(f'{key}: duplicate {what}')
    if t == 'matrix':
        cols, rows = item.get('columns', []), item.get('rows', [])
        if not 2 <= len(cols) <= 5: errs.append(f'{key}: matrix needs 2-5 column: fields (has {len(cols)})')
        if not 3 <= len(rows) <= 8: errs.append(f'{key}: matrix needs 3-8 row: fields (has {len(rows)})')
        uniq(cols, 'columns'); uniq([r['text'] for r in rows], 'rows')
        if item.get('multi'):
            n = sum(len(r['answer']) for r in rows)
            if n == 0 or n >= len(rows) * max(1, len(cols)): errs.append(f'{key}: a multi matrix needs some, but not all, cells marked correct')
        else:
            for r in rows:
                if len(r['answer']) != 1: errs.append(f"{key}: row {r['text'][:40]!r} needs exactly one answer column (add multi: yes for several)"); break
            else:
                how = telling_order([r['answer'][0] for r in rows]) if NEW_COURSE[0] else None
                # the rows of a matrix may be put in another order, so the text around it has to name a row by what it says
                if NEW_COURSE[0]:
                    said = ' '.join([str(item.get('solution') or '')] + [str(h) for h in (item.get('hints') or [])])
                    m = re.search(r'\b(?:first|second|third|fourth|fifth|sixth|last|top|bottom)(?: and (?:\w+))?(?: (?:two|three))? (?:rows?|statements?|genotypes?|charts?|questions?)\b|\brows? (?:\d|one|two|three|four|five|six)\b', said, re.I)
                    if m: errs.append(f'{key}: the hints or solution name a matrix row by position ("{m.group(0)}"): name it by what it says')
                if how: errs.append(f'{key}: the right answers {how} from the first row to the last, so a learner can guess the later rows: put the rows, or the columns, in another order')
        for c in cols: batch['tex'].append({'key': f'{key} column', 'text': c})
        for r in rows: batch['tex'].append({'key': f'{key} row', 'text': r['text']})
    elif t == 'cloze':
        txt, blanks = item.get('cloze', ''), item.get('blanks', [])
        nums = [int(n) for n in re.findall(r'\{(\d+)\}', txt)]
        if not txt: errs.append(f'{key}: cloze item needs a cloze: field with {{1}}, {{2}}, ... where the drop-down lists go')
        if nums != list(range(1, len(nums) + 1)): errs.append(f'{key}: number the blanks {{1}}, {{2}}, ... in order of appearance (found {nums})')
        if len(blanks) != len(nums): errs.append(f'{key}: {len(nums)} blanks in the text but {len(blanks)} blank: fields')
        if not 1 <= len(blanks) <= 4: errs.append(f'{key}: cloze needs 1-4 blanks')
        for k, b in enumerate(blanks, 1):
            if not 3 <= len(b['options']) <= 5: errs.append(f'{key}: blank {k} needs 3-5 options separated by | (has {len(b["options"])})')
            if b.get('_n') != 1: errs.append(f'{key}: blank {k} needs exactly one option marked with a leading * (has {b.get("_n")})')
            uniq(b['options'], f'options in blank {k}')
            for o in b['options']:
                if '$' in o or '`' in o or '*' in o: errs.append(f'{key}: blank {k} option {o[:30]!r} must be plain text (no math, code or emphasis): drop-down lists cannot show formatting'); break
                if len(o) > 70: warns.append(f'{key}: blank {k} option {o[:30]!r} is long for a drop-down list')
        batch['tex'].append({'key': f'{key} cloze', 'text': re.sub(r'\{\d+\}', '___', txt)})
    elif t == 'journal':
        acc, lines = item.get('accounts', []), item.get('lines', [])
        used = [ln['a'] for ln in lines]
        if not 2 <= len(lines) <= 8: errs.append(f'{key}: a journal entry needs 2-8 line: fields (has {len(lines)})')
        if len(set(used)) != len(used): errs.append(f'{key}: an account appears on two lines; combine them into one line (the grader matches one line per account)')
        if len(acc) - len(set(used)) < 2: errs.append(f'{key}: list at least two account: fields that the entry does not use, so the account list does not give the answer away (has {len(acc) - len(set(used))})')
        if len(acc) > 14: errs.append(f'{key}: at most 14 account: fields (has {len(acc)})')
        uniq(acc, 'accounts')
        for a in acc:
            if re.search(r'[$*`_\\|]', a): errs.append(f'{key}: account {a[:30]!r} must be plain text (no math, code, emphasis or |): drop-down lists cannot show formatting'); break
            if len(a) > 60: warns.append(f'{key}: account {a[:30]!r} is long for a drop-down list')
        dr = sum(ln['amt'] for ln in lines if ln['side'] == 'D'); cr = sum(ln['amt'] for ln in lines if ln['side'] == 'C')
        if not any(ln['side'] == 'D' for ln in lines) or not any(ln['side'] == 'C' for ln in lines): errs.append(f'{key}: a journal entry needs at least one debit and one credit')
        # pairs of listed accounts that would both be acceptable: the key must be the only correct entry from the list
        keyset = {acc[i] for i in used if i < len(acc)}; listed = set(acc); low = item.get('prompt', '').lower()
        declares = any(acc[ln['a']] in ('Dividends payable', 'Cash dividends payable', 'Property dividends payable', 'Common stock dividend distributable', 'Cash')
                       for ln in lines if ln['side'] == 'C' and ln['a'] < len(acc))
        re_debit = any(acc[ln['a']] == 'Retained earnings' and ln['side'] == 'D' for ln in lines if ln['a'] < len(acc))
        pairs = [('Dividends', 'Retained earnings'), ('Cash dividends', 'Retained earnings'), ('Stock dividends', 'Retained earnings')]
        if re_debit and declares and not ({'Dividends', 'Cash dividends', 'Stock dividends', 'Income summary'} & keyset):
            pairs += [('Retained earnings', 'Dividends'), ('Retained earnings', 'Cash dividends'), ('Retained earnings', 'Stock dividends')]
        for k_acc, other in tuple(pairs) + (('Sales returns and allowances', 'Sales revenue'), ('Sales discounts', 'Sales revenue'),
                             ('Unearned revenue', 'Contract liability'), ('Contract liability', 'Unearned revenue'),
                             ('Allowance for doubtful accounts', 'Allowance for credit losses'), ('Allowance for credit losses', 'Allowance for doubtful accounts'),
                             ('Bad debt expense', 'Credit loss expense'), ('Credit loss expense', 'Bad debt expense')):
            if k_acc in keyset and other in listed and other not in keyset and k_acc.lower() not in low:
                errs.append(f"{key}: the account list has both {k_acc!r} (in the key) and {other!r}, so a second entry would also be right; replace {other!r} with a different distractor, or name {k_acc!r} in the prompt")
        if 'Income summary' in keyset and 'Retained earnings' in listed and 'Retained earnings' not in keyset and 'income summary' not in low:
            errs.append(f"{key}: the key closes through Income summary but Retained earnings is also listed; say 'to Income summary' in the prompt or replace Retained earnings")
        if abs(dr - cr) > 0.005: errs.append(f'{key}: the entry does not balance: debits {dr:,.2f}, credits {cr:,.2f}')
        if 'check' in item:
            try:
                val = run_check(item['check'])
                want = sorted((acc[ln['a']], ln['side'], round(ln['amt'], 2)) for ln in lines)
                got = sorted((str(a), str(s).upper()[:1], round(float(m), 2)) for a, s, m in val)
                if got != want: errs.append(f'{key}: the lines do not match the check, which gives {got}')
            except Exception as e:
                errs.append(f"{key}: check failed to run (a journal check gives a list of (account, 'D' or 'C', amount) tuples): {type(e).__name__}: {str(e)[:160]}")
        elif 'nocheck' not in item:
            errs.append(f"{key}: needs a check (a Python list of (account, 'D' or 'C', amount) tuples computed from the facts) or nocheck: <reason>")
    elif t == 'table':
        hdr, grid, ans = item.get('header', []), item.get('grid', []), item.get('answer', [])
        if len(hdr) < 2: errs.append(f'{key}: a table needs a header: line with at least two column names separated by |')
        if not 1 <= len(grid) <= 12: errs.append(f'{key}: a table needs 1-12 cells: rows (has {len(grid)})')
        for r, row in enumerate(grid):
            if len(row) != len(hdr): errs.append(f'{key}: cells row {r + 1} has {len(row)} cells but the header has {len(hdr)} columns'); break
        if not 2 <= len(ans) <= 16: errs.append(f'{key}: a table needs 2-16 answer cells written {{{{number}}}} (has {len(ans)})')
        for h in hdr: batch['tex'].append({'key': f'{key} header', 'text': h})
        for row in grid:
            for c in row:
                if 't' in c and c['t']: batch['tex'].append({'key': f'{key} cell', 'text': c['t']})
        if 'check' in item:
            try:
                val = [float(v) for v in flatten_vals(run_check(item['check']))]
                tols = item.get('tols', [])
                if len(val) != len(ans): errs.append(f'{key}: the check gives {len(val)} values but the table has {len(ans)} answer cells')
                else:
                    tk = [tols[k] if k < len(tols) else 0.005 for k in range(len(ans))]
                    # the slack for binary arithmetic is relative: an absolute one would pass any blank smaller than itself
                    bad = [k + 1 for k, (v, a) in enumerate(zip(val, ans)) if abs(v - a) > tk[k] * (1 + 1e-6) + 1e-12 * abs(a)]
                    if bad: errs.append(f'{key}: answer cells {bad} do not match the check, which gives {[float(f"{v:.6g}") for v in val]}')
                    elif NEW_COURSE[0] and 'tol' not in item:
                        alts = edge_neighbors(val, ans, tk)
                        if alts: item['alts'] = alts
            except Exception as e:
                errs.append(f'{key}: check failed to run (a table check gives the answer cells in reading order, row by row): {type(e).__name__}: {str(e)[:160]}')
        elif 'nocheck' not in item:
            errs.append(f'{key}: needs a check (the answer cells computed in Python, in reading order, row by row) or nocheck: <reason>')
    elif t == 'highlight':
        sp, ans, pas = item.get('spans', []), item.get('answer', []), item.get('passage', '')
        if not pas: errs.append(f'{key}: highlight item needs a passage: with [[selectable parts]] and [[*correct parts]]')
        if not 4 <= len(sp) <= 14: errs.append(f'{key}: highlight needs 4-14 selectable [[parts]] (has {len(sp)})')
        if not 1 <= len(ans) < max(2, len(sp)): errs.append(f'{key}: mark some, but not all, parts correct with [[*...]] (has {len(ans)} of {len(sp)})')
        if '[[' in pas or ']]' in pas: errs.append(f'{key}: an unmatched [[ or ]] is left in the passage')
        batch['tex'].append({'key': f'{key} passage', 'text': re.sub('\u27e6(\\d+)\u27e7', lambda m: sp[int(m.group(1))] if int(m.group(1)) < len(sp) else '', pas)})
    elif t == 'order':
        en = item.get('entries', [])
        if not 3 <= len(en) <= 7: errs.append(f'{key}: order needs 3-7 entry: fields, written in the correct order (has {len(en)})')
        uniq(en, 'entries')
        for e in en: batch['tex'].append({'key': f'{key} entry', 'text': e})
    if t == 'cloze':
        for fld, txt in [('hint', h) for h in item.get('hints', [])] + [('solution', item.get('solution', ''))]:
            m = POSRE.search(txt or '')
            if m: errs.append(f'{key}: {fld} names an option by its position ("{m.group(0)}"); the site shuffles options, so name it by its content')


def check_hotspot(item, key, errs, warns, batch):
    d, ans = item.get('drawing'), item.get('answer', [])
    if not d: errs.append(f'{key}: a hotspot item needs a drawing:'); return
    for lvl, msg in drawfmt.check(d, ans):
        (errs if lvl == 'error' else warns).append(f'{key}: {msg}')
    if any(a not in {s.get('id') for s in drawfmt.regions(d)} for a in ans): return
    kp = drawfmt.key_point(d, ans)
    if kp is None: errs.append(f'{key}: no point of the answer region counts as right (other regions cover it)'); return
    item['kp'] = kp
    wrong = [p for p in (drawfmt.key_point(d, [s['id']]) for s in drawfmt.regions(d) if s['id'] not in ans) if p]
    batch['items'].append({'key': key, 'type': 'hotspot', 'drawing': d, 'answer': ans, 'kp': kp, 'wrong': wrong})
    if not re.search(r'\b(click|mark|select|place|identify|indicate|tap|point to|locate|show)\b', item.get('prompt', ''), re.I):
        warns.append(f'{key}: say in the prompt what to mark (for example "Click the layer that ...")')


def check_mol(item, key, errs, warns, batch):
    """A structure the learner clicks. The structure engine (src/mol.js, run by verify.js) reads the SMILES, checks the
    formula, finds the answer's labelled atoms and, where check: names something it can work out, compares."""
    if not item.get('smiles'): errs.append(f'{key}: a mol item needs smiles: (the molecule, with each answer atom labelled as in [CH2:1])'); return
    if not item.get('answer'): errs.append(f'{key}: a mol item needs answer: (the label numbers written in the SMILES; for bonds, pairs such as 1-2)'); return
    pick = item.get('pick', 'atom')
    if pick not in ('atom', 'bond', 'group'): errs.append(f"{key}: pick: is atom, bond or group (found {pick!r})"); return
    sel = item.get('select', '')
    if sel and sel not in ('one', 'all'): errs.append(f"{key}: select: is one (any one of the answers is right) or all (every answer must be clicked); found {sel!r}"); return
    if item.get('show') and item['show'] not in ('carbons',): errs.append(f"{key}: show: can only be carbons (label every carbon atom); found {item['show']!r}"); return
    if not item.get('formula'): errs.append(f'{key}: a mol item needs formula: (the molecular formula you intend, such as C9H8O4), so that a slip in the SMILES is caught')
    if not item.get('name'): errs.append(f'{key}: a mol item needs name: (what the structure is, for readers who cannot see it; it is read aloud, so do not put the answer in it)')
    if not re.search(r'\b(click|select|tap|pick|mark|choose)\b', item.get('prompt', ''), re.I):
        warns.append(f'{key}: say in the prompt what to click (for example "Click every stereocenter.")')
    batch['items'].append({'key': key, 'type': 'mol', 'smiles': item['smiles'], 'pick': pick, 'select': sel, 'answer': item['answer'], 'formula': item.get('formula', ''),
                           'molcheck': item.get('check', ''), 'show': item.get('show', ''), 'name': item.get('name', '')})


def check_case(item, key, errs, batch):
    c = item.get('case')
    if item['type'] == 'hotspot':
        errs.append(f'{key}: hotspot items belong to the architecture school; to ask the learner to click part of a structure, use a mol item (see the brief, Structures)')
    if item.get('cjmm'): errs.append(f"{key}: cjmm: belongs to the nursing school; leave it out")
    if item.get('ppcp'): errs.append(f"{key}: ppcp: belongs to the pharmacy school; leave it out")
    if c:
        if not c.get('title'): errs.append(f'{key}: its @case needs a title')
        if not c.get('exhibits'): errs.append(f'{key}: its @case needs at least one exhibit: (first line the tab name, then the record)')
        for e in c.get('exhibits', []):
            if len(e['tab']) > 40: errs.append(f"{key}: exhibit tab name {e['tab'][:40]!r}... is too long; put the record on the following lines")
            if not e['body'].strip(): errs.append(f"{key}: exhibit {e['tab']!r} is empty")


BIAS = [
    (r'(?i)\bcommit(?:s|ted|ting)? suicide\b', 'write "died by suicide" or "suicide" (the brief\'s bias-free language), not "committed suicide"'),
    (r'(?i)\bthe mentally ill\b', 'write "people with mental illness" (the brief\'s bias-free language), not "the mentally ill"'),
    (r'(?i)\baddicts?\b|\b(?:drug|substance|alcohol) abusers?\b', 'write "a person with a substance use disorder" or "people who use drugs" (the brief\'s non-stigmatizing language)'),
    (r'(?i)\bthe obese\b', 'write "people with obesity" (the brief\'s non-stigmatizing language)'),
    (r'(?i)\b(?:a|the) (?:schizophrenic|psychotic|bipolar|anorexic)\b(?! (?:I\b|II\b|cells?\b|neurons?\b|type|disorder|episode|features|symptoms|spectrum|illness|depression|patient|client|person|mood))', 'do not use a diagnosis as a noun for a person (write "a person with schizophrenia")'),
]

# Error-prone abbreviations and number forms that pharmacy safety standards tell pharmacies not to write. A lesson may
# show them inside a quoted prescription or record, so these are checked only outside code spans, fences and exhibits.
RX_SAFETY = [
    # A bare leading decimal point is wrong in any scientific writing.
    (r'(?<![\d.\w])\.\d+\s*(?:mg|mcg|g|kg|mL|L|mol|mmol|M|K|kJ|J|nm|cm|ppm)\b', 'write a leading zero before a decimal point (write "0.5 g", never ".5 g": the point can be missed)'),
]
# A trailing zero ("5.0 g") is a significant figure in chemistry, so it is never flagged here.


# The page's Python (Brython) prints very small and very large numbers wrongly through the % operator with an e or g
# conversion ('%.3g' % 1.2e-7 gives 0e+00); f-strings and format() are right. Chemistry is full of such numbers.
PCT_FMT = re.compile(r"""(['"])(?:(?!\1).)*%[-+ #0]*\d*(?:\.\d+)?[eEgG](?:(?!\1).)*\1\s*%""")


def pct_format_errors(raw, where):
    out = []
    for mm in re.finditer(r'```[a-z-]*\n([\s\S]*?)```', raw):
        first = raw[:mm.start(1)].count('\n') + 1
        for k, ln in enumerate(mm.group(1).split('\n')):
            if PCT_FMT.search(ln):
                out.append(f"{where}:{first + k}: format numbers with an f-string or format(), as in f'{{x:.3g}}': in the page's Python the % operator prints very small and very large numbers wrongly ('%.3g' % 1.2e-7 gives 0e+00)")
    return out


def mask_code(text):
    """The text with fenced blocks, inline code and @case exhibits blanked out (offsets kept, so line numbers hold),
    because a lesson may legitimately quote an error-prone abbreviation inside a prescription or a record."""
    def blank(m):
        return re.sub(r'[^\n]', ' ', m.group(0))
    out = re.sub(r'```[\s\S]*?```', blank, text)
    out = re.sub(r'`[^`\n]*`', blank, out)
    # an exhibit field runs to the next field or section at the start of a line
    out = re.sub(r'^exhibit:[\s\S]*?(?=^(?:@|[a-z_]+:)|\Z)', blank, out, flags=re.M)
    out = re.sub(r'^update:[\s\S]*?(?=^(?:@|[a-z_]+:)|\Z)', blank, out, flags=re.M)
    return out


# what the check: of each number item computes, unrounded, keyed by where the item is ('L03 quiz 2'); written beside the build so
# that the tolerance audit can see how close an answer sits to a rounding boundary
EXACT = {}


def check_item(item, where, errs, warns, batch):
    t = item['type']
    key = f"{where} (line {item.get('line')})"
    if not item.get('prompt', '').strip(): errs.append(f'{key}: missing prompt')
    if not item.get('solution', '').strip(): errs.append(f'{key}: missing solution')
    if not item.get('hints'): errs.append(f'{key}: needs at least one hint')
    if t == 'journal': errs.append(f'{key}: journal items are not used in this school (use a table, matrix or num item)')
    if t in ('list', 'tuple') and NEW_COURSE[0]: errs.append(f'{key}: {t} items are not used in the courses written for this school (use a table for several numbers, or separate num items)')
    if len(item.get('hints', [])) > 4: warns.append(f'{key}: more than 4 hints')
    if t in ('mc', 'ms'):
        ch = item.get('choices', [])
        if not 3 <= len(ch) <= 6: errs.append(f'{key}: {t} needs 3-6 choices (has {len(ch)})')
        if len(set(c.strip() for c in ch)) != len(ch): errs.append(f'{key}: duplicate choices')
        if t == 'mc' and item.get('_ncorrect') != 1: errs.append(f'{key}: mc needs exactly one choice* (has {item.get("_ncorrect")})')
        if t == 'ms' and not item.get('_ncorrect'): errs.append(f'{key}: ms needs at least one choice*')
        if t == 'mc' and NEW_COURSE[0] and isinstance(item.get('answer'), int) and 0 <= item['answer'] < len(ch):
            n, m = longest_key(ch, item['answer'])
            if n > 40 and n > 1.3 * m:
                warns.append(f'{key}: the right choice is clearly the longest ({n} characters; the longest wrong one has {m}), so a learner who knows nothing would pick it: trim it, or give a wrong choice as much detail')
        for c in ch:
            if re.search(r'\b(all|none) of the above\b', c, re.I): errs.append(f'{key}: avoid "all/none of the above" (choices are shuffled)')
            if re.search(r'\{\{mol\s[^|}]*\|\s*(compound|structure|molecule|isomer|option|choice)\s+[A-Fa-f1-6]\s*\}\}', c):
                errs.append(f'{key}: a structure offered as a choice is captioned with a letter or number ("compound A"), but the site puts its own letters on the choices and shuffles them: caption it with its name, or leave the caption out')
        # the site shuffles the choices, so hints and solutions must name a choice by its content
        posre = re.compile(r'\b(first|second|third|fourth|fifth|sixth|last|final|top|bottom)\s+(two\s+|three\s+)?(choice|choices|option|options)\b'
                           r'|\b(choice|option)\s+\(?[A-F1-6]\)?(?=[\s.,;:)]|$)|\b(choices|options)\s+[A-F1-6]\s+(and|or)\s+[A-F1-6]\b', re.I)
        for fld, txt in [('hint', h) for h in item.get('hints', [])] + [('solution', item.get('solution', ''))]:
            m = posre.search(txt or '')
            if m: errs.append(f'{key}: {fld} names a choice by its position ("{m.group(0)}"); the site shuffles choices, so name it by its content')
    if t == 'bowtie': errs.append(f'{key}: this school has no bowtie items (they belong to the nursing school): use matrix, cloze, highlight, order or table'); return
    if t in NGN: check_ngn(item, key, errs, warns, batch)
    if t == 'hotspot': check_hotspot(item, key, errs, warns, batch)
    if t == 'mol': check_mol(item, key, errs, warns, batch)
    check_case(item, key, errs, batch)
    if t == 'self' and len(item.get('rubric', [])) < 2: errs.append(f'{key}: self item needs at least 2 rubric lines')
    if t == 'num':
        unit = str(item.get('unit', '')).strip().lower()
        pr = re.sub(r'\$[^$]*\$', ' ', item.get('prompt', ''))
        if re.search(r'(as an? (annual |annualized |monthly )?percent(age)?\b(?! of)|what percent(age)?\b|percent(age)? change|as percent\b(?! of))', pr, re.I) \
                and not re.search(r'percentage points?', pr, re.I) and '%' not in unit and 'percent' not in unit:
            errs.append(f'{key}: the prompt asks for a percent: add "unit: %" and give the answer in percent (7.25, not 0.0725)')
        ans = str(item.get('answer', '')).strip()
        if re.search(r'[$%,]', ans):
            errs.append(f'{key}: write the answer as a plain number, without $, % or thousands separators (use lead: \\$ or unit: %)')
    if t == 'code': check_code(item, key, errs, warns, batch)
    if t == 'text': check_text(item, key, errs, warns)
    if t in NEEDS_CHECK:
        if not str(item.get('answer', '')).strip(): errs.append(f'{key}: missing answer'); return
        if t == 'expr' and not item.get('vars'): errs.append(f'{key}: expr needs vars'); return
        if 'check' not in item:
            if 'nocheck' in item: warns.append(f"{key}: nocheck ({item['nocheck'][:60]})")
            else: errs.append(f'{key}: needs a check (an independent Python computation) or nocheck: <reason>')
        bi = {k: item[k] for k in ('type', 'answer', 'vars', 'tol', 'const', 'form', 'unit', 'domain') if k in item}
        bi['key'] = key
        if 'check' in item:
            try:
                val = run_check(item['check'])
                if t == 'num':
                    if isinstance(val, str):
                        bi['expected'] = val.lower()
                    else:
                        fl = flatten_vals(val)
                        if len(fl) != 1: raise ValueError(f'num check must give one value, got {len(fl)}')
                        bi['expected'] = to_json_num(fl[0])
                        if bi['expected'] is None: raise ValueError('check gave a non-finite value')
                        EXACT[where] = bi['expected']
                elif t in ('list', 'tuple'):
                    fl = flatten_vals(val)
                    bi['expected'] = [to_json_num(x) for x in fl]
                    if any(x is None for x in bi['expected']): raise ValueError('check gave a non-finite value')
                elif t == 'expr':
                    if not callable(val): raise ValueError('expr check must be a lambda taking ' + ', '.join(item['vars']))
                    dom = parse_domain(item.get('domain'))
                    rnd = random.Random(hash(item['answer']) % 100000 + 17)
                    points, values = [], []
                    for _ in range(6):
                        env = {v: rnd.uniform(*dom.get(v, (0.35, 2.65))) for v in item['vars']}
                        points.append(env)
                        try:
                            values.append(to_json_num(val(*[env[v] for v in item['vars']])))
                        except (ZeroDivisionError, ValueError, OverflowError):
                            values.append(None)
                    bi['expected'] = {'points': points, 'values': values}
            except Exception as e:
                errs.append(f"{key}: check failed to run: {type(e).__name__}: {str(e)[:160]}")
        batch['items'].append(bi)
    elif t in ('mc',):
        batch['items'].append({'key': key, 'type': 'mc', 'answer': item.get('answer')})
    for fld in ('prompt', 'solution', 'lead'):
        if item.get(fld): batch['tex'].append({'key': f'{key} {fld}', 'text': item[fld]})
    for k, h in enumerate(item.get('hints', [])): batch['tex'].append({'key': f'{key} hint {k+1}', 'text': h})
    for k, c in enumerate(item.get('choices', [])): batch['tex'].append({'key': f'{key} choice {k+1}', 'text': c})
    for k, r in enumerate(item.get('rubric', [])): batch['tex'].append({'key': f'{key} rubric {k+1}', 'text': r})


NEW_COURSE = [False]   # whether the course being validated was written for this school (set by validate())


def validate(code, only=None):
    EXACT.clear()
    NEW_COURSE[0] = code not in REUSED
    course = next((c for c in CATALOG if c['code'] == code), None)
    if not course:
        print(f'unknown course code {code}'); return 2
    d = os.path.join(CONTENT, code)
    errs, warns = [], []
    batch = {'items': [], 'tex': []}
    lessons = []
    for wk in range(1, 13):
        name = f'L{wk:02d}'
        path = os.path.join(d, name + '.txt')
        if only and name not in only:
            continue
        if not os.path.exists(path):
            errs.append(f'{name}: file missing'); continue
        raw = open(path, encoding='utf-8').read()
        try:
            L = parse_lesson(raw)
        except FormatError as e:
            errs.append(f'{name}: {e}'); continue
        L['id'] = f'{code}-{wk:02d}'; L['week'] = wk
        w = name
        for rx, msg in BIAS:
            for mm in re.finditer(rx, raw):
                ln = raw[:mm.start()].count('\n') + 1
                errs.append(f'{w}:{ln}: {msg}')
        masked = mask_code(raw)
        for rx, msg in RX_SAFETY:
            for mm in re.finditer(rx, masked):
                ln = masked[:mm.start()].count('\n') + 1
                errs.append(f'{w}:{ln}: {msg}')
        errs.extend(pct_format_errors(raw, w))
        if code not in REUSED and re.search(r'^[ \t]*```drawing', raw, re.M):
            errs.append(f'{w}: this school has no ```drawing blocks: the only pictures are structures drawn from SMILES ({{{{mol ...}}}}); describe anything else in words or give it as a table')
        if re.search(r'suicid|self-harm', ENZYME_TERM.sub('', raw), re.I) and '988' not in raw:
            errs.append(f'{w}: this lesson mentions suicide or self-harm: say once that people in the United States can call or text 988 (the Suicide & Crisis Lifeline) or go to emergency services, as the brief says')
        if not L.get('title'): errs.append(f'{w}: missing title')
        elif QUOTED(L['title']): warns.append(f'{w}: the title is wrapped in quote marks, and the page will show them: this format is not YAML, so write a title bare, colons and all, unless the title really is a quotation')
        if not L.get('summary'): errs.append(f'{w}: missing summary')
        if len(L.get('objectives', [])) < 2: errs.append(f'{w}: needs 2-4 objectives')
        nw = WORDS(L.get('article', ''))
        MINW = 100 if course.get('level') == 'elementary' else 180
        if nw < MINW: errs.append(f'{w}: article too short ({nw} words; aim for the length the brief gives for this level)')
        elif nw > 1200: warns.append(f'{w}: article long ({nw} words)')
        if not L['examples']: errs.append(f'{w}: needs at least one @example')
        for k, ex in enumerate(L['examples']):
            if len(ex['steps']) < 2: errs.append(f'{w}: example {k+1} needs at least 2 steps')
            batch['tex'].append({'key': f'{w} example {k+1} problem', 'text': ex['problem']})
            for j, st in enumerate(ex['steps']): batch['tex'].append({'key': f'{w} example {k+1} step {j+1}', 'text': st})
        if not 4 <= len(L['practice']) <= 7: errs.append(f"{w}: needs 4-7 @practice items (has {len(L['practice'])})")
        if not 2 <= len(L['quiz']) <= 3: errs.append(f"{w}: needs 2-3 @quiz items (has {len(L['quiz'])})")
        auto = sum(1 for it in L['practice'] + L['quiz'] if it['type'] in AUTO)
        if auto < 3: errs.append(f'{w}: at least 3 practice/quiz items must be auto-graded (num, expr, list, tuple, mc, ms, text, code, or a simulation type)')
        ncode = sum(1 for it in L['practice'] + L['quiz'] if it['type'] == 'code')
        if course.get('profile') == 'P' and ncode < 2: errs.append(f'{w}: a programming (P) course needs at least 2 code items per lesson among practice and quiz (has {ncode})')
        # the practice exams (MOCKS in src/app_ex.js) draw multiple-choice, select-all, number and structure items from
        # these courses, and the written biochemistry set draws self-marked answers: a lesson has to hold enough of each
        if code in EXAM_FEED and (code, wk) != ('R3', 12):
            nexam = sum(1 for it in L['practice'] + L['quiz'] if it['type'] in ('mc', 'ms', 'num', 'mol'))
            if nexam < 4: errs.append(f'{w}: this course feeds a placement practice exam, which draws mc, ms, num and mol items: a lesson needs at least 4 of them among practice and quiz (has {nexam})')
        if code in WRITTEN_FEED:
            nself = sum(1 for it in L['practice'] + L['quiz'] if it['type'] == 'self')
            want = 3 if (code, wk) == ('R3', 12) else 1
            if nself < want: errs.append(f'{w}: this course feeds the written biochemistry practice set, which draws self items: this lesson needs at least {want} (has {nself})')
        nsim = sum(1 for it in L['practice'] + L['quiz'] if it['type'] in SIM or it.get('case'))
        if course.get('profile') == 'S' and nsim < 2: errs.append(f'{w}: a simulations (S) course needs at least 2 simulation-format items per lesson among practice and quiz (journal, table, matrix, cloze, highlight, order, or any item in a @case simulation); has {nsim}')
        for cs in L.get('_cases', []):
            if not any((it.get('case') or {}).get('n') == L['_cases'].index(cs) + 1 for it in L['practice'] + L['quiz']): errs.append(f"{w}: the @case at line {cs['line']} has no items (add case: {L['_cases'].index(cs) + 1} to its items)")
        seen_cases = set()
        for it in L['practice'] + L['quiz']:
            c = it.get('case')
            if c and c['n'] not in seen_cases:
                seen_cases.add(c['n']); batch['tex'].append({'key': f'{w} case {c["n"]} title', 'text': c['title']})
            if c:
                for e in c['exhibits']: batch['tex'].append({'key': f'{w} case {c["n"]} exhibit {e["tab"]}', 'text': e['body']})
        for k, it in enumerate(L['practice']): check_item(it, f'{w} practice {k+1}', errs, warns, batch)
        for k, it in enumerate(L['quiz']): check_item(it, f'{w} quiz {k+1}', errs, warns, batch)
        for fld in ('article', 'summary', 'title', 'reading'):
            if L.get(fld): batch['tex'].append({'key': f'{w} {fld}', 'text': L[fld]})
        for k, o in enumerate(L.get('objectives', [])): batch['tex'].append({'key': f'{w} objective {k+1}', 'text': o})
        for k, m in enumerate(L.get('mistakes', [])): batch['tex'].append({'key': f'{w} mistake {k+1}', 'text': m})
        lessons.append(L)
    # what each kind of new course must contain, once all twelve lessons parse
    if not only and code not in REUSED and len(lessons) == 12:
        prof = course.get('profile')
        items_of = lambda L: L['practice'] + L['quiz']
        n_case = sum(1 for L in lessons if L.get('_cases'))
        n_num = sum(1 for L in lessons if any(it['type'] in ('num', 'table') for it in items_of(L)))
        n_mol = sum(1 for L in lessons if any(it['type'] == 'mol' for it in items_of(L)))
        mcs = [longest_key(it['choices'], it['answer']) for L in lessons for it in items_of(L)
               if it['type'] == 'mc' and isinstance(it.get('answer'), int) and len(it.get('choices', [])) > 1]
        n_long = sum(1 for a, b in mcs if a > b)
        if len(mcs) >= 12 and n_long > 0.4 * len(mcs):
            warns.append(f'course: the right choice is the longest one in {n_long} of {len(mcs)} mc items (chance would give about a quarter), '
                         f'which a test-wise learner will notice: bring it under 40% by trimming right choices or filling out wrong ones')
        n_short = sum(1 for k, c in ((it['answer'], it['choices']) for L in lessons for it in items_of(L)
                                     if it['type'] == 'mc' and isinstance(it.get('answer'), int) and len(it.get('choices', [])) > 2)
                      if shortest_key(c, k))
        if len(mcs) >= 12 and n_short > 0.45 * len(mcs):
            warns.append(f'course: the right choice is the shortest one in {n_short} of {len(mcs)} mc items (chance would give about a quarter), '
                         f'which a test-wise learner will notice: bring it under 45% by giving some right choices as much detail as the wrong ones')
        # L laboratory courses teach on records of supplied data; T, P, L and R courses need numbers in most lessons;
        # M structure-and-mechanism courses need structures to click in most lessons, and numbers in some
        need_case = {'L': 8}.get(prof, 0)
        need_num = {'T': 8, 'L': 8, 'P': 6, 'R': 6, 'M': 4}.get(prof, 0)
        need_mol = {'M': 8}.get(prof, 0)
        if n_case < need_case:
            errs.append(f'course: only {n_case} of 12 lessons have a @case (a record of supplied data with items that use it); '
                        f'this course needs at least {need_case} (see the brief, Records of data)')
        if n_num < need_num:
            errs.append(f'course: only {n_num} of 12 lessons have a num or table item; this course needs at least '
                        f'{need_num} (see the brief, Items)')
        if n_mol < need_mol:
            errs.append(f'course: only {n_mol} of 12 lessons have a mol item (a structure to click); this course needs at least '
                        f'{need_mol} (see the brief, Structures)')
    project = None
    ppath = os.path.join(d, 'project.txt')
    if not only or 'project' in only:
        if not os.path.exists(ppath):
            errs.append('project.txt: file missing')
        else:
            try:
                praw = open(ppath, encoding='utf-8').read()
                project = parse_project(praw)
                for rx, msg in BIAS:
                    for mm in re.finditer(rx, praw):
                        errs.append(f'project.txt:{praw[:mm.start()].count(chr(10)) + 1}: {msg}')
                errs.extend(pct_format_errors(praw, 'project.txt'))
                pmask = mask_code(praw)
                for rx, msg in RX_SAFETY:
                    for mm in re.finditer(rx, pmask):
                        errs.append(f'project.txt:{pmask[:mm.start()].count(chr(10)) + 1}: {msg}')
                if re.search(r'suicid|self-harm', ENZYME_TERM.sub('', praw), re.I) and '988' not in praw:
                    errs.append('project: it mentions suicide or self-harm: say once that people in the United States can call or text 988 (the Suicide & Crisis Lifeline) or go to emergency services, as the brief says')
                if not project.get('title'): errs.append('project: missing title')
                elif QUOTED(project['title']): warns.append('project: the title is wrapped in quote marks, and the page will show them: this format is not YAML, so write a title bare, colons and all, unless the title really is a quotation')
                if len(project.get('steps', [])) < 3: errs.append('project: needs at least 3 steps')
                if len(project.get('deliverables', [])) < 2: errs.append('project: needs at least 2 deliverables')
                if len(project.get('rubric', [])) < 3: errs.append('project: needs at least 3 rubric lines')
                if WORDS(project.get('review', '')) < 120: errs.append('project: @review needs a real review guide (120+ words)')
                if not 2 <= len(project['exam']) <= 4: errs.append(f"project: needs 2-4 @exam items (has {len(project['exam'])})")
                for k, it in enumerate(project['exam']): check_item(it, f'project exam {k+1}', errs, warns, batch)
                for fld in ('overview', 'review', 'safety', 'key'):
                    if project.get(fld): batch['tex'].append({'key': f'project {fld}', 'text': project[fld]})
                for k, x in enumerate(project.get('tutor', [])):
                    if '\n' in x.strip(): errs.append(f'project: tutor {k+1} has extra lines after it; put supplied cases, data or sources in material: fields (one per item, after the steps), never after the tutor lines')
                for lst in ('goals', 'steps', 'materials', 'deliverables', 'rubric', 'tutor'):
                    for k, x in enumerate(project.get(lst, [])): batch['tex'].append({'key': f'project {lst} {k+1}', 'text': x})
            except FormatError as e:
                errs.append(f'project.txt: {e}')
    # browser Python: every model solution must also pass in the site's runner (Brython in Chromium)
    bro = batch.pop('browser', [])
    if bro and os.environ.get('TOE_SKIP_BROWSER') != '1':
        try:
            sys.path.insert(0, '/home/claude/chemistry/toolkit')
            from pycheck import run_requests
            results = run_requests([r for _, r in bro])
            for (key, _), res in zip(bro, results):
                if res.get('result') != 'pass':
                    why = res.get('tb') or res.get('stdout_msg') or '; '.join(t['msg'] for t in res.get('tests', []) if not t['ok']) or res.get('result')
                    errs.append(f"{key}: the model solution fails in the site's browser Python (Brython 3.14): {str(why).strip()[-400:]}. Use plainer standard Python; see the brief's list of what the browser cannot run.")
                elif res.get('wall_ms', 0) > BROWSER_MS:
                    errs.append(f"{key}: the model solution takes {res['wall_ms'] / 1000:.1f} s in the browser; keep tests small (under about 1 s)")
        except Exception as e:
            errs.append(f'internal: browser check failed: {type(e).__name__}: {str(e)[:300]}')
    # node: answers + TeX
    with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as tf:
        json.dump(batch, tf)
        tpath = tf.name
    res = subprocess.run(['node', '/home/claude/chemistry/toolkit/verify.js', tpath], capture_output=True, text=True)
    os.unlink(tpath)
    if res.returncode != 0:
        errs.append('internal: verify.js failed: ' + res.stderr[-400:])
    else:
        notes = []
        for e in json.loads(res.stdout or '[]'):
            if e.get('info'):
                notes.append(f"{e['key']}\n{e['msg']}\n")
                # how the structure engine read the item: the writer confirms that the answer is the part intended
                print(f"structure: {e['key']}: {e['msg'].splitlines()[0]}")
            else: (warns if e.get('warn') else errs).append(f"{e['key']}: {e['msg']}")
        # what the structure engine made of every structure item: read by the reviewer, never shipped
        npath = os.path.join(BUILD, code + '.structures.txt')
        if notes and not only:
            os.makedirs(BUILD, exist_ok=True)
            open(npath, 'w', encoding='utf-8').write('\n'.join(notes))
        elif not only and os.path.exists(npath):
            os.remove(npath)
    # write build output: only files with no errors are published
    bad = set()
    for e in errs:
        m = re.match(r'^(L\d\d|project)', e)
        bad.add(m.group(1) if m else '*')
    if (not only or os.environ.get('TOE_WRITE_PARTIAL') == '1') and '*' not in bad:
        os.makedirs(BUILD, exist_ok=True)
        def clean(it):
            out = {k: v for k, v in it.items() if k not in ('line', 'lines', '_ncorrect', 'check', 'nocheck')}
            if 'blanks' in out: out['blanks'] = [{k: v for k, v in b.items() if k != '_n'} for b in out['blanks']]
            return out
        ready = [L for L in lessons if f"L{L['week']:02d}" not in bad]
        for L in ready:
            L.pop('_cases', None)
            L['practice'] = [clean(i) for i in L['practice']]
            L['quiz'] = [clean(i) for i in L['quiz']]
        proj = project if (project and 'project' not in bad) else None
        if proj:
            proj.pop('_cases', None)
            proj['exam'] = [clean(i) for i in proj['exam']]
        out = os.path.join(BUILD, code + '.json')
        if ready or proj:
            json.dump({'code': code, 'lessons': ready, 'project': proj, 'ready': [L['week'] for L in ready]}, open(out, 'w'), ensure_ascii=False)
            if not only:
                json.dump(EXACT, open(os.path.join(BUILD, code + '.exact.json'), 'w'), ensure_ascii=False, indent=0)
        elif os.path.exists(out):
            os.remove(out)
    for w in warns: print('warning:', w)
    for e in errs: print('ERROR:', e)
    n_items = sum(len(L['practice']) + len(L['quiz']) for L in lessons)
    print(f"{code}: {len(lessons)} lessons, {n_items} items, {len(errs)} errors, {len(warns)} warnings")
    return 0 if not errs else 1


if __name__ == '__main__':
    if len(sys.argv) < 2:
        print(__doc__); sys.exit(2)
    sys.exit(validate(sys.argv[1], set(sys.argv[2:]) or None))
