"""Psychology Learning Foundation: runs a learner's Python code and checks it against tests (with the psystats helper module).

The same file runs in two places:
  * in the browser, inside a Web Worker running Brython (handle(request_json) -> result_json);
  * on the build machine under CPython, to verify every exercise (python3 -I pyharness.py < request.json).

Request:  {"mode": "run" | "check", "src": str, "tests": str, "expect": str | null, "stdin": str | null,
           "cases": [{"stdin": str, "stdout": str}, ...] | null   (the first case is the stdin/expect pair)}
Result:   {"result": "ok" | "pass" | "fail" | "error", "out": str, "tb": str,
           "tests": [{"line": int, "src": str, "ok": bool, "msg": str}], "passed": int, "total": int,
           "stdout_ok": bool | null, "stdout_msg": str, "restart": bool}
"""
import sys
import json
import io
import types

IN_BROWSER = sys.implementation.name.lower() == 'brython'
YOUR_CODE = '<your code>'
TESTS = '<tests>'
OUT_LIMIT = 200000
RECURSION_LIMIT = 1000


# ---------- psystats: distribution and linear-algebra helpers that learners can import (pure Python) ----------
PSYSTATS_SRC = r'''"""psystats: probability distributions and small linear-algebra helpers for statistics in the page.

Pure Python (only the math module), so it runs in the browser as well as on a desktop. Use it for p-values,
critical values and small matrix computations; compute the statistics themselves (means, t, F, r, ...) yourself.

Distributions (cdf = P(X <= x), sf = P(X > x), ppf = the inverse of cdf):
    norm_cdf(z, mu=0, sigma=1)   norm_sf(z, mu=0, sigma=1)   norm_ppf(p, mu=0, sigma=1)
    t_cdf(t, df)                 t_sf(t, df)                 t_ppf(p, df)
    chi2_cdf(x, df)              chi2_sf(x, df)              chi2_ppf(p, df)
    f_cdf(x, df1, df2)           f_sf(x, df1, df2)           f_ppf(p, df1, df2)
    binom_pmf(k, n, p)           binom_cdf(k, n, p)
Linear algebra on lists of lists (a matrix is a list of rows):
    transpose(A)   matmul(A, B)   solve(A, b)   inv(A)   lstsq(X, y)   eig_sym(A)
"""
import math

__all__ = ['norm_cdf', 'norm_sf', 'norm_ppf', 't_cdf', 't_sf', 't_ppf', 'chi2_cdf', 'chi2_sf', 'chi2_ppf',
           'f_cdf', 'f_sf', 'f_ppf', 'binom_pmf', 'binom_cdf', 'transpose', 'matmul', 'solve', 'inv', 'lstsq', 'eig_sym']


def _check_p(p):
    if not 0 < p < 1:
        raise ValueError('p must be strictly between 0 and 1')


def _bisect(f, p, lo, hi, iters=200):
    """Solve f(x) = p for increasing f on [lo, hi]."""
    for _ in range(iters):
        mid = (lo + hi) / 2
        if f(mid) < p:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


# ---------- normal ----------
def norm_cdf(z, mu=0.0, sigma=1.0):
    if sigma <= 0:
        raise ValueError('sigma must be positive')
    return 0.5 * math.erfc(-(z - mu) / (sigma * math.sqrt(2.0)))


def norm_sf(z, mu=0.0, sigma=1.0):
    if sigma <= 0:
        raise ValueError('sigma must be positive')
    return 0.5 * math.erfc((z - mu) / (sigma * math.sqrt(2.0)))


def norm_ppf(p, mu=0.0, sigma=1.0):
    _check_p(p)
    return mu + sigma * _bisect(norm_cdf, p, -40.0, 40.0)


# ---------- incomplete beta and gamma ----------
def _betacf(a, b, x):
    tiny = 1e-300
    qab, qap, qam = a + b, a + 1.0, a - 1.0
    c, d = 1.0, 1.0 - qab * x / qap
    if abs(d) < tiny:
        d = tiny
    d = 1.0 / d
    h = d
    for m in range(1, 400):
        m2 = 2 * m
        aa = m * (b - m) * x / ((qam + m2) * (a + m2))
        d = 1.0 + aa * d
        d = tiny if abs(d) < tiny else d
        c = 1.0 + aa / c
        c = tiny if abs(c) < tiny else c
        d = 1.0 / d
        h *= d * c
        aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2))
        d = 1.0 + aa * d
        d = tiny if abs(d) < tiny else d
        c = 1.0 + aa / c
        c = tiny if abs(c) < tiny else c
        d = 1.0 / d
        de = d * c
        h *= de
        if abs(de - 1.0) < 1e-15:
            break
    return h


def _betainc(a, b, x):
    """The regularized incomplete beta function I_x(a, b)."""
    if x <= 0:
        return 0.0
    if x >= 1:
        return 1.0
    lbt = math.lgamma(a + b) - math.lgamma(a) - math.lgamma(b) + a * math.log(x) + b * math.log(1.0 - x)
    bt = math.exp(lbt)
    if x < (a + 1.0) / (a + b + 2.0):
        return bt * _betacf(a, b, x) / a
    return 1.0 - bt * _betacf(b, a, 1.0 - x) / b


def _gammainc_lower(a, x):
    """The regularized lower incomplete gamma function P(a, x)."""
    if x <= 0:
        return 0.0
    gln = math.lgamma(a)
    if x < a + 1.0:
        ap, total, delta = a, 1.0 / a, 1.0 / a
        for _ in range(1000):
            ap += 1.0
            delta *= x / ap
            total += delta
            if abs(delta) < abs(total) * 1e-16:
                break
        return total * math.exp(-x + a * math.log(x) - gln)
    tiny = 1e-300
    b = x + 1.0 - a
    c = 1.0 / tiny
    d = 1.0 / b
    h = d
    for i in range(1, 1000):
        an = -i * (i - a)
        b += 2.0
        d = an * d + b
        d = tiny if abs(d) < tiny else d
        c = b + an / c
        c = tiny if abs(c) < tiny else c
        d = 1.0 / d
        de = d * c
        h *= de
        if abs(de - 1.0) < 1e-16:
            break
    return 1.0 - math.exp(-x + a * math.log(x) - gln) * h


# ---------- t ----------
def _df_ok(df, name='df'):
    if df <= 0:
        raise ValueError(name + ' must be positive')


def t_cdf(t, df):
    _df_ok(df)
    tail = 0.5 * _betainc(df / 2.0, 0.5, df / (df + t * t))
    return 1.0 - tail if t > 0 else tail


def t_sf(t, df):
    _df_ok(df)
    tail = 0.5 * _betainc(df / 2.0, 0.5, df / (df + t * t))
    return tail if t > 0 else 1.0 - tail


def t_ppf(p, df):
    _check_p(p)
    _df_ok(df)
    return _bisect(lambda x: t_cdf(x, df), p, -1e6, 1e6, iters=300)


# ---------- chi-square ----------
def chi2_cdf(x, df):
    _df_ok(df)
    return 0.0 if x <= 0 else _gammainc_lower(df / 2.0, x / 2.0)


def chi2_sf(x, df):
    return 1.0 - chi2_cdf(x, df)


def chi2_ppf(p, df):
    _check_p(p)
    _df_ok(df)
    return _bisect(lambda x: chi2_cdf(x, df), p, 0.0, 1e5, iters=300)


# ---------- F ----------
def f_cdf(x, df1, df2):
    _df_ok(df1, 'df1')
    _df_ok(df2, 'df2')
    return 0.0 if x <= 0 else _betainc(df1 / 2.0, df2 / 2.0, df1 * x / (df1 * x + df2))


def f_sf(x, df1, df2):
    _df_ok(df1, 'df1')
    _df_ok(df2, 'df2')
    return 1.0 if x <= 0 else _betainc(df2 / 2.0, df1 / 2.0, df2 / (df2 + df1 * x))


def f_ppf(p, df1, df2):
    _check_p(p)
    return _bisect(lambda x: f_cdf(x, df1, df2), p, 0.0, 1e6, iters=300)


# ---------- binomial ----------
def binom_pmf(k, n, p):
    if not (0 <= p <= 1):
        raise ValueError('p must be between 0 and 1')
    if k < 0 or k > n:
        return 0.0
    return math.comb(n, k) * p ** k * (1 - p) ** (n - k)


def binom_cdf(k, n, p):
    return sum(binom_pmf(i, n, p) for i in range(0, int(math.floor(k)) + 1))


# ---------- linear algebra ----------
def transpose(A):
    return [list(r) for r in zip(*A)]


def matmul(A, B):
    Bt = transpose(B)
    if len(A[0]) != len(B):
        raise ValueError('matmul: the number of columns of A must equal the number of rows of B')
    return [[sum(a * b for a, b in zip(row, col)) for col in Bt] for row in A]


def solve(A, b):
    """Solve A x = b for a square matrix A (Gaussian elimination with partial pivoting). b is a list."""
    n = len(A)
    M = [list(map(float, A[i])) + [float(b[i])] for i in range(n)]
    for col in range(n):
        piv = max(range(col, n), key=lambda r: abs(M[r][col]))
        if abs(M[piv][col]) < 1e-12:
            raise ValueError('solve: the matrix is singular (or nearly so)')
        M[col], M[piv] = M[piv], M[col]
        for r in range(col + 1, n):
            f = M[r][col] / M[col][col]
            for c in range(col, n + 1):
                M[r][c] -= f * M[col][c]
    x = [0.0] * n
    for r in range(n - 1, -1, -1):
        x[r] = (M[r][n] - sum(M[r][c] * x[c] for c in range(r + 1, n))) / M[r][r]
    return x


def inv(A):
    n = len(A)
    cols = [solve(A, [1.0 if i == j else 0.0 for i in range(n)]) for j in range(n)]
    return transpose(cols)


def lstsq(X, y):
    """Least-squares coefficients b minimizing |y - X b|. X is a list of rows (include a column of 1s for an intercept)."""
    Xt = transpose(X)
    XtX = matmul(Xt, X)
    Xty = [sum(a * b for a, b in zip(col, y)) for col in Xt]
    return solve(XtX, Xty)


def eig_sym(A, tol=1e-12, max_sweeps=100):
    """Eigenvalues and eigenvectors of a symmetric matrix (Jacobi method).
    Returns (values, vectors): values in decreasing order, vectors[i] the unit eigenvector for values[i]."""
    n = len(A)
    a = [list(map(float, r)) for r in A]
    for i in range(n):
        for j in range(i + 1, n):
            if abs(a[i][j] - a[j][i]) > 1e-9 * (1 + abs(a[i][j])):
                raise ValueError('eig_sym: the matrix must be symmetric')
    v = [[1.0 if i == j else 0.0 for j in range(n)] for i in range(n)]
    for _ in range(max_sweeps):
        off = sum(a[i][j] ** 2 for i in range(n) for j in range(n) if i != j)
        if off < tol:
            break
        for p in range(n):
            for q in range(p + 1, n):
                if abs(a[p][q]) < 1e-300:
                    continue
                theta = (a[q][q] - a[p][p]) / (2 * a[p][q])
                t = (1.0 if theta >= 0 else -1.0) / (abs(theta) + math.sqrt(theta * theta + 1))
                c = 1 / math.sqrt(t * t + 1)
                s = t * c
                for k in range(n):
                    akp, akq = a[k][p], a[k][q]
                    a[k][p] = c * akp - s * akq
                    a[k][q] = s * akp + c * akq
                for k in range(n):
                    apk, aqk = a[p][k], a[q][k]
                    a[p][k] = c * apk - s * aqk
                    a[q][k] = s * apk + c * aqk
                for k in range(n):
                    vkp, vkq = v[k][p], v[k][q]
                    v[k][p] = c * vkp - s * vkq
                    v[k][q] = s * vkp + c * vkq
    vals = [a[i][i] for i in range(n)]
    order = sorted(range(n), key=lambda i: -vals[i])
    vecs = []
    for i in order:
        vec = [v[k][i] for k in range(n)]
        j = max(range(n), key=lambda k: abs(vec[k]))
        if vec[j] < 0:
            vec = [-x for x in vec]
        vecs.append(vec)
    return [vals[i] for i in order], vecs
'''


