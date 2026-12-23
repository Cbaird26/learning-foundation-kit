

# ---------------- gases and solutions ----------------
def ideal_gas(P=None, V=None, n=None, T=None, R=R_L_ATM):
    """Solve PV = nRT for the one quantity left as None. With the default R the units are atm, L, mol and K:
    ideal_gas(P=1.0, n=1.0, T=273.15) is 22.41 L. Pass R=chem.GAS_CONSTANT to work in Pa and cubic meters."""
    missing = [name for name, v in (('P', P), ('V', V), ('n', n), ('T', T)) if v is None]
    if len(missing) != 1:
        raise ValueError('leave exactly one of P, V, n and T as None')
    if P is None:
        return n * R * T / V
    if V is None:
        return n * R * T / P
    if n is None:
        return P * V / (R * T)
    return P * V / (n * R)


def vdw_pressure(n, V, T, a, b, R=R_L_ATM):
    """Pressure of a van der Waals gas: nRT/(V - nb) - a n^2/V^2, with a in L^2 atm/mol^2 and b in L/mol by default."""
    return n * R * T / (V - n * b) - a * n * n / (V * V)


def dilute(c1=None, v1=None, c2=None, v2=None):
    """Solve c1 v1 = c2 v2 for the one quantity left as None: dilute(c1=12.0, c2=0.50, v2=250.0) is 10.4 (mL of stock)."""
    missing = [name for name, v in (('c1', c1), ('v1', v1), ('c2', c2), ('v2', v2)) if v is None]
    if len(missing) != 1:
        raise ValueError('leave exactly one of c1, v1, c2 and v2 as None')
    if c1 is None:
        return c2 * v2 / v1
    if v1 is None:
        return c2 * v2 / c1
    if c2 is None:
        return c1 * v1 / v2
    return c1 * v1 / c2


def freezing_point_depression(Kf, molality, i=1):
    """How far the freezing point falls, in K: i Kf m. For water Kf is 1.86 K kg/mol."""
    return i * Kf * molality


def boiling_point_elevation(Kb, molality, i=1):
    """How far the boiling point rises, in K: i Kb m. For water Kb is 0.512 K kg/mol."""
    return i * Kb * molality


def osmotic_pressure(molarity, T=298.15, i=1):
    """Osmotic pressure in atm: i M R T."""
    return i * molarity * R_L_ATM * T


def clausius_clapeyron(P1, T1, T2, dH_vap):
    """Vapor pressure at T2 from the pressure P1 at T1 and the enthalpy of vaporization in kJ/mol (taken as constant):
    P2 = P1 exp(-(dH/R)(1/T2 - 1/T1)). The answer has the units of P1."""
    return P1 * math.exp(-(dH_vap * 1000 / R) * (1 / T2 - 1 / T1))


def heat(mass_g, specific_heat, dT):
    """Heat in J to change the temperature of a mass: q = m c dT, with c in J/(g K). Water: 4.184 J/(g K)."""
    return mass_g * specific_heat * dT


# ---------------- thermodynamics and equilibrium ----------------
def gibbs(dH, dS, T=298.15):
    """Gibbs energy change in kJ/mol from dH in kJ/mol and dS in J/(mol K): dG = dH - T dS."""
    return dH - T * dS / 1000


def K_from_dG(dG, T=298.15):
    """Equilibrium constant from a standard Gibbs energy change in kJ/mol: K = exp(-dG/RT)."""
    return math.exp(-dG * 1000 / (R * T))


def dG_from_K(K, T=298.15):
    """Standard Gibbs energy change in kJ/mol from an equilibrium constant: dG = -RT ln K."""
    return -R * T * math.log(K) / 1000


def dG_nonstandard(dG0, Q, T=298.15):
    """Gibbs energy change in kJ/mol away from standard conditions: dG = dG0 + RT ln Q."""
    return dG0 + R * T * math.log(Q) / 1000


