from mclib import *

def sci(t):
    """value of TeX number such as 6.7\\times10^{-4} or 0.0045 or 14"""
    t = t.strip().replace('{,}', '')
    m = re.match(r'^(-?[\d.]+)(?:\\times\s*10\^\{?(-?\d+)\}?)?$', t)
    if not m: raise ValueError('number ' + t)
    return float(m.group(1)) * 10 ** int(m.group(2) or 0)

def form(t):
    """TeX formula to plain: \\text{Pb(NO}_3\\text{)}_2 -> Pb(NO3)2 ; charges kept as ^2+"""
    t = t.replace('(g)', '').replace('\\,', '').replace(' ', '')
    t = re.sub(r'\\text\{([^}]*)\}', r'\1', t)
    t = re.sub(r'_\{?(\d+)\}?', r'\1', t)
    t = re.sub(r'\^\{([^}]*)\}', r'^\1', t)
    return t

def side(s):
    out = {}
    for term in re.split(r'\)\s*\+\s*', s + ''):
        term = term.strip()
        if not term: continue
        m = re.match(r'^(\d*)\s*(?:\\,)?\s*(.*)$', term)
        c = int(m.group(1) or 1)
        f = form(m.group(2)).replace('(g', '').replace('(g)', '')
        out[f] = c
    return out

SPLIT = lambda a: a
def reaction(tx):
    l, r = tx.split('\\rightleftharpoons')
    return side(l.replace('(g)', ')').replace('))', ')')), side(r.replace('(g)', ')'))

@solver('C9-04', 'Q and direction')
def f(p, ch):
    m = re.search(r'For \$(.+?)\$, \$K_c = ([^$]+)\$', p)
    lhs, rhs = m.group(1).split('\\rightleftharpoons')
    def sd(s):
        o = {}
        for t in s.split(' + '):
            t = t.strip()
            mm = re.match(r'^(\d+)?(?:\\,)?(.*?)\(g\)$', t)
            assert mm, t
            o[form(mm.group(2))] = int(mm.group(1) or 1)
        return o
    R, P = sd(lhs), sd(rhs)
    K = sci(m.group(2))
    conc = {form(a): float(b) for a, b in re.findall(r'\[((?:\\text\{[^}]*\}|_\{?\d+\}?)+)\] = ([\d.]+)\\ \\text\{M\}', p)}
    assert set(conc) == set(R) | set(P), (conc, R, P)
    # each equation must balance (atoms)
    def atoms(f):
        o = collections.Counter()
        def go(s, k):
            i = 0
            while i < len(s):
                if s[i] == '(':
                    d = 1; j = i + 1
                    while d:
                        d += (s[j] == '(') - (s[j] == ')'); j += 1
                    mm = re.match(r'\d+', s[j:]); n = int(mm.group()) if mm else 1
                    go(s[i + 1:j - 1], k * n); i = j + (len(mm.group()) if mm else 0)
                else:
                    mm = re.match(r'([A-Z][a-z]?)(\d*)', s[i:]); o[mm.group(1)] += k * int(mm.group(2) or 1); i += len(mm.group())
        go(f, 1); return o
    tl, tr = collections.Counter(), collections.Counter()
    for f_, c in R.items():
        for a, n in atoms(f_).items(): tl[a] += c * n
    for f_, c in P.items():
        for a, n in atoms(f_).items(): tr[a] += c * n
    assert tl == tr, ('unbalanced', R, P)
    Q = 1.0
    for f_, c in P.items(): Q *= conc[f_] ** c
    for f_, c in R.items(): Q /= conc[f_] ** c
    want = ('<', 'products') if Q < K else ('>', 'reactants')
    hits = [i for i, c in enumerate(ch) if ('Q %s K_c' % want[0]) in c and ('toward the ' + want[1]) in c]
    assert len(hits) == 1
    note = None if abs(math.log(Q / K)) > math.log(1.3) else 'Q and K within 30%%: %g %g' % (Q, K)
    return (hits[0], note)

