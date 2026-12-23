"""Parse the drawing language used for figures and hotspot items in Architecture lessons.

A drawing is a fenced block:

    ```drawing
    size 400 260
    title Wall section at the floor line
    rect brick 20 20 40 200 fill=brick
    rect cavity 60 20 15 200
    rect sheathing 75 20 8 200 fill=plywood
    text 200 250 "SECTION" size=12 anchor=middle
    ```

Coordinates are drawing units with the origin at the top left and y increasing downward (as on a sheet of paper);
the figure is scaled to fit the page. One shape per line:

    size W H                                   required, first line: the drawing's width and height
    title TEXT                                 optional caption shown under the figure
    scale TEXT                                 optional scale note (for example 1/4" = 1'-0")
    rect   [ID] X Y W H        [options]       a rectangle (a layer, a room, a member)
    poly   [ID] X,Y X,Y X,Y ...[options]       a closed polygon (at least three points; X Y X Y ... also works)
    pline  [ID] X,Y X,Y ...    [options]       an open polyline (at least two points)
    circle [ID] CX CY R        [options]       a circle (a column, a pipe, a fixture)
    line   [ID] X1 Y1 X2 Y2    [options]       a line
    arrow  X1 Y1 X2 Y2                         a leader with an arrowhead at X2 Y2
    text   [ID] X Y "TEXT"     [size=N] [anchor=start|middle|end] [rot=DEG]
    dim    X1 Y1 X2 Y2 "TEXT"  [off=N]         a dimension line between two points, offset by off
    door   [ID] X Y W ROT      [swing=left|right]   a plan door: hinge at X Y, leaf W long, rotated ROT degrees
    window X1 Y1 X2 Y2                         a plan window in a wall, between two points
    stair  [ID] X Y W H N      [dir=up|down|left|right]   N treads in a W by H box, with a direction arrow
    north  X Y R                               a north arrow of radius R pointing up the sheet
    grid   X1 Y1 X2 Y2 STEP                    light reference grid lines
    zone   ID X Y W H                          an invisible rectangle that can be clicked (hotspot answers)

Options: fill=NAME (none, white, solid, dark, brick, concrete, cmu, stone, earth, gravel, wood, plywood, insulation,
rigid, gypsum, steel, glass, water, membrane), weight=1|2|3|4 (line weight, thin to heavy), dash (a dashed hidden
line), center (a center line), label="TEXT" (text written at the middle of a rect, poly or circle).
An ID is a word that starts with a letter (letters, digits, - and _). Shapes with an ID can be named as hotspot answers.
"""
import math
import re

FILLS = {'none', 'white', 'solid', 'dark', 'brick', 'concrete', 'cmu', 'stone', 'earth', 'gravel', 'wood', 'plywood',
         'insulation', 'rigid', 'gypsum', 'steel', 'glass', 'water', 'membrane'}
ID_RE = re.compile(r'^[A-Za-z][A-Za-z0-9_-]*$')
NUM_RE = re.compile(r'^-?\d+(\.\d+)?$')
PT_RE = re.compile(r'^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$')
CLICKABLE = {'rect', 'poly', 'circle', 'zone'}
NEEDS = {'rect': 4, 'circle': 3, 'line': 4, 'arrow': 4, 'text': 2, 'dim': 4, 'door': 4, 'window': 4, 'stair': 5, 'north': 3,
         'grid': 5, 'zone': 4}
ALLOWS_ID = {'rect', 'poly', 'pline', 'circle', 'line', 'text', 'door', 'stair', 'zone'}
OPTIONS = {'fill', 'weight', 'label', 'size', 'anchor', 'rot', 'off', 'swing', 'dir'}
FLAGS = {'dash', 'center'}


class DrawError(Exception):
    pass


def tokens(line, where):
    """Split a drawing line on spaces, keeping "quoted text" (with \\" for a quote mark inside it) as one token.
    Each token is (text, quoted): quoted is True when the token starts with a quote mark (it is words, not a number)."""
    out, i, n = [], 0, len(line)
    while i < n:
        if line[i].isspace():
            i += 1
            continue
        buf, starts = '', line[i] == '"'
        while i < n and not line[i].isspace():
            if line[i] == '"':
                j, part = i + 1, ''
                while j < n and line[j] != '"':
                    if line[j] == '\\' and j + 1 < n:
                        part += line[j + 1]
                        j += 2
                        continue
                    part += line[j]
                    j += 1
                if j >= n:
                    raise DrawError(f'{where}: a quotation mark is not closed')
                buf += part
                i = j + 1
            else:
                buf += line[i]
                i += 1
        out.append((buf, starts))
    return out


