"""Compare each course embedded in the built site with build/<CODE>.json (ignoring the Try-it fence marking)."""
import json, re, html, glob, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
page = open(f'{ROOT}/site/earth-and-climate-learning-foundation.html', encoding='utf-8').read()
blocks = dict(re.findall(r'<script type="application/json" id="course-([A-Z0-9]+)">(.*?)</script>', page, re.S))
def unsafe(s):
    # build_site.safe_json escapes '<' as \u003c etc. json.loads undoes that.
    return json.loads(s)
def norm(o):
    s = json.dumps(o, ensure_ascii=False, sort_keys=True)
    return s.replace('```python-run\\n', '```python\\n')
bad, n = [], 0
for code, blob in sorted(blocks.items()):
    f = f'{ROOT}/build/{code}.json'
    if not os.path.exists(f):
        bad.append((code, 'no build json')); continue
    a = norm(unsafe(blob)); b = norm(json.load(open(f, encoding='utf-8')))
    n += 1
    if a != b:
        # find first difference
        i = next(i for i in range(min(len(a), len(b))) if a[i] != b[i]) if a[:min(len(a),len(b))] != b[:min(len(a),len(b))] else min(len(a), len(b))
        bad.append((code, a[max(0,i-80):i+80], b[max(0,i-80):i+80]))
print('courses in site:', len(blocks), 'compared:', n)
for x in bad:
    print('DIFF', x[0]); [print('  site :', x[1]), print('  build:', x[2])] if len(x) == 3 else print('  ', x[1])
print('all match' if not bad else f'{len(bad)} differ')
raise SystemExit(1 if bad else 0)
