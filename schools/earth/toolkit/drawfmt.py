"""Parse the drawing language of the Earth and Climate Science lessons: maps, sections, charts, graphs and hotspot items.

A drawing is a fenced block:

    ```drawing
    size 400 240
    title Sandstone over shale, cut by a fault
    rect sand 20 40 170 50 fill=sandstone label="Sandstone"
    rect shale 20 90 170 60 fill=shale
    fault normal 200,20 180,200
    text 20 215 "West" size=10
    ```

Coordinates are drawing units with the origin at the top left and y increasing downward, as on a sheet of paper; the
figure is scaled to fit the page. One shape per line:

    size W H                                   required, first line: the drawing's width and height
    title TEXT                                 optional caption under the figure
    scale TEXT                                 optional scale note (for example 1:24,000, or vertical exaggeration 5)
    rect   [ID] X Y W H        [options]       a rectangle
    poly   [ID] X,Y X,Y X,Y ...[options]       a closed polygon (three points or more)
    pline  [ID] X,Y X,Y ...    [options]       an open line of straight pieces (two points or more)
    curve  [ID] X,Y X,Y ...    [options]       a smooth line through the points; closed makes a closed curve, which can be
                                               filled and clicked; label="1012" writes a contour's value on the line
    circle [ID] CX CY R        [options]       half draws only the upper half (a Mohr circle on its axis)
    line   [ID] X1 Y1 X2 Y2    [options]
    arrow  X1 Y1 X2 Y2         [options]       an arrow with its head at X2 Y2
    text   [ID] X Y "TEXT"     [size=N] [anchor=start|middle|end] [rot=DEG]
    dim    X1 Y1 X2 Y2 "TEXT"  [off=N]         a dimension line between two points, offset by off
    north  X Y R                               a north arrow
    grid   X1 Y1 X2 Y2 STEP                    light reference lines
    zone   ID X Y W H                          an invisible rectangle that can be clicked (hotspot answers)
  Geology
    fault  KIND X,Y X,Y ...    [flip]          KIND: normal (ticks on the side that went down), thrust (teeth on the upper
                                               plate), left or right (strike-slip, with half arrows), unknown (a plain heavy
                                               line). Ticks and teeth are on the right of the direction you draw in; flip
                                               puts them on the left
    fold   KIND X,Y X,Y ...                    KIND: anticline (arrows point away) or syncline (arrows point in)
    strike X Y AZIMUTH DIP     [overturned]    a strike and dip symbol with the dip written beside it (right-hand rule);
                                               dip 0 draws the horizontal symbol, dip 90 the vertical one
    wavy   X1 Y1 X2 Y2                         an unconformity
    slip   X1 Y1 X2 Y2 left|right              half arrows along a fault trace: as you face the fault from either side, the far
                                               side moves to your left or right. In a section with the right-hand block
                                               down, that is right
    mark   X Y KIND            [size=N]        a symbol: dot, star, triangle, square, cross, well, volcano
  Weather
    front  KIND X,Y X,Y ...    [flip]          KIND: cold, warm, occluded, stationary, dryline. Symbols go on the right of the
                                               direction you draw in, which must be the side the front moves toward. In the
                                               Northern Hemisphere draw cold, warm and occluded fronts toward the low, a
                                               stationary front from west to east and a dryline from south to north
    station X Y [t=N] [td=N] [p=N] [wind=DIR/KNOTS] [cloud=0-8] [wx=rain|snow|fog|thunder|drizzle|showers]
    high X Y ["1028"]   low X Y ["992"]        a pressure center with its value
    seis   X Y W H SECONDS p=N s=N [surface=N] [seed=N]    a seismogram with arrivals at these seconds
  Frames, which give the shapes after them real coordinates written with an at sign, such as @-75,40
    axes X Y W H X0 X1 Y0 Y1 [xlabel="..."] [ylabel="..."] [logx] [logy] [nogrid]    a graph; X0 is at the left and Y0 at the
                                               bottom, so  800 0  puts the oldest age at the left and  5000 0  puts depth downward
    map  X Y W H LON0 LON1 LAT0 LAT1 [land] [plates] [step=30] [nogrid]       a map; use 20 to 380 to center the Pacific
    skewt X Y W H                              a skew-T log-p diagram from 1050 to 100 hPa; coordinates are @temperature,pressure
    net  CX CY R [kind=area|angle]             a stereonet (lower hemisphere); coordinates are @trend,plunge
    great STRIKE DIP           [options]       a plane's great circle on the net before it
    record NAME [x=COL] [y=COL] [from=N] [to=N] [scale=N] [kind=line|points|bars]   a real record of the earth module on the axes
                                             before it; places go on a map: record quakes x=lon y=lat kind=points
  After a frame, any X Y or X,Y may be written @a,b instead; rect and zone then take two opposite corners (zone ID @a,b @c,d),
  and a circle's radius may be @r, a length along the frame's x axis.

Options: fill=NAME; weight=1|2|3|4 (thin to heavy); dash; center (a center line); tone=blue|red|green|gray|brown (the color of
a line, arrow or word); label="TEXT" (words at the middle of a shape).
Fills: none, white, solid, dark, water, ice; rock patterns sandstone, siltstone, shale, limestone, dolostone, conglomerate,
chert, salt, coal, granite, basalt, tuff, gneiss, schist, till, sand, gravel, clay, soil; map colors yellow, orange, green, blue,
purple, pink, brown, gray.
An ID is a word that starts with a letter (letters, digits, - and _). Shapes with an ID can be named as hotspot answers.
"""
import json
import math
import os
import re

ROCKS = {'sandstone', 'siltstone', 'shale', 'limestone', 'dolostone', 'conglomerate', 'chert', 'salt', 'coal', 'granite', 'basalt',
         'tuff', 'gneiss', 'schist', 'till', 'sand', 'gravel', 'clay', 'soil'}
COLORS = {'yellow', 'orange', 'green', 'blue', 'purple', 'pink', 'brown', 'gray'}
FILLS = {'none', 'white', 'solid', 'dark', 'water', 'ice'} | ROCKS | COLORS
TONES = {'blue', 'red', 'green', 'gray', 'brown'}
ID_RE = re.compile(r'^[A-Za-z][A-Za-z0-9_-]*$')
NUM_RE = re.compile(r'^-?\d+(\.\d+)?$')
PT_RE = re.compile(r'^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$')
AT_RE = re.compile(r'^@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$')
LEN_RE = re.compile(r'^@(\d+(?:\.\d+)?)$')
CLICKABLE = {'rect', 'poly', 'circle', 'zone'}
# how many plain numbers each shape takes
NEEDS = {'rect': 4, 'circle': 3, 'line': 4, 'arrow': 4, 'text': 2, 'dim': 4, 'north': 3, 'grid': 5, 'zone': 4, 'strike': 4, 'wavy': 4,
         'slip': 4, 'mark': 2, 'station': 2, 'high': 2, 'low': 2, 'seis': 5, 'axes': 8, 'map': 8, 'skewt': 4, 'net': 3, 'great': 2, 'record': 0}