def _num(tok, where):
    if not NUM_RE.match(tok):
        raise DrawError(f'{where}: {tok!r} is not a number')
    v = float(tok)
    return int(v) if v == int(v) and '.' not in tok else v


def parse(src):
    """Parse a drawing's source text into a dictionary; raises DrawError with the line number on any mistake."""
    lines = [l.rstrip() for l in str(src).split('\n')]
    out = {'w': None, 'h': None, 'title': None, 'scale': None, 'shapes': []}
    ids = set()
    for n, raw in enumerate(lines, 1):
        line = raw.strip()
        if not line or line.startswith('#'):
            continue
        where = f'drawing line {n}'
        head = line.split(None, 1)
        kind = head[0]
        if kind in ('title', 'scale'):
            if len(head) < 2:
                raise DrawError(f'{where}: {kind} needs text')
            v = head[1].strip()
            out[kind] = v[1:-1] if len(v) > 1 and v[0] == '"' and v[-1] == '"' else v
            continue
        toks = [t for t, _ in tokens(line, where)]
        quoted = [q for _, q in tokens(line, where)]
        if kind == 'size':
            if len(toks) != 3:
                raise DrawError(f'{where}: size needs a width and a height')
            out['w'], out['h'] = _num(toks[1], where), _num(toks[2], where)
            if not (out['w'] > 0 and out['h'] > 0 and out['w'] <= 4000 and out['h'] <= 4000):
                raise DrawError(f'{where}: size must be positive and at most 4000 by 4000')
            continue
        if out['w'] is None:
            raise DrawError(f'{where}: the first line of a drawing must be size W H')
        if kind not in NEEDS and kind not in ('poly', 'pline'):
            raise DrawError(f'{where}: unknown shape {kind!r} (use rect, poly, pline, circle, line, arrow, text, dim, door, window, stair, north, grid or zone)')
        rest = toks[1:]
        rq = quoted[1:]
        shape = {'k': kind}
        if rest and kind in ALLOWS_ID and not rq[0] and ID_RE.match(rest[0]) and not NUM_RE.match(rest[0]) and not PT_RE.match(rest[0]) and '=' not in rest[0]:
            shape['id'] = rest[0]
            rest, rq = rest[1:], rq[1:]
        if kind == 'zone' and 'id' not in shape:
            raise DrawError(f'{where}: a zone needs an ID (zone ID X Y W H)')
        nums, pts, opts, flags, texts = [], [], {}, set(), []
        for t, q in zip(rest, rq):
            if q:
                texts.append(t)
            elif PT_RE.match(t):
                m = PT_RE.match(t)
                pts.append([_num(m.group(1), where), _num(m.group(2), where)])
            elif NUM_RE.match(t):
                nums.append(_num(t, where))
            elif '=' in t and t.split('=', 1)[0] in OPTIONS:
                k, v = t.split('=', 1)
                opts[k] = v
            elif t in FLAGS:
                flags.add(t)
            elif '=' in t:
                raise DrawError(f'{where}: unknown option {t.split("=", 1)[0]!r} (use fill, weight, label, size, anchor, rot, off, swing or dir)')
            else:
                texts.append(t)
        if kind in ('poly', 'pline'):
            need = 3 if kind == 'poly' else 2
            if nums and not pts and len(nums) % 2 == 0:
                pts = [[nums[i], nums[i + 1]] for i in range(0, len(nums), 2)]
                nums = []
            if nums or len(pts) < need:
                raise DrawError(f'{where}: {kind} needs at least {need} points, written X,Y X,Y ... (or as pairs of numbers)')
            shape['pts'] = pts
        else:
            if pts:
                raise DrawError(f'{where}: {kind} takes separate numbers, not X,Y points')
            if len(nums) != NEEDS[kind]:
                raise DrawError(f'{where}: {kind} needs {NEEDS[kind]} numbers, found {len(nums)}')
        if kind in ('text', 'dim'):
            if len(texts) != 1:
                raise DrawError(f'{where}: {kind} needs exactly one "quoted text"')
            shape['text'] = texts[0]
        elif texts:
            raise DrawError(f'{where}: unexpected text {texts[0]!r} (put labels in label="..." and write words in quotes only for text and dim)')
        if kind in ('rect', 'zone'):
            shape.update(x=nums[0], y=nums[1], w=nums[2], h=nums[3])
            if not (shape['w'] > 0 and shape['h'] > 0):
                raise DrawError(f'{where}: a {kind} needs a positive width and height')
        elif kind == 'circle':
            shape.update(cx=nums[0], cy=nums[1], r=nums[2])
            if not shape['r'] > 0:
                raise DrawError(f'{where}: a circle needs a positive radius')
        elif kind in ('line', 'arrow', 'dim', 'window'):
            shape.update(x1=nums[0], y1=nums[1], x2=nums[2], y2=nums[3])
        elif kind == 'text':
            shape.update(x=nums[0], y=nums[1])
        elif kind == 'door':
            shape.update(x=nums[0], y=nums[1], w=nums[2], rot=nums[3])
        elif kind == 'stair':
            shape.update(x=nums[0], y=nums[1], w=nums[2], h=nums[3], n=int(nums[4]))
            if not (2 <= shape['n'] <= 40):
                raise DrawError(f'{where}: a stair needs between 2 and 40 treads')
        elif kind == 'north':
            shape.update(x=nums[0], y=nums[1], r=nums[2])
        elif kind == 'grid':
            shape.update(x1=nums[0], y1=nums[1], x2=nums[2], y2=nums[3], step=nums[4])
            if not shape['step'] > 0:
                raise DrawError(f'{where}: a grid needs a positive step')
        if 'fill' in opts:
            if opts['fill'] not in FILLS:
                raise DrawError(f'{where}: unknown fill {opts["fill"]!r} (use one of {", ".join(sorted(FILLS))})')
            if kind not in ('rect', 'poly', 'circle'):
                raise DrawError(f'{where}: fill applies only to rect, poly and circle')
            shape['fill'] = opts['fill']
        if 'weight' in opts:
            if opts['weight'] not in ('1', '2', '3', '4'):
                raise DrawError(f'{where}: weight must be 1, 2, 3 or 4')
            shape['weight'] = int(opts['weight'])
        if 'label' in opts:
            if kind not in ('rect', 'poly', 'circle', 'zone'):
                raise DrawError(f'{where}: label applies only to rect, poly, circle and zone (use text for other words)')
            shape['label'] = opts['label']
        for k, kinds in (('size', ('text',)), ('anchor', ('text',)), ('rot', ('text',)), ('off', ('dim',)), ('swing', ('door',)), ('dir', ('stair',))):
            if k in opts:
                if kind not in kinds:
                    raise DrawError(f'{where}: {k} applies only to {" and ".join(kinds)}')
                shape[k] = opts[k]
        if 'anchor' in shape and shape['anchor'] not in ('start', 'middle', 'end'):
            raise DrawError(f'{where}: anchor must be start, middle or end')
        if 'swing' in shape and shape['swing'] not in ('left', 'right'):
            raise DrawError(f'{where}: swing must be left or right')
        if 'dir' in shape and shape['dir'] not in ('up', 'down', 'left', 'right'):
            raise DrawError(f'{where}: dir must be up, down, left or right')
        for k in ('size', 'rot', 'off'):
            if k in opts:
                if not NUM_RE.match(opts[k]):
                    raise DrawError(f'{where}: {k} must be a number')
                shape[k] = float(opts[k])
        if flags:
            if kind not in ('line', 'rect', 'poly', 'pline', 'circle'):
                raise DrawError(f'{where}: dash and center apply only to line, rect, poly, pline and circle')
            if 'dash' in flags:
                shape['dash'] = True
            if 'center' in flags:
                shape['center'] = True
        if 'id' in shape:
            if shape['id'] in ids:
                raise DrawError(f'{where}: the ID {shape["id"]!r} is used twice')
            ids.add(shape['id'])
        out['shapes'].append(shape)
    if out['w'] is None:
        raise DrawError('a drawing needs a first line size W H')
    if not out['shapes']:
        raise DrawError('a drawing needs at least one shape')
    if len(out['shapes']) > 400:
        raise DrawError('a drawing may have at most 400 shapes')
    for k in ('title', 'scale'):
        if out[k] is None:
            del out[k]
    return out


