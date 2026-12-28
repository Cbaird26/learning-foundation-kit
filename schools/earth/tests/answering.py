"""Answering a question through the page, shared by the browser tests: typing worksheet numbers as a learner would, and
clicking a drawing at a point given in the drawing's own coordinates."""


def cell(v):
    """A worksheet value as a learner could type it: plain, or with a power of ten when it is very small or very large."""
    if v != 0 and (abs(v) < 1e-4 or abs(v) >= 1e9):
        return ('%.9e' % v).replace('e-0', 'e-').replace('e+0', 'e').replace('e+', 'e')
    return ('%.10f' % v).rstrip('0').rstrip('.') if isinstance(v, float) else str(v)


def click_drawing(pg, x, y):
    """Click the picture of a hotspot question with a real mouse at (x, y) of the drawing."""
    box = pg.evaluate("""() => { const el = document.querySelector('svg.dw-hot'); el.scrollIntoView({block: 'center'}); const r = el.getBoundingClientRect(), vb = el.viewBox.baseVal;
      return {l: r.left, t: r.top, w: r.width, h: r.height, vx: vb.x, vy: vb.y, vw: vb.width, vh: vb.height}; }""")
    pg.mouse.click(box['l'] + (x - box['vx']) / box['vw'] * box['w'], box['t'] + (y - box['vy']) / box['vh'] * box['h'])
    pg.wait_for_timeout(120)


def wrong_point(pg, st):
    """A point of a hotspot drawing that is not in the answer region: the middle of another region where there is one."""
    return pg.evaluate("""([d, a]) => { const K = window.ToEChecker, mid = (s) => s.k === 'circle' ? [s.cx, s.cy] : s.pts ? s.pts.reduce((o, p) => [o[0] + p[0] / s.pts.length, o[1] + p[1] / s.pts.length], [0, 0]) : [s.x + s.w / 2, s.y + s.h / 2];
      for (const s of d.shapes) { if (!s.id || s.id === a) continue; const p = mid(s); const h = K.hotHit(d, p[0], p[1]); if (h && h !== a) return p; }
      for (let i = 1; i < 20; i++) for (let j = 1; j < 20; j++) { const p = [d.w * i / 20, d.h * j / 20]; if (K.hotHit(d, p[0], p[1]) !== a) return p; }
      return null; }""", [st['drawing'], st['answer']])


# what a STATE script adds for a hotspot question
HOT = "if (it.type === 'hotspot') { o.kp = it.kp; o.drawing = it.drawing; }"