def _install_psystats():
    if 'psystats' in sys.modules:
        return
    m = types.ModuleType('psystats')
    m.__file__ = 'psystats.py'
    exec(compile(PSYSTATS_SRC, 'psystats.py', 'exec'), m.__dict__)
    sys.modules['psystats'] = m


_install_psystats()


class OutputLimit(Exception):
    pass


class _AsMain:
    """While the learner's code runs, its namespace is the module __main__ (so unittest.main(), pickle and
    typing.get_type_hints find it) and sys.argv is a plain script's."""

    def __init__(self, mod):
        self.mod = mod
        self.saved = None

    def __enter__(self):
        self.saved = (sys.modules.get('__main__'), getattr(sys, 'argv', None))
        sys.modules['__main__'] = self.mod
        sys.argv = ['main.py']
        return self

    def __exit__(self, *exc):
        main, argv = self.saved
        if main is not None:
            sys.modules['__main__'] = main
        else:
            sys.modules.pop('__main__', None)
        if argv is not None:
            sys.argv = argv
        return False


class _Out:
    def __init__(self):
        self.parts = []
        self.size = 0

    def write(self, s):
        s = str(s)
        self.size += len(s)
        if self.size > OUT_LIMIT:
            raise OutputLimit('Your program printed more than %d characters, so it was stopped.' % OUT_LIMIT)
        self.parts.append(s)
        return len(s)

    def flush(self):
        pass

    def text(self):
        return ''.join(self.parts)


