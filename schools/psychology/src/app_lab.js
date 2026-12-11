/* Psychology Learning Foundation — the Lab: six classic experiments that learners run on themselves.
   Responses are timed with performance.now() from the first frame that shows the stimulus. Every run is kept only in
   this browser (localStorage key 'psychlf-lab-v1'); no names or other personal details are recorded. Each run's data
   can be copied as Python lists or opened in the Python page. One person's data show how an experiment works; they are
   not evidence about people in general. */
(function () {
  'use strict';
  const App = window.ToEApp;
  const { esc, $, $$ } = App;
  const KEY = 'psychlf-lab-v1', MAX_RUNS = 20;
  const MEM = {};                                   // runs this browser would not store, kept until the page closes
  const speed = () => (window.__labSpeed > 0 ? window.__labSpeed : 1);   // tests run the timings faster

  // ---------- storage ----------
  function loadAll() {
    try { const v = JSON.parse(localStorage.getItem(KEY) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { return {}; }
  }
  function saveAll(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function runs(id) {
    const a = loadAll()[id];
    return (Array.isArray(a) ? a.filter((r) => r && r.data && typeof r.data === 'object') : []).concat(MEM[id] || []);
  }
  function addRun(id, data) {
    const all = loadAll(), a = Array.isArray(all[id]) ? all[id] : [], run = { when: new Date().toISOString(), data: data };
    a.push(run);
    while (a.length > MAX_RUNS) a.shift();
    all[id] = a;
    if (saveAll(all)) return true;
    (MEM[id] = MEM[id] || []).push(Object.assign({ unsaved: true }, run));
    return false;
  }
  function deleteRun(id, i) {
    const all = loadAll(), a = Array.isArray(all[id]) ? all[id].filter((r) => r && r.data && typeof r.data === 'object') : [];
    if (i < a.length) { a.splice(i, 1); if (a.length) all[id] = a; else delete all[id]; saveAll(all); }
    else if (MEM[id]) MEM[id].splice(i - a.length, 1);
  }
  function deleteAll() { try { localStorage.removeItem(KEY); } catch (e) { /* storage unavailable */ } Object.keys(MEM).forEach((k) => delete MEM[k]); }

  // ---------- numbers ----------
  const arr = (x) => (Array.isArray(x) ? x : []);
  const nums = (x) => arr(x).filter((v) => typeof v === 'number' && isFinite(v));
  const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
  const median = (a) => { if (!a.length) return NaN; const s = a.slice().sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
  const sd = (a) => { if (a.length < 2) return NaN; const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) * (x - m), 0) / (a.length - 1)); };
  function fitLine(xs, ys) {
    if (xs.length < 2) return { a: NaN, b: NaN };
    const mx = mean(xs), my = mean(ys);
    let sxy = 0, sxx = 0;
    for (let i = 0; i < xs.length; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) * (xs[i] - mx); }
    const b = sxx ? sxy / sxx : NaN;
    return { a: my - b * mx, b: b };
  }
  const ms = (x) => (isFinite(x) ? Math.round(x) + ' ms' : '–');
  const f1 = (x) => (isFinite(x) ? (Math.abs(x) < 0.05 ? '0.0' : x.toFixed(1)) : '–');
  const f2 = (x) => (isFinite(x) ? x.toFixed(2) : '–');
  const pct = (k, n) => (n ? Math.round(100 * k / n) + '%' : '–');
  function shuffle(a) { const o = a.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = o[i]; o[i] = o[j]; o[j] = t; } return o; }
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  function welch(a, b) {          // Welch's t for mean(b) - mean(a), with its df and two-tailed p
    if (a.length < 2 || b.length < 2) return null;
    const va = sd(a) ** 2 / a.length, vb = sd(b) ** 2 / b.length, se = Math.sqrt(va + vb);
    if (!(se > 0)) return null;
    const t = (mean(b) - mean(a)) / se, df = (va + vb) ** 2 / (va * va / (a.length - 1) + vb * vb / (b.length - 1));
    const S = window.ToEGen && window.ToEGen._stats;
    return { t: t, df: df, p: S ? 2 * (1 - S.tCdf(Math.abs(t), df)) : NaN };
  }

  // ---------- Python export ----------
  function py(v) {
    if (v === null || v === undefined) return 'None';
    if (v === true) return 'True';
    if (v === false) return 'False';
    if (typeof v === 'number') return isFinite(v) ? String(v) : 'None';
    if (typeof v === 'string') return "'" + v.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
    if (Array.isArray(v)) return '[' + v.map(py).join(', ') + ']';
    return 'None';
  }
  function pyList(name, a, comment) {          // a list, wrapped near 88 characters a line
    const items = arr(a).map(py), lines = [];
    let cur = name + ' = [';
    items.forEach((it, i) => {
      const piece = it + (i < items.length - 1 ? ', ' : '');
      if (cur.length + piece.length > 88 && cur.trim().length > 4) { lines.push(cur.replace(/\s+$/, '')); cur = '    '; }
      cur += piece;
    });
    lines.push(cur + ']' + (comment ? '  # ' + comment : ''));
    return lines.join('\n');
  }
  function stampLine(title, when) {
    const d = new Date(when), p = (n) => String(n).padStart(2, '0');
    const t = isNaN(d) ? '' : ' on ' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' at ' + p(d.getHours()) + ':' + p(d.getMinutes());
    return '# ' + title + ': your run' + t + ', from the Lab of the Psychology Learning Foundation.';
  }
  const whenText = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }); };

  // ---------- charts (inline SVG; colors from the --viz tokens in app.css) ----------
  function niceTicks(lo, hi, count) {
    if (!(hi > lo)) hi = lo + 1;
    const raw = (hi - lo) / (count || 5), mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s) => s >= raw) || 10 * mag;
    const out = [];
    for (let v = Math.floor(lo / step) * step; v <= hi + step * 1e-9; v += step) out.push(Math.round(v * 1e6) / 1e6);
    if (out[out.length - 1] < hi) out.push(out[out.length - 1] + step);
    return out;
  }
  // o: { label, caption, x: { min, max, ticks: [{ v, label }], title }, y: { ticks, fmt, title },
  //      series: [{ name, cls, shape, line, pts: [{ x, y, tip }] }], refs: [{ y, label }], endLabels }
  function lineChart(o) {
    const W = 600, H = 280, m = { l: 58, r: o.endLabels ? 112 : 18, t: 16, b: 52 };
    const yt = o.y.ticks, y0 = yt[0], y1 = yt[yt.length - 1], x0 = o.x.min, x1 = o.x.max;
    const X = (v) => m.l + (x1 > x0 ? (v - x0) / (x1 - x0) : 0.5) * (W - m.l - m.r);
    const Y = (v) => H - m.b - (v - y0) / (y1 - y0) * (H - m.t - m.b);
    let g = '';
    yt.forEach((v) => {
      g += '<line class="grid" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '"/>' +
        '<text class="tick" x="' + (m.l - 8) + '" y="' + (Y(v) + 4).toFixed(1) + '" text-anchor="end">' + esc(o.y.fmt(v)) + '</text>';
    });
    o.x.ticks.forEach((t) => { g += '<text class="tick" x="' + X(t.v).toFixed(1) + '" y="' + (H - m.b + 18) + '" text-anchor="middle">' + esc(t.label) + '</text>'; });
    g += '<text class="axis-t" x="' + ((m.l + W - m.r) / 2).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle">' + esc(o.x.title) + '</text>' +
      '<text class="axis-t" transform="translate(14 ' + ((m.t + H - m.b) / 2).toFixed(1) + ') rotate(-90)" text-anchor="middle">' + esc(o.y.title) + '</text>';
    (o.refs || []).forEach((r) => {
      g += '<line class="ref" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + Y(r.y).toFixed(1) + '" y2="' + Y(r.y).toFixed(1) + '"/>' +
        '<text class="ref-t" x="' + (W - m.r - 4) + '" y="' + (Y(r.y) - 6).toFixed(1) + '" text-anchor="end">' + esc(r.label) + '</text>';
    });
    const ends = [];
    o.series.forEach((s) => {
      const pts = s.pts.filter((p) => isFinite(p.x) && isFinite(p.y));
      if (!pts.length) return;
      if (s.line !== false && pts.length > 1) g += '<path class="ln ' + s.cls + '" d="' + pts.map((p, i) => (i ? 'L' : 'M') + X(p.x).toFixed(1) + ' ' + Y(p.y).toFixed(1)).join(' ') + '"/>';
      if (s.markers !== false) {
        pts.forEach((p) => {
          const cx = X(p.x).toFixed(1), cy = Y(p.y).toFixed(1);
          g += s.shape === 'square' ? '<rect class="mk ' + s.cls + '" x="' + (cx - 4.5).toFixed(1) + '" y="' + (cy - 4.5).toFixed(1) + '" width="9" height="9" rx="1.5"/>'
            : '<circle class="mk ' + s.cls + '" cx="' + cx + '" cy="' + cy + '" r="4.5"/>';
          if (p.tip) g += '<circle class="hit" cx="' + cx + '" cy="' + cy + '" r="12" data-tip="' + esc(p.tip) + '"/>';
        });
      }
      if (o.endLabels) { const p = pts[pts.length - 1]; ends.push({ y: Y(p.y), x: X(p.x), name: s.name }); }
    });
    ends.sort((a, b) => a.y - b.y);
    for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 16) ends[i].y = ends[i - 1].y + 16;
    const over = ends.length ? ends[ends.length - 1].y - (H - m.b - 8) : 0;      // keep end labels above the axis labels
    if (over > 0) ends.forEach((e) => { e.y = Math.max(m.t + 8, e.y - over); });
    ends.forEach((e) => { g += '<text class="end-t" x="' + (e.x + 10).toFixed(1) + '" y="' + (e.y + 4).toFixed(1) + '">' + esc(e.name) + '</text>'; });
    const legend = o.series.length > 1 ? '<div class="lab-legend">' + o.series.map((s) => '<span><i class="sw ' + s.cls + (s.shape === 'square' ? ' sq' : '') + '"></i>' + esc(s.name) + '</span>').join('') + '</div>' : '';
    return '<figure class="lab-chart">' + legend + '<div class="lab-plot"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label) + '">' + g + '</svg><div class="lab-tip" hidden></div></div>' +
      (o.caption ? '<figcaption>' + o.caption + '</figcaption>' : '') + '</figure>';
  }
  // rows of dots along one axis (the Stroop task's trials by condition)
  function stripChart(o) {
    const W = 600, rowH = 64, m = { l: 110, r: 18, t: 10, b: 48 }, H = m.t + rowH * o.rows.length + m.b;
    const xt = o.x.ticks, x0 = xt[0], x1 = xt[xt.length - 1];
    const X = (v) => m.l + (v - x0) / (x1 - x0) * (W - m.l - m.r);
    let g = '';
    xt.forEach((v) => {
      g += '<line class="grid" x1="' + X(v).toFixed(1) + '" x2="' + X(v).toFixed(1) + '" y1="' + m.t + '" y2="' + (H - m.b) + '"/>' +
        '<text class="tick" x="' + X(v).toFixed(1) + '" y="' + (H - m.b + 18) + '" text-anchor="middle">' + v + '</text>';
    });
    g += '<text class="axis-t" x="' + ((m.l + W - m.r) / 2).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle">' + esc(o.x.title) + '</text>';
    o.rows.forEach((r, i) => {
      const cy = m.t + rowH * i + rowH / 2;
      g += '<text class="row-t" x="' + (m.l - 12) + '" y="' + (cy + 4) + '" text-anchor="end">' + esc(r.name) + '</text>';
      r.vals.forEach((v, k) => {
        const jitter = ((k * 37) % 17 - 8) * 1.2;
        g += '<circle class="mk dot ' + r.cls + '" cx="' + X(Math.min(Math.max(v, x0), x1)).toFixed(1) + '" cy="' + (cy + jitter).toFixed(1) + '" r="4"/>' +
          '<circle class="hit" cx="' + X(Math.min(Math.max(v, x0), x1)).toFixed(1) + '" cy="' + (cy + jitter).toFixed(1) + '" r="9" data-tip="' + esc(r.name + ': ' + Math.round(v) + ' ms') + '"/>';
      });
      if (r.vals.length) {
        const mx = X(mean(r.vals));
        g += '<line class="mean-l" x1="' + mx.toFixed(1) + '" x2="' + mx.toFixed(1) + '" y1="' + (cy - 22) + '" y2="' + (cy + 22) + '"/>' +
          '<text class="ref-t" x="' + (mx + 6).toFixed(1) + '" y="' + (cy - 16) + '">mean ' + Math.round(mean(r.vals)) + '</text>';
      }
    });
    return '<figure class="lab-chart"><div class="lab-plot"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label) + '">' + g + '</svg><div class="lab-tip" hidden></div></div>' +
      (o.caption ? '<figcaption>' + o.caption + '</figcaption>' : '') + '</figure>';
  }
  function table(head, rows, cls) {
    return '<div class="table-wrap"><table class="lab-table' + (cls ? ' ' + cls : '') + '"><thead><tr>' + head.map((h) => '<th scope="col">' + h + '</th>').join('') + '</tr></thead><tbody>' +
      rows.map((r) => '<tr>' + r.map((c, i) => (i ? '<td>' + c + '</td>' : '<th scope="row">' + c + '</th>')).join('') + '</tr>').join('') + '</tbody></table></div>';
  }
  function wireTips(root) {
    $$('.lab-plot', root).forEach((box) => {
      const tip = $('.lab-tip', box);
      box.addEventListener('pointerover', (e) => {
        const t = e.target.closest('[data-tip]'); if (!t) return;
        const r = box.getBoundingClientRect(), c = t.getBoundingClientRect();
        tip.textContent = t.getAttribute('data-tip'); tip.hidden = false;
        tip.style.left = (c.left + c.width / 2 - r.left) + 'px'; tip.style.top = (c.top - r.top) + 'px';
      });
      box.addEventListener('pointerout', (e) => { if (e.target.closest('[data-tip]')) tip.hidden = true; });
    });
  }

  // ---------- running an experiment ----------
  let live = null;                                  // the run in progress: { stop(reason) }
  function stopLive(reason) { if (live) { const l = live; live = null; l.stop(reason); } }
  window.addEventListener('hashchange', () => stopLive('left'));
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopLive('hidden'); });
  function session() {                              // timers, frames and listeners that end together
    const timers = new Set(), frames = new Set(), offs = [];
    return {
      after(t, fn) { const id = setTimeout(() => { timers.delete(id); fn(); }, t * speed()); timers.add(id); return id; },
      cancel(id) { clearTimeout(id); timers.delete(id); },
      // fn(time) at the next frame after the one that paints the change just made: about when the change became visible
      onset(fn) {
        const a = requestAnimationFrame(() => { frames.delete(a); const b = requestAnimationFrame((ts) => { frames.delete(b); fn(ts); }); frames.add(b); });
        frames.add(a);
      },
      on(el, type, fn, opt) { el.addEventListener(type, fn, opt); offs.push(() => el.removeEventListener(type, fn, opt)); },
      end() { timers.forEach(clearTimeout); timers.clear(); frames.forEach(cancelAnimationFrame); frames.clear(); offs.splice(0).forEach((f) => f()); },
    };
  }
  const stamp = (e) => (e && e.timeStamp > 0 && Math.abs(performance.now() - e.timeStamp) < 10000 ? e.timeStamp : performance.now());
  const plainKey = (e) => !(e.repeat || e.ctrlKey || e.metaKey || e.altKey);
  const tapFrom = (e) => e.isPrimary !== false && !(e.pointerType === 'mouse' && e.button !== 0);
  // a timed trial's clock: shown() when the stimulus is put on the page; rt(event) gives the response time in ms
  function clock(S) {
    let shownAt = 0, onset = 0;
    return {
      shown() { shownAt = performance.now(); onset = 0; S.onset((ts) => { onset = ts; }); },
      rt(e) { return Math.max(0, Math.round(stamp(e) - (onset && onset <= stamp(e) ? onset : shownAt))); },
    };
  }
  const kbd = (k) => '<kbd class="lab-kbd">' + esc(k) + '</kbd>';
  const msg = (big, small) => '<div class="lab-msg">' + esc(big) + '</div>' + (small ? '<p class="lab-sub">' + small + '</p>' : '');

  // 1. simple reaction time
  function runRT(ui, finish) {
    const S = ui.S, N = 20, PRACTICE = 3, C = clock(S), rt = [];
    let falseStarts = 0, t = -PRACTICE, phase = 'idle', timer = 0;
    function next() {
      if (t >= N) { phase = 'done'; finish({ rt_ms: rt, false_starts: falseStarts }); return; }
      ui.progress(t < 0 ? 'Practice ' + (t + PRACTICE + 1) + ' of ' + PRACTICE : 'Trial ' + (t + 1) + ' of ' + N);
      ui.show('<div class="lab-fix" aria-hidden="true">+</div>');
      phase = 'wait';
      timer = S.after(1000 + Math.random() * 2000, () => {
        ui.show('<div class="lab-dot" role="img" aria-label="Circle"></div>');
        C.shown(); phase = 'go';
        timer = S.after(2000, () => { if (phase === 'go') { phase = 'fb'; if (t >= 0) rt.push(null); t++; feedback('No response', 'Respond as soon as the circle appears.', 1100); } });
      });
    }
    function respond(e) {
      if (phase === 'wait') { S.cancel(timer); phase = 'fb'; if (t >= 0) falseStarts++; feedback('Too soon', 'Wait for the circle, then respond.', 1300); return; }
      if (phase !== 'go') return;
      S.cancel(timer); phase = 'fb';
      const v = C.rt(e);
      if (t >= 0) rt.push(v);
      t++;
      feedback(v + ' ms', v < 100 ? 'Under 100 ms: an anticipation, which your results set aside.' : '', 800);
    }
    function feedback(big, small, wait) { ui.show(msg(big, esc(small))); S.after(wait, next); }
    S.on(document, 'keydown', (e) => { if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); if (plainKey(e)) respond(e); } });
    S.on(ui.stage, 'pointerdown', (e) => { if (e.target.closest('[data-stop]') || !tapFrom(e)) return; e.preventDefault(); respond(e); });
    ui.show(msg('Get ready', 'Press ' + kbd('Space') + ' or tap here as soon as the circle appears.'));
    S.after(1800, next);
  }

  // 2. choice reaction time (Hick's law)
  const CHOICE_KEYS = { 1: ['J'], 2: ['F', 'J'], 4: ['D', 'F', 'J', 'K'] };
  function runChoice(ui, finish) {
    const S = ui.S, PER = 12, PRACTICE = 2, C = clock(S), order = shuffle([1, 2, 4]);
    const data = { choices: [], rt_ms: [], correct: [], block_order: order };
    let b = 0, t = 0, n = order[0], phase = 'idle', target = -1, timer = 0;
    function boxes(lit) {
      let h = '<div class="lab-boxes" role="group" aria-label="Boxes">';
      for (let i = 0; i < n; i++) h += '<button type="button" class="lab-box' + (i === lit ? ' on' : '') + '" data-i="' + i + '" tabindex="-1" aria-label="Box ' + (i + 1) + ', key ' + CHOICE_KEYS[n][i] + '"><span class="lab-boxkey">' + CHOICE_KEYS[n][i] + '</span></button>';
      return h + '</div>';
    }
    function block() {
      if (b >= order.length) { phase = 'done'; finish(data); return; }
      n = order[b]; t = -PRACTICE; phase = 'intro';
      ui.progress('Block ' + (b + 1) + ' of 3');
      ui.show(msg(n === 1 ? 'One box' : n + ' boxes', n === 1 ? 'When the box lights up, press ' + kbd('J') + ' or tap it.' :
        'When a box lights up, press its key (' + CHOICE_KEYS[n].map(kbd).join(' ') + ') or tap it. Be fast but accurate.') + boxes(-1) +
        '<p class="lab-sub"><button type="button" class="btn btn-primary" data-go>Start block ' + (b + 1) + ' of 3</button></p>');
      const go = $('[data-go]', ui.body);
      go.focus({ preventScroll: true });
      go.addEventListener('click', () => { if (phase === 'intro') { phase = 'between'; next(); } });
    }
    function next() {
      if (t >= PER) { b++; block(); return; }
      ui.progress('Block ' + (b + 1) + ' of 3 · ' + (t < 0 ? 'practice' : 'trial ' + (t + 1) + ' of ' + PER));
      ui.show(boxes(-1) + '<p class="lab-sub lab-fb">&nbsp;</p>');
      phase = 'wait';
      timer = S.after(800 + Math.random() * 1000, () => {
        target = Math.floor(Math.random() * n);
        ui.show(boxes(target) + '<p class="lab-sub lab-fb">&nbsp;</p>');
        C.shown(); phase = 'go';
        timer = S.after(2500, () => { if (phase === 'go') record(null, false, 'Too slow'); });
      });
    }
    function record(v, ok, note) {
      phase = 'fb';
      if (t >= 0) { data.choices.push(n); data.rt_ms.push(v); data.correct.push(ok); }
      t++;
      ui.show(boxes(-1) + '<p class="lab-sub lab-fb">' + esc(note) + '</p>');
      S.after(ok ? 450 : 1000, next);
    }
    function respond(i, e) {
      if (phase === 'wait') { S.cancel(timer); phase = 'fb'; ui.show(boxes(-1) + '<p class="lab-sub lab-fb">Too soon: wait for a box to light up.</p>'); S.after(1100, next); return; }
      if (phase !== 'go') return;
      S.cancel(timer);
      const v = C.rt(e), ok = i === target;
      record(v, ok, ok ? v + ' ms' : 'Wrong box');
    }
    S.on(document, 'keydown', (e) => {
      if (!plainKey(e) || (phase !== 'go' && phase !== 'wait')) return;
      const i = CHOICE_KEYS[n].indexOf((e.key || '').toUpperCase());
      if (i >= 0) { e.preventDefault(); respond(i, e); }
    });
    S.on(ui.body, 'pointerdown', (e) => {
      const bx = e.target.closest('.lab-box');
      if (!bx || !tapFrom(e) || (phase !== 'go' && phase !== 'wait')) return;
      e.preventDefault(); respond(+bx.dataset.i, e);
    });
    block();
  }

  // 3. the Stroop task
  const INKS = [{ n: 'red', k: 'R', c: '#ff5f5f' }, { n: 'green', k: 'G', c: '#3ccf63' }, { n: 'blue', k: 'B', c: '#5aa8ff' }, { n: 'yellow', k: 'Y', c: '#ffd43b' }];
  function runStroop(ui, finish) {
    const S = ui.S, C = clock(S);
    const mk = (cong) => { const w = rint(0, 3); return { word: w, ink: cong ? w : (w + rint(1, 3)) % 4, cong: cong }; };
    const practice = shuffle([mk(true), mk(false), mk(true), mk(false)]).map((x) => Object.assign({ practice: true }, x));
    const main = shuffle(Array.from({ length: 18 }, () => mk(true)).concat(Array.from({ length: 18 }, () => mk(false))));
    const trials = practice.concat(main);
    const data = { congruent_ms: [], incongruent_ms: [], errors_congruent: 0, errors_incongruent: 0 };
    let i = 0, phase = 'idle', timer = 0;
    const buttons = '<div class="lab-keys">' + INKS.map((x, j) => '<button type="button" class="btn lab-key" data-j="' + j + '" tabindex="-1"><i class="lab-swatch" style="background:' + x.c + '"></i>' +
      x.n.charAt(0).toUpperCase() + x.n.slice(1) + ' ' + kbd(x.k) + '</button>').join('') + '</div>';
    const screen = (inner) => ui.show('<div class="lab-word-slot">' + inner + '</div>' + buttons);
    function next() {
      if (i >= trials.length) { phase = 'done'; finish(data); return; }
      const tr = trials[i];
      ui.progress(tr.practice ? 'Practice ' + (i + 1) + ' of ' + practice.length : 'Trial ' + (i - practice.length + 1) + ' of ' + main.length);
      screen('<div class="lab-fix" aria-hidden="true">+</div>');
      phase = 'wait';
      timer = S.after(500, () => {
        screen('<div class="lab-word" style="color:' + INKS[tr.ink].c + '">' + INKS[tr.word].n.toUpperCase() + '</div>');
        C.shown(); phase = 'go';
        timer = S.after(3000, () => { if (phase === 'go') done(null, false, 'Too slow'); });
      });
    }
    function done(v, ok, note) {
      phase = 'fb';
      const tr = trials[i];
      if (!tr.practice) {
        if (ok) (tr.cong ? data.congruent_ms : data.incongruent_ms).push(v);
        else if (tr.cong) data.errors_congruent++; else data.errors_incongruent++;
      }
      i++;
      screen(note ? '<div class="lab-sub lab-fb">' + esc(note) + '</div>' : '');
      S.after(note ? 1000 : 350, next);
    }
    function respond(j, e) {
      if (phase !== 'go') return;
      S.cancel(timer);
      const tr = trials[i], v = C.rt(e), ok = j === tr.ink;
      done(v, ok, ok ? '' : 'Wrong: the ink was ' + INKS[tr.ink].n + '.');
    }
    S.on(document, 'keydown', (e) => {
      if (!plainKey(e)) return;
      const j = INKS.findIndex((x) => x.k === (e.key || '').toUpperCase());
      if (j >= 0) { e.preventDefault(); respond(j, e); }
    });
    S.on(ui.body, 'pointerdown', (e) => { const bt = e.target.closest('[data-j]'); if (bt && tapFrom(e)) { e.preventDefault(); respond(+bt.dataset.j, e); } });
    ui.show(msg('Name the ink color', 'Ignore what the word says. Press ' + INKS.map((x) => kbd(x.k)).join(' ') + ' or tap the matching button.') + buttons);
    S.after(3000, next);
  }

  // 4. visual search
  function runSearch(ui, finish) {
    const S = ui.S, C = clock(S), REPS = 4, cells = [];
    ['feature', 'conjunction'].forEach((type) => [4, 8, 16].forEach((size) => [true, false].forEach((present) => { for (let r = 0; r < REPS; r++) cells.push({ type, size, present }); })));
    const practice = [{ type: 'feature', size: 4, present: true }, { type: 'conjunction', size: 8, present: false }, { type: 'conjunction', size: 8, present: true }, { type: 'feature', size: 16, present: false }]
      .map((x) => Object.assign({ practice: true }, x));
    const trials = practice.concat(shuffle(cells));
    const data = { search_type: [], set_size: [], present: [], rt_ms: [], correct: [] };
    let i = 0, phase = 'idle', timer = 0;
    const answer = '<div class="lab-keys"><button type="button" class="btn lab-key" data-a="0" tabindex="-1">Absent ' + kbd('F') + '</button><button type="button" class="btn lab-key" data-a="1" tabindex="-1">Present ' + kbd('J') + '</button></div>';
    function display(tr) {
      const pos = shuffle(Array.from({ length: 36 }, (_, k) => k)).slice(0, tr.size);
      const nd = tr.present ? tr.size - 1 : tr.size;
      let items = [];
      for (let k = 0; k < nd; k++) items.push(tr.type === 'feature' || k % 2 ? 'bx' : 'ro');   // conjunction: half blue X, half red O
      if (tr.present) items.push('rx');
      items = shuffle(items);
      return '<div class="lab-field" role="img" aria-label="Search display">' + items.map((it, k) => {
        const c = pos[k], x = (c % 6 + 0.5 + (Math.random() - 0.5) * 0.4) / 6 * 100, y = (Math.floor(c / 6) + 0.5 + (Math.random() - 0.5) * 0.4) / 6 * 100;
        return '<span class="lab-item ' + (it[0] === 'r' ? 'red' : 'blue') + '" style="left:' + x.toFixed(1) + '%;top:' + y.toFixed(1) + '%">' + (it[1] === 'x' ? 'X' : 'O') + '</span>';
      }).join('') + '</div>';
    }
    const field = (inner) => '<div class="lab-field"><div class="lab-center">' + inner + '</div></div>';
    function next() {
      if (i >= trials.length) { phase = 'done'; finish(data); return; }
      const tr = trials[i];
      ui.progress(tr.practice ? 'Practice ' + (i + 1) + ' of ' + practice.length : 'Trial ' + (i - practice.length + 1) + ' of ' + cells.length);
      ui.show(field('<span class="lab-fix" aria-hidden="true">+</span>') + answer);
      phase = 'wait';
      timer = S.after(500, () => {
        ui.show(display(tr) + answer);
        C.shown(); phase = 'go';
        timer = S.after(5000, () => { if (phase === 'go') done(null, false, 'Too slow'); });
      });
    }
    function done(v, ok, note) {
      phase = 'fb';
      const tr = trials[i];
      if (!tr.practice) { data.search_type.push(tr.type); data.set_size.push(tr.size); data.present.push(tr.present); data.rt_ms.push(v); data.correct.push(ok); }
      i++;
      ui.show(field(note ? '<span class="lab-fb">' + esc(note) + '</span>' : '') + answer);
      S.after(note ? 1100 : 400, next);
    }
    function respond(says, e) {
      if (phase !== 'go') return;
      S.cancel(timer);
      const tr = trials[i], v = C.rt(e), ok = says === tr.present;
      done(v, ok, ok ? '' : tr.present ? 'Wrong: the red X was there.' : 'Wrong: there was no red X.');
    }
    S.on(document, 'keydown', (e) => {
      if (!plainKey(e)) return;
      const k = (e.key || '').toUpperCase();
      if (k === 'J' || k === 'F') { e.preventDefault(); respond(k === 'J', e); }
    });
    S.on(ui.body, 'pointerdown', (e) => { const bt = e.target.closest('[data-a]'); if (bt && tapFrom(e)) { e.preventDefault(); respond(bt.dataset.a === '1', e); } });
    ui.show(msg('Find the red X', 'Is there a red X? Press ' + kbd('J') + ' if it is present and ' + kbd('F') + ' if it is absent, or tap a button. Be fast but accurate.') + answer);
    S.after(3000, next);
  }

  // 5. digit span
  function runSpan(ui, finish) {
    const S = ui.S, data = { lengths: [], recalled: [], span: 0 };
    let len = 3, k = 0, hits = 0, seq = [];
    function makeSeq(n) {
      const s = [];
      while (s.length < n) { const d = rint(1, 9); if (s.length && d === s[s.length - 1]) continue; if (n <= 9 && s.indexOf(d) >= 0) continue; s.push(d); }
      return s;
    }
    function trial() {
      ui.progress(len + ' digits · sequence ' + (k + 1) + ' of 2');
      seq = makeSeq(len);
      ui.show(msg('Watch'));
      let j = 0;
      const step = () => {
        if (j >= seq.length) { ui.show('<div class="lab-digit" aria-hidden="true"></div>'); S.after(300, ask); return; }
        ui.show('<div class="lab-digit">' + seq[j] + '</div>');
        S.after(800, () => { ui.show('<div class="lab-digit" aria-hidden="true"></div>'); j++; S.after(200, step); });
      };
      S.after(900, step);
    }
    function ask() {
      ui.show('<form class="lab-form" data-f><label for="lab-ans" class="lab-sub">Type the digits in the order you saw them</label>' +
        '<input id="lab-ans" class="lab-input" type="text" inputmode="numeric" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="30">' +
        '<button class="btn btn-primary" type="submit">Enter</button></form>');
      const f = $('[data-f]', ui.body), inp = $('#lab-ans', ui.body);
      inp.focus({ preventScroll: true });
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        const got = (inp.value.match(/\d/g) || []).join('');
        if (!got) { inp.focus(); return; }
        score(got === seq.join(''));
      });
    }
    function score(ok) {
      data.lengths.push(len); data.recalled.push(ok);
      if (ok) { hits++; data.span = Math.max(data.span, len); }
      ui.show(msg(ok ? 'Correct' : 'Not quite', 'The sequence was ' + seq.join(' ') + '.'));
      k++;
      S.after(1500, () => {
        if (k < 2) { trial(); return; }
        if (!hits || len >= 12) { finish(data); return; }
        len++; k = 0; hits = 0; trial();
      });
    }
    ui.show(msg('Get ready', 'Digits appear one at a time. Afterwards, type them in the same order.'));
    S.after(2200, trial);
  }

  // 6. free recall and the serial position curve
  const WORDS = ['apple', 'river', 'candle', 'garden', 'window', 'tiger', 'pencil', 'bottle', 'island', 'button', 'ladder', 'rabbit', 'hammer', 'jacket',
    'forest', 'kettle', 'mirror', 'carpet', 'wallet', 'saddle', 'rocket', 'violin', 'pillow', 'basket', 'anchor', 'lemon', 'camera', 'helmet', 'needle',
    'onion', 'parrot', 'tunnel', 'statue', 'puzzle', 'lantern', 'feather', 'ribbon', 'barrel', 'cactus', 'blanket'];
  function lev(a, b) {
    const d = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      let prev = d[0]; d[0] = i;
      for (let j = 1; j <= b.length; j++) { const tmp = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = tmp; }
    }
    return d[b.length];
  }
  function scoreRecall(text, list) {
    const toks = String(text).toLowerCase().split(/[^a-z]+/).filter(Boolean), used = new Set(), positions = [];
    let intrusions = 0;
    toks.forEach((tk) => {
      let hit = list.findIndex((w, p) => !used.has(p) && w === tk);
      if (hit < 0) hit = list.findIndex((w, p) => !used.has(p) && (tk === w + 's' || lev(w, tk) <= 1));   // a plural or one typo still counts
      if (hit >= 0) { used.add(hit); positions.push(hit + 1); } else if (!list.some((w) => w === tk || tk === w + 's' || lev(w, tk) <= 1)) intrusions++;
    });
    return { positions: positions.sort((x, y) => x - y), intrusions: intrusions };
  }
  function runRecall(ui, finish) {
    const S = ui.S, LISTS = 3, LEN = 12, pool = shuffle(WORDS);
    const lists = [0, 1, 2].map((l) => pool.slice(l * LEN, (l + 1) * LEN));
    const data = { recalled_by_position: [], lists_recalled: [], intrusions: 0 };
    let l = 0;
    function intro() {
      if (l >= LISTS) {
        data.recalled_by_position = Array.from({ length: LEN }, (_, p) => Math.round(data.lists_recalled.filter((r) => r.indexOf(p + 1) >= 0).length / LISTS * 1000) / 1000);
        finish(data); return;
      }
      ui.progress('List ' + (l + 1) + ' of ' + LISTS);
      ui.show(msg('List ' + (l + 1) + ' of ' + LISTS, 'Watch 12 words, one at a time. Then type every word you remember, in any order.') +
        '<p class="lab-sub"><button type="button" class="btn btn-primary" data-go>Show the words</button></p>');
      const go = $('[data-go]', ui.body);
      go.focus({ preventScroll: true });
      go.addEventListener('click', () => { ui.show('<div class="lab-word plain"></div>'); S.after(600, () => show(0)); }, { once: true });
    }
    function show(j) {
      if (j >= LEN) { ui.show('<div class="lab-word plain"></div>'); S.after(300, recall); return; }
      ui.show('<div class="lab-word plain">' + lists[l][j] + '</div>');
      S.after(1250, () => { ui.show('<div class="lab-word plain"></div>'); S.after(250, () => show(j + 1)); });
    }
    function recall() {
      ui.show('<form class="lab-form wide" data-f><label for="lab-ans" class="lab-sub">Type every word you remember from this list, in any order, separated by spaces or new lines</label>' +
        '<textarea id="lab-ans" class="lab-input" rows="5" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea>' +
        '<button class="btn btn-primary" type="submit">Done</button></form>');
      const f = $('[data-f]', ui.body), inp = $('#lab-ans', ui.body);
      inp.focus({ preventScroll: true });
      f.addEventListener('submit', (e) => { e.preventDefault(); score(inp.value); });
    }
    function score(text) {
      const res = scoreRecall(text, lists[l]);
      data.lists_recalled.push(res.positions); data.intrusions += res.intrusions;
      ui.show(msg(res.positions.length + ' of ' + LEN, 'The list was: ' + esc(lists[l].join(', ')) + '.') +
        '<p class="lab-sub"><button type="button" class="btn btn-primary" data-go>' + (l + 1 < LISTS ? 'Next list' : 'See your results') + '</button></p>');
      l++;
      const go = $('[data-go]', ui.body);
      go.focus({ preventScroll: true });
      go.addEventListener('click', intro, { once: true });
    }
    intro();
  }

  // ---------- results, one function per experiment ----------
  const ONE = 'These are your data from one session on one device. One person\'s results show how the experiment works; they are not evidence about people in general, which is why real studies test many participants.';

  function sumRT(d) {
    const all = arr(d.rt_ms), valid = nums(all).filter((v) => v >= 100), antic = nums(all).filter((v) => v < 100).length, miss = all.filter((v) => v == null).length;
    const md = median(valid);
    const rows = [['Trials kept', valid.length + ' of ' + all.length], ['Mean', ms(mean(valid))], ['Median', ms(md)], ['Standard deviation', ms(sd(valid))],
      ['Fastest', ms(valid.length ? Math.min.apply(null, valid) : NaN)], ['Slowest', ms(valid.length ? Math.max.apply(null, valid) : NaN)],
      ['Anticipations (under 100 ms, set aside)', String(antic)], ['No response within 2 seconds', String(miss)], ['False starts (repeated)', String(d.false_starts || 0)]];
    const pts = all.map((v, i) => ({ x: i + 1, y: v, tip: 'Trial ' + (i + 1) + ': ' + (v == null ? 'no response' : v + ' ms') })).filter((p) => p.y != null);
    const top = Math.max(400, ...nums(all));
    const chart = pts.length ? lineChart({
      label: 'Your reaction time on each trial', x: { min: 1, max: Math.max(2, all.length), ticks: [1, 5, 10, 15, 20].filter((v) => v <= all.length).map((v) => ({ v, label: String(v) })), title: 'Trial' },
      y: { ticks: niceTicks(0, top, 5), fmt: (v) => String(v), title: 'Reaction time (ms)' },
      series: [{ name: 'Reaction time', cls: 's1', pts: pts }], refs: isFinite(md) ? [{ y: md, label: 'median ' + Math.round(md) + ' ms' }] : [],
      caption: 'Each dot is one trial; the line marks your median. A downward drift over the first trials is a practice effect; an upward drift late in the run can mean tiredness or boredom.',
    }) : '';
    return { table: table(['Measure', 'Your value'], rows), chart: chart };
  }
  function pyRT(d, when) {
    return [stampLine('Simple reaction time', when), '# None marks a trial with no response within 2 seconds.', '# Times under 100 ms are anticipations: responses that began before the circle appeared.',
      'import statistics as st', '', pyList('rt_ms', d.rt_ms), 'false_starts = ' + py(d.false_starts || 0), '',
      'kept = [x for x in rt_ms if x is not None and x >= 100]', 'print("trials kept:", len(kept), "of", len(rt_ms))', 'if len(kept) >= 2:',
      '    print(f"mean {st.mean(kept):.1f} ms, median {st.median(kept)} ms, SD {st.stdev(kept):.1f} ms")',
      '    first, last = kept[:len(kept) // 2], kept[len(kept) // 2:]', '    print(f"first half {st.mean(first):.1f} ms, second half {st.mean(last):.1f} ms")', ''].join('\n');
  }

  function choiceStats(d) {
    const c = arr(d.choices), r = arr(d.rt_ms), ok = arr(d.correct), by = {};
    [1, 2, 4].forEach((n) => {
      const idx = c.map((v, i) => i).filter((i) => c[i] === n);
      const good = idx.filter((i) => ok[i] === true && typeof r[i] === 'number').map((i) => r[i]);
      by[n] = { n: idx.length, right: idx.filter((i) => ok[i] === true).length, rts: good };
    });
    const xs = [], ys = [];
    c.forEach((n, i) => { if (ok[i] === true && typeof r[i] === 'number') { xs.push(Math.log2(n)); ys.push(r[i]); } });
    return { by: by, fit: fitLine(xs, ys) };
  }
  function sumChoice(d) {
    const s = choiceStats(d), rows = [1, 2, 4].map((n) => [n === 1 ? '1 box' : n + ' boxes', String(Math.log2(n)), ms(mean(s.by[n].rts)), pct(s.by[n].right, s.by[n].n)]);
    const fitOk = isFinite(s.fit.b);
    const means = [1, 2, 4].map((n) => mean(s.by[n].rts)), top = Math.max(500, ...means.filter(isFinite), fitOk ? s.fit.a + 2 * s.fit.b : 0);
    const chart = means.some(isFinite) ? lineChart({
      label: 'Your mean reaction time by number of choices',
      x: { min: 0, max: 2, ticks: [{ v: 0, label: '1 (0 bits)' }, { v: 1, label: '2 (1 bit)' }, { v: 2, label: '4 (2 bits)' }], title: 'Number of boxes (information in bits)' },
      y: { ticks: niceTicks(0, top, 5), fmt: (v) => String(v), title: 'Mean reaction time (ms)' },
      series: [{ name: 'Your means', cls: 's1', line: false, pts: [0, 1, 2].map((b, i) => ({ x: b, y: means[i], tip: [1, 2, 4][i] + ' box' + (i ? 'es' : '') + ': ' + ms(means[i]) })) }]
        .concat(fitOk ? [{ name: "Hick's law fit", cls: 'fit', markers: false, pts: [{ x: 0, y: s.fit.a }, { x: 2, y: s.fit.a + 2 * s.fit.b }] }] : []),
      endLabels: true,
      caption: 'Dots are your mean reaction times on correct trials; the line is the least-squares fit of reaction time on the number of bits, which Hick\'s law predicts is straight.',
    }) : '';
    return {
      table: table(['Boxes', 'Bits', 'Mean RT (correct trials)', 'Accuracy'], rows) +
        '<p class="lab-fitline">Hick\'s law fit: RT = ' + (fitOk ? Math.round(s.fit.a) + ' ms + ' + Math.round(s.fit.b) + ' ms × bits' : 'not enough correct trials') + '. The slope is the time each extra bit of choice costs you.</p>',
      chart: chart,
    };
  }
  function pyChoice(d, when) {
    return [stampLine('Choice reaction time', when), '# choices: how many boxes were possible on each trial; correct: whether you pressed the right one.', '# None marks a trial with no response within 2.5 seconds.',
      'import math', 'import statistics as st', '', pyList('choices', d.choices), pyList('rt_ms', d.rt_ms), pyList('correct', d.correct), '',
      'for n in (1, 2, 4):', '    rts = [rt for c, rt, ok in zip(choices, rt_ms, correct) if c == n and ok]', '    if rts:',
      '        print(f"{n} box(es): mean {st.mean(rts):.0f} ms over {len(rts)} correct trials")', '',
      "# Hick's law: RT = a + b * log2(number of choices)", 'pairs = [(math.log2(c), rt) for c, rt, ok in zip(choices, rt_ms, correct) if ok]',
      'fit = st.linear_regression([x for x, _ in pairs], [y for _, y in pairs])', 'print(f"a = {fit.intercept:.0f} ms, b = {fit.slope:.0f} ms per bit")', ''].join('\n');
  }

  function sumStroop(d) {
    const c = nums(d.congruent_ms), inc = nums(d.incongruent_ms), w = welch(c, inc);
    const rows = [['Congruent (word matches ink)', ms(mean(c)), ms(median(c)), String(c.length), String(d.errors_congruent || 0)],
      ['Incongruent (word names another color)', ms(mean(inc)), ms(median(inc)), String(inc.length), String(d.errors_incongruent || 0)]];
    const all = c.concat(inc);
    const chart = all.length ? stripChart({
      label: 'Your reaction times on congruent and incongruent trials', x: { ticks: niceTicks(0, Math.max(800, ...all), 6), title: 'Reaction time (ms)' },
      rows: [{ name: 'Congruent', cls: 's1', vals: c }, { name: 'Incongruent', cls: 's2', vals: inc }],
      caption: 'Each dot is one correct trial; the vertical line marks the mean for that condition.',
    }) : '';
    return {
      table: table(['Condition', 'Mean RT (correct)', 'Median', 'Correct trials', 'Errors and misses'], rows) +
        '<p class="lab-fitline">Your Stroop effect (incongruent minus congruent mean): ' + (c.length && inc.length ? Math.round(mean(inc) - mean(c)) + ' ms' : '–') +
        (w ? '. Across your trials, Welch\'s t(' + f1(w.df) + ') = ' + f2(w.t) + ', p ' + (w.p < 0.001 ? '< .001' : '= ' + f2(w.p).replace(/^0/, '')) + ' (this compares your trials, not people).' : '.') + '</p>',
      chart: chart,
    };
  }
  function pyStroop(d, when) {
    return [stampLine('Stroop task', when), '# Reaction times on correct trials only; errors also count trials with no response within 3 seconds.',
      'import math', 'import statistics as st', 'from psystats import t_sf', '', pyList('congruent_ms', d.congruent_ms), pyList('incongruent_ms', d.incongruent_ms),
      'errors_congruent = ' + py(d.errors_congruent || 0), 'errors_incongruent = ' + py(d.errors_incongruent || 0), '',
      'mc, mi = st.mean(congruent_ms), st.mean(incongruent_ms)', 'print(f"congruent {mc:.0f} ms, incongruent {mi:.0f} ms, Stroop effect {mi - mc:.0f} ms")', '',
      "# Welch's t-test across your trials: it describes your own performance, not people in general",
      'vc, vi = st.variance(congruent_ms) / len(congruent_ms), st.variance(incongruent_ms) / len(incongruent_ms)',
      't = (mi - mc) / math.sqrt(vc + vi)', 'df = (vc + vi) ** 2 / (vc ** 2 / (len(congruent_ms) - 1) + vi ** 2 / (len(incongruent_ms) - 1))',
      'print(f"t({df:.1f}) = {t:.2f}, p = {2 * t_sf(abs(t), df):.4f}")', ''].join('\n');
  }

  function searchStats(d) {
    const ty = arr(d.search_type), sz = arr(d.set_size), pr = arr(d.present), r = arr(d.rt_ms), ok = arr(d.correct), out = {};
    ['feature', 'conjunction'].forEach((type) => [true, false].forEach((p) => {
      const key = type + (p ? '-present' : '-absent'), xs = [], ys = [], cell = {};
      [4, 8, 16].forEach((n) => { cell[n] = []; });
      ty.forEach((t, i) => { if (t === type && pr[i] === p && ok[i] === true && typeof r[i] === 'number' && cell[sz[i]]) { cell[sz[i]].push(r[i]); xs.push(sz[i]); ys.push(r[i]); } });
      out[key] = { cell: cell, fit: fitLine(xs, ys) };
    }));
    return { out: out, acc: pct(ok.filter((v) => v === true).length, ok.length) };
  }
  function sumSearch(d) {
    const s = searchStats(d), rows = [];
    ['feature', 'conjunction'].forEach((type) => [true, false].forEach((p) => {
      const o = s.out[type + (p ? '-present' : '-absent')];
      rows.push([(type === 'feature' ? 'Feature' : 'Conjunction') + ', target ' + (p ? 'present' : 'absent'), ms(mean(o.cell[4])), ms(mean(o.cell[8])), ms(mean(o.cell[16])), isFinite(o.fit.b) ? f1(o.fit.b) : '–']);
    }));
    const ser = (type, cls, shape) => ({ name: type === 'feature' ? 'Feature' : 'Conjunction', cls: cls, shape: shape,
      pts: [4, 8, 16].map((n) => ({ x: n, y: mean(s.out[type + '-present'].cell[n]), tip: (type === 'feature' ? 'Feature' : 'Conjunction') + ', ' + n + ' items: ' + ms(mean(s.out[type + '-present'].cell[n])) })) });
    const series = [ser('feature', 's1', 'circle'), ser('conjunction', 's2', 'square')];
    const ys = series.flatMap((x) => x.pts.map((p) => p.y)).filter(isFinite);
    const chart = ys.length ? lineChart({
      label: 'Your mean search time by number of items, target-present trials', x: { min: 4, max: 16, ticks: [4, 8, 16].map((v) => ({ v, label: String(v) })), title: 'Number of items in the display' },
      y: { ticks: niceTicks(0, Math.max(1000, ...ys), 5), fmt: (v) => String(v), title: 'Mean reaction time (ms)' }, series: series, endLabels: true,
      caption: 'Target-present trials, correct answers only. A flat line means the target popped out; a rising line means each extra item cost you time.',
    }) : '';
    return { table: table(['Search', '4 items', '8 items', '16 items', 'Slope (ms per item)'], rows) + '<p class="lab-fitline">Accuracy over all trials: ' + s.acc + '.</p>', chart: chart };
  }
  function pySearch(d, when) {
    return [stampLine('Visual search', when), "# search_type: 'feature' (red X among blue Xs) or 'conjunction' (red X among blue Xs and red Os).", '# None marks a trial with no response within 5 seconds.',
      'import statistics as st', '', pyList('search_type', d.search_type), pyList('set_size', d.set_size), pyList('present', d.present), pyList('rt_ms', d.rt_ms), pyList('correct', d.correct), '',
      'for kind in ("feature", "conjunction"):', '    for p in (True, False):',
      '        pts = [(n, rt) for k, n, pr, rt, ok in zip(search_type, set_size, present, rt_ms, correct) if k == kind and pr == p and ok]',
      '        if len({n for n, _ in pts}) > 1:', '            fit = st.linear_regression([n for n, _ in pts], [rt for _, rt in pts])',
      '            print(f"{kind:11} target {\'present\' if p else \'absent \'}: {fit.slope:5.1f} ms per item")', ''].join('\n');
  }

  function sumSpan(d) {
    const L = arr(d.lengths), R = arr(d.recalled), byLen = {};
    L.forEach((n, i) => { (byLen[n] = byLen[n] || []).push(R[i] === true); });
    const rows = Object.keys(byLen).map(Number).sort((a, b) => a - b).map((n) => [n + ' digits', byLen[n].map((ok) => (ok ? '✓ correct' : '✗ missed')).join(', ')]);
    return { table: '<p class="lab-big">Your digit span: <b>' + (d.span || 0) + '</b>' + (d.span ? ' digits' : ' (no sequence recalled correctly)') + '</p>' + table(['Length', 'Your two sequences'], rows), chart: '' };
  }
  function pySpan(d, when) {
    return [stampLine('Digit span', when), '# lengths: digits in each sequence; recalled: whether you typed it back exactly.', '', pyList('lengths', d.lengths), pyList('recalled', d.recalled),
      'span = ' + py(d.span || 0), '', 'print("longest sequence recalled:", span, "digits")', 'for n in sorted(set(lengths)):',
      '    right = sum(1 for k, ok in zip(lengths, recalled) if k == n and ok)', '    print(f"{n:2d} digits: {right} of {lengths.count(n)} correct")', ''].join('\n');
  }

  function sumRecall(d) {
    const p = nums(d.recalled_by_position), lists = arr(d.lists_recalled);
    const part = (a, b) => mean(p.slice(a, b));
    const rows = [['Primacy (positions 1–3)', f2(part(0, 3))], ['Middle (positions 4–9)', f2(part(3, 9))], ['Recency (positions 10–12)', f2(part(9, 12))],
      ['Words recalled in each list', lists.map((r) => arr(r).length).join(', ') + ' of 12'], ['Intrusions (words not in the list)', String(d.intrusions || 0)]];
    const chart = p.length ? lineChart({
      label: 'Your serial position curve', x: { min: 1, max: 12, ticks: [1, 3, 6, 9, 12].map((v) => ({ v, label: String(v) })), title: 'Position in the list' },
      y: { ticks: [0, 0.25, 0.5, 0.75, 1], fmt: (v) => v.toFixed(2).replace(/^0/, ''), title: 'Proportion recalled' },
      series: [{ name: 'Recalled', cls: 's1', pts: p.map((v, i) => ({ x: i + 1, y: v, tip: 'Position ' + (i + 1) + ': ' + v.toFixed(2).replace(/^0/, '') })) }],
      caption: 'The proportion of your three lists in which you recalled the word at each position.',
    }) : '';
    return { table: table(['Measure', 'Your value'], rows), chart: chart };
  }
  function pyRecall(d, when) {
    return [stampLine('Free recall', when), '# recalled_by_position: the proportion of your three lists in which the word at each position (1 to 12) was recalled.', '',
      pyList('recalled_by_position', d.recalled_by_position), pyList('lists_recalled', d.lists_recalled, 'positions you recalled in each list'), 'intrusions = ' + py(d.intrusions || 0), '',
      'for pos, p in enumerate(recalled_by_position, 1):', '    print(f"{pos:2d} {\'#\' * round(p * 12):12s} {p:.2f}")',
      'primacy = sum(recalled_by_position[:3]) / 3', 'middle = sum(recalled_by_position[3:9]) / 6', 'recency = sum(recalled_by_position[9:]) / 3',
      'print(f"primacy {primacy:.2f}, middle {middle:.2f}, recency {recency:.2f}")', ''].join('\n');
  }

  // ---------- the six experiments ----------
  const EXPS = [
    { id: 'rt', title: 'Simple reaction time', minutes: 2, short: 'How quickly can you respond when a circle appears?', run: runRT, summary: sumRT, python: pyRT,
      intro: 'A circle appears after an unpredictable wait, and you respond as fast as you can. Reaction time is one of psychology\'s oldest measures: the time between a stimulus and a response reflects how quickly the nervous system detects a signal and starts a movement.',
      how: ['Look at the cross in the middle of the box below.', 'When the circle appears, press ' + kbd('Space') + ' or tap the box at once.', 'If you respond before the circle appears, the trial starts again.', 'Three practice trials come first, then 20 trials.'],
      finds: '<p>Simple reaction time to a visual signal in young adults is typically around 200 to 250 milliseconds when it is measured with special equipment. Keyboards, touch screens and displays add delays of their own, often tens of milliseconds, so compare your runs on the same device rather than with published values. Reaction time slows with fatigue and with age, and the first few trials of a session are often slower.</p>' },
    { id: 'choice', title: 'Choice reaction time', minutes: 3, short: 'Does responding take longer when there are more possible answers?', run: runChoice, summary: sumChoice, python: pyChoice,
      intro: 'One of several boxes lights up, and you press the key for that box. With one box you know the answer in advance; with two or four you must first decide which response to make. The question is how decision time grows with the number of choices.',
      how: ['Three blocks of 12 trials, with one, two or four boxes, in a random order. Two practice trials start each block.', 'When a box lights up, press its key or tap it: ' + kbd('J') + ' for one box; ' + kbd('F') + ' ' + kbd('J') + ' for two; ' + kbd('D') + ' ' + kbd('F') + ' ' + kbd('J') + ' ' + kbd('K') + ' for four.', 'Be fast but accurate. Rest your fingers on the keys between trials.'],
      finds: '<p>Hick (1952) and Hyman (1953) found that choice reaction time rises by a roughly constant amount each time the number of equally likely choices doubles: it is a straight line against the number of bits, the base-2 logarithm of the number of choices. This is Hick\'s law, also called the Hick–Hyman law. The slope depends on the task: very practiced or very natural responses, such as pointing at the light, show much flatter slopes.</p>' },
    { id: 'stroop', title: 'The Stroop task', minutes: 3, short: 'Can you name the ink color and ignore the word?', run: runStroop, summary: sumStroop, python: pyStroop, dark: true,
      intro: 'Color words appear in colored ink, and your task is to name the ink. Sometimes the word matches its ink (congruent: RED in red); sometimes it names another color (incongruent: RED in blue). The task shows how hard it is to ignore something you process automatically.',
      how: ['Respond to the ink color, not the word: press ' + kbd('R') + ' red, ' + kbd('G') + ' green, ' + kbd('B') + ' blue or ' + kbd('Y') + ' yellow, or tap the matching button.', 'Four practice trials, then 36 trials, half congruent and half incongruent, in a random order.', 'If you have red–green color blindness, this task may not work for you; the other experiments do not depend on color in the same way.'],
      finds: '<p>Naming the ink is slower, and errors are more common, when the word names a different color. This is the Stroop effect, first reported by J. Ridley Stroop in 1935 and one of the most reliable findings in psychology. A common explanation is that reading is so practiced that the word is processed automatically and competes with the ink color for the response; selecting the right response takes cognitive control.</p>' },
    { id: 'search', title: 'Visual search', minutes: 4, short: 'Why do some targets pop out while others take a search?', run: runSearch, summary: sumSearch, python: pySearch,
      intro: 'Look for a red X among other letters. In feature search, the other letters are blue Xs, so the target differs in color alone. In conjunction search, the others are blue Xs and red Os, so only the combination of red and X identifies the target. You will see how search time changes as more items are added.',
      how: ['On each trial, decide whether a red X is present: press ' + kbd('J') + ' for present or ' + kbd('F') + ' for absent, or tap a button.', 'Four practice trials, then 48 trials mixing feature and conjunction search with 4, 8 or 16 items.', 'Keep your eyes on the cross until the display appears. Be fast but accurate.'],
      finds: '<p>In feature search the target seems to pop out: response time barely rises as items are added. In conjunction search, response time usually rises with each added item, roughly twice as steeply when the target is absent as when it is present, as if items were checked one at a time until the target is found or every item has been checked. Treisman and Gelade (1980) explained this pattern with feature integration theory. Later work, such as Wolfe\'s guided search model, shows that search efficiency varies along a continuum rather than falling into two separate kinds.</p>' },
    { id: 'span', title: 'Digit span', minutes: 3, short: 'How many digits can you hold in mind at once?', run: runSpan, summary: sumSpan, python: pySpan,
      intro: 'Digits appear one at a time, and you type them back in order. The sequences grow longer until you miss both sequences of one length. The longest length you recall correctly is your forward digit span, a classic measure of short-term memory.',
      how: ['Watch the digits; each appears for less than a second.', 'Then type the whole sequence and press Enter.', 'Two sequences at each length, starting at 3 digits; the test stops when you miss both sequences of a length.'],
      finds: '<p>Forward digit span in healthy adults is usually between about five and nine digits, the range behind George Miller\'s 1956 phrase "the magical number seven, plus or minus two." Spans are longer when digits are grouped into chunks, as people do with phone numbers. When rehearsal and chunking are prevented, later work suggests that working memory holds only about three to five chunks (Cowan, 2001).</p>' },
    { id: 'recall', title: 'Free recall', minutes: 4, short: 'Which words in a list do you remember best?', run: runRecall, summary: sumRecall, python: pyRecall,
      intro: 'You see three lists of 12 words, one word at a time, and after each list you type all the words you remember in any order. Plotting recall by each word\'s position in the list gives a serial position curve.',
      how: ['Read each word as it appears; each is shown for just over a second.', 'After the twelfth word, type every word you remember, in any order, and press Done.', 'Small typing errors and plurals are still counted.'],
      finds: '<p>Free recall usually shows a U-shaped serial position curve: words from the start of the list (the primacy effect) and from the end (the recency effect) are recalled better than words from the middle. Glanzer and Cunitz (1966) found that a short distracting task before recall removes the recency effect but leaves primacy, and that slower presentation improves recall of the early words. Findings like these are often used to argue that recency reflects short-term memory and primacy reflects extra rehearsal into long-term memory. With only three lists, your own curve will be noisy.</p>' },
  ];
  const byId = (id) => EXPS.find((x) => x.id === id) || null;

  // ---------- pages ----------
  function renderIndex() {
    const cards = EXPS.map((x) => {
      const n = runs(x.id).length;
      return '<a class="lab-card" href="#lab-' + x.id + '"><span class="lab-card-t">' + esc(x.title) + '</span><span class="lab-card-d">' + esc(x.short) + '</span>' +
        '<span class="lab-card-m">About ' + x.minutes + ' minutes' + (n ? ' · ' + n + ' run' + (n > 1 ? 's' : '') + ' saved' : '') + '</span></a>';
    }).join('');
    const total = EXPS.reduce((s, x) => s + runs(x.id).length, 0);
    App.mount('<div class="wrap"><div class="section"><span class="eyebrow">Lab</span><h1 class="lesson-title">Experiments you run on yourself</h1>' +
      '<p class="lesson-summary">Six classic experiments from cognitive psychology, timed in your browser. You are the participant: run an experiment, see your results beside what research with many people has found, and then analyze your own data in Python.</p></div>' +
      '<div class="lab-grid">' + cards + '</div>' +
      '<div class="prose lab-notes"><h2>Getting good data</h2><ul><li>Find a quiet place, sit comfortably and give each run your full attention.</li><li>Use the same device each time you compare runs: keyboards, touch screens and displays add their own delays.</li>' +
      '<li>Close other apps and tabs; a busy device can delay what you see.</li><li>A run stops if you leave the page or switch tabs, so its timing is not spoiled; nothing is saved from a stopped run.</li></ul>' +
      '<h2>Your data</h2><p>Your runs are saved only in this browser, on this device. The Lab records no names and sends nothing anywhere. Each experiment keeps your last ' + MAX_RUNS + ' runs. Clearing your browser\'s site data also deletes them.</p>' +
      (total ? '<p><button type="button" class="btn btn-quiet" id="lab-clear">Delete all Lab data (' + total + ' run' + (total > 1 ? 's' : '') + ')</button></p>' : '<p class="faint">No runs saved yet.</p>') +
      '<h2>One person is not a study</h2><p>' + ONE + ' The courses use the Lab to show how an experiment is designed and analyzed: research methods (C3) and the statistics courses ask you to run some of these and analyze your data.</p></div></div>');
    const clr = $('#lab-clear');
    if (clr) {
      let armed = 0;
      clr.addEventListener('click', () => {
        if (!armed) { armed = setTimeout(() => { armed = 0; clr.textContent = 'Delete all Lab data (' + total + ' run' + (total > 1 ? 's' : '') + ')'; }, 4000); clr.textContent = 'Click again to delete every run'; return; }
        clearTimeout(armed); deleteAll(); App.toast('All Lab data deleted.'); renderIndex();
      });
    }
  }

  function startScreen(note) {
    return (note ? '<p class="lab-note">' + note + '</p>' : '') + '<div class="lab-start"><button type="button" class="btn btn-primary lab-go" data-start>Start</button></div>';
  }
  function renderExp(id) {
    const x = byId(id);
    if (!x) { location.hash = 'lab'; return; }
    App.mount('<div class="wrap"><div class="crumbs"><a href="#lab">Lab</a><span>/</span><span>' + esc(x.title) + '</span></div>' +
      '<div class="section"><span class="eyebrow">Lab · about ' + x.minutes + ' minutes</span><h1 class="lesson-title">' + esc(x.title) + '</h1><p class="lesson-summary">' + esc(x.intro) + '</p></div>' +
      '<div class="lab-how"><h2>How it works</h2><ol>' + x.how.map((h) => '<li>' + h + '</li>').join('') + '</ol></div>' +
      '<div class="lab-stage" id="lab-stage" tabindex="-1" aria-label="Experiment"><div class="lab-top"><span class="lab-prog" aria-live="polite"></span>' +
      '<button type="button" class="btn btn-sm btn-quiet" data-stop hidden>Stop</button></div><div class="lab-body">' + startScreen() + '</div></div>' +
      '<div id="lab-results"></div></div>');
    const stage = $('#lab-stage');
    stage.addEventListener('click', (e) => { if (e.target.closest('[data-start]')) start(x, stage); });
    renderResults(x);
  }
  function start(x, stage) {
    stopLive('restart');
    const S = session(), body = $('.lab-body', stage), prog = $('.lab-prog', stage), stopBtn = $('[data-stop]', stage);
    const ui = { S: S, stage: stage, body: body, show(h) { body.innerHTML = h; }, progress(t) { prog.textContent = t || ''; } };
    function cleanup() { S.end(); stage.classList.remove('running', 'lab-dark'); stopBtn.hidden = true; prog.textContent = ''; }
    const handle = {
      stop(reason) {
        cleanup();
        if (!body.isConnected) return;
        body.innerHTML = startScreen(reason === 'hidden' ? 'The run stopped because the page was hidden, which would spoil the timing. Nothing was saved.' : 'Stopped. Nothing was saved from this run.');
      },
    };
    live = handle;
    stage.classList.add('running');
    if (x.dark) stage.classList.add('lab-dark');
    stopBtn.hidden = false;
    S.on(stopBtn, 'click', (e) => { e.stopPropagation(); if (live === handle) stopLive('stopped'); });
    stage.focus({ preventScroll: true });
    const r = stage.getBoundingClientRect();
    if (r.top < 56 || r.bottom > window.innerHeight) stage.scrollIntoView({ block: 'center' });
    x.run(ui, (data) => {
      if (live !== handle) return;
      live = null; cleanup();
      const saved = addRun(x.id, data);
      body.innerHTML = '<div class="lab-msg">Done</div><p class="lab-sub">' + (saved ? 'Your results are below.' : 'This browser would not save the run, so copy your data below before you leave the page.') + '</p>' + startScreen();
      $('.lab-go', body).textContent = 'Run again';
      renderResults(x);
      const res = $('#lab-results');
      if (res) res.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
  }
  function renderResults(x, sel) {
    const box = $('#lab-results');
    if (!box) return;
    const rs = runs(x.id);
    if (!rs.length) { box.innerHTML = '<section class="lab-res"><h2>Your results</h2><p class="faint">No runs saved yet. When you finish a run, your results appear here.</p></section>'; return; }
    const idx = sel == null || sel >= rs.length ? rs.length - 1 : sel, run = rs[idx];
    let sum, code;
    try { sum = x.summary(run.data); code = x.python(run.data, run.when); }
    catch (e) { console.error(e); box.innerHTML = '<section class="lab-res"><h2>Your results</h2><p class="faint">This run\'s data could not be read.</p><button type="button" class="btn btn-quiet" data-del>Delete this run</button></section>'; wireDelete(box, x, idx); return; }
    const pick = rs.length > 1 ? '<label class="lab-runsel">Run <select id="lab-run">' + rs.map((r, i) => '<option value="' + i + '"' + (i === idx ? ' selected' : '') + '>' + (i + 1) + ' · ' + esc(whenText(r.when)) + (r.unsaved ? ' (not saved)' : '') + '</option>').join('') + '</select></label>'
      : '<span class="faint">' + esc(whenText(run.when)) + (run.unsaved ? ' (not saved)' : '') + '</span>';
    box.innerHTML = '<section class="lab-res"><div class="lab-res-head"><h2>Your results</h2>' + pick + '</div>' + sum.table + (sum.chart || '') +
      '<div class="prose lab-find"><h3>What research finds</h3>' + x.finds + '<p class="faint">' + ONE + '</p></div>' +
      '<h3 class="lab-h3">Analyze your data in Python</h3><p class="faint">This run\'s data as Python lists, with a few lines to start your analysis. The Python page runs it in your browser.</p>' +
      '<pre class="code lab-py"><code>' + esc(code) + '</code></pre>' +
      '<div class="row lab-actions"><button type="button" class="btn" data-copy>Copy as Python</button><button type="button" class="btn" data-open>Open in the Python page</button><button type="button" class="btn btn-quiet" data-del>Delete this run</button></div></section>';
    wireTips(box);
    const s = $('#lab-run', box);
    if (s) s.addEventListener('change', () => renderResults(x, +s.value));
    $('[data-copy]', box).addEventListener('click', () => {
      const pre = $('.lab-py', box);
      const selectIt = () => { const rg = document.createRange(); rg.selectNodeContents(pre); const se = window.getSelection(); se.removeAllRanges(); se.addRange(rg); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(() => App.toast('Copied. Paste it into any Python editor.'), () => { selectIt(); App.toast('Press Ctrl+C (or Cmd+C) to copy the selected code.'); });
      else { selectIt(); App.toast('Press Ctrl+C (or Cmd+C) to copy the selected code.'); }
    });
    $('[data-open]', box).addEventListener('click', () => { if (App.openInPad) App.openInPad(code); });
    wireDelete(box, x, idx);
  }
  function wireDelete(box, x, idx) {
    const del = $('[data-del]', box);
    if (!del) return;
    let armed = 0;
    del.addEventListener('click', () => {
      if (!armed) { armed = setTimeout(() => { armed = 0; del.textContent = 'Delete this run'; }, 4000); del.textContent = 'Click again to delete this run'; return; }
      clearTimeout(armed); deleteRun(x.id, idx); App.toast('Run deleted.'); renderResults(x);
    });
  }

  App.route(/^lab$/, () => renderIndex(), 'lab');
  App.route(/^lab-([a-z]+)$/, (m) => renderExp(m[1]), 'lab');
  App.Lab = { experiments: EXPS.map((x) => x.id), scoreRecall: scoreRecall, runs: runs };
})();
