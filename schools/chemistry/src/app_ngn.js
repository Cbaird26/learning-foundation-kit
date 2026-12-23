/* Chemistry and Biochemistry Learning Foundation — items beyond a typed answer or a list of choices (matrix,
   drop-down cloze, highlight, ordered response, worksheet table, a structure to click) and the record of data shown
   above every item that belongs to a @case.
   Grading lives in checker.js (ToEChecker.grade); this module renders, wires and describes the items. */
(function () {
  'use strict';
  const App = window.ToEApp;
  const { esc, mdi, md, shuffle, $, $$ } = App;
  const TYPES = { matrix: 1, cloze: 1, highlight: 1, order: 1, journal: 1, table: 1, hotspot: 1, mol: 1 };
  const has = (t) => !!TYPES[t];
  const idx = (a) => a.map((_, i) => i);
  const plain = (s) => window.ToEMolUI.plain(s).replace(/[$*`_]/g, '').replace(/\s+/g, ' ').trim();
  const dis = (q) => (q.done ? ' disabled' : '');
  const reveal = (s, q) => q.done && s.mode !== 'exam';
  const mark = (R, on, ok) => (R ? (on && ok ? ' right' : on ? ' wrong' : ok ? ' missed' : '') : (on ? ' sel' : ''));
  const money = (s) => window.ToEChecker.money(s);
  const fmt = (v) => (v < 0 ? '(' + Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: 4 }) + ')' : Number(v).toLocaleString('en-US', { maximumFractionDigits: 4 }));
  // a worksheet cell's key as text: a minus sign for a negative number, and a power of ten where the key is written with one
  const RAISED = { '-': '\u207b', '0': '\u2070', '1': '\u00b9', '2': '\u00b2', '3': '\u00b3', '4': '\u2074', '5': '\u2075', '6': '\u2076', '7': '\u2077', '8': '\u2078', '9': '\u2079' };
  function cellFmt(v, tol, sci) {
    v = Number(v);
    if (sci && v !== 0 && isFinite(v)) {
      const e = Math.floor(Math.log10(Math.abs(v)) + 1e-12);
      const dec = Math.max(0, Math.min(8, Math.round(e - Math.log10(2 * (tol || Math.abs(v) / 200)))));
      return (v < 0 ? '\u2212' : '') + (Math.abs(v) / Math.pow(10, e)).toFixed(dec) + ' \u00d7 10' + String(e).split('').map((c) => RAISED[c] || c).join('');
    }
    return (v < 0 ? '\u2212' : '') + Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: 6 });
  }
  const jeRows = (it) => Math.max(5, (it.answer || []).length + 2);
  const filled = (x) => x != null && String(x).trim() !== '';
  // the learner's journal lines that match the key, one key line each (for marking rows after the item is done)
  function jeMatches(it, rows) {
    const used = (it.answer || []).map(() => false);
    return rows.map((r) => {
      if (!r || !filled(r.a) || filled(r.d) === filled(r.c)) return false;
      const amt = money(filled(r.d) ? r.d : r.c), side = filled(r.d) ? 'D' : 'C';
      const k = it.answer.findIndex((w, j) => !used[j] && Number(w.a) === Number(r.a) && w.side === side && Math.abs(w.amt - amt) < 0.005);
      if (k >= 0) used[k] = true;
      return k >= 0;
    });
  }
  function jeTotals(rows) {
    let d = 0, c = 0;
    rows.forEach((r) => { const x = money(r.d), y = money(r.c); if (isFinite(x)) d += x; if (isFinite(y)) c += y; });
    return { d: d, c: c };
  }
  function totalsHtml(rows) {
    const T = jeTotals(rows), bal = Math.abs(T.d - T.c) < 0.005;
    return '<th scope="row">Totals</th><td class="je-num" data-lab="Debits">' + fmt(Math.round(T.d * 100) / 100) + '</td><td class="je-num" data-lab="Credits">' + fmt(Math.round(T.c * 100) / 100) + '</td>' +
      '<td class="je-bal ' + (T.d === 0 && T.c === 0 ? '' : bal ? 'ok' : 'off') + '">' + (T.d === 0 && T.c === 0 ? '' : bal ? 'Balanced' : 'Not balanced') + '</td>';
  }

  // ---------- state ----------
  function init(q) {
    const it = q.item;
    if (it.type === 'matrix') q.given = it.rows.map(() => []);
    else if (it.type === 'cloze') { q.given = it.blanks.map(() => null); q.order = it.blanks.map((b) => shuffle(idx(b.options))); }
    else if (it.type === 'highlight') q.given = [];
    else if (it.type === 'order') {
      let o = idx(it.entries);
      for (let k = 0; k < 20 && o.every((v, i) => v === i); k++) o = shuffle(idx(it.entries));
      q.given = o;
    } else if (it.type === 'journal') {
      q.given = Array.from({ length: jeRows(it) }, () => ({ a: '', d: '', c: '' }));
      q.order = idx(it.accounts).sort((x, y) => it.accounts[x].localeCompare(it.accounts[y]));
    } else if (it.type === 'table') q.given = it.answer.map(() => '');
    else if (it.type === 'hotspot') q.given = null;
    else if (it.type === 'mol') q.given = [];
  }
  const value = (q) => JSON.parse(JSON.stringify(q.given));
  function incomplete(q) {
    const it = q.item, g = q.given || {};
    if (it.type === 'matrix') {
      if (it.multi) return g.some((a) => a && a.length) ? '' : 'Select at least one option.';
      return g.some((a) => !a || !a.length) ? 'Choose an option in every row.' : '';
    }
    if (it.type === 'cloze') return g.some((v) => v == null) ? 'Choose an option in every drop-down list.' : '';
    if (it.type === 'highlight') return g.length ? '' : 'Highlight at least one part.';
    if (it.type === 'journal') return g.some((r) => filled(r.a) && (filled(r.d) || filled(r.c))) ? '' : 'Enter at least one line: choose an account and type its amount.';
    if (it.type === 'table') return g.some((v) => !filled(v)) ? 'Fill in every blank cell.' : '';
    if (it.type === 'hotspot') return q.given ? '' : 'Click the drawing to place your mark.';
    if (it.type === 'mol') return g.length ? '' : 'Click the structure to make your choice.';
    return '';
  }

  // ---------- hotspot on a drawing ----------
  const regionName = (id) => String(id).replace(/[-_]+/g, ' ');
  function hotRegion(it, g) {
    if (!g) return null;
    return window.ToEChecker.hotHit(it.drawing, g.x, g.y);
  }
  function hotSvg(it, g, opts) {
    const ok = opts.reveal && g ? window.ToEChecker.grade(it, g).correct : false;
    return window.ToEDraw.svg(it.drawing, { hot: !!opts.hot, mark: g, markCls: opts.reveal ? (ok ? 'right' : 'wrong') : '', answer: opts.reveal ? it.answer : null,
      label: opts.hot ? 'Drawing to mark' + (it.drawing.title ? ': ' + it.drawing.title : '') + '. Click to place your mark, or use the arrow keys to move it.' : undefined });
  }
  function hotWhere(it, g) {
    const d = it.drawing;
    return g ? 'Your mark is ' + Math.round(100 * g.x / d.w) + '% of the way across and ' + Math.round(100 * g.y / d.h) + '% of the way down.' : 'No mark yet.';
  }

  // ---------- a structure to click (atoms, bonds or groups) ----------
  const MOLW = 9;                                  // bond lengths across that fit a phone column
  const molOf = (it) => window.ToEMolUI.get(it.smiles, MOLW);
  const molKey = (it) => window.ToEChecker.molKey(it);
  const molOne = (it) => window.ToEChecker.molSelect(it) === 'one';
  const molPick = (it) => it.pick || 'atom';
  // what each clicked or keyed part looks like: chosen; or, once the answer shows, right, wrong or missed
  function molState(it, g, R) {
    const st = {}, key = molKey(it), given = g || [];
    given.forEach((id) => { st[id] = R ? (key.indexOf(id) >= 0 ? 'right' : 'wrong') : 'sel'; });
    const gotOne = molOne(it) && given.some((id) => key.indexOf(id) >= 0);
    if (R && !gotOne) key.forEach((id) => { if (!st[id]) st[id] = 'missed'; });
    return st;
  }
  function molSvg(it, g, opts) {
    const one = molOne(it), what = molPick(it);
    return window.ToEMol.svg(molOf(it), { hot: !!opts.hot, pick: what, select: one ? 'one' : 'all', state: molState(it, g, !!opts.reveal), carbons: it.show === 'carbons' ? 'all' : undefined,
      label: 'Structure of ' + window.ToEMolUI.plainName(it.name || 'a molecule') + (opts.hot ? '. Choose ' + (one ? 'one ' + what : 'every ' + what + ' that answers the question') + ': move with the arrow keys and press Space.' : '') });
  }
  const molWords = (it, ids) => { const T = window.ToEMol.targets(molOf(it), molPick(it)); return (ids || []).map((id) => { const t = T.filter((x) => x.id === id)[0]; return t ? t.words : id; }); };
  // what is chosen, in words, without naming a group's kind before the answer shows
  function molSaid(it, g) {
    if (!g || !g.length) return 'Nothing chosen yet.';
    if (molPick(it) === 'group') { const T = window.ToEMol.targets(molOf(it), 'group'); return 'Chosen: ' + g.map((id) => 'group ' + (T.findIndex((t) => t.id === id) + 1)).join(', ') + '.'; }
    return 'Chosen: ' + molWords(it, g).join('; ') + '.';
  }

  // ---------- rendering ----------
  function render(s, q) {
    const it = q.item, R = reveal(s, q);
    if (it.type === 'mol') {
      const one = molOne(it), what = molPick(it);
      const help = (one ? 'Click or tap one ' + what + ' of the structure.' : 'Click or tap every ' + what + ' that answers the question; click one again to clear it.') +
        ' Every ' + (what === 'atom' ? 'atom, drawn or at a corner,' : what) + ' can be chosen. With the keyboard, move with the arrow keys and press Space.';
      // a line of legend, only for the marks that appear
      let key = '';
      if (R) {
        const st = molState(it, q.given, true), has = (v) => Object.keys(st).some((k) => st[k] === v), parts = [];
        if (has('wrong')) parts.push('red with a cross: ' + (one ? 'your choice, which is not the answer' : 'a choice that does not belong'));
        if (has('missed')) parts.push('dashed green: ' + (one ? 'the answer' : 'an answer you did not choose'));
        if (parts.length) key = '<p class="faint mol-key">' + (has('right') ? 'Green: a right choice; ' : '') + parts.join('; ') + '.</p>';
      }
      return '<p class="faint ngn-help">' + help + '</p><div class="mol-item"><div class="mol-scroll">' + molSvg(it, q.given, { hot: !q.done, reveal: R }) + '</div></div>' +
        '<p class="sr-only" aria-live="polite" id="mol-live">' + esc(molSaid(it, q.given)) + '</p>' + key;
    }
    if (it.type === 'hotspot') {
      const ok = R && q.given ? window.ToEChecker.grade(it, q.given).correct : false;
      return '<p class="faint ngn-help">Click or tap the drawing to place your mark; click again to move it. With the keyboard, focus the drawing and use the arrow keys (hold Shift to move farther).</p>' +
        '<figure class="dw-fig dw-hotfig"><div class="dw-wrap">' + hotSvg(it, q.given, { hot: !q.done, reveal: R }) + '</div>' + window.ToEDraw.caption(it.drawing) + '</figure>' +
        '<p class="sr-only" aria-live="polite" id="dw-live">' + esc(hotWhere(it, q.given)) + '</p>' +
        (R ? '<p class="faint dw-key">' + (ok ? 'Your mark is in the right region (outlined).' : 'The right region is outlined; your mark is shown as a red target.') + '</p>' : '');
    }
    if (it.type === 'matrix') {
      const multi = !!it.multi;
      const head = '<tr><th scope="col" class="mx-q"><span class="sr-only">Statement</span></th>' + it.columns.map((c) => '<th scope="col">' + mdi(c) + '</th>').join('') + '</tr>';
      const body = it.rows.map((r, ri) => {
        const sel = q.given[ri] || [];
        return '<tr><th scope="row" class="mx-q">' + mdi(r.text) + '</th>' + it.columns.map((c, ci) => {
          const on = sel.indexOf(ci) >= 0, ok = r.answer.indexOf(ci) >= 0;
          return '<td class="mx-c' + mark(R, on, ok) + '"><label data-col="' + esc(plain(c)) + '"><input type="' + (multi ? 'checkbox' : 'radio') + '" name="mx-' + ri + '" data-r="' + ri + '" data-c="' + ci + '"' +
            (on ? ' checked' : '') + dis(q) + '><span class="sr-only">' + esc(plain(r.text)) + ': ' + esc(plain(c)) + '</span></label></td>';
        }).join('') + '</tr>';
      }).join('');
      return '<p class="faint ngn-help">' + (multi ? 'Select every option that applies in each row.' : 'Choose one option in each row.') + '</p>' +
        '<div class="mx-wrap"><table class="mx"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>';
    }
    if (it.type === 'cloze') {
      const parts = String(it.cloze).replace(/\s*\n\s*/g, ' ').split(/\{(\d+)\}/);
      let html = '';
      parts.forEach((p, k) => {
        if (k % 2 === 0) { html += p ? '<span>' + mdi(p) + '</span>' : ''; return; }
        const bi = +p - 1, b = it.blanks[bi];
        if (!b) return;
        const g = q.given[bi];
        html += '<select class="cz' + (R ? (g === b.answer ? ' right' : ' wrong') : '') + '" data-b="' + bi + '" aria-label="Drop-down list ' + (bi + 1) + '"' + dis(q) + '>' +
          '<option value="">Select…</option>' + q.order[bi].map((oi) => '<option value="' + oi + '"' + (g === oi ? ' selected' : '') + '>' + esc(b.options[oi]) + '</option>').join('') + '</select>' +
          (R && g !== b.answer ? '<span class="cz-fix">' + esc(b.options[b.answer]) + '</span>' : '');
      });
      return '<p class="faint ngn-help">Choose the option that best completes each drop-down list.</p><div class="cz-text">' + html + '</div>';
    }
    if (it.type === 'highlight') {
      const sel = new Set(q.given), ans = new Set(it.answer);
      const html = md(it.passage).replace(/⟦(\d+)⟧/g, (m0, n) => {
        const i = +n, on = sel.has(i), ok = ans.has(i);
        return '<button type="button" class="hl' + mark(R, on, ok) + '" data-h="' + i + '" aria-pressed="' + on + '"' + dis(q) + '>' + mdi(it.spans[i] || '') + '</button>';
      });
      return '<p class="faint ngn-help">Select every part that answers the question; select a part again to clear it.</p><div class="hl-text">' + html + '</div>';
    }
    if (it.type === 'order') {
      const n = q.given.length;
      return '<p class="faint ngn-help">Put the entries in the correct order with the arrow buttons.</p><ol class="ord">' + q.given.map((ei, pos) => {
        const lab = esc(plain(it.entries[ei]));
        return '<li class="ord-item' + (R ? (ei === pos ? ' right' : ' wrong') : '') + '"><span class="ord-n" aria-hidden="true">' + (pos + 1) + '</span><span class="ord-t">' + mdi(it.entries[ei]) + '</span>' +
          (q.done ? '' : '<span class="ord-btns"><button type="button" class="btn btn-sm" data-up="' + pos + '"' + (pos === 0 ? ' disabled' : '') + ' aria-label="Move up: ' + lab + '">↑</button>' +
            '<button type="button" class="btn btn-sm" data-down="' + pos + '"' + (pos === n - 1 ? ' disabled' : '') + ' aria-label="Move down: ' + lab + '">↓</button></span>') + '</li>';
      }).join('') + '</ol>';
    }
    if (it.type === 'journal') {
      const ok = R ? jeMatches(it, q.given) : [];
      const opts = (sel) => '<option value="">Select an account…</option>' + q.order.map((ai) => '<option value="' + ai + '"' + (String(sel) === String(ai) ? ' selected' : '') + '>' + esc(it.accounts[ai]) + '</option>').join('');
      const body = q.given.map((r, ri) => {
        const used = filled(r.a) || filled(r.d) || filled(r.c);
        return '<tr class="' + (R && used ? (ok[ri] ? 'right' : 'wrong') : '') + '"><td><select class="je-a" data-r="' + ri + '" aria-label="Line ' + (ri + 1) + ' account"' + dis(q) + '>' + opts(r.a) + '</select></td>' +
          '<td><input class="je-d je-num" data-r="' + ri + '" inputmode="decimal" autocomplete="off" aria-label="Line ' + (ri + 1) + ' debit" placeholder="Debit" value="' + esc(r.d) + '"' + dis(q) + '></td>' +
          '<td><input class="je-c je-num" data-r="' + ri + '" inputmode="decimal" autocomplete="off" aria-label="Line ' + (ri + 1) + ' credit" placeholder="Credit" value="' + esc(r.c) + '"' + dis(q) + '></td></tr>';
      }).join('');
      return '<p class="faint ngn-help">Record the entry: choose an account on each line you need and type its amount as a debit or a credit. Leave the other lines blank; the order of the lines does not matter.</p>' +
        '<div class="je-wrap"><table class="je"><thead><tr><th scope="col">Account</th><th scope="col" class="je-num">Debit</th><th scope="col" class="je-num">Credit</th></tr></thead><tbody>' + body + '</tbody>' +
        '<tfoot><tr class="je-tot">' + totalsHtml(q.given) + '</tr></tfoot></table></div>';
    }
    if (it.type === 'table') {
      const head = '<tr>' + it.header.map((h) => '<th scope="col">' + mdi(h) + '</th>').join('') + '</tr>';
      const body = it.grid.map((row) => {
        const label = (row.find((c) => c.t != null && String(c.t).trim()) || {}).t || '';
        return '<tr>' + row.map((c, ci) => {
          if (c.k == null) return ci === 0 ? '<th scope="row">' + mdi(c.t) + '</th>' : '<td>' + mdi(c.t) + '</td>';
          const g = q.given[c.k], ok = R ? money(g) !== null && Math.abs(money(g) - it.answer[c.k]) <= ((it.tols || [])[c.k] != null ? it.tols[c.k] : 0.005) + 1e-9 : false;
          return '<td class="tb-c' + (R ? (ok ? ' right' : ' wrong') : '') + '"><input class="tb-in je-num" data-k="' + c.k + '" inputmode="decimal" autocomplete="off" aria-label="' + esc(plain(label) + (label ? ', ' : '') + plain(it.header[ci] || 'value')) + '" value="' + esc(g) + '"' + dis(q) + '>' +
            (R && !ok ? '<span class="tb-fix">' + esc(cellFmt(it.answer[c.k], (it.tols || [])[c.k], c.e)) + '</span>' : '') + '</td>';
        }).join('') + '</tr>';
      }).join('');
      return '<p class="faint ngn-help">Fill in each blank cell with a number. Write a negative number with a minus sign, and a very small or very large one as 1.8e-5, which means 1.8 × 10⁻⁵.</p>' +
        '<div class="tb-wrap"><table class="tb"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
        (q.done ? '' : '<div class="tb-keys" role="group" aria-label="Keys for the cell you are typing in"><button type="button" class="btn btn-sm" data-tbk="-" aria-label="Type a minus sign">\u2212</button>' +
          '<button type="button" class="btn btn-sm" data-tbk="e" aria-label="Type e, for times ten to a power">×10ⁿ</button><span class="faint">for the cell you are typing in</span></div>');
    }
    return '';
  }

  // ---------- events ----------
  function wire(s, q, rerender) {
    const it = q.item;
    if (q.done) return;
    if (it.type === 'matrix') {
      $$('.mx input').forEach((inp) => inp.addEventListener('change', () => {
        const r = +inp.dataset.r, c = +inp.dataset.c;
        if (it.multi) {
          const a = q.given[r] || [], k = a.indexOf(c);
          if (inp.checked && k < 0) a.push(c);
          if (!inp.checked && k >= 0) a.splice(k, 1);
          q.given[r] = a;
        } else q.given[r] = [c];
        $$('input[name="mx-' + r + '"]').forEach((x) => x.closest('td').classList.toggle('sel', x.checked));
      }));
    } else if (it.type === 'cloze') {
      $$('select.cz').forEach((sel) => sel.addEventListener('change', () => { q.given[+sel.dataset.b] = sel.value === '' ? null : +sel.value; }));
    } else if (it.type === 'highlight') {
      $$('button.hl').forEach((b) => b.addEventListener('click', () => {
        const i = +b.dataset.h, k = q.given.indexOf(i);
        if (k >= 0) q.given.splice(k, 1); else q.given.push(i);
        b.classList.toggle('sel', k < 0);
        b.setAttribute('aria-pressed', String(k < 0));
      }));
    } else if (it.type === 'order') {
      $$('[data-up],[data-down]').forEach((b) => b.addEventListener('click', () => {
        const up = b.dataset.up != null, pos = +(up ? b.dataset.up : b.dataset.down), to = up ? pos - 1 : pos + 1;
        if (to < 0 || to >= q.given.length) return;
        const t = q.given[pos]; q.given[pos] = q.given[to]; q.given[to] = t;
        rerender();
        const nb = $('[data-' + (up ? 'up' : 'down') + '="' + to + '"]:not([disabled])') || $('[data-' + (up ? 'down' : 'up') + '="' + to + '"]');
        if (nb) nb.focus();
      }));
    } else if (it.type === 'journal') {
      const tot = () => { const r = $('.je-tot'); if (r) r.innerHTML = totalsHtml(q.given); };
      $$('select.je-a').forEach((sel) => sel.addEventListener('change', () => { q.given[+sel.dataset.r].a = sel.value === '' ? '' : +sel.value; }));
      $$('input.je-d,input.je-c').forEach((inp) => inp.addEventListener('input', () => { q.given[+inp.dataset.r][inp.classList.contains('je-d') ? 'd' : 'c'] = inp.value; tot(); }));
    } else if (it.type === 'table') {
      let last = null;
      $$('input.tb-in').forEach((inp) => {
        inp.addEventListener('input', () => { q.given[+inp.dataset.k] = inp.value; });
        inp.addEventListener('focus', () => { last = inp; });
      });
      $$('.tb-keys button').forEach((b) => {
        b.addEventListener('pointerdown', (ev) => ev.preventDefault());   // the caret stays in the cell
        b.addEventListener('click', () => {
          const inp = last || $('input.tb-in');
          if (!inp || inp.disabled) return;
          const a = inp.selectionStart == null ? inp.value.length : inp.selectionStart, z = inp.selectionEnd == null ? a : inp.selectionEnd;
          inp.value = inp.value.slice(0, a) + b.dataset.tbk + inp.value.slice(z);
          q.given[+inp.dataset.k] = inp.value;
          inp.focus();
          try { inp.setSelectionRange(a + 1, a + 1); } catch (e) { /* not every input type has a caret */ }
        });
      });
    } else if (it.type === 'mol') {
      const one = molOne(it);
      const hook = (focusId) => {
        const svg = $('.mol-scroll svg.mol-hot');
        if (!svg) return;
        const hits = Array.prototype.slice.call(svg.querySelectorAll('.mol-hit'));
        // one stop for the Tab key; the arrow keys move among the parts
        hits.forEach((h, k) => h.setAttribute('tabindex', (focusId ? h.dataset.t === focusId : k === 0) ? '0' : '-1'));
        const toggle = (id) => {
          const k = q.given.indexOf(id);
          if (one) q.given = k >= 0 ? [] : [id];
          else if (k >= 0) q.given.splice(k, 1);
          else q.given.push(id);
          const wrap = $('.mol-scroll'), left = wrap.scrollLeft;
          wrap.innerHTML = molSvg(it, q.given, { hot: true, reveal: false });
          wrap.scrollLeft = left;
          hook(id);
          const nel = wrap.querySelector('.mol-hit[data-t="' + id + '"]');
          if (nel) nel.focus({ preventScroll: true });
          const live = $('#mol-live');
          if (live) live.textContent = molSaid(it, q.given);
        };
        hits.forEach((h, k) => {
          h.addEventListener('click', () => toggle(h.dataset.t));
          h.addEventListener('keydown', (e) => {
            const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
            if (step) {
              e.preventDefault();
              const n = hits[(k + step + hits.length) % hits.length];
              hits.forEach((x) => x.setAttribute('tabindex', x === n ? '0' : '-1'));
              n.focus();
            } else if (e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); toggle(h.dataset.t); }
            else if (e.key === 'Enter') { e.preventDefault(); if (q.given.indexOf(h.dataset.t) < 0) toggle(h.dataset.t); else { const b = $('#check') || $('#submit'); if (b) b.click(); } }
          });
        });
      };
      hook(null);
    } else if (it.type === 'hotspot') {
      const d = it.drawing, t = Math.max(d.w, d.h) / 64;
      const clamp = (v, hi) => Math.max(0, Math.min(hi, v));
      const hook = (el) => {
        const place = (x, y, focus) => {
          q.given = { x: Math.round(clamp(x, d.w) * 10) / 10, y: Math.round(clamp(y, d.h) * 10) / 10 };
          const fresh = document.createElement('div');
          fresh.innerHTML = hotSvg(it, q.given, { hot: true, reveal: false });
          const nel = fresh.firstChild;
          el.replaceWith(nel);
          hook(nel);
          if (focus) nel.focus();
          const live = $('#dw-live');
          if (live) live.textContent = hotWhere(it, q.given);
        };
        el.addEventListener('click', (e) => { const pt = window.ToEDraw.pointFromEvent(el, e); place(pt.x, pt.y, false); });
        el.addEventListener('keydown', (e) => {
          const step = (e.shiftKey ? 2.5 : 0.5) * t, mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
          if (mv) {
            e.preventDefault();
            const g = q.given || { x: d.w / 2, y: d.h / 2 };
            place(q.given ? g.x + mv[0] * step : g.x, q.given ? g.y + mv[1] * step : g.y, true);
          } else if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (!q.given) place(d.w / 2, d.h / 2, true);
            else if (e.key === 'Enter') { const b = $('#check') || $('#submit'); if (b) b.click(); }
          }
        });
      };
      const el = $('svg.dw-hot');
      if (el) hook(el);
    }
    $$('input.je-num').forEach((inp) => inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); const b = $('#check') || $('#submit'); if (b) b.click(); } }));
  }

  // ---------- answers as text and HTML (error log, results, tutor) ----------
  function answerOf(it) { return it.type === 'mol' ? molKey(it) : it.answer; }
  function textOf(it, g) {
    if (g == null) return '';
    if (it.type === 'matrix') return it.rows.map((r, i) => plain(r.text) + ': ' + ((g[i] || []).map((c) => plain(it.columns[c])).join(', ') || '(none)')).join('; ');
    if (it.type === 'cloze') return it.blanks.map((b, i) => (g[i] == null ? '(none)' : b.options[g[i]])).join(' / ');
    if (it.type === 'highlight') return (g || []).map((i) => plain(it.spans[i])).join('; ');
    if (it.type === 'order') return (g || []).map((i) => plain(it.entries[i])).join(' → ');
    if (it.type === 'journal') return jeLines(it, g).map((l) => (l.side === 'D' ? 'Dr ' : 'Cr ') + l.name + ' ' + l.amt).join('; ') || '(no lines)';
    if (it.type === 'table') return tbCells(it, g).map((c) => c.label + ': ' + c.v).join('; ');
    if (it.type === 'mol') {
      const isKey = g === molKey(it), w = molWords(it, g), unit = molPick(it) === 'group' ? ' group' : '';
      if (!w.length) return '(nothing chosen)';
      return (isKey && molOne(it) && w.length > 1 ? 'any one of: ' : '') + w.map((x) => x + unit).join('; ');
    }
    if (it.type === 'hotspot') {
      if (g === it.answer) return 'the region marked ' + it.answer.map(regionName).join(' or ');
      const id = hotRegion(it, g);
      return id ? 'a mark in the region ' + regionName(id) : 'a mark outside every region of the drawing';
    }
    return '';
  }
  // journal lines and table cells as label/value pairs, for an answer given (rows of {a, d, c}) or the key (lines of {a, side, amt})
  function jeLines(it, g) {
    return (g || []).filter((r) => r && (filled(r.a) || filled(r.d) || filled(r.c) || r.side)).map((r) => r.side
      ? { name: it.accounts[r.a], side: r.side, amt: fmt(r.amt) }
      : { name: filled(r.a) ? it.accounts[+r.a] : '(no account)', side: filled(r.d) ? 'D' : 'C', amt: filled(r.d) && filled(r.c) ? r.d + ' and ' + r.c : String(filled(r.d) ? r.d : r.c || '(no amount)') });
  }
  function tbCells(it, g) {
    const out = [];
    it.grid.forEach((row) => {
      const label = plain((row.find((c) => c.t != null && String(c.t).trim()) || {}).t || '');
      row.forEach((c, ci) => { if (c.k != null) out.push({ label: (label ? label + ', ' : '') + plain(it.header[ci] || ''), v: g === it.answer ? cellFmt(g[c.k], (it.tols || [])[c.k], c.e) : String(g && filled(g[c.k]) ? g[c.k] : '(blank)') }); });
    });
    return out;
  }
  function listHtml(it, g) {
    if (g == null) return '<em>No answer</em>';
    const li = (xs, tag) => '<' + (tag || 'ul') + ' class="ngn-ans">' + xs.map((x) => '<li>' + x + '</li>').join('') + '</' + (tag || 'ul') + '>';
    if (it.type === 'matrix') return li(it.rows.map((r, i) => mdi(r.text) + ': <b>' + ((g[i] || []).map((c) => mdi(it.columns[c])).join(', ') || '(none)') + '</b>'));
    if (it.type === 'cloze') return li(it.blanks.map((b, i) => 'List ' + (i + 1) + ': <b>' + (g[i] == null ? '(none)' : esc(b.options[g[i]])) + '</b>'));
    if (it.type === 'journal') {
      const ls = jeLines(it, g);
      if (!ls.length) return '<em>No lines</em>';
      return '<table class="je je-mini"><thead><tr><th scope="col">Account</th><th scope="col" class="je-num">Debit</th><th scope="col" class="je-num">Credit</th></tr></thead><tbody>' +
        ls.map((l) => '<tr><td' + (l.side === 'C' ? ' class="je-cr"' : '') + '>' + esc(l.name) + '</td><td class="je-num">' + (l.side === 'D' ? esc(l.amt) : '') + '</td><td class="je-num">' + (l.side === 'C' ? esc(l.amt) : '') + '</td></tr>').join('') + '</tbody></table>';
    }
    if (it.type === 'table') return li(tbCells(it, g).map((c) => esc(c.label) + ': <b>' + esc(c.v) + '</b>'));
    if (it.type === 'highlight') return (g || []).length ? li(g.map((i) => mdi(it.spans[i]))) : '<em>Nothing highlighted</em>';
    if (it.type === 'order') return li(g.map((i) => mdi(it.entries[i])), 'ol');
    if (it.type === 'mol') return '<div class="mol-mini">' + molSvg(it, g, { reveal: true }) + '</div>';
    if (it.type === 'hotspot') return '<div class="dw-mini">' + hotSvg(it, g === it.answer ? null : g, { reveal: true }) + '</div>';
    return '';
  }
  const givenText = (it, g) => textOf(it, g);
  const correctText = (it) => textOf(it, answerOf(it));
  const correctHtml = (it) => listHtml(it, answerOf(it));
  const givenHtml = (q) => listHtml(q.item, q.given);
  function describe(it) {
    if (it.type === 'matrix') return 'Matrix item (' + (it.multi ? 'several answers per row allowed' : 'one answer per row') + '). Columns: ' + it.columns.map(plain).join(' | ') + '. Rows: ' + it.rows.map((r) => plain(r.text)).join(' | ');
    if (it.type === 'cloze') return 'Drop-down item. Text: ' + plain(it.cloze) + '. Lists: ' + it.blanks.map((b, i) => '{' + (i + 1) + '} ' + b.options.join(' / ')).join('; ');
    if (it.type === 'journal') return 'Journal-entry item. Accounts to choose from: ' + it.accounts.map(plain).join(' | ') + '. The learner enters each line as an account with a debit or a credit amount.';
    if (it.type === 'table') return 'Worksheet table. Columns: ' + it.header.map(plain).join(' | ') + '. Rows: ' + it.grid.map((row) => row.map((c) => (c.k != null ? '[blank ' + (c.k + 1) + ']' : plain(c.t))).join(' | ')).join(' / ');
    if (it.type === 'highlight') return 'Highlight item. Selectable parts: ' + it.spans.map(plain).join(' | ');
    if (it.type === 'order') return 'Ordered-response item. Entries (shuffled for the learner): ' + it.entries.map(plain).join(' | ');
    if (it.type === 'mol') {
      const what = molPick(it);
      return 'Structure item: the learner sees the drawn structure of ' + plain(it.name || 'a molecule') + ' (SMILES ' + String(it.smiles).replace(/:\d+(?=\])/g, '') + ') and clicks ' +
        (molOne(it) ? 'one ' + what : 'every ' + what + ' that answers the question') + '.';
    }
    if (it.type === 'hotspot') {
      const d = it.drawing, words = d.shapes.filter((x) => x.text || x.label).map((x) => plain(x.text || x.label));
      const regs = d.shapes.filter((x) => x.id && /^(rect|poly|circle|zone)$/.test(x.k)).map((x) => regionName(x.id) + (x.label ? ' (labeled ' + plain(x.label) + ')' : ''));
      return 'Hotspot item: the learner clicks one place on a drawing' + (d.title ? ' titled "' + plain(d.title) + '"' : '') + '. Regions of the drawing: ' + regs.join(' | ') +
        (words.length ? '. Words shown in the drawing: ' + words.join(' | ') : '') + '.';
    }
    return '';
  }
  function caseText(it) {
    const c = it.case;
    if (!c) return '';
    return 'Record of data "' + plain(c.title) + '". Tabs:\n' + c.exhibits.map((e) => '[' + e.tab + ']\n' + e.body).join('\n');
  }

  // ---------- the exhibits of a task-based simulation ----------
  function exhibitsHtml(s, q) {
    const it = q.item, c = it.case;
    if (!c) return '';
    if (q.tab == null) { const k = c.exhibits.findIndex((e) => e.new); q.tab = k >= 0 ? k : 0; }
    const tabs = c.exhibits.map((e, k) => '<button type="button" role="tab" class="cr-tab' + (k === q.tab ? ' on' : '') + '" aria-selected="' + (k === q.tab) + '" data-tab="' + k + '">' +
      esc(e.tab) + (e.new ? ' <span class="cr-new">Updated</span>' : '') + '</button>').join('');
    const e = c.exhibits[q.tab] || c.exhibits[0];
    const step = '';
    return '<section class="cr" aria-label="Record of data"><div class="cr-head"><span class="eyebrow">Record</span><b>' + mdi(c.title) + '</b>' + step + '</div>' +
      '<div class="cr-tabs" role="tablist" aria-label="Record tabs">' + tabs + '</div><div class="cr-body" role="tabpanel">' + md(e.body) + '</div></section>';
  }
  function wireExhibits(s, q) {
    $$('.cr-tab').forEach((b) => b.addEventListener('click', () => {
      q.tab = +b.dataset.tab;
      const cr = $('.cr');
      if (!cr) return;
      cr.outerHTML = exhibitsHtml(s, q);
      wireExhibits(s, q);
      const nb = $('.cr-tab[data-tab="' + q.tab + '"]');
      if (nb) nb.focus();
    }));
  }

  App.NGN = { has, init, value, incomplete, render, wire, givenText, correctText, correctHtml, givenHtml, describe, caseText, exhibitsHtml, wireExhibits };
})();