class _MemFile:
    """A text file kept in memory. Files opened for writing save their text when closed."""

    def __init__(self, files, name, mode, initial=''):
        self._files, self.name, self.mode = files, name, mode
        self._buf = initial
        self._pos = len(initial) if 'a' in mode else 0
        self.closed = False
        self._writable = any(c in mode for c in 'wax+')
        self._readable = 'r' in mode or '+' in mode

    def _check(self, reading):
        if self.closed:
            raise ValueError('I/O operation on closed file.')
        if reading and not self._readable:
            raise io.UnsupportedOperation('not readable')
        if not reading and not self._writable:
            raise io.UnsupportedOperation('not writable')

    def read(self, size=-1):
        self._check(True)
        end = len(self._buf) if size is None or size < 0 else min(len(self._buf), self._pos + size)
        out = self._buf[self._pos:end]
        self._pos = end
        return out

    def readline(self, size=-1):
        self._check(True)
        nl = self._buf.find('\n', self._pos)
        end = len(self._buf) if nl < 0 else nl + 1
        if size is not None and size >= 0:
            end = min(end, self._pos + size)
        out = self._buf[self._pos:end]
        self._pos = end
        return out

    def readlines(self, hint=-1):
        lines = []
        while True:
            line = self.readline()
            if not line:
                return lines
            lines.append(line)

    def __iter__(self):
        return self

    def __next__(self):
        line = self.readline()
        if not line:
            raise StopIteration
        return line

    def write(self, s):
        self._check(False)
        if not isinstance(s, str):
            raise TypeError('write() argument must be str, not %s' % type(s).__name__)
        if 'a' in self.mode:
            self._pos = len(self._buf)
        self._buf = self._buf[:self._pos] + s + self._buf[self._pos + len(s):]
        self._pos += len(s)
        return len(s)

    def writelines(self, lines):
        for line in lines:
            self.write(line)

    def seek(self, pos, whence=0):
        self._pos = max(0, pos if whence == 0 else (self._pos + pos if whence == 1 else len(self._buf) + pos))
        return self._pos

    def tell(self):
        return self._pos

    def flush(self):
        pass

    def close(self):
        if not self.closed and self._writable:
            self._files[self.name] = self._buf
        self.closed = True

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        self.close()
        return False


