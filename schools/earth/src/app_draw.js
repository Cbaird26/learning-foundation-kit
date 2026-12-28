/* Earth and Climate Science Learning Foundation — drawings. The validator turns each ```drawing block of a lesson (and the
   drawing of each hotspot item) into JSON; this module draws that JSON as inline SVG: maps, cross-sections, columns, graphs,
   weather charts, soundings and stereonets that follow the light and dark themes. The words and grid lines of a frame are laid
   out by toolkit/drawfmt.py (tx, gx, gy); the same layout is repeated here only for the pictures a Python program makes.
   Hotspot items use it to show the learner's mark and, after checking, the correct region; which region a mark falls in is
   decided by ToEChecker.hotHit, the same test the grader uses. */
(function (root) {
  'use strict';
  let uid = 0;
  const FS = 34;                                          // default letters: this fraction of the larger side (as in drawfmt.py)
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const n2 = (v) => String(Math.round(v * 100) / 100);
  const PX = { 1: 0.75, 2: 1.4, 3: 2.2, 4: 3.4 };          // line weights in screen pixels (thin to heavy)
  const DEFW = { rect: 1, poly: 1, pline: 2, curve: 2, circle: 1, line: 2, arrow: 1, dim: 1, fault: 3, front: 2 };
  const CLICK = { rect: 1, poly: 1, circle: 1, zone: 1 };
  const COLORS = { yellow: 1, orange: 1, green: 1, blue: 1, purple: 1, pink: 1, brown: 1, gray: 1 };

  // ---------- patterns: one set per drawing, sized to it, and only those the drawing uses ----------
  const PAT = (function () {
    const sw = (t) => n2(t * 0.1);
    const L = (t, d, w) => '<path class="dw-h" stroke-width="' + n2(t * (w || 0.1)) + '" d="' + d + '"/>';
    const dot = (t, x, y, r) => '<circle class="dw-hd" cx="' + n2(x * t) + '" cy="' + n2(y * t) + '" r="' + n2(r * t) + '"/>';
    const ring = (t, x, y, r) => '<circle class="dw-h" stroke-width="' + sw(t) + '" cx="' + n2(x * t) + '" cy="' + n2(y * t) + '" r="' + n2(r * t) + '"/>';
    const p = (t, a) => a.map((q) => q[0] + n2(q[1] * t) + (q.length > 2 ? ',' + n2(q[2] * t) : '')).join('');
    const seg = (t, x1, y1, x2, y2, w) => L(t, p(t, [['M', x1, y1], ['L', x2, y2]]), w);
    const tri = (t, x, y, s) => L(t, p(t, [['M', x, y], ['l', s / 2, -0.87 * s], ['l', s / 2, 0.87 * s]]) + 'z');
    // name: [tile width, tile height (in units of t), body, rotation]
    return {
      sandstone: [1.0, 1.0, (t) => dot(t, 0.25, 0.25, 0.085) + dot(t, 0.75, 0.75, 0.085)],
      sand: [0.66, 0.66, (t) => dot(t, 0.16, 0.16, 0.06) + dot(t, 0.5, 0.48, 0.06)],
      siltstone: [1.7, 1.1, (t) => seg(t, 0.1, 0.28, 0.62, 0.28) + dot(t, 1.2, 0.28, 0.075) + dot(t, 0.36, 0.83, 0.075) + seg(t, 0.95, 0.83, 1.47, 0.83)],
      shale: [1.6, 0.86, (t) => seg(t, 0.05, 0.22, 0.95, 0.22) + seg(t, 0.85, 0.65, 1.6, 0.65) + seg(t, 0, 0.65, 0.15, 0.65)],
      clay: [2.0, 0.6, (t) => seg(t, 0.1, 0.15, 1.6, 0.15) + seg(t, 1.1, 0.45, 2, 0.45) + seg(t, 0, 0.45, 0.6, 0.45)],
      limestone: [2.0, 1.3, (t) => seg(t, 0, 0.02, 2, 0.02) + seg(t, 0, 0.67, 2, 0.67) + seg(t, 0.5, 0, 0.5, 0.67) + seg(t, 1.5, 0.67, 1.5, 1.3)],
      dolostone: [2.0, 1.3, (t) => seg(t, 0, 0.02, 2, 0.02) + seg(t, 0, 0.67, 2, 0.67) + seg(t, 0.72, 0, 0.4, 0.67) + seg(t, 1.72, 0.67, 1.4, 1.3)],
      conglomerate: [2.0, 1.7, (t) => ring(t, 0.45, 0.45, 0.3) + ring(t, 1.4, 0.38, 0.2) + ring(t, 1.1, 1.15, 0.33) + ring(t, 0.3, 1.3, 0.18) + dot(t, 0.95, 0.35, 0.06) + dot(t, 1.75, 0.85, 0.06) + dot(t, 0.62, 0.95, 0.06) + dot(t, 1.72, 1.45, 0.06)],
      gravel: [1.3, 1.3, (t) => ring(t, 0.32, 0.34, 0.2) + ring(t, 0.95, 0.5, 0.15) + ring(t, 0.58, 0.98, 0.18)],
      chert: [1.5, 1.4, (t) => tri(t, 0.12, 0.6, 0.55) + tri(t, 0.87, 1.25, 0.55)],
      salt: [0.9, 0.9, (t) => seg(t, 0, 0.02, 0.9, 0.02) + seg(t, 0.02, 0, 0.02, 0.9)],
      granite: [1.6, 1.6, (t) => seg(t, 0.2, 0.42, 0.64, 0.42) + seg(t, 0.42, 0.2, 0.42, 0.64) + seg(t, 1.0, 1.22, 1.44, 1.22) + seg(t, 1.22, 1.0, 1.22, 1.44)],
      basalt: [1.4, 1.3, (t) => L(t, p(t, [['M', 0.12, 0.5], ['L', 0.34, 0.14], ['L', 0.56, 0.5]])) + L(t, p(t, [['M', 0.82, 1.15], ['L', 1.04, 0.79], ['L', 1.26, 1.15]]))],
      tuff: [1.5, 1.2, (t) => L(t, p(t, [['M', 0.15, 0.2], ['L', 0.32, 0.5], ['L', 0.49, 0.2]])) + L(t, p(t, [['M', 0.9, 0.8], ['L', 1.07, 1.1], ['L', 1.24, 0.8]])) + dot(t, 1.1, 0.3, 0.06) + dot(t, 0.35, 0.92, 0.06)],
      gneiss: [2.4, 1.2, (t) => L(t, p(t, [['M', 0, 0.3], ['q', 0.6, -0.4], [' ', 1.2, 0], ['t', 1.2, 0]]), 0.22) + L(t, p(t, [['M', 0, 0.9], ['q', 0.6, -0.4], [' ', 1.2, 0], ['t', 1.2, 0]]))],
      schist: [1.8, 0.9, (t) => L(t, p(t, [['M', 0.05, 0.28], ['q', 0.2, -0.3], [' ', 0.4, 0], ['t', 0.4, 0]])) + L(t, p(t, [['M', 0.95, 0.72], ['q', 0.2, -0.3], [' ', 0.4, 0], ['t', 0.4, 0]]))],
      till: [2.2, 2.0, (t) => tri(t, 0.2, 0.7, 0.5) + tri(t, 1.35, 1.75, 0.42) + ring(t, 1.5, 0.5, 0.2) + dot(t, 0.95, 0.35, 0.07) + dot(t, 0.5, 1.3, 0.07) + dot(t, 1.95, 1.1, 0.07) + dot(t, 1.05, 1.1, 0.06) + dot(t, 0.75, 1.75, 0.06)],
      soil: [1.7, 1.1, (t) => seg(t, 0, 0, 0, 1.1) + seg(t, 0.2, 0, 0.2, 1.1) + seg(t, 0.4, 0, 0.4, 1.1), 45],
      water: [1.9, 0.9, (t) => '<path class="dw-wave" stroke-width="' + sw(t) + '" d="' + p(t, [['M', 0, 0.45], ['q', 0.24, -0.25], [' ', 0.475, 0], ['t', 0.475, 0], ['t', 0.475, 0], ['t', 0.475, 0]]) + '"/>', 0, 'dw-c-water'],
      ice: [1.6, 1.6, (t) => '<path class="dw-wave" stroke-width="' + sw(t) + '" d="' + p(t, [['M', 0.1, 0.5], ['L', 0.7, 0.1], ['M', 0.9, 1.4], ['L', 1.5, 1.0]]) + '"/>', 0, 'dw-c-ice'],
    };
  })();
  function defs(used, p, t) {
    let h = '';
    Object.keys(used).forEach((k) => {
      const q = PAT[k]; if (!q) return;
      h += '<pattern id="' + p + k + '" patternUnits="userSpaceOnUse" width="' + n2(q[0] * t) + '" height="' + n2(q[1] * t) + '"' + (q[3] ? ' patternTransform="rotate(' + q[3] + ')"' : '') + '>' +
        '<rect class="' + (q[4] || 'dw-pbg') + '" width="' + n2(q[0] * t) + '" height="' + n2(q[1] * t) + '"/>' + q[2](t) + '</pattern>';
    });
    return h;
  }
  // a shape's class list and stroke: fills are theme colors (classes) or patterns
  function attrs(s, p, cls) {
    const f = s.fill, tone = s.tone ? ' dw-tn-' + s.tone : '';
    let c = 'dw-s' + tone + (cls ? ' ' + cls : ''), fill = '';
    if (!f || f === 'none') fill = ' fill="none"';
    else if (PAT[f]) fill = ' fill="url(#' + p + f + ')"';
    else c += COLORS[f] || f === 'coal' ? ' dw-c-' + f : f === 'white' ? ' dw-f-white' : f === 'solid' ? ' dw-f-solid' : ' dw-f-dark';      // dark and coal
    let a = ' class="' + c + '"' + fill + ' stroke-width="' + PX[s.weight || DEFW[s.k] || 2] + '"';
    if (s.dash) a += ' stroke-dasharray="6 4"';
    else if (s.center) a += ' stroke-dasharray="14 4 3 4"';
    return a;
  }

  // ---------- geometry helpers ----------
  const P2 = (a) => a.map((q) => n2(q[0]) + ',' + n2(q[1])).join(' ');
  function centroid(pts) {
    let A = 0, cx = 0, cy = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length], c = x1 * y2 - x2 * y1;
      A += c; cx += (x1 + x2) * c; cy += (y1 + y2) * c;
    }
    if (Math.abs(A) < 1e-9) { const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; }
    return [cx / (3 * A), cy / (3 * A)];
  }
  // the same smooth curve as drawfmt.smooth
  function smooth(pts, closed, k) {
    const n = pts.length; k = k || 8;
    if (n < 3 && !closed) return pts.slice();
    const get = closed ? (i) => pts[((i % n) + n) % n] : (i) => pts[Math.max(0, Math.min(n - 1, i))], out = [];
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      for (let j = 0; j < k; j++) {
        const t = j / k, a = Math.pow(1 - t, 3), b = 3 * t * (1 - t) * (1 - t), c = 3 * t * t * (1 - t), d = t * t * t;
        out.push([a * p1[0] + b * c1[0] + c * c2[0] + d * p2[0], a * p1[1] + b * c1[1] + c * c2[1] + d * p2[1]]);
      }
    }
    if (!closed) out.push(pts[n - 1].slice());
    return out;
  }
  function curvePath(pts, closed) {
    const n = pts.length;
    if (n < 3 && !closed) return 'M' + pts.map((q) => n2(q[0]) + ' ' + n2(q[1])).join('L');
    const get = closed ? (i) => pts[((i % n) + n) % n] : (i) => pts[Math.max(0, Math.min(n - 1, i))];
    let d = 'M' + n2(pts[0][0]) + ' ' + n2(pts[0][1]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
      d += 'C' + [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]].map(n2).join(' ');
    }
    return d + (closed ? 'Z' : '');
  }
  // points at even distances along a line, each with the direction of travel
  function along(pts, step, first) {
    const out = [];
    let left = first == null ? step / 2 : first;
    for (let i = 0; i + 1 < pts.length; i++) {
      const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], L = Math.hypot(dx, dy);
      if (!L) continue;
      while (left <= L) { out.push([pts[i][0] + dx * left / L, pts[i][1] + dy * left / L, dx / L, dy / L]); left += step; }
      left -= L;
    }
    return out;
  }
  const lengthOf = (pts) => pts.reduce((a, q, i) => a + (i ? Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) : 0), 0);
  function arrowHead(x1, y1, x2, y2, L, cls) {
    const a = Math.atan2(y2 - y1, x2 - x1), b = 0.42;
    return '<polygon class="' + (cls || 'dw-ah') + '" points="' + P2([[x2, y2], [x2 - L * Math.cos(a - b), y2 - L * Math.sin(a - b)], [x2 - L * Math.cos(a + b), y2 - L * Math.sin(a + b)]]) + '"/>';
  }
  function text(x, y, str, size, anchor, rot, cls) {
    return '<text class="dw-t' + (cls ? ' ' + cls : '') + '" x="' + n2(x) + '" y="' + n2(y) + '" font-size="' + n2(size) + '" text-anchor="' + (anchor || 'middle') + '" dominant-baseline="central"' +
      ' style="stroke-width:' + n2(size * 0.24) + 'px"' + (rot ? ' transform="rotate(' + n2(rot) + ' ' + n2(x) + ' ' + n2(y) + ')"' : '') + '>' + esc(str).replace(/ {2,}/g, (g) => '\u00a0'.repeat(g.length)) + '</text>';      // a run of spaces that a writer put between two entries stays
  }
  const ln = (x1, y1, x2, y2, w, cls) => '<line class="dw-s' + (cls ? ' ' + cls : '') + '" stroke-width="' + PX[w || 1] + '" x1="' + n2(x1) + '" y1="' + n2(y1) + '" x2="' + n2(x2) + '" y2="' + n2(y2) + '"/>';
  function labelSpot(s) {
    if (s.k === 'curve') { const q = smooth(s.pts, s.closed, 8); return q[Math.floor(q.length / 2)]; }
    if (s.k === 'poly') return centroid(s.pts);
    if (s.k === 'circle') return [s.cx, s.cy];
    return [s.x + s.w / 2, s.y + s.h / 2];
  }
  function center(s) { return s.pts || s.k === 'circle' || s.w ? labelSpot(s) : [s.x || 0, s.y || 0]; }

  // ---------- weather ----------
  function front(s, t) {
    const pts = smooth(s.pts, false, 8), k = s.kind, side = s.flip ? -1 : 1, r = 0.95 * t, step = 4.4 * t;
    const col = { cold: 'dw-tn-blue', warm: 'dw-tn-red', occluded: 'dw-tn-purple', stationary: 'dw-tn-gray', dryline: 'dw-tn-brown' }[k];
    let h = '<polyline class="dw-s ' + col + '" fill="none" stroke-width="' + PX[s.weight || 2] + '" points="' + P2(pts) + '"/>';
    along(pts, step).forEach(([x, y, ux, uy], i) => {
      const tri = k === 'cold' || ((k === 'occluded' || k === 'stationary') && i % 2 === 0);
      const sd = k === 'stationary' && !tri ? -side : side;                 // a stationary front carries its two symbols on opposite sides
      const nx = -uy * sd, ny = ux * sd;                                     // to the right of the direction of travel
      const a = [x - ux * r, y - uy * r], b = [x + ux * r, y + uy * r];
      const c = k === 'stationary' ? (tri ? 'dw-tf-blue' : 'dw-tf-red') : { cold: 'dw-tf-blue', warm: 'dw-tf-red', occluded: 'dw-tf-purple', dryline: 'dw-f-white' }[k];
      if (tri) h += '<polygon class="' + c + '" points="' + P2([a, [x + nx * 1.5 * r, y + ny * 1.5 * r], b]) + '"/>';
      else h += '<path class="' + c + (k === 'dryline' ? ' dw-s dw-tn-brown" stroke-width="' + PX[1] : '') + '" d="M' + n2(a[0]) + ',' + n2(a[1]) + 'A' + n2(r) + ',' + n2(r) + ' 0 0 ' + (sd > 0 ? 0 : 1) + ' ' + n2(b[0]) + ',' + n2(b[1]) + 'Z"/>';
    });
    return h;
  }
  function station(s, fs) {
    const r = 0.42 * fs, x = s.x, y = s.y, c = s.cloud == null ? null : s.cloud;
    let h = '';
    if (s.spd != null && s.spd >= 3) {
      const a = s.dir * Math.PI / 180, ux = Math.sin(a), uy = -Math.cos(a), nx = -uy, ny = ux;              // toward where the wind comes from; barbs clockwise of the staff
      const S = 2.7 * fs, q = 0.5 * fs;
      h += ln(x + ux * r, y + uy * r, x + ux * S, y + uy * S, 2);
      let v = Math.round(s.spd / 5) * 5, d = S;
      const at = (k, out) => [x + ux * k + nx * out, y + uy * k + ny * out];
      while (v >= 50) { h += '<polygon class="dw-ah" points="' + P2([at(d, 0), at(d - 0.2 * fs, 1.0 * fs), at(d - 0.5 * fs, 0)]) + '"/>'; d -= 0.62 * fs; v -= 50; }
      while (v >= 10) { const b = at(d, 0), e = at(d + 0.28 * fs, 1.0 * fs); h += ln(b[0], b[1], e[0], e[1], 2); d -= 0.36 * fs; v -= 10; }
      if (v >= 5) { if (d === S) d -= 0.36 * fs; const b = at(d, 0), e = at(d + 0.14 * fs, q); h += ln(b[0], b[1], e[0], e[1], 2); }
    } else if (s.spd != null) h += '<circle class="dw-s" fill="none" stroke-width="' + PX[1] + '" cx="' + n2(x) + '" cy="' + n2(y) + '" r="' + n2(1.5 * r) + '"/>';
    h += '<circle class="dw-s dw-f-white" stroke-width="' + PX[2] + '" cx="' + n2(x) + '" cy="' + n2(y) + '" r="' + n2(r) + '"/>';
    if (c === 8) h += '<circle class="dw-ah" cx="' + n2(x) + '" cy="' + n2(y) + '" r="' + n2(r) + '"/>';
    else if (c > 0) {
      const a = c / 8 * 2 * Math.PI, e = [x + r * Math.sin(a), y - r * Math.cos(a)];
      h += '<path class="dw-ah" d="M' + n2(x) + ',' + n2(y) + 'V' + n2(y - r) + 'A' + n2(r) + ',' + n2(r) + ' 0 ' + (c > 4 ? 1 : 0) + ' 1 ' + n2(e[0]) + ',' + n2(e[1]) + 'Z"/>';
    }
    const q = 0.88 * fs, dy = (s.wx ? 0.98 : 0.75) * fs, num = (v) => String(v).replace('-', '\u2212');
    if (s.t != null) h += text(x - 0.75 * fs, y - dy, num(s.t), q, 'end', 0, 'dw-tf-red');
    if (s.td != null) h += text(x - 0.75 * fs, y + dy, num(s.td), q, 'end', 0, 'dw-tf-green');
    if (s.p != null) h += text(x + 0.75 * fs, y - 0.75 * fs, ('00' + (Math.round(s.p * 10) % 1000)).slice(-3), q, 'start');
    const W = { rain: '\u2022\u2022', snow: '\u2731\u2731', fog: '\u2261', drizzle: ',,' }[s.wx];
    if (W) h += text(x - 0.95 * fs, y, W, 0.95 * fs, 'end');
    if (s.wx === 'showers') h += '<polygon class="dw-s" fill="none" stroke-width="' + PX[2] + '" points="' + P2([[x - 1.62 * fs, y - 0.27 * fs], [x - 0.98 * fs, y - 0.27 * fs], [x - 1.3 * fs, y + 0.3 * fs]]) + '"/>';
    if (s.wx === 'thunder') { const a = x - 1.5 * fs; h += '<path class="dw-s" fill="none" stroke-width="' + PX[2] + '" d="M' + n2(a - 0.25 * fs) + ',' + n2(y + 0.4 * fs) + 'V' + n2(y - 0.4 * fs) + 'h' + n2(0.6 * fs) + 'l' + n2(-0.3 * fs) + ',' + n2(0.35 * fs) + 'l' + n2(0.3 * fs) + ',' + n2(0.4 * fs) + '"/>'; }
    return h;
  }

  // ---------- geology ----------
  function fault(s, t) {
    const pts = s.pts, side = s.flip ? -1 : 1, k = s.kind;
    let h = '<polyline' + attrs(Object.assign({}, s, { fill: 'none' }), '') + ' points="' + P2(pts) + '"/>';
    if (k === 'normal') along(pts, 6.5 * t).forEach(([x, y, ux, uy]) => {      // bar and ball on the side that went down
      const nx = -uy * side, ny = ux * side;
      h += ln(x, y, x + nx * 1.2 * t, y + ny * 1.2 * t, 2) + '<circle class="dw-ah" cx="' + n2(x + nx * 1.6 * t) + '" cy="' + n2(y + ny * 1.6 * t) + '" r="' + n2(0.42 * t) + '"/>';
    });
    if (k === 'thrust') along(pts, 3.6 * t).forEach(([x, y, ux, uy]) => {      // teeth on the upper plate
      const nx = -uy * side, ny = ux * side;
      h += '<polygon class="dw-ah" points="' + P2([[x - ux * 0.75 * t, y - uy * 0.75 * t], [x + nx * 1.3 * t, y + ny * 1.3 * t], [x + ux * 0.75 * t, y + uy * 0.75 * t]]) + '"/>';
    });
    if (k === 'left' || k === 'right') { const m = along(pts, lengthOf(pts), lengthOf(pts) / 2)[0]; if (m) h += halves(m, k, t); }
    return h;
  }
  // a pair of half arrows: seen from either side, the far side moves right (right-lateral) or left
  function halves(m, k, t) {
    const [x, y, ux, uy] = m, nx = uy, ny = -ux, dir = k === 'right' ? 1 : -1, L = 2.4 * t, off = 1.1 * t;
    return [1, -1].map((f) => {
      const cx = x + nx * off * f, cy = y + ny * off * f, vx = ux * dir * f, vy = uy * dir * f;                // far side (f = 1) goes with the line for right-lateral
      const a = [cx - vx * L, cy - vy * L], b = [cx + vx * L, cy + vy * L], q = [b[0] - vx * 1.2 * t + nx * f * 0.8 * t, b[1] - vy * 1.2 * t + ny * f * 0.8 * t];
      return ln(a[0], a[1], b[0], b[1], 2) + ln(b[0], b[1], q[0], q[1], 2);
    }).join('');
  }
  function fold(s, t) {
    const L = lengthOf(s.pts), n = Math.max(1, Math.min(3, Math.floor(L / (14 * t))));
    let h = '<polyline class="dw-s" fill="none" stroke-width="' + PX[2] + '" points="' + P2(s.pts) + '"/>';
    along(s.pts, L / n, L / n / 2).forEach(([x, y, ux, uy]) => {
      [1, -1].forEach((f) => {
        const nx = -uy * f, ny = ux * f, a = [x, y], b = [x + nx * 2.1 * t, y + ny * 2.1 * t];
        h += ln(a[0], a[1], b[0], b[1], 2) + (s.kind === 'anticline' ? arrowHead(a[0], a[1], b[0], b[1], 1.0 * t) : arrowHead(b[0], b[1], x + nx * 0.5 * t, y + ny * 0.5 * t, 1.0 * t));
      });
    });
    return h;
  }
  function strike(s, fs) {
    const a = s.az * Math.PI / 180, ux = Math.sin(a), uy = -Math.cos(a), nx = -uy, ny = ux, L = 0.85 * fs;       // dips to the right of the strike
    if (s.dip === 0) return '<circle class="dw-s dw-f-white" stroke-width="' + PX[2] + '" cx="' + n2(s.x) + '" cy="' + n2(s.y) + '" r="' + n2(0.45 * fs) + '"/>' + ln(s.x - 0.7 * fs, s.y, s.x + 0.7 * fs, s.y, 2) + ln(s.x, s.y - 0.7 * fs, s.x, s.y + 0.7 * fs, 2);
    let h = ln(s.x - ux * L, s.y - uy * L, s.x + ux * L, s.y + uy * L, 3);
    if (s.dip === 90) return h + ln(s.x - nx * 0.4 * fs, s.y - ny * 0.4 * fs, s.x + nx * 0.4 * fs, s.y + ny * 0.4 * fs, 2);
    if (s.overturned) {                                                                                                    // a hook: the top of the bed faces the other way
      const q = 0.32 * fs, A = [s.x - ux * q, s.y - uy * q], B = [s.x + ux * q, s.y + uy * q];
      h += '<path class="dw-s" fill="none" stroke-width="' + PX[2] + '" d="M' + n2(A[0] + nx * 0.5 * fs) + ',' + n2(A[1] + ny * 0.5 * fs) + 'L' + n2(A[0] - nx * 0.3 * fs) + ',' + n2(A[1] - ny * 0.3 * fs) +
        'A' + n2(q) + ',' + n2(q) + ' 0 0 0 ' + n2(B[0] - nx * 0.3 * fs) + ',' + n2(B[1] - ny * 0.3 * fs) + '"/>';
    } else h += ln(s.x, s.y, s.x + nx * 0.45 * fs, s.y + ny * 0.45 * fs, 3);
    return h + text(s.x + nx * 1.15 * fs, s.y + ny * 1.15 * fs, s.dip, 0.8 * fs);
  }
  function mark(s, fs) {
    const r = (s.size || fs) * 0.42, x = s.x, y = s.y, tone = s.tone ? ' dw-tf-' + s.tone : '';
    const poly = (n, r2, rot) => { const a = []; for (let i = 0; i < n; i++) { const q = rot + i * 2 * Math.PI / n, k = r2 && i % 2 ? r2 : r; a.push([x + k * Math.sin(q), y - k * Math.cos(q)]); } return '<polygon class="dw-ah' + tone + '" points="' + P2(a) + '"/>'; };
    if (s.kind === 'star') return poly(10, 0.42 * r, 0);
    if (s.kind === 'triangle') return poly(3, 0, 0);
    if (s.kind === 'square') return '<rect class="dw-ah' + tone + '" x="' + n2(x - 0.75 * r) + '" y="' + n2(y - 0.75 * r) + '" width="' + n2(1.5 * r) + '" height="' + n2(1.5 * r) + '"/>';
    if (s.kind === 'cross') return ln(x - r, y, x + r, y, 2) + ln(x, y - r, x, y + r, 2);
    if (s.kind === 'well') return '<circle class="dw-s dw-f-white" stroke-width="' + PX[2] + '" cx="' + n2(x) + '" cy="' + n2(y) + '" r="' + n2(0.75 * r) + '"/>' + ln(x - 1.25 * r, y, x + 1.25 * r, y, 1) + ln(x, y - 1.25 * r, x, y + 1.25 * r, 1);
    if (s.kind === 'volcano') return '<polygon class="dw-ah' + tone + '" points="' + P2([[x - 1.2 * r, y + 0.8 * r], [x - 0.35 * r, y - 0.7 * r], [x, y - 0.35 * r], [x + 0.35 * r, y - 0.7 * r], [x + 1.2 * r, y + 0.8 * r]]) + '"/>';
    return '<circle class="dw-ah' + tone + '" cx="' + n2(x) + '" cy="' + n2(y) + '" r="' + n2(0.62 * r) + '"/>';
  }

  // ---------- frames ----------
  const words = (s) => (s.tx || []).map((q) => text(q[1], q[2], q[0], q[4], q[3], q[5])).join('');
  const boxOf = (s, cls) => '<rect class="' + cls + '" x="' + n2(s.x) + '" y="' + n2(s.y) + '" width="' + n2(s.w) + '" height="' + n2(s.h) + '"/>';
  const gridLines = (s) => (s.nogrid ? '' : (s.gx || []).map((x) => '<line class="dw-grid" x1="' + n2(x) + '" y1="' + n2(s.y) + '" x2="' + n2(x) + '" y2="' + n2(s.y + s.h) + '"/>').join('') +
    (s.gy || []).map((y) => '<line class="dw-grid" x1="' + n2(s.x) + '" y1="' + n2(y) + '" x2="' + n2(s.x + s.w) + '" y2="' + n2(y) + '"/>').join(''));
  const frameBox = (s) => '<rect class="dw-s" fill="none" stroke-width="' + PX[2] + '" x="' + n2(s.x) + '" y="' + n2(s.y) + '" width="' + n2(s.w) + '" height="' + n2(s.h) + '"/>';
  function clipped(s, p, o, body) {
    const id = p + 'c' + (o.clip++);
    return '<clipPath id="' + id + '">' + boxOf(s, '').replace(' class=""', '') + '</clipPath><g clip-path="url(#' + id + ')">' + body + '</g>';
  }
  function mapFrame(s, p, t, o) {
    const G = root.ToEGeo;
    let b = boxOf(s, s.land ? 'dw-c-water' : 'dw-f-white');
    if (G && s.land) b += '<path class="dw-land" d="' + G.land(s).map((a) => 'M' + a.map((q) => n2(q[0]) + ' ' + n2(q[1])).join('L') + 'Z').join('') + '"/>';
    b += gridLines(s);
    if (G && s.plates) {
      const path = (k, cls, w) => { const d = G.plates(k, s).map((a) => 'M' + a.map((q) => n2(q[0]) + ' ' + n2(q[1])).join('L')).join(''); return d ? '<path class="dw-s ' + cls + '" fill="none" stroke-width="' + w + '" d="' + d + '"/>' : ''; };
      const thin = s.plates === 'fine' ? 0.5 : 1;
      b += path('t', 'dw-tn-gray', thin) + path('r', 'dw-tn-red', 2.2 * thin) + '<g class="dw-coll">' + path('c', 'dw-tn-brown', 2 * thin) + '</g>' + path('s', 'dw-tn-blue', 1.8 * thin);
      const big = 0.62 * t * (thin < 1 ? 0.7 : 1);
      G.plates('s', s).forEach((a) => along(a, 2.5 * t).forEach(([x, y, ux, uy]) => { b += '<polygon class="dw-tf-blue" points="' + P2([[x - ux * big, y - uy * big], [x - uy * 1.7 * big, y + ux * 1.7 * big], [x + ux * big, y + uy * big]]) + '"/>'; }));
    }
    return clipped(s, p, o, b) + frameBox(s) + words(s);
  }
  // the lines of a skew-T log-p diagram, from the same constants as the earth module
  const SK = { tmin: -40, tmax: 40, pbot: 1050, ptop: 100 };
  const KAP = 287 / 1004, LV = 2.5e6;
  const esat = (T) => 6.112 * Math.exp(17.67 * T / (T + 243.5));
  function skewXY(s, T, p) { const v = Math.log(SK.pbot / p) / Math.log(SK.pbot / SK.ptop); return [s.x + s.w * (T - SK.tmin) / (SK.tmax - SK.tmin) + v * s.h, s.y + s.h * (1 - v)]; }
  function skewFrame(s, p, o) {
    const line = (f, cls, a, b) => { const q = []; for (let i = 0; i <= 28; i++) { const pr = a * Math.pow(b / a, i / 28); q.push(skewXY(s, f(pr), pr)); } return '<polyline class="' + cls + '" points="' + P2(q) + '"/>'; };
    let h = boxOf(s, 'dw-f-white');
    for (let T = -120; T <= 40; T += 10) h += line(() => T, T === 0 ? 'dw-iso dw-zero' : 'dw-iso', SK.pbot, SK.ptop);
    for (let th = 250; th <= 430; th += 20) h += line((pr) => th * Math.pow(pr / 1000, KAP) - 273.15, 'dw-dry', SK.pbot, SK.ptop);
    [-20, -10, 0, 8, 16, 24, 32].forEach((T0) => {                              // saturated adiabats, stepped up from 1000 hPa
      const q = [], dp = -10; let T = T0 + 273.15, pr = 1000;
      const slope = (tk, x) => { const e = esat(tk - 273.15), r = 0.622 * e / (x - e); return (287 * tk + LV * r) / (1004 + LV * LV * r * 0.622 / (287 * tk * tk)) / x; };
      q.push(skewXY(s, T0, 1000));
      while (pr > 210) { const k1 = slope(T, pr), k2 = slope(T + dp / 2 * k1, pr + dp / 2); T += dp * k2; pr += dp; q.push(skewXY(s, T - 273.15, pr)); }
      h += '<polyline class="dw-moist" points="' + P2(q) + '"/>';
    });
    [1, 2, 4, 8, 16, 24].forEach((r) => { h += line((pr) => { const e = pr * r / (622 + r), x = Math.log(e / 6.112); return 243.5 * x / (17.67 - x); }, 'dw-mix', SK.pbot, 500); });
    h += (s.gy || []).map((y) => '<line class="dw-iso" x1="' + n2(s.x) + '" y1="' + n2(y) + '" x2="' + n2(s.x + s.w) + '" y2="' + n2(y) + '"/>').join('');
    return clipped(s, p, o, h) + frameBox(s) + words(s);
  }
  function netFrame(s) {
    const R = (tr, pl) => { const c = (90 - pl) / 2 * Math.PI / 180, r = s.r * (s.kind === 'angle' ? Math.tan(c) : Math.SQRT2 * Math.sin(c)); return [s.cx + r * Math.sin(tr * Math.PI / 180), s.cy - r * Math.cos(tr * Math.PI / 180)]; };
    let h = '<circle class="dw-s dw-f-white" stroke-width="' + PX[2] + '" cx="' + n2(s.cx) + '" cy="' + n2(s.cy) + '" r="' + n2(s.r) + '"/>';
    const poly = (a) => '<polyline class="dw-netg" points="' + P2(a) + '"/>', rad = Math.PI / 180;
    for (let d = 10; d <= 90; d += 10) [0, 180].forEach((st) => {                 // planes that strike north, every 10 degrees of dip
      if (d === 90 && st) return;
      const a = [];
      for (let i = 0; i <= 24; i++) { const k = Math.PI * i / 24, pl = Math.asin(Math.min(1, Math.sin(k) * Math.sin(d * rad))) / rad, tr = st + Math.atan2(Math.sin(k) * Math.cos(d * rad), Math.cos(k)) / rad; a.push(R(tr, Math.max(0, pl))); }
      h += poly(a);
    });
    for (let c = 10; c <= 90; c += 10) [0, 1].forEach((f) => {                    // small circles about north and south
      if (c === 90 && f) return;
      const a = [];
      for (let i = 0; i <= 24; i++) { const k = Math.PI * i / 24, v = [Math.cos(c * rad) * (f ? -1 : 1), Math.sin(c * rad) * Math.cos(k), Math.sin(c * rad) * Math.sin(k)]; a.push(R(Math.atan2(v[1], v[0]) / rad, Math.asin(Math.min(1, v[2])) / rad)); }
      h += poly(a);
    });
    return h + ln(s.cx - 0.03 * s.r, s.cy, s.cx + 0.03 * s.r, s.cy, 1) + ln(s.cx, s.cy - 0.03 * s.r, s.cx, s.cy + 0.03 * s.r, 1) + words(s);
  }
  function seis(s) {
    let seed = (s.seed || 1) * 7919 + 17;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 - 0.5; };
    const n = 560, q = [], mid = s.y + s.h / 2, A = s.h / 2 * 0.94, last = s.surface || s.tmax * 2;
    let lp = 0;
    const wave = (T, t0, amp, per, decay) => (T < t0 ? 0 : amp * Math.sin(2 * Math.PI * (T - t0) / per) * Math.min(1, (T - t0) / (0.35 * per)) * Math.exp(-(T - t0) / decay));
    for (let i = 0; i <= n; i++) {
      const T = s.tmax * i / n, u = s.tmax / 60;
      lp = 0.55 * lp + 0.45 * rnd();
      let v = 0.05 * lp + wave(T, s.p, 0.26, 1.25 * u, 5 * u) + wave(T, s.p, 0.1, 0.62 * u, 9 * u) * (0.6 + rnd()) + wave(T, s.s, 0.55, 1.9 * u, 6.5 * u) + wave(T, s.s, 0.16, 0.85 * u, 9 * u) * (0.6 + rnd());
      if (s.surface) v += wave(T, last, 0.92, 3.6 * u, 12 * u) * (0.85 + 0.3 * rnd());
      q.push([s.x + s.w * i / n, mid - A * Math.max(-1, Math.min(1, v))]);
    }
    return '<rect class="dw-s dw-f-white" stroke-width="' + PX[1] + '" x="' + n2(s.x) + '" y="' + n2(s.y) + '" width="' + n2(s.w) + '" height="' + n2(s.h) + '"/>' +
      (s.gx || []).map((x) => '<line class="dw-grid" x1="' + n2(x) + '" y1="' + n2(s.y) + '" x2="' + n2(x) + '" y2="' + n2(s.y + s.h) + '"/>').join('') +
      '<polyline class="dw-s" fill="none" stroke-width="1" points="' + P2(q) + '"/>' + words(s);
  }

  // ---------- one shape ----------
  function shape(s, p, t, fs, o) {
    const k = s.k;
    if (s.ghost || k === 'zone') return '';
    if (k === 'rect') return '<rect' + attrs(s, p) + ' x="' + n2(s.x) + '" y="' + n2(s.y) + '" width="' + n2(s.w) + '" height="' + n2(s.h) + '"/>';
    if (k === 'poly') return '<polygon' + attrs(s, p) + ' points="' + P2(s.pts) + '"/>';
    if (k === 'pline') return '<polyline' + attrs(Object.assign({}, s, { fill: 'none' }), p) + ' points="' + P2(s.pts) + '"/>';
    if (k === 'curve') return '<path' + attrs(s.closed ? s : Object.assign({}, s, { fill: 'none' }), p) + ' d="' + curvePath(s.pts, s.closed) + '"/>';
    if (k === 'circle' && s.half) return '<path' + attrs(s, p) + ' d="M' + n2(s.cx - s.r) + ',' + n2(s.cy) + 'A' + n2(s.r) + ',' + n2(s.r) + ' 0 0 1 ' + n2(s.cx + s.r) + ',' + n2(s.cy) + '"/>';
    if (k === 'circle') return '<circle' + attrs(s, p) + ' cx="' + n2(s.cx) + '" cy="' + n2(s.cy) + '" r="' + n2(s.r) + '"/>';
    if (k === 'line') return '<line' + attrs(s, p) + ' x1="' + n2(s.x1) + '" y1="' + n2(s.y1) + '" x2="' + n2(s.x2) + '" y2="' + n2(s.y2) + '"/>';
    const halo = s.halo ? (d) => '<g class="dw-halo">' + d + '</g>' + d : (d) => d;
    if (k === 'arrow') return halo('<line' + attrs(s, p) + ' x1="' + n2(s.x1) + '" y1="' + n2(s.y1) + '" x2="' + n2(s.x2) + '" y2="' + n2(s.y2) + '"/>' + arrowHead(s.x1, s.y1, s.x2, s.y2, (0.9 + 0.25 * ((s.weight || 1) - 1)) * t, 'dw-ah' + (s.tone ? ' dw-tf-' + s.tone : '')));
    if (k === 'text') return text(s.x, s.y, s.text, s.size || fs, s.anchor || 'start', s.rot || 0, s.tone ? 'dw-tf-' + s.tone : '');
    if (k === 'dots') return s.pts.map((q) => '<circle class="dw-dot' + (s.tone ? ' dw-tf-' + s.tone : '') + '" cx="' + n2(q[0]) + '" cy="' + n2(q[1]) + '" r="' + n2(0.3 * t) + '"/>').join('');
    if (k === 'bars') {
      const xs = s.pts.map((q) => q[0]).sort((a, b) => a - b);
      let gap = Infinity; for (let i = 1; i < xs.length; i++) if (xs[i] > xs[i - 1]) gap = Math.min(gap, xs[i] - xs[i - 1]);
      const w = Math.max(0.2 * t, Math.min(2.5 * t, (isFinite(gap) ? gap : 2 * t) * 0.78));
      return s.pts.map((q) => '<rect class="dw-bar' + (s.tone ? ' dw-tf-' + s.tone : '') + '" x="' + n2(q[0] - w / 2) + '" y="' + n2(Math.min(q[1], s.base)) + '" width="' + n2(w) + '" height="' + n2(Math.max(0.05 * t, Math.abs(q[1] - s.base))) + '"/>').join('');
    }
    if (k === 'axes') return boxOf(s, 'dw-f-white') + gridLines(s) + frameBox(s) + words(s);
    if (k === 'map') return mapFrame(s, p, t, o);
    if (k === 'skewt') return skewFrame(s, p, o);
    if (k === 'net') return netFrame(s);
    if (k === 'seis') return seis(s);
    if (k === 'front') return front(s, t);
    if (k === 'station') return station(s, fs);
    if (k === 'high' || k === 'low') {
      const z = s.size || 1.7 * fs, c = k === 'high' ? 'dw-tf-blue' : 'dw-tf-red';
      return text(s.x, s.y, k === 'high' ? 'H' : 'L', z, 'middle', 0, 'dw-b ' + c) + (s.value ? text(s.x, s.y + 0.5 * z + 0.55 * fs, s.value, 0.86 * fs) : '');
    }
    if (k === 'fault') return fault(s, t);
    if (k === 'fold') return fold(s, t);
    if (k === 'strike') return strike(s, fs);
    if (k === 'mark') return halo(mark(s, fs));
    if (k === 'slip') { const dx = s.x2 - s.x1, dy = s.y2 - s.y1, L = Math.hypot(dx, dy) || 1; return halves([(s.x1 + s.x2) / 2, (s.y1 + s.y2) / 2, dx / L, dy / L], s.kind, t); }
    if (k === 'wavy') {
      const dx = s.x2 - s.x1, dy = s.y2 - s.y1, L = Math.hypot(dx, dy) || 1, n = Math.max(2, Math.round(L / (2.2 * t))), q = [];
      for (let i = 0; i <= n * 8; i++) { const f = i / (n * 8), a = 0.42 * t * Math.sin(2 * Math.PI * n * f); q.push([s.x1 + dx * f - dy / L * a, s.y1 + dy * f + dx / L * a]); }
      return '<polyline class="dw-s" fill="none" stroke-width="' + PX[2] + '" points="' + P2(q) + '"/>';
    }
    if (k === 'dim') {
      const dx = s.x2 - s.x1, dy = s.y2 - s.y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = uy, ny = -ux, off = s.off || 0;
      const q1 = [s.x1 + nx * off, s.y1 + ny * off], q2 = [s.x2 + nx * off, s.y2 + ny * off];
      let h = '';
      if (off) {
        const sg = off > 0 ? 1 : -1, gap = 0.3 * t, ext = 0.45 * t;
        [[s.x1, s.y1, q1], [s.x2, s.y2, q2]].forEach(([x, y, q]) => { h += ln(x + nx * sg * gap, y + ny * sg * gap, q[0] + nx * sg * ext, q[1] + ny * sg * ext, 1); });
      }
      h += ln(q1[0], q1[1], q2[0], q2[1], 1) + arrowHead(q2[0], q2[1], q1[0], q1[1], 0.8 * t) + arrowHead(q1[0], q1[1], q2[0], q2[1], 0.8 * t);
      let ang = Math.atan2(dy, dx) * 180 / Math.PI;
      while (ang > 90) ang -= 180;
      while (ang <= -90) ang += 180;
      if (ang > 89.9) ang -= 180;
      const r = ang * Math.PI / 180, size = 0.9 * fs;
      return h + text((q1[0] + q2[0]) / 2 + Math.sin(r) * 0.62 * size, (q1[1] + q2[1]) / 2 - Math.cos(r) * 0.62 * size, s.text, size, 'middle', ang);
    }
    if (k === 'north') {
      const r = s.r;
      return '<polygon class="dw-ah" points="' + P2([[s.x, s.y - 0.95 * r], [s.x + 0.42 * r, s.y + 0.7 * r], [s.x, s.y + 0.32 * r], [s.x - 0.42 * r, s.y + 0.7 * r]]) + '"/>' + text(s.x, s.y - r - 0.55 * fs, 'N', 0.9 * fs, 'middle', 0, 'dw-b');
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
    if (s.k === 'poly') return '<polygon class="dw-ans" points="' + P2(s.pts) + '"/>';
    if (s.k === 'circle') return '<circle class="dw-ans" cx="' + n2(s.cx) + '" cy="' + n2(s.cy) + '" r="' + n2(s.r) + '"/>';
    return '';
  }

  /* svg(d, o): the drawing as an SVG string.
     o.hot: an interactive hotspot drawing (focusable; the page wires clicks and keys);
     o.mark: the learner's mark {x, y}; o.markCls: 'right' or 'wrong'; o.answer: region IDs to show as the correct answer;
     o.label: the accessible name (otherwise the title and the drawing's words). */
  function svg(d, o) {
    o = o || {};
    const W = d.w, H = d.h, M = Math.max(W, H), t = M / 64, fs = M / FS, p = 'dw' + (++uid) + '-';
    const pad = 0.6 * t, ctx = { clip: 0 }, used = {};
    const vb = [-pad, -pad, W + 2 * pad, H + 2 * pad];
    let body = '', labels = '';
    d.shapes.forEach((s) => {
      if (s.fill) used[s.fill] = 1;
      body += shape(s, p, t, fs, ctx);
      if (s.label) { const c = labelSpot(s); labels += text(c[0], c[1], s.label, s.k === 'curve' ? 0.86 * fs : fs, 'middle', 0, s.k === 'curve' ? '' : 'dw-lab'); }
    });
    let over = '';
    if (o.answer && o.answer.length) d.shapes.forEach((s) => { if (s.id && CLICK[s.k] && o.answer.indexOf(s.id) >= 0) over += outline(s); });
    if (o.mark && isFinite(o.mark.x) && isFinite(o.mark.y)) {
      const r = 0.85 * t, x = o.mark.x, y = o.mark.y;
      over += '<g class="dw-mk' + (o.markCls ? ' ' + o.markCls : '') + '"><circle cx="' + n2(x) + '" cy="' + n2(y) + '" r="' + n2(r) + '"/>' +
        '<line x1="' + n2(x - 1.9 * r) + '" y1="' + n2(y) + '" x2="' + n2(x - 0.45 * r) + '" y2="' + n2(y) + '"/><line x1="' + n2(x + 0.45 * r) + '" y1="' + n2(y) + '" x2="' + n2(x + 1.9 * r) + '" y2="' + n2(y) + '"/>' +
        '<line x1="' + n2(x) + '" y1="' + n2(y - 1.9 * r) + '" x2="' + n2(x) + '" y2="' + n2(y - 0.45 * r) + '"/><line x1="' + n2(x) + '" y1="' + n2(y + 0.45 * r) + '" x2="' + n2(x) + '" y2="' + n2(y + 1.9 * r) + '"/></g>';
    }
    const said = d.shapes.filter((s) => s.text || s.label || s.xlabel).map((s) => s.text || s.label || (s.ylabel ? s.ylabel + ' against ' + s.xlabel : s.xlabel));
    const name = o.label || ((d.title ? 'Drawing: ' + d.title : 'Drawing') + (said.length ? '. Labels: ' + said.slice(0, 30).join(', ') : ''));
    const role = o.hot ? ' role="application" tabindex="0" aria-roledescription="drawing to mark"' : ' role="img"';
    return '<svg class="dw' + (o.hot ? ' dw-hot' : '') + (o.cls ? ' ' + o.cls : '') + '" xmlns="http://www.w3.org/2000/svg" viewBox="' + vb.map(n2).join(' ') + '"' + role +
      ' aria-label="' + esc(name) + '" data-w="' + W + '" data-h="' + H + '" data-pad="' + n2(pad) + '"' + (o.hot ? ' data-t="' + n2(t) + '"' : '') + '><defs>' + defs(used, p, t) + '</defs>' +
      '<rect class="dw-paper" x="' + n2(-pad) + '" y="' + n2(-pad) + '" width="' + n2(W + 2 * pad) + '" height="' + n2(H + 2 * pad) + '"/>' + body + labels + over + '</svg>';
  }
  function caption(d) {
    const parts = [];
    if (d.title) parts.push('<span class="dw-title">' + esc(d.title) + '</span>');
    if (d.scale) parts.push('<span class="dw-scale">Scale: ' + esc(d.scale) + '</span>');
    if (d.shapes.some((s) => s.k === 'map' && s.plates)) parts.push('<span class="dw-scale">Red: ridges. Blue with teeth: subduction, teeth on the upper plate. Gray: transforms. Brown dashes: collision.</span>');
    return parts.length ? '<figcaption>' + parts.join('') + '</figcaption>' : '';
  }
  // a figure in lesson text
  function figure(d, o) { return '<figure class="dw-fig"><div class="dw-wrap">' + svg(d, o) + '</div>' + caption(d) + '</figure>'; }

  // the drawing coordinates of a pointer event on a rendered drawing
  function pointFromEvent(el, ev) {
    const r = el.getBoundingClientRect(), vb = el.viewBox.baseVal;
    return { x: vb.x + (ev.clientX - r.left) / r.width * vb.width, y: vb.y + (ev.clientY - r.top) / r.height * vb.height };
  }

  // ---------- pictures made by a Python program: earth.plot and earth.world_map ----------
  function ticks(lo, hi, most) {
    const raw = (hi - lo) / most, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s) => s >= raw * 0.999), out = [];
    for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-9; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
    const nd = Math.max(0, -Math.floor(Math.log10(step) + 1e-9)) + (/^2\.5/.test(String(step / mag)) ? 1 : 0);
    const big = Math.max(Math.abs(lo), Math.abs(hi));
    const say = (v) => (v < 0 ? '\u2212' : '') + (big >= 1e7 || (big > 0 && big < 1e-3) ? Math.abs(v).toExponential(1).replace('e+', 'e') : big >= 10000 ? Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: nd }) : Math.abs(v).toFixed(Math.min(6, nd)));
    return { step, list: out.map((v) => [v, say(v)]) };
  }
  const wideOf = (w, size) => String(w).length * 0.6 * size;
  const LOOK = [['dw-v1', ''], ['dw-v2', ' stroke-dasharray="7 4"'], ['dw-v3', ' stroke-dasharray="2 3"'], ['dw-v4', ' stroke-dasharray="10 3 2 3"'], ['dw-v5', ' stroke-dasharray="1 5"']];
  function graph(f, width) {
    const phone = (width || 640) < 480, W = phone ? 400 : 640, H = phone ? 270 : 360, fs = phone ? 12.5 : 14, clip = 'dwg' + (++uid);
    const all = (k) => [].concat(...f.series.map((s) => s[k].filter((v, i) => v != null && s.x[i] != null && s.y[i] != null)));
    const xs = all('x'), ys = all('y');
    if (!xs.length) return '<p class="faint">[The graph has no values to draw.]</p>';
    const min = (a) => a.reduce((p, q) => Math.min(p, q), Infinity), max = (a) => a.reduce((p, q) => Math.max(p, q), -Infinity);
    let x0 = min(xs), x1 = max(xs), y0 = min(ys), y1 = max(ys);
    const bars = f.series.some((s) => s.kind === 'bars');
    if (bars) { y0 = Math.min(0, y0); y1 = Math.max(0, y1); }
    if (x1 === x0) { x0 -= 0.5; x1 += 0.5; }
    if (y1 === y0) { y0 -= 0.5; y1 += 0.5; }
    const px = (x1 - x0) * (bars ? 0.04 : 0.015), py = (y1 - y0) * 0.05;
    x0 -= px; x1 += px; if (!(bars && y0 === 0)) y0 -= py; if (!(bars && y1 === 0)) y1 += py;
    const ty = ticks(y0, y1, 6), wide = Math.max(...ty.list.map((q) => wideOf(q[1], fs))), tx = ticks(x0, x1, phone ? 5 : 8);
    const named = f.series.filter((s) => s.label), lab = named.length > 1 || (named.length && !f.title);
    const s = { x: wide + 0.7 * fs + (f.ylabel ? 1.6 * fs : 0) + 4, y: 10 + (f.title ? 1.7 * fs : 0) };
    s.w = W - s.x - 14; s.h = H - s.y - 1.7 * fs - (f.xlabel ? 1.6 * fs : 0) - 6;
    const X = (v) => s.x + (v - x0) / (x1 - x0) * s.w, Y = (v) => s.y + (y1 - v) / (y1 - y0) * s.h;
    let h = boxOf(s, 'dw-f-white');
    tx.list.forEach(([v, w]) => { h += '<line class="dw-grid" x1="' + n2(X(v)) + '" y1="' + n2(s.y) + '" x2="' + n2(X(v)) + '" y2="' + n2(s.y + s.h) + '"/>' + text(X(v), s.y + s.h + 0.95 * fs, w, fs); });
    ty.list.forEach(([v, w]) => { h += '<line class="dw-grid" x1="' + n2(s.x) + '" y1="' + n2(Y(v)) + '" x2="' + n2(s.x + s.w) + '" y2="' + n2(Y(v)) + '"/>' + text(s.x - 0.4 * fs, Y(v), w, fs, 'end'); });
    let g = '';
    f.series.forEach((q, i) => {
      const [cls, dash] = LOOK[i % LOOK.length], P = q.x.map((x, j) => (x == null || q.y[j] == null ? null : [X(x), Y(q.y[j])]));
      if (q.kind === 'bars') {
        const u = P.filter(Boolean).map((a) => a[0]).sort((a, b) => a - b);
        let gap = s.w; for (let j = 1; j < u.length; j++) if (u[j] > u[j - 1]) gap = Math.min(gap, u[j] - u[j - 1]);
        const w = Math.max(1, Math.min(60, gap * 0.8));
        P.forEach((a) => { if (a) g += '<rect class="' + cls + ' dw-vb" x="' + n2(a[0] - w / 2) + '" y="' + n2(Math.min(a[1], Y(0))) + '" width="' + n2(w) + '" height="' + n2(Math.max(0.5, Math.abs(a[1] - Y(0)))) + '"/>'; });
      } else if (q.kind === 'points') P.forEach((a) => { if (a) g += '<circle class="' + cls + ' dw-vb" cx="' + n2(a[0]) + '" cy="' + n2(a[1]) + '" r="' + (P.length > 300 ? 1.8 : P.length > 60 ? 2.6 : 3.8) + '"/>'; });
      else { let d = '', pen = false; P.forEach((a) => { if (!a) { pen = false; return; } d += (pen ? 'L' : 'M') + n2(a[0]) + ' ' + n2(a[1]); pen = true; }); g += '<path class="' + cls + ' dw-vl"' + dash + ' d="' + d + '"/>'; }
    });
    h += '<clipPath id="' + clip + '">' + boxOf(s, '').replace(' class=""', '') + '</clipPath><g clip-path="url(#' + clip + ')">' + g + '</g>' + frameBox(s);
    if (f.title) h += text(s.x + s.w / 2, 0.9 * fs + 2, f.title, 1.08 * fs, 'middle', 0, 'dw-b');
    if (f.xlabel) h += text(s.x + s.w / 2, H - 0.75 * fs, f.xlabel, fs);
    if (f.ylabel) h += text(0.85 * fs, s.y + s.h / 2, f.ylabel, fs, 'middle', -90);
    const said = (f.title || 'Graph') + (f.ylabel ? ': ' + f.ylabel : '') + (f.xlabel ? ' against ' + f.xlabel : '');
    const key = lab ? '<div class="dw-key2">' + f.series.map((q, i) => (q.label ? '<span><svg viewBox="0 0 26 10" width="26" height="10" aria-hidden="true">' + (q.kind === 'line' ? '<path class="' + LOOK[i % 5][0] + ' dw-vl"' + LOOK[i % 5][1] + ' d="M1 5H25"/>' : '<circle class="' + LOOK[i % 5][0] + ' dw-vb" cx="13" cy="5" r="4"/>') + '</svg>' + esc(q.label) + '</span>' : '')).join('') + '</div>' : '';
    return '<figure class="dw-fig dw-made">' + key + '<svg class="dw dw-pic" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(said) + '">' + h + '</svg></figure>';
  }
  function worldMap(f) {
    const W = 640, H = 338, s = { k: 'map', x: 34, y: 8, w: 596, h: 298, x0: -180, x1: 180, y0: -90, y1: 90, land: true, gx: [], gy: [], tx: [] }, fs = 13;
    for (let v = -120; v <= 120; v += 60) { const x = s.x + (v + 180) / 360 * s.w; s.gx.push(x); s.tx.push([v ? Math.abs(v) + '\u00B0' + (v < 0 ? 'W' : 'E') : '0\u00B0', x, s.y + s.h + 13, 'middle', fs, 0]); }
    for (let v = -60; v <= 60; v += 30) { const y = s.y + (90 - v) / 180 * s.h; s.gy.push(y); s.tx.push([v ? Math.abs(v) + '\u00B0' + (v < 0 ? 'S' : 'N') : '0\u00B0', s.x - 4, y, 'end', fs, 0]); }
    const p = 'dwm' + (++uid) + '-', nums = (a) => (a || []).filter((v) => v != null), lo = (a) => a.reduce((x, y) => Math.min(x, y), Infinity), hi = (a) => a.reduce((x, y) => Math.max(x, y), -Infinity);
    const z = nums(f.size), c = nums(f.shade), z0 = lo(z), z1 = hi(z), c0 = lo(c), c1 = hi(c);
    let h = mapFrame(s, p, 10, { clip: 0 });
    f.lat.forEach((la, i) => {
      let lon = f.lon[i]; if (la == null || lon == null) return;
      lon = ((lon + 180) % 360 + 360) % 360 - 180;
      const r = f.size && f.size[i] != null ? 2 + 6 * (z1 > z0 ? (f.size[i] - z0) / (z1 - z0) : 0.5) : 3.2, k = f.shade && f.shade[i] != null ? Math.min(4, Math.floor(5 * (c1 > c0 ? (f.shade[i] - c0) / (c1 - c0) : 0))) : 2;
      h += '<circle class="dw-pt dw-sh' + k + '" cx="' + n2(s.x + (lon + 180) / 360 * s.w) + '" cy="' + n2(s.y + (90 - la) / 180 * s.h) + '" r="' + n2(r) + '"/>';
    });
    const say = (v) => String(Math.round(v * 100) / 100);
    const key = c.length ? '<div class="dw-key2"><span>' + say(c0) + '</span>' + [0, 1, 2, 3, 4].map((k) => '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><circle class="dw-pt dw-sh' + k + '" cx="6" cy="6" r="5"/></svg>').join('') + '<span>' + say(c1) + '</span></div>' : '';
    return '<figure class="dw-fig dw-made">' + (f.title ? '<div class="dw-title dw-ptitle">' + esc(f.title) + '</div>' : '') + '<svg class="dw dw-pic" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc((f.title || 'World map') + ', ' + f.lat.length + ' places') + '">' + h + '</svg>' + key + '</figure>';
  }
  const picture = (f, width) => (f.type === 'map' ? worldMap(f) : graph(f, width));

  const api = { svg, figure, caption, pointFromEvent, center, smooth, picture };
  root.ToEDraw = api;
  if (typeof module !== 'undefined') module.exports = api;
  // ```drawingjson blocks in any lesson text render as figures
  if (root.ToEText && root.ToEText.blockRenderers) {
    root.ToEText.blockRenderers.drawingjson = (body) => {
      try { return figure(JSON.parse(body)); } catch (e) { return '<p class="faint">[The drawing could not be shown.]</p>'; }
    };
  }
})(typeof window !== 'undefined' ? window : this);
