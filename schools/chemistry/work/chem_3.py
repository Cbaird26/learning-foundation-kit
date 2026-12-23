

# ---------------- quantum chemistry and spectroscopy ----------------
def photon_energy(wavelength_nm):
    """Energy in J of one photon of the given wavelength in nm: h c / lambda."""
    return h * c / (wavelength_nm * 1e-9)


def photon_kj_per_mol(wavelength_nm):
    """Energy in kJ of one mole of photons of the given wavelength in nm."""
    return photon_energy(wavelength_nm) * N_A / 1000


def wavelength_from_energy(energy_J):
    """Wavelength in nm of a photon of the given energy in J."""
    return h * c / energy_J * 1e9


def wavenumber(wavelength_nm):
    """Wavenumber in 1/cm of light of the given wavelength in nm: 1e7 / lambda."""
    return 1e7 / wavelength_nm


def wavenumber_to_kj(wavenumber_cm):
    """Energy in kJ/mol that corresponds to a wavenumber in 1/cm: 1000 1/cm is 11.96 kJ/mol."""
    return h * c * wavenumber_cm * 100 * N_A / 1000


def frequency(wavelength_nm):
    """Frequency in Hz of light of the given wavelength in nm."""
    return c / (wavelength_nm * 1e-9)


def beer_lambert(A=None, epsilon=None, b=1.0, c=None):
    """Solve the Beer-Lambert law A = epsilon b c for the one of A, epsilon and c left as None (b is the path length
    in cm, 1.0 unless given; epsilon in L/(mol cm)). beer_lambert(A=0.42, epsilon=6220) is 6.75e-5 mol/L."""
    missing = [name for name, v in (('A', A), ('epsilon', epsilon), ('c', c)) if v is None]
    if len(missing) != 1:
        raise ValueError('leave exactly one of A, epsilon and c as None')
    if A is None:
        return epsilon * b * c
    if epsilon is None:
        return A / (b * c)
    return A / (epsilon * b)


def absorbance(T):
    """Absorbance from transmittance as a fraction (0 to 1): -log10 T."""
    return -math.log10(T)


def transmittance(A):
    """Transmittance as a fraction from absorbance: 10^-A."""
    return 10.0 ** (-A)


def hydrogen_energy(n, Z=1):
    """Energy in J of level n of a one-electron atom or ion of nuclear charge Z (Bohr model and Schroedinger
    equation, nucleus of infinite mass): -Z^2 h c R / n^2. hydrogen_energy(1) is -2.18e-18 J."""
    return -Z * Z * h * c * RYDBERG / (n * n)


def rydberg_wavelength(n_low, n_high, Z=1):
    """Wavelength in nm (in vacuum) of the line between two levels of a one-electron atom: 1/lambda =
    R Z^2 (1/n_low^2 - 1/n_high^2), with the Rydberg constant for a nucleus of infinite mass.
    rydberg_wavelength(2, 3) is 656.1 nm; the measured hydrogen line is 656.3 nm because the proton's mass is finite."""
    return 1e9 / (RYDBERG * Z * Z * (1.0 / n_low ** 2 - 1.0 / n_high ** 2))


def particle_in_box(n, length_m, mass_kg=m_e):
    """Energy in J of level n of a particle in a one-dimensional box: n^2 h^2 / (8 m L^2). The default mass is the electron's."""
    return n * n * h * h / (8 * mass_kg * length_m ** 2)


def reduced_mass(m1, m2):
    """Reduced mass of two masses in the same units: m1 m2 / (m1 + m2)."""
    return m1 * m2 / (m1 + m2)


def harmonic_wavenumber(k, m1_u, m2_u):
    """Vibrational wavenumber in 1/cm of a diatomic harmonic oscillator from its force constant in N/m and the two
    atomic masses in u: (1 / 2 pi c) sqrt(k / mu)."""
    mu = reduced_mass(m1_u, m2_u) * u
    return math.sqrt(k / mu) / (2 * math.pi * c * 100)


def force_constant(wavenumber_cm, m1_u, m2_u):
    """Force constant in N/m of a diatomic harmonic oscillator from its wavenumber in 1/cm and the atomic masses in u."""
    mu = reduced_mass(m1_u, m2_u) * u
    return mu * (2 * math.pi * c * 100 * wavenumber_cm) ** 2