def _make_env(files, stdin_lines, out, mark):
    """Names provided to the learner's code and to the tests."""
    feed = list(stdin_lines)

    def input(prompt=''):
        if prompt:
            sys.stdout.write(str(prompt))
        if not feed:
            raise EOFError('EOF when reading a line (this exercise gives no more input)')
        return feed.pop(0)

    def open(file, mode='r', *args, **kwargs):
        name = str(file)
        if 'b' in mode:
            raise ValueError('binary files are not available here; use text mode')
        if 'r' in mode and '+' not in mode:
            if name not in files:
                raise FileNotFoundError("[Errno 2] No such file or directory: %r" % name)
            return _MemFile(files, name, mode, files[name])
        if 'x' in mode and name in files:
            raise FileExistsError("[Errno 17] File exists: %r" % name)
        start = files.get(name, '') if ('a' in mode or 'r' in mode) else ''
        if 'w' in mode or 'x' in mode:
            files[name] = ''
        elif name not in files and 'r' in mode:
            raise FileNotFoundError("[Errno 2] No such file or directory: %r" % name)
        return _MemFile(files, name, mode, start)

    def write_file(name, text):
        files[str(name)] = str(text)

    def read_file(name):
        return files[str(name)]

    def output():
        """Text printed since the tests began, or since the last call to output()."""
        t = out.text()
        got = t[mark[0]:]
        mark[0] = len(t)
        return got

    def raises(exc_type, func, *args, **kwargs):
        """True when func(*args, **kwargs) raises exc_type (or a subclass of it)."""
        try:
            func(*args, **kwargs)
        except exc_type:
            return True
        except BaseException:
            return False
        return False

    def help(obj=None):
        if obj is None:
            print('Type help(name) to see the documentation of a function, class or module.')
            return
        name = getattr(obj, '__name__', type(obj).__name__)
        doc = getattr(obj, '__doc__', None)
        print('Help on %s:\n' % name)
        print('    ' + (doc.strip().replace('\n', '\n    ') if doc else '(no documentation)'))

    return {'input': input, 'open': open, 'help': help, 'write_file': write_file, 'read_file': read_file, 'output': output,
            'raises': raises}