LINES = {'poly': 3, 'pline': 2, 'curve': 2, 'front': 2, 'fault': 2, 'fold': 2}
KINDS = {'front': ('cold', 'warm', 'occluded', 'stationary', 'dryline'), 'fault': ('normal', 'thrust', 'left', 'right', 'unknown'),
         'fold': ('anticline', 'syncline'), 'slip': ('left', 'right'), 'mark': ('dot', 'star', 'triangle', 'square', 'cross', 'well', 'volcano')}
ALLOWS_ID = {'rect', 'poly', 'pline', 'curve', 'circle', 'line', 'text', 'zone'}
WX = {'rain', 'snow', 'fog', 'thunder', 'drizzle', 'showers'}
# option -> the shapes it applies to
OPTIONS = {
    'fill': {'rect', 'poly', 'circle', 'curve'}, 'weight': {'rect', 'poly', 'pline', 'curve', 'circle', 'line', 'arrow', 'great', 'record', 'fault', 'front'},
    'label': {'rect', 'poly', 'circle', 'zone', 'curve'}, 'size': {'text', 'mark', 'high', 'low'}, 'anchor': {'text'}, 'rot': {'text'}, 'off': {'dim'},
    'tone': {'rect', 'poly', 'pline', 'curve', 'circle', 'line', 'arrow', 'text', 'great', 'record', 'mark'}, 'xlabel': {'axes'}, 'ylabel': {'axes'},
    'step': {'map'}, 'kind': {'net', 'record'}, 't': {'station'}, 'td': {'station'}, 'p': {'station', 'seis'}, 's': {'seis'}, 'wind': {'station'},
    'cloud': {'station'}, 'wx': {'station'}, 'surface': {'seis'}, 'seed': {'seis'}, 'x': {'record'}, 'y': {'record'}, 'from': {'record'}, 'to': {'record'},
    'scale': {'record'}, 'hit': {'curve', 'pline', 'line'},
}
FLAGS = {'dash': {'line', 'rect', 'poly', 'pline', 'curve', 'circle', 'great', 'record', 'arrow', 'fault'}, 'center': {'line', 'rect', 'poly', 'pline', 'circle'},
         'closed': {'curve'}, 'flip': {'front', 'fault'}, 'land': {'map'}, 'plates': {'map'}, 'nogrid': {'map', 'axes'}, 'nonumbers': {'axes'}, 'logx': {'axes'}, 'logy': {'axes'},
         'overturned': {'strike'}, 'half': {'circle'}}
NUMERIC = {'size', 'rot', 'off', 'step', 't', 'td', 'p', 's', 'cloud', 'surface', 'seed', 'from', 'to', 'scale', 'hit'}
ALL_KINDS = sorted(set(NEEDS) | set(LINES))
SKEW = {'tmin': -40.0, 'tmax': 40.0, 'pbot': 1050.0, 'ptop': 100.0}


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


def _r(v):
    v = round(v, 2)
    return int(v) if v == int(v) else v


def place(f, a, b, where='', loose=False):
    """The drawing position of the frame coordinates (a, b)."""
    k = f['k']
    if k == 'axes':
        def frac(v, lo, hi, lg):
            if lg:
                if v <= 0:
                    raise DrawError(f'{where}: {v:g} cannot be drawn on a logarithmic axis')
                v, lo, hi = math.log10(v), math.log10(lo), math.log10(hi)
            return (v - lo) / (hi - lo)
        u, v = frac(a, f['x0'], f['x1'], f.get('logx')), frac(b, f['y0'], f['y1'], f.get('logy'))
    elif k == 'map':
        while a < f['x0'] - 1e-9:
            a += 360
        while a > f['x1'] + 1e-9 and a - 360 >= f['x0'] - 1e-9:
            a -= 360
        u, v = (a - f['x0']) / (f['x1'] - f['x0']), (b - f['y0']) / (f['y1'] - f['y0'])
    elif k == 'skewt':
        if not SKEW['ptop'] - 1e-9 <= b <= SKEW['pbot'] + 1e-9:
            raise DrawError(f'{where}: a pressure on the skew-T runs from {SKEW["ptop"]:g} to {SKEW["pbot"]:g} hPa, found {b:g} (write @temperature,pressure)')
        v = math.log(SKEW['pbot'] / b) / math.log(SKEW['pbot'] / SKEW['ptop'])
        x = f['x'] + f['w'] * (a - SKEW['tmin']) / (SKEW['tmax'] - SKEW['tmin']) + v * f['h']
        return x, f['y'] + f['h'] * (1 - v)
    elif k == 'net':
        if not (0 <= b <= 90 and 0 <= a <= 360):
            raise DrawError(f'{where}: a line on the net is @trend,plunge with the trend from 0 to 360 and the plunge from 0 to 90')
        c = math.radians((90 - b) / 2)
        r = f['r'] * (math.tan(c) if f.get('kind') == 'angle' else math.sqrt(2) * math.sin(c))
        return f['cx'] + r * math.sin(math.radians(a)), f['cy'] - r * math.cos(math.radians(a))
    if not loose and not (-0.005 <= u <= 1.005 and -0.005 <= v <= 1.005):
        raise DrawError(f'{where}: the point @{a:g},{b:g} lies outside the {k} frame (x from {f["x0"]:g} to {f["x1"]:g}, y from {f["y0"]:g} to {f["y1"]:g})')
    return f['x'] + f['w'] * u, f['y'] + f['h'] * (1 - v)


_REC = None


def records():
    global _REC
    if _REC is None:
        _REC = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'records.json'), encoding='utf-8'))
    return _REC


