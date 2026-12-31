"""Evaluate every printed equality of numbers in the lessons' formulas: does the left side, as printed, give the right side to the
last figure printed? It finds a divisor without its parentheses, a slipped power of ten, and a rounded step that is not what the
solution goes on with. A hit is not always a defect: a side may carry units that change its size, or a value kept unrounded from
the step before (then say so in the text, or print one more figure). Differences up to one unit of the last figure are let pass,
and so are powers of ten, which are nearly always changes of units.

usage: python3 tests/equality_audit.py [CODE ...]         (no arguments: every course written for this school)
       python3 tests/equality_audit.py --gen [CODE ...]   the solutions of the fresh problems, 60 of each lesson"""
import glob, json, os, re, subprocess, sys, tempfile
from math import *

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def topy(s):
    s=s.replace('{,}','').replace('\\,','').replace('\\ ','').replace('\\;','').replace('−','-').replace('\\left','').replace('\\right','')
    s=re.sub(r'\\(?:mathrm|text)\{(?:[^{}]|\{[^{}]*\})*\}(?:\^(?:\{[^{}]*\}|-?\d))?','',s)      # units, with their exponents
    s=s.replace('\\tfrac','\\frac').replace('\\dfrac','\\frac')
    s=re.sub(r'\\frac(\d)(\d)',r'((\1)/(\2))',s)
    for _ in range(6):
        s=re.sub(r'\\frac\{([^{}]*)\}\{([^{}]*)\}',r'((\1)/(\2))',s); s=re.sub(r'\\sqrt\{([^{}]*)\}',r'sqrt(\1)',s)
    s=re.sub(r'\\sqrt\s*(\d+(?:\.\d+)?)',r'sqrt(\1)',s)
    s=re.sub(r'\\(sin|cos|tan)\s*(-?[\d.]+)\s*\^\\circ',r'\1(radians(\2))',s); s=re.sub(r'(\d|\))\s*\^\\circ',r'\1',s)
    s=re.sub(r'\\arctan\(([^()]*)\)',r'degrees(atan(\1))',s)
    s=s.replace('\\times','*').replace('\\cdot','*'); s=re.sub(r'\^\{([^{}]*)\}',r'**(\1)',s); s=re.sub(r'\^(\d)',r'**\1',s)
    s=re.sub(r'(\d)\s*(?=sqrt|sin|cos|tan|degrees|\()',r'\1*',s); s=re.sub(r'\)\s*(?=\(|sqrt|\d)',r')*',s)
    return s
def val(s):
    s=topy(s).strip().rstrip('%').strip().rstrip('\\').strip()
    if not s or not re.fullmatch(r'[\d\s.+\-*/(),]*|(?:[\d\s.+\-*/(),]|sqrt|sin|cos|tan|radians|degrees|atan)+',s) or not re.search(r'\d',s): return None
    try: return float(eval(s))
    except Exception: return None
def last(s):   # size of the last printed place of a plain number
    s=re.sub(r'\\(?:mathrm|text|operatorname)\{(?:[^{}]|\{[^{}]*\})*\}',' ',s)          # units, with their exponents
    s=re.sub(r'\^(\d)(?!\d)',r'^{\1}',s)
    t=s.replace('{,}','').strip().rstrip('%\\').strip().replace('^\\circ','').strip()
    t=t.lstrip('+')
    m=re.fullmatch(r'-?(\d+)(?:\.(\d+))?(?:\s*\\times\s*10\^\{(-?\d+)\})?',t)
    if not m: return None
    zeros=len(m[1])-len(m[1].rstrip('0')) if not m[2] and not m[3] and len(m[1])>=2 and m[1].strip('0') else 0        # 2,280 may stand for 2,278
    return 10**(zeros-len(m[2] or ''))*10**int(m[3] or 0)
UNIT=[0.505]      # half a unit of the last printed place: the printed values themselves must give the printed result; --loose allows a whole unit

def check(text,where):
    n=bad=0
    for m in re.finditer(r'\$\$?([^$]+)\$\$?',text):
        parts=[p for p in re.split(r'(?<![<>\\])=|\\approx',m[1])]
        vals=[val(p) for p in parts]
        for i in range(len(parts)-1):
            if vals[i] is None or vals[i+1] is None: continue
            L,Rt=vals[i],vals[i+1]
            if '%' in parts[i+1] and '%' not in parts[i]: L*=100
            if '\\mathrm{C}' in parts[i] and '^\\circ' in parts[i]: continue           # degrees Celsius turned into kelvins
            n+=1
            if L==0 or Rt==0: continue
            k=round(log10(abs(L/Rt)))
            if k and abs(L/Rt/10**k-1)<0.02: continue                            # a change of units: read those by eye
            u=last(parts[i+1]) or 0.002*abs(L)                                   # a product with rounded factors: within 0.2%
            if abs(L-Rt)>UNIT[0]*u+1e-9*abs(L):
                bad+=1; print('  ',where,'|',m[1][:150],'| left',round(vals[i],6),'right',vals[i+1])
    return n,bad

def main(argv):
    gen = '--gen' in argv
    if '--loose' in argv: UNIT[0] = 1.02
    codes = [a for a in argv if not a.startswith('--')] or [c['code'] for c in json.load(open(os.path.join(ROOT, 'work', 'courses_raw.json'), encoding='utf-8')) if not c.get('reusedFrom')]
    N = B = 0
    if gen:
        out = tempfile.mktemp(suffix='.json')
        parts = [p for p in (os.path.join(ROOT, 'src', 'gen', 'part_%s.js' % c.lower()) for c in codes) if os.path.exists(p)]
        subprocess.run(['node', os.path.join(ROOT, 'gen', 'gen_dump.js'), '60', out] + parts, check=True, capture_output=True)
        told = {}
        for it in json.load(open(out, encoding='utf-8'))['items']:
            k = it['id'] + ' ' + str(it['meta'].get('kind'))
            told[k] = told.get(k, 0) + 1
            a, b = check(it['solution'], k + ' seed ' + str(it['seed'])) if told[k] <= 6 else (0, 0)
            N += a
            B += b
        os.unlink(out)
    else:
        for c in codes:
            for f in sorted(glob.glob(os.path.join(ROOT, 'content', c, '*.txt'))):
                for i, l in enumerate(open(f, encoding='utf-8').read().split('\n'), 1):
                    a, b = check(l, '%s %s line %d' % (c, os.path.basename(f)[:-4], i))
                    N += a
                    B += b
    print('%d equalities read; %d to look at' % (N, B))


if __name__ == '__main__':
    main(sys.argv[1:])