def _lines(src):
    return src.split('\n')


def _clean_name(e):
    name = type(e).__name__
    msg = str(e) if not isinstance(e, type) else ''
    if name == 'JavascriptError' and ('call stack' in msg or 'too much recursion' in msg):
        return 'RecursionError', 'maximum recursion depth exceeded'
    if name == 'ModuleNotFoundError' and msg and not msg.startswith('No module'):
        msg = 'No module named %r' % msg
    return name, msg


def _is_stack_overflow(e):
    name, _ = _clean_name(e)
    return name == 'RecursionError'


def format_exc(e, sources):
    """A traceback like CPython's, showing only frames from the learner's code and the tests."""
    if isinstance(e, OutputLimit):
        return str(e) + '\n'
    if isinstance(e, SyntaxError):
        out = []
        fn = e.filename or YOUR_CODE
        if e.lineno:
            out.append('  File "%s", line %s\n' % (fn, e.lineno))
            text = e.text
            if text is None and fn in sources and 1 <= e.lineno <= len(sources[fn]):
                text = sources[fn][e.lineno - 1]
            if text:
                text = text.rstrip('\n')
                stripped = text.lstrip()
                out.append('    ' + stripped + '\n')
                if e.offset and e.offset > 0:
                    col = e.offset - 1 - (len(text) - len(stripped))
                    width = 1
                    if getattr(e, 'end_offset', None) and getattr(e, 'end_lineno', None) == e.lineno and e.end_offset > e.offset:
                        width = e.end_offset - e.offset
                    if 0 <= col <= len(stripped):
                        out.append('    ' + ' ' * col + '^' * max(1, min(width, len(stripped) - col + 1)) + '\n')
        out.append('%s: %s\n' % (type(e).__name__, e.msg))
        return ''.join(out)
    frames = []
    tb = getattr(e, '__traceback__', None)
    while tb is not None:
        co = tb.tb_frame.f_code
        if co.co_filename in sources:
            frames.append((co.co_filename, tb.tb_lineno, co.co_name))
        tb = tb.tb_next
    out = []
    if frames:
        out.append('Traceback (most recent call last):\n')
        last, count = None, 0

        def flush_repeats():
            if count > 3:
                out.append('  [Previous line repeated %d more time%s]\n' % (count - 3, '' if count - 3 == 1 else 's'))

        for f in frames:
            if f == last:
                count += 1
                if count > 3:
                    continue
            else:
                flush_repeats()
                last, count = f, 1
            fn, ln, name = f
            out.append('  File "%s", line %s, in %s\n' % (fn, ln, name))
            src = sources[fn]
            if 1 <= ln <= len(src) and src[ln - 1].strip():
                out.append('    ' + src[ln - 1].strip() + '\n')
        flush_repeats()
    name, msg = _clean_name(e)
    out.append(name + (': ' + msg if msg else '') + '\n')
    if IN_BROWSER and name == 'ModuleNotFoundError':
        out.append('(The Python on this site runs in your browser. It has most of the standard library, '
                   'but some modules, such as sqlite3, threading and third-party packages, are not available here.)\n')
    return ''.join(out)