def rotational_constant(bond_pm, m1_u, m2_u):
    """Rotational constant B in 1/cm of a rigid diatomic rotor from its bond length in pm and the atomic masses in u:
    h / (8 pi^2 c I), with I = mu r^2."""
    I = reduced_mass(m1_u, m2_u) * u * (bond_pm * 1e-12) ** 2
    return h / (8 * math.pi ** 2 * c * 100 * I)


def boltzmann_ratio(dE_J, T, g_upper=1, g_lower=1):
    """Population of an upper level over a lower one at temperature T: (g_upper/g_lower) exp(-dE / kB T), with the
    energy gap for one particle in J."""
    return g_upper / g_lower * math.exp(-dE_J / (k_B * T))


def de_broglie(mass_kg, speed):
    """de Broglie wavelength in m of a particle of the given mass in kg and speed in m/s: h / (m v)."""
    return h / (mass_kg * speed)


def jacobi_eigen(matrix, sweeps=100):
    """Eigenvalues and eigenvectors of a real symmetric matrix (a list of rows) by Jacobi rotations.
    Returns (values, vectors) with the eigenvalues in ascending order and vectors[k] the unit eigenvector of
    values[k]. Meant for small matrices, such as Hueckel matrices."""
    n = len(matrix)
    A = [[float(matrix[i][j]) for j in range(n)] for i in range(n)]
    for i in range(n):
        for j in range(n):
            if abs(A[i][j] - A[j][i]) > 1e-9 * (1 + abs(A[i][j])):
                raise ValueError('the matrix is not symmetric')
    V = [[1.0 if i == j else 0.0 for j in range(n)] for i in range(n)]
    for _ in range(sweeps):
        off = sum(A[i][j] ** 2 for i in range(n) for j in range(i + 1, n))
        if off < 1e-22:
            break
        for p in range(n - 1):
            for q in range(p + 1, n):
                if abs(A[p][q]) < 1e-300:
                    continue
                theta = (A[q][q] - A[p][p]) / (2 * A[p][q])
                t = math.copysign(1.0, theta) / (abs(theta) + math.sqrt(theta * theta + 1)) if theta != 0 else 1.0
                cs = 1 / math.sqrt(t * t + 1)
                sn = t * cs
                for k in range(n):
                    akp, akq = A[k][p], A[k][q]
                    A[k][p], A[k][q] = cs * akp - sn * akq, sn * akp + cs * akq
                for k in range(n):
                    apk, aqk = A[p][k], A[q][k]
                    A[p][k], A[q][k] = cs * apk - sn * aqk, sn * apk + cs * aqk
                for k in range(n):
                    vkp, vkq = V[k][p], V[k][q]
                    V[k][p], V[k][q] = cs * vkp - sn * vkq, sn * vkp + cs * vkq
    order = sorted(range(n), key=lambda i: A[i][i])
    values = [A[i][i] for i in order]
    vectors = []
    for i in order:
        vec = [V[k][i] for k in range(n)]
        big = max(vec, key=abs)
        if big < 0:
            vec = [-x for x in vec]
        vectors.append(vec)
    return values, vectors


def huckel(n_atoms, bonds, h_atoms=None, k_bonds=None):
    """Hueckel pi orbital energies of a conjugated system. `bonds` is a list of pairs of atom numbers (from 0) joined
    by a pi-conjugated bond. Returns the values x in E = alpha + x beta, from the most bonding (largest x) down;
    beta is negative, so larger x means lower energy. Butadiene: huckel(4, [(0, 1), (1, 2), (2, 3)]) gives
    1.618, 0.618, -0.618, -1.618. For a heteroatom pass h_atoms={atom: h} (its alpha is alpha + h beta) and
    k_bonds={(i, j): k} (that bond's beta is k beta), with parameters from your table."""
    H = [[0.0] * n_atoms for _ in range(n_atoms)]
    for i, j in bonds:
        if i == j or not (0 <= i < n_atoms and 0 <= j < n_atoms):
            raise ValueError('bond %r does not join two different atoms numbered 0 to %d' % ((i, j), n_atoms - 1))
        k = 1.0
        if k_bonds:
            k = k_bonds.get((i, j), k_bonds.get((j, i), 1.0))
        H[i][j] = H[j][i] = k
    for i, hv in (h_atoms or {}).items():
        H[i][i] = hv
    values, _ = jacobi_eigen(H)
    return [round(v, 10) + 0.0 for v in reversed(values)]


