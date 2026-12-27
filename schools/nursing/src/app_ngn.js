/* Nursing Learning Foundation — Next Generation NCLEX-style items (matrix, drop-down cloze, bow-tie, highlight and
   ordered response) and the client record shown above every item that belongs to a case study.
   Grading lives in checker.js (ToEChecker.grade); this module renders, wires and describes the items. */
(function () {
  'use strict';
  const App = window.ToEApp;
  const { esc, mdi, md, shuffle, $, $$ } = App;
  const TYPES = { matrix: 1, cloze: 1, bowtie: 1, highlight: 1, order: 1 };
  const STEP = {
    'recognize cues': 'Recognize cues', 'analyze cues': 'Analyze cues', 'prioritize hypotheses': 'Prioritize hypotheses',
    'generate solutions': 'Generate solutions', 'take action': 'Take action', 'evaluate outcomes': 'Evaluate outcomes',
  };
  const has = (t) => !!TYPES[t];
  const idx = (a) => a.map((_, i) => i);
  const plain = (s) => String(s == null ? '' : s).replace(/[$*`_]/g, '').replace(/\s+/g, ' ').trim();
  const dis = (q) => (q.done ? ' disabled' : '');
  const reveal = (s, q) => q.done && s.mode !== 'exam';
  const mark = (R, on, ok) => (R ? (on && ok ? ' right' : on ? ' wrong' : ok ? ' missed' : '') : (on ? ' sel' : ''));

  // ---------- state ----------
  function init(q) {
    const it = q.item;
    if (it.type === 'matrix') q.given = it.rows.map(() => []);
    else if (it.type === 'cloze') { q.given = it.blanks.map(() => null); q.order = it.blanks.map((b) => shuffle(idx(b.options))); }
    else if (it.type === 'bowtie') {
      q.given = { condition: null, actions: [], parameters: [] };
      q.order = { conditions: shuffle(idx(it.bowtie.conditions)), actions: shuffle(idx(it.bowtie.actions)), parameters: shuffle(idx(it.bowtie.parameters)) };
    } else if (it.type === 'highlight') q.given = [];
    else if (it.type === 'order') {
      let o = idx(it.entries);
      for (let k = 0; k < 20 && o.every((v, i) => v === i); k++) o = shuffle(idx(it.entries));
      q.given = o;
    }
  }
  const value = (q) => JSON.parse(JSON.stringify(q.given));
  function incomplete(q) {
    const it = q.item, g = q.given || {};
    if (it.type === 'matrix') {
      if (it.multi) return g.some((a) => a && a.length) ? '' : 'Select at least one option.';
      return g.some((a) => !a || !a.length) ? 'Choose an option in every row.' : '';
    }
    if (it.type === 'cloze') return g.some((v) => v == null) ? 'Choose an option in every drop-down list.' : '';
    if (it.type === 'bowtie') return g.condition == null || g.actions.length !== 2 || g.parameters.length !== 2 ? 'Choose 1 condition, 2 actions and 2 parameters.' : '';
    if (it.type === 'highlight') return g.length ? '' : 'Highlight at least one part.';
    return '';
  }

  // ---------- rendering ----------
  function diagramHtml(it, q) {
    const B = it.bowtie, g = q.given;
    const slot = (txt, extra) => '<div class="bt-slot' + (extra || '') + '">' + (txt == null ? '<span class="faint">Not chosen</span>' : mdi(txt)) + '</div>';
    return '<div class="bt-diagram" aria-hidden="true"><div class="bt-side"><span class="bt-lab">Actions to take</span>' +
      [0, 1].map((k) => slot(g.actions[k] != null ? B.actions[g.actions[k]] : null)).join('') + '</div>' +
      '<div class="bt-mid"><span class="bt-lab">Condition most likely experiencing</span>' + slot(g.condition != null ? B.conditions[g.condition] : null, ' bt-center') + '</div>' +
      '<div class="bt-side"><span class="bt-lab">Parameters to monitor</span>' + [0, 1].map((k) => slot(g.parameters[k] != null ? B.parameters[g.parameters[k]] : null)).join('') + '</div></div>';
  }
  function render(s, q) {
    const it = q.item, R = reveal(s, q);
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
    if (it.type === 'bowtie') {
      const B = it.bowtie, A = it.answer, g = q.given;
      const group = (name, max, label) => '<fieldset class="bt-col"><legend>' + label + ' <span class="faint">(choose ' + max + ')</span></legend>' +
        q.order[name].map((oi) => {
          const on = name === 'conditions' ? g.condition === oi : g[name].indexOf(oi) >= 0;
          const ok = name === 'conditions' ? A.condition === oi : A[name].indexOf(oi) >= 0;
          return '<label class="choice bt-opt' + mark(R, on, ok) + '"><input type="' + (max === 1 ? 'radio' : 'checkbox') + '" name="bt-' + name + '" data-g="' + name + '" value="' + oi + '"' +
            (on ? ' checked' : '') + dis(q) + '><span>' + mdi(B[name][oi]) + '</span></label>';
        }).join('') + '</fieldset>';
      return '<p class="faint ngn-help">Choose 1 condition, 2 actions and 2 parameters; your choices fill the diagram.</p>' +
        diagramHtml(it, q) + '<div class="bt-lists">' + group('actions', 2, 'Actions to take') + group('conditions', 1, 'Condition most likely experiencing') + group('parameters', 2, 'Parameters to monitor') + '</div>';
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
    } else if (it.type === 'bowtie') {
      const sync = () => {
        ['actions', 'parameters'].forEach((g) => {
          const full = q.given[g].length >= 2;
          $$('input[data-g="' + g + '"]').forEach((x) => { x.disabled = full && !x.checked; });
        });
        $$('.bt-opt').forEach((lab) => lab.classList.toggle('sel', $('input', lab).checked));
        const d = $('.bt-diagram');
        if (d) d.outerHTML = diagramHtml(it, q);
      };
      $$('.bt-lists input').forEach((inp) => inp.addEventListener('change', () => {
        const g = inp.dataset.g, v = +inp.value;
        if (g === 'conditions') q.given.condition = v;
        else {
          const a = q.given[g], k = a.indexOf(v);
          if (inp.checked && k < 0) { if (a.length < 2) a.push(v); else inp.checked = false; }
          if (!inp.checked && k >= 0) a.splice(k, 1);
        }
        sync();
      }));
      sync();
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
    }
  }

  // ---------- answers as text and HTML (error log, results, tutor) ----------
  function answerOf(it) { return it.answer; }
  function textOf(it, g) {
    if (g == null) return '';
    if (it.type === 'matrix') return it.rows.map((r, i) => plain(r.text) + ': ' + ((g[i] || []).map((c) => plain(it.columns[c])).join(', ') || '(none)')).join('; ');
    if (it.type === 'cloze') return it.blanks.map((b, i) => (g[i] == null ? '(none)' : b.options[g[i]])).join(' / ');
    if (it.type === 'bowtie') {
      const B = it.bowtie;
      return 'Condition: ' + (g.condition == null ? '(none)' : plain(B.conditions[g.condition])) + '; actions: ' + ((g.actions || []).map((i) => plain(B.actions[i])).join(', ') || '(none)') +
        '; parameters: ' + ((g.parameters || []).map((i) => plain(B.parameters[i])).join(', ') || '(none)');
    }
    if (it.type === 'highlight') return (g || []).map((i) => plain(it.spans[i])).join('; ');
    if (it.type === 'order') return (g || []).map((i) => plain(it.entries[i])).join(' → ');
    return '';
  }
  function listHtml(it, g) {
    if (g == null) return '<em>No answer</em>';
    const li = (xs, tag) => '<' + (tag || 'ul') + ' class="ngn-ans">' + xs.map((x) => '<li>' + x + '</li>').join('') + '</' + (tag || 'ul') + '>';
    if (it.type === 'matrix') return li(it.rows.map((r, i) => mdi(r.text) + ': <b>' + ((g[i] || []).map((c) => mdi(it.columns[c])).join(', ') || '(none)') + '</b>'));
    if (it.type === 'cloze') return li(it.blanks.map((b, i) => 'List ' + (i + 1) + ': <b>' + (g[i] == null ? '(none)' : esc(b.options[g[i]])) + '</b>'));
    if (it.type === 'bowtie') {
      const B = it.bowtie;
      return li(['Condition: <b>' + (g.condition == null ? '(none)' : mdi(B.conditions[g.condition])) + '</b>',
        'Actions: <b>' + ((g.actions || []).map((i) => mdi(B.actions[i])).join('; ') || '(none)') + '</b>',
        'Parameters: <b>' + ((g.parameters || []).map((i) => mdi(B.parameters[i])).join('; ') || '(none)') + '</b>']);
    }
    if (it.type === 'highlight') return (g || []).length ? li(g.map((i) => mdi(it.spans[i]))) : '<em>Nothing highlighted</em>';
    if (it.type === 'order') return li(g.map((i) => mdi(it.entries[i])), 'ol');
    return '';
  }
  const givenText = (it, g) => textOf(it, g);
  const correctText = (it) => textOf(it, answerOf(it));
  const correctHtml = (it) => listHtml(it, answerOf(it));
  const givenHtml = (q) => listHtml(q.item, q.given);
  function describe(it) {
    if (it.type === 'matrix') return 'Matrix item (' + (it.multi ? 'several answers per row allowed' : 'one answer per row') + '). Columns: ' + it.columns.map(plain).join(' | ') + '. Rows: ' + it.rows.map((r) => plain(r.text)).join(' | ');
    if (it.type === 'cloze') return 'Drop-down item. Text: ' + plain(it.cloze) + '. Lists: ' + it.blanks.map((b, i) => '{' + (i + 1) + '} ' + b.options.join(' / ')).join('; ');
    if (it.type === 'bowtie') return 'Bow-tie item. Conditions: ' + it.bowtie.conditions.map(plain).join(' | ') + '. Actions (choose 2): ' + it.bowtie.actions.map(plain).join(' | ') + '. Parameters (choose 2): ' + it.bowtie.parameters.map(plain).join(' | ');
    if (it.type === 'highlight') return 'Highlight item. Selectable parts: ' + it.spans.map(plain).join(' | ');
    if (it.type === 'order') return 'Ordered-response item. Entries (shuffled for the learner): ' + it.entries.map(plain).join(' | ');
    return '';
  }
  function caseText(it) {
    const c = it.case;
    if (!c) return '';
    return 'Case study "' + plain(c.title) + '". Client record:\n' + c.exhibits.map((e) => '[' + e.tab + ']\n' + e.body).join('\n');
  }

  // ---------- the client record (case exhibits) and the clinical judgment step ----------
  function exhibitsHtml(s, q) {
    const it = q.item, c = it.case;
    const chip = it.cjmm && s.mode !== 'exam' ? '<span class="chip cj" title="NCSBN Clinical Judgment Measurement Model step">Clinical judgment: ' + esc(STEP[it.cjmm] || it.cjmm) + '</span>' : '';
    if (!c) return chip ? '<div class="cj-row">' + chip + '</div>' : '';
    if (q.tab == null) { const k = c.exhibits.findIndex((e) => e.new); q.tab = k >= 0 ? k : 0; }
    const tabs = c.exhibits.map((e, k) => '<button type="button" role="tab" class="cr-tab' + (k === q.tab ? ' on' : '') + '" aria-selected="' + (k === q.tab) + '" data-tab="' + k + '">' +
      esc(e.tab) + (e.new ? ' <span class="cr-new">Updated</span>' : '') + '</button>').join('');
    const e = c.exhibits[q.tab] || c.exhibits[0];
    return '<section class="cr" aria-label="Client record"><div class="cr-head"><span class="eyebrow">Case study</span><b>' + mdi(c.title) + '</b>' + chip + '</div>' +
      '<div class="cr-tabs" role="tablist" aria-label="Client record sections">' + tabs + '</div><div class="cr-body" role="tabpanel">' + md(e.body) + '</div></section>';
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

  App.NGN = { has, init, value, incomplete, render, wire, givenText, correctText, correctHtml, givenHtml, describe, caseText, exhibitsHtml, wireExhibits, STEP };
})();
