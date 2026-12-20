"""Architecture Learning Foundation: runs a learner's Python code and checks it against tests (with the building helper module).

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


# ---------- building: structures, building science, sun, light, sound, egress, cost and schedule (generated from src/building.py by scripts/embed_building.py; edit building.py, not this) ----------
BUILDING_SRC = r'''"""building: structures, building science, sun and daylight, lighting, acoustics, egress, cost and schedule helpers
for architecture in the page.

Pure Python (only the math module), so it runs in the browser as well as on a desktop. Units are U.S. customary
unless a function says otherwise (feet, inches, pounds, kips, degrees Fahrenheit, Btu per hour). Code values (live
loads, occupant load factors, egress width factors, ventilation rates) are never built in: pass the values from the
code edition you are using. Every function has a docstring: help(building.beam) shows it.

    import building as bld
    b = bld.beam(20, [('w', 0, 20, 1.5), ('P', 10, 6)])     # 20 ft simple span, 1.5 kip/ft and 6 kips at midspan
    print(b.reactions, round(b.max_moment(), 2))           # {'A': 18.0, 'B': 18.0} 105.0
    print(bld.u_factor([0.68, 0.45, 13, 0.62, 0.17]))      # wall U-factor from layer R-values
    print(bld.sun_position(40, bld.day_of_year(6, 21), 12)) # (altitude, azimuth) at solar noon