def record_points(name, f, opts, where, most=260):
    """A real record as points in drawing units. One with more than `most` values is thinned by keeping the lowest and the highest value of each short stretch, so no peak is flattened."""
    R = records()
    if name not in R:
        raise DrawError(f'{where}: no real record is called {name!r} (use one of {", ".join(sorted(R))})')
    r = R[name]
    cols = r['columns']
    num = [c for c, d in zip(cols, r['data']) if isinstance(next((v for v in d if v is not None), None), (int, float))]
    ycol = opts.get('y') or next(c for c in num if c not in ('year', 'month', 'age', 'lat', 'lon'))
    if ycol not in cols or (opts.get('x') and opts['x'] not in cols):
        raise DrawError(f'{where}: the record {name} has the columns {", ".join(cols)}')
    if opts.get('x'):
        xs = r['data'][cols.index(opts['x'])]
    elif 'month' in cols:
        xs = [y + (m - 0.5) / 12 for y, m in zip(r['data'][cols.index('year')], r['data'][cols.index('month')])]
    else:
        xs = r['data'][0]
        if not isinstance(xs[0], (int, float)):
            raise DrawError(f'{where}: name the x column of the record {name} (x=...)')
    k = float(opts.get('scale', 1))
    lo, hi = min(f['x0'], f['x1']), max(f['x0'], f['x1'])
    a, b = sorted((float(opts.get('from', lo)), float(opts.get('to', hi)))) if 'from' in opts and 'to' in opts else (float(opts.get('from', lo)), float(opts.get('to', hi)))
    lo, hi = max(lo, a), min(hi, b)
    pairs = zip(xs, r['data'][cols.index(ycol)])
    if f.get('k') == 'map':            # places on a map: turn longitudes to the map's own range and leave out what lies beyond its edges
        pairs = [(x + 360 if x + 360 <= hi else x, y) for x, y in pairs if y is not None]
        pairs = [(x, y) for x, y in pairs if min(f['y0'], f['y1']) <= y * k <= max(f['y0'], f['y1'])]
    pts = sorted((x, y * k) for x, y in pairs if y is not None and lo <= x <= hi)
    if len(pts) < 2:
        raise DrawError(f'{where}: the record {name} has no values between {lo:g} and {hi:g}')
    if len(pts) > most and opts.get('kind', 'line') == 'line':
        n = math.ceil(2 * len(pts) / most)
        pts = [p for i in range(0, len(pts), n) for p in sorted({min(pts[i:i + n], key=lambda q: q[1]), max(pts[i:i + n], key=lambda q: q[1])})]
    ylo, yhi = min(f['y0'], f['y1']), max(f['y0'], f['y1'])
    out = [p for p in pts if not ylo - 1e-9 <= p[1] <= yhi + 1e-9]
    if out:
        raise DrawError(f'{where}: the record {name} runs from {min(p[1] for p in pts):g} to {max(p[1] for p in pts):g} here, outside the y axis ({f["y0"]:g} to {f["y1"]:g})')
    return [[_r(v) for v in place(f, x, y, where)] for x, y in pts]


