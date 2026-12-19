"""Check every drawing in a generator dump with the validator's own rules (toolkit/drawfmt.py): hotspot drawings with
their answers, and figures embedded in prompts, solutions and hints. usage: python3 gen_drawcheck.py DUMP.json"""
import json, re, sys
sys.path.insert(0, '/home/claude/architecture/toolkit')
import drawfmt
items = json.load(open(sys.argv[1]))
bad, n = 0, 0
seen = set()
for it in items:
    figs = []
    for fld in ['prompt', 'solution'] + ['hints']:
        v = it.get(fld)
        for t in (v if isinstance(v, list) else [v] if v else []):
            figs += re.findall(r'```drawingjson\n(.*?)\n```', t, re.S)
    checks = [(json.loads(f), None) for f in figs]
    if it['type'] == 'hotspot':
        checks.append((it['drawing'], it['answer']))
    for d, ans in checks:
        n += 1
        for lvl, msg in drawfmt.check(d, ans):
            key = (it['id'], msg[:60])
            if lvl == 'error' or (ans is not None and 'cover' in msg) or 'overlap' in msg:
                bad += 1
                if key not in seen and len(seen) < 60:
                    seen.add(key)
                    print('FAIL', it['id'], it['seed'], (it.get('meta') or {}).get('kind'), lvl, msg)
print(f'drawings checked: {n}; problems: {bad}')
