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
    poly   [ID] X,Y X,Y X,Y ...[options]       a closed polygon (at least three points)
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
import re
import shlex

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
            out[kind] = head[1].strip().strip('"')
            continue
        try:
            toks = shlex.split(line, posix=True)
        except ValueError as e:
            raise DrawError(f'{where}: {e} (check the quotation marks)')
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
        shape = {'k': kind}
        if rest and kind in ALLOWS_ID and ID_RE.match(rest[0]) and not NUM_RE.match(rest[0]) and not PT_RE.match(rest[0]) and '=' not in rest[0]:
            shape['id'] = rest[0]
            rest = rest[1:]
        if kind == 'zone' and 'id' not in shape:
            raise DrawError(f'{where}: a zone needs an ID (zone ID X Y W H)')
        nums, pts, opts, flags, texts = [], [], {}, set(), []
        for t in rest:
            if PT_RE.match(t):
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
            if nums or len(pts) < need:
                raise DrawError(f'{where}: {kind} needs at least {need} points written X,Y with no space after the comma')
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
    return out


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


def contains(shape, x, y, pad=0.0):
    """Whether the point (x, y) is inside a clickable shape, within pad drawing units of its edge."""
    k = shape['k']
    if k in ('rect', 'zone'):
        return shape['x'] - pad <= x <= shape['x'] + shape['w'] + pad and shape['y'] - pad <= y <= shape['y'] + shape['h'] + pad
    if k == 'circle':
        return (x - shape['cx']) ** 2 + (y - shape['cy']) ** 2 <= (shape['r'] + pad) ** 2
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
            return True
        for i in range(len(pts)):
            (x1, y1), (x2, y2) = pts[i], pts[(i + 1) % len(pts)]
            dx, dy = x2 - x1, y2 - y1
            L2 = dx * dx + dy * dy
            t = 0 if L2 == 0 else max(0.0, min(1.0, ((x - x1) * dx + (y - y1) * dy) / L2))
            if (x - x1 - t * dx) ** 2 + (y - y1 - t * dy) ** 2 <= pad * pad:
                return True
        return False
    return False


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


def pad_for(d):
    """The click tolerance used by the site: 1.5% of the drawing's larger side."""
    return 0.015 * max(d['w'], d['h'])


def check(d, answer_ids=None):
    """Problems with a parsed drawing (and, for a hotspot, its answer IDs) as a list of messages; empty means fine."""
    probs = []
    W, H = d['w'], d['h']
    for s in d['shapes']:
        x0, y0, x1, y1 = bounds(s)
        if x0 < -0.05 * W or y0 < -0.05 * H or x1 > 1.05 * W or y1 > 1.05 * H:
            probs.append(f'shape {s.get("id") or s["k"]} reaches outside the drawing size {W} by {H}')
    if answer_ids is not None:
        byid = {s['id']: s for s in d['shapes'] if 'id' in s}
        if not answer_ids:
            probs.append('a hotspot item needs answer: with one or more shape IDs')
        for a in answer_ids:
            if a not in byid:
                probs.append(f'answer ID {a!r} is not a shape in the drawing')
            elif byid[a]['k'] not in CLICKABLE:
                probs.append(f'answer ID {a!r} is a {byid[a]["k"]}; answers must be rect, poly, circle or zone shapes')
            elif area(byid[a]) < 0.0004 * W * H:
                probs.append(f'answer region {a!r} is too small to click reliably (make it at least about 2% of the drawing in each direction, or add a zone)')
        clickable = [s for s in d['shapes'] if s['k'] in CLICKABLE and 'id' in s]
        if len(clickable) < 3:
            probs.append('a hotspot drawing should have at least three shapes with IDs, so that the answer is one choice among several')
    return probs
