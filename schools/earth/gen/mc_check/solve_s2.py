from mclib import *
S.clear(); C.clear()
def rock(p):
    m = re.search(r'consists of (\d+)% (.+?) and (\d+)% (.+?) by weight\.', p); a, P, b, Q = float(m.group(1)), m.group(2), float(m.group(3)), m.group(4); assert a + b == 100
    e = float(re.search(r'the eutectic lies at (\d+)% ', p).group(1)); t = re.search(r'the eutectic lies at \d+% (\w+) and ([\d,]+) °C', p); assert t.group(1) in Q and 'above ' + t.group(2) + ' °C' in p
    return a, P, b, Q, e
@solver('S2-03', 'what is left')
def f(p, ch):
    a, P, b, Q, e = rock(p); assert b != e
    # melt x kg of eutectic liquid from 100 kg: P lasts a/(100-e), Q lasts b/e; the one with the smaller supply runs out
    left = P if a / (100 - e) > b / e else Q
    return ch.index('Crystals of %s in a liquid with %d%% %s' % (left, e, Q)), ('close to the eutectic' if abs(b - e) < 2 and False else None)
@checks('S2-03', 'what is left')
def f(p, ch, k, s):
    a, P, b, Q, e = rock(p); m = re.search(r'The rock has more (.+?) than that, so (.+?) runs out first(, although there was more of it in the rock)?\.', s); left, gone, al = m.groups()
    if {left, gone} != {P, Q} or 'Crystals of %s in a liquid with %d%% %s' % (left, e, Q) != ch[k]: return 'names'
    am = {P: a, Q: b}
    if bool(al) != (am[gone] > am[left]): return 'says "although there was more of it in the rock", but the rock holds %d%% %s and %d%% %s' % (a, P, b, Q) if al else 'leaves out that there was more of it'
    if '%d%% %s and %d%% %s. The rock' % (100 - e, P, e, Q) not in s or 'composition of the rock, %d%% %s' % (b, Q) not in s: return 'numbers'

@solver('S2-05', 'two lavas')
def f(p, ch):
    t1, n1, F1, t2, n2, dt, dn = map(float, re.search(r'first holds ([\d.]+) ppm of thorium and ([\d.]+) ppm of nickel, and it formed when (\d+)% .*? second holds ([\d.]+) ppm of thorium and ([\d.]+) ppm of nickel\. Take \$D = ([\d.]+)\$ for thorium and \$D = ([\d.]+)\$ for nickel', p).groups())
    err = []
    for c in ch:
        m = re.search(r'until (\d+)% of it was left', c)
        if m: x = float(m.group(1)) / 100; r = [x ** (dt - 1), x ** (dn - 1)]
        else:
            m = re.search(r'(less|more) the second time, (\d+)% instead of (\d+)%', c); f2 = float(m.group(2)) / 100; assert float(m.group(3)) == F1 and (f2 * 100 < F1) == (m.group(1) == 'less'); B = lambda D, F: 1 / (D + F * (1 - D)); r = [B(dt, f2) / B(dt, F1 / 100), B(dn, f2) / B(dn, F1 / 100)]
        err.append(max(abs(t1 * r[0] / t2 - 1), abs(n1 * r[1] / n2 - 1)))
    o = sorted(range(4), key=lambda i: err[i]); assert err[o[0]] < .05, err
    return o[0], ('near %s' % err if err[o[1]] < .12 else None)
@checks('S2-05', 'two lavas')
def f(p, ch, k, s):
    t1, n1, F1, t2, n2, dt, dn = map(float, re.search(r'first holds ([\d.]+) ppm of thorium and ([\d.]+) ppm of nickel, and it formed when (\d+)% .*? second holds ([\d.]+) ppm of thorium and ([\d.]+) ppm of nickel\. Take \$D = ([\d.]+)\$ for thorium and \$D = ([\d.]+)\$ for nickel', p).groups()); B = lambda D, F: 1 / (D + F * (1 - D))
    if abs(float(re.search(r'= ([\d.]+)\$ times', s).group(1)) - t2 / t1) > .0051: return 'factor'
    m = re.search(r'Crystals do that when (\d+)% of the magma is left, and they pull nickel down to \$.*? = ([\d.]+)\$ ppm, as found\. Melting (\d+)% instead of (\d+)% would raise thorium about as much but leave nickel near (\d+) ppm', s)
    if m:
        a, x, b, c, y = map(float, m.groups())
        if 'until %d%%' % a not in ch[k] or x != n2 or c != F1 or not any('less the second time, %d%%' % b in q for q in ch) or abs(y - n1 * B(dn, b / 100) / B(dn, F1 / 100)) > .51 or abs(B(dt, b / 100) / B(dt, F1 / 100) / (t2 / t1) - 1) > .12: return 'settling: numbers'
    else:
        b, c, x, a, y = map(float, re.search(r'Melting (\d+)% instead of (\d+)% does that, .*?: ([\d.]+) ppm, as found\. Crystals would raise thorium as much when (\d+)% of the magma was left, but they would pull nickel down to about (\d+) ppm', s).groups())
        if 'less the second time, %d%%' % b not in ch[k] or x != n2 or c != F1 or not any('until %d%%' % a in q for q in ch) or abs(y - n1 * (a / 100) ** (dn - 1)) > .51 or abs((a / 100) ** (dt - 1) / (t2 / t1) - 1) > .05: return 'melting: numbers'
if __name__ == '__main__': cli()