def _norm_out(s):
    s = (s or '').replace('\r\n', '\n').replace('\r', '\n')
    return '\n'.join(line.rstrip() for line in s.split('\n')).rstrip('\n')


def _compare_stdout(got, want):
    g, w = _norm_out(got), _norm_out(want)
    if g == w:
        return True, ''
    gl, wl = g.split('\n') if g else [], w.split('\n') if w else []
    for i in range(min(len(gl), len(wl))):
        if gl[i] != wl[i]:
            return False, 'Line %d of the output should be %r, but your program printed %r.' % (i + 1, wl[i], gl[i])
    if len(gl) < len(wl):
        return False, 'Your program printed %d line%s; %d %s expected. The next expected line is %r.' % (
            len(gl), '' if len(gl) == 1 else 's', len(wl), 'was' if len(wl) == 1 else 'were', wl[len(gl)])
    return False, 'Your program printed %d line%s, but only %d %s expected. The first extra line is %r.' % (
        len(gl), '' if len(gl) == 1 else 's', len(wl), 'was' if len(wl) == 1 else 'were', gl[len(wl)])


def _short(v, n=200):
    try:
        r = repr(v)
    except Exception:
        r = '<unprintable value>'
    return r if len(r) <= n else r[:n] + '…'


def _test_chunks(tests):
    """Split the tests into top-level statements: (first_line, last_line, node or None)."""
    import ast
    tree = ast.parse(tests, TESTS)
    groups = []
    for node in tree.body:
        a, b = node.lineno, getattr(node, 'end_lineno', None) or node.lineno
        if getattr(node, 'decorator_list', None):
            a = min([a] + [d.lineno for d in node.decorator_list])
        if groups and a <= groups[-1][1]:
            groups[-1][1] = max(groups[-1][1], b)
            groups[-1][2] = None  # several statements share a line: run them together
        else:
            groups.append([a, b, node])
    return groups


def _run_chunk(text, first, ns):
    code = compile('\n' * (first - 1) + text, TESTS, 'exec')
    exec(code, ns)