"""
import math

__all__ = [
    # units, scales and dimensions
    'f_to_c', 'c_to_f', 'r_to_rsi', 'rsi_to_r', 'u_to_si', 'u_from_si', 'btuh_to_w', 'w_to_btuh', 'tons_to_btuh',
    'btuh_to_tons', 'kwh_to_kbtu', 'kbtu_to_kwh', 'fc_to_lux', 'lux_to_fc', 'ft_to_m', 'm_to_ft', 'sf_to_m2', 'm2_to_sf',
    'to_ft_in', 'from_ft_in', 'real_length', 'paper_length', 'distance', 'path_length',
    # geometry, site and program
    'polygon_area', 'polygon_centroid', 'polygon_perimeter', 'far', 'lot_coverage', 'buildable_area', 'gross_area',
    'efficiency_ratio', 'slope_percent', 'grade_elevation', 'interpolate_elevation', 'runoff_cfs', 'rain_harvest_gal',
    # structures
    'rect_section', 'circle_section', 'pipe_section', 'built_up', 'beam', 'Beam', 'simple_uniform', 'simple_point',
    'cantilever_uniform', 'cantilever_point', 'truss', 'bending_stress', 'shear_stress_rect', 'axial_stress',
    'euler_load', 'slenderness', 'required_section_modulus', 'required_inertia', 'lrfd_combos', 'live_load_reduction',
    'concrete_mn', 'plastic_moment', 'tributary_load',
    # heat and moisture
    'r_total', 'u_factor', 'parallel_path_u', 'heat_flow', 'ua_total', 'infiltration_cfm', 'sensible_air',
    'latent_air', 'total_air', 'annual_heating_btu', 'sat_pressure', 'dew_point', 'relative_humidity',
    'temperature_profile', 'glaser',
    # sun, daylight, lighting
    'day_of_year', 'declination', 'hour_angle', 'solar_altitude', 'solar_azimuth', 'sun_position', 'noon_altitude',
    'sunrise_hour', 'day_length', 'profile_angle', 'overhang_depth', 'shadow_depth', 'daylight_factor',
    'average_daylight_factor', 'room_cavity_ratio', 'lumen_fixtures', 'lumen_illuminance', 'point_illuminance',
    # acoustics
    'sabine_rt', 'absorption', 'db_add', 'db_distance', 'noise_reduction', 'stc',
    # systems and energy
    'ventilation_oa', 'duct_velocity', 'duct_area', 'round_duct_diameter', 'current', 'voltage_drop', 'eui',
    'pv_annual_kwh', 'pv_size_kw',
    # egress and accessibility
    'occupant_load', 'egress_width', 'ramp_run', 'ramp_runs', 'stair_risers', 'stair_comfort',
    # cost, economics, practice and schedule
    'escalate', 'present_value', 'future_value', 'annuity_pv', 'npv', 'irr', 'simple_payback', 'discounted_payback',
    'life_cycle_cost', 'apply_markups', 'unit_cost_total', 'utilization', 'overhead_rate', 'breakeven_multiplier',
    'net_multiplier', 'billing_rate', 'profit_margin', 'earned_value', 'payment_application', 'cpm',
]


def _num(x, name):
    if isinstance(x, bool) or not isinstance(x, (int, float)):
        raise TypeError('%s must be a number, not %r' % (name, x))
    return float(x)


# =====================================================================================================================
# units, scales and dimensions
# =====================================================================================================================
def f_to_c(f):
    """Degrees Fahrenheit to degrees Celsius."""
    return (f - 32.0) * 5.0 / 9.0


def c_to_f(c):
    """Degrees Celsius to degrees Fahrenheit."""
    return c * 9.0 / 5.0 + 32.0


def r_to_rsi(r):
    """An R-value in h·ft²·°F/Btu to RSI in m²·K/W (multiply by 0.1761)."""
    return r * 0.17611


def rsi_to_r(rsi):
    """RSI in m²·K/W to an R-value in h·ft²·°F/Btu (divide by 0.1761)."""
    return rsi / 0.17611


def u_to_si(u):
    """A U-factor in Btu/(h·ft²·°F) to W/(m²·K) (multiply by 5.678)."""
    return u * 5.6783


def u_from_si(u_si):
    """A U-factor in W/(m²·K) to Btu/(h·ft²·°F)."""
    return u_si / 5.6783


def btuh_to_w(btuh):
    """Btu per hour to watts (1 W = 3.412 Btu/h)."""
    return btuh / 3.41214


def w_to_btuh(w):
    """Watts to Btu per hour."""
    return w * 3.41214


def tons_to_btuh(tons):
    """Tons of refrigeration to Btu per hour (1 ton = 12,000 Btu/h)."""
    return tons * 12000.0


def btuh_to_tons(btuh):
    """Btu per hour to tons of refrigeration."""
    return btuh / 12000.0


def kwh_to_kbtu(kwh):
    """Kilowatt-hours to thousands of Btu (1 kWh = 3.412 kBtu)."""
    return kwh * 3.41214


def kbtu_to_kwh(kbtu):
    """Thousands of Btu to kilowatt-hours."""
    return kbtu / 3.41214


def fc_to_lux(fc):
    """Footcandles to lux (1 fc = 10.764 lux)."""
    return fc * 10.7639


def lux_to_fc(lux):
    """Lux to footcandles."""
    return lux / 10.7639


def ft_to_m(ft):
    """Feet to meters."""
    return ft * 0.3048


def m_to_ft(m):
    """Meters to feet."""
    return m / 0.3048


def sf_to_m2(sf):
    """Square feet to square meters."""
    return sf * 0.09290304


def m2_to_sf(m2):
    """Square meters to square feet."""
    return m2 / 0.09290304


def to_ft_in(feet, denominator=16):
    """A length in feet written as feet and inches to the nearest 1/denominator inch: to_ft_in(12.5) is 12'-6"."""
    feet = _num(feet, 'feet')
    sign = '-' if feet < 0 else ''
    total = round(abs(feet) * 12 * denominator)          # in units of 1/denominator inch
    ft, rem = divmod(total, 12 * denominator)
    inch, frac = divmod(rem, denominator)
    s = "%s%d'-%d" % (sign, ft, inch)
    if frac:
        g = math.gcd(int(frac), int(denominator))
        s += ' %d/%d' % (frac // g, denominator // g)
    return s + '"'


def from_ft_in(text):
    """Feet from a dimension such as 12'-6 1/2", 12' 6", 7'-0", 6", 3/4" or 6''; a plain number is taken as feet."""
    s = str(text).strip()
    for a, b in (('\u2032', "'"), ('\u2033', '"'), ('\u2019', "'"), ('\u201d', '"'), ("''", '"')):
        s = s.replace(a, b)
    neg = s.startswith('-')
    if neg:
        s = s[1:].strip()
    if "'" not in s and '"' not in s:
        v = float(s)
        return -v if neg else v
    ft = 0.0
    if "'" in s:
        a, s = s.split("'", 1)
        ft = float(a.strip()) if a.strip() else 0.0
    s = s.replace('"', ' ').strip()
    if s.startswith('-'):
        s = s[1:]
    inch = 0.0
    for part in s.replace('-', ' ').split():
        if '/' in part:
            n, d = part.split('/')
            inch += float(n) / float(d)
        else:
            inch += float(part)
    v = ft + inch / 12.0
    return -v if neg else v


def real_length(paper_inches, inches_per_foot):
    """The real length in feet of a line measured on a drawing: at 1/4" = 1'-0" (inches_per_foot=0.25), 3 inches on
    paper is 12 feet."""
    return paper_inches / inches_per_foot


def paper_length(real_feet, inches_per_foot):
    """The length in inches on a drawing of a real length in feet, at a scale of inches_per_foot inches to the foot."""
    return real_feet * inches_per_foot


def distance(p, q):
    """The straight-line distance between two points (x, y)."""
    return math.hypot(q[0] - p[0], q[1] - p[1])


def path_length(points):
    """The length of a path through points [(x, y), ...] in order (an exit access travel path, say)."""
    return sum(distance(points[i], points[i + 1]) for i in range(len(points) - 1))


# =====================================================================================================================
# geometry, site and program
# =====================================================================================================================
def polygon_area(points):
    """The area of a polygon with corners [(x, y), ...] in order (either direction), by the shoelace formula."""
    n = len(points)
    if n < 3:
        raise ValueError('a polygon needs at least 3 corners')
    s = sum(points[i][0] * points[(i + 1) % n][1] - points[(i + 1) % n][0] * points[i][1] for i in range(n))
    return abs(s) / 2.0


def polygon_centroid(points):
    """The centroid (x, y) of a polygon with corners [(x, y), ...] in order."""
    n = len(points)
    a = cx = cy = 0.0
    for i in range(n):
        x1, y1 = points[i]
        x2, y2 = points[(i + 1) % n]
        c = x1 * y2 - x2 * y1
        a += c
        cx += (x1 + x2) * c
        cy += (y1 + y2) * c
    if abs(a) < 1e-12:
        raise ValueError('the polygon has no area')
    return (cx / (3 * a), cy / (3 * a))


def polygon_perimeter(points):
    """The perimeter of a closed polygon with corners [(x, y), ...]."""
    return path_length(list(points) + [points[0]])


def far(gross_floor_area, lot_area):
    """Floor area ratio: total gross floor area divided by lot area."""
    return gross_floor_area / lot_area


def lot_coverage(footprint_area, lot_area):
    """Lot coverage as a fraction: building footprint area divided by lot area (multiply by 100 for percent)."""
    return footprint_area / lot_area


def buildable_area(lot_width, lot_depth, front, rear, side, other_side=None):
    """The area left for building on a rectangular lot after setbacks (front and rear from the depth, a side setback
    from each side of the width; other_side if the two sides differ)."""
    w = lot_width - side - (side if other_side is None else other_side)
    d = lot_depth - front - rear
    return max(w, 0.0) * max(d, 0.0)


def gross_area(net_area, efficiency):
    """Gross floor area needed for a net (assignable) area at a net-to-gross efficiency (0.70 means 70% of the gross
    area is assignable): net / efficiency."""
    return net_area / efficiency


def efficiency_ratio(net_area, gross_area):
    """Net-to-gross efficiency: net (assignable) area divided by gross area."""
    return net_area / gross_area


def slope_percent(rise, run):
    """Slope in percent: 100 * rise / run (a 1:12 ramp is 8.33%)."""
    return 100.0 * rise / run


def grade_elevation(start_elevation, slope_pct, distance):
    """The elevation reached from start_elevation after a horizontal distance at a slope in percent (negative slopes
    go down)."""
    return start_elevation + slope_pct / 100.0 * distance


def interpolate_elevation(e1, e2, d_from_1, d_total):
    """The elevation of a point between two known spot elevations (or contours) e1 and e2 that are d_total apart,
    at d_from_1 from the first, by straight-line interpolation."""
    return e1 + (e2 - e1) * d_from_1 / d_total


def runoff_cfs(c, intensity_in_per_h, area_acres):
    """Peak storm runoff by the rational method, Q = C i A, in cubic feet per second (C the runoff coefficient,
    i the rainfall intensity in inches per hour, A the drainage area in acres)."""
    return c * intensity_in_per_h * area_acres


def rain_harvest_gal(roof_area_sf, rain_inches, efficiency=1.0):
    """Gallons of rain caught by a roof: area * depth (1 inch on 1 ft² is 0.623 gallons) * collection efficiency."""
    return roof_area_sf * rain_inches / 12.0 * 7.48052 * efficiency


# =====================================================================================================================
# structures
# =====================================================================================================================
def rect_section(b, h):
    """Section properties of a solid rectangle b wide and h deep (bending about the horizontal axis x):
    a dict with A, Ix, Iy, Sx, Sy, rx, ry (units from b and h, for example inches)."""
    A = b * h
    Ix, Iy = b * h ** 3 / 12.0, h * b ** 3 / 12.0
    return {'A': A, 'Ix': Ix, 'Iy': Iy, 'Sx': Ix / (h / 2.0), 'Sy': Iy / (b / 2.0), 'rx': math.sqrt(Ix / A), 'ry': math.sqrt(Iy / A)}


def circle_section(d):
    """Section properties of a solid circle of diameter d: a dict with A, I, S, r."""
    A = math.pi * d ** 2 / 4.0
    I = math.pi * d ** 4 / 64.0
    return {'A': A, 'I': I, 'S': I / (d / 2.0), 'r': d / 4.0}


def pipe_section(d_out, d_in):
    """Section properties of a round tube (pipe) with outside and inside diameters: a dict with A, I, S, r."""
    A = math.pi * (d_out ** 2 - d_in ** 2) / 4.0
    I = math.pi * (d_out ** 4 - d_in ** 4) / 64.0
    return {'A': A, 'I': I, 'S': I / (d_out / 2.0), 'r': math.sqrt(I / A)}


def built_up(rects):
    """Section properties about the horizontal centroidal axis of a shape made of rectangles (a T-beam, an I-shape,
    a channel on its back): rects is a list of (b, h, y_bottom), each rectangle's width, depth and the height of its
    bottom edge above the base. Returns a dict with A, y (centroid height above the base), I, S_top, S_bottom and the
    overall depth (the parallel-axis theorem: I = sum of b h^3/12 + A d^2)."""
    A = sum(b * h for b, h, y0 in rects)
    if A <= 0:
        raise ValueError('the rectangles have no area')
    yc = sum(b * h * (y0 + h / 2.0) for b, h, y0 in rects) / A
    I = sum(b * h ** 3 / 12.0 + b * h * (y0 + h / 2.0 - yc) ** 2 for b, h, y0 in rects)
    top = max(y0 + h for b, h, y0 in rects)
    bot = min(y0 for b, h, y0 in rects)
    return {'A': A, 'y': yc, 'I': I, 'S_top': I / (top - yc), 'S_bottom': I / (yc - bot), 'depth': top - bot}


class Beam:
    """A statically determinate beam made by beam(): simply supported (with or without overhangs) or a cantilever.

    Attributes: L, supports, loads, total_load and reactions (a dict: 'A' and 'B' for two supports; 'R' and 'M' for a
    cantilever's fixed-end force and moment, the moment counterclockwise at a left fixed end or clockwise at a right
    fixed end, the way that holds the beam up).
    Methods: V(x) and M(x) (shear just right of x, and bending moment at x, sagging positive; pass left=True for the
    value just left of x), max_moment(), min_moment(), max_moment_at(), max_shear(), deflection(x, E, I) and
    max_deflection(E, I) (downward positive, in units consistent with the loads, spans, E and I)."""

    def __init__(self, L, loads, supports):
        self.L = _num(L, 'L')
        self.loads = [tuple(l) for l in loads]
        self.supports = supports
        for ld in self.loads:
            if ld[0] == 'P':
                if len(ld) != 3 or not 0 <= ld[1] <= self.L:
                    raise ValueError("a point load is ('P', x, P) with 0 <= x <= L")
            elif ld[0] == 'w':
                if len(ld) != 4 or not 0 <= ld[1] < ld[2] <= self.L:
                    raise ValueError("a uniform load is ('w', x1, x2, w) with 0 <= x1 < x2 <= L")
            elif ld[0] == 'M':
                if len(ld) != 3 or not 0 <= ld[1] <= self.L:
                    raise ValueError("a moment is ('M', x, M), clockwise positive, with 0 <= x <= L")
            else:
                raise ValueError("loads are ('P', x, P), ('w', x1, x2, w) or ('M', x, M)")
        # total load and its moment about x = 0 (downward loads positive; clockwise applied moments positive)
        F = sum(l[2] for l in self.loads if l[0] == 'P') + sum(l[3] * (l[2] - l[1]) for l in self.loads if l[0] == 'w')
        M0 = sum(l[2] * l[1] for l in self.loads if l[0] == 'P') \
            + sum(l[3] * (l[2] - l[1]) * (l[1] + l[2]) / 2.0 for l in self.loads if l[0] == 'w') \
            + sum(l[2] for l in self.loads if l[0] == 'M')
        self.total_load = F
        self._fixed = 0.0
        if supports == 'cantilever':                    # fixed at x = 0, free at x = L
            self.reactions = {'R': F, 'M': M0}
            self._pts = [(0.0, F)]
            self._fixed = M0
        elif supports == 'cantilever-right':            # fixed at x = L, free at x = 0
            self.reactions = {'R': F, 'M': F * self.L - M0}
            self._pts = [(self.L, F)]
        else:
            a, b = supports
            a, b = float(a), float(b)
            if not 0 <= a < b <= self.L:
                raise ValueError('supports=(a, b) needs 0 <= a < b <= L')
            RB = (M0 - F * a) / (b - a)
            RA = F - RB
            self.reactions = {'A': RA, 'B': RB}
            self._pts = [(a, RA), (b, RB)]
        self._cache = {}

    def V(self, x, left=False):
        """Shear at x (up on the part to the left positive): just right of x, or just left of x with left=True."""
        inc = (lambda p: p < x) if left else (lambda p: p <= x)
        v = sum(r for xr, r in self._pts if inc(xr))
        for l in self.loads:
            if l[0] == 'P' and inc(l[1]):
                v -= l[2]
            elif l[0] == 'w' and x > l[1]:
                v -= l[3] * (min(x, l[2]) - l[1])
        return v

    def M(self, x, left=True):
        """Bending moment at x (sagging positive) from the forces to the left of x; an applied moment exactly at x counts
        only with left=False (the value just right of x)."""
        m = sum(r * (x - xr) for xr, r in self._pts if xr < x)
        for l in self.loads:
            if l[0] == 'P' and l[1] < x:
                m -= l[2] * (x - l[1])
            elif l[0] == 'w' and x > l[1]:
                e = min(x, l[2])
                m -= l[3] * (e - l[1]) * (x - (l[1] + e) / 2.0)
            elif l[0] == 'M' and (l[1] < x or (not left and l[1] == x)):
                m += l[2]
        if self.supports == 'cantilever' and (x > 0 or not left):
            m -= self._fixed
        return m

    def _critical_x(self):
        if 'x' in self._cache:
            return self._cache['x']
        xs = {0.0, self.L}
        for l in self.loads:
            xs.update(l[1:3] if l[0] == 'w' else (l[1],))
        for xr, r in self._pts:
            xs.add(xr)
        xs = sorted(float(x) for x in xs)
        out = set(xs)
        for i in range(len(xs) - 1):        # zero shear inside a segment (V is linear between these points)
            a, b = xs[i], xs[i + 1]
            va, vb = self.V(a), self.V(b, left=True)
            if va * vb < 0:
                out.add(a + (b - a) * va / (va - vb))
        self._cache['x'] = sorted(out)
        return self._cache['x']

    def max_moment(self):
        """The largest (most positive, sagging) bending moment."""
        return max(max(self.M(x), self.M(x, left=False)) for x in self._critical_x())

    def min_moment(self):
        """The most negative (hogging) bending moment, as over the support of an overhang or at a cantilever's root."""
        return min(min(self.M(x), self.M(x, left=False)) for x in self._critical_x())

    def max_moment_at(self):
        """Where the bending moment is largest in absolute value."""
        return max(self._critical_x(), key=lambda x: max(abs(self.M(x)), abs(self.M(x, left=False))))

    def max_shear(self):
        """The largest shear in absolute value."""
        return max(max(abs(self.V(x)), abs(self.V(x, left=True))) for x in self._critical_x())

    # Deflection: integrate y'' = M / EI exactly. Between critical points M is a polynomial of degree two or less, so
    # Simpson's rule gives the slope exactly and the trapezoid rule with its end correction gives the deflection
    # exactly; constants C1 x + C2 are then added to meet the supports.
    def _setup(self, E, I):
        key = (float(E), float(I))
        if self._cache.get('EI') == key:
            return
        EI = key[0] * key[1]
        xs = self._critical_x()
        th, y = [0.0], [0.0]
        for i in range(len(xs) - 1):
            t1, y1 = self._step(xs[i], xs[i + 1], th[i], y[i], EI)
            th.append(t1)
            y.append(y1)
        self._cache.update(EI=key, xs=xs, th=th, y=y, EIv=EI, C=(0.0, 0.0))
        if self.supports == 'cantilever':
            C1, C2 = 0.0, 0.0
        elif self.supports == 'cantilever-right':
            C1 = -th[-1]
            C2 = -(y[-1] + C1 * self.L)
        else:
            a, b = self.supports
            ya, yb = self._raw(a), self._raw(b)
            C1 = -(yb - ya) / (b - a)
            C2 = -ya - C1 * a
        self._cache['C'] = (C1, C2)

    def _step(self, a, b, th_a, y_a, EI):
        h = b - a
        if h <= 0:
            return th_a, y_a
        ma, mb = self.M(a, left=False), self.M(b)
        th_b = th_a + h / 6.0 * (ma + 4.0 * self.M(a + h / 2.0) + mb) / EI
        y_b = y_a + h / 2.0 * (th_a + th_b) + h * h / 12.0 * (ma - mb) / EI
        return th_b, y_b

    def _raw(self, x):
        c = self._cache
        xs = c['xs']
        i = max(k for k in range(len(xs)) if xs[k] <= x) if x > xs[0] else 0
        i = min(i, len(xs) - 1)
        return self._step(xs[i], x, c['th'][i], c['y'][i], c['EIv'])[1]

    def deflection(self, x, E, I):
        """Deflection at x, downward positive, with E and I in units consistent with the loads and spans (kips and
        inches with E in ksi and I in in^4: give spans in inches and loads in kips per inch)."""
        self._setup(E, I)
        C1, C2 = self._cache['C']
        return -(self._raw(x) + C1 * x + C2)

    def max_deflection(self, E, I):
        """The largest downward deflection (consistent units, as for deflection()). For the upward deflection of an
        overhang's tip, use deflection(x, E, I) at the tip (it is negative)."""
        f = lambda x: self.deflection(x, E, I)
        n = 400
        xs = [self.L * i / n for i in range(n + 1)] + self._critical_x()
        best = max(xs, key=f)
        a, b = max(0.0, best - self.L / n), min(self.L, best + self.L / n)
        g = (math.sqrt(5.0) - 1) / 2.0
        for _ in range(80):                       # golden-section search for the peak near the best sample
            c, d = b - g * (b - a), a + g * (b - a)
            if f(c) > f(d):
                b = d
            else:
                a = c
        return max(f(best), f((a + b) / 2.0))


def beam(L, loads, supports=None):
    """A beam of span L with loads, solved by statics: returns a Beam (see help(Beam)).

    loads: a list of ('P', x, P) point loads, ('w', x1, x2, w) uniform loads from x1 to x2 and ('M', x, M) applied
    moments (clockwise positive); downward loads are positive. Use one set of units (feet and kips: w in kips/ft).
    supports: (a, b) for a pin at a and a roller at b (default (0, L); 0 < a or b < L gives overhangs),
    'cantilever' for a beam fixed at x = 0 and free at L, or 'cantilever-right' for fixed at L.

        b = beam(24, [('w', 0, 24, 2.0)])          # 2 kip/ft on a 24 ft simple span
        b.reactions['A'], b.max_moment()           # 24.0 kips, 144.0 kip-ft (w L^2 / 8)"""
    return Beam(L, loads, (0, L) if supports is None else supports)


def simple_uniform(w, L, E=None, I=None):
    """Simple span L with uniform load w: reactions w L/2, maximum shear w L/2, maximum moment w L^2/8 at midspan and,
    when E and I are given (consistent units), maximum deflection 5 w L^4 / (384 E I)."""
    out = {'R': w * L / 2.0, 'Vmax': w * L / 2.0, 'Mmax': w * L ** 2 / 8.0}
    if E is not None and I is not None:
        out['defl'] = 5.0 * w * L ** 4 / (384.0 * E * I)
    return out


def simple_point(P, L, a=None, E=None, I=None):
    """Simple span L with a point load P at a from the left support (midspan if a is None): reactions, maximum moment
    P a b / L under the load and, with E and I, the deflection under a midspan load P L^3 / (48 E I) (or the maximum
    deflection for an off-center load)."""
    a = L / 2.0 if a is None else a
    b = L - a
    out = {'RA': P * b / L, 'RB': P * a / L, 'Vmax': P * max(a, b) / L, 'Mmax': P * a * b / L}
    if E is not None and I is not None:
        if abs(a - b) < 1e-12 * L:
            out['defl'] = P * L ** 3 / (48.0 * E * I)
        else:
            s = min(a, b)       # maximum deflection, on the side of the longer segment
            out['defl'] = P * s * (L ** 2 - s ** 2) ** 1.5 / (9.0 * math.sqrt(3.0) * E * I * L)
    return out


def cantilever_uniform(w, L, E=None, I=None):
    """Cantilever of length L with uniform load w: support reaction w L, moment at the support w L^2/2 (hogging) and,
    with E and I, tip deflection w L^4 / (8 E I)."""
    out = {'R': w * L, 'Vmax': w * L, 'Mmax': w * L ** 2 / 2.0}
    if E is not None and I is not None:
        out['defl'] = w * L ** 4 / (8.0 * E * I)
    return out


def cantilever_point(P, L, E=None, I=None):
    """Cantilever of length L with a point load P at the free end: reaction P, support moment P L and, with E and I,
    tip deflection P L^3 / (3 E I)."""
    out = {'R': P, 'Vmax': P, 'Mmax': P * L}
    if E is not None and I is not None:
        out['defl'] = P * L ** 3 / (3.0 * E * I)
    return out


def _solve(A, b):
    """Solve A x = b by Gaussian elimination with partial pivoting (small dense systems)."""
    n = len(A)
    M = [list(map(float, A[i])) + [float(b[i])] for i in range(n)]
    for c in range(n):
        p = max(range(c, n), key=lambda r: abs(M[r][c]))
        if abs(M[p][c]) < 1e-12:
            raise ValueError('the truss is unstable or the supports do not hold it (the equations have no single solution)')
        M[c], M[p] = M[p], M[c]
        for r in range(n):
            if r != c and M[r][c] != 0:
                f = M[r][c] / M[c][c]
                for k in range(c, n + 1):
                    M[r][k] -= f * M[c][k]
    return [M[i][n] / M[i][i] for i in range(n)]


def truss(nodes, members, supports, loads):
    """Member forces of a statically determinate plane truss by the method of joints (all joints at once).

    nodes: {'A': (x, y), ...}; members: [('A', 'B'), ...]; supports: {'A': 'pin', 'E': 'roller'} (a roller pushes
    vertically; 'roller-x' pushes horizontally); loads: {'C': (Fx, Fy), ...} with y up (a 10-kip gravity load is
    (0, -10)). Returns {'forces': {'A-B': force, ...} (tension positive, compression negative), 'reactions':
    {'A': (Rx, Ry), ...}}. Needs 2 * joints = members + reaction components."""
    names = list(nodes)
    idx = {n: i for i, n in enumerate(names)}
    unknowns = [('m', k) for k in range(len(members))]
    for n, kind in supports.items():
        if kind == 'pin':
            unknowns += [('rx', n), ('ry', n)]
        elif kind in ('roller', 'roller-y'):
            unknowns += [('ry', n)]
        elif kind == 'roller-x':
            unknowns += [('rx', n)]
        else:
            raise ValueError("supports are 'pin', 'roller' (vertical reaction) or 'roller-x' (horizontal reaction)")
    if len(unknowns) != 2 * len(names):
        raise ValueError('a determinate truss needs members + reactions = 2 x joints (%d + %d vs %d)'
                         % (len(members), len(unknowns) - len(members), 2 * len(names)))
    A = [[0.0] * len(unknowns) for _ in range(2 * len(names))]
    b = [0.0] * (2 * len(names))
    for j, u in enumerate(unknowns):
        if u[0] == 'm':
            p, q = members[u[1]]
            (x1, y1), (x2, y2) = nodes[p], nodes[q]
            L = math.hypot(x2 - x1, y2 - y1)
            cx, cy = (x2 - x1) / L, (y2 - y1) / L
            # tension pulls joint p toward q and joint q toward p
            A[2 * idx[p]][j] += cx
            A[2 * idx[p] + 1][j] += cy
            A[2 * idx[q]][j] -= cx
            A[2 * idx[q] + 1][j] -= cy
        elif u[0] == 'rx':
            A[2 * idx[u[1]]][j] = 1.0
        else:
            A[2 * idx[u[1]] + 1][j] = 1.0
    for n, (fx, fy) in loads.items():
        b[2 * idx[n]] -= fx
        b[2 * idx[n] + 1] -= fy
    x = _solve(A, b)
    forces, reactions = {}, {n: [0.0, 0.0] for n in supports}
    for j, u in enumerate(unknowns):
        v = 0.0 if abs(x[j]) < 1e-10 else x[j]
        if u[0] == 'm':
            forces['%s-%s' % members[u[1]]] = v
        else:
            reactions[u[1]][0 if u[0] == 'rx' else 1] = v
    return {'forces': forces, 'reactions': {n: tuple(v) for n, v in reactions.items()}}


def bending_stress(M, S):
    """Extreme-fiber bending stress f = M / S (for example kip-in and in³ give ksi; convert kip-ft by * 12)."""
    return M / S


def shear_stress_rect(V, b, h):
    """Maximum shear stress in a rectangular section: 1.5 V / (b h)."""
    return 1.5 * V / (b * h)


def axial_stress(P, A):
    """Axial stress P / A."""
    return P / A


def euler_load(E, I, L, K=1.0):
    """Euler's critical buckling load of a column: pi^2 E I / (K L)^2 (consistent units; K the effective length
    factor: 1.0 pinned-pinned, 0.5 fixed-fixed, 0.7 fixed-pinned, 2.0 fixed-free in theory)."""
    return math.pi ** 2 * E * I / (K * L) ** 2


def slenderness(L, r, K=1.0):
    """Slenderness ratio K L / r (L and r in the same units)."""
    return K * L / r


def required_section_modulus(M, Fb):
    """Section modulus needed to keep bending stress at or below the allowable Fb: S = M / Fb."""
    return M / Fb


def required_inertia(w, L, E, limit=360.0):
    """Moment of inertia a simple span with uniform load w needs so that its deflection is at most L/limit:
    I = 5 w L^4 / (384 E (L / limit)) (consistent units)."""
    return 5.0 * w * L ** 4 / (384.0 * E * (L / limit))


def lrfd_combos(D=0.0, L=0.0, Lr=0.0, S=0.0, R=0.0, W=0.0, E=0.0):
    """The basic strength-design (LRFD) load combinations of ASCE 7-16 (2.3.1 and the seismic ones of 2.3.6 with the
    vertical seismic effect taken as zero), for load effects of one sign (wind and earthquake as given, not reversed).
    Returns a dict from the combination's name to its value; max(...values()) is the governing one. Check the
    edition your jurisdiction adopts; a problem's own combinations take precedence."""
    roof = max(Lr, S, R)
    return {
        '1.4D': 1.4 * D,
        '1.2D + 1.6L + 0.5(Lr or S or R)': 1.2 * D + 1.6 * L + 0.5 * roof,
        '1.2D + 1.6(Lr or S or R) + (L or 0.5W)': 1.2 * D + 1.6 * roof + max(L, 0.5 * W),
        '1.2D + 1.0W + L + 0.5(Lr or S or R)': 1.2 * D + 1.0 * W + L + 0.5 * roof,
        '0.9D + 1.0W': 0.9 * D + 1.0 * W,
        '1.2D + 1.0E + L + 0.2S': 1.2 * D + 1.0 * E + L + 0.2 * S,
        '0.9D + 1.0E': 0.9 * D + 1.0 * E,
    }


def live_load_reduction(L0, KLL, AT, floors=1):
    """Reduced live load L = L0 (0.25 + 15 / sqrt(KLL AT)) (ASCE 7 4.7.2, U.S. units: psf and ft²), applied only when
    KLL AT >= 400 ft², and not below 0.50 L0 for members supporting one floor or 0.40 L0 for two or more. Code limits
    on which loads may be reduced (assembly, heavy live loads, garages) are not checked."""
    if KLL * AT < 400:
        return float(L0)
    L = L0 * (0.25 + 15.0 / math.sqrt(KLL * AT))
    return max(L, (0.5 if floors <= 1 else 0.4) * L0)


def concrete_mn(b, d, As, fc, fy):
    """Nominal moment strength of a singly reinforced rectangular concrete beam with the steel yielding (Whitney
    stress block): a = As fy / (0.85 fc b), Mn = As fy (d - a/2). Inputs in inches and ksi give kip-in; returns
    (Mn, a). Multiply by phi = 0.90 for a tension-controlled section."""
    a = As * fy / (0.85 * fc * b)
    return As * fy * (d - a / 2.0), a


def plastic_moment(Fy, Z):
    """Plastic moment of a steel section Mp = Fy Z (ksi and in³ give kip-in; divide by 12 for kip-ft)."""
    return Fy * Z


def tributary_load(pressure, area):
    """Load on a member from a pressure (psf) over its tributary area (ft²): pressure * area, in pounds."""
    return pressure * area


# =====================================================================================================================
# heat and moisture
# =====================================================================================================================
def _rvals(layers):
    out = []
    for l in layers:
        if isinstance(l, (int, float)):
            out.append(float(l))
        elif isinstance(l, (tuple, list)) and len(l) >= 2:
            out.append(float(l[1]))
        else:
            raise ValueError("layers are R-values, or (name, R) or (name, R, perm) tuples")
    return out


def r_total(layers):
    """Total R-value of layers in series (R-values, or (name, R) tuples; include the air films)."""
    return sum(_rvals(layers))


def u_factor(layers):
    """U-factor of layers in series: 1 / (sum of R), in Btu/(h·ft²·°F) for R in h·ft²·°F/Btu."""
    return 1.0 / r_total(layers)


def parallel_path_u(paths):
    """U-factor of an assembly with parallel heat-flow paths (framing and cavity): paths is a list of
    (area_fraction, layers), the fractions summing to 1; U = sum of fraction / R_path."""
    tot = sum(f for f, l in paths)
    if abs(tot - 1.0) > 1e-6:
        raise ValueError('the area fractions add to %g, not 1' % tot)
    return sum(f / r_total(l) for f, l in paths)


def heat_flow(U, area, dT):
    """Conductive heat flow Q = U A dT (Btu/h for U in Btu/(h·ft²·°F), A in ft², dT in °F)."""
    return U * area * dT


def ua_total(assemblies):
    """Total UA of a building's envelope: assemblies is a list of (U, area); returns sum of U * A (Btu/(h·°F))."""
    return sum(u * a for u, a in assemblies)


def infiltration_cfm(ach, volume):
    """Air leakage in cubic feet per minute from air changes per hour: ach * volume / 60."""
    return ach * volume / 60.0


def sensible_air(cfm, dT):
    """Sensible heat carried by air (standard air): 1.08 * cfm * dT, in Btu/h."""
    return 1.08 * cfm * dT


def latent_air(cfm, d_grains):
    """Latent heat carried by air: 0.68 * cfm * (difference in humidity ratio, grains of water per pound of dry air),
    in Btu/h."""
    return 0.68 * cfm * d_grains


def total_air(cfm, d_enthalpy):
    """Total heat carried by air: 4.5 * cfm * (difference in enthalpy, Btu per pound of dry air), in Btu/h."""
    return 4.5 * cfm * d_enthalpy


def annual_heating_btu(UA, hdd, efficiency=1.0):
    """Annual heating energy by the degree-day method: UA (Btu/(h·°F)) * 24 h * heating degree days / efficiency,
    in Btu (divide by 1e6 for MMBtu)."""
    return UA * 24.0 * hdd / efficiency


def sat_pressure(T, unit='F'):
    """Saturation vapor pressure of water over a flat surface at temperature T (°F, or °C with unit='C'), in
    pascals, by the Magnus formula (Alduchov and Eskridge coefficients; within about 0.4% from -40 °C to 50 °C)."""
    c = f_to_c(T) if unit.upper() == 'F' else float(T)
    return 610.94 * math.exp(17.625 * c / (c + 243.04))


def dew_point(T, rh, unit='F'):
    """Dew point of air at temperature T (°F, or °C with unit='C') and relative humidity rh (percent, 0-100), in the
    same unit, by the Magnus formula."""
    c = f_to_c(T) if unit.upper() == 'F' else float(T)
    if not 0 < rh <= 100:
        raise ValueError('rh is a percent between 0 and 100')
    g = math.log(rh / 100.0) + 17.625 * c / (243.04 + c)
    td = 243.04 * g / (17.625 - g)
    return c_to_f(td) if unit.upper() == 'F' else td


def relative_humidity(T, td, unit='F'):
    """Relative humidity in percent of air at temperature T with dew point td (same unit)."""
    return 100.0 * sat_pressure(td, unit) / sat_pressure(T, unit)


def temperature_profile(layers, t_in, t_out):
    """Temperatures at the faces of layers in series, from the inside air to the outside air: layers are R-values or
    (name, R) tuples listed from inside to outside (include the inside and outside air films first and last).
    Returns a list of len(layers) + 1 temperatures; the temperature drop across each layer is in proportion to its R."""
    rs = _rvals(layers)
    tot = sum(rs)
    out, t = [float(t_in)], float(t_in)
    for r in rs:
        t -= (t_in - t_out) * r / tot
        out.append(t)
    return out


def glaser(layers, t_in, rh_in, t_out, rh_out, unit='F'):
    """A Glaser (dew-point) check of a wall or roof for condensation by vapor diffusion in steady winter conditions.

    layers: (name, R, perm) from inside to outside, where perm is the layer's vapor permeance in U.S. perms (an air film
    or an air space has a very large permeance: use 1e6). Temperatures follow the R-values; the vapor pressure falls in
    a straight line through the vapor resistances (1 / perm). Returns a list, one entry per interface from inside to
    outside: {'after': name of the layer to its inside, 'T': temperature, 'p_sat': saturation pressure (Pa),
    'p': vapor pressure (Pa), 'condensing': p > p_sat}. A first check only: once condensation starts, the real
    vapor profile differs."""
    for l in layers:
        if not (isinstance(l, (tuple, list)) and len(l) == 3):
            raise ValueError('glaser layers are (name, R, perm) tuples')
    temps = temperature_profile([(n, r) for n, r, p in layers], t_in, t_out)
    p_in = rh_in / 100.0 * sat_pressure(t_in, unit)
    p_out = rh_out / 100.0 * sat_pressure(t_out, unit)
    res = [1.0 / p for n, r, p in layers]
    tot = sum(res)
    out, acc = [], 0.0
    names = ['inside air'] + [n for n, r, p in layers]
    for i, T in enumerate(temps):
        if i > 0:
            acc += res[i - 1]
        pv = p_in - (p_in - p_out) * acc / tot
        ps = sat_pressure(T, unit)
        out.append({'after': names[i], 'T': T, 'p_sat': ps, 'p': pv, 'condensing': pv > ps + 1e-9})
    return out


# =====================================================================================================================
# sun, daylight and lighting
# =====================================================================================================================
_MONTH_DAYS = (31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31)


def day_of_year(month, day):
    """The day number (1-365) of a date in a year that is not a leap year: day_of_year(6, 21) is 172."""
    if not 1 <= month <= 12 or not 1 <= day <= _MONTH_DAYS[month - 1]:
        raise ValueError('not a date: month %r, day %r' % (month, day))
    return sum(_MONTH_DAYS[:month - 1]) + day


def declination(day):
    """Solar declination in degrees on day number day (1-365), by Cooper's formula
    23.45 sin(360 (284 + n) / 365): about +23.45 at the June solstice and -23.45 at the December solstice."""
    return 23.45 * math.sin(math.radians(360.0 * (284 + day) / 365.0))


def hour_angle(solar_hour):
    """The hour angle in degrees at a solar time (hours, 12 = solar noon): 15 * (hour - 12), negative in the morning."""
    return 15.0 * (solar_hour - 12.0)


def solar_altitude(lat, decl, solar_hour):
    """The sun's altitude above the horizon in degrees at latitude lat (north positive), declination decl and solar
    time solar_hour: sin(alt) = sin(lat) sin(decl) + cos(lat) cos(decl) cos(hour angle). Negative: below the horizon."""
    f, d, h = math.radians(lat), math.radians(decl), math.radians(hour_angle(solar_hour))
    s = math.sin(f) * math.sin(d) + math.cos(f) * math.cos(d) * math.cos(h)
    return math.degrees(math.asin(max(-1.0, min(1.0, s))))


def solar_azimuth(lat, decl, solar_hour):
    """The sun's azimuth as a compass bearing in degrees, clockwise from true north (90 east, 180 south, 270 west)."""
    f, d, h = math.radians(lat), math.radians(decl), math.radians(hour_angle(solar_hour))
    # east, north and up components of the direction to the sun
    e = -math.cos(d) * math.sin(h)
    n = math.cos(f) * math.sin(d) - math.sin(f) * math.cos(d) * math.cos(h)
    return math.degrees(math.atan2(e, n)) % 360.0


def sun_position(lat, day, solar_hour):
    """(altitude, azimuth) of the sun in degrees at latitude lat on day number day at solar time solar_hour; the
    azimuth is a compass bearing (180 = due south)."""
    d = declination(day)
    return solar_altitude(lat, d, solar_hour), solar_azimuth(lat, d, solar_hour)


def noon_altitude(lat, decl):
    """The sun's altitude at solar noon: 90 - |latitude - declination| degrees."""
    return 90.0 - abs(lat - decl)


def sunrise_hour(lat, decl):
    """Solar time of sunrise in hours (geometric, sun's center on a flat horizon): 12 - arccos(-tan lat tan decl)/15.
    Returns 0.0 if the sun does not set and 12.0 if it does not rise."""
    c = -math.tan(math.radians(lat)) * math.tan(math.radians(decl))
    if c <= -1:
        return 0.0
    if c >= 1:
        return 12.0
    return 12.0 - math.degrees(math.acos(c)) / 15.0


def day_length(lat, decl):
    """Hours from sunrise to sunset (geometric)."""
    return 2.0 * (12.0 - sunrise_hour(lat, decl))


def profile_angle(altitude, sun_azimuth, wall_azimuth):
    """The profile (shadow) angle in degrees of the sun on a wall facing the compass bearing wall_azimuth (180 for a
    south wall): tan(profile) = tan(altitude) / cos(sun azimuth - wall azimuth). Returns None if the sun is behind the
    wall."""
    g = math.radians(sun_azimuth - wall_azimuth)
    if math.cos(g) <= 1e-12:
        return None
    return math.degrees(math.atan(math.tan(math.radians(altitude)) / math.cos(g)))


def overhang_depth(height, profile_deg):
    """Projection of a horizontal overhang that fully shades a window whose sill is height below the overhang at a
    profile angle: height / tan(profile)."""
    return height / math.tan(math.radians(profile_deg))


def shadow_depth(projection, profile_deg):
    """How far down a wall the shadow of a horizontal overhang of a given projection reaches: projection * tan(profile)."""
    return projection * math.tan(math.radians(profile_deg))


def daylight_factor(inside, outside):
    """Daylight factor in percent: 100 * indoor illuminance / simultaneous outdoor illuminance under an overcast sky."""
    return 100.0 * inside / outside


def average_daylight_factor(glass_area, surface_area, transmittance, sky_angle, reflectance, maintenance=1.0):
    """Average daylight factor in percent (BRE/Littlefair): DF = T W theta M / (A (1 - R^2)), with W the glass area,
    A the total area of the room's surfaces (floor, ceiling, walls and windows), T the glass transmittance, theta the
    angle of visible sky in degrees from the middle of the window, R the area-weighted mean reflectance and M a
    maintenance factor."""
    return transmittance * glass_area * sky_angle * maintenance / (surface_area * (1.0 - reflectance ** 2))


def room_cavity_ratio(length, width, cavity_height):
    """Room cavity ratio for the lumen method: 5 h (L + W) / (L W), with h the height from the work plane to the
    luminaires."""
    return 5.0 * cavity_height * (length + width) / (length * width)


def lumen_fixtures(illuminance, area, lumens_per_fixture, cu, llf):
    """Number of luminaires for an average illuminance by the lumen method: E A / (lumens * CU * LLF) (footcandles
    and ft², or lux and m²). Round up to a whole number and a workable layout."""
    return illuminance * area / (lumens_per_fixture * cu * llf)


def lumen_illuminance(n_fixtures, lumens_per_fixture, cu, llf, area):
    """Average maintained illuminance by the lumen method: N * lumens * CU * LLF / A."""
    return n_fixtures * lumens_per_fixture * cu * llf / area


def point_illuminance(intensity, distance, angle=0.0):
    """Illuminance from a point source by the inverse-square and cosine laws: I cos(angle) / d^2 (candelas and feet give
    footcandles; meters give lux); angle in degrees between the light's direction and the surface's normal."""
    return intensity * math.cos(math.radians(angle)) / distance ** 2


# =====================================================================================================================
# acoustics
# =====================================================================================================================
def absorption(surfaces):
    """Total sound absorption in sabins: surfaces is a list of (area, absorption coefficient); sum of S * alpha."""
    return sum(s * a for s, a in surfaces)


def sabine_rt(volume, total_absorption, units='ft'):
    """Reverberation time in seconds by Sabine's formula: 0.049 V / A in feet (ft³ and ft² sabins) or 0.161 V / A in
    meters (units='m')."""
    k = 0.049 if units == 'ft' else 0.161
    return k * volume / total_absorption


def db_add(*levels):
    """The combined sound level of sources in decibels: 10 log10(sum of 10^(L/10)). Two equal sources add 3 dB."""
    if len(levels) == 1 and isinstance(levels[0], (list, tuple)):
        levels = levels[0]
    return 10.0 * math.log10(sum(10 ** (l / 10.0) for l in levels))


def db_distance(level, d1, d2, source='point'):
    """Sound level at distance d2 from a source measured as level at d1, in free field: drops 20 log10(d2/d1)
    (6 dB per doubling) from a point source, or 10 log10(d2/d1) (3 dB per doubling) from a line source."""
    return level - (20.0 if source == 'point' else 10.0) * math.log10(d2 / d1)


def noise_reduction(tl, wall_area, room_absorption):
    """Noise reduction between rooms through a partition: NR = TL - 10 log10(S / A), with S the partition's area and A the
    receiving room's total absorption (sabins, same area units)."""
    return tl - 10.0 * math.log10(wall_area / room_absorption)


_STC_CONTOUR = (-16, -13, -10, -7, -4, -1, 0, 1, 2, 3, 4, 4, 4, 4, 4, 4)


def stc(tl):
    """Sound Transmission Class from transmission loss in dB at the 16 one-third-octave bands from 125 to 4000 Hz
    (ASTM E413): the highest contour (named by its value at 500 Hz) for which the deficiencies below it total at most
    32 dB and no single deficiency exceeds 8 dB."""
    if len(tl) != 16:
        raise ValueError('stc needs 16 transmission-loss values, 125 Hz to 4000 Hz')
    best = None
    for s in range(0, 151):
        d = [max(0.0, s + c - t) for c, t in zip(_STC_CONTOUR, tl)]
        if sum(d) <= 32 + 1e-9 and max(d) <= 8 + 1e-9:
            best = s
    return best


# =====================================================================================================================
# systems and energy
# =====================================================================================================================
def ventilation_oa(people, area, rp, ra):
    """Breathing-zone outdoor airflow in the form of ASHRAE 62.1's ventilation rate procedure: Rp * people + Ra * area
    (cfm, with Rp in cfm per person and Ra in cfm per ft² taken from the standard's table for the space)."""
    return rp * people + ra * area


def duct_velocity(cfm, area_sf):
    """Air velocity in feet per minute: airflow (cfm) / duct area (ft²)."""
    return cfm / area_sf


def duct_area(cfm, velocity_fpm):
    """Duct cross-section area in ft² for an airflow at a velocity: cfm / fpm."""
    return cfm / velocity_fpm


def round_duct_diameter(area_sf):
    """Diameter in inches of a round duct with a given area in ft²."""
    return 12.0 * math.sqrt(4.0 * area_sf / math.pi)


def current(watts, volts, power_factor=1.0, phases=1):
    """Current in amperes: W / (V pf) for single phase, W / (sqrt(3) V pf) for three phase (V line to line)."""
    k = math.sqrt(3.0) if phases == 3 else 1.0
    return watts / (k * volts * power_factor)


def voltage_drop(amps, length_ft, ohms_per_1000ft, phases=1):
    """Voltage drop in a feeder or branch circuit: 2 I R L / 1000 for single phase (out and back), sqrt(3) I R L / 1000
    for three phase, with R the conductor's resistance per 1,000 ft and L the one-way length."""
    k = math.sqrt(3.0) if phases == 3 else 2.0
    return k * amps * ohms_per_1000ft * length_ft / 1000.0


def eui(annual_kbtu, area_sf):
    """Energy use intensity in kBtu per square foot per year."""
    return annual_kbtu / area_sf


def pv_annual_kwh(kw_dc, peak_sun_hours, derate):
    """Annual output of a photovoltaic array: rated kW (DC) * average peak sun hours per day * 365 * derate (the
    whole-system factor for inverter, wiring, soiling and temperature losses)."""
    return kw_dc * peak_sun_hours * 365.0 * derate


def pv_size_kw(annual_kwh, peak_sun_hours, derate):
    """Array size in kW (DC) to produce annual_kwh: annual_kwh / (peak sun hours * 365 * derate)."""
    return annual_kwh / (peak_sun_hours * 365.0 * derate)


# =====================================================================================================================
# egress and accessibility (pass the code's values)
# =====================================================================================================================
def occupant_load(area, area_per_occupant):
    """Design occupant load: floor area / occupant load factor (area per occupant), rounded up to a whole person."""
    return int(math.ceil(area / area_per_occupant - 1e-9))


def egress_width(occupants, inches_per_occupant):
    """Required egress width in inches: occupants * width factor (inches per occupant from the code, for stairways or
    for other egress components). Code minimum widths still apply."""
    return occupants * inches_per_occupant


def ramp_run(rise, slope=1.0 / 12.0):
    """Horizontal run of a ramp for a rise at a slope (rise / slope): a 30 in. rise at 1:12 needs 360 in. (30 ft)."""
    return rise / slope


def ramp_runs(total_rise, max_rise=30.0, slope=1.0 / 12.0):
    """Ramp runs needed for a total rise (inches) when one run may rise at most max_rise (30 in. under the 2010 ADA
    Standards, 405.6, at a slope no steeper than 1:12, 405.2): returns (number of runs, rise per run, run length per
    run, number of intermediate landings)."""
    n = int(math.ceil(total_rise / max_rise - 1e-9))
    per = total_rise / n
    return n, per, per / slope, n - 1


def stair_risers(total_rise, max_riser):
    """Equal risers for a stair: the fewest risers no taller than max_riser (inches, from the code), the riser height
    and the number of treads (one fewer than the risers in a straight flight): (risers, riser_height, treads)."""
    n = int(math.ceil(total_rise / max_riser - 1e-9))
    return n, total_rise / n, n - 1


def stair_comfort(riser, tread):
    """The comfort rule 2R + T (in inches; about 24 to 25 in. feels natural)."""
    return 2 * riser + tread


# =====================================================================================================================
# cost, economics, practice and schedule
# =====================================================================================================================
def escalate(cost, rate, years):
    """A cost escalated at an annual rate (0.04 for 4%) for some years: cost * (1 + rate)^years."""
    return cost * (1.0 + rate) ** years


def present_value(amount, rate, years):
    """Present value of an amount received after some years at a discount rate: amount / (1 + rate)^years."""
    return amount / (1.0 + rate) ** years


def future_value(amount, rate, years):
    """Future value of an amount after some years at a rate: amount * (1 + rate)^years."""
    return amount * (1.0 + rate) ** years


def annuity_pv(payment, rate, years):
    """Present value of a level annual payment at the end of each year for some years:
    payment * (1 - (1 + rate)^-years) / rate."""
    if rate == 0:
        return payment * years
    return payment * (1.0 - (1.0 + rate) ** -years) / rate


def npv(rate, cashflows):
    """Net present value of cash flows at the ends of years 0, 1, 2, ... (cashflows[0] now, usually the negative first
    cost)."""
    return sum(c / (1.0 + rate) ** t for t, c in enumerate(cashflows))


def irr(cashflows, lo=-0.99, hi=1.0):
    """Internal rate of return: the rate at which npv(rate, cashflows) is zero (found by bisection)."""
    f = lambda r: npv(r, cashflows)
    a, b = lo, hi
    while f(a) * f(b) > 0 and b < 1e6:
        b *= 2
    if f(a) * f(b) > 0:
        raise ValueError('no rate makes the net present value zero')
    for _ in range(200):
        m = (a + b) / 2.0
        if f(a) * f(m) <= 0:
            b = m
        else:
            a = m
    return (a + b) / 2.0


def simple_payback(first_cost, annual_savings):
    """Simple payback in years: first cost / annual savings."""
    return first_cost / annual_savings


def discounted_payback(first_cost, annual_savings, rate):
    """Years until discounted savings repay the first cost (fractional within the last year); None if never within
    100 years."""
    paid = 0.0
    for t in range(1, 101):
        pv = annual_savings / (1.0 + rate) ** t
        if paid + pv >= first_cost:
            return t - 1 + (first_cost - paid) / pv
        paid += pv
    return None


def life_cycle_cost(first_cost, annual_cost, rate, years, replacements=(), residual=0.0, escalation=0.0):
    """Life-cycle cost in present value: first cost + the present value of an annual cost (escalating at escalation per
    year, paid at the end of each year) + replacements [(year, cost), ...] - the present value of the residual value at
    the end."""
    tot = float(first_cost)
    for t in range(1, int(years) + 1):
        tot += annual_cost * (1.0 + escalation) ** (t - 1) / (1.0 + rate) ** t
    for y, c in replacements:
        tot += c / (1.0 + rate) ** y
    return tot - residual / (1.0 + rate) ** years


def apply_markups(cost, *rates):
    """A cost with markups applied one after another (each on the running total): apply_markups(100000, 0.10, 0.05) is
    100000 * 1.10 * 1.05. The order matters only when a markup is a fixed amount; percentage markups compound."""
    for r in rates:
        cost *= 1.0 + r
    return cost


def unit_cost_total(items):
    """Total of a unit-cost estimate: items is a list of (quantity, unit cost); returns the sum of quantity * unit cost."""
    return sum(q * c for q, c in items)


def utilization(billable_hours, total_hours):
    """Utilization (chargeable ratio): hours charged to projects / total hours worked (multiply by 100 for percent)."""
    return billable_hours / total_hours


def overhead_rate(indirect_expenses, direct_labor):
    """Overhead rate: total indirect (overhead) expenses / direct labor expense (1.6 means $1.60 of overhead for each
    dollar of direct labor)."""
    return indirect_expenses / direct_labor


def breakeven_multiplier(overhead_rate_):
    """Break-even multiplier on direct labor: 1 + overhead rate (direct labor plus overhead, with no profit)."""
    return 1.0 + overhead_rate_


def net_multiplier(net_operating_revenue, direct_labor):
    """Net multiplier: net operating revenue / direct labor expense (the firm's earned multiplier on its labor)."""
    return net_operating_revenue / direct_labor


def billing_rate(hourly_cost, multiplier):
    """Hourly billing rate: direct hourly salary cost * multiplier."""
    return hourly_cost * multiplier


def profit_margin(profit, net_operating_revenue):
    """Profit as a fraction of net operating revenue (multiply by 100 for percent)."""
    return profit / net_operating_revenue


def earned_value(pv, ev, ac, bac=None):
    """Earned-value measures from planned value (PV), earned value (EV) and actual cost (AC): cost variance EV - AC,
    schedule variance EV - PV, CPI = EV / AC, SPI = EV / PV, and with the budget at completion (BAC) the estimate at
    completion BAC / CPI and the variance at completion BAC - EAC."""
    out = {'CV': ev - ac, 'SV': ev - pv, 'CPI': ev / ac, 'SPI': ev / pv}
    if bac is not None:
        out['EAC'] = bac / out['CPI']
        out['VAC'] = bac - out['EAC']
    return out


def payment_application(scheduled_values, percent_complete, stored=0.0, retainage=0.10, previous=0.0,
                        change_orders=0.0, stored_retainage=None):
    """A contractor's application for payment in the form of AIA G702 and its continuation sheet G703.

    scheduled_values and percent_complete are lists (percents 0-100) for the lines of the schedule of values; stored is
    the value of materials presently stored; retainage is the fraction withheld from completed work (and from stored
    materials, unless stored_retainage gives another fraction); previous is the total of previous certificates for
    payment; change_orders is the net change to the contract sum. Returns a dict: contract_sum (G702 line 3),
    completed (work completed to date), completed_and_stored (line 4), retainage (line 5), earned_less_retainage
    (line 6), current_payment_due (line 8) and balance_to_finish (line 9, which includes retainage)."""
    if len(scheduled_values) != len(percent_complete):
        raise ValueError('one percent complete for each scheduled value')
    contract = sum(scheduled_values) + change_orders
    done = sum(v * p / 100.0 for v, p in zip(scheduled_values, percent_complete))
    total = done + stored
    ret = done * retainage + stored * (retainage if stored_retainage is None else stored_retainage)
    earned = total - ret
    return {'contract_sum': contract, 'completed': done, 'completed_and_stored': total, 'retainage': ret,
            'earned_less_retainage': earned, 'current_payment_due': earned - previous,
            'balance_to_finish': contract - earned}


def cpm(activities):
    """Critical path method for activities on nodes: activities is {name: (duration, [predecessors])}. Returns
    {'duration': project length, 'critical': [names on the critical path in order], 'times': {name: {'ES', 'EF', 'LS',
    'LF', 'float'}}} with finish-to-start links and no lags."""
    acts = {k: (float(v[0]), list(v[1])) for k, v in activities.items()}
    for k, (d, pre) in acts.items():
        for p in pre:
            if p not in acts:
                raise ValueError('%r lists a predecessor %r that is not an activity' % (k, p))
    order, seen, temp = [], set(), set()

    def visit(n):
        if n in seen:
            return
        if n in temp:
            raise ValueError('the activities form a loop through %r' % n)
        temp.add(n)
        for p in acts[n][1]:
            visit(p)
        temp.discard(n)
        seen.add(n)
        order.append(n)
    for n in acts:
        visit(n)
    T = {}
    for n in order:
        es = max([T[p]['EF'] for p in acts[n][1]] or [0.0])
        T[n] = {'ES': es, 'EF': es + acts[n][0]}
    dur = max(t['EF'] for t in T.values())
    succ = {n: [m for m in acts if n in acts[m][1]] for n in acts}
    for n in reversed(order):
        lf = min([T[s]['LS'] for s in succ[n]] or [dur])
        T[n]['LF'] = lf
        T[n]['LS'] = lf - acts[n][0]
        T[n]['float'] = T[n]['LS'] - T[n]['ES']
    crit = [n for n in order if abs(T[n]['float']) < 1e-9]
    crit.sort(key=lambda n: (T[n]['ES'], T[n]['EF']))
    return {'duration': dur, 'critical': crit, 'times': T}
'''


def _install_building():
    if 'building' in sys.modules:
        return
    m = types.ModuleType('building')
    m.__file__ = 'building.py'
    exec(compile(BUILDING_SRC, 'building.py', 'exec'), m.__dict__)
    sys.modules['building'] = m


_install_building()
# ---------- end building ----------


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