NARROW = set("iljtfr.,:;'\"()[]|!-′″ ")


def text_width(words, size):
    """The estimated width of a line of text in the site's sans-serif face (Atkinson Hyperlegible), in drawing units."""
    w = 0.0
    for ch in words:
        if ch in 'mwMW':
            w += 0.82
        elif ch == ' ':
            w += 0.3
        elif ch in NARROW:
            w += 0.33
        elif ch.isupper() or ch.isdigit():
            w += 0.66
        else:
            w += 0.55
    return w * size


def bounds(shape):
    """The bounding box (x0, y0, x1, y1) of a shape."""
    k = shape['k']
    if k in ('rect', 'zone', 'stair'):
        return shape['x'], shape['y'], shape['x'] + shape['w'], shape['y'] + shape['h']
    if k in ('circle', 'north'):
        cx, cy = (shape['cx'], shape['cy']) if k == 'circle' else (shape['x'], shape['y'])
        return cx - shape['r'], cy - shape['r'], cx + shape['r'], cy + shape['r']
    if k in ('poly', 'pline'):
        xs = [p[0] for p in shape['pts']]
        ys = [p[1] for p in shape['pts']]
        return min(xs), min(ys), max(xs), max(ys)
    if k in ('line', 'arrow', 'dim', 'window', 'grid'):
        return min(shape['x1'], shape['x2']), min(shape['y1'], shape['y2']), max(shape['x1'], shape['x2']), max(shape['y1'], shape['y2'])
    if k == 'door':
        return shape['x'] - shape['w'], shape['y'] - shape['w'], shape['x'] + shape['w'], shape['y'] + shape['w']
    if k == 'text':
        return shape['x'], shape['y'], shape['x'], shape['y']
    return 0, 0, 0, 0