def _eval_part(tests, node, ns):
    import ast
    seg = ast.get_source_segment(tests, node)
    if seg is None:
        seg = ast.unparse(node)
    _run_chunk('__t_value__ = (' + seg + '\n)', node.lineno, ns)
    return ns.pop('__t_value__')


def _assert_test(tests, src_text, node, ns, sources):
    """Run one assert statement; on failure explain it. Returns (ok, msg)."""
    import ast
    t = node.test
    msg_node = node.msg
    if isinstance(t, ast.Compare) and len(t.ops) == 1 and isinstance(t.ops[0], (ast.Eq, ast.Is)):
        got = _eval_part(tests, t.left, ns)
        want = _eval_part(tests, t.comparators[0], ns)
        ok = (got is want) if isinstance(t.ops[0], ast.Is) else (got == want)
        if ok:
            return True, ''
        left = ast.get_source_segment(tests, t.left) or ast.unparse(t.left)
        extra = ''
        if msg_node is not None:
            extra = ' ' + str(_eval_part(tests, msg_node, ns))
        return False, '%s gave %s, but %s was expected.%s' % (left.strip(), _short(got), _short(want), extra)
    try:
        _run_chunk(src_text, node.lineno, ns)
        return True, ''
    except AssertionError as e:
        m = str(e)
        return False, (m if m else 'This test failed: ' + src_text.strip().split('\n')[0])


def run(src, stdin=None, files=None):
    """Run a whole program. Returns output and any error."""
    out = _Out()
    files = dict(files or {})
    sources = {YOUR_CODE: _lines(src)}
    main = types.ModuleType('__main__')
    ns = main.__dict__
    ns.update(_make_env(files, _lines(stdin) if stdin else [], out, [0]))
    res = {'result': 'ok', 'out': '', 'tb': '', 'restart': False}
    saved = (sys.stdout, sys.stderr)
    sys.stdout = sys.stderr = out
    try:
        sys.setrecursionlimit(RECURSION_LIMIT)
        with _AsMain(main):
            exec(compile(src, YOUR_CODE, 'exec'), ns)
    except SystemExit:
        pass
    except BaseException as e:
        res['result'] = 'error'
        res['tb'] = format_exc(e, sources)
        res['restart'] = _is_stack_overflow(e)
    finally:
        sys.stdout, sys.stderr = saved
    res['out'] = out.text()
    return res


def _extra_case(src, stdin, expect, files):
    """Run the whole program again on another input; returns (ok, msg)."""
    out = _Out()
    sources = {YOUR_CODE: _lines(src)}
    main = types.ModuleType('__main__')
    ns = main.__dict__
    ns.update(_make_env(dict(files or {}), _lines(stdin) if stdin else [], out, [0]))
    saved = (sys.stdout, sys.stderr)
    sys.stdout = sys.stderr = out
    try:
        sys.setrecursionlimit(RECURSION_LIMIT)
        with _AsMain(main):
            exec(compile(src, YOUR_CODE, 'exec'), ns)
    except SystemExit:
        pass
    except BaseException as e:
        sys.stdout, sys.stderr = saved
        return False, 'Your program raised an error on this input:\n' + format_exc(e, sources).rstrip('\n'), _is_stack_overflow(e)
    finally:
        sys.stdout, sys.stderr = saved
    ok, msg = _compare_stdout(out.text(), expect)
    return ok, msg, False