@checks('C9-04', 'Q and direction')
def f(p, ch, k, s):
    m = re.search(r'= ([^=$]+)\$, which is (less|greater) than \$K_c = ([^$]+)\$\. The reaction runs toward the (\w+) until', s)
    q, K = sci(m.group(1)), sci(m.group(3))
    if (q < K) != (m.group(2) == 'less'): return 'comparison word'
    if (m.group(2) == 'less') != (m.group(4) == 'products'): return 'direction'
    if ('<' in ch[k]) != (m.group(2) == 'less') or m.group(4) not in ch[k]: return 'marked choice does not fit solution'
    # value of Q recomputed from the fraction printed
    fr = re.search(r'= \\dfrac\{((?:\([\d.]+\)(?:\^\d)?)+)\}\{((?:\([\d.]+\)(?:\^\d)?)+)\} =', s)
    pr = lambda t: math.prod(float(a) ** int(b or 1) for a, b in re.findall(r'\(([\d.]+)\)(?:\^(\d))?', t))
    v = pr(fr.group(1)) / pr(fr.group(2))
    if abs(v - q) > 0.006 * q: return 'Q printed %g, fraction gives %g' % (q, v)

# ions that each salt gives: worked out from formulas and valences
ANIONS = {'NO3': -1, 'Cl': -1, 'Br': -1, 'I': -1, 'F': -1, 'OH': -1, 'SO4': -2, 'CO3': -2, 'CrO4': -2, 'S': -2, 'PO4': -3, 'C2H3O2': -1, 'IO3': -1, 'C2O4': -2, 'SCN': -1}
def ions(f):
    """(cation, n, anion, m) of a simple salt formula"""
    for a in sorted(ANIONS, key=len, reverse=True):
        m = re.match(r'^(.+?)(\d*)\(' + a + r'\)(\d+)$', f) or re.match(r'^(.+?)(\d*)' + a + r'(\d*)$', f)
        if m and re.match(r'^(NH4|\(NH4\)|[A-Z][a-z]?|Hg2)$', m.group(1)):
            return m.group(1).strip('()'), int(m.group(2) or 1), a, int(m.group(3) or 1)
    raise ValueError('salt ' + f)

@solver('C9-08', 'precipitate or not')
def f(p, ch):
    m = re.match(r'^\$([\d.]+)\\ \\text\{mL\}\$ of \$([^$]+?)\\ \\text\{M\}\$ \$([^$]+)\$ is mixed with \$([\d.]+)\\ \\text\{mL\}\$ of \$([^$]+?)\\ \\text\{M\}\$ \$([^$]+)\$\. For ([^,]+), \$([^$]+)\$, \$K_\{sp\} = ([^$]+)\$\. What happens\?$', p)
    V1, c1, s1, V2, c2, s2, name, salt, K = float(m.group(1)), sci(m.group(2)), form(m.group(3)), float(m.group(4)), sci(m.group(5)), form(m.group(6)), m.group(7), form(m.group(8)), sci(m.group(9))
    C1, n1, A1, m1 = ions(s1); C2, n2, A2, m2 = ions(s2); Cc, nc, Aa, na = ions(salt)
    assert C1 == Cc and A2 == Aa, (s1, s2, salt)
    cat = c1 * n1 * V1 / (V1 + V2); an = c2 * m2 * V2 / (V1 + V2)
    Q = cat ** nc * an ** na
    want = ('>', 'so a precipitate forms') if Q > K else ('<', 'so no precipitate forms')
    hits = [i for i, c in enumerate(ch) if ('Q %s K_{sp}' % want[0]) in c and want[1] in c]
    assert len(hits) == 1
    note = None if abs(math.log(Q / K)) > math.log(1.5) else 'Q and Ksp close %g %g' % (Q, K)
    # would the other pair of ions precipitate too? (the salt left in solution must be soluble): flag unknown counter-ions
    return hits[0], note

@checks('C9-08', 'precipitate or not')
def f(p, ch, k, s):
    m = re.search(r'= ([^=$]+)\$, which is (less|greater) than \$K_\{sp\} = ([^$]+)\$, so (.*)$', s)
    q, K = sci(m.group(1)), sci(m.group(3))
    if (q < K) != (m.group(2) == 'less'): return 'comparison word'
    prec = 'precipitates.' in m.group(4) and 'nothing' not in m.group(4)
    if prec != (m.group(2) == 'greater'): return 'outcome'
    if ('>' in ch[k]) != prec or ('no precipitate' in ch[k]) == prec: return 'marked'

if __name__ == '__main__': cli()