def vant_hoff(K1, T1, T2, dH):
    """Equilibrium constant at T2 from K1 at T1 and a reaction enthalpy in kJ/mol taken as constant (van 't Hoff)."""
    return K1 * math.exp(-(dH * 1000 / R) * (1 / T2 - 1 / T1))


def quadratic(a, b, c):
    """Real roots of a x^2 + b x + c = 0, smaller first, computed without loss of precision. Returns a tuple of
    zero, one or two roots."""
    if a == 0:
        return () if b == 0 else (-c / b,)
    disc = b * b - 4 * a * c
    if disc < 0:
        return ()
    if disc == 0:
        return (-b / (2 * a),)
    q = -0.5 * (b + math.copysign(math.sqrt(disc), b))
    r1 = q / a
    r2 = c / q if q != 0 else -b / a - r1
    return (min(r1, r2), max(r1, r2))


def _bisect(f, lo, hi, tol=1e-13, steps=200):
    flo, fhi = f(lo), f(hi)
    if flo == 0:
        return lo
    if fhi == 0:
        return hi
    if (flo > 0) == (fhi > 0):
        raise ValueError('no root between the limits')
    for _ in range(steps):
        mid = 0.5 * (lo + hi)
        fm = f(mid)
        if fm == 0 or hi - lo <= tol * max(1.0, abs(mid)):
            return mid
        if (fm > 0) == (flo > 0):
            lo, flo = mid, fm
        else:
            hi = mid
    return 0.5 * (lo + hi)


def equilibrium(K, start, nu):
    """Equilibrium amounts for one reaction. `start` gives the starting concentration (or pressure) of each species
    and `nu` its coefficient, negative for reactants and positive for products; pure solids and liquids are left out.
    For N2 + 3 H2 = 2 NH3 with K = 0.50: equilibrium(0.50, {'N2': 1.0, 'H2': 3.0, 'NH3': 0.0}, {'N2': -1, 'H2': -3, 'NH3': 2}).
    Returns a dict of equilibrium values. Activities are taken as the numbers themselves (ideal behavior)."""
    sp = list(nu)
    c0 = {s: float(start.get(s, 0.0)) for s in sp}
    if any(v < 0 for v in c0.values()):
        raise ValueError('a starting amount is negative')
    lo = max([-c0[s] / nu[s] for s in sp if nu[s] > 0] or [-1e300])     # products cannot go below zero
    hi = min([c0[s] / -nu[s] for s in sp if nu[s] < 0] or [1e300])     # reactants cannot go below zero
    if not lo < hi:
        raise ValueError('the reaction cannot move from this starting point')
    if lo < -1e299 or hi > 1e299:
        raise ValueError('give the reaction at least one reactant and one product')
    lnK = math.log(K)

    def f(x):
        return sum(nu[s] * math.log(c0[s] + nu[s] * x) for s in sp) - lnK
    span = hi - lo
    x = _bisect(f, lo + span * 1e-15, hi - span * 1e-15)
    return {s: c0[s] + nu[s] * x for s in sp}


def ksp_solubility(Ksp, m=1, n=1, common_cation=0.0, common_anion=0.0):
    """Molar solubility s of a salt M_m X_n from its solubility product, with an optional common ion already in
    solution: (m s + common_cation)^m (n s + common_anion)^n = Ksp. ksp_solubility(1.8e-10) is 1.3e-5 for AgCl.
    Ideal behavior; no other equilibria."""
    def f(s):
        return m * math.log(m * s + common_cation) + n * math.log(n * s + common_anion) - math.log(Ksp)
    hi = 1.0
    while f(hi) < 0:
        hi *= 10
        if hi > 1e6:
            raise ValueError('the salt is too soluble for a solubility product to describe it')
    return _bisect(f, 1e-300, hi)