def huckel_pi_energy(levels, electrons):
    """Total pi energy in units of beta (the alpha part is electrons * alpha) when `electrons` fill the Hueckel levels
    from the most bonding up, two per level. Benzene: huckel_pi_energy(huckel(6, ring), 6) is 8.0, against 6.0 for
    three separate double bonds, a delocalization energy of 2 beta."""
    total, left = 0.0, electrons
    for x in levels:
        take = min(2, left)
        total += take * x
        left -= take
        if left <= 0:
            break
    if left > 0:
        raise ValueError('more electrons than the levels can hold')
    return total


def nmr_hz(ppm, spectrometer_mhz):
    """A chemical shift difference or position in Hz from its value in ppm on a spectrometer of the given frequency in MHz."""
    return ppm * spectrometer_mhz


def nmr_ppm(hz, spectrometer_mhz):
    """A frequency difference in Hz as ppm on a spectrometer of the given frequency in MHz."""
    return hz / spectrometer_mhz


def pascal_row(n):
    """Relative intensities of the n + 1 lines of a first-order multiplet from n equivalent spin-1/2 neighbors:
    pascal_row(3) is [1, 3, 3, 1]."""
    row = [1]
    for _ in range(n):
        row = [1] + [row[i] + row[i + 1] for i in range(len(row) - 1)] + [1]
    return row


_MULT = ['singlet', 'doublet', 'triplet', 'quartet', 'quintet', 'sextet', 'septet', 'octet', 'nonet']


def multiplicity(n):
    """Name of the first-order multiplet a signal shows with n equivalent spin-1/2 neighbors (the n + 1 rule):
    multiplicity(2) is 'triplet'."""
    if n < 0 or n != int(n):
        raise ValueError('the number of neighbors is a whole number, 0 or more')
    return _MULT[int(n)] if n < len(_MULT) else '%d-line multiplet' % (n + 1)


# ---------------- statistics for measurements ----------------
def mean(xs):
    """Arithmetic mean."""
    xs = list(xs)
    return sum(xs) / len(xs)


def stdev(xs):
    """Sample standard deviation (n - 1 in the denominator)."""
    xs = list(xs)
    if len(xs) < 2:
        raise ValueError('a standard deviation needs at least two values')
    m = mean(xs)
    return math.sqrt(sum((x - m) ** 2 for x in xs) / (len(xs) - 1))


def rsd(xs):
    """Relative standard deviation in percent: 100 s / mean."""
    return 100 * stdev(xs) / abs(mean(xs))


def pooled_stdev(groups):
    """Pooled standard deviation of several sets of replicate measurements (a list of lists)."""
    num = sum((len(g) - 1) * stdev(g) ** 2 for g in groups)
    den = sum(len(g) - 1 for g in groups)
    return math.sqrt(num / den)


def round_sig(x, figures):
    """Round to a number of significant figures: round_sig(0.012345, 3) is 0.0123."""
    if x == 0:
        return 0.0
    return round(x, figures - 1 - int(math.floor(math.log10(abs(x)))))


def _betacf(a, b, x):
    tiny = 1e-300
    qab, qap, qam = a + b, a + 1, a - 1
    cc, d = 1.0, 1 - qab * x / qap
    if abs(d) < tiny:
        d = tiny
    d = 1 / d
    hh = d
    for m in range(1, 400):
        m2 = 2 * m
        aa = m * (b - m) * x / ((qam + m2) * (a + m2))
        d = 1 + aa * d
        if abs(d) < tiny:
            d = tiny
        cc = 1 + aa / cc
        if abs(cc) < tiny:
            cc = tiny
        d = 1 / d
        hh *= d * cc
        aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2))
        d = 1 + aa * d
        if abs(d) < tiny:
            d = tiny
        cc = 1 + aa / cc
        if abs(cc) < tiny:
            cc = tiny
        d = 1 / d
        delta = d * cc
        hh *= delta
        if abs(delta - 1) < 3e-16:
            break
    return hh


