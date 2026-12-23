/* Chemistry and Biochemistry Learning Foundation — drawings. The validator turns each ```drawing block of a lesson (and the drawing
   of each hotspot item) into JSON; this module draws that JSON as inline SVG: plans, sections, elevations and
   diagrams with architectural line weights, dimensions, doors, windows, stairs and material hatches that follow the
   light and dark themes. Hotspot items use it to show the learner's mark and, after checking, the correct region;
   which region a mark falls in is decided by ToEChecker.hotHit, the same test the grader uses. */
(function (root) {
  'use strict';
  let uid = 0;
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const n2 = (v) => String(Math.round(v * 100) / 100);
  const PX = { 1: 0.75, 2: 1.25, 3: 2, 4: 3 };            // line weights in screen pixels (thin to heavy)
  const DEFW = { rect: 2, poly: 2, pline: 2, circle: 2, line: 2, arrow: 1, dim: 1, door: 1, window: 1, stair: 1, north: 1, grid: 1 };
  const CLICK = { rect: 1, poly: 1, circle: 1, zone: 1 };

  // ---------- material hatches: one set of patterns per drawing, sized to it ----------
  function defs(p, t) {
    const sw = n2(t * 0.09), bg = (w, h) => '<rect class="dw-pbg" width="' + n2(w) + '" height="' + n2(h) + '"/>';
    const pat = (name, w, h, body, rot) => '<pattern id="' + p + name + '" patternUnits="userSpaceOnUse" width="' + n2(w) + '" height="' + n2(h) + '"' +
      (rot ? ' patternTransform="rotate(' + rot + ')"' : '') + '>' + body + '</pattern>';
    const vline = (x, h, extra) => '<line class="dw-h" x1="' + n2(x) + '" y1="0" x2="' + n2(x) + '" y2="' + n2(h) + '" stroke-width="' + sw + '"' + (extra || '') + '/>';
    const hline = (y, w, extra) => '<line class="dw-h" x1="0" y1="' + n2(y) + '" x2="' + n2(w) + '" y2="' + n2(y) + '" stroke-width="' + sw + '"' + (extra || '') + '/>';
    const dot = (x, y, r) => '<circle class="dw-hd" cx="' + n2(x) + '" cy="' + n2(y) + '" r="' + n2(r) + '"/>';
    const out = [];
    out.push(pat('brick', 0.55 * t, t, bg(0.55 * t, t) + vline(0, t), 45));
    out.push(pat('steel', 0.55 * t, t, bg(0.55 * t, t) + vline(0, t) + vline(0.16 * t, t), 45));
    out.push(pat('cmu', 0.9 * t, 0.9 * t, bg(0.9 * t, 0.9 * t) + vline(0, 0.9 * t) + dot(0.45 * t, 0.2 * t, 0.05 * t) + dot(0.6 * t, 0.62 * t, 0.05 * t) + dot(0.3 * t, 0.7 * t, 0.04 * t), 45));
    out.push(pat('rigid', 0.42 * t, 0.42 * t, bg(0.42 * t, 0.42 * t) + vline(0, 0.42 * t) + hline(0, 0.42 * t), 45));
    out.push(pat('stone', 0.8 * t, 1.6 * t, bg(0.8 * t, 1.6 * t) + vline(0, 1.6 * t, ' stroke-dasharray="' + n2(0.7 * t) + ' ' + n2(0.25 * t) + '"'), -45));
    out.push(pat('earth', 1.5 * t, t, bg(1.5 * t, t) + vline(0, t) + vline(0.17 * t, t) + vline(0.34 * t, t), 45));
    const tri = (x, y, s) => '<path class="dw-h" stroke-width="' + sw + '" d="M' + n2(x) + ',' + n2(y) + 'l' + n2(s) + ',' + n2(-1.4 * s) + 'l' + n2(s) + ',' + n2(1.4 * s) + 'z"/>';
    // concrete: an irregular stipple with small aggregate triangles (a 2.4t tile so the repeat is hard to see)
    const cd = [[0.15, 0.2], [0.7, 0.35], [1.1, 0.95], [0.4, 1.05], [0.95, 0.12], [1.6, 0.3], [2.1, 0.75], [1.85, 1.4], [0.3, 1.7], [1.2, 1.9], [2.25, 2.1], [0.75, 2.2], [1.5, 1.05], [0.1, 2.3], [2.0, 1.75]];
    out.push(pat('concrete', 2.4 * t, 2.4 * t, bg(2.4 * t, 2.4 * t) + cd.map((q, i) => dot(q[0] * t, q[1] * t, (i % 3 ? 0.045 : 0.06) * t)).join('') +
      tri(0.25 * t, 0.75 * t, 0.16 * t) + tri(1.45 * t, 0.62 * t, 0.13 * t) + tri(0.75 * t, 1.55 * t, 0.12 * t) + tri(1.75 * t, 2.25 * t, 0.15 * t) + tri(2.05 * t, 1.25 * t, 0.1 * t)));
    const ring = (x, y, r) => '<circle class="dw-h" stroke-width="' + sw + '" cx="' + n2(x) + '" cy="' + n2(y) + '" r="' + n2(r) + '"/>';
    out.push(pat('gravel', 1.1 * t, 1.1 * t, bg(1.1 * t, 1.1 * t) + ring(0.28 * t, 0.3 * t, 0.17 * t) + ring(0.8 * t, 0.42 * t, 0.13 * t) + ring(0.5 * t, 0.85 * t, 0.15 * t) + ring(1.02 * t, 0.98 * t, 0.1 * t)));
    out.push(pat('wood', 2 * t, 0.7 * t, bg(2 * t, 0.7 * t) + '<path class="dw-h" stroke-width="' + sw + '" d="M0,' + n2(0.35 * t) + 'q' + n2(0.5 * t) + ',' + n2(-0.25 * t) + ' ' + n2(t) + ',0t' + n2(t) + ',0"/>'));
    out.push(pat('plywood', t, 0.6 * t, bg(t, 0.6 * t) + hline(0, t) + hline(0.3 * t, t, ' stroke-dasharray="' + n2(0.25 * t) + ' ' + n2(0.15 * t) + '"')));
    out.push(pat('gypsum', 0.7 * t, 0.7 * t, bg(0.7 * t, 0.7 * t) + dot(0.18 * t, 0.2 * t, 0.04 * t) + dot(0.52 * t, 0.5 * t, 0.04 * t)));
    out.push(pat('membrane', 0.26 * t, 0.26 * t, '<rect class="dw-mem" width="' + n2(0.26 * t) + '" height="' + n2(0.26 * t) + '"/>' + dot(0.13 * t, 0.13 * t, 0.07 * t)));
    out.push(pat('water', 1.6 * t, 0.7 * t, '<rect class="dw-glass" width="' + n2(1.6 * t) + '" height="' + n2(0.7 * t) + '"/><path class="dw-wave" stroke-width="' + sw + '" d="M0,' + n2(0.35 * t) + 'q' + n2(0.4 * t) + ',' + n2(-0.22 * t) + ' ' + n2(0.8 * t) + ',0t' + n2(0.8 * t) + ',0"/>'));
    // batt insulation as a pattern (polygons and circles; rectangles get a coil drawn to fit the layer)
    out.push(pat('insulation', 0.8 * t, 1.2 * t, bg(0.8 * t, 1.2 * t) + '<path class="dw-h" stroke-width="' + sw + '" d="M0,' + n2(1.1 * t) + 'c' + n2(0.1 * t) + ',' + n2(-1.3 * t) + ' ' + n2(0.7 * t) + ',' + n2(-1.3 * t) + ' ' + n2(0.8 * t) + ',0"/>'));
    return '<defs>' + out.join('') + '</defs>';
  }
  const PATTERNED = { brick: 1, steel: 1, cmu: 1, rigid: 1, stone: 1, earth: 1, concrete: 1, gravel: 1, wood: 1, plywood: 1, gypsum: 1, membrane: 1, water: 1, insulation: 1 };
  function fillAttr(f, p) {
    if (!f || f === 'none') return ' fill="none"';
    if (f === 'white') return ' class-fill="dw-f-white"';
    if (f === 'solid') return ' class-fill="dw-f-solid"';
    if (f === 'dark') return ' class-fill="dw-f-dark"';
    if (f === 'glass') return ' class-fill="dw-glass"';
    if (PATTERNED[f]) return ' fill="url(#' + p + f + ')"';
    return ' fill="none"';
  }
  // a shape's class list: stroke style plus a fill class when the fill is a theme color
  function attrs(s, p, extraCls) {
    const fa = fillAttr(s.fill, p);
    const m = /class-fill="([^"]+)"/.exec(fa);
    const w = PX[s.weight || DEFW[s.k] || 2];
    let a = ' class="dw-s' + (m ? ' ' + m[1] : '') + (extraCls ? ' ' + extraCls : '') + '"' + (m ? '' : fa) + ' stroke-width="' + w + '"';
    if (s.dash) a += ' stroke-dasharray="6 4"';
    else if (s.center) a += ' stroke-dasharray="14 4 3 4"';
    return a;
  }

  // ---------- geometry helpers ----------
  function centroid(pts) {
    let A = 0, cx = 0, cy = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length], c = x1 * y2 - x2 * y1;
      A += c; cx += (x1 + x2) * c; cy += (y1 + y2) * c;
    }
    if (Math.abs(A) < 1e-9) { const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; }
    return [cx / (3 * A), cy / (3 * A)];
  }
  function center(s) {
    if (s.k === 'rect' || s.k === 'zone') return [s.x + s.w / 2, s.y + s.h / 2];
    if (s.k === 'circle') return [s.cx, s.cy];
    if (s.k === 'poly') return centroid(s.pts);
    return [0, 0];
  }
  const pts = (a) => a.map((q) => n2(q[0]) + ',' + n2(q[1])).join(' ');
  function arrowHead(x1, y1, x2, y2, L) {
    const a = Math.atan2(y2 - y1, x2 - x1), b = 0.42;
    const p1 = [x2 - L * Math.cos(a - b), y2 - L * Math.sin(a - b)], p2 = [x2 - L * Math.cos(a + b), y2 - L * Math.sin(a + b)];
    return '<polygon class="dw-ah" points="' + pts([[x2, y2], p1, p2]) + '"/>';
  }
  function text(x, y, str, size, anchor, rot, cls) {
    const halo = n2(size * 0.24);
    return '<text class="dw-t' + (cls ? ' ' + cls : '') + '" x="' + n2(x) + '" y="' + n2(y) + '" font-size="' + n2(size) + '" text-anchor="' + (anchor || 'middle') + '" dominant-baseline="central"' +
      ' style="stroke-width:' + halo + 'px"' + (rot ? ' transform="rotate(' + n2(rot) + ' ' + n2(x) + ' ' + n2(y) + ')"' : '') + '>' + esc(str) + '</text>';
  }
  // batt insulation in a rectangle: a coil drawn across the layer's thickness, clipped to the layer
  function coil(s, clipId) {
    const horiz = s.w >= s.h, T = horiz ? s.h : s.w, L = horiz ? s.w : s.h;
    const a = 0.6 * T / (2 * Math.PI), b = 0.23 * T, d = 0.42 * T, mid = T / 2;
    const out = [];
    for (let u = -2 * Math.PI; ; u += Math.PI / 12) {
      const along = a * u - b * Math.sin(u), across = mid - d * Math.cos(u);
      out.push(horiz ? [s.x + along, s.y + across] : [s.x + across, s.y + along]);
      if (along > L + T) break;
    }
    return '<polyline class="dw-coil" clip-path="url(#' + clipId + ')" points="' + pts(out) + '"/>';
  }

  // ---------- one shape ----------
  function shape(s, p, t, fs, o) {
    const k = s.k;
    if (k === 'rect') {
      let h = '<rect' + attrs(s, p, s.fill === 'insulation' ? 'dw-f-white' : '') + ' x="' + n2(s.x) + '" y="' + n2(s.y) + '" width="' + n2(s.w) + '" height="' + n2(s.h) + '"/>';
      if (s.fill === 'insulation') {
        const cid = p + 'c' + (o.clip++);
        h = '<clipPath id="' + cid + '"><rect x="' + n2(s.x) + '" y="' + n2(s.y) + '" width="' + n2(s.w) + '" height="' + n2(s.h) + '"/></clipPath>' + h.replace(/ fill="[^"]*"/, '') + coil(s, cid);
      }
      return h;
    }
    if (k === 'zone') return '';
    if (k === 'poly') return '<polygon' + attrs(s, p) + ' points="' + pts(s.pts) + '"/>';
    if (k === 'pline') return '<polyline' + attrs(Object.assign({}, s, { fill: 'none' }), p) + ' points="' + pts(s.pts) + '"/>';
    if (k === 'circle') return '<circle' + attrs(s, p) + ' cx="' + n2(s.cx) + '" cy="' + n2(s.cy) + '" r="' + n2(s.r) + '"/>';
    if (k === 'line') return '<line' + attrs(s, p) + ' x1="' + n2(s.x1) + '" y1="' + n2(s.y1) + '" x2="' + n2(s.x2) + '" y2="' + n2(s.y2) + '"/>';
    if (k === 'arrow') return '<line' + attrs(s, p) + ' x1="' + n2(s.x1) + '" y1="' + n2(s.y1) + '" x2="' + n2(s.x2) + '" y2="' + n2(s.y2) + '"/>' + arrowHead(s.x1, s.y1, s.x2, s.y2, 0.75 * t);
    if (k === 'text') return text(s.x, s.y, s.text, s.size || fs, s.anchor || 'start', s.rot || 0);
    if (k === 'dim') {
      const dx = s.x2 - s.x1, dy = s.y2 - s.y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = uy, ny = -ux, off = s.off || 0;
      const q1 = [s.x1 + nx * off, s.y1 + ny * off], q2 = [s.x2 + nx * off, s.y2 + ny * off];
      let h = '';
      if (off) {
        const sg = off > 0 ? 1 : -1, gap = 0.3 * t, ext = 0.45 * t;
        [[s.x1, s.y1, q1], [s.x2, s.y2, q2]].forEach(([x, y, q]) => {
          h += '<line class="dw-s" stroke-width="' + PX[1] + '" x1="' + n2(x + nx * sg * gap) + '" y1="' + n2(y + ny * sg * gap) + '" x2="' + n2(q[0] + nx * sg * ext) + '" y2="' + n2(q[1] + ny * sg * ext) + '"/>';
        });
      }
      h += '<line class="dw-s" stroke-width="' + PX[1] + '" x1="' + n2(q1[0] - ux * 0.4 * t) + '" y1="' + n2(q1[1] - uy * 0.4 * t) + '" x2="' + n2(q2[0] + ux * 0.4 * t) + '" y2="' + n2(q2[1] + uy * 0.4 * t) + '"/>';
      const tx = (ux + nx) * 0.36 * t, ty = (uy + ny) * 0.36 * t;
      [q1, q2].forEach((q) => { h += '<line class="dw-s" stroke-width="' + PX[3] + '" x1="' + n2(q[0] - tx) + '" y1="' + n2(q[1] - ty) + '" x2="' + n2(q[0] + tx) + '" y2="' + n2(q[1] + ty) + '"/>'; });
      let ang = Math.atan2(dy, dx) * 180 / Math.PI;
      while (ang > 90) ang -= 180;
      while (ang <= -90) ang += 180;
      if (ang > 89.9) ang -= 180;
      const r = ang * Math.PI / 180, upx = Math.sin(r), upy = -Math.cos(r), size = 0.9 * fs;
      const mx = (q1[0] + q2[0]) / 2 + upx * 0.62 * size, my = (q1[1] + q2[1]) / 2 + upy * 0.62 * size;
      return h + text(mx, my, s.text, size, 'middle', ang, 'dw-dim');
    }
    if (k === 'door') {
      const a = s.rot * Math.PI / 180, ao = a + (s.swing === 'left' ? -1 : 1) * Math.PI / 2;
      const c = [s.x + s.w * Math.cos(a), s.y + s.w * Math.sin(a)], e = [s.x + s.w * Math.cos(ao), s.y + s.w * Math.sin(ao)];
      return '<line class="dw-s" stroke-width="' + PX[s.weight || 2] + '" x1="' + n2(s.x) + '" y1="' + n2(s.y) + '" x2="' + n2(e[0]) + '" y2="' + n2(e[1]) + '"/>' +
        '<path class="dw-s" stroke-width="' + PX[1] + '" stroke-dasharray="4 3" fill="none" d="M' + n2(e[0]) + ',' + n2(e[1]) + 'A' + n2(s.w) + ',' + n2(s.w) + ' 0 0 ' + (s.swing === 'left' ? 1 : 0) + ' ' + n2(c[0]) + ',' + n2(c[1]) + '"/>';
    }
    if (k === 'window') {
      const dx = s.x2 - s.x1, dy = s.y2 - s.y1, L = Math.hypot(dx, dy) || 1, nx = dy / L * 0.45 * t, ny = -dx / L * 0.45 * t;
      let h = '<polygon class="dw-f-white" points="' + pts([[s.x1 + nx, s.y1 + ny], [s.x2 + nx, s.y2 + ny], [s.x2 - nx, s.y2 - ny], [s.x1 - nx, s.y1 - ny]]) + '"/>';
      [-1, 0, 1].forEach((f) => { h += '<line class="dw-s" stroke-width="' + PX[1] + '" x1="' + n2(s.x1 + f * nx) + '" y1="' + n2(s.y1 + f * ny) + '" x2="' + n2(s.x2 + f * nx) + '" y2="' + n2(s.y2 + f * ny) + '"/>'; });
      [[s.x1, s.y1], [s.x2, s.y2]].forEach(([x, y]) => { h += '<line class="dw-s" stroke-width="' + PX[2] + '" x1="' + n2(x + nx) + '" y1="' + n2(y + ny) + '" x2="' + n2(x - nx) + '" y2="' + n2(y - ny) + '"/>'; });
      return h;
    }
    if (k === 'stair') {
      const dir = s.dir || (s.h >= s.w ? 'up' : 'right'), vert = dir === 'up' || dir === 'down';
      let h = '<rect class="dw-s" stroke-width="' + PX[2] + '" fill="none" x="' + n2(s.x) + '" y="' + n2(s.y) + '" width="' + n2(s.w) + '" height="' + n2(s.h) + '"/>';
      for (let i = 1; i < s.n; i++) {
        h += vert ? '<line class="dw-s" stroke-width="' + PX[1] + '" x1="' + n2(s.x) + '" y1="' + n2(s.y + i * s.h / s.n) + '" x2="' + n2(s.x + s.w) + '" y2="' + n2(s.y + i * s.h / s.n) + '"/>'
          : '<line class="dw-s" stroke-width="' + PX[1] + '" x1="' + n2(s.x + i * s.w / s.n) + '" y1="' + n2(s.y) + '" x2="' + n2(s.x + i * s.w / s.n) + '" y2="' + n2(s.y + s.h) + '"/>';
      }
      const cx = s.x + s.w / 2, cy = s.y + s.h / 2, m = 0.35 * t;
      const tail = { up: [cx, s.y + s.h - m], down: [cx, s.y + m], left: [s.x + s.w - m, cy], right: [s.x + m, cy] }[dir];
      const head = { up: [cx, s.y + m], down: [cx, s.y + s.h - m], left: [s.x + m, cy], right: [s.x + s.w - m, cy] }[dir];
      h += '<line class="dw-s" stroke-width="' + PX[1] + '" x1="' + n2(tail[0]) + '" y1="' + n2(tail[1]) + '" x2="' + n2(head[0]) + '" y2="' + n2(head[1]) + '"/>' + arrowHead(tail[0], tail[1], head[0], head[1], 0.7 * t);
      const lab = { up: [cx, s.y + s.h + 0.7 * fs], down: [cx, s.y - 0.7 * fs], left: [s.x + s.w + 0.4 * t, cy], right: [s.x - 0.4 * t, cy] }[dir];
      return h + text(lab[0], lab[1], 'UP', 0.8 * fs, dir === 'left' ? 'start' : dir === 'right' ? 'end' : 'middle', 0);
    }
    if (k === 'north') {
      const r = s.r;
      return '<circle class="dw-s" stroke-width="' + PX[1] + '" fill="none" cx="' + n2(s.x) + '" cy="' + n2(s.y) + '" r="' + n2(r) + '"/>' +
        '<polygon class="dw-ah" points="' + pts([[s.x, s.y - 0.9 * r], [s.x + 0.42 * r, s.y + 0.6 * r], [s.x, s.y + 0.25 * r], [s.x - 0.42 * r, s.y + 0.6 * r]]) + '"/>' +
        text(s.x, s.y - r - 0.6 * fs, 'N', 0.9 * fs, 'middle', 0, 'dw-b');
    }
    if (k === 'grid') {
      let h = '';
      for (let x = s.x1; x <= s.x2 + 1e-9; x += s.step) h += '<line class="dw-grid" x1="' + n2(x) + '" y1="' + n2(s.y1) + '" x2="' + n2(x) + '" y2="' + n2(s.y2) + '"/>';
      for (let y = s.y1; y <= s.y2 + 1e-9; y += s.step) h += '<line class="dw-grid" x1="' + n2(s.x1) + '" y1="' + n2(y) + '" x2="' + n2(s.x2) + '" y2="' + n2(y) + '"/>';
      return h;
    }
    return '';
  }
  function outline(s) {
    if (s.k === 'rect' || s.k === 'zone') return '<rect class="dw-ans" x="' + n2(s.x) + '" y="' + n2(s.y) + '" width="' + n2(s.w) + '" height="' + n2(s.h) + '"/>';
    if (s.k === 'poly') return '<polygon class="dw-ans" points="' + pts(s.pts) + '"/>';
    if (s.k === 'circle') return '<circle class="dw-ans" cx="' + n2(s.cx) + '" cy="' + n2(s.cy) + '" r="' + n2(s.r) + '"/>';
    return '';
  }

  /* svg(d, o): the drawing as an SVG string.
     o.hot: an interactive hotspot drawing (focusable; the page wires clicks and keys);
     o.mark: the learner's mark {x, y}; o.markCls: 'right' or 'wrong'; o.answer: region IDs to show as the correct answer;
     o.label: the accessible name (otherwise the title and the drawing's words). */
  function svg(d, o) {
    o = o || {};
    const W = d.w, H = d.h, M = Math.max(W, H), t = M / 64, fs = M / 40, p = 'dw' + (++uid) + '-';
    const pad = 1.2 * t, ctx = { clip: 0 };
    const vb = [-pad, -pad, W + 2 * pad, H + 2 * pad];
    let body = '', labels = '';
    d.shapes.forEach((s) => {
      body += shape(s, p, t, fs, ctx);
      if (s.label) { const c = center(s); labels += text(c[0], c[1], s.label, fs, 'middle', 0, 'dw-lab'); }
    });
    let over = '';
    if (o.answer && o.answer.length) d.shapes.forEach((s) => { if (s.id && CLICK[s.k] && o.answer.indexOf(s.id) >= 0) over += outline(s); });
    if (o.mark && isFinite(o.mark.x) && isFinite(o.mark.y)) {
      const r = 0.85 * t, x = o.mark.x, y = o.mark.y;
      over += '<g class="dw-mk' + (o.markCls ? ' ' + o.markCls : '') + '"><circle cx="' + n2(x) + '" cy="' + n2(y) + '" r="' + n2(r) + '"/>' +
        '<line x1="' + n2(x - 1.9 * r) + '" y1="' + n2(y) + '" x2="' + n2(x - 0.45 * r) + '" y2="' + n2(y) + '"/><line x1="' + n2(x + 0.45 * r) + '" y1="' + n2(y) + '" x2="' + n2(x + 1.9 * r) + '" y2="' + n2(y) + '"/>' +
        '<line x1="' + n2(x) + '" y1="' + n2(y - 1.9 * r) + '" x2="' + n2(x) + '" y2="' + n2(y - 0.45 * r) + '"/><line x1="' + n2(x) + '" y1="' + n2(y + 0.45 * r) + '" x2="' + n2(x) + '" y2="' + n2(y + 1.9 * r) + '"/></g>';
    }
    const words = d.shapes.filter((s) => s.text || s.label).map((s) => s.text || s.label);
    const name = o.label || ((d.title ? 'Drawing: ' + d.title : 'Drawing') + (words.length ? '. Labels: ' + words.slice(0, 30).join(', ') : ''));
    const role = o.hot ? ' role="application" tabindex="0" aria-roledescription="drawing to mark"' : ' role="img"';
    return '<svg class="dw' + (o.hot ? ' dw-hot' : '') + (o.cls ? ' ' + o.cls : '') + '" xmlns="http://www.w3.org/2000/svg" viewBox="' + vb.map(n2).join(' ') + '"' + role +
      ' aria-label="' + esc(name) + '" data-w="' + W + '" data-h="' + H + '" data-pad="' + n2(pad) + '"' + (o.hot ? ' data-t="' + n2(t) + '"' : '') + '>' + defs(p, t) +
      '<rect class="dw-paper" x="' + n2(-pad) + '" y="' + n2(-pad) + '" width="' + n2(W + 2 * pad) + '" height="' + n2(H + 2 * pad) + '"/>' + body + labels + over + '</svg>';
  }
  function caption(d) {
    const parts = [];
    if (d.title) parts.push('<span class="dw-title">' + esc(d.title) + '</span>');
    if (d.scale) parts.push('<span class="dw-scale">Scale: ' + esc(d.scale) + '</span>');
    return parts.length ? '<figcaption>' + parts.join('') + '</figcaption>' : '';
  }
  // a figure in lesson text
  function figure(d, o) { return '<figure class="dw-fig"><div class="dw-wrap">' + svg(d, o) + '</div>' + caption(d) + '</figure>'; }

  // the drawing coordinates of a pointer event on a rendered drawing
  function pointFromEvent(el, ev) {
    const r = el.getBoundingClientRect(), vb = el.viewBox.baseVal;
    return { x: vb.x + (ev.clientX - r.left) / r.width * vb.width, y: vb.y + (ev.clientY - r.top) / r.height * vb.height };
  }

  const api = { svg: svg, figure: figure, caption: caption, pointFromEvent: pointFromEvent, center: center };
  root.ToEDraw = api;
  // ```drawingjson blocks in any lesson text render as figures
  if (root.ToEText && root.ToEText.blockRenderers) {
    root.ToEText.blockRenderers.drawingjson = (body) => {
      try { return figure(JSON.parse(body)); } catch (e) { return '<p class="faint">[The drawing could not be shown.]</p>'; }
    };
  }
})(typeof window !== 'undefined' ? window : this);