# ---------------- acids and bases ----------------
def pH_strong(c_acid=0.0, c_base=0.0, kw=KW):
    """pH of a solution of a strong monoprotic acid and/or a strong base, with the self-ionization of water included
    (so 1e-8 M HCl comes out just under 7, not 8)."""
    d = c_acid - c_base
    hplus = 0.5 * (d + math.sqrt(d * d + 4 * kw))
    if hplus <= 0 or hplus < 1e-9 * abs(d):
        hplus = kw / (0.5 * (-d + math.sqrt(d * d + 4 * kw)))
    return -math.log10(hplus)


def alpha(pH, pKas):
    """Fractions of an acid in each protonation state at a pH, from the fully protonated form down to the fully
    deprotonated one. alpha(7.4, [2.15, 7.20, 12.35]) gives the four fractions of the phosphoric acid system."""
    x = 10.0 ** (-pH)
    terms = [1.0]
    for k, pk in enumerate(pKas):
        terms.append(terms[-1] * 10.0 ** (-pk) / x)
    tot = sum(terms)
    return [t / tot for t in terms]


def _mean_charge(pH, pKas, z0):
    a = alpha(pH, pKas)
    return sum(f * (z0 - j) for j, f in enumerate(a))


def pH_solution(components, strong=0.0, kw=KW):
    """pH of a mixture, from the charge balance, with no approximations except ideal behavior.
    `components` is a list of (total concentration, [pKa1, pKa2, ...], charge of the fully protonated form):
    acetic acid is (C, [4.76], 0); ammonia or ammonium is (C, [9.25], 1); phosphate is (C, [2.15, 7.20, 12.35], 0).
    `strong` is the net concentration of charge from ions that do not react with water: +[Na+] - [Cl-].
    0.10 M sodium acetate is pH_solution([(0.10, [4.76], 0)], strong=0.10)."""
    def f(pH):
        x = 10.0 ** (-pH)
        return x - kw / x + strong + sum(C * _mean_charge(pH, pk, z0) for C, pk, z0 in components)
    return _bisect(f, -3.0, 17.0, tol=1e-12)


def pH_weak_acid(C, pKa, kw=KW):
    """pH of a solution of a weak monoprotic acid HA of concentration C: pH_weak_acid(0.10, 4.76) is 2.88."""
    return pH_solution([(C, [pKa], 0)], kw=kw)


def pH_weak_base(C, pKb, kw=KW):
    """pH of a solution of a weak base B of concentration C: pH_weak_base(0.10, 4.75) is 11.12 for ammonia."""
    return pH_solution([(C, [-math.log10(kw) - pKb], 1)], kw=kw)


def henderson_hasselbalch(pKa, base, acid):
    """pH of a buffer by the Henderson-Hasselbalch equation: pKa + log10(base/acid). An approximation that takes the
    amounts mixed as the amounts at equilibrium; pH_solution makes no such assumption."""
    return pKa + math.log10(base / acid)


def buffer_capacity(pH, C, pKa, kw=KW):
    """Buffer capacity in mol/L per pH unit of a monoprotic buffer of total concentration C:
    2.303 (C Ka [H+]/(Ka + [H+])^2 + [H+] + Kw/[H+])."""
    x, ka = 10.0 ** (-pH), 10.0 ** (-pKa)
    return math.log(10) * (C * ka * x / (ka + x) ** 2 + x + kw / x)


def equivalence_volume(c_analyte, v_analyte, c_titrant, protons=1):
    """Volume of titrant at the equivalence point (the units of v_analyte): protons * c_analyte * v_analyte / c_titrant."""
    return protons * c_analyte * v_analyte / c_titrant