def _betai(a, b, x):
    """Regularized incomplete beta function I_x(a, b)."""
    if x <= 0:
        return 0.0
    if x >= 1:
        return 1.0
    bt = math.exp(math.lgamma(a + b) - math.lgamma(a) - math.lgamma(b) + a * math.log(x) + b * math.log(1 - x))
    if x < (a + 1) / (a + b + 2):
        return bt * _betacf(a, b, x) / a
    return 1 - bt * _betacf(b, a, 1 - x) / b


def _t_two_tail(t, df):
    return _betai(df / 2.0, 0.5, df / (df + t * t))


def _f_upper(Fv, d1, d2):
    return _betai(d2 / 2.0, d1 / 2.0, d2 / (d2 + d1 * Fv))


def t_critical(df, confidence=0.95):
    """Two-tailed critical value of Student's t for the given degrees of freedom and confidence level:
    t_critical(4, 0.95) is 2.776."""
    alpha_ = 1 - confidence
    if not (0 < alpha_ < 1) or df <= 0:
        raise ValueError('confidence is between 0 and 1, and the degrees of freedom are positive')
    hi = 2.0
    while _t_two_tail(hi, df) > alpha_:
        hi *= 2
    return _bisect(lambda t: _t_two_tail(t, df) - alpha_, 0.0, hi)


def f_critical(df_num, df_den, alpha=0.05, two_tailed=True):
    """Critical value of F for comparing two variances, with the larger variance in the numerator. With
    two_tailed=True (the test of whether two variances differ) the upper-tail area is alpha/2:
    f_critical(4, 4) is 9.605."""
    a = alpha / 2 if two_tailed else alpha
    hi = 2.0
    while _f_upper(hi, df_num, df_den) > a:
        hi *= 2
    return _bisect(lambda x: _f_upper(x, df_num, df_den) - a, 1e-12, hi)


def confidence_interval(xs, confidence=0.95):
    """Mean and half-width of the confidence interval for a set of replicate measurements: mean +/- t s / sqrt(n).
    Returns (mean, half_width)."""
    xs = list(xs)
    n = len(xs)
    return mean(xs), t_critical(n - 1, confidence) * stdev(xs) / math.sqrt(n)


def t_test_mean(xs, mu):
    """t statistic for comparing the mean of replicate measurements with an accepted value mu:
    |mean - mu| sqrt(n) / s. Compare it with t_critical(n - 1, confidence)."""
    xs = list(xs)
    return abs(mean(xs) - mu) * math.sqrt(len(xs)) / stdev(xs)


def t_test_two(x1, x2, pooled=True):
    """t statistic and degrees of freedom for comparing the means of two sets of measurements. pooled=True assumes
    the two standard deviations are estimates of the same value; pooled=False uses the unequal-variance form with the
    Welch-Satterthwaite degrees of freedom (not rounded). Returns (t, df)."""
    x1, x2 = list(x1), list(x2)
    n1, n2, s1, s2 = len(x1), len(x2), stdev(x1), stdev(x2)
    d = abs(mean(x1) - mean(x2))
    if pooled:
        sp = math.sqrt(((n1 - 1) * s1 * s1 + (n2 - 1) * s2 * s2) / (n1 + n2 - 2))
        return d / (sp * math.sqrt(1.0 / n1 + 1.0 / n2)), n1 + n2 - 2
    v1, v2 = s1 * s1 / n1, s2 * s2 / n2
    return d / math.sqrt(v1 + v2), (v1 + v2) ** 2 / (v1 * v1 / (n1 - 1) + v2 * v2 / (n2 - 1))


# Critical values of Dixon's Q for a single outlier (Q10), n = 3 to 10, from D. B. Rorabacher, Anal. Chem. 1991, 63,
# 139, as tabulated in D. Harvey, Analytical Chemistry 2.1, appendix 6. Columns: alpha = 0.10, 0.05, 0.04, 0.02, 0.01.
_Q_ALPHA = (0.10, 0.05, 0.04, 0.02, 0.01)
_Q_TABLE = {3: (0.941, 0.970, 0.976, 0.988, 0.994), 4: (0.765, 0.829, 0.846, 0.889, 0.926),
            5: (0.642, 0.710, 0.729, 0.780, 0.821), 6: (0.560, 0.625, 0.644, 0.698, 0.740),
            7: (0.507, 0.568, 0.586, 0.637, 0.680), 8: (0.468, 0.526, 0.543, 0.590, 0.634),
            9: (0.437, 0.493, 0.510, 0.555, 0.598), 10: (0.412, 0.466, 0.483, 0.527, 0.568)}