def check(src, tests='', expect=None, stdin=None, files=None, cases=None):
    """Run the learner's code, then the tests in the same namespace; then any further input/output cases."""
    out = _Out()
    files = dict(files or {})
    sources = {YOUR_CODE: _lines(src), TESTS: _lines(tests or '')}
    mark = [0]
    main = types.ModuleType('__main__')
    ns = main.__dict__
    ns.update(_make_env(files, _lines(stdin) if stdin else [], out, mark))
    res = {'result': 'pass', 'out': '', 'tb': '', 'tests': [], 'passed': 0, 'total': 0,
           'stdout_ok': None, 'stdout_msg': '', 'restart': False}
    saved = (sys.stdout, sys.stderr)
    sys.stdout = sys.stderr = out
    as_main = _AsMain(main).__enter__()
    try:
        try:
            sys.setrecursionlimit(RECURSION_LIMIT)
            exec(compile(src, YOUR_CODE, 'exec'), ns)
        except SystemExit:
            pass
        except BaseException as e:
            res['result'] = 'error'
            res['tb'] = format_exc(e, sources)
            res['restart'] = _is_stack_overflow(e)
            return res
        res['out'] = out.text()
        mark[0] = len(res['out'])
        if expect is not None:
            ok, msg = _compare_stdout(res['out'], expect)
            res['stdout_ok'], res['stdout_msg'] = ok, msg
            if not ok:
                res['result'] = 'fail'
            if cases:
                res['cases'] = [{'stdin': stdin or '', 'ok': ok, 'msg': msg}]
        if tests and tests.strip():
            import ast
            tl = _lines(tests)
            for first, last, node in _test_chunks(tests):
                text = '\n'.join(tl[first - 1:last])
                is_test = isinstance(node, ast.Assert)
                entry = {'line': first, 'src': text.strip(), 'ok': True, 'msg': ''}
                try:
                    sys.setrecursionlimit(RECURSION_LIMIT)
                    if is_test:
                        ok, msg = _assert_test(tests, text, node, ns, sources)
                        entry['ok'], entry['msg'] = ok, msg
                    else:
                        _run_chunk(text, first, ns)
                except SystemExit:
                    entry['ok'] = False
                    entry['msg'] = 'Your code called exit() while being tested.'
                except BaseException as e:
                    entry['ok'] = False
                    entry['msg'] = format_exc(e, sources).rstrip('\n')
                    if _is_stack_overflow(e):
                        res['restart'] = True
                if is_test:
                    res['total'] += 1
                    if entry['ok']:
                        res['passed'] += 1
                    res['tests'].append(entry)
                elif not entry['ok']:
                    entry['setup'] = True
                    res['tests'].append(entry)
                    res['result'] = 'error'
                    res['tb'] = entry['msg'] + '\n'
                    break
                if res['restart']:
                    break
            if res['result'] == 'pass' and res['passed'] < res['total']:
                res['result'] = 'fail'
    finally:
        as_main.__exit__()
        sys.stdout, sys.stderr = saved
    for c in (cases or [])[1:]:
        if res['restart']:
            break
        ok, msg, restart = _extra_case(src, c.get('stdin'), c.get('stdout') or '', files)
        res.setdefault('cases', []).append({'stdin': c.get('stdin') or '', 'ok': ok, 'msg': msg})
        res['restart'] = res['restart'] or restart
        if not ok:
            res['stdout_ok'] = False
            if not res['stdout_msg']:
                res['stdout_msg'] = msg
            if res['result'] == 'pass':
                res['result'] = 'fail'
    return res


def handle(request_json):
    req = json.loads(request_json)
    try:
        if req.get('mode') == 'check':
            res = check(req.get('src', ''), req.get('tests', ''), req.get('expect'), req.get('stdin'), req.get('files'), req.get('cases'))
        else:
            res = run(req.get('src', ''), req.get('stdin'), req.get('files'))
    except BaseException as e:  # a failure inside the harness itself
        res = {'result': 'error', 'out': '', 'tb': 'Internal error in the code runner: %s: %s\n' % (type(e).__name__, e), 'restart': True, 'internal': True}
    # Brython's ensure_ascii escaping breaks characters outside the BMP (emoji), so the browser keeps them as they are
    return json.dumps(res, ensure_ascii=not IN_BROWSER)


if __name__ == '__main__':
    data = sys.stdin.read()
    real = sys.stdout
    result = handle(data)
    real.write(result)
    real.flush()