def dist(shape, x, y):
    """Distance from the point (x, y) to a clickable shape (0 inside it); the same test as ToEChecker.hotHit's hotDist."""
    k = shape['k']
    if k in ('rect', 'zone'):
        dx = max(shape['x'] - x, 0.0, x - (shape['x'] + shape['w']))
        dy = max(shape['y'] - y, 0.0, y - (shape['y'] + shape['h']))
        return math.hypot(dx, dy)
    if k == 'circle':
        return max(0.0, math.hypot(x - shape['cx'], y - shape['cy']) - shape['r'])
    if k == 'poly':
        pts = shape['pts']
        inside = False
        j = len(pts) - 1
        for i in range(len(pts)):
            xi, yi = pts[i]
            xj, yj = pts[j]
            if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
                inside = not inside
            j = i
        if inside:
            return 0.0
        best = math.inf
        for i in range(len(pts)):
            (x1, y1), (x2, y2) = pts[i], pts[(i + 1) % len(pts)]
            dx, dy = x2 - x1, y2 - y1
            L2 = dx * dx + dy * dy
            t = 0.0 if L2 == 0 else max(0.0, min(1.0, ((x - x1) * dx + (y - y1) * dy) / L2))
            best = min(best, math.hypot(x - x1 - t * dx, y - y1 - t * dy))
        return best
    return math.inf


def regions(d):
    """The clickable regions of a drawing: shapes with an ID that are rect, poly, circle or zone, in drawing order."""
    return [s for s in d['shapes'] if s.get('id') and s['k'] in CLICKABLE]


def hit(d, x, y):
    """The ID of the region a mark at (x, y) falls in, as the site decides it: the topmost region containing the mark,
    else the nearest region within 1.5% of the drawing's larger side, else None."""
    R = regions(d)
    for s in reversed(R):
        if dist(s, x, y) == 0:
            return s['id']
    pad = 0.015 * max(d['w'], d['h'])
    best, bd = None, math.inf
    for s in R:
        dd = dist(s, x, y)
        if dd <= pad and dd < bd:
            best, bd = s['id'], dd
    return best


def area(shape):
    k = shape['k']
    if k in ('rect', 'zone'):
        return shape['w'] * shape['h']
    if k == 'circle':
        return 3.141592653589793 * shape['r'] ** 2
    if k == 'poly':
        pts = shape['pts']
        return abs(sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts)))) / 2
    return 0.0


def samples(d, shape, n=48):
    """Grid points inside a region (n by n over its bounding box), for measuring how much of it can be clicked."""
    x0, y0, x1, y1 = bounds(shape)
    out = []
    for i in range(n):
        for j in range(n):
            x = x0 + (i + 0.5) * (x1 - x0) / n
            y = y0 + (j + 0.5) * (y1 - y0) / n
            if dist(shape, x, y) == 0:
                out.append((x, y))
    return out


