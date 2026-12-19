"""Find drawings whose words collide: two labels, texts or dimension texts whose boxes overlap, as the page places them
(src/app_draw.js). usage: python3 overlap_scan.py build/C7.json [...]   or   python3 overlap_scan.py DUMP.json (a generator dump)
Prints one line per collision: where the drawing is, the two words, and how much of the smaller box they share."""
import json, math, re, sys
sys.path.insert(0, '/home/claude/architecture/toolkit')
from drawfmt import text_collisions as collisions


def drawings(obj, where):
    if isinstance(obj, dict):
        if obj.get('type') == 'hotspot' and isinstance(obj.get('drawing'), dict):
            yield where, obj['drawing']
        for k, v in obj.items():
            yield from drawings(v, where + '/' + str(k))
    elif isinstance(obj, list):
        for k, v in enumerate(obj):
            yield from drawings(v, where + '/' + str(k))
    elif isinstance(obj, str) and 'drawingjson' in obj:
        for m in re.finditer(r'```drawingjson\n(.*?)\n```', obj, re.S):
            yield where, json.loads(m.group(1))


if __name__ == '__main__':
    n = bad = 0
    for path in sys.argv[1:]:
        data = json.load(open(path))
        for where, d in drawings(data, path.split('/')[-1]):
            n += 1
            for a, b, f in collisions(d):
                bad += 1
                print(f'{where}: {a!r} and {b!r} overlap ({100 * f:.0f}% of the smaller)')
    print(f'drawings: {n}; collisions: {bad}')
