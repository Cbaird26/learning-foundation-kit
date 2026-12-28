"""Draw the contour lines behind the home page's title (a made-up landscape) as a small SVG and print its CSS mask.
Run once; the result is pasted into src/app.css (.masthead::before)."""
import numpy as np, urllib.parse
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
W, H = 1200, 420
x, y = np.meshgrid(np.linspace(0, W, 241), np.linspace(0, H, 85))
hills = [(980, 130, 210, 120, 1.0), (760, 330, 190, 90, 0.62), (1130, 340, 120, 110, 0.7), (520, 90, 230, 100, 0.42), (160, 300, 260, 130, 0.38), (330, 10, 160, 60, 0.3)]
z = 0.16 * np.sin(x / 170) * np.cos(y / 120)
for cx, cy, sx, sy, a in hills: z += a * np.exp(-((x - cx) / sx) ** 2 - ((y - cy) / sy) ** 2)
cs = plt.contour(x, y, z, levels=np.arange(-0.1, 1.2, 0.085))
thin, thick = [], []
for k, segs in enumerate(cs.allsegs):
    for s in segs:
        if len(s) < 8: continue
        p = s[::3] if len(s) > 24 else s
        if (s[-1] != p[-1]).any(): p = np.vstack([p, s[-1]])
        closed = np.hypot(*(s[0] - s[-1])) < 1
        # a smooth curve through the kept points: quadratic pieces through midpoints
        q = [f'{v[0]:.0f} {v[1]:.0f}' for v in p]
        m = [(p[i] + p[i + 1]) / 2 for i in range(len(p) - 1)]
        d = f'M{q[0]}L{m[0][0]:.0f} {m[0][1]:.0f}' + ''.join(f'Q{q[i]} {m[i][0]:.0f} {m[i][1]:.0f}' for i in range(1, len(m))) + f'L{q[-1]}'
        (thick if k % 5 == 0 else thin).append(d)
svg = (f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {W} {H}' preserveAspectRatio='xMaxYMid slice'><g fill='none' stroke='#000' stroke-linecap='round'>"
       f"<path stroke-width='1.1' d='{''.join(thin)}'/><path stroke-width='2.2' d='{''.join(thick)}'/></g></svg>")
uri = 'data:image/svg+xml,' + svg.replace('#', '%23').replace('<', '%3C').replace('>', '%3E')
open('/tmp/contours.svg', 'w').write(svg); open('/tmp/contours.uri', 'w').write(uri)
print(len(svg), 'characters')