def q_test(xs):
    """Dixon's Q for the value farthest from its neighbor at either end of the data: gap / range.
    Returns (Q, suspect value). Compare Q with q_critical(n, confidence)."""
    s = sorted(xs)
    if len(s) < 3:
        raise ValueError('the Q test needs at least three values')
    rng = s[-1] - s[0]
    if rng == 0:
        return 0.0, s[0]
    low, high = (s[1] - s[0]) / rng, (s[-1] - s[-2]) / rng
    return (high, s[-1]) if high >= low else (low, s[0])


def q_critical(n, confidence=0.95):
    """Critical value of Dixon's Q for n = 3 to 10 values at a confidence level of 0.90, 0.95, 0.96, 0.98 or 0.99
    (Rorabacher's table). Reject the suspect value when Q is larger."""
    if n not in _Q_TABLE:
        raise ValueError('the table covers n from 3 to 10')
    a = round(1 - confidence, 4)
    for k, v in enumerate(_Q_ALPHA):
        if abs(a - v) < 1e-6:
            return _Q_TABLE[n][k]
    raise ValueError('the table covers confidence levels 0.90, 0.95, 0.96, 0.98 and 0.99')


def grubbs(xs):
    """Grubbs' G for the value farthest from the mean: |suspect - mean| / s. Returns (G, suspect value).
    Compare G with grubbs_critical(n, alpha)."""
    xs = list(xs)
    m, s = mean(xs), stdev(xs)
    suspect = max(xs, key=lambda x: abs(x - m))
    return abs(suspect - m) / s, suspect


def grubbs_critical(n, alpha=0.05, two_sided=True):
    """Critical value of Grubbs' G for a single outlier among n values, worked out from Student's t.
    With two_sided=True (the outlier may be high or low; the values in most analytical chemistry tables):
    grubbs_critical(6) is 1.887."""
    if n < 3:
        raise ValueError("Grubbs' test needs at least three values")
    a = alpha / (2 * n) if two_sided else alpha / n
    df = n - 2
    hi = 2.0
    while _t_two_tail(hi, df) / 2 > a:
        hi *= 2
    t = _bisect(lambda x: _t_two_tail(x, df) / 2 - a, 0.0, hi)
    return (n - 1) / math.sqrt(n) * math.sqrt(t * t / (n - 2 + t * t))


def linear_fit(xs, ys):
    """Least-squares straight line y = slope x + intercept through the points. Returns a dict with slope, intercept,
    r2 (coefficient of determination), s_y (standard deviation about the regression), s_slope, s_intercept, n,
    x_mean, y_mean and sxx (the sum of squared deviations of x)."""
    xs, ys = [float(v) for v in xs], [float(v) for v in ys]
    n = len(xs)
    if n != len(ys) or n < 2:
        raise ValueError('a line needs at least two points, with as many x values as y values')
    xm, ym = sum(xs) / n, sum(ys) / n
    sxx = sum((x - xm) ** 2 for x in xs)
    sxy = sum((x - xm) * (y - ym) for x, y in zip(xs, ys))
    syy = sum((y - ym) ** 2 for y in ys)
    if sxx == 0:
        raise ValueError('all the x values are the same')
    slope = sxy / sxx
    intercept = ym - slope * xm
    sse = sum((y - (slope * x + intercept)) ** 2 for x, y in zip(xs, ys))
    s_y = math.sqrt(sse / (n - 2)) if n > 2 else float('nan')
    return {'slope': slope, 'intercept': intercept, 'r2': 1 - sse / syy if syy else 1.0, 's_y': s_y,
            's_slope': s_y / math.sqrt(sxx) if n > 2 else float('nan'),
            's_intercept': s_y * math.sqrt(sum(x * x for x in xs) / (n * sxx)) if n > 2 else float('nan'),
            'n': n, 'x_mean': xm, 'y_mean': ym, 'sxx': sxx}


