"""Physical sense of every invented sounding in the lessons: the curves drawn on skew-T frames and the tables that list
pressure with temperature. Prints layers in which the temperature falls faster than 11 deg C per km (only the first few tens of
meters over hot ground do that), dew points above the temperature, and heights that do not fit their pressures within 5%.
A hit is a defect unless the text says why. usage: python3 tests/sounding_audit.py [CODE ...]"""
import glob
import json
import math
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def at(profile, p):
    for (pa, ta), (pb, tb) in zip(profile, profile[1:]):
        if pa >= p >= pb:
            f = math.log(pa / p) / math.log(pa / pb) if pa != pb else 0
            return ta + f * (tb - ta)
    return None


def layers(profile):
    """(p low, p high, lapse in deg C per km, meters) of each layer of [(p, T)] from the ground up."""
    for (pa, ta), (pb, tb) in zip(profile, profile[1:]):
        if pa > pb:
            dz = 287.0 * ((ta + tb) / 2 + 273.15) / 9.81 * math.log(pa / pb)
            yield pa, pb, 1000 * (ta - tb) / dz, dz


def judge(where, profile, name='temperature', ground=None):
    out = []
    ground = ground or profile[0][0]
    for pa, pb, lapse, dz in layers(profile):
        if lapse > 11.0 and dz > 60 and not (pa >= ground - 1 and dz < 150):
            out.append('%s: the %s falls %.1f deg C per km between %g and %g hPa' % (where, name, lapse, pa, pb))
    return out


def drawings(path, text):
    for m in re.finditer(r'```drawing\n(.*?)\n```', text, re.S):
        if not re.search(r'^\s*skewt\b', m.group(1), re.M):
            continue
        line0 = text[:m.start()].count('\n') + 2
        curves = []
        for k, line in enumerate(m.group(1).split('\n')):
            if re.match(r'\s*(pline|curve)\b', line):
                pts = [(float(p), float(t)) for t, p in re.findall(r'@(-?[\d.]+),([\d.]+)', line)]
                pts.sort(reverse=True)
                if len(pts) >= 4:
                    curves.append((line0 + k, pts))
        yield line0, curves


def tables(text):
    for m in re.finditer(r'(?:^\|.*\|[ \t]*\n){3,}', text, re.M):
        rows = [[c.strip() for c in r.strip().strip('|').split('|')] for r in m.group(0).strip().split('\n')]
        head = [h.lower() for h in rows[0]]
        ip = next((i for i, h in enumerate(head) if 'hpa' in h and 'vapor' not in h), None)
        if ip is None:
            continue
        num = lambda c: (lambda q: float(q.group(0)) if q else None)(re.match(r'-?[\d.]+', c.replace('−', '-').replace(',', '').strip('*~ ')))
        it = next((i for i, h in enumerate(head) if 'temperature' in h and 'dew' not in h and 'potential' not in h and 'virtual' not in h and 'c' in h), None)
        idw = next((i for i, h in enumerate(head) if 'dew' in h), None)
        iz = next((i for i, h in enumerate(head) if ('height' in h or 'altitude' in h) and re.search(r'\((m|km)\)|, (m|km)\b', h)), None)
        good = [r for r in rows[2:] if len(r) == len(head) and num(r[ip]) is not None]
        yield text[:m.start()].count('\n') + 1, good, num, ip, it, idw, iz, head


def main(codes):
    if not codes:
        codes = [c['code'] for c in json.load(open(os.path.join(ROOT, 'work', 'courses_raw.json'), encoding='utf-8')) if not c.get('reusedFrom')]
    seen, out = 0, []
    for code in codes:
        for path in sorted(glob.glob(os.path.join(ROOT, 'content', code, '*.txt'))):
            text = open(path, encoding='utf-8').read()
            name = code + ' ' + os.path.basename(path)[:-4]
            for line0, curves in drawings(path, text):
                def left_of(c, d):       # c lies to the left of d all the way up: c is the dew point that goes with the temperature d
                    both = [(at(c, p), at(d, p)) for p in range(100, 1051, 25)]
                    both = [(x, y) for x, y in both if x is not None and y is not None]
                    return len(both) >= 3 and all(x <= y + 0.3 for x, y in both) and sum(y - x for x, y in both) > 1
                for line, pts in curves:
                    if any(left_of(pts, other) for _, other in curves if other is not pts):
                        continue
                    seen += 1
                    out += judge('%s line %d' % (name, line), pts, 'curve')
            for line, rows, num, ip, it, idw, iz, head in tables(text):
                if it is None or len(rows) < 3:
                    continue
                prof = [(num(r[ip]), num(r[it])) for r in rows if num(r[it]) is not None]
                if len(prof) < 3 or len({p for p, _ in prof}) < len(prof):
                    continue
                seen += 1
                prof.sort(reverse=True)
                out += judge('%s line %d' % (name, line), prof)
                for r in rows:
                    if idw is not None and num(r[idw]) is not None and num(r[it]) is not None and num(r[idw]) > num(r[it]) + 1e-9:
                        out.append('%s line %d: a dew point of %s above the temperature of %s' % (name, line, r[idw], r[it]))
                if iz is not None:
                    unit = 1000 if 'km' in head[iz] else 1
                    pz = sorted([(num(r[ip]), num(r[it]), num(r[iz]) * unit) for r in rows if num(r[iz]) is not None and num(r[it]) is not None], reverse=True)
                    for a, b in zip(pz, pz[1:]):
                        dz = 287.0 * ((a[1] + b[1]) / 2 + 273.15) / 9.81 * math.log(a[0] / b[0])
                        if abs(b[2] - a[2]) > 200 and abs(dz - (b[2] - a[2])) > 0.05 * dz:
                            out.append('%s line %d: %g to %g hPa is %d m thick by its temperatures, %d m in the table' % (name, line, a[0], b[0], dz, b[2] - a[2]))
    print('\n'.join(out))
    print('%d soundings read; %d things to look at' % (seen, len(out)))


if __name__ == '__main__':
    main(sys.argv[1:])