def parse(src):
    """Parse a drawing's source text into a dictionary; raises DrawError with the line number on any mistake."""
    lines = [l.rstrip() for l in str(src).split('\n')]
    out = {'w': None, 'h': None, 'title': None, 'scale': None, 'shapes': []}
    ids, frame = set(), None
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
        both = tokens(line, where)
        toks, quoted = [t for t, _ in both], [q for _, q in both]
        if kind == 'size':
            if len(toks) != 3:
                raise DrawError(f'{where}: size needs a width and a height')
            out['w'], out['h'] = _num(toks[1], where), _num(toks[2], where)
            if not (out['w'] > 0 and out['h'] > 0 and out['w'] <= 4000 and out['h'] <= 4000):
                raise DrawError(f'{where}: size must be positive and at most 4000 by 4000')
            continue
        if out['w'] is None:
            raise DrawError(f'{where}: the first line of a drawing must be size W H')
        if kind not in NEEDS and kind not in LINES:
            raise DrawError(f'{where}: unknown shape {kind!r} (use one of {", ".join(ALL_KINDS)})')
        rest, rq = toks[1:], quoted[1:]
        shape = {'k': kind}
        plain = lambda t: ID_RE.match(t) and '=' not in t
        if kind in ('front', 'fault', 'fold'):                  # the kind comes first
            if not rest or rest[0] not in KINDS[kind]:
                raise DrawError(f'{where}: {kind} needs a kind first: {", ".join(KINDS[kind])}')
            shape['kind'] = rest[0]
            rest, rq = rest[1:], rq[1:]
        elif kind == 'record':
            if not rest or not plain(rest[0]):
                raise DrawError(f'{where}: record needs the name of a real record')
            shape['name'] = rest[0]
            rest, rq = rest[1:], rq[1:]
        elif rest and kind in ALLOWS_ID and not rq[0] and plain(rest[0]) and rest[0] not in FLAGS:
            shape['id'] = rest[0]
            rest, rq = rest[1:], rq[1:]
        if kind == 'zone' and 'id' not in shape:
            raise DrawError(f'{where}: a zone needs an ID (zone ID X Y W H)')
        nums, pts, opts, flags, texts, ats = [], [], {}, set(), [], 0
        for t, q in zip(rest, rq):
            if q:
                texts.append(t)
            elif AT_RE.match(t) or LEN_RE.match(t):
                if frame is None:
                    raise DrawError(f'{where}: {t} needs a frame before it (axes, map, skewt or net)')
                m = AT_RE.match(t)
                if m:
                    x, y = place(frame, float(m.group(1)), float(m.group(2)), where)
                    ats += 1
                    if kind in LINES:
                        pts.append([_r(x), _r(y)])
                    else:
                        nums += [_r(x), _r(y)]
                else:
                    if kind != 'circle' or frame['k'] not in ('axes', 'map'):
                        raise DrawError(f'{where}: {t} (a length) is only for the radius of a circle on axes or a map')
                    if frame.get('logx'):
                        raise DrawError(f'{where}: a radius has no single length on a logarithmic axis')
                    nums.append(_r(float(LEN_RE.match(t).group(1)) * frame['w'] / abs(frame['x1'] - frame['x0'])))
                    shape['inframe'] = True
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
                raise DrawError(f'{where}: unknown option {t.split("=", 1)[0]!r} (use one of {", ".join(sorted(OPTIONS))})')
            else:
                texts.append(t)
        for k, v in opts.items():
            if kind not in OPTIONS[k]:
                raise DrawError(f'{where}: {k}= does not apply to {kind} (it applies to {", ".join(sorted(OPTIONS[k]))})')
            if k in NUMERIC:
                if not NUM_RE.match(v):
                    raise DrawError(f'{where}: {k}= must be a number')
                if k not in ('from', 'to', 'scale'):
                    shape[k] = float(v) if '.' in v else int(v)
        for k in flags:
            if kind not in FLAGS[k]:
                raise DrawError(f'{where}: {k} does not apply to {kind} (it applies to {", ".join(sorted(FLAGS[k]))})')
            shape[k] = True
        if kind in LINES:
            if nums and not pts and len(nums) % 2 == 0:
                pts, nums = [[nums[i], nums[i + 1]] for i in range(0, len(nums), 2)], []
            need = 3 if shape.get('closed') else LINES[kind]
            if nums or len(pts) < need:
                raise DrawError(f'{where}: {kind} needs at least {need} points, written X,Y X,Y ...')
            shape['pts'] = pts
        else:
            if pts:
                raise DrawError(f'{where}: {kind} takes separate numbers, not X,Y points')
            if kind in ('rect', 'zone') and ats == 2 and len(nums) == 4:
                x0, y0, x1, y1 = nums
                nums = [min(x0, x1), min(y0, y1), _r(abs(x1 - x0)), _r(abs(y1 - y0))]
            elif kind in ('rect', 'zone') and ats:
                raise DrawError(f'{where}: on a frame, {kind} takes two opposite corners, @a,b @c,d')
            if len(nums) != NEEDS[kind]:
                raise DrawError(f'{where}: {kind} needs {NEEDS[kind]} numbers, found {len(nums)}')
        if kind in ('slip', 'mark'):
            if len(texts) != 1 or texts[0] not in KINDS[kind]:
                raise DrawError(f'{where}: {kind} ends with one of {", ".join(KINDS[kind])}')
            shape['kind'] = texts.pop()
        if kind in ('text', 'dim'):
            if len(texts) != 1:
                raise DrawError(f'{where}: {kind} needs exactly one "quoted text"')
            shape['text'] = texts[0]
        elif kind in ('high', 'low'):
            if len(texts) > 1:
                raise DrawError(f'{where}: {kind} takes one "value"')
            if texts:
                shape['value'] = texts[0]
        elif texts:
            raise DrawError(f'{where}: unexpected text {texts[0]!r} (put labels in label="..." and write words in quotes only for text, dim, high and low)')
        if kind in ('rect', 'zone', 'skewt'):
            shape.update(x=nums[0], y=nums[1], w=nums[2], h=nums[3])
        elif kind in ('axes', 'map'):
            shape.update(x=nums[0], y=nums[1], w=nums[2], h=nums[3], x0=nums[4], x1=nums[5], y0=nums[6], y1=nums[7])
            if shape['x0'] == shape['x1'] or shape['y0'] == shape['y1']:
                raise DrawError(f'{where}: the two ends of an axis must differ')
            if kind == 'map' and not (shape['x1'] > shape['x0'] and shape['x1'] - shape['x0'] <= 360 and -90 <= shape['y0'] < shape['y1'] <= 90 and -180 <= shape['x0'] and shape['x1'] <= 540):
                raise DrawError(f'{where}: a map runs from west to east over at most 360 degrees and from south to north between -90 and 90')
            for a, b, lg in (('x0', 'x1', 'logx'), ('y0', 'y1', 'logy')):
                if shape.get(lg) and min(shape[a], shape[b]) <= 0:
                    raise DrawError(f'{where}: a logarithmic axis needs two positive ends')
        elif kind == 'seis':
            shape.update(x=nums[0], y=nums[1], w=nums[2], h=nums[3], tmax=nums[4])
            if 'p' not in shape or 's' not in shape or not 0 < shape['p'] < shape['s'] < shape['tmax'] or not shape['s'] < shape.get('surface', shape['tmax']) <= shape['tmax']:
                raise DrawError(f'{where}: seis needs p= and s= in seconds, in the order p, s, surface, within its length')
        elif kind in ('circle', 'net'):
            shape.update(cx=nums[0], cy=nums[1], r=nums[2])
        elif kind in ('line', 'arrow', 'dim', 'wavy', 'slip'):
            shape.update(x1=nums[0], y1=nums[1], x2=nums[2], y2=nums[3])
        elif kind in ('text', 'mark', 'station', 'high', 'low'):
            shape.update(x=nums[0], y=nums[1])
        elif kind == 'strike':
            shape.update(x=nums[0], y=nums[1], az=nums[2], dip=nums[3])
            if not (0 <= shape['az'] <= 360 and 0 <= shape['dip'] <= 90):
                raise DrawError(f'{where}: strike takes an azimuth from 0 to 360 and a dip from 0 to 90')
        elif kind == 'north':
            shape.update(x=nums[0], y=nums[1], r=nums[2])
        elif kind == 'grid':
            shape.update(x1=nums[0], y1=nums[1], x2=nums[2], y2=nums[3], step=nums[4])
            if not shape['step'] > 0:
                raise DrawError(f'{where}: a grid needs a positive step')
        elif kind == 'great':
            if frame is None or frame['k'] != 'net':
                raise DrawError(f'{where}: great needs a net before it')
            if not (0 <= nums[0] <= 360 and 0 <= nums[1] <= 90):
                raise DrawError(f'{where}: great takes a strike from 0 to 360 and a dip from 0 to 90')
            shape['pts'] = [[_r(v) for v in place(frame, t, p, where)] for t, p in great_circle(nums[0], nums[1])]
            shape['k'] = 'pline'
            shape.setdefault('weight', 2)
        elif kind == 'record':
            if frame is None or frame['k'] not in ('axes', 'map'):
                raise DrawError(f'{where}: record needs axes (or, for places, a map) before it')
            how = opts.get('kind', 'line')
            if frame['k'] == 'map' and (how != 'points' or opts.get('x') != 'lon' or opts.get('y') != 'lat'):
                raise DrawError(f'{where}: on a map a record is drawn as places: record quakes x=lon y=lat kind=points')
            if how not in ('line', 'points', 'bars'):
                raise DrawError(f'{where}: kind= is line, points or bars')
            shape['pts'] = record_points(shape['name'], frame, opts, where)
            if how == 'line':
                shape['k'] = 'pline'
                shape.setdefault('weight', 2)
                shape['real'] = shape.pop('name')
            else:
                shape.update(k='dots' if how == 'points' else 'bars', real=shape.pop('name'))
                if how == 'bars':
                    zero = 0 if min(frame['y0'], frame['y1']) <= 0 <= max(frame['y0'], frame['y1']) else frame['y0']
                    shape['base'] = _r(place(frame, frame['x0'], zero, where)[1])
        if any(shape.get(k) is not None and not shape[k] > 0 for k in ('w', 'h', 'r') if k in shape):
            raise DrawError(f'{where}: a {kind} needs a positive size')
        if 'fill' in opts:
            if opts['fill'] not in FILLS:
                raise DrawError(f'{where}: unknown fill {opts["fill"]!r} (use one of {", ".join(sorted(FILLS))})')
            if kind == 'curve' and not shape.get('closed'):
                raise DrawError(f'{where}: only a closed curve can be filled (add the word closed)')
            shape['fill'] = opts['fill']
        if 'weight' in opts:
            if opts['weight'] not in ('1', '2', '3', '4'):
                raise DrawError(f'{where}: weight must be 1, 2, 3 or 4')
            shape['weight'] = int(opts['weight'])
        if 'tone' in opts:
            if opts['tone'] not in TONES:
                raise DrawError(f'{where}: tone must be one of {", ".join(sorted(TONES))}')
            shape['tone'] = opts['tone']
        for k in ('label', 'xlabel', 'ylabel', 'anchor'):
            if k in opts:
                shape[k] = opts[k]
        if shape.get('anchor') not in (None, 'start', 'middle', 'end'):
            raise DrawError(f'{where}: anchor must be start, middle or end')
        if kind == 'net':
            shape['kind'] = opts.get('kind', 'area')
            if shape['kind'] not in ('area', 'angle'):
                raise DrawError(f'{where}: kind= is area or angle')
        if kind == 'station':
            if 'wind' in opts:
                m = re.match(r'^(\d{1,3})/(\d{1,3})$', opts['wind'])
                if not m or int(m.group(1)) > 360:
                    raise DrawError(f'{where}: wind= is DIRECTION/KNOTS, such as wind=230/25')
                shape['dir'], shape['spd'] = int(m.group(1)), int(m.group(2))
            if 'wx' in opts:
                if opts['wx'] not in WX:
                    raise DrawError(f'{where}: wx= is one of {", ".join(sorted(WX))}')
                shape['wx'] = opts['wx']
            if not 0 <= shape.get('cloud', 0) <= 8:
                raise DrawError(f'{where}: cloud= is the number of eighths of the sky covered, 0 to 8')
        if shape.get('half') and 'id' in shape:
            raise DrawError(f'{where}: a half circle cannot be clicked (add a zone)')
        if kind == 'curve' and shape.get('closed') and 'id' in shape:       # what is clicked is the smooth outline itself
            shape['hit'] = [[_r(x), _r(y)] for x, y in smooth(shape['pts'], True, 6)]
        elif 'hit' in opts:                                                  # a line that is clicked anywhere along itself
            if 'id' not in shape:
                raise DrawError(f'{where}: hit= makes a line clickable, so the line needs an ID')
            if not 8 <= float(opts['hit']) <= 40:
                raise DrawError(f'{where}: hit= is the width of the clickable band, from 8 to 40')
            shape['hit'], shape['mid'] = band(smooth(shape['pts'], False, 6) if kind == 'curve' else shape.get('pts') or [[shape['x1'], shape['y1']], [shape['x2'], shape['y2']]], float(opts['hit']), where)
        if 'id' in shape:
            if shape['id'] in ids:
                raise DrawError(f'{where}: the ID {shape["id"]!r} is used twice')
            ids.add(shape['id'])
        if kind in ('axes', 'map', 'skewt', 'net'):
            frame = shape
        out['shapes'].append(shape)
        if 'hit' in shape:                                                   # clicked through a polygon that is not drawn
            out['shapes'].append({'k': 'poly', 'id': shape.pop('id'), 'pts': shape.pop('hit'), 'ghost': True, **({'mid': shape.pop('mid')} if 'mid' in shape else {})})
    if out['w'] is None:
        raise DrawError('a drawing needs a first line size W H')
    if not out['shapes']:
        raise DrawError('a drawing needs at least one shape')
    if len(out['shapes']) > 400:
        raise DrawError('a drawing may have at most 400 shapes')
    for k in ('title', 'scale'):
        if out[k] is None:
            del out[k]
    return name_labels(finish(out))