def titration_pH(c_analyte, v_analyte, c_titrant, v_titrant, pKas=(), titrant='base', z0=None, kw=KW):
    """pH after adding v_titrant of a strong titrant to v_analyte of analyte (same volume units).
    titrant='base': the analyte is an acid, strong when pKas is empty, otherwise weak with those pKa values.
    titrant='acid': the analyte is a base, strong when pKas is empty, otherwise the weak base whose conjugate acid has
    those pKa values. z0 is the charge of the analyte's fully protonated form (default 0 for an acid such as acetic
    acid, and the number of pKas for a base such as ammonia). The exact charge balance is solved at every point.
    titration_pH(0.100, 25.0, 0.100, 12.5, pKas=[4.76]) is 4.76, the half-equivalence point."""
    if titrant not in ('base', 'acid'):
        raise ValueError("titrant is 'base' or 'acid'")
    V = v_analyte + v_titrant
    ca, ct = c_analyte * v_analyte / V, c_titrant * v_titrant / V
    pk = list(pKas)
    if titrant == 'base':
        if not pk:
            return pH_strong(c_acid=ca, c_base=ct, kw=kw)
        zz = 0 if z0 is None else z0
        # the acid was added in its fully protonated form with counter-ions of charge -zz; the titrant brings Na+
        return pH_solution([(ca, pk, zz)], strong=ct - zz * ca, kw=kw)
    if not pk:
        return pH_strong(c_acid=ct, c_base=ca, kw=kw)
    zz = len(pk) if z0 is None else z0
    # the base was added in its fully deprotonated form (charge zz - number of pKas) with its counter-ions; the titrant brings Cl-
    return pH_solution([(ca, pk, zz)], strong=-ct - (zz - len(pk)) * ca, kw=kw)


def net_charge(pH, groups):
    """Average net charge of a molecule with independent ionizable groups. `groups` is a list of (pKa, charge of the
    protonated form): a carboxyl group is (pKa, 0), an amino group is (pKa, 1). For glycine:
    net_charge(7.0, [(2.34, 0), (9.60, 1)]) is close to 0."""
    total = 0.0
    for pKa, z in groups:
        frac_prot = 1.0 / (1.0 + 10.0 ** (pH - pKa))
        total += z * frac_prot + (z - 1) * (1 - frac_prot)
    return total


def isoelectric_point(groups):
    """The pH at which the average net charge is zero, for independent ionizable groups given as (pKa, charge of the
    protonated form). isoelectric_point([(2.34, 0), (9.60, 1)]) is 5.97 for glycine."""
    return _bisect(lambda pH: net_charge(pH, groups), -2.0, 16.0, tol=1e-12)


# ---------------- kinetics ----------------
def zero_order(c0, k, t):
    """Concentration after time t for a zero-order reaction: c0 - k t (never below zero)."""
    return max(0.0, c0 - k * t)


def first_order(c0, k, t):
    """Concentration after time t for a first-order reaction: c0 exp(-k t)."""
    return c0 * math.exp(-k * t)


def second_order(c0, k, t):
    """Concentration after time t for a reaction second order in one reactant: 1/c = 1/c0 + k t."""
    return 1.0 / (1.0 / c0 + k * t)


def half_life(order, k, c0=None):
    """Half-life for a reaction of order 0, 1 or 2 in one reactant: c0/(2k), ln 2/k or 1/(k c0)."""
    if order == 1:
        return math.log(2) / k
    if c0 is None:
        raise ValueError('a zero-order or second-order half-life depends on the starting concentration c0')
    if order == 0:
        return c0 / (2 * k)
    if order == 2:
        return 1.0 / (k * c0)
    raise ValueError('order is 0, 1 or 2')


def arrhenius_k(A, Ea, T):
    """Rate constant from the Arrhenius equation, with the activation energy in kJ/mol: A exp(-Ea/RT)."""
    return A * math.exp(-Ea * 1000 / (R * T))


def activation_energy(k1, T1, k2, T2):
    """Activation energy in kJ/mol from rate constants at two temperatures: R ln(k2/k1) / (1/T1 - 1/T2)."""
    return R * math.log(k2 / k1) / (1 / T1 - 1 / T2) / 1000