def key_point(d, answer_ids):
    """A point that the grader counts as right: the clickable point of the first answer region nearest its center."""
    for a in answer_ids:
        s = next((s for s in regions(d) if s['id'] == a), None)
        if not s:
            continue
        x0, y0, x1, y1 = bounds(s)
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        good = [(x, y) for x, y in samples(d, s) if hit(d, x, y) in answer_ids]
        if good:
            x, y = min(good, key=lambda p: (p[0] - cx) ** 2 + (p[1] - cy) ** 2)
            return [round(x, 2), round(y, 2)]
    return None


def text_boxes(d):
    W, H = d['w'], d['h']
    M = max(W, H)
    t, fs = M / 64, M / 40
    out = []
    def add(words, cx, cy, wide, size, ang):
        # a rotated rectangle's axis-aligned box (good enough for 0, 90 and small angles)
        r = math.radians(ang or 0)
        hw, hh = wide / 2, size * 0.42
        ex = abs(hw * math.cos(r)) + abs(hh * math.sin(r))
        ey = abs(hw * math.sin(r)) + abs(hh * math.cos(r))
        out.append((words, cx - ex, cy - ey, cx + ex, cy + ey))
    for s in d['shapes']:
        k = s['k']
        if k == 'text' and s.get('text'):
            size = s.get('size') or fs
            wide = text_width(s['text'], size)
            a = s.get('anchor', 'start')
            if s.get('rot'):
                add(s['text'], s['x'], s['y'], wide, size, s['rot']) if a == 'middle' else None
                continue
            left = s['x'] - (wide if a == 'end' else wide / 2 if a == 'middle' else 0)
            add(s['text'], left + wide / 2, s['y'], wide, size, 0)
        elif k in ('rect', 'poly', 'circle', 'zone') and s.get('label'):
            x0, y0, x1, y1 = bounds(s)
            add(s['label'], (x0 + x1) / 2, (y0 + y1) / 2, text_width(s['label'], fs), fs, 0)
        elif k == 'dim' and s.get('text'):
            dx, dy = s['x2'] - s['x1'], s['y2'] - s['y1']
            L = math.hypot(dx, dy) or 1
            ux, uy = dx / L, dy / L
            nx, ny = uy, -ux
            off = s.get('off') or 0
            q1 = (s['x1'] + nx * off, s['y1'] + ny * off)
            q2 = (s['x2'] + nx * off, s['y2'] + ny * off)
            ang = math.degrees(math.atan2(dy, dx))
            while ang > 90: ang -= 180
            while ang <= -90: ang += 180
            if ang > 89.9: ang -= 180
            r = math.radians(ang)
            upx, upy, size = math.sin(r), -math.cos(r), 0.9 * fs
            mx = (q1[0] + q2[0]) / 2 + upx * 0.62 * size
            my = (q1[1] + q2[1]) / 2 + upy * 0.62 * size
            add(s['text'], mx, my, text_width(s['text'], size), size, ang)
    return out


def text_collisions(d, share=0.25):
    B = text_boxes(d)
    res = []
    for i in range(len(B)):
        for j in range(i + 1, len(B)):
            a, b = B[i], B[j]
            ix = min(a[3], b[3]) - max(a[1], b[1])
            iy = min(a[4], b[4]) - max(a[2], b[2])
            if ix <= 0 or iy <= 0:
                continue
            small = min((a[3] - a[1]) * (a[4] - a[2]), (b[3] - b[1]) * (b[4] - b[2])) or 1
            f = ix * iy / small
            if f >= share:
                res.append((a[0], b[0], f))
    return res


