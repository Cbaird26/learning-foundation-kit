"""Actuarial Science Learning Foundation: runs a learner's Python code and checks it against tests (with the psystats, phstats and actuarial helper modules).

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


# ---------- phstats: epidemiology and biostatistics helpers built on psystats (pure Python) ----------
PHSTATS_SRC = r'''"""phstats: biostatistics and epidemiology helpers for public health in the page.

Pure Python (the math module and psystats), so it runs in the browser as well as on a desktop. It contains everything
in psystats (distributions and small linear algebra), plus:

    poisson_pmf(k, mu)      poisson_cdf(k, mu)      poisson_sf(k, mu)       (cdf = P(X <= k), sf = P(X > k))
    poisson_ci(k, conf=0.95)                 exact (Garwood) interval for the mean of a Poisson count k
    binom_ci(x, n, conf=0.95, method='wilson')   interval for a proportion x/n: 'wilson' or 'exact' (Clopper-Pearson)
    glm_fit(X, y, family='binomial', offset=None, n=None, max_iter=50)
        maximum likelihood for a generalized linear model by iteratively reweighted least squares.
        family: 'gaussian' (identity link), 'binomial' (logit link) or 'poisson' (log link). X is a list of rows
        (include a column of 1s for an intercept); for 'binomial', y holds successes out of n trials (n defaults to 1
        for every row); for 'poisson', offset is a list of log person-times (or None).
        Returns a dict: coef, se, cov, deviance, loglik, fitted, iterations, converged, df_resid.
    km(times, events)
        Kaplan-Meier estimate: a list of (time, at_risk, events, survival, se) at each distinct event time,
        with Greenwood's standard error; events[i] is 1 for an event and 0 for a censored time.
    cox_fit(times, events, X, max_iter=50)
        Cox proportional hazards model by Newton-Raphson on the partial likelihood (Breslow's method for ties).
        X is a list of rows of covariates (no column of 1s). Returns a dict: coef, se, cov, loglik, loglik_null,
        iterations, converged.
    ode_rk4(deriv, y0, times, substeps=1)
        solves dy/dt = deriv(t, y) with the classical Runge-Kutta method; y is a list of numbers and deriv returns a
        list of the same length. Returns the list of states at each of the times (the first state is y0).
"""
import math
from psystats import *
from psystats import __all__ as _ps_all

__all__ = list(_ps_all) + ['poisson_pmf', 'poisson_cdf', 'poisson_sf', 'poisson_ci', 'binom_ci', 'glm_fit', 'km',
                           'cox_fit', 'ode_rk4']


def poisson_pmf(k, mu):
    """P(X = k) for a Poisson count with mean mu."""
    if k < 0 or int(k) != k:
        return 0.0
    k = int(k)
    if mu < 0:
        raise ValueError('poisson_pmf: mu must be >= 0')
    if mu == 0:
        return 1.0 if k == 0 else 0.0
    return math.exp(-mu + k * math.log(mu) - math.lgamma(k + 1))


def poisson_cdf(k, mu):
    """P(X <= k) for a Poisson count with mean mu."""
    if k < 0:
        return 0.0
    k = int(math.floor(k))
    if mu == 0:
        return 1.0
    if k <= 1000:
        return min(1.0, math.fsum(poisson_pmf(i, mu) for i in range(k + 1)))
    return chi2_sf(2 * mu, 2 * (k + 1))


def poisson_sf(k, mu):
    """P(X > k) for a Poisson count with mean mu."""
    if k < 0:
        return 1.0
    k = int(math.floor(k))
    if mu == 0:
        return 0.0
    if k <= 1000:
        c = poisson_cdf(k, mu)
        return 1.0 - c if c < 0.5 else chi2_cdf(2 * mu, 2 * (k + 1))
    return chi2_cdf(2 * mu, 2 * (k + 1))


def poisson_ci(k, conf=0.95):
    """Exact (Garwood) confidence interval for the mean of a Poisson count k: (lower, upper)."""
    if k < 0 or int(k) != k:
        raise ValueError('poisson_ci: k must be a whole number >= 0')
    a = 1 - conf
    lower = 0.0 if k == 0 else chi2_ppf(a / 2, 2 * k) / 2
    upper = chi2_ppf(1 - a / 2, 2 * k + 2) / 2
    return (lower, upper)


def binom_ci(x, n, conf=0.95, method='wilson'):
    """Confidence interval for a proportion x/n: method 'wilson' (score) or 'exact' (Clopper-Pearson)."""
    if not (0 <= x <= n) or n <= 0:
        raise ValueError('binom_ci: need 0 <= x <= n and n > 0')
    a = 1 - conf
    if method == 'wilson':
        z = norm_ppf(1 - a / 2)
        phat = x / n
        den = 1 + z * z / n
        center = (phat + z * z / (2 * n)) / den
        half = z * math.sqrt(phat * (1 - phat) / n + z * z / (4 * n * n)) / den
        return (max(0.0, center - half), min(1.0, center + half))
    if method == 'exact':
        if x == 0:
            lower = 0.0
        else:
            f = f_ppf(1 - a / 2, 2 * (n - x + 1), 2 * x)
            lower = x / (x + (n - x + 1) * f)
        if x == n:
            upper = 1.0
        else:
            f = f_ppf(1 - a / 2, 2 * (x + 1), 2 * (n - x))
            upper = (x + 1) * f / (n - x + (x + 1) * f)
        return (lower, upper)
    raise ValueError("binom_ci: method must be 'wilson' or 'exact'")


def _wls(X, z, w):
    """Weighted least squares: solve (X'WX) b = X'Wz; returns (b, inverse of X'WX)."""
    p = len(X[0])
    XtWX = [[math.fsum(X[i][a] * w[i] * X[i][b] for i in range(len(X))) for b in range(p)] for a in range(p)]
    XtWz = [math.fsum(X[i][a] * w[i] * z[i] for i in range(len(X))) for a in range(p)]
    return solve(XtWX, XtWz), inv(XtWX)


def _xlogy(x, y):
    return 0.0 if x == 0 else x * math.log(y)


def glm_fit(X, y, family='binomial', offset=None, n=None, max_iter=50):
    """Fit a generalized linear model by iteratively reweighted least squares (see the module help)."""
    N = len(X)
    if N == 0 or len(y) != N:
        raise ValueError('glm_fit: X and y must have the same, nonzero number of rows')
    p = len(X[0])
    if any(len(r) != p for r in X):
        raise ValueError('glm_fit: every row of X must have the same length')
    if N <= p:
        raise ValueError('glm_fit: need more rows than columns')
    X = [[float(v) for v in r] for r in X]
    y = [float(v) for v in y]
    off = [0.0] * N if offset is None else [float(v) for v in offset]
    if family == 'gaussian':
        b, XtXi = _wls(X, y, [1.0] * N)
        fitted = [math.fsum(X[i][j] * b[j] for j in range(p)) for i in range(N)]
        rss = math.fsum((y[i] - fitted[i]) ** 2 for i in range(N))
        s2 = rss / (N - p)
        cov = [[s2 * v for v in row] for row in XtXi]
        ll = -N / 2 * (math.log(2 * math.pi * rss / N) + 1)
        return {'coef': b, 'se': [math.sqrt(cov[j][j]) for j in range(p)], 'cov': cov, 'deviance': rss, 'loglik': ll,
                'fitted': fitted, 'iterations': 1, 'converged': True, 'df_resid': N - p}
    if family == 'binomial':
        m = [1.0] * N if n is None else [float(v) for v in n]
        if any(not (0 <= y[i] <= m[i]) for i in range(N)):
            raise ValueError('glm_fit: binomial y must lie between 0 and its number of trials')
        mu = [(y[i] + 0.5) / (m[i] + 1) * m[i] for i in range(N)]
        eta = [math.log((mu[i] / m[i]) / (1 - mu[i] / m[i])) for i in range(N)]
    elif family == 'poisson':
        if any(v < 0 for v in y):
            raise ValueError('glm_fit: poisson y must be >= 0')
        mu = [v + 0.1 for v in y]
        eta = [math.log(mu[i]) - off[i] for i in range(N)]
    else:
        raise ValueError("glm_fit: family must be 'gaussian', 'binomial' or 'poisson'")

    def deviance(mu):
        if family == 'binomial':
            return 2 * math.fsum(_xlogy(y[i], y[i] / mu[i]) + _xlogy(m[i] - y[i], (m[i] - y[i]) / (m[i] - mu[i])) for i in range(N))
        return 2 * math.fsum(_xlogy(y[i], y[i] / mu[i]) - (y[i] - mu[i]) for i in range(N))

    dev = deviance(mu)
    b, covu, converged, it = None, None, False, 0
    for it in range(1, max_iter + 1):
        if family == 'binomial':
            pr = [mu[i] / m[i] for i in range(N)]
            w = [m[i] * pr[i] * (1 - pr[i]) for i in range(N)]
            z = [eta[i] + (y[i] - mu[i]) / w[i] for i in range(N)]
        else:
            w = mu[:]
            z = [eta[i] + (y[i] - mu[i]) / mu[i] for i in range(N)]
        b, covu = _wls(X, z, w)
        eta = [math.fsum(X[i][j] * b[j] for j in range(p)) for i in range(N)]
        if family == 'binomial':
            mu = []
            for i in range(N):
                e = max(-30.0, min(30.0, eta[i]))
                q = 1 / (1 + math.exp(-e))
                q = min(max(q, 1e-12), 1 - 1e-12)
                mu.append(m[i] * q)
        else:
            mu = [math.exp(min(eta[i] + off[i], 700.0)) for i in range(N)]
        new = deviance(mu)
        if abs(new - dev) / (abs(new) + 0.1) < 1e-10:
            dev = new
            converged = True
            break
        dev = new
    if family == 'binomial':
        ll = math.fsum(math.lgamma(m[i] + 1) - math.lgamma(y[i] + 1) - math.lgamma(m[i] - y[i] + 1)
                       + _xlogy(y[i], mu[i] / m[i]) + _xlogy(m[i] - y[i], 1 - mu[i] / m[i]) for i in range(N))
        w = [mu[i] * (1 - mu[i] / m[i]) for i in range(N)]
    else:
        ll = math.fsum(_xlogy(y[i], mu[i]) - mu[i] - math.lgamma(y[i] + 1) for i in range(N))
        w = mu[:]
    XtWX = [[math.fsum(X[i][a] * w[i] * X[i][c] for i in range(N)) for c in range(p)] for a in range(p)]
    cov = inv(XtWX)
    return {'coef': b, 'se': [math.sqrt(cov[j][j]) for j in range(p)], 'cov': cov, 'deviance': dev, 'loglik': ll,
            'fitted': mu, 'iterations': it, 'converged': converged, 'df_resid': N - p}


def km(times, events):
    """Kaplan-Meier estimate: list of (time, at_risk, events, survival, se) at each distinct event time."""
    if len(times) != len(events):
        raise ValueError('km: times and events must have the same length')
    data = sorted(zip(times, events))
    out = []
    s, gw = 1.0, 0.0
    ts = sorted(set(t for t, e in data if e))
    for t in ts:
        n = sum(1 for u, _ in data if u >= t)
        d = sum(1 for u, e in data if u == t and e)
        s *= 1 - d / n
        if n > d:
            gw += d / (n * (n - d))
            se = s * math.sqrt(gw)
        else:
            se = 0.0
        out.append((t, n, d, s, se))
    return out


def cox_fit(times, events, X, max_iter=50):
    """Cox proportional hazards model (Breslow ties), fitted by Newton-Raphson (see the module help)."""
    N = len(times)
    if N == 0 or len(events) != N or len(X) != N:
        raise ValueError('cox_fit: times, events and X must have the same, nonzero length')
    p = len(X[0])
    X = [[float(v) for v in r] for r in X]
    ets = sorted(set(times[i] for i in range(N) if events[i]))

    def parts(b):
        xb = [math.fsum(X[i][j] * b[j] for j in range(p)) for i in range(N)]
        ll = 0.0
        g = [0.0] * p
        H = [[0.0] * p for _ in range(p)]
        for t in ets:
            R = [i for i in range(N) if times[i] >= t]
            D = [i for i in range(N) if times[i] == t and events[i]]
            d = len(D)
            mx = max(xb[i] for i in R)
            r = [math.exp(xb[i] - mx) for i in R]
            s0 = math.fsum(r)
            s1 = [math.fsum(r[k] * X[i][j] for k, i in enumerate(R)) / s0 for j in range(p)]
            s2 = [[math.fsum(r[k] * X[i][a] * X[i][c] for k, i in enumerate(R)) / s0 for c in range(p)] for a in range(p)]
            ll += math.fsum(xb[i] for i in D) - d * (mx + math.log(s0))
            for j in range(p):
                g[j] += math.fsum(X[i][j] for i in D) - d * s1[j]
            for a in range(p):
                for c in range(p):
                    H[a][c] -= d * (s2[a][c] - s1[a] * s1[c])
        return ll, g, H

    b = [0.0] * p
    ll, g, H = parts(b)
    ll0 = ll
    converged, it = False, 0
    for it in range(1, max_iter + 1):
        step = solve([[-v for v in row] for row in H], g)
        lam = 1.0
        while True:
            nb = [b[j] + lam * step[j] for j in range(p)]
            nll, ng, nH = parts(nb)
            if nll >= ll - 1e-12 or lam < 1e-6:
                break
            lam /= 2
        done = abs(nll - ll) < 1e-10 * (abs(nll) + 1)
        b, ll, g, H = nb, nll, ng, nH
        if done:
            converged = True
            break
    cov = inv([[-v for v in row] for row in H])
    return {'coef': b, 'se': [math.sqrt(cov[j][j]) for j in range(p)], 'cov': cov, 'loglik': ll, 'loglik_null': ll0,
            'iterations': it, 'converged': converged}


def ode_rk4(deriv, y0, times, substeps=1):
    """Solve dy/dt = deriv(t, y) with the classical fourth-order Runge-Kutta method; returns the states at times."""
    y = [float(v) for v in y0]
    out = [y[:]]
    for k in range(len(times) - 1):
        t = float(times[k])
        h = (float(times[k + 1]) - t) / substeps
        for _ in range(substeps):
            k1 = deriv(t, y)
            k2 = deriv(t + h / 2, [y[i] + h / 2 * k1[i] for i in range(len(y))])
            k3 = deriv(t + h / 2, [y[i] + h / 2 * k2[i] for i in range(len(y))])
            k4 = deriv(t + h, [y[i] + h * k3[i] for i in range(len(y))])
            y = [y[i] + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) for i in range(len(y))]
            t += h
        out.append(y[:])
    return out
'''


def _install_phstats():
    if 'phstats' in sys.modules:
        return
    m = types.ModuleType('phstats')
    m.__file__ = 'phstats.py'
    exec(compile(PHSTATS_SRC, 'phstats.py', 'exec'), m.__dict__)
    sys.modules['phstats'] = m


_install_phstats()


# ---------- actuarial: interest, life contingencies, loss models, credibility, reserving, options, learning ----------
ACTUARIAL_SRC = r'''"""actuarial: interest theory, life contingencies, loss models, credibility, reserving, option pricing and
statistical learning helpers for actuarial science in the page.

Pure Python (the math module, psystats and phstats), so it runs in the browser as well as on a desktop. It contains
everything in psystats and phstats (distributions, small linear algebra, glm_fit), plus the functions below.
Interest rates are effective per period unless a name says otherwise, and times are in periods.

Interest
    v(i)  d_from_i(i)  i_from_d(d)  delta_from_i(i)  i_from_delta(delta)
    nominal_i(i, m)  nominal_d(i, m)       i^(m) and d^(m) equivalent to the effective rate i
    i_from_nominal(im, m)  i_from_nominal_d(dm, m)
    annuity_immediate(n, i)  annuity_due(n, i)  accum_immediate(n, i)  accum_due(n, i)
    perpetuity_immediate(i)  perpetuity_due(i)  annuity_continuous(n, i)
    increasing_annuity_immediate(n, i)  decreasing_annuity_immediate(n, i)
    geometric_annuity_immediate(n, i, g)   first payment 1 at time 1, each later one (1 + g) times the one before
    annuity_mthly_immediate(n, i, m)  annuity_mthly_due(n, i, m)   1/m paid m times a year for n years
    pv(cashflows, i, times=None)  fv(cashflows, i, times=None, at=None)   times default to 0, 1, 2, ...
    irr(cashflows, times=None)            the yield rate (a root of the present value), by bisection
    loan_payment(principal, n, i, due=False)  loan_balance(principal, n, i, k)
    amortization_schedule(principal, n, i, payment=None)
        -> list of (k, payment, interest, principal_repaid, balance)
    bond_price(face, coupon_rate, n, j, redemption=None)      coupon_rate and j per coupon period
    bond_schedule(face, coupon_rate, n, j, redemption=None)
        -> list of (k, coupon, interest, amortization, book_value)
    macaulay_duration(cashflows, times, i)  modified_duration(cashflows, times, i)
    convexity(cashflows, times, i)  macaulay_convexity(cashflows, times, i)
    forward_rates(spots)  spot_rates(forwards)  pv_spot(cashflows, spots)   cash flows at times 1, 2, ..., n

Life contingencies (insurance pays at the end of the year of death; annuities are annual unless m is given)
    LifeTable(x0, lx, fractional='udd')   lx[k] is l at age x0 + k; 'udd' or 'cf' (constant force) between ages
        .l(x)  .p(x, t=1)  .q(x, t=1, u=0)  .d(x)  .e(x, n=None)  .e_complete(x, n=None)
        .A(x, i, n=None)          whole life (n=None) or n-year term insurance
        .E(x, n, i)               pure endowment
        .A_endow(x, n, i)         endowment insurance
        .a_due(x, i, n=None)  .a_imm(x, i, n=None)
        .A_deferred(x, u, i, n=None)  .a_due_deferred(x, u, i, n=None)
        .a_due_m(x, m, i, n=None, method='udd')   method 'udd', 'woolhouse2' or 'woolhouse3'
        .A_m(x, m, i, n=None, endowment=False)  .A_bar(x, i, n=None, endowment=False)   under UDD
        .IA(x, i, n=None)          increasing whole life or term insurance (benefit k+1 in year k+1)
    MakehamLaw(A, B, c)  GompertzLaw(B, c)
        .mu(x)  .p(x, t)  .e_complete(x)  .table(x0=20, omega=130, l0=100000.0)
    sult()                     the Standard Ultimate Life Table: Makeham A = 0.00022, B = 0.0000027, c = 1.124, l20 = 100,000
    select_p(law, x, s, t)     t p_[x]+s for the two-year select model mu_[x]+s = 0.9^(2-s) mu_(x+s)
    joint_a_due(tx, ty, x, y, i, n=None)  joint_A(tx, ty, x, y, i, n=None)       independent lives, first death
    last_a_due(tx, ty, x, y, i, n=None)   last_A(tx, ty, x, y, i, n=None)        last survivor

Loss models (parameters as in Loss Models)
    Exponential(theta)  Gamma(alpha, theta)  Pareto(alpha, theta)  Lognormal(mu, sigma)  Weibull(tau, theta)
    Uniform(a, b)
        .pdf(x) .cdf(x) .sf(x) .mean() .moment(k) .variance() .quantile(p) .VaR(p) .TVaR(p)
        .lev(d, k=1)  E[(X ^ d)^k]     .mean_excess(d)
    Poisson(lam)  Binomial(m, q)  NegBinomial(r, beta)  Geometric(beta)  ZeroModified(base, p0)
        .pmf(k) .cdf(k) .mean() .variance() .ab() -> (a, b) .pgf(z)
    expected_payment(sev, deductible=0, max_covered=None, coinsurance=1.0, inflation=0.0, per='loss',
                     franchise=False)
    loss_elimination_ratio(sev, d)
    aggregate_moments(freq, sev)  -> (mean, variance)
    discretize(sev, h, n)         rounding method: probabilities on 0, h, ..., (n-1)h
    panjer(freq, f, kmax)         compound probabilities g[0..kmax] for severity probabilities f on 0, 1, 2, ...
    stop_loss(g, d, h=1.0)        E[(S - d)+] for a discrete distribution g on 0, h, 2h, ...

Credibility and reserving
    lf_full_standard(p=0.90, k=0.05, cv=0.0)   expected claims for full credibility, (y_p / k)^2 (1 + cv^2)
    lf_z(n, n_full)                             partial credibility min(1, sqrt(n / n_full))
    buhlmann_z(n, epv, vhm)                     n / (n + epv / vhm)
    buhlmann_straub(X, m, mu='exposure')        empirical Bayes: dict with mu, v, a, k, z, means, estimates
    chain_ladder(tri, tail=1.0)                 tri: cumulative rows, oldest first, each shorter by one
        -> dict with factors, cdf, latest, ultimate, reserve, total_reserve
    bornhuetter_ferguson(tri, premiums, elr, tail=1.0)   same keys, with BF ultimates and reserves

Options
    black_scholes(S, K, T, r, sigma, q=0.0, kind='call')   black_scholes_delta(...)
    binomial_price(S, K, T, r, u, d, n, kind='call', american=False, q=0.0)

Statistical learning
    ols(X, y)          X with a column of 1s; dict with coef, se, t, p, rss, sigma2, r2, adj_r2, df_resid,
                       fitted, resid, loglik, aic, bic (aic = -2 loglik + 2(p + 1), bic likewise with ln n)
    islr_criteria(rss, n, d, sigma2)   ISLR's Cp (= AIC for least squares) and BIC: dict with cp, aic, bic
    ridge(X, y, lam)  lasso(X, y, lam)  minimize RSS + lam * sum(b^2) or lam * sum(|b|); X without the 1s
                       column; the intercept is not penalized. Return (intercept, coefficients).
    knn_predict(X_train, y_train, X_new, k, kind='regression')     kind 'regression' or 'classification'
    pca(X, scale=True) dict with variances, pve, loadings (one list per component), scores
    kmeans(X, k, seed=0, n_init=5, max_iter=100)   dict with labels, centers, within_ss
    acf(x, lag)        sample autocorrelation r_lag
    ar1_fit(x)         AR(1) y_t = b0 + b1 y_(t-1) + e_t with b1 = r1 and b0 = mean (1 - b1); dict with b0, b1, s2
    gini(counts)  entropy(counts)  classification_error(counts)
"""
import math
import random as _random
import psystats as _ps
from phstats import *
from phstats import __all__ as _ph_all

_INF = float('inf')


def _check_rate(i):
    if i <= -1:
        raise ValueError('an interest rate must be greater than -1')


# ======================================================== interest ========================================================
def v(i):
    _check_rate(i)
    return 1.0 / (1.0 + i)


def d_from_i(i):
    _check_rate(i)
    return i / (1.0 + i)


def i_from_d(d):
    if d >= 1:
        raise ValueError('a discount rate must be less than 1')
    return d / (1.0 - d)


def delta_from_i(i):
    _check_rate(i)
    return math.log1p(i)


def i_from_delta(delta):
    return math.expm1(delta)


def nominal_i(i, m):
    _check_rate(i)
    return m * ((1.0 + i) ** (1.0 / m) - 1.0)


def nominal_d(i, m):
    _check_rate(i)
    return m * (1.0 - (1.0 + i) ** (-1.0 / m))


def i_from_nominal(im, m):
    return (1.0 + im / m) ** m - 1.0


def i_from_nominal_d(dm, m):
    return (1.0 - dm / m) ** (-m) - 1.0


def annuity_immediate(n, i):
    _check_rate(i)
    if i == 0:
        return float(n)
    return (1.0 - (1.0 + i) ** (-n)) / i


def annuity_due(n, i):
    return annuity_immediate(n, i) * (1.0 + i)


def accum_immediate(n, i):
    _check_rate(i)
    if i == 0:
        return float(n)
    return ((1.0 + i) ** n - 1.0) / i


def accum_due(n, i):
    return accum_immediate(n, i) * (1.0 + i)


def perpetuity_immediate(i):
    if i <= 0:
        raise ValueError('a perpetuity needs a positive interest rate')
    return 1.0 / i


def perpetuity_due(i):
    return perpetuity_immediate(i) * (1.0 + i)


def annuity_continuous(n, i):
    _check_rate(i)
    if i == 0:
        return float(n)
    return (1.0 - (1.0 + i) ** (-n)) / math.log1p(i)


def increasing_annuity_immediate(n, i):
    """(Ia) for n periods: payments 1, 2, ..., n at times 1, 2, ..., n."""
    _check_rate(i)
    if i == 0:
        return n * (n + 1) / 2.0
    return (annuity_due(n, i) - n * (1.0 + i) ** (-n)) / i


def decreasing_annuity_immediate(n, i):
    """(Da) for n periods: payments n, n - 1, ..., 1 at times 1, 2, ..., n."""
    _check_rate(i)
    if i == 0:
        return n * (n + 1) / 2.0
    return (n - annuity_immediate(n, i)) / i


def geometric_annuity_immediate(n, i, g):
    """Payments 1, (1+g), (1+g)^2, ... at times 1, 2, ..., n."""
    _check_rate(i)
    if abs(i - g) < 1e-15:
        return n / (1.0 + i)
    return (1.0 - ((1.0 + g) / (1.0 + i)) ** n) / (i - g)


def annuity_mthly_immediate(n, i, m):
    """1/m paid at the end of every 1/m of a period for n periods."""
    if i == 0:
        return float(n)
    return (1.0 - (1.0 + i) ** (-n)) / nominal_i(i, m)


def annuity_mthly_due(n, i, m):
    if i == 0:
        return float(n)
    return (1.0 - (1.0 + i) ** (-n)) / nominal_d(i, m)


def _times(cashflows, times):
    if times is None:
        return list(range(len(cashflows)))
    if len(times) != len(cashflows):
        raise ValueError('cashflows and times must have the same length')
    return list(times)


def pv(cashflows, i, times=None):
    """Present value at time 0 of cash flows at the given times (default 0, 1, 2, ...)."""
    _check_rate(i)
    t = _times(cashflows, times)
    return math.fsum(c * (1.0 + i) ** (-s) for c, s in zip(cashflows, t))


npv = pv


def fv(cashflows, i, times=None, at=None):
    """Accumulated value at time `at` (default: the last time)."""
    t = _times(cashflows, times)
    if at is None:
        at = max(t)
    return pv(cashflows, i, t) * (1.0 + i) ** at


def irr(cashflows, times=None, lo=-0.99, hi=1.0):
    """A yield rate: the i in (lo, hi], widened up to 1000%, where the present value changes sign."""
    t = _times(cashflows, times)
    f = lambda r: pv(cashflows, r, t)
    a, b = lo, hi
    fa, fb = f(a), f(b)
    while fa * fb > 0 and b < 10:
        b = b * 2 + 0.5
        fb = f(b)
    if fa * fb > 0:
        raise ValueError('irr: the present value does not change sign; no yield rate found')
    for _ in range(200):
        c = (a + b) / 2
        fc = f(c)
        if fa * fc <= 0:
            b, fb = c, fc
        else:
            a, fa = c, fc
        if b - a < 1e-14:
            break
    return (a + b) / 2


def loan_payment(principal, n, i, due=False):
    return principal / (annuity_due(n, i) if due else annuity_immediate(n, i))


def loan_balance(principal, n, i, k):
    """Outstanding balance just after the k-th level payment of an n-payment loan (payments in arrears)."""
    return loan_payment(principal, n, i) * annuity_immediate(n - k, i)


def amortization_schedule(principal, n, i, payment=None):
    """Rows (k, payment, interest, principal_repaid, balance) for k = 1..n; level payments unless one is given."""
    pmt = loan_payment(principal, n, i) if payment is None else float(payment)
    rows, bal = [], float(principal)
    for k in range(1, n + 1):
        interest = bal * i
        repaid = pmt - interest
        bal = bal - repaid
        rows.append((k, pmt, interest, repaid, bal))
    return rows


def bond_price(face, coupon_rate, n, j, redemption=None):
    """Price at a yield of j per period of a bond paying face * coupon_rate at the end of each of n periods."""
    c = face if redemption is None else redemption
    return face * coupon_rate * annuity_immediate(n, j) + c * (1.0 + j) ** (-n)


def bond_schedule(face, coupon_rate, n, j, redemption=None):
    """Rows (k, coupon, interest, amortization, book_value); amortization is negative for a discount bond."""
    bv = bond_price(face, coupon_rate, n, j, redemption)
    coupon = face * coupon_rate
    rows = []
    for k in range(1, n + 1):
        interest = bv * j
        amort = coupon - interest
        bv = bv - amort
        rows.append((k, coupon, interest, amort, bv))
    return rows


def _price_parts(cashflows, times, i):
    _check_rate(i)
    if len(times) != len(cashflows):
        raise ValueError('cashflows and times must have the same length')
    p = math.fsum(c * (1.0 + i) ** (-t) for c, t in zip(cashflows, times))
    if p == 0:
        raise ValueError('the present value is zero')
    return p


def macaulay_duration(cashflows, times, i):
    p = _price_parts(cashflows, times, i)
    return math.fsum(t * c * (1.0 + i) ** (-t) for c, t in zip(cashflows, times)) / p


def modified_duration(cashflows, times, i):
    return macaulay_duration(cashflows, times, i) / (1.0 + i)


def convexity(cashflows, times, i):
    """(1/P) d^2P/di^2 = sum t(t+1) c v^(t+2) / P."""
    p = _price_parts(cashflows, times, i)
    return math.fsum(t * (t + 1) * c * (1.0 + i) ** (-t - 2) for c, t in zip(cashflows, times)) / p


def macaulay_convexity(cashflows, times, i):
    """(1/P) d^2P/d(delta)^2 = sum t^2 c v^t / P."""
    p = _price_parts(cashflows, times, i)
    return math.fsum(t * t * c * (1.0 + i) ** (-t) for c, t in zip(cashflows, times)) / p


def forward_rates(spots):
    """One-period forward rates f_1..f_n from annual effective spot rates s_1..s_n."""
    out, prev = [], 1.0
    for t, s in enumerate(spots, 1):
        acc = (1.0 + s) ** t
        out.append(acc / prev - 1.0)
        prev = acc
    return out


def spot_rates(forwards):
    out, acc = [], 1.0
    for t, f in enumerate(forwards, 1):
        acc *= 1.0 + f
        out.append(acc ** (1.0 / t) - 1.0)
    return out


def pv_spot(cashflows, spots):
    """Present value of cash flows at times 1..n discounted with spot rates s_1..s_n."""
    if len(cashflows) > len(spots):
        raise ValueError('need a spot rate for every cash flow')
    return math.fsum(c * (1.0 + s) ** (-t) for t, (c, s) in enumerate(zip(cashflows, spots), 1))


# =================================================== life contingencies ===================================================
class LifeTable:
    """A life table: lx[k] is l at age x0 + k (integer ages); l is 0 beyond the last age."""

    def __init__(self, x0, lx, fractional='udd'):
        if fractional not in ('udd', 'cf'):
            raise ValueError("fractional must be 'udd' or 'cf'")
        self.x0 = int(x0)
        self.lx = [float(v) for v in lx]
        if any(b > a for a, b in zip(self.lx, self.lx[1:])):
            raise ValueError('lx must not increase with age')
        self.fractional = fractional
        self.omega = self.x0 + len(self.lx)

    def __repr__(self):
        return 'LifeTable(ages %d to %d)' % (self.x0, self.omega - 1)

    def _li(self, k):
        k = int(k)
        if k < self.x0:
            raise ValueError('age %s is below the table' % k)
        return self.lx[k - self.x0] if k < self.omega else 0.0

    def l(self, x):
        k = math.floor(x)
        s = x - k
        if s == 0:
            return self._li(k)
        a, b = self._li(k), self._li(k + 1)
        if self.fractional == 'udd' or b == 0:
            return a - s * (a - b)
        return a * (b / a) ** s

    def p(self, x, t=1):
        lx = self.l(x)
        if lx == 0:
            raise ValueError('nobody is alive at age %s in this table' % x)
        return self.l(x + t) / lx

    def q(self, x, t=1, u=0):
        """u|t q_x: the probability of dying between ages x + u and x + u + t."""
        lx = self.l(x)
        return (self.l(x + u) - self.l(x + u + t)) / lx

    def d(self, x):
        return self._li(x) - self._li(x + 1)

    def _n(self, x, n):
        top = self.omega - int(x)
        return top if n is None else min(int(n), top)

    def e(self, x, n=None):
        """Curtate expectation of life (temporary when n is given)."""
        n = self._n(x, n)
        return math.fsum(self.p(x, k) for k in range(1, n + 1))

    def e_complete(self, x, n=None):
        """Complete expectation of life, assuming UDD within each year."""
        nn = self._n(x, n)
        return self.e(x, nn) + (1.0 - self.p(x, nn)) / 2.0

    def E(self, x, n, i):
        return self.p(x, n) * (1.0 + i) ** (-n)

    def A(self, x, i, n=None):
        nn = self._n(x, n)
        vv = 1.0 / (1.0 + i)
        lx = self.l(x)
        return math.fsum(vv ** (k + 1) * (self.l(x + k) - self.l(x + k + 1)) / lx for k in range(nn))

    def A_endow(self, x, n, i):
        return self.A(x, i, n) + self.E(x, n, i)

    def a_due(self, x, i, n=None):
        nn = self._n(x, n)
        vv = 1.0 / (1.0 + i)
        lx = self.l(x)
        return math.fsum(vv ** k * self.l(x + k) / lx for k in range(nn))

    def a_imm(self, x, i, n=None):
        nn = self._n(x, n)
        vv = 1.0 / (1.0 + i)
        lx = self.l(x)
        return math.fsum(vv ** k * self.l(x + k) / lx for k in range(1, nn + 1))

    def A_deferred(self, x, u, i, n=None):
        return self.E(x, u, i) * self.A(x + u, i, n)

    def a_due_deferred(self, x, u, i, n=None):
        return self.E(x, u, i) * self.a_due(x + u, i, n)

    def IA(self, x, i, n=None):
        """Increasing insurance: benefit k + 1 if death occurs in year k + 1."""
        nn = self._n(x, n)
        vv = 1.0 / (1.0 + i)
        lx = self.l(x)
        return math.fsum((k + 1) * vv ** (k + 1) * (self.l(x + k) - self.l(x + k + 1)) / lx for k in range(nn))

    def a_due_m(self, x, m, i, n=None, method='udd'):
        """Annuity-due of 1 a year paid in m installments: UDD, or Woolhouse with 2 or 3 terms."""
        whole = n is None
        a = self.a_due(x, i, n)
        tail = 0.0 if whole else self.E(x, n, i)
        if method == 'udd':
            im, dm, d = nominal_i(i, m), nominal_d(i, m), d_from_i(i)
            alpha = i * d / (im * dm)
            beta = (i - im) / (im * dm)
            return alpha * a - beta * (1.0 - tail)
        if method in ('woolhouse2', 'woolhouse3'):
            out = a - (m - 1) / (2.0 * m) * (1.0 - tail)
            if method == 'woolhouse3':
                dl = math.log1p(i)
                mu_x = self._mu(x)
                corr = dl + mu_x
                if not whole:
                    corr -= self.E(x, n, i) * (dl + self._mu(x + n))
                out -= (m * m - 1) / (12.0 * m * m) * corr
            return out
        raise ValueError("method must be 'udd', 'woolhouse2' or 'woolhouse3'")

    def _mu(self, x):
        """Force of mortality approximated by -(ln p_(x-1) + ln p_x) / 2 (or -ln p_x at the first age)."""
        if x - 1 >= self.x0:
            return -(math.log(self.p(x - 1)) + math.log(self.p(x))) / 2.0
        return -math.log(self.p(x))

    def A_m(self, x, m, i, n=None, endowment=False):
        """Insurance paid at the end of the 1/m-year of death, under UDD."""
        out = i / nominal_i(i, m) * self.A(x, i, n)
        if endowment:
            out += self.E(x, n, i)
        return out

    def A_bar(self, x, i, n=None, endowment=False):
        """Insurance paid at the moment of death, under UDD."""
        out = i / math.log1p(i) * self.A(x, i, n)
        if endowment:
            out += self.E(x, n, i)
        return out


class MakehamLaw:
    """Makeham's law: mu(x) = A + B c^x."""

    def __init__(self, A, B, c):
        if B <= 0 or c <= 1 or A < 0:
            raise ValueError('need A >= 0, B > 0 and c > 1')
        self.A_, self.B, self.c = float(A), float(B), float(c)

    def mu(self, x):
        return self.A_ + self.B * self.c ** x

    def p(self, x, t):
        lc = math.log(self.c)
        return math.exp(-self.A_ * t - self.B * self.c ** x * (self.c ** t - 1.0) / lc)

    def e_complete(self, x, upper=150.0, steps=3000):
        h = (upper - x) / steps
        s = self.p(x, 0) + self.p(x, upper - x)
        for k in range(1, steps):
            s += (4 if k % 2 else 2) * self.p(x, k * h)
        return s * h / 3.0

    def table(self, x0=20, omega=130, l0=100000.0, fractional='udd'):
        return LifeTable(x0, [l0 * self.p(x0, k) for k in range(omega - x0 + 1)], fractional)


class GompertzLaw(MakehamLaw):
    """Gompertz's law: mu(x) = B c^x."""

    def __init__(self, B, c):
        MakehamLaw.__init__(self, 0.0, B, c)


SULT_LAW = MakehamLaw(0.00022, 2.7e-6, 1.124)


def sult():
    """The Standard Ultimate Life Table (Makeham A = 0.00022, B = 0.0000027, c = 1.124; l20 = 100,000)."""
    return SULT_LAW.table(20, 130, 100000.0)


def select_p(law, x, s, t):
    """t p_[x]+s under the two-year select model mu_[x]+r = 0.9^(2-r) mu(x+r) for r < 2 (ultimate after)."""
    if s < 0 or t < 0:
        raise ValueError('s and t must be nonnegative')

    def integral(r0, r1):
        # integral of mu_[x]+r dr from r0 to r1, splitting at the end of the select period
        total = 0.0
        a, b = r0, min(r1, 2.0)
        if b > a:
            lc, l9 = math.log(law.c), math.log(0.9)
            k = 0.9 ** 2
            # 0.81 * 0.9^-r * (A + B c^(x+r))
            total += k * law.A_ * (0.9 ** (-b) - 0.9 ** (-a)) / (-l9)
            g = lc - l9
            total += k * law.B * law.c ** x * (math.exp(g * b) - math.exp(g * a)) / g
        a2 = max(r0, 2.0)
        if r1 > a2:
            total += -math.log(law.p(x + a2, r1 - a2))
        return total

    return math.exp(-integral(s, s + t))


def _pair(tx, ty, x, y, t):
    return tx.p(x, t) * ty.p(y, t)


def joint_a_due(tx, ty, x, y, i, n=None):
    nn = min(tx._n(x, n), ty._n(y, n))
    return math.fsum((1.0 + i) ** (-k) * _pair(tx, ty, x, y, k) for k in range(nn))


def joint_A(tx, ty, x, y, i, n=None):
    """Insurance on the first death of two independent lives (term if n is given)."""
    nn = min(tx._n(x, n), ty._n(y, n))
    return math.fsum((1.0 + i) ** (-k - 1) * (_pair(tx, ty, x, y, k) - _pair(tx, ty, x, y, k + 1)) for k in range(nn))


def last_a_due(tx, ty, x, y, i, n=None):
    return tx.a_due(x, i, n) + ty.a_due(y, i, n) - joint_a_due(tx, ty, x, y, i, n)


def last_A(tx, ty, x, y, i, n=None):
    return tx.A(x, i, n) + ty.A(y, i, n) - joint_A(tx, ty, x, y, i, n)


# ====================================================== loss models ======================================================
def _gamma_p(a, x):
    return 0.0 if x <= 0 else _ps._gammainc_lower(a, x)


class _Severity:
    def sf(self, x):
        return 1.0 - self.cdf(x)

    def variance(self):
        return self.moment(2) - self.mean() ** 2

    def lev(self, d, k=1):
        """E[(X ^ d)^k] by Simpson's rule on k x^(k-1) S(x) (subclasses give exact first moments)."""
        if d == _INF:
            return self.moment(k)
        if d <= 0:
            return 0.0
        steps = 2000
        h = d / steps
        f = lambda x: k * x ** (k - 1) * self.sf(x)
        s = f(0.0) + f(d)
        for j in range(1, steps):
            s += (4 if j % 2 else 2) * f(j * h)
        return s * h / 3.0

    def VaR(self, p):
        return self.quantile(p)

    def TVaR(self, p):
        q = self.quantile(p)
        return q + (self.mean() - self.lev(q)) / (1.0 - p)

    def mean_excess(self, d):
        return (self.mean() - self.lev(d)) / self.sf(d)

    def _bisect_q(self, p, hi):
        if not 0 < p < 1:
            raise ValueError('p must be between 0 and 1')
        lo = 0.0
        while self.cdf(hi) < p:
            hi *= 2
        for _ in range(200):
            mid = (lo + hi) / 2
            if self.cdf(mid) < p:
                lo = mid
            else:
                hi = mid
        return (lo + hi) / 2


class Exponential(_Severity):
    def __init__(self, theta):
        if theta <= 0:
            raise ValueError('theta must be positive')
        self.theta = float(theta)

    def pdf(self, x):
        return 0.0 if x < 0 else math.exp(-x / self.theta) / self.theta

    def cdf(self, x):
        return 0.0 if x <= 0 else -math.expm1(-x / self.theta)

    def mean(self):
        return self.theta

    def moment(self, k):
        return self.theta ** k * math.gamma(k + 1)

    def lev(self, d, k=1):
        if k == 1:
            return self.theta if d == _INF else self.theta * (-math.expm1(-d / self.theta))
        return _Severity.lev(self, d, k)

    def quantile(self, p):
        return -self.theta * math.log1p(-p)


class Gamma(_Severity):
    def __init__(self, alpha, theta):
        if alpha <= 0 or theta <= 0:
            raise ValueError('alpha and theta must be positive')
        self.alpha, self.theta = float(alpha), float(theta)

    def pdf(self, x):
        if x <= 0:
            return 0.0
        a, t = self.alpha, self.theta
        return math.exp((a - 1) * math.log(x) - x / t - math.lgamma(a) - a * math.log(t))

    def cdf(self, x):
        return _gamma_p(self.alpha, x / self.theta)

    def mean(self):
        return self.alpha * self.theta

    def moment(self, k):
        return self.theta ** k * math.exp(math.lgamma(self.alpha + k) - math.lgamma(self.alpha))

    def lev(self, d, k=1):
        if d == _INF:
            return self.moment(k)
        if d <= 0:
            return 0.0
        a, t = self.alpha, self.theta
        return self.moment(k) * _gamma_p(a + k, d / t) + d ** k * (1.0 - _gamma_p(a, d / t))

    def quantile(self, p):
        if not 0 < p < 1:
            raise ValueError('p must be between 0 and 1')
        return self.theta / 2.0 * chi2_ppf(p, 2 * self.alpha)


class Pareto(_Severity):
    """The two-parameter Pareto of Loss Models: F(x) = 1 - (theta / (x + theta))^alpha."""

    def __init__(self, alpha, theta):
        if alpha <= 0 or theta <= 0:
            raise ValueError('alpha and theta must be positive')
        self.alpha, self.theta = float(alpha), float(theta)

    def pdf(self, x):
        return 0.0 if x < 0 else self.alpha * self.theta ** self.alpha / (x + self.theta) ** (self.alpha + 1)

    def cdf(self, x):
        return 0.0 if x <= 0 else 1.0 - (self.theta / (x + self.theta)) ** self.alpha

    def mean(self):
        if self.alpha <= 1:
            return _INF
        return self.theta / (self.alpha - 1)

    def moment(self, k):
        if k >= self.alpha:
            return _INF
        out = self.theta ** k * math.gamma(k + 1)
        for j in range(1, int(k) + 1):
            out /= (self.alpha - j)
        return out

    def lev(self, d, k=1):
        if k == 1:
            if d == _INF:
                return self.mean()
            if d <= 0:
                return 0.0
            a, t = self.alpha, self.theta
            if abs(a - 1) < 1e-12:
                return -t * math.log(t / (d + t))
            return t / (a - 1) * (1.0 - (t / (d + t)) ** (a - 1))
        return _Severity.lev(self, d, k)

    def quantile(self, p):
        if not 0 < p < 1:
            raise ValueError('p must be between 0 and 1')
        return self.theta * ((1.0 - p) ** (-1.0 / self.alpha) - 1.0)


class Lognormal(_Severity):
    def __init__(self, mu, sigma):
        if sigma <= 0:
            raise ValueError('sigma must be positive')
        self.mu, self.sigma = float(mu), float(sigma)

    def pdf(self, x):
        if x <= 0:
            return 0.0
        z = (math.log(x) - self.mu) / self.sigma
        return math.exp(-z * z / 2) / (x * self.sigma * math.sqrt(2 * math.pi))

    def cdf(self, x):
        return 0.0 if x <= 0 else norm_cdf((math.log(x) - self.mu) / self.sigma)

    def mean(self):
        return math.exp(self.mu + self.sigma ** 2 / 2)

    def moment(self, k):
        return math.exp(k * self.mu + k * k * self.sigma ** 2 / 2)

    def lev(self, d, k=1):
        if d == _INF:
            return self.moment(k)
        if d <= 0:
            return 0.0
        m, s = self.mu, self.sigma
        z = (math.log(d) - m) / s
        return self.moment(k) * norm_cdf(z - k * s) + d ** k * (1.0 - norm_cdf(z))

    def quantile(self, p):
        return math.exp(self.mu + self.sigma * norm_ppf(p))


class Weibull(_Severity):
    def __init__(self, tau, theta):
        if tau <= 0 or theta <= 0:
            raise ValueError('tau and theta must be positive')
        self.tau, self.theta = float(tau), float(theta)

    def pdf(self, x):
        if x <= 0:
            return 0.0
        z = (x / self.theta) ** self.tau
        return self.tau * z * math.exp(-z) / x

    def cdf(self, x):
        return 0.0 if x <= 0 else -math.expm1(-(x / self.theta) ** self.tau)

    def mean(self):
        return self.theta * math.gamma(1 + 1 / self.tau)

    def moment(self, k):
        return self.theta ** k * math.gamma(1 + k / self.tau)

    def lev(self, d, k=1):
        if d == _INF:
            return self.moment(k)
        if d <= 0:
            return 0.0
        z = (d / self.theta) ** self.tau
        return self.moment(k) * _gamma_p(1 + k / self.tau, z) + d ** k * math.exp(-z)

    def quantile(self, p):
        return self.theta * (-math.log1p(-p)) ** (1 / self.tau)


class Uniform(_Severity):
    def __init__(self, a, b):
        if not b > a:
            raise ValueError('need a < b')
        self.a, self.b = float(a), float(b)

    def pdf(self, x):
        return 1.0 / (self.b - self.a) if self.a <= x <= self.b else 0.0

    def cdf(self, x):
        if x <= self.a:
            return 0.0
        if x >= self.b:
            return 1.0
        return (x - self.a) / (self.b - self.a)

    def mean(self):
        return (self.a + self.b) / 2

    def moment(self, k):
        return (self.b ** (k + 1) - self.a ** (k + 1)) / ((k + 1) * (self.b - self.a))

    def lev(self, d, k=1):
        if k == 1 and self.a >= 0:
            if d == _INF or d >= self.b:
                return self.mean()
            if d <= 0:
                return 0.0
            if d <= self.a:
                return float(d)
            w = self.b - self.a
            return d - (d - self.a) ** 2 / (2 * w)
        return _Severity.lev(self, d, k)

    def quantile(self, p):
        return self.a + p * (self.b - self.a)


class _Frequency:
    def cdf(self, k):
        return math.fsum(self.pmf(j) for j in range(int(k) + 1))


class Poisson(_Frequency):
    def __init__(self, lam):
        if lam < 0:
            raise ValueError('lam must be nonnegative')
        self.lam = float(lam)

    def pmf(self, k):
        return poisson_pmf(k, self.lam)

    def mean(self):
        return self.lam

    def variance(self):
        return self.lam

    def ab(self):
        return 0.0, self.lam

    def pgf(self, z):
        return math.exp(self.lam * (z - 1))


class Binomial(_Frequency):
    def __init__(self, m, q):
        if not 0 <= q < 1:
            raise ValueError('q must be in [0, 1)')
        self.m, self.q = int(m), float(q)

    def pmf(self, k):
        return binom_pmf(k, self.m, self.q) if 0 <= k <= self.m else 0.0

    def mean(self):
        return self.m * self.q

    def variance(self):
        return self.m * self.q * (1 - self.q)

    def ab(self):
        return -self.q / (1 - self.q), (self.m + 1) * self.q / (1 - self.q)

    def pgf(self, z):
        return (1 + self.q * (z - 1)) ** self.m


class NegBinomial(_Frequency):
    def __init__(self, r, beta):
        if r <= 0 or beta <= 0:
            raise ValueError('r and beta must be positive')
        self.r, self.beta = float(r), float(beta)

    def pmf(self, k):
        if k < 0:
            return 0.0
        r, b = self.r, self.beta
        return math.exp(math.lgamma(r + k) - math.lgamma(r) - math.lgamma(k + 1) + k * math.log(b / (1 + b)) - r * math.log1p(b))

    def mean(self):
        return self.r * self.beta

    def variance(self):
        return self.r * self.beta * (1 + self.beta)

    def ab(self):
        b = self.beta
        return b / (1 + b), (self.r - 1) * b / (1 + b)

    def pgf(self, z):
        return (1 - self.beta * (z - 1)) ** (-self.r)


class Geometric(NegBinomial):
    def __init__(self, beta):
        NegBinomial.__init__(self, 1.0, beta)


class ZeroModified(_Frequency):
    """A zero-modified (a, b, 1) distribution from an (a, b, 0) base with probability p0 at zero (p0 = 0: truncated)."""

    def __init__(self, base, p0):
        if not 0 <= p0 < 1:
            raise ValueError('p0 must be in [0, 1)')
        self.base, self.p0M = base, float(p0)
        self._scale = (1 - self.p0M) / (1 - base.pmf(0))

    def pmf(self, k):
        if k < 0:
            return 0.0
        return self.p0M if k == 0 else self._scale * self.base.pmf(k)

    def mean(self):
        return self._scale * self.base.mean()

    def variance(self):
        m2 = self._scale * (self.base.variance() + self.base.mean() ** 2)
        return m2 - self.mean() ** 2

    def ab(self):
        return self.base.ab()

    def pgf(self, z):
        b0 = self.base.pmf(0)
        return self.p0M + (1 - self.p0M) * (self.base.pgf(z) - b0) / (1 - b0)


def expected_payment(sev, deductible=0.0, max_covered=None, coinsurance=1.0, inflation=0.0, per='loss', franchise=False):
    """Expected insurer payment per loss (per='loss') or per payment (per='payment'): ordinary deductible d,
    maximum covered loss u (the policy limit is coinsurance * (u - d)), coinsurance and uniform inflation."""
    r = 1.0 + inflation
    d = deductible / r
    u = _INF if max_covered is None else max_covered / r
    if u < d:
        raise ValueError('max_covered must be at least the deductible')
    out = coinsurance * r * (sev.lev(u) - sev.lev(d))
    if franchise:
        out += coinsurance * r * d * sev.sf(d)
    if per == 'payment':
        return out / sev.sf(d)
    if per != 'loss':
        raise ValueError("per must be 'loss' or 'payment'")
    return out


def loss_elimination_ratio(sev, d):
    return sev.lev(d) / sev.mean()


def aggregate_moments(freq, sev):
    """Mean and variance of S = X_1 + ... + X_N (compound model)."""
    en, vn = freq.mean(), freq.variance()
    ex, vx = sev.mean(), sev.variance()
    return en * ex, en * vx + vn * ex * ex


def discretize(sev, h, n):
    """Severity probabilities on 0, h, ..., (n-1)h by the rounding method; the last carries the rest of the tail."""
    f = [sev.cdf(h / 2.0)]
    for j in range(1, n - 1):
        f.append(sev.cdf(j * h + h / 2.0) - sev.cdf(j * h - h / 2.0))
    f.append(1.0 - sev.cdf((n - 1) * h - h / 2.0))
    return f


def panjer(freq, f, kmax):
    """Probabilities g[0..kmax] of the compound distribution (severity probabilities f on 0, 1, 2, ...)."""
    a, b = freq.ab()
    f0 = f[0] if f else 0.0
    g = [freq.pgf(f0)]
    if isinstance(freq, ZeroModified):
        p0, p1 = freq.pmf(0), freq.pmf(1)
        extra = p1 - (a + b) * p0
    else:
        extra = 0.0
    den = 1.0 - a * f0
    for k in range(1, kmax + 1):
        s = math.fsum((a + b * j / k) * f[j] * g[k - j] for j in range(1, min(k, len(f) - 1) + 1))
        fk = f[k] if k < len(f) else 0.0
        g.append((s + extra * fk) / den)
    return g


def stop_loss(g, d, h=1.0):
    """E[(S - d)+] for S with probabilities g on 0, h, 2h, ... (the listed values must carry all the probability)."""
    es = math.fsum(k * h * p for k, p in enumerate(g))
    lim = math.fsum(min(k * h, d) * p for k, p in enumerate(g))
    return es - lim


# =================================================== credibility, reserving ===================================================
def lf_full_standard(p=0.90, k=0.05, cv=0.0):
    y = norm_ppf((1 + p) / 2)
    return (y / k) ** 2 * (1 + cv * cv)


def lf_z(n, n_full):
    return min(1.0, math.sqrt(n / n_full))


def buhlmann_z(n, epv, vhm):
    if vhm <= 0:
        return 0.0
    return n / (n + epv / vhm)


def buhlmann_straub(X, m, mu='exposure'):
    """Nonparametric empirical Bayes (Buhlmann-Straub) from observations X[i][j] with exposures m[i][j]."""
    r = len(X)
    if r < 2 or len(m) != r:
        raise ValueError('need observations for at least two groups')
    mi = [math.fsum(row) for row in m]
    mtot = math.fsum(mi)
    xbar_i = [math.fsum(mm * xx for mm, xx in zip(m[i], X[i])) / mi[i] for i in range(r)]
    xbar = math.fsum(mi[i] * xbar_i[i] for i in range(r)) / mtot
    num = math.fsum(m[i][j] * (X[i][j] - xbar_i[i]) ** 2 for i in range(r) for j in range(len(X[i])))
    den = sum(len(X[i]) - 1 for i in range(r))
    vhat = num / den
    ahat = (math.fsum(mi[i] * (xbar_i[i] - xbar) ** 2 for i in range(r)) - vhat * (r - 1)) / (mtot - math.fsum(x * x for x in mi) / mtot)
    if ahat <= 0:
        z = [0.0] * r
        k = _INF
    else:
        k = vhat / ahat
        z = [mi[i] / (mi[i] + k) for i in range(r)]
    if mu == 'exposure':
        muhat = xbar
    elif mu == 'credibility':
        muhat = math.fsum(z[i] * xbar_i[i] for i in range(r)) / math.fsum(z) if sum(z) > 0 else xbar
    else:
        raise ValueError("mu must be 'exposure' or 'credibility'")
    est = [z[i] * xbar_i[i] + (1 - z[i]) * muhat for i in range(r)]
    return {'mu': muhat, 'v': vhat, 'a': ahat, 'k': k, 'z': z, 'means': xbar_i, 'estimates': est}


def _check_triangle(tri):
    n = len(tri)
    for i, row in enumerate(tri):
        if len(row) != n - i:
            raise ValueError('row %d of the triangle must have %d values (oldest year first)' % (i, n - i))


def chain_ladder(tri, tail=1.0):
    """Volume-weighted chain-ladder on a cumulative triangle (oldest accident year first)."""
    _check_triangle(tri)
    n = len(tri)
    factors = []
    for j in range(n - 1):
        num = math.fsum(tri[i][j + 1] for i in range(n - j - 1))
        den = math.fsum(tri[i][j] for i in range(n - j - 1))
        factors.append(num / den)
    cdf = [1.0] * n
    cdf[n - 1] = tail
    for j in range(n - 2, -1, -1):
        cdf[j] = cdf[j + 1] * factors[j]
    latest = [row[-1] for row in tri]
    ult = [latest[i] * cdf[n - 1 - i] for i in range(n)]
    res = [ult[i] - latest[i] for i in range(n)]
    return {'factors': factors, 'cdf': cdf, 'latest': latest, 'ultimate': ult, 'reserve': res,
            'total_reserve': math.fsum(res)}


def bornhuetter_ferguson(tri, premiums, elr, tail=1.0):
    cl = chain_ladder(tri, tail)
    n = len(tri)
    res = [premiums[i] * elr * (1.0 - 1.0 / cl['cdf'][n - 1 - i]) for i in range(n)]
    ult = [cl['latest'][i] + res[i] for i in range(n)]
    return {'factors': cl['factors'], 'cdf': cl['cdf'], 'latest': cl['latest'], 'ultimate': ult, 'reserve': res,
            'total_reserve': math.fsum(res)}


# ======================================================== options ========================================================
def _bs_d(S, K, T, r, sigma, q):
    if S <= 0 or K <= 0 or T <= 0 or sigma <= 0:
        raise ValueError('S, K, T and sigma must be positive')
    d1 = (math.log(S / K) + (r - q + sigma * sigma / 2) * T) / (sigma * math.sqrt(T))
    return d1, d1 - sigma * math.sqrt(T)


def black_scholes(S, K, T, r, sigma, q=0.0, kind='call'):
    """Black-Scholes price of a European option; r and q are continuously compounded."""
    d1, d2 = _bs_d(S, K, T, r, sigma, q)
    if kind == 'call':
        return S * math.exp(-q * T) * norm_cdf(d1) - K * math.exp(-r * T) * norm_cdf(d2)
    if kind == 'put':
        return K * math.exp(-r * T) * norm_cdf(-d2) - S * math.exp(-q * T) * norm_cdf(-d1)
    raise ValueError("kind must be 'call' or 'put'")


def black_scholes_delta(S, K, T, r, sigma, q=0.0, kind='call'):
    d1, _ = _bs_d(S, K, T, r, sigma, q)
    if kind == 'call':
        return math.exp(-q * T) * norm_cdf(d1)
    if kind == 'put':
        return -math.exp(-q * T) * norm_cdf(-d1)
    raise ValueError("kind must be 'call' or 'put'")


def binomial_price(S, K, T, r, u, d, n, kind='call', american=False, q=0.0):
    """Price on an n-step binomial tree with up and down factors u and d; r and q continuously compounded."""
    h = T / n
    p = (math.exp((r - q) * h) - d) / (u - d)
    if not 0 < p < 1:
        raise ValueError('the tree allows arbitrage: need d < exp((r - q) h) < u')
    disc = math.exp(-r * h)
    pay = (lambda s: max(s - K, 0.0)) if kind == 'call' else (lambda s: max(K - s, 0.0))
    if kind not in ('call', 'put'):
        raise ValueError("kind must be 'call' or 'put'")
    vals = [pay(S * u ** j * d ** (n - j)) for j in range(n + 1)]
    for step in range(n - 1, -1, -1):
        vals = [disc * (p * vals[j + 1] + (1 - p) * vals[j]) for j in range(step + 1)]
        if american:
            vals = [max(vals[j], pay(S * u ** j * d ** (step - j))) for j in range(step + 1)]
    return vals[0]


# =================================================== statistical learning ===================================================
def ols(X, y):
    """Least squares with inference (X includes a column of 1s for an intercept)."""
    n, p = len(X), len(X[0])
    if n <= p:
        raise ValueError('ols: need more rows than columns')
    Xt = transpose(X)
    XtX = matmul(Xt, X)
    XtXi = inv(XtX)
    b = solve(XtX, [math.fsum(Xt[a][i] * y[i] for i in range(n)) for a in range(p)])
    fitted = [math.fsum(X[i][j] * b[j] for j in range(p)) for i in range(n)]
    resid = [y[i] - fitted[i] for i in range(n)]
    rss = math.fsum(e * e for e in resid)
    ybar = math.fsum(y) / n
    tss = math.fsum((v - ybar) ** 2 for v in y)
    dfr = n - p
    s2 = rss / dfr
    se = [math.sqrt(s2 * XtXi[j][j]) for j in range(p)]
    t = [b[j] / se[j] if se[j] > 0 else _INF for j in range(p)]
    pv_ = [2 * t_sf(abs(tt), dfr) for tt in t]
    r2 = 1 - rss / tss if tss > 0 else 1.0
    adj = 1 - (1 - r2) * (n - 1) / dfr
    ll = -n / 2 * (math.log(2 * math.pi * rss / n) + 1)
    return {'coef': b, 'se': se, 't': t, 'p': pv_, 'rss': rss, 'tss': tss, 'sigma2': s2, 'r2': r2, 'adj_r2': adj,
            'df_resid': dfr, 'fitted': fitted, 'resid': resid, 'loglik': ll, 'aic': -2 * ll + 2 * (p + 1),
            'bic': -2 * ll + math.log(n) * (p + 1)}


def islr_criteria(rss, n, d, sigma2):
    """ISLR's model selection criteria for least squares with d predictors and sigma2 from the full model."""
    cp = (rss + 2 * d * sigma2) / n
    return {'cp': cp, 'aic': cp, 'bic': (rss + math.log(n) * d * sigma2) / n}


def _center(X, y):
    n, p = len(X), len(X[0])
    xm = [math.fsum(X[i][j] for i in range(n)) / n for j in range(p)]
    ym = math.fsum(y) / n
    Xc = [[X[i][j] - xm[j] for j in range(p)] for i in range(n)]
    yc = [v - ym for v in y]
    return Xc, yc, xm, ym


def ridge(X, y, lam):
    """Minimize RSS + lam * sum(b_j^2) over the slopes (X has no column of 1s). Returns (intercept, slopes)."""
    Xc, yc, xm, ym = _center(X, y)
    p = len(Xc[0])
    Xt = transpose(Xc)
    A = matmul(Xt, Xc)
    for j in range(p):
        A[j][j] += lam
    b = solve(A, [math.fsum(Xt[j][i] * yc[i] for i in range(len(yc))) for j in range(p)])
    return ym - math.fsum(xm[j] * b[j] for j in range(p)), b


def lasso(X, y, lam, max_iter=2000, tol=1e-10):
    """Minimize RSS + lam * sum(|b_j|) by coordinate descent (X has no column of 1s). Returns (intercept, slopes)."""
    Xc, yc, xm, ym = _center(X, y)
    n, p = len(Xc), len(Xc[0])
    b = [0.0] * p
    col_ss = [math.fsum(Xc[i][j] ** 2 for i in range(n)) for j in range(p)]
    r = yc[:]
    for _ in range(max_iter):
        change = 0.0
        for j in range(p):
            if col_ss[j] == 0:
                continue
            rho = math.fsum(Xc[i][j] * (r[i] + Xc[i][j] * b[j]) for i in range(n))
            if rho > lam / 2:
                new = (rho - lam / 2) / col_ss[j]
            elif rho < -lam / 2:
                new = (rho + lam / 2) / col_ss[j]
            else:
                new = 0.0
            if new != b[j]:
                diff = new - b[j]
                for i in range(n):
                    r[i] -= Xc[i][j] * diff
                change = max(change, abs(diff))
                b[j] = new
        if change < tol:
            break
    return ym - math.fsum(xm[j] * b[j] for j in range(p)), b


def knn_predict(X_train, y_train, X_new, k, kind='regression'):
    """K-nearest-neighbor predictions (Euclidean distance; ties in distance keep the earlier training row)."""
    out = []
    for x in X_new:
        dist = sorted(range(len(X_train)), key=lambda i: (math.fsum((a - b) ** 2 for a, b in zip(X_train[i], x)), i))
        nb = [y_train[i] for i in dist[:k]]
        if kind == 'regression':
            out.append(math.fsum(nb) / k)
        elif kind == 'classification':
            counts = {}
            for lab in nb:
                counts[lab] = counts.get(lab, 0) + 1
            best = max(counts.values())
            out.append(next(lab for lab in nb if counts[lab] == best))
        else:
            raise ValueError("kind must be 'regression' or 'classification'")
    return out


def pca(X, scale=True):
    """Principal components of the columns of X (centered, and scaled to unit variance when scale is True)."""
    n, p = len(X), len(X[0])
    means = [math.fsum(X[i][j] for i in range(n)) / n for j in range(p)]
    Z = [[X[i][j] - means[j] for j in range(p)] for i in range(n)]
    if scale:
        sds = [math.sqrt(math.fsum(Z[i][j] ** 2 for i in range(n)) / (n - 1)) for j in range(p)]
        Z = [[Z[i][j] / sds[j] if sds[j] > 0 else 0.0 for j in range(p)] for i in range(n)]
    S = [[math.fsum(Z[i][a] * Z[i][b] for i in range(n)) / (n - 1) for b in range(p)] for a in range(p)]
    vals, vecs = eig_sym(S)   # vecs[c] is the unit eigenvector of vals[c]; its largest entry is positive
    loadings = [list(vec) for vec in vecs]
    tot = math.fsum(vals)
    scores = [[math.fsum(Z[i][r] * loadings[c][r] for r in range(p)) for c in range(p)] for i in range(n)]
    return {'variances': vals, 'pve': [v_ / tot for v_ in vals], 'loadings': loadings, 'scores': scores}


def kmeans(X, k, seed=0, n_init=5, max_iter=100):
    """K-means clustering (Lloyd's algorithm from random starts); keeps the run with the smallest within SS."""
    rng = _random.Random(seed)
    n = len(X)
    best = None
    for _ in range(n_init):
        centers = [list(X[i]) for i in rng.sample(range(n), k)]
        labels = [0] * n
        for _ in range(max_iter):
            new = [min(range(k), key=lambda c: math.fsum((a - b) ** 2 for a, b in zip(X[i], centers[c]))) for i in range(n)]
            for c in range(k):
                members = [X[i] for i in range(n) if new[i] == c]
                if members:
                    centers[c] = [math.fsum(col) / len(members) for col in zip(*members)]
            if new == labels:
                break
            labels = new
        wss = math.fsum(math.fsum((a - b) ** 2 for a, b in zip(X[i], centers[labels[i]])) for i in range(n))
        if best is None or wss < best['within_ss']:
            best = {'labels': labels, 'centers': centers, 'within_ss': wss}
    return best


def acf(x, lag):
    n = len(x)
    m = math.fsum(x) / n
    den = math.fsum((v_ - m) ** 2 for v_ in x)
    return math.fsum((x[t] - m) * (x[t - lag] - m) for t in range(lag, n)) / den


def ar1_fit(x):
    """AR(1) estimates as in Frees: b1 = r1, b0 = mean * (1 - b1), s2 from the residuals with n - 3 divisor."""
    n = len(x)
    b1 = acf(x, 1)
    m = math.fsum(x) / n
    b0 = m * (1 - b1)
    res = [x[t] - (b0 + b1 * x[t - 1]) for t in range(1, n)]
    rm = math.fsum(res) / len(res)
    s2 = math.fsum((e - rm) ** 2 for e in res) / (n - 3)
    return {'b0': b0, 'b1': b1, 's2': s2}


def _props(counts):
    tot = math.fsum(counts)
    if tot <= 0:
        raise ValueError('counts must add to a positive number')
    return [c / tot for c in counts]


def gini(counts):
    return 1.0 - math.fsum(pp * pp for pp in _props(counts))


def entropy(counts):
    return -math.fsum(pp * math.log(pp) for pp in _props(counts) if pp > 0)


def classification_error(counts):
    return 1.0 - max(_props(counts))


__all__ = list(_ph_all) + [
    'v', 'd_from_i', 'i_from_d', 'delta_from_i', 'i_from_delta', 'nominal_i', 'nominal_d', 'i_from_nominal',
    'i_from_nominal_d', 'annuity_immediate', 'annuity_due', 'accum_immediate', 'accum_due', 'perpetuity_immediate',
    'perpetuity_due', 'annuity_continuous', 'increasing_annuity_immediate', 'decreasing_annuity_immediate',
    'geometric_annuity_immediate', 'annuity_mthly_immediate', 'annuity_mthly_due', 'pv', 'npv', 'fv', 'irr',
    'loan_payment', 'loan_balance', 'amortization_schedule', 'bond_price', 'bond_schedule', 'macaulay_duration',
    'modified_duration', 'convexity', 'macaulay_convexity', 'forward_rates', 'spot_rates', 'pv_spot',
    'LifeTable', 'MakehamLaw', 'GompertzLaw', 'SULT_LAW', 'sult', 'select_p', 'joint_a_due', 'joint_A', 'last_a_due',
    'last_A', 'Exponential', 'Gamma', 'Pareto', 'Lognormal', 'Weibull', 'Uniform', 'Poisson', 'Binomial',
    'NegBinomial', 'Geometric', 'ZeroModified', 'expected_payment', 'loss_elimination_ratio', 'aggregate_moments',
    'discretize', 'panjer', 'stop_loss', 'lf_full_standard', 'lf_z', 'buhlmann_z', 'buhlmann_straub',
    'chain_ladder', 'bornhuetter_ferguson', 'black_scholes', 'black_scholes_delta', 'binomial_price', 'ols',
    'islr_criteria', 'ridge', 'lasso', 'knn_predict', 'pca', 'kmeans', 'acf', 'ar1_fit', 'gini', 'entropy',
    'classification_error']
'''


def _install_actuarial():
    if 'actuarial' in sys.modules:
        return
    m = types.ModuleType('actuarial')
    m.__file__ = 'actuarial.py'
    exec(compile(ACTUARIAL_SRC, 'actuarial.py', 'exec'), m.__dict__)
    sys.modules['actuarial'] = m


_install_actuarial()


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