def eyring_k(dH, dS, T, kappa=1.0):
    """Rate constant from transition state theory, with the activation enthalpy in kJ/mol and the activation entropy
    in J/(mol K): kappa (kB T/h) exp(dS/R) exp(-dH/RT). First-order units (1/s) for a unimolecular step."""
    return kappa * (k_B * T / h) * math.exp(dS / R) * math.exp(-dH * 1000 / (R * T))


def rk4(f, y0, t0, t1, steps=1000):
    """Integrate dy/dt = f(t, y) from t0 to t1 with the classical fourth-order Runge-Kutta method.
    y0 is a number or a list of numbers and f returns the same shape. Returns a list of (t, y) with steps + 1 points.
    For A -> B -> C with k1 = 1.0 and k2 = 0.5:
        rk4(lambda t, y: [-1.0*y[0], 1.0*y[0] - 0.5*y[1], 0.5*y[1]], [1.0, 0.0, 0.0], 0.0, 10.0, 200)"""
    scalar = not isinstance(y0, (list, tuple))
    y = [float(y0)] if scalar else [float(v) for v in y0]
    g = (lambda t, v: [f(t, v[0])]) if scalar else (lambda t, v: list(f(t, v)))
    dt = (t1 - t0) / steps
    out = [(t0, y[0] if scalar else list(y))]
    t = t0
    n = len(y)
    for _ in range(steps):
        k1 = g(t, y)
        k2 = g(t + dt / 2, [y[i] + dt / 2 * k1[i] for i in range(n)])
        k3 = g(t + dt / 2, [y[i] + dt / 2 * k2[i] for i in range(n)])
        k4 = g(t + dt, [y[i] + dt * k3[i] for i in range(n)])
        y = [y[i] + dt / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) for i in range(n)]
        t += dt
        out.append((t, y[0] if scalar else list(y)))
    return out


def michaelis_menten(S, Vmax, Km):
    """Rate of an enzyme-catalyzed reaction: Vmax S / (Km + S)."""
    return Vmax * S / (Km + S)


def inhibited_rate(S, Vmax, Km, I, Ki, kind='competitive', Ki_prime=None):
    """Michaelis-Menten rate with a reversible inhibitor at concentration I.
    kind: 'competitive' (Km rises by 1 + I/Ki), 'uncompetitive' (Vmax and Km both fall by 1 + I/Ki),
    'noncompetitive' (Vmax falls by 1 + I/Ki; pure noncompetitive) or 'mixed' (Ki for the free enzyme and Ki_prime
    for the enzyme-substrate complex)."""
    a = 1 + I / Ki
    if kind == 'competitive':
        return Vmax * S / (a * Km + S)
    if kind == 'uncompetitive':
        return Vmax * S / (Km + a * S)
    if kind == 'noncompetitive':
        return Vmax * S / (a * (Km + S))
    if kind == 'mixed':
        if Ki_prime is None:
            raise ValueError('mixed inhibition needs Ki_prime, the constant for binding to the enzyme-substrate complex')
        return Vmax * S / (a * Km + (1 + I / Ki_prime) * S)
    raise ValueError("kind is 'competitive', 'uncompetitive', 'noncompetitive' or 'mixed'")


def lineweaver_burk(S, v):
    """Vmax and Km from the straight line through 1/v against 1/S (the Lineweaver-Burk plot). Returns (Vmax, Km).
    The double-reciprocal plot gives too much weight to the points at low S; mm_fit fits the curve itself."""
    fit = linear_fit([1.0 / s for s in S], [1.0 / r for r in v])
    Vmax = 1.0 / fit['intercept']
    return Vmax, fit['slope'] * Vmax