def calibration_unknown(fit, signals):
    """Concentration of an unknown from a calibration line and its replicate signals, with its standard deviation.
    `fit` is the dict linear_fit returns for the standards; `signals` is a number or a list of replicate signals.
    Returns (x, s_x), with s_x = (s_y / slope) sqrt(1/m + 1/n + (y_unknown - y_mean)^2 / (slope^2 sxx)), where m is
    the number of replicate signals and n the number of standards. The confidence interval is x +/- t s_x with
    n - 2 degrees of freedom."""
    sig = [float(signals)] if isinstance(signals, (int, float)) else [float(v) for v in signals]
    m = len(sig)
    y = sum(sig) / m
    b = fit['slope']
    x = (y - fit['intercept']) / b
    sx = fit['s_y'] / abs(b) * math.sqrt(1.0 / m + 1.0 / fit['n'] + (y - fit['y_mean']) ** 2 / (b * b * fit['sxx']))
    return x, sx


def detection_limit(s_blank, slope, k=3.0):
    """Detection limit as a concentration: k times the standard deviation of the blank, divided by the slope of the
    calibration line (k = 3 is the usual choice; 10 gives the limit of quantitation)."""
    return k * s_blank / abs(slope)


def propagate_sum(uncertainties):
    """Uncertainty of a sum or difference of independent quantities: the square root of the sum of the squares of
    their absolute uncertainties."""
    return math.sqrt(sum(v * v for v in uncertainties))


def propagate_product(value, relative_uncertainties):
    """Absolute uncertainty of a product or quotient of independent quantities whose result is `value`, from their
    relative uncertainties (as fractions): |value| times the square root of the sum of their squares."""
    return abs(value) * math.sqrt(sum(v * v for v in relative_uncertainties))


# ---------------- biochemistry ----------------
# The twenty standard amino acids: one-letter code -> (three-letter code, name, formula of the free amino acid).
AMINO_ACIDS = {
    'G': ('Gly', 'glycine', 'C2H5NO2'), 'A': ('Ala', 'alanine', 'C3H7NO2'), 'V': ('Val', 'valine', 'C5H11NO2'),
    'L': ('Leu', 'leucine', 'C6H13NO2'), 'I': ('Ile', 'isoleucine', 'C6H13NO2'), 'P': ('Pro', 'proline', 'C5H9NO2'),
    'F': ('Phe', 'phenylalanine', 'C9H11NO2'), 'W': ('Trp', 'tryptophan', 'C11H12N2O2'),
    'M': ('Met', 'methionine', 'C5H11NO2S'), 'S': ('Ser', 'serine', 'C3H7NO3'), 'T': ('Thr', 'threonine', 'C4H9NO3'),
    'C': ('Cys', 'cysteine', 'C3H7NO2S'), 'Y': ('Tyr', 'tyrosine', 'C9H11NO3'), 'N': ('Asn', 'asparagine', 'C4H8N2O3'),
    'Q': ('Gln', 'glutamine', 'C5H10N2O3'), 'D': ('Asp', 'aspartic acid', 'C4H7NO4'),
    'E': ('Glu', 'glutamic acid', 'C5H9NO4'), 'K': ('Lys', 'lysine', 'C6H14N2O2'),
    'R': ('Arg', 'arginine', 'C6H14N4O2'), 'H': ('His', 'histidine', 'C6H9N3O2'),
}


def peptide_formula(sequence):
    """Molecular formula of a linear peptide from its one-letter sequence, written from the amino end, with free
    amino and carboxyl ends and neutral side chains: the amino acids minus one water for each peptide bond.
    peptide_formula('GA') is 'C5H10N2O3'."""
    seq = [ch for ch in str(sequence).upper() if not ch.isspace()]
    if not seq:
        raise ValueError('the sequence is empty')
    total = {}
    for ch in seq:
        if ch not in AMINO_ACIDS:
            raise ValueError('%r is not the one-letter code of a standard amino acid' % ch)
        for s, n in parse_formula(AMINO_ACIDS[ch][2]).items():
            total[s] = total.get(s, 0) + n
    total['H'] -= 2 * (len(seq) - 1)
    total['O'] -= len(seq) - 1
    return hill(total)


def peptide_mass(sequence, monoisotopic=False):
    """Mass of a linear peptide from its one-letter sequence: the average molar mass in g/mol, or with
    monoisotopic=True the monoisotopic mass in u that a mass spectrometer measures for the neutral peptide."""
    f = peptide_formula(sequence)
    return monoisotopic_mass(f) if monoisotopic else molar_mass(f)
