  // ===== Codes, life safety and accessibility (C14): helpers (every top-level name starts with k14) =====
  const k14Up = function (x) { return Math.ceil(x - 1e-9); };
  const k14Dn = function (x) { return Math.floor(x + 1e-9); };
  const k14LET = 'ABCDEFGH';
  // a markdown table for a prompt: header (array) and rows (arrays of text)
  function k14Md(header, rows) {
    return '| ' + header.join(' | ') + ' |\n|' + header.map(function () { return '---'; }).join('|') + '|\n' +
      rows.map(function (q) { return '| ' + q.join(' | ') + ' |'; }).join('\n') + '\n';
  }
  // a calendar date from a day number (day 0 is January 1 of an invented year)
  function k14Date(n) {
    const d = new Date(Date.UTC(2022, 0, 1) + n * 86400000);
    return MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear();
  }
  // hours as text: 2 h, 1.5 h
  const k14Hrs = function (h) { return (h % 1 ? fx(h, 1) : String(h)) + ' h'; };
  const k14Dist = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  const k14Take = function (r, arr, n) { return r.shuffle(arr).slice(0, n); };
  // a multiple-choice item from the right text and three {t, why} wrong texts; the solution names each by its content
  function k14Mc(r, o) {
    const wr = o.wrong.map(function (w) { return w.t; });
    return mc(r, { prompt: o.prompt, right: o.right, wrong: wr, hints: o.hints, meta: o.meta,
      why: o.why + ' ' + o.wrong.map(function (w) { return '\u201c' + w.t + '\u201d is wrong: ' + w.why; }).join(' ') });
  }
  const k14Proj = ['Harbor Street Library', 'Cedar Flats Housing', 'the Maple Street clinic', 'the Riverside fire station', 'Juniper Court Apartments', 'the Lakeview Community Center', 'the Stone Bridge Office Building'];
  // a tight bounding check for text of a plan: nothing

  // ===== C14-01: model codes, adoption and enforcement =====
  const k14Roles = [
    { stem: 'Which statement correctly describes the building official?',
      right: 'The building official is appointed by the jurisdiction to administer and enforce the adopted code: reviewing plans, issuing permits, inspecting the work and issuing the certificate of occupancy.',
      wrong: [
        { t: 'The building official is the owner\u2019s agent, who certifies on the owner\u2019s behalf that the design complies with the code.', why: 'the building official represents the jurisdiction and the public, not the owner or the design team.' },
        { t: 'The building official writes the model code and publishes each new edition.', why: 'standards organizations write and publish model codes; the building official enforces the code the jurisdiction adopted.' },
        { t: 'The building official controls the contractor\u2019s means and methods and is responsible for safety on the construction site.', why: 'the contractor controls means, methods and site safety; the building official inspects for compliance with the code.' },
        { t: 'The building official may waive any adopted requirement for a project when the owner asks.', why: 'a modification is limited to an alternative that the official finds provides equivalent safety, or to the jurisdiction\u2019s formal relief process.' }] },
    { stem: 'Which statement correctly describes the authority having jurisdiction (AHJ)?',
      right: 'The AHJ is the organization, office or individual that has legal responsibility for enforcing a requirement, for example the building official for the building code or the fire marshal for the fire code.',
      wrong: [
        { t: 'The AHJ is the design professional of record, who has authority over the design and the code analysis.', why: 'the design professional of record is responsible for the design, but does not enforce the code on the jurisdiction\u2019s behalf.' },
        { t: 'The AHJ is the organization that publishes the model code and rules on its meaning for every jurisdiction.', why: 'a model code\u2019s publisher has no enforcement authority; the jurisdiction that adopted the code does.' },
        { t: 'The AHJ is always the building official, because the building department enforces every code that applies to a building.', why: 'other officials, such as the fire marshal, the health department or the zoning administrator, are the AHJ for their own codes.' },
        { t: 'The AHJ is the owner\u2019s insurance carrier, which approves the design before a permit is issued.', why: 'an insurer sets its own conditions but has no authority to enforce the adopted code.' }] },
    { stem: 'Which statement correctly describes the design professional of record?',
      right: 'The licensed architect or engineer who prepares, or supervises the preparation of, the construction documents and is responsible for the design\u2019s compliance with the adopted codes.',
      wrong: [
        { t: 'The building official, whose review moves responsibility for code compliance from the designer to the jurisdiction.', why: 'plan review checks the documents but does not relieve the designer of responsibility for the design.' },
        { t: 'The contractor, who must correct any code deficiency in the design at no cost to the owner.', why: 'the contractor builds from the documents; responsibility for the design stays with the design professional of record.' },
        { t: 'The owner\u2019s representative, who signs the permit application as the person responsible for the design.', why: 'an owner\u2019s representative manages the owner\u2019s interests and does not take responsibility for the design.' },
        { t: 'A code consultant, who takes over all code responsibility as soon as one is hired.', why: 'a consultant advises; the design professional of record remains responsible for the design.' }] },
    { stem: 'Who issues the certificate of occupancy?',
      right: 'The building official, after the final inspection shows that the work complies with the permit and the adopted code.',
      wrong: [
        { t: 'The architect, when the architect certifies substantial completion.', why: 'substantial completion is a contract milestone; only the jurisdiction can authorize occupancy.' },
        { t: 'The contractor, when the last item on the punch list is finished.', why: 'finishing the punch list is a contract matter and does not authorize occupancy.' },
        { t: 'The owner, after making the final payment.', why: 'payment does not make a building legal to occupy; the building official\u2019s certificate does.' }] },
    { stem: 'A plan reviewer\u2019s comment conflicts with the architect\u2019s reading of the code. What is the best first step?',
      right: 'Ask the building official for the code section and intent behind the comment and, if the disagreement remains, request a written interpretation or use the jurisdiction\u2019s appeal process.',
      wrong: [
        { t: 'Ignore the comment, because the architect\u2019s seal makes the architect\u2019s reading final.', why: 'a seal states the designer\u2019s responsibility; it does not override the official who enforces the code.' },
        { t: 'Build as drawn and settle the question at the final inspection.', why: 'a disagreement left to the end can force costly rework or delay the certificate of occupancy.' },
        { t: 'Ask the contractor to choose the reading that costs less.', why: 'the contractor does not interpret the code, and cost does not decide a life-safety question.' }] },
    { stem: 'Which statement about the 2010 ADA Standards and the building permit is correct?',
      right: 'A building permit and a certificate of occupancy do not establish compliance with the 2010 ADA Standards, which are enforced under federal civil rights law.',
      wrong: [
        { t: 'A certificate of occupancy certifies that the building complies with the 2010 ADA Standards.', why: 'the building department enforces the adopted building code, and passing its review does not settle ADA compliance.' },
        { t: 'The 2010 ADA Standards apply only where the local building code has adopted them.', why: 'the ADA is federal law and applies whether or not the local code adopts it.' },
        { t: 'The building official enforces the ADA Standards through the permit, so the designer can rely on that review alone.', why: 'enforcement of the ADA is through civil rights law, so the designer must also check the Standards.' }] },
    { stem: 'A new edition of a model code is published. What makes it binding on a project?',
      right: 'Adoption by the jurisdiction\u2019s legislative body, which names the edition and any amendments; the project follows the code in force on the date the jurisdiction sets.',
      wrong: [
        { t: 'Publication of the edition by the standards organization.', why: 'a model code is only a document until a legislative body adopts it.' },
        { t: 'The architect\u2019s choice to design to the newest edition.', why: 'the designer works from the adopted edition and its amendments, not from the newest model code.' },
        { t: 'Approval of the permit application by the building official.', why: 'the official enforces the code already adopted and cannot adopt an edition by approving an application.' }] },
    { stem: 'Which statement about a local amendment to a model code is correct?',
      right: 'A local amendment adds to, deletes or changes the model code\u2019s text for that jurisdiction, so the designer works from the model code as adopted and amended.',
      wrong: [
        { t: 'A local amendment also applies in neighboring jurisdictions that adopted the same edition.', why: 'an amendment is local law and binds only the adopting jurisdiction.' },
        { t: 'A local amendment is advisory unless the project\u2019s architect chooses to follow it.', why: 'adopted amendments are part of the law, and the architect has no option to ignore them.' },
        { t: 'A local amendment may lower a requirement only on the owner\u2019s written request.', why: 'amendments are made by the adopting body for the whole jurisdiction, not at an owner\u2019s request.' }] }
  ];

  G['C14-01'] = function (r) {
    const kind = r.pick(['edition', 'timeline', 'roles', 'fee']);
    const proj = r.pick(k14Proj);
    if (kind === 'edition') {
      const ed1 = r.pick([2018, 2021]), ed2 = ed1 + 3;
      const d1 = r.int(0, 200), d2 = d1 + r.int(120, 300), d3 = d2 + r.int(150, 400);
      const regime = function (d) { return d < d2 ? [ed1, 1] : d < d3 ? [ed1, 2] : [ed2, 3]; };
      const lab = function (x) { return x[1] === 0 ? 'the ' + x[0] + ' edition without local amendments' : 'the ' + x[0] + ' edition with local Amendment Set ' + x[1]; };
      const B = r.pick([d2, d3]), trap = r.pick(['late', 'early', 'none']);
      let s, c, g;
      if (trap === 'late') { c = B + r.int(3, 25); s = B - r.int(2, 20); g = c + r.int(20, 60); }
      else if (trap === 'early') { c = B - r.int(3, 25); s = c - r.int(5, 30); g = B + r.int(3, 40); }
      else { c = r.int(d1 + 40, d3 + 250); s = c - r.int(3, 20); g = c + r.int(20, 60); if ([d2, d3].some(function (b) { return b >= s - 2 && b <= g + 2; })) again(); }
      if (s < d1) again();
      const right = regime(c);
      const cands = [[regime(s), 'the code in force on the date of the first submission (' + k14Date(s) + '), but an incomplete application does not fix the code'],
        [regime(g), 'the code in force on the date the permit was issued (' + k14Date(g) + '), but the county\u2019s rule looks to the date the application was deemed complete'],
        [[ed2, 0], 'the newest model code edition without local amendments, but a published edition is not law until adopted, and the county\u2019s amendments apply with it'],
        [[ed1, 1], 'the county\u2019s original adoption, which Ordinance B replaced before the application was complete or which Ordinance C replaced with a newer edition'],
        [[ed2, 2], 'a mix of the newest edition with the old amendment set; each amendment set goes with the edition it amends'],
        [[ed1, 3], 'a mix of the older edition with the newer amendment set; each amendment set goes with the edition it amends']];
      const seen = {}; seen[lab(right)] = 1;
      const wr = [];
      cands.forEach(function (q) { const t = lab(q[0]); if (!seen[t]) { seen[t] = 1; wr.push({ t: t, why: 'this is ' + q[1] + '.' }); } });
      if (wr.length < 3) again();
      const first = wr.slice(0, 2).filter(function (w, i) { return i < 2 && (w.why.indexOf('first submission') > 0 || w.why.indexOf('permit was issued') > 0); });
      const pick = first.concat(r.shuffle(wr.filter(function (w) { return first.indexOf(w) < 0; }))).slice(0, 3);
      const ord = ['A', 'B', 'C'];
      return k14Mc(r, {
        prompt: 'Marlow County (an invented jurisdiction) adopts the model International Building Code by ordinance. Ordinance A, effective ' + k14Date(d1) + ', adopted the ' + ed1 +
          ' edition with local Amendment Set 1. Ordinance B, effective ' + k14Date(d2) + ', replaced Amendment Set 1 with Amendment Set 2 and kept the ' + ed1 +
          ' edition. Ordinance C, effective ' + k14Date(d3) + ', adopted the ' + ed2 + ' edition together with Amendment Set 3.\n\nFor ' + proj + ', the design team submitted a permit application on ' + k14Date(s) +
          '. The department found it incomplete and received the last missing item on ' + k14Date(c) + '. The permit was issued on ' + k14Date(g) +
          '. By the county\u2019s rule, the code in force on the date an application is deemed complete governs the project, and an application is deemed complete on the day the last missing item arrives. Which code governs the design?',
        right: lab(right), wrong: pick,
        hints: ['Find the one date the county\u2019s rule uses, then see which ordinance was in force on that date.', 'Put the three effective dates on a line and place the date the application was deemed complete between them.'],
        why: 'The rule uses the date the application was deemed complete, ' + k14Date(c) + '. That date falls after Ordinance ' + ord[right[1] - 1] + ' took effect' + (right[1] < 3 ? ' and before the next ordinance' : '') + ', so ' + lab(right) + ' is in force and governs.',
        meta: { kind: kind, ed1: ed1, d1: d1, d2: d2, d3: d3, s: s, c: c, g: g, right: lab(right) } });
    }
    if (kind === 'timeline') {
      const n = r.int(2, 4), R1 = r.pick([10, 15, 20]), R2 = r.pick([5, 8, 10]), A = r.int(5, 12), C0 = r.pick([2, 3, 5]), I = r.int(2, 5);
      const cal = r.rand() < 0.5;
      const wk = C0 + R1 + (n - 1) * (A + R2) + I;
      const ans = cal ? roundTo(wk * 7 / 5, 0) : wk;
      return num({
        prompt: 'The Eastbrook Building Department (an invented office) handles ' + proj + ' as follows. A completeness check takes ' + C0 + ' working days, and then the first plan review takes ' + R1 +
          ' working days. If the plans are not approved, the department issues comments; the design team needs ' + A + ' working days to respond, and each re-review of a resubmittal takes ' + R2 +
          ' working days. This project is approved on review number ' + n + ' (so it is resubmitted ' + (n - 1) + (n === 2 ? ' time' : ' times') + '), and the permit is issued ' + I +
          ' working days after approval. All of these durations run one after another, and the design team\u2019s response time counts toward the total.\n\nFrom the day the application is received to the day the permit is issued, how many ' +
          (cal ? 'calendar days pass if every 5 working days equal 7 calendar days? Round to the nearest whole day.' : 'working days pass? Give your answer to the nearest whole working day.'),
        answer: ans, tol: '0', unit: cal ? 'calendar days' : 'working days',
        hints: ['List every step in order: the check, the first review, then a response and a re-review for each resubmittal, then the issuance.', 'There are ' + (n - 1) + ' response and re-review pairs, so add ' + (n - 1) + ' \u00d7 (response + re-review) to the check, the first review and the issuance.' + (cal ? ' Convert to calendar days at the end.' : '')],
        why: 'Working days: ' + C0 + ' (check) + ' + R1 + ' (first review) + ' + (n - 1) + '(' + A + ' + ' + R2 + ') (' + (n - 1) + (n === 2 ? ' resubmittal' : ' resubmittals') + ') + ' + I + ' (issuance) = ' + wk + '.' +
          (cal ? ' At 7 calendar days per 5 working days, ' + wk + ' \u00d7 7/5 = ' + fx(wk * 1.4, 1) + ', which is ' + ans + ' calendar days.' : ' The permit is issued ' + wk + ' working days after receipt.'),
        meta: { kind: kind, n: n, R1: R1, R2: R2, A: A, C0: C0, I: I, cal: cal } });
    }
    if (kind === 'roles') {
      const q = r.pick(k14Roles);
      const wr = k14Take(r, q.wrong, 3);
      return k14Mc(r, { prompt: q.stem + ' (Choose the one best answer.)', right: q.right, wrong: wr,
        hints: ['Ask whose interests and legal authority each statement describes: the public\u2019s, the owner\u2019s, the designer\u2019s or the contractor\u2019s.', 'Eliminate the statements that give one party a power that the code or the contracts give to another.'],
        why: 'The correct statement is: ' + q.right,
        meta: { kind: kind, stem: q.stem } });
    }
    // fee: a permit fee schedule with tiers, a plan review percentage and extra review cycles
    const V = r.int(1500, 9400) * 500 + 0, F1 = r.pick([3250, 4100, 4750, 5400]), r1 = r.pick([5.5, 6, 6.5, 7.25]), r2 = r.pick([4, 4.5, 5]);
    const n = r.int(2, 5), fr = r.pick([250, 300, 350, 400, 450]);
    const u1 = k14Up((Math.min(V, 2000000) - 500000) / 1000), u2 = V > 2000000 ? k14Up((V - 2000000) / 1000) : 0;
    if (V <= 600000) again();
    const permit = F1 + u1 * r1 + u2 * r2, review = 0.6 * permit, extra = Math.max(0, n - 2) * fr, tot = permit + review + extra;
    return num({
      prompt: 'The Eastbrook Building Department (an invented office) publishes this fee schedule. Permit fee: ' + usd(F1, 0) + ' for the first ' + usd(500000, 0) + ' of construction valuation, plus ' + usd(r1) +
        ' for each additional ' + usd(1000, 0) + ' (or fraction of ' + usd(1000, 0) + ') from ' + usd(500000, 0) + ' to ' + usd(2000000, 0) + ', plus ' + usd(r2) + ' for each additional ' + usd(1000, 0) +
        ' (or fraction) above ' + usd(2000000, 0) + '. Plan review fee: 60% of the permit fee. Each review cycle after the second costs ' + usd(fr, 0) + '.\n\n' +
        proj.charAt(0).toUpperCase() + proj.slice(1) + ' has a construction valuation of ' + usd(V, 0) + ' and needs ' + n + ' review cycles. Find the total of the permit fee, the plan review fee and the extra review charges. Give your answer to the nearest dollar.',
      answer: roundTo(tot, 0), tol: '0.5', unit: 'dollars',
      hints: ['Split the valuation into the first ' + usd(500000, 0) + ', the part up to ' + usd(2000000, 0) + ' and any part above, and count each part in thousands, rounding a fraction of a thousand up.', 'Add the three tiers to get the permit fee, then take 60% of it for plan review and add ' + (n > 2 ? (n - 2) + ' extra review ' + (n - 2 === 1 ? 'cycle' : 'cycles') : 'no extra review charge') + '.'],
      why: 'The part from ' + usd(500000, 0) + ' to ' + usd(Math.min(V, 2000000), 0) + ' is ' + u1 + ' thousands (rounded up), so it costs ' + u1 + ' \u00d7 ' + usd(r1) + ' = ' + usd(u1 * r1) + '.' +
        (u2 ? ' The part above ' + usd(2000000, 0) + ' is ' + u2 + ' thousands, which cost ' + usd(u2 * r2) + '.' : ' Nothing is above ' + usd(2000000, 0) + '.') +
        ' The permit fee is ' + usd(F1, 0) + ' + ' + usd(u1 * r1) + (u2 ? ' + ' + usd(u2 * r2) : '') + ' = ' + usd(permit) + '. Plan review is 60% of that, ' + usd(review) + '. Extra cycles: ' + Math.max(0, n - 2) + ' \u00d7 ' + usd(fr, 0) + ' = ' + usd(extra, 0) +
        '. Total ' + usd(tot) + ', or ' + usd(roundTo(tot, 0), 0) + ' to the nearest dollar.',
      meta: { kind: kind, V: V, F1: F1, r1: r1, r2: r2, n: n, fr: fr } });
  };

  // ===== C14-02: occupancy classification =====
  const k14Rules2 = '- Group A (Assembly): a space where 50 or more people gather for dining, drinking, worship, meetings or entertainment.\n' +
    '- Group B (Business): offices, banks, outpatient clinics where patients go home the same day, and professional services; also a dining or meeting space for fewer than 50 people.\n' +
    '- Group E (Educational): instruction of 6 or more people, through grade 12, for more than 12 hours per week (instruction of fewer people or for fewer hours is Group B).\n' +
    '- Group F (Factory): making, assembling or repairing products.\n' +
    '- Group M (Mercantile): display and sale of goods to the public.\n' +
    '- Group S (Storage): storage of goods, including a warehouse that does not display or sell goods to the public.\n' +
    '- Group R: R-1 for sleeping units rented for stays of fewer than 30 days; R-2 for three or more dwelling units rented for stays of 30 days or longer; R-3 for one or two dwelling units.\n';
  const k14GN = { A: 'Group A (Assembly)', B: 'Group B (Business)', E: 'Group E (Educational)', F: 'Group F (Factory)', M: 'Group M (Mercantile)', S: 'Group S (Storage)', 'R-1': 'Group R-1 (transient residential)', 'R-2': 'Group R-2 (apartments)', 'R-3': 'Group R-3 (one or two dwellings)' };
  // one scenario for each family: the description, the right group, and three wrong groups with the error behind each
  function k14Use(r, fam) {
    if (fam === 'dining') {
      const N = r.pick([24, 32, 38, 44, 46, 54, 62, 78, 96, 120, 150]), big = N >= 50;
      return { desc: 'a dining room that will hold ' + N + ' people at tables', right: big ? 'A' : 'B', m: { N: N },
        wrong: [[big ? 'B' : 'A', big ? 'read the threshold the wrong way: ' + N + ' people is 50 or more, so the space is assembly' : 'read the threshold the wrong way: ' + N + ' people is fewer than 50, so the space is business'], ['M', 'treated the sale of meals as the sale of goods to the public'], ['S', 'classified the space by the food stored in its kitchen']] };
    }
    if (fam === 'school') {
      const N = r.pick([3, 4, 5, 8, 10, 14, 18]), H = r.pick([4, 6, 9, 15, 20, 28]), isE = N >= 6 && H > 12;
      return { desc: 'a tutoring center that gives lessons in grades 3 to 8 to ' + N + ' students for ' + H + ' hours per week', right: isE ? 'E' : 'B', m: { N: N, H: H },
        wrong: [[isE ? 'B' : 'E', isE ? 'applied the rule for fewer people or fewer hours, but ' + N + ' students for ' + H + ' hours meets both limits' : 'ignored that ' + (N < 6 ? 'only ' + N + ' students is fewer than 6' : H + ' hours per week is not more than 12')], ['A', 'treated a classroom as a place of assembly'], ['M', 'treated paid lessons as sales to the public']] };
    }
    if (fam === 'lodging') {
      const U = r.pick([1, 2, 3, 6, 10, 24]), stay = r.pick(['2 nights', '1 week', '12 months', '6 months', '3 nights']), tr = stay === '2 nights' || stay === '1 week' || stay === '3 nights';
      const right = tr ? 'R-1' : U >= 3 ? 'R-2' : 'R-3';
      const pool = ['R-1', 'R-2', 'R-3', 'B'].filter(function (g) { return g !== right; });
      const why = { 'R-1': 'used the transient group although the stays are ' + (tr ? '' : '30 days or longer'), 'R-2': 'counted the building as apartments although ' + (tr ? 'the stays are under 30 days' : 'it has fewer than three units'), 'R-3': 'used the one- or two-dwelling group although ' + (tr ? 'the stays are under 30 days' : 'there are three or more units'), B: 'classified it as offices and ignored that people sleep there' };
      if (tr) why['R-1'] = 'used the right idea for the wrong reason';
      return { desc: 'a building with ' + U + ' ' + (U === 1 ? 'unit' : 'units') + ' where people sleep, rented to guests for typical stays of ' + stay, right: right, m: { U: U, stay: stay },
        wrong: pool.map(function (g) { return [g, why[g]]; }) };
    }
    if (fam === 'store') {
      const pub = r.rand() < 0.5;
      return { desc: pub ? 'a building-supply business with a showroom floor where the public picks out and buys tile and fixtures' : 'a building-supply business that stores tile and fixtures on racks and sells only to contractors who order by phone for delivery, with no sales floor',
        right: pub ? 'M' : 'S', m: { pub: pub }, wrong: [[pub ? 'S' : 'M', pub ? 'looked only at the racks and ignored the public sales floor' : 'treated any sale of goods as mercantile although nothing is displayed or sold to the public'], ['F', 'confused handling products with making them'], ['B', 'classified it by its sales office']] };
    }
    const mk = r.rand() < 0.5;
    return { desc: mk ? 'a shop where ' + r.pick([6, 9, 12]) + ' workers assemble and repair cabinets from purchased parts' : 'an office where ' + r.pick([6, 9, 12]) + ' designers draw cabinets on computers', right: mk ? 'F' : 'B', m: { mk: mk },
      wrong: [[mk ? 'B' : 'F', mk ? 'classified by the staff count and ignored that products are assembled and repaired' : 'confused designing products with making them'], [mk ? 'S' : 'M', mk ? 'treated the parts on hand as the main use' : 'treated the cabinets that are designed as goods sold to the public'], ['A', 'treated the workers as a gathering of people']] };
  }
  const k14Pieces = [['A', 'banquet room for N people', function (r) { return r.pick([60, 80, 120, 180]); }], ['B', 'dental clinic where patients go home the same day', null], ['B', 'insurance office', null], ['B', 'meeting room for N people', function (r) { return r.pick([20, 30, 40]); }],
    ['E', 'classroom for 24 children in grades 1 to 6, used 25 hours per week', null], ['F', 'workshop where staff assemble and repair furniture', null], ['M', 'gift shop with a public sales floor', null], ['S', 'storage room for goods that are not sold to the public', null],
    ['R-1', 'guest rooms rented by the night', null], ['R-2', '12 apartments rented on 12-month leases', null]];

  G['C14-02'] = function (r) {
    const kind = r.pick(['classify', 'accessory', 'mixed', 'hot']);
    if (kind === 'classify') {
      const fam = r.pick(['dining', 'school', 'lodging', 'store', 'shop']), u = k14Use(r, fam);
      const wr = k14Take(r, u.wrong, 3).map(function (w) { return { t: k14GN[w[0]], why: 'it ' + w[1] + '.' }; });
      return k14Mc(r, {
        prompt: 'Use only these simplified rules (adapted for this problem; the adopted code governs real projects) to classify the main use of the space described.\n\n' + k14Rules2 + '\nThe space is ' + u.desc + '. Which occupancy group applies?',
        right: k14GN[u.right], wrong: wr,
        hints: ['Find the rule that names the activity first, then test its threshold (the number of people, the hours or the length of stay).', 'Check the number in the description against the threshold in the rule, and note which side of it the space falls on.'],
        why: 'The rules put this use in ' + k14GN[u.right] + '. The tempting alternatives each carry an error:',
        meta: { kind: kind, fam: fam, m: u.m, right: u.right } });
    }
    if (kind === 'accessory') {
      const a1 = r.step(60, 140, 10), b1 = r.step(70, 110, 10), a2 = r.step(20, 60, 10), b2 = r.step(20, 50, 10);
      const A = a1 * b1 + a2 * b2, lim = 0.10 * A;
      const use = r.pick([['training room', 'A'], ['storage room', 'S'], ['gift counter area', 'M']]);
      const rm = Math.round(lim * r.step(0.5, 1.4, 0.1) / 10) * 10;
      if (Math.abs(rm - lim) < 30) again();
      const askMax = r.rand() < 0.5;
      const ans = askMax ? lim : Math.abs(rm - lim);
      const over = rm > lim;
      return num({
        prompt: 'One story of an office building (Group B) is L-shaped: a main wing ' + a1 + ' ft by ' + b1 + ' ft plus a second wing ' + a2 + ' ft by ' + b2 + ' ft, measured to the inside of the exterior walls. A ' + use[0] + ' of ' + fmtc(rm, 0) +
          ' ft\u00b2 on the story is a Group ' + use[1] + ' use. In this problem a minor use is treated as accessory to the main occupancy when its area is no more than 10% of the area of the story.\n\n' +
          (askMax ? 'What is the largest area, in ft\u00b2, that the ' + use[0] + ' could have and still be accessory? Give your answer to the nearest whole ft\u00b2.' :
            'By how many ft\u00b2 does the ' + use[0] + ' ' + (over ? 'exceed' : 'fall below') + ' the largest area that qualifies as accessory? Give your answer to the nearest whole ft\u00b2 as a positive number.'),
        answer: ans, tol: '0.5', unit: 'ft\u00b2',
        hints: ['The 10% rule is applied to the whole story, so first find the area of the L-shaped story as two rectangles.', 'Multiply the story area by 0.10 to get the limit on the accessory use' + (askMax ? '.' : ', then compare it with ' + fmtc(rm, 0) + ' ft\u00b2.')],
        why: 'Story area: ' + a1 + ' \u00d7 ' + b1 + ' + ' + a2 + ' \u00d7 ' + b2 + ' = ' + fmtc(A, 0) + ' ft\u00b2. The accessory limit is 0.10 \u00d7 ' + fmtc(A, 0) + ' = ' + fmtc(lim, 0) + ' ft\u00b2.' +
          (askMax ? ' So the ' + use[0] + ' can be at most ' + fmtc(lim, 0) + ' ft\u00b2.' : ' The ' + use[0] + ' at ' + fmtc(rm, 0) + ' ft\u00b2 ' + (over ? 'exceeds' : 'is below') + ' the limit by ' + fmtc(Math.abs(rm - lim), 0) + ' ft\u00b2' + (over ? ', so it is not accessory.' : ', so it is accessory.')),
        meta: { kind: kind, a1: a1, b1: b1, a2: a2, b2: b2, rm: rm, askMax: askMax } });
    }
    if (kind === 'mixed') {
      const gs = k14Take(r, [['A', 'Assembly'], ['B', 'Business'], ['M', 'Mercantile'], ['S', 'Storage'], ['R', 'Residential']], 3);
      const rows = gs.map(function (g) { const al = r.step(9000, 30000, 1000), ratioTarget = r.step(0.15, 0.55, 0.05); return { g: g, al: al, area: Math.round(al * ratioTarget / 50) * 50 }; });
      const tot = rows.reduce(function (t, q) { return t + q.area; }, 0);
      const sh = rows.map(function (q) { return roundTo(100 * q.area / tot, 2); }), ra = rows.map(function (q) { return roundTo(q.area / q.al, 2); });
      const sumR = roundTo(ra[0] + ra[1] + ra[2], 2), ok = sumR <= 1 ? 1 : 0;
      if (Math.abs(sumR - 1) < 0.05) again();
      const grid = rows.map(function (q, k) { return ['Group ' + q.g[0], q.g[1], fmtc(q.area, 0), fmtc(q.al, 0), { v: sh[k], tol: 0.005 }, { v: ra[k], tol: 0.005 }]; });
      grid.push(['Total', '', { v: tot, tol: 0 }, '', '', { v: sumR, tol: 0.005 }]);
      grid.push(['Complies? (1 = yes, 0 = no)', '', '', '', '', { v: ok, tol: 0 }]);
      return tb({
        prompt: 'A story of a building is divided into three separated occupancies. The actual area of each occupancy on the story and the allowable area per story for that group in the building\u2019s construction type (from the problem\u2019s tables) are listed below. Fill in each occupancy\u2019s share of the total story area, in percent, and its ratio of actual area to allowable area; then find the total actual area and the sum of the ratios. Round every share and ratio to two decimal places, and add the rounded ratios. The occupancies comply on this story when the sum of the ratios is no more than 1; enter 1 if they comply and 0 if they do not.',
        header: ['Group', 'Use', 'Actual area (ft\u00b2)', 'Allowable area (ft\u00b2)', 'Share of story (%)', 'Ratio'], rows: grid,
        hints: ['The ratio for each group is its actual area divided by its own allowable area; the share is its actual area divided by the total of the three actual areas.', 'Add the three ratios (as rounded); the building complies only if the sum is 1 or less.'],
        why: 'Total actual area = ' + rows.map(function (q) { return fmtc(q.area, 0); }).join(' + ') + ' = ' + fmtc(tot, 0) + ' ft\u00b2. Ratios: ' + rows.map(function (q, k) { return fmtc(q.area, 0) + '/' + fmtc(q.al, 0) + ' = ' + fx(ra[k], 2); }).join('; ') +
          '. Shares: ' + sh.map(function (x) { return fx(x, 2) + '%'; }).join(', ') + '. The ratios add to ' + fx(sumR, 2) + ', which is ' + (ok ? 'no more than 1, so the occupancies comply.' : 'more than 1, so the story does not comply.'),
        meta: { kind: kind, areas: rows.map(function (q) { return q.area; }), allow: rows.map(function (q) { return q.al; }) } });
    }
    // hot: a plan of six spaces with lettered rooms and a legend of uses; click the space of the group asked
    const groups = k14Take(r, ['A', 'B', 'E', 'F', 'M', 'S', 'R-1', 'R-2'], 6);
    const uses = groups.map(function (g) {
      const cand = k14Pieces.filter(function (p) { return p[0] === g; }), p = r.pick(cand);
      return { g: g, text: p[1].replace('N', p[2] ? p[2](r) : 'N') };
    });
    const askK = r.int(0, 5), askG = groups[askK];
    const order = r.shuffle([0, 1, 2, 3, 4, 5]);
    const d = dw(700, 330, 'Plan of a mixed-use building (not to scale)');
    const ids = [];
    order.forEach(function (ui, slot) {
      const col = slot % 3, row = Math.floor(slot / 3), x = 20 + col * 210, y = row === 0 ? 30 : 200;
      const id = 'room-' + k14LET[slot].toLowerCase();
      ids.push(id);
      d.shapes.push(sRect(id, x, y, 200, 100, { weight: 2, label: k14LET[slot] }));
    });
    d.shapes.push(sRect(null, 20, 134, 620, 62, { fill: 'none', weight: 1 }));
    d.shapes.push(sText(330, 165, 'Corridor', { anchor: 'middle', size: 14 }));
    d.shapes.push(sNorth(675, 50, 14));
    const slotOf = {}; order.forEach(function (ui, slot) { slotOf[ui] = slot; });
    const legend = k14Md(['Space', 'Use'], order.map(function (ui, slot) { return [k14LET[slot], uses[ui].text]; }));
    return hot({
      prompt: 'The plan shows six spaces of a building, lettered A to F. The uses are:\n\n' + legend + '\nUse only these simplified rules (adapted for this problem).\n\n' + k14Rules2 + '\nClick the space that must be classified in Group ' + askG + '.',
      drawing: d, answer: ['room-' + k14LET[slotOf[askK]].toLowerCase()],
      hints: ['Classify each lettered space with the rules, using the numbers in its description, before you look for Group ' + askG + '.', 'Only one space falls in Group ' + askG + '; the others fall in five different groups.'],
      why: 'Applying the rules to the six uses gives: ' + order.map(function (ui, slot) { return k14LET[slot] + ' (' + uses[ui].text + ') is Group ' + uses[ui].g; }).join('; ') + '. So the space to click is ' + k14LET[slotOf[askK]] + '.',
      meta: { kind: 'hot-uses', uses: order.map(function (ui, slot) { return { room: 'room-' + k14LET[slot].toLowerCase(), text: uses[ui].text, g: uses[ui].g }; }), ask: askG } });
  };

  // ===== C14-03: construction types and fire-resistance ratings =====
  // invented table of required ratings (hours): frame, exterior bearing wall, floor, roof
  const k14T3 = { 'I-A': [3, 3, 2, 1.5], 'I-B': [2, 2, 2, 1], 'II-A': [1, 1, 1, 1], 'II-B': [0, 0, 0, 0], 'III-A': [1, 2, 1, 1], 'III-B': [0, 2, 0, 0], 'V-A': [1, 1, 1, 1], 'V-B': [0, 0, 0, 0] };
  const k14E3 = ['Primary structural frame', 'Exterior bearing wall', 'Floor construction', 'Roof construction'];
  // invented limits for Group B from least to most protected type: height (ft), stories, area per story (ft2)
  const k14Ty = ['V-B', 'V-A', 'III-B', 'II-B', 'II-A', 'I-B'], k14TyH = [40, 50, 55, 75, 85, 160], k14TyS = [2, 3, 4, 5, 6, 11], k14TyA = [12000, 18000, 20000, 24000, 36000, 60000];

  // a section through a two-story building with clickable zones on the elements of structure
  function k14Section(ids) {
    const d = dw(700, 360, 'Section through a two-story building (not to scale)');
    d.shapes.push(sLine(30, 320, 560, 320, { weight: 2 }));
    d.shapes.push(sRect(null, 70, 80, 24, 240, { fill: 'cmu', weight: 2 }));
    d.shapes.push(sRect(null, 94, 200, 466, 20, { fill: 'concrete', weight: 2 }));
    d.shapes.push(sRect(null, 70, 80, 490, 20, { fill: 'concrete', weight: 2 }));
    d.shapes.push(sRect(null, 330, 220, 20, 100, { fill: 'cmu', weight: 2 }));
    d.shapes.push(sRect(null, 330, 100, 20, 100, { fill: 'cmu', weight: 2 }));
    d.shapes.push(sRect(null, 520, 100, 20, 220, { fill: 'steel', weight: 2 }));
    d.shapes.push(sZone(ids.extwall, 70, 230, 24, 80));
    d.shapes.push(sZone(ids.floor, 104, 200, 200, 20));
    d.shapes.push(sZone(ids.roof, 104, 80, 200, 20));
    d.shapes.push(sZone(ids.intwall, 330, 230, 20, 80));
    d.shapes.push(sZone(ids.frame, 520, 230, 20, 80));
    d.shapes.push(sText(570, 90, 'Roof', { size: 14 })); d.shapes.push(sArrow(568, 90, 545, 90, { weight: 1 }));
    d.shapes.push(sText(570, 210, 'Floor', { size: 14 })); d.shapes.push(sArrow(568, 210, 545, 210, { weight: 1 }));
    d.shapes.push(sText(560, 270, 'Column', { size: 14 })); d.shapes.push(sArrow(558, 270, 545, 270, { weight: 1 }));
    d.shapes.push(sText(360, 300, 'Interior bearing wall', { size: 14 })); d.shapes.push(sArrow(358, 300, 352, 292, { weight: 1 }));
    d.shapes.push(sText(106, 340, 'Exterior bearing wall', { size: 14 })); d.shapes.push(sArrow(150, 332, 94, 300, { weight: 1 }));
    return d;
  }

  G['C14-03'] = function (r) {
    const kind = r.pick(['rating', 'schedule', 'least', 'hot']);
    if (kind === 'rating' || kind === 'schedule') {
      const types = Object.keys(k14T3), tp = r.pick(types), row = k14T3[tp];
      const spr = r.rand() < 0.65, redF = r.pick([0.5, 1]), minF = r.pick([0.5, 1]), redR = r.pick([0.5, 1]);
      const req = function (k) { if (!spr) return row[k]; return k === 2 ? Math.max(minF, row[k] - redF) : k === 3 ? Math.max(0, row[k] - redR) : row[k]; };
      const shown = k14Take(r, types.filter(function (t) { return t !== tp; }), 2).concat([tp]);
      const order = r.shuffle(shown);
      const tab = k14Md(['Type', 'Frame (h)', 'Exterior bearing wall (h)', 'Floor (h)', 'Roof (h)'], order.map(function (t) { return [t].concat(k14T3[t].map(String)); }));
      const rule = spr ? ' The building is sprinklered throughout. Where a building is sprinklered throughout, the floor rating in the table may be reduced by ' + redF + ' h, but not below ' + minF + ' h, and the roof rating may be reduced by ' + redR + ' h, but not below 0 h; the frame and wall ratings are not reduced.' :
        ' The building is not sprinklered, so the table values apply without reduction.';
      if (kind === 'rating') {
        const k = r.pick(spr ? [2, 3] : [0, 1, 2, 3]);
        return num({
          prompt: 'The table below gives the required fire-resistance rating of building elements by type of construction (invented values, adapted for this problem).\n\n' + tab + '\nA Group B office building is Type ' + tp + '.' + rule + ' How many hours of fire resistance does the ' + k14E3[k].toLowerCase() + ' require? Give your answer in hours.',
          answer: req(k), tol: '0', unit: 'hours',
          hints: ['Find the row for Type ' + tp + ' and read the column for the ' + k14E3[k].toLowerCase() + '.', spr ? 'Apply the sprinkler reduction to that value, and do not go below the minimum the rule gives.' : 'The building has no sprinklers, so no reduction applies.'],
          why: 'Type ' + tp + ' has ' + k14T3[tp][k] + ' h for the ' + k14E3[k].toLowerCase() + ' in the table.' +
            (spr && k >= 2 ? ' With sprinklers throughout the rule allows a reduction of ' + (k === 2 ? redF : redR) + ' h but not below ' + (k === 2 ? minF : 0) + ' h, so the requirement is max(' + (k === 2 ? minF : 0) + ', ' + k14T3[tp][k] + ' \u2212 ' + (k === 2 ? redF : redR) + ') = ' + req(k) + ' h.' : ' No reduction applies, so the requirement is ' + req(k) + ' h.'),
          meta: { kind: kind, type: tp, row: row, spr: spr, redF: redF, minF: minF, redR: redR, k: k } });
      }
      const blanks = [0, 1, 2, 3].map(function (k) { return [k14E3[k], String(row[k]), { v: req(k), tol: 0 }]; });
      const mx = Math.max.apply(null, [0, 1, 2, 3].map(req)), cnt = [0, 1, 2, 3].filter(function (k) { return req(k) >= 1; }).length;
      blanks.push(['Highest rating required of any element (h)', '', { v: mx, tol: 0 }]);
      blanks.push(['Number of these elements that require at least 1 h', '', { v: cnt, tol: 0 }]);
      return tb({
        prompt: 'The table below gives the required fire-resistance ratings by type of construction (invented values, adapted for this problem).\n\n' + tab + '\nA Group B office building is Type ' + tp + '.' + rule +
          ' Complete the schedule of required ratings for the building: the rating each element needs, in hours, then the highest of the four ratings and how many of the four elements need at least 1 h.',
        header: ['Element', 'Table rating for Type ' + tp + ' (h)', 'Required rating (h)'], rows: blanks,
        hints: ['Start from the Type ' + tp + ' row of the table.', spr ? 'Reduce only the floor and roof ratings, by the amounts the rule gives, and respect the minimums.' : 'With no sprinklers, the required ratings equal the table ratings.'],
        why: 'The Type ' + tp + ' row gives ' + row.join(', ') + ' h for the frame, wall, floor and roof.' + (spr ? ' The floor is reduced to max(' + minF + ', ' + row[2] + ' \u2212 ' + redF + ') = ' + req(2) + ' h and the roof to max(0, ' + row[3] + ' \u2212 ' + redR + ') = ' + req(3) + ' h.' : ' With no sprinklers they stay as listed.') +
          ' The required ratings are ' + [0, 1, 2, 3].map(req).join(', ') + ' h; the highest is ' + mx + ' h and ' + cnt + ' of the four elements need at least 1 h.',
        meta: { kind: kind, type: tp, row: row, spr: spr, redF: redF, minF: minF, redR: redR } });
    }
    if (kind === 'least') {
      const st = r.int(0, 1), idx = [0, 1, 2, 3, 4].map(function (i) { return i + st; });
      const am = r.pick([0.8, 1, 1.2, 1.5]);
      const Hs = idx.map(function (i) { return k14TyH[i]; }), Ss = idx.map(function (i) { return k14TyS[i]; }), As = idx.map(function (i) { return Math.round(k14TyA[i] * am / 500) * 500; });
      const kk = r.int(1, 4), bind = r.int(0, 2);
      const lo = [Hs[kk - 1], Ss[kk - 1], As[kk - 1]], hi = [Hs[kk], Ss[kk], As[kk]];
      const val = [0, 1, 2].map(function (c) {
        if (c === bind) { if (c === 1) { if (hi[1] <= lo[1]) again(); return r.int(lo[1] + 1, hi[1]); } const q = lo[c] + (hi[c] - lo[c]) * r.step(0.2, 1, 0.1); return c === 0 ? Math.round(q) : Math.round(q / 100) * 100; }
        const lowv = c === 1 ? Math.max(1, lo[1] - 1) : lo[c] * 0.4; return c === 1 ? r.int(lowv, Math.min(hi[1], lo[1])) : (c === 0 ? Math.round(lowv + (lo[c] - lowv) * r.rand()) : Math.round((lowv + (lo[c] - lowv) * r.rand()) / 100) * 100);
      });
      const pass = function (j) { return val[0] <= Hs[j] && val[1] <= Ss[j] && val[2] <= As[j]; };
      let right = -1; for (let j = 0; j < 5; j++) if (pass(j)) { right = j; break; }
      if (right < 1 || right > 4) again();
      const shown = k14Take(r, [0, 1, 2, 3, 4].filter(function (j) { return j !== right; }), 3);
      if (!shown.some(function (j) { return j < right; }) || !shown.some(function (j) { return j > right; })) again();
      const reason = function (j) {
        if (j > right) return 'it meets every limit but is more protected, and so more costly, than necessary.';
        const f = []; if (val[0] > Hs[j]) f.push('the ' + val[0] + '-ft height exceeds its ' + Hs[j] + ' ft'); if (val[1] > Ss[j]) f.push(val[1] + ' stories exceeds its ' + Ss[j]); if (val[2] > As[j]) f.push('the ' + fmtc(val[2], 0) + ' ft\u00b2 story exceeds its ' + fmtc(As[j], 0) + ' ft\u00b2');
        return 'it fails a limit: ' + f.join(' and ') + '.';
      };
      const tab = k14Md(['Type', 'Height (ft)', 'Stories', 'Area per story (ft\u00b2)'], idx.map(function (i, j) { return ['Type ' + k14Ty[i], String(Hs[j]), String(Ss[j]), fmtc(As[j], 0)]; }));
      return k14Mc(r, {
        prompt: 'The table below lists, from the least protected type to the most protected, the invented limits for a Group B building (adapted for this problem; no increases apply). A designer proposes an office building ' + val[0] + ' ft high with ' + val[1] + ' stories above grade and ' + fmtc(val[2], 0) + ' ft\u00b2 on its largest story.\n\n' + tab +
          '\nWhich is the least protected type of construction that permits the building?',
        right: 'Type ' + k14Ty[idx[right]], wrong: shown.map(function (j) { return { t: 'Type ' + k14Ty[idx[j]], why: reason(j) }; }),
        hints: ['A type permits the building only if all three limits (height, stories and area) are at least as large as the design\u2019s values.', 'Start from the least protected type and move down the table until all three limits are met.'],
        why: 'Check the types from the least protected: the first type whose height, stories and area limits are all at least ' + val[0] + ' ft, ' + val[1] + ' stories and ' + fmtc(val[2], 0) + ' ft\u00b2 is Type ' + k14Ty[idx[right]] + '.',
        meta: { kind: kind, types: idx.map(function (i) { return k14Ty[i]; }), H: Hs, S: Ss, A: As, design: val, right: 'Type ' + k14Ty[idx[right]] } });
    }
    // hot: click the element of structure with the highest required rating
    const els = ['frame', 'extwall', 'intwall', 'floor', 'roof'], nm = { frame: 'Column (primary frame)', extwall: 'Exterior bearing wall', intwall: 'Interior bearing wall', floor: 'Floor construction', roof: 'Roof construction' };
    const rt = {}, vals = [0, 1, 1.5, 2, 3];
    els.forEach(function (e) { rt[e] = r.pick(vals); });
    const mx = Math.max.apply(null, els.map(function (e) { return rt[e]; })), top = els.filter(function (e) { return rt[e] === mx; });
    if (top.length !== 1 || mx < 1) again();
    const ids = {}; els.forEach(function (e) { ids[e] = e; });
    return hot({
      prompt: 'The section below shows a two-story building: an exterior bearing wall at the left, a floor, a roof, an interior bearing wall and a steel column. The invented table gives the fire-resistance rating that each element requires for this building\u2019s type of construction.\n\n' +
        k14Md(['Element', 'Required rating (h)'], r.shuffle(els).map(function (e) { return [nm[e], String(rt[e])]; })) + '\nClick the element that needs the highest fire-resistance rating under this table.',
      drawing: k14Section(ids), answer: top,
      hints: ['Read the rating for every element from the table before you look at the section.', 'Match each name in the table to the element it labels on the section, and choose the one with the largest number of hours.'],
      why: 'The ratings are ' + els.map(function (e) { return nm[e].toLowerCase() + ' ' + rt[e] + ' h'; }).join(', ') + '. The highest is ' + mx + ' h, for the ' + nm[top[0]].toLowerCase() + ', which is the element to click.',
      meta: { kind: 'hot-section', ratings: rt } });
  };