def check(d, answer_ids=None):
    """Problems with a parsed drawing (and, for a hotspot, its answer IDs) as (level, message) pairs, level 'error' or
    'warning'; an empty list means fine."""
    probs = []
    W, H = d['w'], d['h']
    M = max(W, H)
    for s in d['shapes']:
        x0, y0, x1, y1 = bounds(s)
        if x0 < -0.02 * W or y0 < -0.02 * H or x1 > 1.02 * W or y1 > 1.02 * H:
            probs.append(('error', f'shape {s.get("id") or s["k"]} reaches outside the drawing size {W} by {H} (enlarge size or move the shape)'))
    fs = M / 40
    for s in d['shapes']:
        # text extent, estimated from character widths of the site's sans-serif face
        if s['k'] in ('text', 'rect', 'poly', 'circle', 'zone') and (s.get('text') if s['k'] == 'text' else s.get('label')):
            words = s['text'] if s['k'] == 'text' else s['label']
            size = s.get('size') or fs
            wide = text_width(words, size)
            if s['k'] == 'text':
                x, y, anchor = s['x'], s['y'], s.get('anchor', 'start')
                if s.get('rot'):
                    wide = 0  # rotated text: not estimated
            else:
                x0, y0, x1, y1 = bounds(s)
                x, y, anchor = (x0 + x1) / 2, (y0 + y1) / 2, 'middle'
            left = x - (wide if anchor == 'end' else wide / 2 if anchor == 'middle' else 0)
            if left < -0.02 * W or left + wide > 1.02 * W:
                probs.append(('error', f'the text {words[:40]!r} runs past the {"left" if left < -0.02 * W else "right"} edge of the drawing '
                                       f'(about {wide:.0f} units wide at size {size:g}); move it, shorten it, set a smaller size= or enlarge the drawing'))
            if y - size / 2 < -0.02 * H or y + size / 2 > 1.02 * H:
                probs.append(('error', f'the text {words[:40]!r} runs past the top or bottom edge of the drawing'))
    for s in d['shapes']:
        words = s.get('text') or s.get('label') or ''
        if re.search(r'\$[^$]+\$|\\[A-Za-z]+', words):
            probs.append(('error', f'drawing text {words[:40]!r} is plain text: write symbols without $...$ or TeX (use Unicode: ², °, ×, ½, ′ and ″)'))
    for a, b, f in text_collisions(d):
        probs.append(('warning', f'the words {a[:30]!r} and {b[:30]!r} overlap in the drawing; move one of them (or use a leader arrow) so both can be read'))
    if answer_ids is None:
        return probs
    R = regions(d)
    byid = {s['id']: s for s in d['shapes'] if s.get('id')}
    if not answer_ids:
        probs.append(('error', 'a hotspot item needs answer: with one or more region IDs'))
        return probs
    total = 0.0
    for a in answer_ids:
        if a not in byid:
            probs.append(('error', f'answer ID {a!r} is not a shape in the drawing'))
            continue
        s = byid[a]
        if s['k'] not in CLICKABLE:
            probs.append(('error', f'answer ID {a!r} is a {s["k"]}; answer regions must be rect, poly, circle or zone shapes'))
            continue
        x0, y0, x1, y1 = bounds(s)
        small = min(x1 - x0, y1 - y0)
        if small < 0.025 * M - 1e-9:
            probs.append(('error', f'answer region {a!r} is only {small:g} units across; make it at least {0.025 * M:.4g} units '
                                   f'(2.5% of the drawing\'s larger side) so it can be clicked on a phone (draw thin layers thicker than to scale, or add a zone)'))
        pts = samples(d, s)
        ok = sum(1 for x, y in pts if hit(d, x, y) in answer_ids)
        if pts and ok < 0.5 * len(pts):
            probs.append(('error', f'answer region {a!r} is mostly covered by other regions drawn after it (only {100 * ok / len(pts):.0f}% of it counts as right); '
                                   'draw it after them or give the covering shapes no ID'))
        total += area(s)
    if total > 0.3 * W * H:
        probs.append(('warning', f'the answer regions cover {100 * total / (W * H):.0f}% of the drawing, so a guess is often right; make the answer a smaller part of the drawing'))
    # a region drawn on top of an answer region and lying inside it turns part of the answer into a wrong place to click
    order = {id(s): k for k, s in enumerate(d['shapes'])}
    for a in answer_ids:
        big = byid.get(a)
        if not big or big['k'] not in CLICKABLE:
            continue
        for s in R:
            if s['id'] in answer_ids or order[id(s)] < order[id(big)]:
                continue
            x0, y0, x1, y1 = bounds(s)
            corners = [(x0, y0), (x1, y0), (x0, y1), (x1, y1), ((x0 + x1) / 2, (y0 + y1) / 2)]
            if all(dist(big, x, y) == 0 for x, y in corners):
                probs.append(('error', f'region {s["id"]!r} lies inside the answer region {a!r} and is drawn on top of it, so a click on it grades '
                                       f'wrong; give a shape inside the answer no ID (decoration such as trees, furniture or labels), or draw it first'))
    others = [s for s in R if s['id'] not in answer_ids]
    if len(others) < 2:
        probs.append(('error', 'a hotspot drawing needs at least two regions with IDs that are not the answer (the plausible wrong places), '
                               'so that a mark in the wrong place names what was marked'))
    return probs
