(function (root) {
  'use strict';

  /* Accounting Learning Foundation: randomized journal-entry and worksheet practice for the accounting cycle lab (course A1).
     Every amount is computed in code, and every company, person and transaction is invented for practice.
     ToEGen.make('A1-04', seed) returns an item in the shape graded by ToEChecker.grade (journal or table).
     A generator may attach non-enumerable test metadata as `$m`; make() hides it as `item.meta`. */

  const G = {};                                   // lesson id -> generator(r) -> item
  const RETRY = { retry: true };
  function again() { throw RETRY; }               // reject this draw; make() redraws

  // ---------- seeded random numbers ----------
  function mulberry32(a) {
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function makeR(seed) {
    const rand = mulberry32(Math.imul((seed >>> 0) ^ 0x5bd1e995, 0x9E3779B1));
    rand(); rand();
    const r = {
      rand: rand,
      int: function (a, b) { return a + Math.floor(rand() * (b - a + 1)); },
      pick: function (arr) { return arr[Math.floor(rand() * arr.length)]; },
      shuffle: function (arr) {
        const o = arr.slice();
        for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); const t = o[i]; o[i] = o[j]; o[j] = t; }
        return o;
      },
    };
    return r;
  }
  function make(key, seed) {
    const gen = G[key];
    if (!gen) throw new Error('No generator for ' + key);
    if (seed === undefined || seed === null) seed = Math.floor(Math.random() * 4294967296);
    const r = makeR(seed);
    let item = null;
    for (let tries = 0; tries < 500 && !item; tries++) {
      try { item = gen(r); } catch (e) { if (e !== RETRY) throw e; }
    }
    if (!item) throw new Error('Generator ' + key + ' kept rejecting its draws');
    const meta = item.$m;
    delete item.$m;
    // thousands separators inside math need braces, or TeX spaces them like a list: 2{,}200 (escaped \$ dollar signs are text, not math)
    const fix = function (s) {
      if (typeof s !== 'string') return s;
      return s.replace(/\\\$/g, '\u0001').replace(/\$[^$]+\$/g, function (seg) { return seg.replace(/(\d),(?=\d{3}(?!\d))/g, '$1{,}'); })
        .replace(/\u0001/g, function () { return '\\$'; });
    };
    item.prompt = fix(item.prompt); item.solution = fix(item.solution);
    if (item.hints) item.hints = item.hints.map(fix);
    item.gen = key;
    item.seed = seed;
    if (meta !== undefined) Object.defineProperty(item, 'meta', { value: meta, enumerable: false });
    return item;
  }

  // ---------- money helpers ----------
  const c2 = function (x) { return Math.round((x + (x >= 0 ? 1e-9 : -1e-9)) * 100) / 100; };   // to the cent
  function money(x) {                             // 1,234 or 1,234.50 (no sign)
    const v = c2(Math.abs(x)), s = Number.isInteger(v) ? String(v) : v.toFixed(2), p = s.split('.');
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return p.join('.');
  }
  const D = function (x) { return (x < 0 ? '−' : '') + '\\$' + money(x); };                 // a dollar amount in text
  const signed = function (x) { return x > 0 ? '+' + money(x) : x < 0 ? '−' + money(x) : '0'; };
  const sum = function (xs) { return c2(xs.reduce(function (a, b) { return a + b; }, 0)); };
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const COS = ['Alder Lane Design', 'Birchwood Tutoring', 'Cedar Point Landscaping', 'Driftwood Cleaning', 'Elm Street Consulting', 'Fernhill Bike Repair',
    'Granite Ridge Movers', 'Harborview Printing', 'Ironleaf Fitness Studio', 'Juniper Web Studio', 'Kestrel Pet Grooming', 'Larkspur Catering'];
  const STORES = ['Bluebell Outfitters', 'Copperline Hardware', 'Dovetail Home Goods', 'Evergreen Garden Supply', 'Foxglove Books', 'Goldfinch Toys',
    'Hollyhock Kitchenware', 'Indigo Paper Goods'];
  const PEOPLE = ['A. Delgado', 'B. Okafor', 'C. Lindqvist', 'D. Nakamura', 'E. Haddad', 'F. Moreau', 'G. Patel', 'H. Kowalski'];

  // the scenario with the company's name in it: "The company bought..." -> "Fernhill Bike Repair bought..."; otherwise "At Fernhill Bike Repair, equipment that..."
  const poss = function (co) { return /s$/.test(co) ? co + '\'' : co + '\'s'; };   // Movers' and Studio's
  function lead(co, d) {
    if (/^The company's/.test(d)) return poss(co) + d.slice(13);
    return /^The company/.test(d) ? co + d.slice(11) : 'At ' + co + ', ' + d.charAt(0).toLowerCase() + d.slice(1);
  }
  const recordIt = function (d) { return /Record/.test(d) ? '' : ' Record the entry.'; };

  // the journal entry as a markdown table, debits first
  function entryTable(lines) {
    const ds = lines.filter(function (l) { return l[1] === 'D'; }), cs = lines.filter(function (l) { return l[1] === 'C'; });
    return '| Account | Debit | Credit |\n|---|---:|---:|\n' + ds.concat(cs).map(function (l) {
      return '| ' + l[0] + ' | ' + (l[1] === 'D' ? money(l[2]) : '') + ' | ' + (l[1] === 'C' ? money(l[2]) : '') + ' |';
    }).join('\n');
  }
  // a journal-entry item. o: { prompt, lines: [[account, 'D' | 'C', amount]], confuse: likely wrong accounts, pool: other accounts,
  // avoid: accounts that must not be listed (they would make a second answer right), hints, why (the explanation before the entry) }
  function je(r, o) {
    const lines = o.lines.filter(function (l) { return l[2] !== 0; }).map(function (l) { return [l[0], l[1], c2(l[2])]; });
    const used = lines.map(function (l) { return l[0]; });
    if (new Set(used).size !== used.length) throw new Error('an account appears twice: ' + used.join(', '));
    if (lines.some(function (l) { return !(l[2] > 0); })) again();
    const dr = sum(lines.filter(function (l) { return l[1] === 'D'; }).map(function (l) { return l[2]; }));
    const cr = sum(lines.filter(function (l) { return l[1] === 'C'; }).map(function (l) { return l[2]; }));
    if (Math.abs(dr - cr) > 0.001) throw new Error('unbalanced entry: debits ' + dr + ', credits ' + cr + ' in ' + o.prompt);
    const avoid = o.avoid || [];
    const extra = [];
    const want = r.int(3, 4);
    (o.confuse || []).forEach(function (a) { if (used.indexOf(a) < 0 && extra.indexOf(a) < 0 && avoid.indexOf(a) < 0 && extra.length < want) extra.push(a); });
    r.shuffle(o.pool || []).forEach(function (a) { if (used.indexOf(a) < 0 && extra.indexOf(a) < 0 && avoid.indexOf(a) < 0 && extra.length < want) extra.push(a); });
    const accounts = r.shuffle(used.concat(extra));
    return {
      type: 'journal', prompt: o.prompt, accounts: accounts,
      answer: lines.map(function (l) { return { a: accounts.indexOf(l[0]), side: l[1], amt: l[2] }; }),
      hints: o.hints, solution: o.why + '\n\n' + entryTable(lines), $m: o.meta,
    };
  }
  // a worksheet item. rows: arrays of cells, each a text or {v: number} for a blank the learner fills in
  function tb(o) {
    const grid = [], answer = [], tols = [];
    o.rows.forEach(function (row) {
      grid.push(row.map(function (c) {
        if (c !== null && typeof c === 'object') {
          const v = c2(c.v);
          answer.push(v); tols.push(Number.isInteger(v) ? 0.5 : 0.005);
          return { k: answer.length - 1 };
        }
        return { t: String(c) };
      }));
    });
    return { type: 'table', prompt: o.prompt, header: o.header, grid: grid, answer: answer, tols: tols, hints: o.hints, solution: o.why, $m: o.meta };
  }
  const SERVICE_POOL = ['Cash', 'Accounts receivable', 'Supplies', 'Prepaid insurance', 'Equipment', 'Accounts payable', 'Notes payable', 'Unearned revenue',
    'Common stock', 'Service revenue', 'Salaries expense', 'Rent expense', 'Utilities expense', 'Supplies expense', 'Insurance expense', 'Salaries payable'];

  // ---------- A1-01 the accounting equation and transaction analysis (worksheet) ----------
  const EQ = [
    { d: function (a) { return 'issued common stock to its owners for ' + D(a) + ' in cash'; }, s: [1, 0, 1], w: 'Cash, an asset, increases and Common stock, part of equity, increases' },
    { d: function (a) { return 'bought equipment for ' + D(a) + ' in cash'; }, s: [0, 0, 0], w: 'Equipment increases and Cash decreases by the same amount, so total assets do not change' },
    { d: function (a) { return 'bought supplies on account for ' + D(a); }, s: [1, 1, 0], w: 'Supplies, an asset, and Accounts payable, a liability, both increase' },
    { d: function (a) { return 'performed services for a customer and received ' + D(a) + ' in cash'; }, s: [1, 0, 1], w: 'Cash increases, and the revenue earned increases equity' },
    { d: function (a) { return 'performed services on account for ' + D(a); }, s: [1, 0, 1], w: 'Accounts receivable increases, and the revenue earned increases equity' },
    { d: function (a) { return 'paid ' + D(a) + ' in cash for this month\'s rent'; }, s: [-1, 0, -1], w: 'Cash decreases, and rent expense decreases equity' },
    { d: function (a) { return 'paid ' + D(a) + ' of its accounts payable'; }, s: [-1, -1, 0], w: 'Cash and Accounts payable both decrease' },
    { d: function (a) { return 'collected ' + D(a) + ' from customers on account'; }, s: [0, 0, 0], w: 'Cash increases and Accounts receivable decreases by the same amount, so total assets do not change' },
    { d: function (a) { return 'paid a cash dividend of ' + D(a) + ' to its stockholders'; }, s: [-1, 0, -1], w: 'Cash decreases, and the dividend reduces retained earnings, part of equity' },
    { d: function (a) { return 'borrowed ' + D(a) + ' from a bank, signing a note payable'; }, s: [1, 1, 0], w: 'Cash and Notes payable both increase' },
    { d: function (a) { return 'received ' + D(a) + ' in advance for services it will perform next month'; }, s: [1, 1, 0], w: 'Cash increases, and Unearned revenue, a liability, increases: no revenue is earned until the work is done' },
    { d: function (a) { return 'received a ' + D(a) + ' utility bill for this month, to be paid next month'; }, s: [0, 1, -1], w: 'Accounts payable increases, and utilities expense decreases equity; no cash changes hands yet' },
  ];
  G['A1-01'] = function (r) {
    const co = r.pick(COS), picks = r.shuffle(EQ.map(function (_, i) { return i; })).slice(0, 2);
    const amts = [r.int(4, 90) * 50, r.int(4, 90) * 50];
    const tx = picks.map(function (k, j) { return EQ[k].d(amts[j]); });
    const rows = picks.map(function (k, j) { return ['Transaction ' + (j + 1)].concat(EQ[k].s.map(function (s) { return { v: s * amts[j] }; })); });
    return tb({
      prompt: co + ', a new service corporation, had these two transactions:\n\n1. It ' + tx[0] + '.\n2. It ' + tx[1] + '.\n\nFor each transaction, enter its effect on total assets, total liabilities and total equity: a positive number for an increase, a negative number for a decrease, and 0 for no effect.',
      header: ['Transaction', 'Assets', 'Liabilities', 'Equity'], rows: rows,
      hints: ['For each transaction, name the accounts that change and decide whether each is an asset, a liability or part of equity.',
        'Revenue raises equity; expenses and dividends lower it. Trading one asset for another leaves total assets unchanged.'],
      why: picks.map(function (k, j) {
        const s = EQ[k].s;
        return (j + 1) + '. ' + EQ[k].w + '. Effect: assets ' + signed(s[0] * amts[j]) + ', liabilities ' + signed(s[1] * amts[j]) + ', equity ' + signed(s[2] * amts[j]) + '.';
      }).join('\n') + '\n\nIn every transaction the change in assets equals the change in liabilities plus the change in equity, so the equation stays in balance.',
      meta: { kinds: picks },
    });
  };

  // ---------- A1-02 journal entries for a service business ----------
  G['A1-02'] = function (r) {
    const co = r.pick(COS), a = r.int(6, 120) * 25, kind = r.int(0, 12);
    const K = [
      function () { return { d: 'issued common stock to its owners for ' + D(a) + ' in cash', lines: [['Cash', 'D', a], ['Common stock', 'C', a]], confuse: ['Service revenue', 'Retained earnings'],
        why: 'The owners invested cash. Cash, an asset, increases with a debit; Common stock, part of equity, increases with a credit. Money invested by owners is not revenue.' }; },
      function () { return { d: 'bought office supplies on account for ' + D(a), lines: [['Supplies', 'D', a], ['Accounts payable', 'C', a]], confuse: ['Supplies expense', 'Cash'],
        why: 'Supplies not yet used are an asset, increased with a debit; the promise to pay later is a liability, increased with a credit.' }; },
      function () {
        const T = r.int(10, 60) * 500, down = T * r.pick([0.2, 0.25, 0.3, 0.4]);
        return { d: 'bought equipment costing ' + D(T) + ', paying ' + D(down) + ' in cash and signing a note payable for the rest', lines: [['Equipment', 'D', T], ['Cash', 'C', down], ['Notes payable', 'C', T - down]],
          confuse: ['Accounts payable', 'Depreciation expense'], why: 'Equipment increases by its full cost, ' + D(T) + '. Cash decreases by the ' + D(down) + ' paid, and Notes payable increases by the ' + D(T - down) + ' still owed under a formal note.' };
      },
      function () { return { d: 'performed services on account for ' + D(a), lines: [['Accounts receivable', 'D', a], ['Service revenue', 'C', a]], confuse: ['Unearned revenue', 'Cash'],
        why: 'Revenue is earned when the work is done, even before the customer pays. Accounts receivable, an asset, increases with a debit; Service revenue increases with a credit.' }; },
      function () {
        const S = r.int(10, 80) * 50, c = r.int(2, S / 50 - 2) * 50;
        return { d: 'performed services billed at ' + D(S) + ', collecting ' + D(c) + ' in cash and leaving the rest on account', lines: [['Cash', 'D', c], ['Accounts receivable', 'D', S - c], ['Service revenue', 'C', S]],
          confuse: ['Unearned revenue'], why: 'All ' + D(S) + ' of revenue is earned now. The customer paid ' + D(c) + ' in cash and owes the other ' + D(S - c) + '.' };
      },
      function () { return { d: 'paid employees ' + D(a) + ' in salaries for work done this month', lines: [['Salaries expense', 'D', a], ['Cash', 'C', a]], confuse: ['Salaries payable', 'Prepaid insurance'],
        why: 'Salaries for work already done are an expense, increased with a debit; Cash decreases with a credit. Nothing was owed beforehand, so Salaries payable is not involved.' }; },
      function () { return { d: 'paid ' + D(a) + ' in cash for this month\'s office rent', lines: [['Rent expense', 'D', a], ['Cash', 'C', a]], confuse: ['Prepaid rent', 'Accounts payable'],
        why: 'Rent for the current month is used up this month, so it is an expense, increased with a debit. Cash decreases with a credit.' }; },
      function () { const p = r.int(5, 60) * 120; return { d: 'paid ' + D(p) + ' in cash for a one-year insurance policy that starts today', lines: [['Prepaid insurance', 'D', p], ['Cash', 'C', p]], confuse: ['Insurance expense'],
        why: 'The policy covers future months, so the payment buys an asset, Prepaid insurance. It becomes Insurance expense month by month through adjusting entries.' }; },
      function () { return { d: 'collected ' + D(a) + ' from customers for services billed last month', lines: [['Cash', 'D', a], ['Accounts receivable', 'C', a]], confuse: ['Service revenue', 'Unearned revenue'],
        why: 'The revenue was recorded last month, when the work was done. Collecting it trades one asset for another: Cash increases and Accounts receivable decreases.' }; },
      function () { return { d: 'paid ' + D(a) + ' to a supplier for supplies bought on account last month', lines: [['Accounts payable', 'D', a], ['Cash', 'C', a]], confuse: ['Supplies', 'Supplies expense'],
        why: 'The supplies were recorded when they were bought. Paying the bill decreases the liability, Accounts payable, with a debit, and Cash with a credit.' }; },
      function () { return { d: 'received ' + D(a) + ' in cash from a client for services to be performed next month', lines: [['Cash', 'D', a], ['Unearned revenue', 'C', a]], confuse: ['Service revenue', 'Accounts receivable'],
        why: 'No work has been done yet, so nothing is earned. The company owes the client the service, a liability: Unearned revenue increases with a credit.' }; },
      function () { return { d: 'declared and paid a cash dividend of ' + D(a) + ' to its stockholders on the same day', lines: [['Dividends', 'D', a], ['Cash', 'C', a]], confuse: ['Salaries expense', 'Common stock'], avoid: ['Retained earnings', 'Dividends payable'],
        why: 'A dividend is a distribution of earnings to owners, not an expense. Dividends increases with a debit (it reduces retained earnings when it is closed), and Cash decreases.' }; },
      function () { return { d: 'received a ' + D(a) + ' bill for this month\'s electricity, to be paid next month', lines: [['Utilities expense', 'D', a], ['Accounts payable', 'C', a]], confuse: ['Cash', 'Prepaid insurance'],
        why: 'The electricity was used this month, so the expense belongs to this month even though it is unpaid: Utilities expense increases with a debit and Accounts payable with a credit.' }; },
    ];
    const k = K[kind]();
    return je(r, {
      prompt: co + ', a service corporation, ' + k.d + '. Record the entry.', lines: k.lines, confuse: k.confuse, avoid: k.avoid, pool: SERVICE_POOL,
      hints: ['Ask what the company received and what it gave up, and name the accounts.', 'Assets, expenses and dividends increase with debits; liabilities, equity and revenue increase with credits. Debits must equal credits.'],
      why: k.why, meta: { kind: kind },
    });
  };

  // ---------- A1-03 posting and account balances (worksheet) ----------
  G['A1-03'] = function (r) {
    const co = r.pick(COS);
    const B = [r.int(20, 80) * 100, r.int(10, 40) * 100, r.int(5, 30) * 100];   // Cash, Accounts receivable, Accounts payable
    const x = function () { return r.int(2, 40) * 50; };
    const T = [
      function (v) { return { d: 'performed services on account, ' + D(v), e: [0, v, 0] }; },
      function (v) { return { d: 'collected ' + D(v) + ' from customers on account', e: [v, -v, 0] }; },
      function (v) { return { d: 'paid ' + D(v) + ' to suppliers on account', e: [-v, 0, -v] }; },
      function (v) { return { d: 'bought supplies on account, ' + D(v), e: [0, 0, v] }; },
      function (v) { return { d: 'paid salaries of ' + D(v), e: [-v, 0, 0] }; },
      function (v) { return { d: 'performed services for cash, ' + D(v), e: [v, 0, 0] }; },
      function (v) { return { d: 'borrowed ' + D(v) + ' from a bank on a note payable', e: [v, 0, 0] }; },
    ];
    const picks = r.shuffle(T.map(function (_, i) { return i; })).slice(0, 5);
    if (picks.indexOf(1) < 0 && picks.indexOf(2) < 0) again();
    const tx = picks.map(function (k) { return T[k](x()); });
    const end = [0, 1, 2].map(function (j) { return B[j] + sum(tx.map(function (t) { return t.e[j]; })); });
    if (end.some(function (v) { return v <= 0; })) again();
    const names = ['Cash', 'Accounts receivable', 'Accounts payable'];
    const trace = function (j) {
      const parts = tx.filter(function (t) { return t.e[j] !== 0; });
      return names[j] + ': ' + D(B[j]) + parts.map(function (t) { return (t.e[j] > 0 ? ' + ' : ' − ') + D(Math.abs(t.e[j])); }).join('') + ' = ' + D(end[j]) + (j === 2 ? ' (credit)' : ' (debit)') + '.';
    };
    return tb({
      prompt: co + ' began the month with these balances: Cash ' + D(B[0]) + ' (debit), Accounts receivable ' + D(B[1]) + ' (debit) and Accounts payable ' + D(B[2]) + ' (credit). During the month it:\n\n' +
        tx.map(function (t, i) { return (i + 1) + '. ' + t.d.charAt(0).toUpperCase() + t.d.slice(1) + '.'; }).join('\n') +
        '\n\nPost the month\'s entries to these three accounts and enter each ending balance.',
      header: ['Account', 'Ending balance'], rows: names.map(function (n, j) { return [n, { v: end[j] }]; }),
      hints: ['Write the journal entry for each transaction first, then post only the parts that touch Cash, Accounts receivable or Accounts payable.',
        'Debits increase Cash and Accounts receivable; credits increase Accounts payable. Start from each beginning balance.'],
      why: [0, 1, 2].map(trace).join('\n') + '\n\nTransactions that touch none of these accounts on one side (such as revenue or salaries) still change the account on the other side.',
      meta: { picks: picks },
    });
  };

  // ---------- A1-04 adjusting entries ----------
  G['A1-04'] = function (r) {
    const co = r.pick(COS), kind = r.int(0, 7);
    const POOL = ['Cash', 'Accounts receivable', 'Supplies', 'Supplies expense', 'Prepaid insurance', 'Insurance expense', 'Unearned revenue', 'Service revenue',
      'Salaries payable', 'Salaries expense', 'Depreciation expense', 'Accumulated depreciation—Equipment', 'Equipment', 'Interest payable', 'Interest expense'];
    let k;
    if (kind === 0) {
      const P = 12 * r.int(5, 60) * 10, m0 = r.int(1, 10), n = 12 - m0, amt = P / 12 * n;
      k = { d: 'On ' + MONTHS[m0] + ' 1 the company paid ' + D(P) + ' for a one-year insurance policy starting that day and debited Prepaid insurance. No adjustment has been made since. Record the adjusting entry on December 31.',
        lines: [['Insurance expense', 'D', amt], ['Prepaid insurance', 'C', amt]], confuse: ['Cash', 'Insurance payable'],
        why: 'The policy costs ' + D(P) + ' ÷ 12 = ' + D(P / 12) + ' a month, and ' + n + ' months (' + MONTHS[m0] + ' through December) have expired: ' + D(P / 12) + ' × ' + n + ' = ' + D(amt) + '. Move that amount from the asset to expense.' };
    } else if (kind === 1) {
      const S = r.int(20, 90) * 20, C = r.int(2, S / 20 - 3) * 20;
      k = { d: 'The Supplies account shows a balance of ' + D(S) + ' at month end, but a count finds only ' + D(C) + ' of supplies on hand. Record the adjusting entry.',
        lines: [['Supplies expense', 'D', S - C], ['Supplies', 'C', S - C]], confuse: ['Cash', 'Accounts payable'],
        why: 'Supplies used = balance − supplies on hand = ' + D(S) + ' − ' + D(C) + ' = ' + D(S - C) + '. Move that amount from the asset to expense, leaving ' + D(C) + ' in Supplies.' };
    } else if (kind === 2) {
      const N = r.pick([3, 4, 6, 12]), per = r.int(10, 80) * 10, U = N * per, n = r.int(1, N - 1), m0 = 12 - n;
      k = { d: 'On ' + MONTHS[m0] + ' 1 a client paid ' + D(U) + ' in advance for ' + N + ' months of service starting that day, and the company credited Unearned revenue. Record the adjusting entry on December 31.',
        lines: [['Unearned revenue', 'D', per * n], ['Service revenue', 'C', per * n]], confuse: ['Cash', 'Accounts receivable'],
        why: 'The service is worth ' + D(U) + ' ÷ ' + N + ' = ' + D(per) + ' a month, and ' + n + ' month' + (n > 1 ? 's have' : ' has') + ' been provided by December 31: ' + D(per * n) + ' is now earned. The liability decreases and revenue increases.' };
    } else if (kind === 3) {
      const w = r.int(4, 30) * 50, days = r.int(1, 4), day = ['Monday', 'Tuesday', 'Wednesday', 'Thursday'][days - 1];
      k = { d: 'Employees earn a total of ' + D(w) + ' a day, work Monday through Friday and are paid every Friday for that week. The month ends on a ' + day + '. Record the adjusting entry for wages earned but not yet paid.',
        lines: [['Salaries expense', 'D', w * days], ['Salaries payable', 'C', w * days]], confuse: ['Cash', 'Prepaid insurance'],
        why: 'From Monday through ' + day + ', employees worked ' + days + ' day' + (days > 1 ? 's' : '') + ' that will be paid next Friday: ' + D(w) + ' × ' + days + ' = ' + D(w * days) + '. The expense belongs to this month, and the company owes it.' };
    } else if (kind === 4) {
      const a = r.int(8, 120) * 25;
      k = { d: 'The company finished ' + D(a) + ' of work for a client on the last day of the month. It will send the bill next month. Record the adjusting entry.',
        lines: [['Accounts receivable', 'D', a], ['Service revenue', 'C', a]], confuse: ['Cash', 'Unearned revenue'],
        why: 'Revenue is earned when the work is done, not when the bill is sent. The client owes the company ' + D(a) + ', an asset.' };
    } else if (kind === 5) {
      const N = r.pick([3, 4, 5, 8, 10]), per = r.int(2, 40) * 10, S = r.int(0, 20) * 500, C = S + N * 12 * per;
      k = { d: 'Equipment that cost ' + D(C) + ' has an estimated useful life of ' + N + ' years and a salvage value of ' + D(S) + '. The company uses the straight-line method. Record the depreciation for one month.',
        lines: [['Depreciation expense', 'D', per], ['Accumulated depreciation—Equipment', 'C', per]], confuse: ['Equipment', 'Cash'],
        why: 'Straight-line depreciation is (cost − salvage) ÷ life: (' + D(C) + ' − ' + D(S) + ') ÷ ' + N + ' = ' + D(per * 12) + ' a year, or ' + D(per) + ' a month. Credit the contra-asset, not Equipment itself, so the cost stays on the books.' };
    } else if (kind === 6) {
      const N = r.pick([4, 5, 8, 10]), per = r.int(5, 90) * 100, S = r.int(0, 10) * 1000, C = S + N * per;
      k = { d: 'A delivery van that cost ' + D(C) + ' has an estimated useful life of ' + N + ' years and a salvage value of ' + D(S) + '. The company uses the straight-line method. Record a full year\'s depreciation at year end.',
        lines: [['Depreciation expense', 'D', per], ['Accumulated depreciation—Equipment', 'C', per]], confuse: ['Equipment', 'Cash'],
        why: 'Straight-line depreciation is (cost − salvage) ÷ life: (' + D(C) + ' − ' + D(S) + ') ÷ ' + N + ' = ' + D(per) + ' a year. The van is recorded in the Equipment account, so its depreciation is credited to the contra-asset, not to Equipment.' };
    } else {
      const P = r.int(5, 40) * 1000, rate = r.pick([6, 8, 9, 12]), m = r.int(1, 5), amt = c2(P * rate / 100 * m / 12), m0 = 12 - m;
      k = { d: 'On ' + MONTHS[m0] + ' 1 the company borrowed ' + D(P) + ' on a one-year, ' + rate + '% note payable, with all interest due at maturity. Record the adjusting entry on December 31.',
        lines: [['Interest expense', 'D', amt], ['Interest payable', 'C', amt]], confuse: ['Cash', 'Notes payable'],
        why: 'Interest = principal × annual rate × fraction of a year: ' + D(P) + ' × ' + rate + '% × ' + m + '/12 = ' + D(amt) + '. It has been incurred but not paid, so it is an expense and a liability.' };
    }
    return je(r, {
      prompt: co + ' prepares monthly financial statements. ' + k.d, lines: k.lines, confuse: k.confuse, pool: POOL,
      hints: ['Ask what has been used up, earned or incurred by the end of the period that the accounts do not show yet.',
        'An adjusting entry changes one balance-sheet account and one income-statement account, and it never involves Cash.'],
      why: k.why, meta: { kind: kind },
    });
  };

  // ---------- A1-05 closing entries ----------
  G['A1-05'] = function (r) {
    const co = r.pick(COS), kind = r.int(0, 3);
    const R = r.int(200, 600) * 100, ir = r.pick([0, r.int(2, 20) * 25]);
    const EXP = r.shuffle(['Salaries expense', 'Rent expense', 'Utilities expense', 'Depreciation expense', 'Supplies expense', 'Insurance expense']).slice(0, r.int(3, 4));
    const ex = EXP.map(function () { return r.int(20, 200) * 50; });
    const dv = r.int(5, 40) * 100;
    const rev = R + ir, exp = sum(ex), ni = rev - exp;
    if (ni === 0) again();
    const tb0 = [['Service revenue', R]].concat(ir ? [['Interest revenue', ir]] : []).concat(EXP.map(function (e, i) { return [e, ex[i]]; })).concat([['Dividends', dv]]);
    const list = tb0.map(function (x) { return x[0] + ' ' + D(x[1]); }).join('; ');
    const OTHER = ['Cash', 'Accounts receivable', 'Common stock', 'Accumulated depreciation—Equipment', 'Salaries payable', 'Unearned revenue', 'Prepaid insurance'];
    let k;
    if (kind === 0) {
      k = { which: 'the first closing entry, which closes the revenue accounts', lines: [['Service revenue', 'D', R]].concat(ir ? [['Interest revenue', 'D', ir]] : []).concat([['Income summary', 'C', rev]]),
        confuse: [EXP[0], 'Retained earnings'], why: 'Revenue accounts have credit balances, so each is debited for its balance to bring it to zero, and Income summary is credited for the total, ' + D(rev) + '.' };
    } else if (kind === 1) {
      k = { which: 'the second closing entry, which closes the expense accounts', lines: [['Income summary', 'D', exp]].concat(EXP.map(function (e, i) { return [e, 'C', ex[i]]; })),
        confuse: ['Service revenue', 'Retained earnings', 'Dividends'], why: 'Expense accounts have debit balances, so each is credited for its balance, and Income summary is debited for the total, ' + EXP.map(function (_, i) { return money(ex[i]); }).join(' + ') + ' = ' + D(exp) + '.' };
    } else if (kind === 2) {
      k = { which: 'the third closing entry, which closes Income summary',
        lines: ni > 0 ? [['Income summary', 'D', ni], ['Retained earnings', 'C', ni]] : [['Retained earnings', 'D', -ni], ['Income summary', 'C', -ni]],
        confuse: ['Dividends', 'Common stock', 'Service revenue'],
        why: 'After the first two entries, Income summary holds revenues of ' + D(rev) + ' less expenses of ' + D(exp) + ': ' + (ni > 0 ? 'net income of ' + D(ni) + ', a credit balance. Debit Income summary and credit Retained earnings.' : 'a net loss of ' + D(-ni) + ', a debit balance. Credit Income summary and debit Retained earnings, which decreases.') };
    } else {
      k = { which: 'the fourth closing entry, which closes the Dividends account', lines: [['Retained earnings', 'D', dv], ['Dividends', 'C', dv]],
        confuse: ['Income summary', 'Cash', 'Common stock'], why: 'Dividends are not an expense and do not pass through Income summary. The Dividends account, with its debit balance of ' + D(dv) + ', is closed directly to Retained earnings.' };
    }
    return je(r, {
      prompt: poss(co) + ' adjusted trial balance at December 31 shows these temporary accounts: ' + list + '. The company closes its books through an Income summary account in the usual order: revenues, expenses, Income summary, then Dividends. Record ' + k.which + '.',
      lines: k.lines, confuse: k.confuse, pool: OTHER,
      hints: ['A closing entry brings a temporary account to zero by recording the opposite of its balance.', 'Revenues and expenses close to Income summary; Income summary and Dividends close to Retained earnings.'],
      why: k.why, meta: { kind: kind, ni: ni },
    });
  };

  // ---------- A1-06 merchandising operations (perpetual system) ----------
  G['A1-06'] = function (r) {
    const st = r.pick(STORES), kind = r.int(0, 8);
    const POOL = ['Cash', 'Accounts receivable', 'Merchandise inventory', 'Accounts payable', 'Sales revenue', 'Cost of goods sold', 'Sales returns and allowances',
      'Sales discounts', 'Delivery expense', 'Purchases', 'Purchase discounts', 'Purchase returns and allowances', 'Freight-in', 'Supplies'];
    const PERIODIC = ['Purchases', 'Purchase discounts', 'Purchase returns and allowances', 'Freight-in'];
    const g = r.int(10, 160) * 50, cost = c2(g * r.pick([0.5, 0.55, 0.6, 0.65, 0.7]));
    const d1 = r.int(2, 9), sup = r.pick(['a wholesaler', 'a supplier', 'a manufacturer']);
    let k;
    if (kind === 0) {
      k = { d: 'On May ' + d1 + ' the store bought merchandise from ' + sup + ' for ' + D(g) + ' on account, terms 2/10, n/30.', lines: [['Merchandise inventory', 'D', g], ['Accounts payable', 'C', g]], confuse: ['Purchases', 'Cost of goods sold'],
        why: 'In a perpetual system, purchases go straight into Merchandise inventory at the invoice price; under the gross method the discount is recorded only if it is taken.' };
    } else if (kind === 1) {
      const dsc = c2(g * 0.02);
      k = { d: 'On May ' + d1 + ' the store bought merchandise for ' + D(g) + ' on account, terms 2/10, n/30. On May ' + (d1 + r.int(4, 10)) + ' it paid the invoice in full.', lines: [['Accounts payable', 'D', g], ['Merchandise inventory', 'C', dsc], ['Cash', 'C', g - dsc]],
        confuse: ['Purchase discounts', 'Sales discounts'], why: 'The payment is within the 10-day discount period, so the store pays 98%: ' + D(g) + ' × 0.98 = ' + D(g - dsc) + '. The whole liability is removed, and in a perpetual system the ' + D(dsc) + ' discount reduces the cost of the inventory.' };
    } else if (kind === 2) {
      k = { d: 'On May ' + d1 + ' the store bought merchandise for ' + D(g) + ' on account, terms 2/10, n/30. It paid the invoice in full on June ' + (d1 + r.int(5, 15)) + '.', lines: [['Accounts payable', 'D', g], ['Cash', 'C', g]],
        confuse: ['Merchandise inventory', 'Purchase discounts'], why: 'The payment is after the 10-day discount period, so the store pays the full ' + D(g) + ' and no discount is recorded.' };
    } else if (kind === 3) {
      const x = r.int(2, 20) * 25;
      k = { d: 'The store returned damaged merchandise that cost ' + D(x) + ' to ' + sup + ' and received credit against its account.', lines: [['Accounts payable', 'D', x], ['Merchandise inventory', 'C', x]],
        confuse: ['Purchase returns and allowances', 'Sales returns and allowances'], why: 'The store owes less, and it no longer has the goods. In a perpetual system the return reduces Merchandise inventory directly.' };
    } else if (kind === 4) {
      const f = r.int(3, 30) * 10;
      k = { d: 'The store paid a trucking company ' + D(f) + ' in cash to deliver merchandise it bought FOB shipping point.', lines: [['Merchandise inventory', 'D', f], ['Cash', 'C', f]],
        confuse: ['Freight-in', 'Delivery expense'], why: 'Under FOB shipping point the buyer owns the goods in transit and pays the freight. The cost of getting goods ready for sale is part of their cost, so it is added to Merchandise inventory.' };
    } else if (kind === 5) {
      k = { d: 'The store sold merchandise for ' + D(g) + ' on account. The merchandise cost the store ' + D(cost) + '. Record the sale and its cost in one compound entry.',
        lines: [['Accounts receivable', 'D', g], ['Cost of goods sold', 'D', cost], ['Sales revenue', 'C', g], ['Merchandise inventory', 'C', cost]], confuse: ['Purchases', 'Sales discounts'],
        why: 'A perpetual system records two things at every sale: the revenue at the selling price (' + D(g) + ') and the cost of the goods that left (' + D(cost) + '), which moves from Merchandise inventory to Cost of goods sold.' };
    } else if (kind === 6) {
      const p = r.int(2, 20) * 50, q = c2(p * 0.6);
      k = { d: 'A customer returned merchandise it had bought on account for ' + D(p) + '. The goods, which had cost the store ' + D(q) + ', were put back into stock. Record the return in one compound entry.',
        lines: [['Sales returns and allowances', 'D', p], ['Merchandise inventory', 'D', q], ['Accounts receivable', 'C', p], ['Cost of goods sold', 'C', q]], confuse: ['Sales revenue', 'Purchase returns and allowances'],
        why: 'The sale is partly undone. The selling price goes to the contra-revenue account Sales returns and allowances, and the customer owes ' + D(p) + ' less. The goods return to inventory at their cost of ' + D(q) + ', which comes back out of Cost of goods sold.' };
    } else if (kind === 7) {
      const f = r.int(3, 30) * 10;
      k = { d: 'The store paid ' + D(f) + ' in cash to ship merchandise to a customer, terms FOB destination.', lines: [['Delivery expense', 'D', f], ['Cash', 'C', f]], confuse: ['Merchandise inventory', 'Freight-in'],
        why: 'Under FOB destination the seller owns the goods until they arrive and pays the shipping. Freight on goods going out to customers is a selling expense, not part of inventory cost.' };
    } else {
      const dsc = c2(g * 0.02);
      k = { d: 'On May ' + d1 + ' the store sold merchandise for ' + D(g) + ' on account, terms 2/10, n/30. On May ' + (d1 + r.int(3, 10)) + ' it received the customer\'s payment in full. Record the collection.',
        lines: [['Cash', 'D', g - dsc], ['Sales discounts', 'D', dsc], ['Accounts receivable', 'C', g]], confuse: ['Purchase discounts', 'Sales revenue'],
        why: 'The customer paid within the discount period and took the 2% discount: ' + D(g) + ' × 0.98 = ' + D(g - dsc) + '. The whole receivable is removed, and the ' + D(dsc) + ' discount goes to the contra-revenue account Sales discounts.' };
    }
    return je(r, {
      prompt: st + ' uses a perpetual inventory system and records purchases at their gross amount. ' + k.d + (/Record/.test(k.d) ? '' : ' Record the entry.'),
      lines: k.lines, confuse: k.confuse, pool: POOL.filter(function (a) { return PERIODIC.indexOf(a) < 0 || k.confuse.indexOf(a) >= 0; }),
      hints: ['Decide whether the store is the buyer or the seller here, and who owns the goods.', 'In a perpetual system, anything that changes the cost of merchandise on hand goes through Merchandise inventory; Purchases and its related accounts belong to the periodic system.'],
      why: k.why, meta: { kind: kind },
    });
  };

  // ---------- A1-07 payroll ----------
  G['A1-07'] = function (r) {
    const co = r.pick(COS), kind = r.int(0, 1), n = r.int(3, 9);
    const gross = r.int(4, 30) * 500, ss = c2(gross * 0.062), med = c2(gross * 0.0145);   // multiples of $500 keep the taxes to whole cents
    const POOL = ['Cash', 'Salaries expense', 'Payroll tax expense', 'Salaries payable', 'Social Security taxes payable', 'Medicare taxes payable', 'Federal income taxes payable',
      'State income taxes payable', 'Federal unemployment taxes payable', 'State unemployment taxes payable', 'Health insurance premiums payable', 'Prepaid insurance'];
    if (kind === 0) {
      const fit = Math.round(gross * r.pick([0.08, 0.1, 0.12, 0.14])), sit = r.pick([0, Math.round(gross * r.pick([0.03, 0.04, 0.05]))]), hi = r.pick([0, n * r.int(2, 8) * 10]);
      const net = c2(gross - ss - med - fit - sit - hi);
      const lines = [['Salaries expense', 'D', gross], ['Social Security taxes payable', 'C', ss], ['Medicare taxes payable', 'C', med], ['Federal income taxes payable', 'C', fit]]
        .concat(sit ? [['State income taxes payable', 'C', sit]] : []).concat(hi ? [['Health insurance premiums payable', 'C', hi]] : []).concat([['Salaries payable', 'C', net]]);
      return je(r, {
        prompt: poss(co) + ' ' + n + ' employees earned gross pay of ' + D(gross) + ' this period. The company withheld Social Security tax (6.2%), Medicare tax (1.45%), ' + D(fit) + ' of federal income tax' +
          (sit ? ', ' + D(sit) + ' of state income tax' : '') + (hi ? ' and ' + D(hi) + ' for the employees\' share of health insurance premiums' : '') +
          '. No employee has reached the Social Security wage base. Record the payroll, with the net pay owed to employees credited to Salaries payable.',
        lines: lines, confuse: ['Payroll tax expense', 'Cash'], avoid: ['Federal unemployment taxes payable', 'State unemployment taxes payable'].concat(sit ? [] : ['State income taxes payable']).concat(hi ? [] : ['Health insurance premiums payable']), pool: POOL,
        hints: ['The expense is the full gross pay. Everything withheld is owed to someone else, so each withholding is a liability.', 'Net pay = gross pay − all withholdings; it is what the employees will receive.'],
        why: 'Social Security: $' + money(gross) + ' \\times 0.062 = ' + money(ss) + '$. Medicare: $' + money(gross) + ' \\times 0.0145 = ' + money(med) + '$. Net pay: ' + D(gross) + ' − ' + [ss, med, fit].concat(sit ? [sit] : []).concat(hi ? [hi] : []).map(D).join(' − ') + ' = ' + D(net) + '. The employer records the full gross pay as expense, a liability for each amount withheld, and the net pay it owes the employees.',
        meta: { kind: kind },
      });
    }
    const u = r.int(0, 4) === 0 ? gross : r.int(2, Math.floor(gross / 1000)) * 1000, srate = r.pick([1.5, 2.1, 2.7, 3.4, 4.0]);
    if (u > gross) again();
    const futa = c2(u * 0.006), suta = c2(u * srate / 100), tot = c2(ss + med + futa + suta);
    return je(r, {
      prompt: poss(co) + ' employees earned gross pay of ' + D(gross) + ' this period, none of it above the Social Security wage base. Of that pay, ' + D(u) + ' is still subject to unemployment taxes' + (u < gross ? ' (the rest went to employees who have already earned more than the yearly limit for those taxes)' : '') +
        '. The employer pays Social Security tax of 6.2%, Medicare tax of 1.45%, federal unemployment tax at a net rate of 0.6% and state unemployment tax at ' + srate.toFixed(1) + '%. Record the employer\'s payroll taxes.',
      lines: [['Payroll tax expense', 'D', tot], ['Social Security taxes payable', 'C', ss], ['Medicare taxes payable', 'C', med], ['Federal unemployment taxes payable', 'C', futa], ['State unemployment taxes payable', 'C', suta]],
      confuse: ['Salaries expense', 'Federal income taxes payable'], avoid: [], pool: POOL,
      hints: ['The employer matches the employees\' Social Security and Medicare taxes and also pays unemployment taxes; it withholds nothing here.', 'Unemployment taxes apply only to the ' + D(u) + ' still subject to them.'],
      why: 'Social Security: $' + money(gross) + ' \\times 0.062 = ' + money(ss) + '$. Medicare: $' + money(gross) + ' \\times 0.0145 = ' + money(med) + '$. Federal unemployment: $' + money(u) + ' \\times 0.006 = ' + money(futa) + '$. State unemployment: $' + money(u) + ' \\times ' + (srate / 100).toFixed(3) + ' = ' + money(suta) + '$. Payroll tax expense is the total, ' + D(tot) + '.',
      meta: { kind: kind },
    });
  };

  // ---------- A1-08 receivables, bad debts and notes receivable ----------
  G['A1-08'] = function (r) {
    const co = r.pick(COS), kind = r.int(0, 6), who = r.pick(PEOPLE);
    const POOL = ['Cash', 'Accounts receivable', 'Allowance for doubtful accounts', 'Bad debt expense', 'Notes receivable', 'Interest receivable', 'Interest revenue',
      'Service revenue', 'Notes payable', 'Interest expense'];
    let k;
    if (kind === 0) {
      const x = r.int(4, 60) * 25;
      k = { d: 'The company uses the allowance method. It decided that the ' + D(x) + ' owed by a customer, ' + who + ', will never be collected and wrote off the account.', lines: [['Allowance for doubtful accounts', 'D', x], ['Accounts receivable', 'C', x]],
        confuse: ['Bad debt expense', 'Cash'], why: 'Under the allowance method the expense was recorded earlier, when the allowance was estimated. Writing off the account uses up part of the allowance and removes the receivable; it does not touch Bad debt expense.' };
    } else if (kind === 1) {
      const x = r.int(4, 60) * 25;
      k = { d: 'The company uses the allowance method. A customer, ' + who + ', whose ' + D(x) + ' account was written off last year, unexpectedly paid in full. Record the entry that reinstates the account (a second entry will record the cash collected).', lines: [['Accounts receivable', 'D', x], ['Allowance for doubtful accounts', 'C', x]],
        confuse: ['Bad debt expense', 'Cash'], why: 'Reinstating the account reverses the write-off: the receivable comes back and so does the allowance. The second entry then debits Cash and credits Accounts receivable.' };
    } else if (kind === 2) {
      const CS = r.int(100, 900) * 1000, rate = r.pick([0.5, 1, 1.5, 2]), bd = c2(CS * rate / 100), bal = r.int(2, 30) * 100;
      k = { d: 'Credit sales for the year were ' + D(CS) + '. The company estimates bad debts at ' + rate + '% of credit sales. Before adjustment, Allowance for doubtful accounts has a credit balance of ' + D(bal) + '. Record the year-end adjusting entry.', lines: [['Bad debt expense', 'D', bd], ['Allowance for doubtful accounts', 'C', bd]],
        confuse: ['Accounts receivable', 'Cash'], why: 'The percentage-of-sales method estimates the expense directly: ' + D(CS) + ' × ' + rate + '% = ' + D(bd) + '. The existing balance in the allowance does not change the amount under this method.' };
    } else if (kind === 3) {
      const b = [r.int(100, 600) * 100, r.int(20, 200) * 100, r.int(10, 80) * 100, r.int(2, 30) * 100], pc = [1, 5, 15, 40];
      const est = b.map(function (x, i) { return c2(x * pc[i] / 100); }), T = sum(est);
      const debit = r.int(0, 2) === 0, bal = r.int(1, Math.max(1, Math.floor(T / 200))) * 100;
      const adj = debit ? T + bal : T - bal;
      if (adj <= 0) again();
      k = { d: 'An aging of receivables at year end shows: current ' + D(b[0]) + ' (1% expected uncollectible), 1–30 days past due ' + D(b[1]) + ' (5%), 31–60 days ' + D(b[2]) + ' (15%) and over 60 days ' + D(b[3]) + ' (40%). Before adjustment, Allowance for doubtful accounts has a ' + (debit ? 'debit' : 'credit') + ' balance of ' + D(bal) + '. Record the year-end adjusting entry.',
        lines: [['Bad debt expense', 'D', adj], ['Allowance for doubtful accounts', 'C', adj]], confuse: ['Accounts receivable', 'Cash'],
        why: 'The aging gives the balance the allowance should have: ' + est.map(money).join(' + ') + ' = ' + D(T) + '. ' + (debit ? 'The allowance has a ' + D(bal) + ' debit balance, so the adjustment must cover it too: ' + D(T) + ' + ' + D(bal) + ' = ' + D(adj) + '.' : 'It already has a ' + D(bal) + ' credit balance, so the adjustment is ' + D(T) + ' − ' + D(bal) + ' = ' + D(adj) + '.') };
    } else if (kind === 4) {
      const P = r.int(2, 30) * 500, m = r.pick([3, 4, 6, 9]);
      k = { d: 'A customer, ' + who + ', who could not pay a ' + D(P) + ' account on time signed a ' + m + '-month, ' + r.pick([6, 8, 9, 10, 12]) + '% note for the amount owed. Record the exchange of the account for the note.', lines: [['Notes receivable', 'D', P], ['Accounts receivable', 'C', P]],
        confuse: ['Interest revenue', 'Cash'], why: 'One receivable replaces another: the formal note, which earns interest, replaces the account. No interest is earned yet, and no cash changes hands.' };
    } else if (kind === 5) {
      const P = r.int(2, 30) * 1000, rate = r.pick([6, 8, 9, 10, 12]), m = r.pick([3, 4, 6, 9]), i = c2(P * rate / 100 * m / 12);
      k = { d: 'The company collected a ' + D(P) + ', ' + m + '-month, ' + rate + '% note receivable at maturity, with interest. No interest had been accrued on the note.', lines: [['Cash', 'D', P + i], ['Notes receivable', 'C', P], ['Interest revenue', 'C', i]],
        confuse: ['Interest receivable', 'Accounts receivable'], why: 'Interest = ' + D(P) + ' × ' + rate + '% × ' + m + '/12 = ' + D(i) + '. The company collects the principal plus the interest, ' + D(P + i) + ', and all the interest is earned now because none was accrued earlier.' };
    } else {
      const P = r.int(2, 30) * 1000, rate = r.pick([6, 8, 9, 10, 12]), e = r.int(1, 5), i = c2(P * rate / 100 * e / 12);
      k = { d: 'The company accepted a ' + D(P) + ', one-year, ' + rate + '% note from a customer on ' + MONTHS[12 - e] + ' 1, with interest due at maturity. Record the adjusting entry on December 31.', lines: [['Interest receivable', 'D', i], ['Interest revenue', 'C', i]],
        confuse: ['Notes receivable', 'Cash'], why: 'Interest earned so far = ' + D(P) + ' × ' + rate + '% × ' + e + '/12 = ' + D(i) + '. It is earned but not yet received, so it is revenue and a receivable.' };
    }
    return je(r, {
      prompt: lead(co, k.d) + recordIt(k.d), lines: k.lines, confuse: k.confuse, pool: POOL,
      hints: ['Name what the company now has (or no longer has) and what it earned or lost.', 'Under the allowance method, Bad debt expense is recorded only when the allowance is estimated, never when an account is written off.'],
      why: k.why, meta: { kind: kind },
    });
  };

  // ---------- A1-09 plant assets ----------
  G['A1-09'] = function (r) {
    const co = r.pick(COS), kind = r.int(0, 4);
    const POOL = ['Cash', 'Equipment', 'Accumulated depreciation—Equipment', 'Depreciation expense', 'Gain on disposal of equipment', 'Loss on disposal of equipment',
      'Repairs expense', 'Notes payable', 'Land', 'Supplies expense'];
    let k;
    if (kind === 0) {
      const P = r.int(20, 160) * 250, F = r.int(4, 40) * 25, I = r.int(4, 60) * 25, dmg = r.pick([0, r.int(2, 20) * 25]);
      const C = P + F + I;
      k = { d: 'The company bought a machine for ' + D(P) + ' in cash. It also paid ' + D(F) + ' in freight to get the machine delivered and ' + D(I) + ' to install it' + (dmg ? ', and ' + D(dmg) + ' to repair damage that its own employees caused while unloading the machine' : '') + '. Record all of these payments in one entry.',
        lines: [['Equipment', 'D', C]].concat(dmg ? [['Repairs expense', 'D', dmg]] : []).concat([['Cash', 'C', C + dmg]]), confuse: ['Depreciation expense', 'Supplies expense'],
        why: 'The cost of a plant asset includes every normal, necessary cost of getting it ready for use: ' + D(P) + ' + ' + D(F) + ' + ' + D(I) + ' = ' + D(C) + '.' + (dmg ? ' The ' + D(dmg) + ' repair was not a necessary cost, because careless handling caused it, so it is an expense of the period.' : '') };
    } else if (kind === 1) {
      const N = r.pick([4, 5, 8, 10]), per = r.int(5, 90) * 100, S = r.int(0, 10) * 1000, C = S + N * per;
      k = { d: 'Equipment that cost ' + D(C) + ' has an estimated useful life of ' + N + ' years and a salvage value of ' + D(S) + '. Using the straight-line method, record the depreciation for one full year.',
        lines: [['Depreciation expense', 'D', per], ['Accumulated depreciation—Equipment', 'C', per]], confuse: ['Equipment', 'Cash'],
        why: 'Straight-line: (cost − salvage) ÷ life = (' + D(C) + ' − ' + D(S) + ') ÷ ' + N + ' = ' + D(per) + ' a year.' };
    } else if (kind === 2) {
      const N = r.pick([4, 5, 8, 10]), C = r.int(10, 200) * 500, rate = 2 / N, pct = Math.round(200 / N), y1 = c2(C * rate), y2 = c2((C - y1) * rate), S = r.int(0, 4) * 500;
      if (C - y1 - y2 < S) again();
      if (!Number.isInteger(y1) || !Number.isInteger(y2)) again();
      k = { d: 'Equipment that cost ' + D(C) + ' has an estimated useful life of ' + N + ' years and a salvage value of ' + D(S) + '. The company uses the double-declining-balance method. Record the depreciation for the second year.',
        lines: [['Depreciation expense', 'D', y2], ['Accumulated depreciation—Equipment', 'C', y2]], confuse: ['Equipment', 'Cash'],
        why: 'The double-declining rate is 2 ÷ ' + N + ' = ' + pct + '% of the book value at the start of each year, ignoring salvage except as a floor. Year 1: ' + D(C) + ' × ' + pct + '% = ' + D(y1) + '. Year 2: (' + D(C) + ' − ' + D(y1) + ') × ' + pct + '% = ' + D(y2) + '. Book value stays above the ' + D(S) + ' salvage value.' };
    } else if (kind === 3) {
      const units = r.int(5, 50) * 1000, perU = r.pick([0.1, 0.2, 0.25, 0.4, 0.5, 1, 2]), S = r.int(0, 10) * 500, C = c2(S + units * perU), used = r.int(1, 9) * units / 10, dep = c2(used * perU);
      k = { d: 'A machine that cost ' + D(C) + ' has an estimated salvage value of ' + D(S) + ' and is expected to produce ' + units.toLocaleString('en-US') + ' units over its life. This year it produced ' + used.toLocaleString('en-US') + ' units. Using the units-of-production method, record this year\'s depreciation.',
        lines: [['Depreciation expense', 'D', dep], ['Accumulated depreciation—Equipment', 'C', dep]], confuse: ['Equipment', 'Cash'],
        why: 'Depreciation per unit = (' + D(C) + ' − ' + D(S) + ') ÷ ' + units.toLocaleString('en-US') + ' = ' + D(perU) + '. This year: ' + used.toLocaleString('en-US') + ' × ' + D(perU) + ' = ' + D(dep) + '.' };
    } else {
      const C = r.int(20, 200) * 500, AD = r.int(2, Math.floor(C / 500) - 2) * 500, BV = C - AD, SP = r.int(0, Math.floor(C / 250)) * 250;
      if (SP === BV || SP === 0) again();
      const gain = SP > BV;
      k = { d: 'The company sold equipment for ' + D(SP) + ' in cash. The equipment cost ' + D(C) + ', and its accumulated depreciation, updated to the date of sale, is ' + D(AD) + '.',
        lines: [['Cash', 'D', SP], ['Accumulated depreciation—Equipment', 'D', AD], ['Equipment', 'C', C]].concat(gain ? [['Gain on disposal of equipment', 'C', SP - BV]] : [['Loss on disposal of equipment', 'D', BV - SP]]),
        confuse: [gain ? 'Loss on disposal of equipment' : 'Gain on disposal of equipment', 'Depreciation expense'],
        why: 'Book value = ' + D(C) + ' − ' + D(AD) + ' = ' + D(BV) + '. The cash received is ' + (gain ? 'more' : 'less') + ' than book value, so there is a ' + (gain ? 'gain' : 'loss') + ' of ' + D(Math.abs(SP - BV)) + '. Remove both the cost and the accumulated depreciation from the books.' };
    }
    return je(r, {
      prompt: lead(co, k.d) + recordIt(k.d), lines: k.lines, confuse: k.confuse, pool: POOL,
      hints: ['Cost includes every normal cost of getting the asset ready to use; depreciation spreads that cost, less salvage, over the asset\'s life.', 'Depreciation is credited to Accumulated depreciation, never to the asset account itself.'],
      why: k.why, meta: { kind: kind },
    });
  };

  // ---------- A1-10 liabilities: notes payable, accrued interest and sales tax ----------
  G['A1-10'] = function (r) {
    const co = r.pick(COS.concat(STORES)), kind = r.int(0, 4);
    const POOL = ['Cash', 'Notes payable', 'Interest payable', 'Interest expense', 'Sales revenue', 'Sales tax payable', 'Sales tax expense', 'Notes receivable',
      'Interest revenue', 'Accounts payable', 'Accounts receivable'];
    const P = r.int(5, 60) * 1000, rate = r.pick([6, 8, 9, 10, 12]);
    let k;
    if (kind === 0) {
      k = { d: 'The company borrowed ' + D(P) + ' from a bank on a one-year, ' + rate + '% note payable, with interest due at maturity.', lines: [['Cash', 'D', P], ['Notes payable', 'C', P]],
        confuse: ['Interest expense', 'Interest payable'], why: 'The company receives the cash and owes the principal. Interest builds up with time, so none is recorded on the day the money is borrowed.' };
    } else if (kind === 1) {
      const e = r.int(1, 5), i = c2(P * rate / 100 * e / 12);
      k = { d: 'The company signed a ' + D(P) + ', one-year, ' + rate + '% note payable on ' + MONTHS[12 - e] + ' 1, with interest due at maturity. Record the adjusting entry on December 31.', lines: [['Interest expense', 'D', i], ['Interest payable', 'C', i]],
        confuse: ['Cash', 'Notes payable'], why: 'Interest = ' + D(P) + ' × ' + rate + '% × ' + e + '/12 = ' + D(i) + '. It has been incurred but not paid, so it is an expense and a liability.' };
    } else if (kind === 2) {
      const m = r.pick([6, 9, 12]), e = r.int(1, m - 1), acc = c2(P * rate / 100 * e / 12), rest = c2(P * rate / 100 * (m - e) / 12);
      if (12 - e < 0) again();
      k = { d: 'The company signed a ' + D(P) + ', ' + m + '-month, ' + rate + '% note payable on ' + MONTHS[12 - e] + ' 1 of last year, and on December 31 it accrued ' + D(acc) + ' of interest. Record the payment of the note and all its interest at maturity.',
        lines: [['Notes payable', 'D', P], ['Interest payable', 'D', acc], ['Interest expense', 'D', rest], ['Cash', 'C', P + acc + rest]], confuse: ['Interest revenue', 'Notes receivable'],
        why: 'Total interest = ' + D(P) + ' × ' + rate + '% × ' + m + '/12 = ' + D(acc + rest) + '. Last year\'s ' + D(acc) + ' is already a liability, so it is paid off; the other ' + m + ' − ' + e + ' = ' + (m - e) + ' months, ' + D(rest) + ', are this year\'s expense. Cash paid: ' + D(P + acc + rest) + '.' };
    } else if (kind === 3) {
      const price = r.int(4, 120) * 25, tr = r.pick([4, 5, 6, 7, 8]), tax = c2(price * tr / 100);
      k = { d: 'The company made cash sales of ' + D(price) + ' plus ' + tr + '% state sales tax.', lines: [['Cash', 'D', price + tax], ['Sales revenue', 'C', price], ['Sales tax payable', 'C', tax]],
        confuse: ['Sales tax expense', 'Accounts payable'], why: 'Sales tax = ' + D(price) + ' × ' + tr + '% = ' + D(tax) + '. The company collects it for the state, so it is a liability, not revenue. Cash received: ' + D(price + tax) + '.' };
    } else {
      const tax = r.int(10, 400) * 5;
      k = { d: 'The company paid the state the ' + D(tax) + ' of sales tax it collected from customers last month.', lines: [['Sales tax payable', 'D', tax], ['Cash', 'C', tax]],
        confuse: ['Sales tax expense', 'Sales revenue'], why: 'Sending the tax to the state settles the liability recorded when the tax was collected. It is not an expense: the customers paid it.' };
    }
    return je(r, {
      prompt: lead(co, k.d) + recordIt(k.d), lines: k.lines, confuse: k.confuse, pool: POOL,
      hints: ['Interest = principal × annual rate × fraction of a year, and it is an expense only for the time that has passed.', 'Money collected for someone else, such as sales tax, is a liability until it is paid over.'],
      why: k.why, meta: { kind: kind },
    });
  };

  // ---------- A1-11 equity transactions in a corporation ----------
  G['A1-11'] = function (r) {
    const co = r.pick(COS) + ', Inc.', kind = r.int(0, 6);
    const PIC = 'Paid-in capital in excess of par—common stock';
    const POOL = ['Cash', 'Common stock', PIC, 'Preferred stock', 'Treasury stock', 'Paid-in capital from treasury stock', 'Retained earnings', 'Cash dividends',
      'Cash dividends payable', 'Stock dividends', 'Common stock dividend distributable', 'Dividend revenue', 'Notes payable'];
    const n = r.int(2, 50) * 100, par = r.pick([1, 2, 5, 10]);
    let k;
    if (kind === 0) {
      const q = par + r.int(1, 30);
      k = { d: 'The company issued ' + n.toLocaleString('en-US') + ' shares of ' + D(par) + ' par value common stock at ' + D(q) + ' a share, for cash.', lines: [['Cash', 'D', n * q], ['Common stock', 'C', n * par], [PIC, 'C', n * (q - par)]],
        confuse: ['Retained earnings', 'Treasury stock'], avoid: ['Stock dividends'], why: 'Cash received: ' + n.toLocaleString('en-US') + ' × ' + D(q) + ' = ' + D(n * q) + '. Common stock is credited only for par value, ' + n.toLocaleString('en-US') + ' × ' + D(par) + ' = ' + D(n * par) + '; the rest, ' + D(n * (q - par)) + ', is paid-in capital in excess of par.' };
    } else if (kind === 1) {
      const c = r.int(8, 60);
      k = { d: 'The company bought back ' + n.toLocaleString('en-US') + ' shares of its own common stock at ' + D(c) + ' a share, for cash. It uses the cost method for treasury stock.', lines: [['Treasury stock', 'D', n * c], ['Cash', 'C', n * c]],
        confuse: ['Common stock', 'Retained earnings'], why: 'Under the cost method, treasury stock is recorded at what the company paid: ' + n.toLocaleString('en-US') + ' × ' + D(c) + ' = ' + D(n * c) + '. Treasury stock is a contra-equity account, so it is debited. Common stock is not changed: the shares are still issued.' };
    } else if (kind === 2) {
      const c = r.int(8, 60), s = c + r.int(1, 15), m = r.int(1, n / 100) * 100;
      k = { d: 'The company holds ' + n.toLocaleString('en-US') + ' shares of treasury stock bought at ' + D(c) + ' a share (cost method). It resold ' + m.toLocaleString('en-US') + ' of them at ' + D(s) + ' a share, for cash.', lines: [['Cash', 'D', m * s], ['Treasury stock', 'C', m * c], ['Paid-in capital from treasury stock', 'C', m * (s - c)]],
        confuse: ['Gain on sale of treasury stock', 'Common stock'], avoid: ['Retained earnings'], why: 'Treasury stock leaves the books at its cost, ' + m.toLocaleString('en-US') + ' × ' + D(c) + ' = ' + D(m * c) + '. The excess received, ' + D(m * (s - c)) + ', is paid-in capital: a company never reports a gain from trading in its own shares.' };
    } else if (kind === 3) {
      const c = r.int(12, 60), s = c - r.int(1, 8), m = r.int(1, n / 100) * 100;
      k = { d: 'The company holds ' + n.toLocaleString('en-US') + ' shares of treasury stock bought at ' + D(c) + ' a share (cost method). It resold ' + m.toLocaleString('en-US') + ' of them at ' + D(s) + ' a share, for cash. It has no paid-in capital from earlier treasury stock sales.', lines: [['Cash', 'D', m * s], ['Retained earnings', 'D', m * (c - s)], ['Treasury stock', 'C', m * c]],
        confuse: ['Loss on sale of treasury stock', 'Common stock'], avoid: ['Paid-in capital from treasury stock'], why: 'Treasury stock leaves the books at its cost, ' + D(m * c) + ', but only ' + D(m * s) + ' was received. With no paid-in capital from treasury stock to absorb it, the ' + D(m * (c - s)) + ' shortfall reduces Retained earnings; a company never reports a loss on its own shares.' };
    } else if (kind === 4) {
      const out = r.int(10, 200) * 1000, dps = r.pick([0.1, 0.2, 0.25, 0.4, 0.5, 1]), amt = c2(out * dps);
      k = { d: 'The board of directors declared a cash dividend of ' + D(dps) + ' a share on the ' + out.toLocaleString('en-US') + ' common shares outstanding, payable next month. Record the declaration.', lines: [['Cash dividends', 'D', amt], ['Cash dividends payable', 'C', amt]],
        confuse: ['Cash', 'Dividend revenue'], avoid: ['Retained earnings', 'Stock dividends'], why: 'Declaring a dividend creates a legal liability: ' + out.toLocaleString('en-US') + ' × ' + D(dps) + ' = ' + D(amt) + '. No cash moves until the payment date. Cash dividends is closed to Retained earnings at year end.' };
    } else if (kind === 5) {
      const amt = r.int(10, 400) * 100;
      k = { d: 'The company paid the ' + D(amt) + ' cash dividend that its board declared last month.', lines: [['Cash dividends payable', 'D', amt], ['Cash', 'C', amt]],
        confuse: ['Cash dividends', 'Retained earnings'], why: 'The dividend was recorded when it was declared. Paying it settles the liability; it does not change equity again.' };
    } else {
      const out = r.int(10, 100) * 1000, pct = r.pick([5, 10, 15]), sh = out * pct / 100, mv = par + r.int(2, 30);
      k = { d: 'With ' + out.toLocaleString('en-US') + ' shares of ' + D(par) + ' par value common stock outstanding, the board declared a ' + pct + '% stock dividend when the market price was ' + D(mv) + ' a share. Record the declaration (a small stock dividend, recorded at market value).',
        lines: [['Stock dividends', 'D', sh * mv], ['Common stock dividend distributable', 'C', sh * par], [PIC, 'C', sh * (mv - par)]], confuse: ['Cash dividends payable', 'Cash dividends'], avoid: ['Retained earnings'],
        why: 'New shares: ' + out.toLocaleString('en-US') + ' × ' + pct + '% = ' + sh.toLocaleString('en-US') + '. A small stock dividend moves their market value, ' + sh.toLocaleString('en-US') + ' × ' + D(mv) + ' = ' + D(sh * mv) + ', out of retained earnings: par value (' + D(sh * par) + ') to Common stock dividend distributable and the rest (' + D(sh * (mv - par)) + ') to paid-in capital. No cash or liability is involved.' };
    }
    return je(r, {
      prompt: lead(co, k.d) + recordIt(k.d), lines: k.lines, confuse: k.confuse, avoid: k.avoid, pool: POOL,
      hints: ['Common stock is always credited at par value; amounts above par go to a paid-in capital account.', 'A corporation never records a gain or loss on transactions in its own stock, and dividends are never an expense.'],
      why: k.why, meta: { kind: kind },
    });
  };

  // ---------- A1-12 cash control: petty cash and bank reconciliations ----------
  G['A1-12'] = function (r) {
    const co = r.pick(COS), kind = r.int(0, 4);
    const POOL = ['Cash', 'Petty cash', 'Postage expense', 'Office supplies expense', 'Delivery expense', 'Cash over and short', 'Accounts receivable', 'Accounts payable',
      'Bank service charges expense', 'Interest revenue', 'Notes receivable', 'Miscellaneous expense'];
    if (kind === 0) {
      const B = r.int(40, 160) * 100, dit = r.int(4, 40) * 50, oc = r.int(4, 60) * 50, add = r.int(0, 1) ? r.int(1, 9) * 5 : 0, sc = r.int(2, 9) * 5, nsf = r.pick([0, r.int(4, 40) * 25]);
      const adj = B + dit - oc, K = adj - add + sc + nsf;
      if (K <= 0) again();
      return tb({
        prompt: co + ' is reconciling its bank account at month end. The bank statement shows a balance of ' + D(B) + '; the cash account in the books shows ' + D(K) + '. Deposits in transit total ' + D(dit) + ' and outstanding checks total ' + D(oc) + '. The bank statement also shows ' + (add ? D(add) + ' of interest earned, ' : '') + 'a ' + D(sc) + ' service charge' + (nsf ? ' and a ' + D(nsf) + ' customer check returned for insufficient funds (NSF)' : '') + ', none of which the company has recorded yet. Complete the reconciliation.',
        header: ['', 'Bank side', 'Book side'],
        rows: [['Unadjusted balance', money(B), money(K)], ['Add', { v: dit }, { v: add }], ['Deduct', { v: oc }, { v: sc + nsf }], ['Adjusted balance', { v: adj }, { v: adj }]],
        hints: ['Items the bank knows about but the company does not (interest, service charges, NSF checks) adjust the book side; items the company knows about but the bank does not yet (deposits in transit, outstanding checks) adjust the bank side.',
          'Both sides must reach the same adjusted balance. Enter 0 where nothing is added or deducted.'],
        why: 'Bank side: ' + D(B) + ' + ' + D(dit) + ' − ' + D(oc) + ' = ' + D(adj) + '. Book side: ' + D(K) + ' + ' + D(add) + ' − ' + D(sc + nsf) + (nsf ? ' (the ' + D(sc) + ' service charge and the ' + D(nsf) + ' NSF check)' : '') + ' = ' + D(adj) + '. Only the book-side items need journal entries.',
        meta: { kind: kind },
      });
    }
    let k;
    if (kind === 1) {
      const F = r.pick([100, 150, 200, 250, 300]);
      k = { d: 'The company set up a petty cash fund of ' + D(F) + ' by writing a check to the fund\'s custodian.', lines: [['Petty cash', 'D', F], ['Cash', 'C', F]],
        confuse: ['Miscellaneous expense', 'Cash over and short'], why: 'Setting up the fund moves money from the bank account into the cash box: one asset replaces another. Expenses are recorded later, when the fund is replenished.' };
    } else if (kind === 2) {
      const F = r.pick([150, 200, 250, 300]), p = r.int(4, 30) * 2, s = r.int(4, 30) * 2, d = r.int(3, 20) * 2, diff = r.pick([-3, -2, -1, 0, 1, 2, 3]) * r.int(1, 3);
      const spent = p + s + d, inBox = F - spent - diff;
      if (inBox <= 0) again();
      const lines = [['Postage expense', 'D', p], ['Office supplies expense', 'D', s], ['Delivery expense', 'D', d]];
      if (diff > 0) lines.push(['Cash over and short', 'D', diff]);
      if (diff < 0) lines.push(['Cash over and short', 'C', -diff]);
      lines.push(['Cash', 'C', F - inBox]);
      k = { d: 'The ' + D(F) + ' petty cash fund holds receipts for postage of ' + D(p) + ', office supplies of ' + D(s) + ' and delivery charges of ' + D(d) + ', and ' + D(inBox) + ' in cash. Record the check that replenishes the fund to ' + D(F) + '.',
        lines: lines, confuse: ['Petty cash', 'Miscellaneous expense'],
        why: 'The check must restore the fund to ' + D(F) + ': ' + D(F) + ' − ' + D(inBox) + ' = ' + D(F - inBox) + '. The receipts total ' + D(spent) + '. ' + (diff === 0 ? 'They match, so there is no shortage or overage.' : diff > 0 ? 'The fund is ' + D(diff) + ' short, a debit to Cash over and short.' : 'The fund is ' + D(-diff) + ' over, a credit to Cash over and short.') + ' Petty cash itself is not touched: its balance stays ' + D(F) + '.' };
    } else if (kind === 3) {
      const nsf = r.int(4, 60) * 25, who = r.pick(PEOPLE);
      k = { d: 'The company\'s bank statement shows that a ' + D(nsf) + ' check from a customer, ' + who + ', was returned for insufficient funds (NSF). Record the entry on the company\'s books.', lines: [['Accounts receivable', 'D', nsf], ['Cash', 'C', nsf]],
        confuse: ['Bank service charges expense', 'Accounts payable'], why: 'The company recorded the check as cash when it was deposited, but the bank took the money back. The customer still owes the amount, so the receivable is restored and Cash decreases.' };
    } else {
      const x = r.int(10, 200) * 10, err = r.pick([9, 18, 27, 36, 45, 90, 180]) * r.pick([1, -1]), y = x + err;
      if (y <= 0) again();
      const too = err > 0;
      k = { d: 'The company found during its bank reconciliation that a check for ' + D(x) + ' it wrote to pay a supplier on account was recorded in its books as ' + D(y) + '. Record the correcting entry.',
        lines: too ? [['Cash', 'D', err], ['Accounts payable', 'C', err]] : [['Accounts payable', 'D', -err], ['Cash', 'C', -err]], confuse: ['Miscellaneous expense', 'Cash over and short'],
        why: 'The books ' + (too ? 'took ' + D(err) + ' too much out of Cash and off Accounts payable, so the correction adds it back to both.' : 'took ' + D(-err) + ' too little out of Cash and off Accounts payable, so the correction takes the rest out of both.') + ' (A difference divisible by 9 often signals transposed digits.)' };
    }
    return je(r, {
      prompt: lead(co, k.d) + recordIt(k.d), lines: k.lines, confuse: k.confuse, pool: POOL,
      hints: ['Ask what the company now has in its bank account and in its petty cash box, and which expenses or receivables changed.', 'Petty cash is debited only when the fund is set up or its size changes; replenishing it debits the expenses.'],
      why: k.why, meta: { kind: kind },
    });
  };

  const api = { generators: G, has: function (k) { return !!G[k]; }, make: make };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ToEGen = api;
})(typeof window !== 'undefined' ? window : this);