def great_circle(strike, dip, n=36):
    """Lines (trend, plunge) along a plane, from one end of its strike to the other."""
    out = []
    for i in range(n + 1):
        rake = math.radians(180.0 * i / n)
        plunge = math.degrees(math.asin(min(1.0, math.sin(rake) * math.sin(math.radians(dip)))))
        trend = strike + math.degrees(math.atan2(math.sin(rake) * math.cos(math.radians(dip)), math.cos(rake)))
        out.append((trend % 360, max(0.0, plunge)))
    return out


def band(pts, width, where):
    """The outline of a band of this width along a line, which is what is clicked when the line itself is the answer, and the line's points."""
    P = [pts[0]] + [p for a, p in zip(pts, pts[1:]) if math.hypot(p[0] - a[0], p[1] - a[1]) > 0.01]
    while len(P) > 80:
        P = P[:1] + P[1:-1:2] + P[-1:]
    if len(P) < 2:
        raise DrawError(f'{where}: a line with hit= needs a length')
    left, right, h = [], [], width / 2
    for i, p in enumerate(P):
        a, b = P[max(0, i - 1)], P[min(len(P) - 1, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        n = math.hypot(dx, dy) or 1.0
        nx, ny = -dy / n, dx / n
        if 0 < i < len(P) - 1:                              # at a bend the corner reaches a little farther out
            u = math.hypot(p[0] - a[0], p[1] - a[1]) or 1.0
            nx, ny = (v / max(0.6, abs(nx * -(p[1] - a[1]) / u + ny * (p[0] - a[0]) / u)) for v in (nx, ny))
        left.append([_r(p[0] + h * nx), _r(p[1] + h * ny)])
        right.append([_r(p[0] - h * nx), _r(p[1] - h * ny)])
    out = left + right[::-1]
    if any(dist({'k': 'poly', 'pts': out}, *p) > 0.3 for p in P[1:-1]):
        raise DrawError(f'{where}: the line bends too sharply for a band {width:g} wide; make hit= smaller')
    return out, [[_r(x), _r(y)] for x, y in P]


def smooth(pts, closed=False, k=8):
    """Points along the smooth curve the page draws through pts (centripetal-free Catmull-Rom, as Bezier pieces)."""
    n = len(pts)
    if n < 3 and not closed:
        return [list(p) for p in pts]
    get = (lambda i: pts[i % n]) if closed else (lambda i: pts[max(0, min(n - 1, i))])
    out = []
    for i in range(n if closed else n - 1):
        p0, p1, p2, p3 = get(i - 1), get(i), get(i + 1), get(i + 2)
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        for j in range(k):
            t = j / k
            a, b, c, d = (1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3
            out.append([a * p1[0] + b * c1[0] + c * c2[0] + d * p2[0], a * p1[1] + b * c1[1] + c * c2[1] + d * p2[1]])
    if not closed:
        out.append(list(pts[-1]))
    return out


NARROW = set("iljtfr.,:;'\"()[]|!-′″ ")
FS = 34.0                                    # default letters are this fraction of the drawing's larger side (keep in step with app_draw.js)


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
    return w * size * 1.05            # a little generous: learners whose browser lacks the site's face see a wider one


# ---------------- ticks and frame labels, worked out here so that the page only draws them ----------------
def nice_ticks(lo, hi, most=6):
    a, b = min(lo, hi), max(lo, hi)
    raw = (b - a) / most
    mag = 10 ** math.floor(math.log10(raw))
    step = next(k * mag for k in (1, 2, 2.5, 5, 10) if k * mag >= raw * 0.999)
    out, v = [], math.ceil(a / step - 1e-9) * step
    while v <= b + step * 1e-9:
        out.append(0.0 if abs(v) < step * 1e-9 else v)
        v += step
    return out, step


SUP = str.maketrans('-0123456789', '⁻⁰¹²³⁴⁵⁶⁷⁸⁹')


def tick_text(v, step):
    nd = max(0, -math.floor(math.log10(step) + 1e-9)) if step < 1 else 0
    if step < 1 and abs(step * 10 ** nd - round(step * 10 ** nd)) > 1e-9:
        nd += 1
    if 1 <= step < 10 and abs(step - round(step)) > 1e-9:
        nd = 1
    t = f'{abs(v):,.{nd}f}' if abs(v) >= 10000 else f'{abs(v):.{nd}f}'
    return ('−' if v < -1e-12 else '') + t


def log_text(e):
    return f'{10 ** e:,}' if 0 <= e <= 4 else f'{10.0 ** e:.{-e}f}' if -3 <= e < 0 else '10' + str(e).translate(SUP)


def degree_text(v, ew):
    if ew:
        v = (v + 180) % 360 - 180
        if abs(v + 180) < 1e-9:
            return '180°'
        return '0°' if abs(v) < 1e-9 else f'{abs(v):g}°' + ('W' if v < 0 else 'E')
    return '0°' if abs(v) < 1e-9 else f'{abs(v):g}°' + ('S' if v < 0 else 'N')


def layout(shape, M):
    """Grid lines and words of a frame: adds gx and gy (positions of grid lines) and tx ([words, x, y, anchor, size, turn])."""
    fs = M / FS
    ts = round(0.86 * fs, 2)
    X, Y, W, H = shape.get('x'), shape.get('y'), shape.get('w'), shape.get('h')
    gx, gy, xt, yt = [], [], [], []
    if shape['k'] == 'axes':
        for a, b, lg, size, name in ((shape['x0'], shape['x1'], shape.get('logx'), W, 'x'), (shape['y0'], shape['y1'], shape.get('logy'), H, 'y')):
            ticks = []
            if lg:
                lo, hi = math.log10(min(a, b)), math.log10(max(a, b))
                es = list(range(math.ceil(lo - 1e-9), math.floor(hi + 1e-9) + 1))
                keep = max(1, math.ceil(len(es) / 7))
                ticks = [(10.0 ** e, log_text(e)) for i, e in enumerate(es) if i % keep == 0]
            else:
                most = max(2, min(7, int(size / (4.6 * ts if name == 'x' else 2.4 * ts))))
                vs, step = nice_ticks(a, b, most)
                ticks = [(v, tick_text(v, step)) for v in vs]
            for v, words in ticks:
                px, py = place(shape, v if name == 'x' else shape['x0'], v if name == 'y' else shape['y0'], loose=True)
                (xt if name == 'x' else yt).append((px if name == 'x' else py, '' if shape.get('nonumbers') else words))
    elif shape['k'] == 'map':
        span = max(shape['x1'] - shape['x0'], (shape['y1'] - shape['y0']) * 1.4)
        step = shape.get('step') or next(q for q in (0.5, 1, 2, 5, 10, 15, 20, 30, 60) if span / q <= 7.01)
        v = math.ceil(shape['x0'] / step - 1e-9) * step
        while v <= shape['x1'] + 1e-9:
            xt.append((place(shape, v, shape['y0'], loose=True)[0], degree_text(v, True)))
            v += step
        v = math.ceil(shape['y0'] / step - 1e-9) * step
        while v <= shape['y1'] + 1e-9:
            if abs(v) < 90:
                yt.append((place(shape, shape['x0'], v, loose=True)[1], degree_text(v, False)))
            v += step
        room = max(text_width(w, ts) for _, w in xt) * 1.15 if xt else 0        # crowded longitude labels: name every other line
        if len(xt) > 1 and abs(xt[1][0] - xt[0][0]) < room:
            xt = [(p, w if i % 2 == 0 else '') for i, (p, w) in enumerate(xt)]
    elif shape['k'] == 'skewt':
        for p in (1000, 850, 700, 500, 400, 300, 250, 200, 150, 100):
            yt.append((place(shape, 0, p)[1], str(p)))
        for t in range(-40, 41, 10):
            xt.append((place(shape, t, SKEW['pbot'])[0], (f'−{-t}' if t < 0 else str(t)) if t % 20 == 0 else ''))
    elif shape['k'] == 'seis':
        vs, step = nice_ticks(0, shape['tmax'], max(3, min(9, int(W / (4 * ts)))))
        xt = [(X + W * v / shape['tmax'], tick_text(v, step)) for v in vs]
    elif shape['k'] == 'net':
        cx, cy, r = shape['cx'], shape['cy'], shape['r']
        shape['tx'] = [[w, _r(x), _r(y), 'middle', ts, 0] for w, x, y in
                       (('N', cx, cy - r - 0.75 * ts), ('S', cx, cy + r + 0.75 * ts), ('E', cx + r + 0.7 * ts, cy), ('W', cx - r - 0.8 * ts, cy))]
        return shape
    else:
        return shape
    tx = [[w, _r(p), _r(Y + H + 0.95 * ts), 'middle', ts, 0] for p, w in xt if w]
    tx += [[w, _r(X - 0.45 * ts), _r(p), 'end', ts, 0] for p, w in yt if w]
    wide = max([text_width(w, ts) for _, w in yt] or [0])
    title = {'axes': (shape.get('xlabel'), shape.get('ylabel')), 'skewt': ('Temperature (°C)', 'Pressure (hPa)'), 'seis': ('Seconds', None)}.get(shape['k'], (None, None))
    if title[0]:
        tx.append([title[0], _r(X + W / 2), _r(Y + H + 2.25 * ts), 'middle', ts, 0])
    if title[1]:
        tx.append([title[1], _r(X - 0.45 * ts - wide - 0.95 * ts), _r(Y + H / 2), 'middle', ts, -90])
    shape['gx'], shape['gy'], shape['tx'] = [_r(p) for p, _ in xt], [_r(p) for p, _ in yt], tx
    return shape


def finish(d):
    """The last step of parsing: frame labels for the size of this drawing."""
    M = max(d['w'], d['h'])
    for s in d['shapes']:
        if s['k'] in ('axes', 'map', 'skewt', 'net', 'seis'):
            layout(s, M)
    return d


def bounds(shape, M=None):
    """The bounding box (x0, y0, x1, y1) of a shape, without its words."""
    k = shape['k']
    if k in ('rect', 'zone', 'axes', 'map', 'skewt', 'seis'):
        return shape['x'], shape['y'], shape['x'] + shape['w'], shape['y'] + shape['h']
    if k in ('circle', 'north', 'net'):
        cx, cy = (shape['x'], shape['y']) if k == 'north' else (shape['cx'], shape['cy'])
        return cx - shape['r'], cy - shape['r'], cx + shape['r'], cy + (0 if shape.get('half') else shape['r'])
    if 'pts' in shape:
        P = smooth(shape['pts'], shape.get('closed', False), 6) if k == 'curve' else shape['pts']
        xs = [p[0] for p in P]
        ys = [p[1] for p in P]
        return min(xs), min(ys), max(xs), max(ys)
    if k in ('line', 'arrow', 'dim', 'grid', 'wavy', 'slip'):
        return min(shape['x1'], shape['x2']), min(shape['y1'], shape['y2']), max(shape['x1'], shape['x2']), max(shape['y1'], shape['y2'])
    if k in ('text', 'mark', 'station', 'high', 'low', 'strike'):
        r = {'strike': 1.1, 'station': 0.9, 'mark': 0.4, 'high': 0.9, 'low': 0.9}.get(k, 0) * (M or 0) / FS
        return shape['x'] - r, shape['y'] - r, shape['x'] + r, shape['y'] + r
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


NAME = re.compile(r'(?:[A-Za-z]{1,2}\d?|\d{1,2}[A-Za-z]?)$')


def name_labels(d):
    """Give each clickable region the box of the letter or number that names it, so that a click on the letter counts as a click on
    the region: the text L names the region well-L (or well-l), and the text "Star 3" or "old soil 2" the region star-3 or soil-2.
    Only when one region and one text in the drawing have that name."""
    named, texts = {}, {}
    for s in d['shapes']:
        part = str(s.get('id') or '').split('-')
        if s['k'] in CLICKABLE and len(part) == 2 and NAME.match(part[1]):
            named.setdefault(part[1].lower(), []).append(s)
        if s['k'] == 'text' and NAME.match(s['text'].strip()):
            texts.setdefault(s['text'].strip().lower(), []).append(s)
    figures = [s for s in d['shapes'] if s['k'] == 'text' and re.fullmatch(r'[−-]?[\d.,]+', s['text'].strip())]
    for name, group in named.items():
        if len(group) == 1 and len(texts.get(name, [])) == 1 and not texts[name][0].get('rot'):
            t = texts[name][0]
            # a number that stands in line with numbers that name no region belongs to a hand-made axis
            if t in figures and any(o is not t and (abs(o['x'] - t['x']) < 1 or abs(o['y'] - t['y']) < 1) and o['text'].strip().lower() not in named for o in figures):
                continue
            size, anchor = t.get('size', 13), t.get('anchor', 'start')
            w = text_width(t['text'], size)
            x = t['x'] - (0 if anchor == 'start' else w / 2 if anchor == 'middle' else w)
            group[0]['lab'] = [_r(x - 3), _r(t['y'] - 0.8 * size - 3), _r(x + w + 3), _r(t['y'] + 0.12 * size + 3)]
    # labels of several words
    spoken = {}
    whole = [s for s in d['shapes'] if s['k'] in CLICKABLE and '-' in str(s.get('id') or '')]
    for t in d['shapes']:
        words = re.findall(r'[a-z0-9.]+', t['text'].lower()) if t['k'] == 'text' and not t.get('rot') else []
        if len(words) < 2:
            continue
        own = [s for s in whole if (lambda p: any(words[i:i + len(p)] == p for i in range(len(words))))(str(s['id']).lower().split('-'))]
        if len(own) == 1:
            spoken.setdefault(own[0]['id'], []).append((own[0], t))
    for pairs in spoken.values():
        if len(pairs) == 1 and not pairs[0][0].get('lab'):
            s, t = pairs[0]
            size, anchor = t.get('size', 13), t.get('anchor', 'start')
            w = text_width(t['text'], size)
            x = t['x'] - (0 if anchor == 'start' else w / 2 if anchor == 'middle' else w)
            s['lab'] = [_r(x - 3), _r(t['y'] - 0.8 * size - 3), _r(x + w + 3), _r(t['y'] + 0.12 * size + 3)]
    return d


def regions(d):
    """The clickable regions of a drawing: shapes with an ID that are rect, poly, circle or zone, in drawing order."""
    return [s for s in d['shapes'] if s.get('id') and s['k'] in CLICKABLE]


def line_dist(P, x, y):
    """Distance from (x, y) to an open line through the points P."""
    best = math.inf
    for (x1, y1), (x2, y2) in zip(P, P[1:]):
        dx, dy = x2 - x1, y2 - y1
        L2 = dx * dx + dy * dy
        t = 0.0 if L2 == 0 else max(0.0, min(1.0, ((x - x1) * dx + (y - y1) * dy) / L2))
        best = min(best, math.hypot(x - x1 - t * dx, y - y1 - t * dy))
    return best


def hit(d, x, y):
    """The ID of the region a mark at (x, y) falls in, as the site decides it: the region named by the letter that was marked, else the
    topmost region containing the mark, else the nearest region within 1.5% of the drawing's larger side, else None."""
    R = regions(d)
    for s in R:
        b = s.get('lab')
        if b and b[0] <= x <= b[2] and b[1] <= y <= b[3]:
            return s['id']
    over = [s for s in R if dist(s, x, y) == 0]
    if over and over[-1].get('mid'):        # where the bands of two lines overlap, the line that runs nearer to the mark is meant
        return min((s for s in over if s.get('mid')), key=lambda s: line_dist(s['mid'], x, y))['id']
    if over:
        return over[-1]['id']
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


def key_point(d, answer_ids, n=48):
    """A point that the grader counts as right: the clickable point of the first answer region nearest its center, and not on its very edge."""
    for a in answer_ids:
        s = next((s for s in regions(d) if s['id'] == a), None)
        if not s:
            continue
        x0, y0, x1, y1 = bounds(s)
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        grid = [(x0 + (i + 0.5) * (x1 - x0) / n, y0 + (j + 0.5) * (y1 - y0) / n) for i in range(n) for j in range(n)]      # as samples() lays them
        grid.sort(key=lambda p: (p[0] - cx) ** 2 + (p[1] - cy) ** 2)      # nearest first, so that a few looks are enough
        best = None
        for x, y in grid:
            if dist(s, x, y) != 0 or hit(d, x, y) not in answer_ids:
                continue
            best = best or (x, y)
            if all(hit(d, x + i, y + j) in answer_ids for i, j in ((0.8, 0), (-0.8, 0), (0, 0.8), (0, -0.8))):
                best = (x, y)
                break
        if best:
            return [round(best[0], 2), round(best[1], 2)]
    return None


def coded_pressure(p):
    """A sea-level pressure as a station plot writes it: the last three digits in tenths (1013.2 becomes 132)."""
    return f'{round(p * 10) % 1000:03d}'


def station_words(s, M):
    """The numbers around a station: temperature above left, dew point below left, coded pressure above right."""
    fs = M / FS
    q, dy, out = 0.88 * fs, (0.98 if s.get('wx') else 0.75) * fs, []
    if 't' in s:
        out.append((f'{s["t"]:g}'.replace('-', '−'), s['x'] - 0.75 * fs, s['y'] - dy, 'end', q))
    if 'td' in s:
        out.append((f'{s["td"]:g}'.replace('-', '−'), s['x'] - 0.75 * fs, s['y'] + dy, 'end', q))
    if 'p' in s:
        out.append((coded_pressure(s['p']), s['x'] + 0.75 * fs, s['y'] - 0.75 * fs, 'start', q))
    return out


def label_spot(s):
    """Where the page writes a shape's label: the middle, or on a curve the point that breaks the line."""
    if s['k'] == 'curve':
        P = smooth(s['pts'], s.get('closed', False), 8)
        q = P[len(P) // 2]
        return q[0], q[1]
    if s['k'] == 'poly':
        A = cx = cy = 0.0
        P = s['pts']
        for (x1, y1), (x2, y2) in zip(P, P[1:] + P[:1]):
            c = x1 * y2 - x2 * y1
            A += c
            cx += (x1 + x2) * c
            cy += (y1 + y2) * c
        if abs(A) > 1e-9:
            return cx / (3 * A), cy / (3 * A)
    x0, y0, x1, y1 = bounds(s)
    return (x0 + x1) / 2, (y0 + y1) / 2


def text_boxes(d):
    """(words, x0, y0, x1, y1, own size) of every piece of writing in the drawing."""
    W, H = d['w'], d['h']
    M = max(W, H)
    fs = M / FS
    out = []

    def add(words, x, y, anchor, size, turn=0):
        wide = text_width(words, size)
        cx = x + (wide / 2 if anchor == 'start' else -wide / 2 if anchor == 'end' else 0) if not turn else x
        r = math.radians(turn or 0)
        hw, hh = wide / 2, size * 0.42
        ex = abs(hw * math.cos(r)) + abs(hh * math.sin(r))
        ey = abs(hw * math.sin(r)) + abs(hh * math.cos(r))
        out.append((words, cx - ex, y - ey, cx + ex, y + ey, size))
    for s in d['shapes']:
        k = s['k']
        for w, x, y, a, size, turn in s.get('tx', []):
            add(w, x, y, a, size, turn)
        if k == 'text' and s.get('text'):
            if s.get('rot') and s.get('anchor', 'start') != 'middle':
                continue                                        # turned words that start at a point: not estimated
            add(s['text'], s['x'], s['y'], s.get('anchor', 'start'), s.get('size') or fs, s.get('rot') or 0)
        elif s.get('label') and k in ('rect', 'poly', 'circle', 'zone', 'curve'):
            x, y = label_spot(s)
            add(s['label'], x, y, 'middle', fs if k != 'curve' else 0.86 * fs)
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
            r, size = math.radians(ang), 0.9 * fs
            add(s['text'], (q1[0] + q2[0]) / 2 + math.sin(r) * 0.62 * size, (q1[1] + q2[1]) / 2 - math.cos(r) * 0.62 * size, 'middle', size, ang)
        elif k == 'station':
            for w, x, y, a, size in station_words(s, M):
                add(w, x, y, a, size)
        elif k in ('high', 'low'):
            size = s.get('size') or 1.7 * fs
            add(k[0].upper(), s['x'], s['y'], 'middle', size)
            if s.get('value'):
                add(s['value'], s['x'], s['y'] + 0.5 * size + 0.55 * fs, 'middle', 0.86 * fs)
        elif k == 'strike' and 0 < s['dip'] < 90:
            r = math.radians(s['az'] + 90)
            add(f'{s["dip"]:g}', s['x'] + 1.15 * fs * math.sin(r), s['y'] - 1.15 * fs * math.cos(r), 'middle', 0.8 * fs)
    return out


def text_collisions(d, share=0.2):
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


def dist_any(shape, x, y):
    """dist() for any closed shape, smooth curves included."""
    if shape['k'] == 'curve' and shape.get('closed'):
        return dist({'k': 'poly', 'pts': smooth(shape['pts'], True, 6)}, x, y)
    return dist(shape, x, y)


def named_beside(s, d, B, fs):
    """True when words stand right beside a shape (a row label next to its bar) or a line leads from words to it."""
    boxes = [b for b in B if re.search(r'[^\W\d_]', b[0])]      # numbers alone, as on an axis, name nothing
    for b in boxes:
        xm, ym = (b[1] + b[3]) / 2, (b[2] + b[4]) / 2
        if any(dist_any(s, x, y) <= 1.1 * fs for x, y in ((b[1], ym), (b[3], ym), (xm, b[2]), (xm, b[4]))):
            return True
    for l in d['shapes']:
        if l['k'] not in ('line', 'arrow', 'pline') or l.get('ghost'):
            continue
        pts = l.get('pts') or [(l['x1'], l['y1']), (l['x2'], l['y2'])] if 'pts' in l or 'x1' in l else []
        if len(pts) < 2:
            continue
        for p, q in ((pts[0], pts[-1]), (pts[-1], pts[0])):
            if dist_any(s, p[0], p[1]) <= 0.3 * fs and any(b[1] - 1.2 * fs <= q[0] <= b[3] + 1.2 * fs and b[2] - fs <= q[1] <= b[4] + fs for b in boxes):
                return True
    return False


def check(d, answer_ids=None):
    """Problems with a parsed drawing (and, for a hotspot, its answer IDs) as (level, message) pairs, level 'error' or
    'warning'; an empty list means fine."""
    probs = []
    W, H = d['w'], d['h']
    M = max(W, H)
    fs = M / FS
    for s in d['shapes']:
        x0, y0, x1, y1 = bounds(s, M)
        if x0 < -0.02 * W or y0 < -0.02 * H or x1 > 1.02 * W or y1 > 1.02 * H:
            probs.append(('error', f'shape {s.get("id") or s["k"]} reaches outside the drawing size {W} by {H} (enlarge size or move the shape)'))
    B = text_boxes(d)
    for words, x0, y0, x1, y1, size in B:
        rim = 0.6 * M / 64
        if x0 < -rim or x1 > W + rim:
            side = 'left' if x0 < -rim else 'right'
            probs.append(('error', f'the words {words[:40]!r} run past the {side} edge of the drawing (about {x1 - x0:.0f} units wide at size {size:.3g}); '
                                   + ('leave more room beside the frame' if any(words == t[0] for s in d['shapes'] for t in s.get('tx', [])) else 'move them, shorten them, set a smaller size= or enlarge the drawing')))
        elif y0 < -rim or y1 > H + rim:
            probs.append(('error', f'the words {words[:40]!r} run past the top or bottom edge of the drawing' +
                          (' (leave more room under the frame)' if any(words == t[0] for s in d['shapes'] for t in s.get('tx', [])) else '')))
        if size < 0.72 * fs:
            probs.append(('error', f'the words {words[:40]!r} are too small to read on a phone (size {size:.3g}; the smallest allowed here is {0.72 * fs:.3g}, and the default is {fs:.3g})'))
    for s in d['shapes']:
        words = s.get('text') or s.get('label') or s.get('xlabel') or s.get('ylabel') or ''
        if re.search(r'\$[^$]+\$|\\[A-Za-z]+', words):
            probs.append(('error', f'drawing text {words[:40]!r} is plain text: write symbols without $...$ or TeX (use Unicode: ², °, ×, ½, δ, μ)'))
    for a, b, f in text_collisions(d):
        probs.append(('warning', f'the words {a[:30]!r} and {b[:30]!r} overlap in the drawing; move one of them (or use an arrow) so both can be read'))
    # color alone must not carry a meaning: a colored region has words in it
    for s in d['shapes']:
        if s.get('fill') in COLORS and not s.get('label') and s['k'] in ('rect', 'poly', 'circle', 'curve') and not s.get('ghost'):
            x0, y0, x1, y1 = bounds(s)
            if min(x1 - x0, y1 - y0) >= 1.2 * fs and not any(dist_any(s, (b[1] + b[3]) / 2, (b[2] + b[4]) / 2) == 0 for b in B) and not named_beside(s, d, B, fs):
                probs.append(('warning', f'the {s["fill"]} {s["k"]} at {x0:g},{y0:g} has no words in it: write the unit symbol or name on it, since some learners cannot tell the colors apart'))
    # a circle drawn in axis units is round only when the two scales agree
    axes = None
    for s in d['shapes']:
        if s['k'] == 'axes':
            axes = s
        if s['k'] == 'circle' and axes and not axes.get('logx') and not axes.get('logy') and s.get('inframe'):
            sx, sy = axes['w'] / abs(axes['x1'] - axes['x0']), axes['h'] / abs(axes['y1'] - axes['y0'])
            if abs(sx / sy - 1) > 0.03:
                probs.append(('error', f'a circle on these axes would not be round: one unit is {sx:.3g} wide and {sy:.3g} high; make the scales equal'))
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