def mm_fit(S, v, iterations=60):
    """Vmax and Km by least squares on the Michaelis-Menten curve itself (Gauss-Newton steps from the
    Lineweaver-Burk estimate). Returns (Vmax, Km)."""
    try:
        Vmax, Km = lineweaver_burk(S, v)
        if not (Vmax > 0 and Km > 0):
            raise ValueError
    except (ValueError, ZeroDivisionError):
        Vmax, Km = 1.2 * max(v), sorted(S)[len(S) // 2]
    for _ in range(iterations):
        a11 = a12 = a22 = b1 = b2 = 0.0
        for s, r in zip(S, v):
            d = Km + s
            j1, j2 = s / d, -Vmax * s / (d * d)
            res = r - Vmax * s / d
            a11 += j1 * j1; a12 += j1 * j2; a22 += j2 * j2; b1 += j1 * res; b2 += j2 * res
        det = a11 * a22 - a12 * a12
        if det == 0:
            break
        dV, dK = (b1 * a22 - b2 * a12) / det, (a11 * b2 - a12 * b1) / det
        step = 1.0
        while Km + step * dK <= 0 or Vmax + step * dV <= 0:
            step /= 2
        Vmax += step * dV; Km += step * dK
        if abs(dV) < 1e-12 * abs(Vmax) and abs(dK) < 1e-12 * abs(Km):
            break
    return Vmax, Km


def hill_saturation(L, K, n=1.0):
    """Fractional saturation by the Hill equation: L^n / (K^n + L^n), where K is the ligand concentration at half
    saturation. With n = 1 this is simple binding."""
    return L ** n / (K ** n + L ** n)


def binding_fraction(L, Kd):
    """Fraction of sites occupied at free ligand concentration L for one kind of independent site: L / (Kd + L)."""
    return L / (Kd + L)


# ---------------- electrochemistry and ions ----------------
def nernst(E0, n, Q, T=298.15):
    """Cell or half-cell potential in volts away from standard conditions: E0 - (RT/nF) ln Q."""
    return E0 - R * T / (n * F) * math.log(Q)


def dG_from_E(n, E):
    """Gibbs energy change in kJ/mol from a cell potential in volts: -n F E."""
    return -n * F * E / 1000


def K_from_E0(n, E0, T=298.15):
    """Equilibrium constant from a standard cell potential in volts: exp(n F E0 / RT)."""
    return math.exp(n * F * E0 / (R * T))


def electrolysis_mass(current_A, time_s, molar_mass_g, n):
    """Mass in grams deposited or released by a current: (I t / nF) M."""
    return current_A * time_s / (n * F) * molar_mass_g


def ionic_strength(ions):
    """Ionic strength: one half of the sum of c z^2 over the ions, given as (concentration, charge) pairs.
    0.10 M Na2SO4 is ionic_strength([(0.20, 1), (0.10, -2)]), which is 0.30."""
    return 0.5 * sum(conc * z * z for conc, z in ions)


def activity_coefficient(z, I, size_nm=None, A=0.51, B=3.3):
    """Activity coefficient of an ion of charge z at ionic strength I in water at 25 degrees Celsius.
    Without a size: the Debye-Hueckel limiting law, log10(gamma) = -A z^2 sqrt(I). With the ion's effective
    diameter in nm: the extended law, -A z^2 sqrt(I) / (1 + B size sqrt(I)). A = 0.51 and B = 3.3 are the values
    analytical chemistry texts use for water at 25 degrees Celsius; the laws fail above about 0.1 M."""
    s = math.sqrt(I)
    lg = -A * z * z * s / (1 + B * size_nm * s) if size_nm is not None else -A * z * z * s
    return 10.0 ** lg


def transport_dG(c_from, c_to, z=0, potential=0.0, T=310.15):
    """Gibbs energy change in kJ/mol to move one mole of a solute from concentration c_from to c_to, for an ion of
    charge z moving through a membrane potential in volts (the potential of the side it moves to minus the side it
    leaves): RT ln(c_to/c_from) + z F potential. The default temperature is 37 degrees Celsius."""
    return (R * T * math.log(c_to / c_from) + z * F * potential) / 1000
