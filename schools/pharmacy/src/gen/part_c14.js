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
  const k14Hrs = function (h) { return String(h) + ' h'; };
  const k14Dist = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  const k14Take = function (r, arr, n) { return r.shuffle(arr).slice(0, n); };
  // a multiple-choice item from the right text and three {t, why} wrong texts; the solution names each by its content
  function k14Mc(r, o) {
    const wr = o.wrong.map(function (w) { return w.t; });
    return mc(r, { prompt: o.prompt, right: o.right, wrong: wr, hints: o.hints, meta: o.meta,
      why: o.why + ' ' + o.wrong.map(function (w) { return '\u201c' + w.t.replace(/[.]$/, '') + '\u201d is wrong: ' + w.why; }).join(' ') });
  }
  // a list in words: 'a', 'a and b', 'a, b and c'
  const k14And = function (a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };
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
        { t: 'The AHJ is the project\u2019s general contractor, who decides which provisions of the code apply to the work.', why: 'the contractor must follow the code and does not enforce it or decide which provisions apply.' }] },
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
      right: 'Ask the plan reviewer for the code section and intent behind the comment and, if the disagreement remains, take it to the building official for a written interpretation or use the jurisdiction\u2019s appeal process.',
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
        [[ed1, 1], 'the county\u2019s original adoption (Ordinance A with Amendment Set 1), which a later ordinance had already replaced when the application was deemed complete'],
        [[ed2, 2], 'a mix of the newest edition with the old amendment set; each amendment set goes with the edition it amends'],
        [[ed1, 3], 'a mix of the older edition with the newer amendment set; each amendment set goes with the edition it amends']];
      const seen = {}; seen[lab(right)] = 1;
      const wr = [];
      cands.forEach(function (q) { const t = lab(q[0]); if (!seen[t]) { seen[t] = 1; wr.push({ t: t, why: 'it is ' + q[1] + '.' }); } });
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
        prompt: 'The Eastbrook Building Department (an invented office) reviews the permit application for ' + proj + ' as follows. A completeness check takes ' + C0 + ' working days, and then the first plan review takes ' + R1 +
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
      why: 'The part from ' + usd(500000, 0) + ' to ' + usd(Math.min(V, 2000000), 0) + ' is ' + fmtc(u1, 0) + ' thousands (rounded up), so it costs ' + fmtc(u1, 0) + ' \u00d7 ' + usd(r1) + ' = ' + usd(u1 * r1) + '.' +
        (u2 ? ' The part above ' + usd(2000000, 0) + ' is ' + fmtc(u2, 0) + ' thousands, which cost ' + usd(u2 * r2) + '.' : ' Nothing is above ' + usd(2000000, 0) + '.') +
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
      return { desc: 'a dining room that will hold ' + N + ' people at tables', right: big ? 'A' : 'B', m: { N: N }, ok: big ? 'a dining space for ' + N + ' people, which is 50 or more, is assembly' : 'a dining space for ' + N + ' people, which is fewer than 50, is business',
        wrong: [[big ? 'B' : 'A', big ? 'read the threshold the wrong way: ' + N + ' people is 50 or more, so the space is assembly' : 'read the threshold the wrong way: ' + N + ' people is fewer than 50, so the space is business'], ['M', 'treated the sale of meals as the sale of goods to the public'], ['S', 'classified the space by the food stored in its kitchen']] };
    }
    if (fam === 'school') {
      const N = r.pick([3, 4, 5, 8, 10, 14, 18]), H = r.pick([4, 6, 9, 15, 20, 28]), isE = N >= 6 && H > 12;
      return { desc: 'a tutoring center that gives lessons in grades 3 to 8 to ' + N + ' students for ' + H + ' hours per week', right: isE ? 'E' : 'B', m: { N: N, H: H },
      ok: isE ? 'instruction of ' + N + ' students (6 or more) for ' + H + ' hours per week (more than 12) through grade 12 is educational' : (N < 6 ? 'instruction of only ' + N + ' students is fewer than the 6 that Group E needs, so it is business' : 'instruction for ' + H + ' hours per week is not more than 12, so it is business'),
        wrong: [[isE ? 'B' : 'E', isE ? 'applied the exception for fewer people or fewer hours, but ' + N + ' students for ' + H + ' hours meets both thresholds' : 'chose Group E although ' + (N < 6 ? N + ' students is fewer than the 6 that the rule needs' : H + ' hours per week is not more than 12')], ['A', 'treated a classroom as a place of assembly'], ['M', 'treated paid lessons as sales to the public']] };
    }
    if (fam === 'lodging') {
      const U = r.pick([1, 2, 3, 6, 10, 24]), stay = r.pick(['2 nights', '1 week', '12 months', '6 months', '3 nights']), tr = stay === '2 nights' || stay === '1 week' || stay === '3 nights';
      const right = tr ? 'R-1' : U >= 3 ? 'R-2' : 'R-3';
      const pool = ['R-1', 'R-2', 'R-3', 'B'].filter(function (g) { return g !== right; });
      const why = { 'R-1': 'used the transient group although the stays are 30 days or longer', 'R-2': 'counted the building as apartments although ' + (tr ? 'the stays are under 30 days' : 'it has fewer than three units'), 'R-3': 'used the one- or two-dwelling group although ' + (tr ? 'the stays are under 30 days' : 'there are three or more units'), B: 'classified it as offices and ignored that people sleep there' };
      return { desc: 'a building with ' + U + ' ' + (U === 1 ? 'unit' : 'units') + ' where people sleep, rented for typical stays of ' + stay, right: right, m: { U: U, stay: stay },
        ok: tr ? 'sleeping units rented for stays of ' + stay + ' (fewer than 30 days) are transient residential' : (U >= 3 ? U + ' dwelling units rented for stays of 30 days or longer are apartments' : 'one or two dwelling units rented for stays of 30 days or longer are a one- or two-dwelling building'),
        wrong: pool.map(function (g) { return [g, why[g]]; }) };
    }
    if (fam === 'store') {
      const pub = r.rand() < 0.5;
      return { desc: pub ? 'a building-supply business with a showroom floor where the public picks out and buys tile and fixtures' : 'a building-supply business that keeps tile and fixtures on racks and ships orders that customers place by phone, with no sales floor and no display',
        right: pub ? 'M' : 'S', m: { pub: pub }, ok: pub ? 'goods displayed and sold to the public on a sales floor are mercantile' : 'goods kept on racks and shipped, with no display or sales floor, are storage', wrong: [[pub ? 'S' : 'M', pub ? 'looked only at the racks and ignored the public sales floor' : 'treated any sale of goods as mercantile although the goods are not displayed or sold on a sales floor'], ['F', 'confused handling products with making them'], ['B', 'classified it by its sales office']] };
    }
    const mk = r.rand() < 0.5;
    return { desc: mk ? 'a shop where ' + r.pick([6, 9, 12]) + ' workers assemble and repair cabinets from purchased parts' : 'an office where ' + r.pick([6, 9, 12]) + ' designers draw cabinets on computers', right: mk ? 'F' : 'B', m: { mk: mk }, ok: mk ? 'assembling and repairing products is factory use' : 'drawing designs on computers is professional office work, which is business',
      wrong: [[mk ? 'B' : 'F', mk ? 'treated the shop as an office although products are assembled and repaired there' : 'confused designing products with making them'], [mk ? 'S' : 'M', mk ? 'treated the parts on hand as the main use' : 'treated the cabinets that are designed as goods sold to the public'], ['A', 'treated the workers as a gathering of people']] };
  }
  const k14Pieces = [['A', 'banquet room for N people', function (r) { return r.pick([60, 80, 120, 180]); }], ['B', 'dental clinic where patients go home the same day', null], ['B', 'insurance office', null], ['B', 'meeting room for N people', function (r) { return r.pick([20, 30, 40]); }],
    ['E', 'classroom for 24 children in grades 1 to 6, used 25 hours per week', null], ['F', 'workshop where staff assemble and repair furniture', null], ['M', 'gift shop with a public sales floor', null], ['S', 'storage room for goods that are not sold to the public', null],
    ['R-1', 'guest rooms rented by the night', null], ['R-2', '12 apartments rented on 12-month leases', null]];

  G['C14-02'] = function (r) {
    const kind = r.pick(['classify', 'classify', 'accessory', 'accessory', 'mixed', 'hot']);
    if (kind === 'classify') {
      const fam = r.pick(['dining', 'school', 'lodging', 'store', 'shop']), u = k14Use(r, fam);
      const wr = k14Take(r, u.wrong, 3).map(function (w) { return { t: k14GN[w[0]], why: 'it ' + w[1] + '.' }; });
      return k14Mc(r, {
        prompt: 'Use only these simplified rules (adapted for this problem; the adopted code governs real projects) to classify the main use of the space described.\n\n' + k14Rules2 + '\nThe space is ' + u.desc + '. Which occupancy group applies?',
        right: k14GN[u.right], wrong: wr,
        hints: ['Find the rule that names the activity first, then test its threshold (the number of people, the hours or the length of stay).', 'Check the number in the description against the threshold in the rule, and note which side of it the space falls on.'],
        why: 'The rules put this use in ' + k14GN[u.right] + ': ' + u.ok + '. The tempting alternatives each carry an error:',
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
        prompt: 'A story of a building (invented) holds three occupancies that are separated from one another. The table lists the actual area of each occupancy on the story and the allowable area per story for its group in the building\u2019s construction type (invented values). Under the separated-occupancies method, the story complies when the sum of the ratios of actual area to allowable area is no more than 1. Fill in each occupancy\u2019s share of the total story area, in percent, and its ratio of actual area to allowable area; then find the total actual area and the sum of the ratios. Round every share and ratio to two decimal places, and add the rounded ratios. Enter 1 if the story complies and 0 if it does not.',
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
    const kind = r.pick(['rating', 'rating', 'schedule', 'least', 'hot']);
    if (kind === 'rating' || kind === 'schedule') {
      const types = Object.keys(k14T3), tp = r.pick(types), row = k14T3[tp];
      const spr = r.rand() < 0.65, redF = r.pick([0.5, 1]), minF = r.pick([0.5, 1]), redR = r.pick([0.5, 1]);
      if (spr && row[2] < minF) again(); // a table rating that is already below the minimum is not raised by the reduction rule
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
        const f = []; if (val[0] > Hs[j]) f.push('the ' + val[0] + '-ft height exceeds its ' + Hs[j] + '-ft limit'); if (val[1] > Ss[j]) f.push('the ' + val[1] + ' stories exceed its ' + Ss[j] + '-story limit'); if (val[2] > As[j]) f.push('the ' + fmtc(val[2], 0) + ' ft\u00b2 story exceeds its ' + fmtc(As[j], 0) + ' ft\u00b2 limit');
        return 'it fails a limit, because ' + k14And(f) + '.';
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

  // ===== C14-04: allowable height and area =====
  // a site plan: a building with an open-space strip on each side; sides = {north: {w: ft, label}, east: ..., south: ..., west: ...}; ids true makes the strips clickable
  function k14Front(sides, ids) {
    const d = dw(700, 345, 'Site plan: open space around a building (not to scale)');
    const bx = 260, by = 112, bw = 180, bh = 110;
    const th = function (w) { return Math.max(24, Math.min(84, w * 2.4)); };
    const tN = th(sides.north.w), tS = th(sides.south.w), tE = th(sides.east.w), tW = th(sides.west.w);
    d.shapes.push(sRect(ids ? 'north-side' : null, bx, by - tN, bw, tN, { fill: 'none', weight: 1 }));
    d.shapes.push(sRect(ids ? 'south-side' : null, bx, by + bh, bw, tS, { fill: 'none', weight: 1 }));
    d.shapes.push(sRect(ids ? 'east-side' : null, bx + bw, by, tE, bh, { fill: 'none', weight: 1 }));
    d.shapes.push(sRect(ids ? 'west-side' : null, bx - tW, by, tW, bh, { fill: 'none', weight: 1 }));
    d.shapes.push(sRect(null, bx, by, bw, bh, { fill: 'dark', weight: 3 }));
    d.shapes.push(sText(bx + bw / 2, by + bh / 2, 'Building', { anchor: 'middle', size: 14 }));
    d.shapes.push(sText(bx + bw / 2, by - tN - 12, sides.north.label + ', ' + sides.north.w + ' ft', { anchor: 'middle', size: 14 }));
    d.shapes.push(sText(bx + bw / 2, by + bh + tS + 12, sides.south.label + ', ' + sides.south.w + ' ft', { anchor: 'middle', size: 14 }));
    d.shapes.push(sText(bx + bw + tE + 8, by + bh / 2, sides.east.label + ',', { size: 14 }));
    d.shapes.push(sText(bx + bw + tE + 8, by + bh / 2 + 18, sides.east.w + ' ft', { size: 14 }));
    d.shapes.push(sText(bx - tW - 8, by + bh / 2, sides.west.label + ',', { anchor: 'end', size: 14 }));
    d.shapes.push(sText(bx - tW - 8, by + bh / 2 + 18, sides.west.w + ' ft', { anchor: 'end', size: 14 }));
    d.shapes.push(sNorth(660, 50, 14));
    return d;
  }
  const k14Open = ['Public street', 'Public alley', 'Open yard'];
  // a design that needs the type at index kk: AH, AS, AA are the allowable height, stories and area of each type (increasing); bind is the binding limit
  function k14Design(r, AH, AS, AA, kk, bind) {
    const lo = [AH[kk - 1], AS[kk - 1], AA[kk - 1]], hi = [AH[kk], AS[kk], AA[kk]], v = [0, 0, 0];
    for (let c = 0; c < 3; c++) {
      if (c === bind) {
        if (hi[c] - lo[c] < (c === 2 ? 300 : 1)) again();
        v[c] = c === 1 ? r.int(lo[c] + 1, hi[c]) : c === 0 ? Math.floor(lo[c] + 1 + r.rand() * (hi[c] - lo[c] - 1)) : Math.ceil((lo[c] + (hi[c] - lo[c]) * r.step(0.2, 0.9, 0.1)) / 100) * 100;
      } else v[c] = c === 1 ? r.int(Math.max(1, lo[c] - 1), lo[c]) : c === 0 ? Math.round(lo[c] * r.step(0.6, 1, 0.05)) : Math.round(lo[c] * r.step(0.4, 1, 0.05) / 100) * 100;
    }
    return v;
  }

  G['C14-04'] = function (r) {
    const kind = r.pick(['area', 'stories', 'stories', 'type', 'hot']);
    if (kind === 'area' || kind === 'hot') {
      const L = r.step(120, 260, 10), Wd = r.step(70, 160, 10), P = 2 * (L + Wd);
      const q = { north: [L], south: [L], east: [Wd], west: [Wd] };
      const names = ['north', 'east', 'south', 'west'], sd = {};
      if (kind === 'hot') {
        const win = r.pick(names);
        names.forEach(function (n) { sd[n] = { len: q[n][0], w: n === win ? r.int(20, 40) : r.int(4, 18), label: r.pick(k14Open) }; });
        const nonq = names.filter(function (n) { return n !== win; });
        return hot({
          prompt: 'The site plan below shows a building with the open space or public way on each of its four sides; the width of each is written beside it. In this problem a side counts as open frontage when it faces a public way or open space that is at least 20 ft wide, measured at right angles to the side. Click the side of the building that qualifies as open frontage.',
          drawing: k14Front(sd, true), answer: [win + '-side'],
          hints: ['Compare the width written beside each side with the 20-ft minimum.', 'Only the side whose open space is at least 20 ft wide counts, whatever kind of space it is.'],
          why: 'The widths are ' + names.map(function (n) { return n + ' ' + sd[n].w + ' ft'; }).join(', ') + '. Only the ' + win + ' side has a width of at least 20 ft (' + sd[win].w + ' ft), so it is the open frontage. The other sides are ' + nonq.map(function (n) { return sd[n].w; }).join(', ') + ' ft wide, under the 20-ft minimum.',
          meta: { kind: 'hot-frontage', widths: { north: sd.north.w, east: sd.east.w, south: sd.south.w, west: sd.west.w } } });
      }
      names.forEach(function (n) { sd[n] = { len: q[n][0], w: r.pick([6, 10, 14, 22, 25, 30, 36, 45]), label: r.pick(k14Open) }; });
      const qual = names.filter(function (n) { return sd[n].w >= 20; });
      const F = qual.reduce(function (t, n) { return t + sd[n].len; }, 0);
      if (!qual.length || F / P < 0.3) again();
      const Wavg = qual.reduce(function (t, n) { return t + sd[n].len * Math.min(sd[n].w, 30); }, 0) / F;
      const fp = roundTo(F / P, 3), Wr = roundTo(Wavg, 3), If = roundTo((fp - 0.25) * Wr / 30, 3);
      const Is = r.pick([0, 2]), a = L * Wd; // the one story is the whole footprint, so the story area follows from the plan dimensions
      const At = Math.round(a / ((1 + If + Is) * r.step(0.7, 1.3, 0.05)) / 500) * 500;
      if (At < 3000 || At > 40000) again();
      const Aa = roundTo(At * (1 + If + Is), 0), mg = Aa - a;
      const tl = Math.max(1, k14Up(At * 0.0012));
      if (Math.abs(mg) < Math.max(200, 4 * tl)) again();
      const rows = [['Perimeter $P$ (ft)', { v: P, tol: 0 }], ['Frontage length $F$ on sides at least 20 ft wide (ft)', { v: F, tol: 0 }], ['$F/P$', { v: fp, tol: 0.0005 }],
        ['Width $W$ (ft): the average width of the qualifying sides weighted by length, each side counted as no more than 30 ft', { v: Wr, tol: 0.0005 }], ['Frontage increase $I_f$', { v: If, tol: 0.001 }],
        ['Allowable area per story $A_a$ (ft\u00b2)', { v: Aa, tol: tl }], ['Does the story comply (its area is no more than $A_a$)? Enter 1 for yes, 0 for no', { v: mg >= 0 ? 1 : 0, tol: 0 }]];
      return tb({
        prompt: 'A one-story Group B building ' + L + ' ft by ' + Wd + ' ft has the open space and public ways below on its four sides (invented site).' + fig(k14Front(sd, false)) +
          'Use $I_f = \\left(\\dfrac{F}{P} - 0.25\\right)\\dfrac{W}{30}$, where $F$ is the length of perimeter that faces a public way or open space at least 20 ft wide, $P$ is the perimeter and $W$ is the average width of those open spaces, weighted by the length of each side and with each width taken as no more than 30 ft. The tabular area is $A_t$ = ' + fmtc(At, 0) +
          ' ft\u00b2 (invented), the sprinkler increase is $I_s$ = ' + (Is ? '2.0 (sprinklered throughout)' : '0 (not sprinklered)') + ', and $A_a = A_t(1 + I_f + I_s)$. The building has one story, which fills the whole ' + L + ' ft by ' + Wd + ' ft plan, so the story is ' + fmtc(a, 0) + ' ft\u00b2. Fill in each step. Round $F/P$, $W$ and $I_f$ to three decimal places and carry the rounded values forward; round the areas to the nearest whole ft\u00b2.',
        header: ['Step', 'Value'], rows: rows,
        hints: ['The perimeter is twice the sum of the two dimensions; the frontage $F$ adds the lengths of the sides whose open space is at least 20 ft wide.', 'Weight each qualifying width (capped at 30 ft) by its side length to get $W$, then use the formula for $I_f$ and finish with $A_a$.'],
        why: '$P = 2(' + L + ' + ' + Wd + ') = ' + P + '$ ft. The qualifying sides are ' + qual.join(', ') + ', so $F = ' + F + '$ ft and $F/P = ' + fx(fp, 3) + '$. $W$ = ' + fx(Wr, 3) + ' ft. $I_f = (' + fx(fp, 3) + ' - 0.25)(' + fx(Wr, 3) + '/30) = ' + fx(If, 3) + '$. $A_a = ' + fmtc(At, 0) + '(1 + ' + fx(If, 3) + ' + ' + Is + ') = ' + fmtc(Aa, 0) + '$ ft\u00b2. The story is ' + fmtc(a, 0) + ' ft\u00b2, which is ' + fmtc(Math.abs(mg), 0) + ' ft\u00b2 ' + (mg >= 0 ? 'under' : 'over') + ' the allowable area, so it ' + (mg >= 0 ? 'complies' : 'does not comply') + '.',
        meta: { kind: kind, L: L, W: Wd, sides: sd, At: At, Is: Is, a: a } });
    }
    if (kind === 'stories') {
      const S = r.int(2, 6), H = r.pick([45, 50, 55, 65, 75, 85]), h1 = r.pick([14, 16, 18]), hf = r.pick([11, 12, 12.5, 13]);
      const ls = S + 1, lh = H + 20, byH = 1 + k14Dn((lh - h1) / hf), ans = Math.min(ls, byH);
      if (byH === ls) again();
      return num({
        prompt: 'A Group B building will be sprinklered throughout. The invented limits for its construction type are an allowable height of ' + H + ' ft and ' + S + ' stories above grade plane. Because the building is sprinklered throughout, the limits increase by 20 ft in height and 1 story. The first story is ' + fx(h1, 0) + ' ft high and every story above it is ' + hf +
          ' ft high (building height is measured from grade plane to the roof, so the first story adds ' + fx(h1, 0) + ' ft and each story above it adds ' + hf + ' ft). The building must satisfy both the height limit and the story limit. What is the greatest whole number of stories the designer may build above grade?',
        answer: ans, tol: '0', unit: 'stories',
        hints: ['Apply the sprinkler increase to both limits, then check each limit separately.', 'For the height limit, subtract the first story\u2019s height from the allowable height and divide by the typical story height, rounding down.'],
        why: 'With sprinklers the limits are ' + ls + ' stories and ' + lh + ' ft. Height allows 1 + \u230a(' + lh + ' \u2212 ' + h1 + ')/' + hf + '\u230b = 1 + ' + (byH - 1) + ' = ' + byH + ' stories. The story limit allows ' + ls + '. The smaller governs: ' + ans + ' stories.',
        meta: { kind: kind, S: S, H: H, h1: h1, hf: hf } });
    }
    // type: the least restrictive type of four that permits a design, with the sprinkler and frontage increases
    const st = r.int(0, 2), idx = [0, 1, 2, 3].map(function (i) { return i + st; }), spr = r.rand() < 0.6, If = r.step(0.1, 0.6, 0.05), Is = spr ? 2 : 0;
    const Hs = idx.map(function (i) { return k14TyH[i]; }), Ss = idx.map(function (i) { return k14TyS[i]; }), As = idx.map(function (i) { return k14TyA[i]; });
    const AH = Hs.map(function (x) { return x + (spr ? 20 : 0); }), AS = Ss.map(function (x) { return x + (spr ? 1 : 0); }), AA = As.map(function (x) { return x * (1 + If + Is); });
    const kk = r.int(1, 3), bind = r.int(0, 2), val = k14Design(r, AH, AS, AA, kk, bind);
    const pass = function (j) { return val[0] <= AH[j] && val[1] <= AS[j] && val[2] <= AA[j]; };
    let right = -1; for (let j = 0; j < 4; j++) if (pass(j)) { right = j; break; }
    if (right !== kk) again();
    const reason = function (j) {
      if (j > right) return 'it meets every limit but is more protected than necessary, so it is not the least restrictive.';
      const f = []; if (val[0] > AH[j]) f.push('the ' + val[0] + '-ft height exceeds its ' + AH[j] + '-ft limit'); if (val[1] > AS[j]) f.push('the ' + val[1] + ' stories exceed its ' + AS[j] + '-story limit'); if (val[2] > AA[j]) f.push('the ' + fmtc(val[2], 0) + ' ft\u00b2 story exceeds its allowable ' + fmtc(AA[j], 0) + ' ft\u00b2');
      return 'it fails, because ' + k14And(f) + '.';
    };
    const tab = k14Md(['Type', 'Height (ft)', 'Stories', 'Tabular area per story (ft\u00b2)'], idx.map(function (i, j) { return ['Type ' + k14Ty[i], String(Hs[j]), String(Ss[j]), fmtc(As[j], 0)]; }));
    return k14Mc(r, {
      prompt: 'The invented table below gives the tabular limits for a Group B building. ' + (spr ? 'The building is sprinklered throughout, which adds 1 story and 20 ft to the height and adds $I_s = 2.0$ to the area factor.' : 'The building is not sprinklered, so no sprinkler increases apply.') +
        ' The frontage increase is $I_f = ' + fx(If, 2) + '$, and the allowable area per story is $A_a = A_t(1 + I_f + I_s)$.\n\n' + tab + '\nThe design is ' + val[0] + ' ft high with ' + val[1] + ' stories and ' + fmtc(val[2], 0) + ' ft\u00b2 on each story. Which is the least restrictive of these types that permits the design?',
      right: 'Type ' + k14Ty[idx[right]], wrong: [0, 1, 2, 3].filter(function (j) { return j !== right; }).map(function (j) { return { t: 'Type ' + k14Ty[idx[j]], why: reason(j) }; }),
      hints: ['Apply the increases to each type\u2019s tabular limits first: height and stories get the sprinkler increase, and the area is multiplied by $(1 + I_f + I_s)$.', 'Test the types from the least protected up; the first one whose three adjusted limits all cover the design is the answer.'],
      why: 'The adjusted limits are ' + idx.map(function (i, j) { return 'Type ' + k14Ty[i] + ': ' + AH[j] + ' ft, ' + AS[j] + ' stories, ' + fmtc(AA[j], 0) + ' ft\u00b2'; }).join('; ') + '. The first type that covers ' + val[0] + ' ft, ' + val[1] + ' stories and ' + fmtc(val[2], 0) + ' ft\u00b2 is Type ' + k14Ty[idx[right]] + '.',
      meta: { kind: kind, types: idx.map(function (i) { return k14Ty[i]; }), H: Hs, S: Ss, A: As, spr: spr, If: If, design: val, right: 'Type ' + k14Ty[idx[right]] } });
  };

  // ===== C14-05: occupant load =====
  // invented occupant load factors (ft2 per occupant) and their basis
  const k14OL = [['Business offices', 150, 'gross'], ['Assembly with tables and chairs', 15, 'net'], ['Classrooms', 20, 'net'], ['Mercantile sales floor', 60, 'gross'], ['Commercial kitchen', 200, 'gross'],
    ['Storage', 300, 'gross'], ['Exercise room', 50, 'gross'], ['Library reading room', 50, 'net']];
  const k14OLoad = function (gross, ded, f, basis) { return k14Up((basis === 'net' ? gross - ded : gross) / f); };

  G['C14-05'] = function (r) {
    const kind = r.pick(['floor', 'net', 'twouse', 'seats', 'errors', 'hot']);
    if (kind === 'floor' || kind === 'hot') {
      const n = kind === 'floor' ? 4 : 5, rooms = k14Take(r, k14OL, n).map(function (u) {
        const gross = r.step(400, 2400, 20), ded = u[2] === 'net' ? r.step(40, 160, 10) : r.step(0, 100, 10);
        return { use: u[0], f: u[1], basis: u[2], gross: gross, ded: ded, used: u[2] === 'net' ? gross - ded : gross, load: k14OLoad(gross, ded, u[1], u[2]) };
      });
      if (kind === 'floor') {
        const total = rooms.reduce(function (t, q) { return t + q.load; }, 0);
        const rows = rooms.map(function (q, k) { return ['Room ' + (101 + k), q.use, fmtc(q.gross, 0), String(q.ded), String(q.f), q.basis, { v: q.used, tol: 0 }, { v: q.load, tol: 0 }]; });
        rows.push(['Floor total', '', '', '', '', '', '', { v: total, tol: 0 }]);
        return tb({
          prompt: 'The first floor of the Lakeview Community Center (invented) has the rooms below. The occupant load factors (invented values, adapted for this problem) are in ft\u00b2 per occupant and each applies to the gross or the net area as shown. The deductions are closets, toilet rooms and equipment spaces that are subtracted only where the factor is based on net area; where the factor is based on gross area, use the gross area. For each room, find the area used and the occupant load, rounding each room\u2019s load up to a whole number of occupants, and then add the rounded loads for the floor.',
          header: ['Room', 'Use', 'Gross area (ft\u00b2)', 'Deductions (ft\u00b2)', 'Factor', 'Basis', 'Area used (ft\u00b2)', 'Occupant load'], rows: rows,
          hints: ['First decide, room by room, whether the area used is the gross area or the gross area less the deductions.', 'Divide the area used by the factor, round that room\u2019s load up, and only then add the rooms.'],
          why: rooms.map(function (q, k) { return 'Room ' + (101 + k) + ': ' + (q.basis === 'net' ? fmtc(q.gross, 0) + ' \u2212 ' + q.ded + ' = ' + fmtc(q.used, 0) + ' ft\u00b2 net' : fmtc(q.gross, 0) + ' ft\u00b2 gross') + ', ' + fmtc(q.used, 0) + '/' + q.f + ' = ' + fx(q.used / q.f, 2) + ', rounded up to ' + q.load; }).join('. ') + '. The floor total is ' + rooms.map(function (q) { return q.load; }).join(' + ') + ' = ' + total + ' occupants.',
          meta: { kind: kind, rooms: rooms.map(function (q) { return { f: q.f, basis: q.basis, gross: q.gross, ded: q.ded }; }) } });
      }
      const loads = rooms.map(function (q) { return q.load; }), mx = Math.max.apply(null, loads), srt = loads.slice().sort(function (a, b) { return b - a; });
      if (srt[1] > 0.92 * srt[0]) again();
      const k = loads.indexOf(mx);
      const pos = [[20, 30, 210, 120], [240, 30, 210, 120], [460, 30, 210, 120], [20, 190, 320, 120], [350, 190, 320, 120]];
      const d = dw(720, 330, 'Floor plan (not to scale; areas are in the table)');
      rooms.forEach(function (q, j) { d.shapes.push(sRect('room-' + k14LET[j].toLowerCase(), pos[j][0], pos[j][1], pos[j][2], pos[j][3], { weight: 2, label: k14LET[j] })); });
      d.shapes.push(sRect(null, 20, 150, 650, 40, { fill: 'none', weight: 1 }));
      d.shapes.push(sText(345, 170, 'Corridor', { anchor: 'middle', size: 14 }));
      d.shapes.push(sNorth(700, 40, 12));
      const tab = k14Md(['Room', 'Use', 'Gross area (ft\u00b2)', 'Deductions (ft\u00b2)', 'Factor (ft\u00b2 per occupant)', 'Basis'], rooms.map(function (q, j) { return [k14LET[j], q.use, fmtc(q.gross, 0), String(q.ded), String(q.f), q.basis]; }));
      return hot({
        prompt: 'The plan shows five rooms of a building, lettered A to E. Their uses, areas and invented occupant load factors are in the table. Deductions (closets and equipment spaces) are subtracted only where the factor is based on net area; where it is based on gross area, use the gross area. Each room\u2019s load is rounded up to a whole number.\n\n' + tab + '\nClick the room with the largest occupant load.',
        drawing: d, answer: ['room-' + k14LET[k].toLowerCase()],
        hints: ['Find the area used in each room (gross or net as the basis says) and divide it by the room\u2019s factor.', 'The room with the largest area is not necessarily the one with the largest load, because the factors differ.'],
        why: 'The loads are ' + rooms.map(function (q, j) { return k14LET[j] + ' = ' + q.load; }).join(', ') + ' occupants (area used divided by the factor, rounded up). The largest is room ' + k14LET[k] + ', ' + mx + ' occupants.',
        meta: { kind: 'hot-largest', rooms: rooms.map(function (q, j) { return { id: 'room-' + k14LET[j].toLowerCase(), f: q.f, basis: q.basis, gross: q.gross, ded: q.ded }; }) } });
    }
    if (kind === 'net') {
      const a = r.step(40, 90, 2), b = r.step(30, 60, 2), sa = r.step(10, 20, 2), sb = r.step(10, 24, 2), cn = r.int(1, 3), ca = r.pick([6, 8]), cb = r.pick([6, 8]);
      const f = r.pick([7, 15, 20]), gross = a * b, ded = sa * sb + cn * ca * cb, net = gross - ded;
      const ans = k14Up(net / f);
      return num({
        prompt: 'A multipurpose room in a school (invented) measures ' + a + ' ft by ' + b + ' ft to the inside of its walls. It contains a raised stage ' + sa + ' ft by ' + sb + ' ft and ' + cn + (cn === 1 ? ' storage closet ' : ' storage closets ') + ca + ' ft by ' + cb +
          ' ft each. The invented occupant load factor for the room\u2019s use is ' + f + ' ft\u00b2 per occupant, applied to the net floor area, which excludes the stage and the closets. Find the occupant load of the room, rounded up to a whole number of occupants.',
        answer: ans, tol: '0', unit: 'occupants',
        hints: ['The factor applies to the net area, so subtract the stage and the closets from the gross area of the room first.', 'Divide the net area by the factor and round up.'],
        why: 'Gross area = ' + a + ' \u00d7 ' + b + ' = ' + fmtc(gross, 0) + ' ft\u00b2. Deductions = ' + sa + ' \u00d7 ' + sb + ' + ' + cn + ' \u00d7 ' + ca + ' \u00d7 ' + cb + ' = ' + fmtc(ded, 0) + ' ft\u00b2. Net area = ' + fmtc(net, 0) + ' ft\u00b2. Load = ' + fmtc(net, 0) + '/' + f + ' = ' + fx(net / f, 2) + ', rounded up to ' + ans + ' occupants.',
        meta: { kind: kind, a: a, b: b, sa: sa, sb: sb, cn: cn, ca: ca, cb: cb, f: f } });
    }
    if (kind === 'twouse') {
      const pairs = r.shuffle([['a gymnasium', 50, 'gross'], ['a banquet hall with tables and chairs', 15, 'net'], ['a reception with standing guests', 5, 'net'], ['a training room', 20, 'net']]).slice(0, 2);
      const a = r.step(50, 100, 2), b = r.step(40, 70, 2), ded = r.step(100, 400, 20), gross = a * b;
      const loads = pairs.map(function (p) { return k14Up((p[2] === 'net' ? gross - ded : gross) / p[1]); });
      if (loads[0] === loads[1]) again();
      const ans = Math.max(loads[0], loads[1]);
      return num({
        prompt: 'A multipurpose room measures ' + a + ' ft by ' + b + ' ft (' + fmtc(gross, 0) + ' ft\u00b2 gross), and ' + ded + ' ft\u00b2 of it is taken by a stage and storage that count as deductions where the factor is based on net area. The room may be used as ' + pairs[0][0] + ' (invented factor ' + pairs[0][1] + ' ft\u00b2 per occupant on the ' + pairs[0][2] +
          ' area) or as ' + pairs[1][0] + ' (invented factor ' + pairs[1][1] + ' ft\u00b2 per occupant on the ' + pairs[1][2] + ' area). The room is never used for both at once. What occupant load must the room be designed for? Round each load up to a whole number of occupants.',
        answer: ans, tol: '0', unit: 'occupants',
        hints: ['Compute the occupant load under each use, using the right area (gross or net) for each factor.', 'A room used two different ways is designed for the larger of the two loads, not their sum.'],
        why: 'As ' + pairs[0][0] + ': ' + fmtc(pairs[0][2] === 'net' ? gross - ded : gross, 0) + '/' + pairs[0][1] + ' = ' + fx((pairs[0][2] === 'net' ? gross - ded : gross) / pairs[0][1], 2) + ', which is ' + loads[0] + ' occupants. As ' + pairs[1][0] + ': ' + fmtc(pairs[1][2] === 'net' ? gross - ded : gross, 0) + '/' + pairs[1][1] + ' = ' + fx((pairs[1][2] === 'net' ? gross - ded : gross) / pairs[1][1], 2) + ', which is ' + loads[1] + ' occupants. The larger, ' + ans + ', governs.',
        meta: { kind: kind, gross: gross, ded: ded, uses: pairs.map(function (p) { return { f: p[1], basis: p[2] }; }) } });
    }
    if (kind === 'seats') {
      const N = r.step(80, 320, 4), w = r.int(2, 8), As = r.step(300, 900, 30), fs = r.pick([5, 7, 10]);
      const stand = k14Up(As / fs), ans = N + w + stand;
      return num({
        prompt: 'A lecture hall (invented) has ' + N + ' fixed seats and ' + w + ' wheelchair spaces, and each wheelchair space counts as one occupant in addition to the seats. A standing area at the back of the hall measures ' + fmtc(As, 0) + ' ft\u00b2 net, and the invented occupant load factor for standing space is ' + fs +
          ' ft\u00b2 per occupant. For fixed seating the load is the number of seats. What is the occupant load of the hall? Round the standing area\u2019s load up to a whole number of occupants.',
        answer: ans, tol: '0', unit: 'occupants',
        hints: ['Count the seats and the wheelchair spaces directly; use the factor only for the standing area.', 'Round the standing area\u2019s load up, then add the three parts.'],
        why: 'Fixed seats ' + N + ' + wheelchair spaces ' + w + ' + standing area ' + fmtc(As, 0) + '/' + fs + ' = ' + fx(As / fs, 2) + ', rounded up to ' + stand + '. The total is ' + N + ' + ' + w + ' + ' + stand + ' = ' + ans + ' occupants.',
        meta: { kind: kind, N: N, w: w, As: As, fs: fs } });
    }
    // errors: one space with a short table of factors; the wrong choices are real errors
    for (let t = 0; t < 60; t++) {
    const tabu = k14Take(r, k14OL, 3), u = tabu[0], other = tabu[1];
    const gross = r.step(600, 3000, 20), ded = r.step(60, 240, 10);
    const used = u[2] === 'net' ? gross - ded : gross, alt = u[2] === 'net' ? gross : gross - ded;
    const right = k14Up(used / u[1]), w1 = k14Up(alt / u[1]), w2 = k14Dn(used / u[1]), w3 = k14Up(used / other[1]);
    if (!spread([right, w1, w2, w3], 0.02)) continue;
    return k14Mc(r, {
      prompt: 'A space of ' + fmtc(gross, 0) + ' ft\u00b2 gross, with ' + ded + ' ft\u00b2 of closets and equipment space, has the use \u201c' + u[0].toLowerCase() + '\u201d in the invented table of factors (ft\u00b2 per occupant) below:\n\n' + k14Md(['Use', 'Factor', 'Basis'], tabu.map(function (q) { return [q[0], String(q[1]), q[2]]; })) +
        '\nWhat is the occupant load of the space, rounded up to a whole occupant?',
      right: right + ' occupants', wrong: [
        { t: w1 + ' occupants', why: 'it used the ' + (u[2] === 'net' ? 'gross' : 'net') + ' area, but the factor for ' + u[0].toLowerCase() + ' is based on the ' + u[2] + ' area.' },
        { t: w2 + ' occupants', why: 'it rounded down; an occupant load always rounds up to a whole person.' },
        { t: w3 + ' occupants', why: 'it used the factor of ' + other[0].toLowerCase() + ' (' + other[1] + ' ft\u00b2), the wrong row of the table.' }],
      hints: ['Check whether the factor for this use is based on the net or the gross area before choosing the area.', 'Divide that area by the factor for this use only, and round up.'],
      why: 'The factor for ' + u[0].toLowerCase() + ' is ' + u[1] + ' ft\u00b2 per occupant on the ' + u[2] + ' area. The area used is ' + fmtc(used, 0) + ' ft\u00b2' + (u[2] === 'net' ? ' (' + fmtc(gross, 0) + ' \u2212 ' + ded + ')' : '') + ', so the load is ' + fmtc(used, 0) + '/' + u[1] + ' = ' + fx(used / u[1], 2) + ', rounded up to ' + right + '.',
      meta: { kind: kind, gross: gross, ded: ded, f: u[1], basis: u[2], fother: other[1], right: right + ' occupants' } });
    }
    again();
  };

  // ===== C14-06: means of egress =====
  const k14Exits = function (N) { return N <= 49 ? 1 : N <= 500 ? 2 : N <= 1000 ? 3 : 4; };
  const k14ExT = 'Use these invented exit counts, which depend on the occupant load: 1 exit for a load up to 49, 2 exits for 50 to 500, 3 exits for 501 to 1,000, and 4 exits for more than 1,000.';

  G['C14-06'] = function (r) {
    const kind = r.pick(['exits', 'width', 'doors', 'sep', 'travel', 'widthmc', 'parts', 'hot']);
    if (kind === 'exits') {
      const rooms = k14Take(r, k14OL, r.int(3, 4)).map(function (u) { const a = r.step(300, 14000, 100); return { use: u[0], f: u[1], basis: u[2], a: a, load: k14Up(a / u[1]) }; });
      const N = rooms.reduce(function (t, q) { return t + q.load; }, 0);
      [49, 50, 500, 501, 1000, 1001].forEach(function (b) { if (Math.abs(N - b) <= 0.04 * b) again(); });
      if (N < 20 || N > 1800) again();
      const ans = k14Exits(N);
      return num({
        prompt: 'One story of a building (invented) has the spaces below. Each area is the area the factor applies to, and the invented occupant load factors are in ft\u00b2 per occupant.\n\n' +
          k14Md(['Space', 'Area (ft\u00b2)', 'Factor'], rooms.map(function (q) { return [q.use, fmtc(q.a, 0), String(q.f)]; })) + '\n' + k14ExT + ' Round each space\u2019s load up to a whole number of occupants, add the loads, and give the number of exits the story requires as a whole number.',
        answer: ans, tol: '0', unit: 'exits',
        hints: ['Find the load of each space by dividing its area by its factor and rounding up, then add the loads.', 'Compare the story\u2019s total with the thresholds that set the number of exits.'],
        why: rooms.map(function (q) { return q.use + ': ' + fmtc(q.a, 0) + '/' + q.f + ' = ' + fx(q.a / q.f, 2) + ' \u2192 ' + q.load; }).join('; ') + '. The story\u2019s load is ' + rooms.map(function (q) { return q.load; }).join(' + ') + ' = ' + fmtc(N, 0) + ' occupants, so the story needs ' + ans + ' exits.',
        meta: { kind: kind, rooms: rooms.map(function (q) { return { a: q.a, f: q.f }; }) } });
    }
    if (kind === 'width') {
      const ns = r.pick([2, 3]), N = ns * r.int(60, 400), fct = 0.3, w = fct * N / ns, ans = Math.max(w, 44);
      return num({
        prompt: 'A story of an office building (invented) has an occupant load of ' + fmtc(N, 0) + ', and its occupants are shared equally among ' + ns + ' exit stairs. For stairs the invented egress width factor is 0.3 in. per occupant, and no stair may be narrower than 44 in. What is the least width, in inches, of each stair? Give your answer to the nearest 0.1 in.',
        answer: fx(ans, 1), tol: '0.05', unit: 'in.',
        hints: ['Each stair serves ' + 'the load divided by the number of stairs.', 'Multiply that load by the width factor, then compare the result with the 44-in. minimum and take the larger.'],
        why: 'Each stair serves ' + fmtc(N, 0) + '/' + ns + ' = ' + fmtc(N / ns, 0) + ' occupants, so the width from the factor is 0.3 \u00d7 ' + fmtc(N / ns, 0) + ' = ' + fx(w, 1) + ' in. The minimum is 44 in., so each stair must be ' + fx(ans, 1) + ' in. wide' + (w < 44 ? ' (the minimum governs).' : '.'),
        meta: { kind: kind, N: N, ns: ns } });
    }
    if (kind === 'doors') {
      const N = r.step(60, 700, 10), cw = r.pick([32, 34, 36]), req = 0.2 * N, ans = Math.max(2, k14Up(req / cw));
      return num({
        prompt: 'An assembly room (invented) has an occupant load of ' + N + '. Its exit doors are ' + cw + ' in. clear width each. The invented egress width factor for doors is 0.2 in. per occupant, and a room with a load of 50 or more needs at least 2 exit doors. How many exit doors does the room need? Round up to a whole number of doors.',
        answer: ans, tol: '0', unit: 'doors',
        hints: ['Find the total clear width the factor requires, then see how many doors of the given clear width provide it.', 'Check the result against the minimum of 2 doors for a load of 50 or more.'],
        why: 'Required width = 0.2 \u00d7 ' + N + ' = ' + fx(req, 1) + ' in. Each door gives ' + cw + ' in., so ' + fx(req, 1) + '/' + cw + ' = ' + fx(req / cw, 2) + ', rounded up to ' + k14Up(req / cw) + ' doors. The load is 50 or more, so at least 2 doors are needed; the room needs ' + ans + '.',
        meta: { kind: kind, N: N, cw: cw } });
    }
    if (kind === 'sep') {
      const L = r.step(90, 200, 10), W = r.step(50, 100, 10), spr = r.rand() < 0.5, fr = spr ? 3 : 2, D = Math.hypot(L, W), req = D / fr;
      if (r.rand() < 0.5) {
        return num({
          prompt: 'A rectangular floor of a building (invented) measures ' + L + ' ft by ' + W + ' ft, and the building is ' + (spr ? '' : 'not ') + 'sprinklered throughout. Two exits are required. The invented rule says they must be separated by at least one-half of the overall diagonal of the area served, or one-third of the diagonal where the building is sprinklered throughout, measured in a straight line between the exits. What is the least separation, to the nearest foot?',
          answer: roundTo(req, 0), tol: '0.5', unit: 'ft',
          hints: ['The overall diagonal of a rectangle comes from the Pythagorean theorem.', 'Take the fraction that matches the sprinkler condition: ' + (spr ? 'one-third' : 'one-half') + '.'],
          why: 'The diagonal is $D = \\sqrt{' + L + '^2 + ' + W + '^2} = ' + fx(D, 1) + '$ ft. The building is ' + (spr ? '' : 'not ') + 'sprinklered, so the separation is at least $D/' + fr + ' = ' + fx(req, 1) + '$ ft, or ' + roundTo(req, 0) + ' ft to the nearest foot.',
          meta: { kind: kind, L: L, W: W, spr: spr, mode: 'min' } });
      }
      const y1 = r.step(10, W - 10, 5), x2 = r.step(10, L - 10, 5), act = Math.hypot(x2, W - y1), mg = roundTo(act - req, 0);
      if (Math.abs(act - req) < 3 || Math.abs(Math.abs(act - req) % 1 - 0.5) < 0.05) again();
      return num({
        prompt: 'A rectangular floor measures ' + L + ' ft (east\u2013west) by ' + W + ' ft (north\u2013south), and the building is ' + (spr ? '' : 'not ') + 'sprinklered throughout. Exit 1 is on the west wall, ' + y1 + ' ft north of the southwest corner. Exit 2 is on the north wall, ' + x2 +
          ' ft east of the northwest corner. The invented rule requires the exits to be at least one-half of the overall diagonal apart, or one-third where sprinklered throughout, measured in a straight line. Find the actual separation minus the required separation, to the nearest foot (a negative result means the exits are too close).',
        answer: mg, tol: '0.5', unit: 'ft',
        hints: ['The straight-line distance between the exits comes from the east\u2013west and north\u2013south differences in their positions.', 'Subtract the required separation (a fraction of the floor\u2019s diagonal) from the actual separation.'],
        why: 'The two exits differ by ' + x2 + ' ft east\u2013west and ' + (W - y1) + ' ft north\u2013south, so the actual separation is $\\sqrt{' + x2 + '^2 + ' + (W - y1) + '^2} = ' + fx(act, 1) + '$ ft. The diagonal is $\\sqrt{' + L + '^2 + ' + W + '^2} = ' + fx(D, 1) + '$ ft, so the required separation is $D/' + fr + ' = ' + fx(req, 1) + '$ ft. The difference is ' + fx(act - req, 1) + ' ft, or ' + mg + ' ft to the nearest foot.',
        meta: { kind: kind, L: L, W: W, spr: spr, y1: y1, x2: x2, mode: 'margin' } });
    }
    if (kind === 'travel') {
      const spr = r.rand() < 0.5, lim = spr ? 300 : 200, ex = r.int(14, 40), ey = r.int(10, 30), c1 = r.int(30, 110), c2 = r.int(8, 30);
      const diag = Math.hypot(ex, ey), tot = diag + c1 + c2, mg = lim - tot;
      if (mg < 3 || Math.abs((mg % 1) - 0.5) < 0.06) again();
      return num({
        prompt: 'In a Group B building (invented), the most remote point of an open office is ' + ex + ' ft east and ' + ey + ' ft north of the office door, and a person walks straight to the door. From the door the path runs ' + c1 + ' ft along a corridor and then ' + c2 + ' ft to the exit door. The building is ' + (spr ? '' : 'not ') +
          'sprinklered throughout, and the invented limit on travel distance is ' + lim + ' ft (' + (spr ? 'sprinklered' : 'unsprinklered') + '). How many more feet of travel could the path add and still meet the limit? Give your answer to the nearest foot.',
        answer: roundTo(mg, 0), tol: '0.5', unit: 'ft',
        hints: ['Travel distance is measured along the path a person walks, so the walk across the office is the hypotenuse of a right triangle.', 'Add the straight walk, the corridor and the last leg, then subtract the total from the limit.'],
        why: 'The walk across the office is $\\sqrt{' + ex + '^2 + ' + ey + '^2} = ' + fx(diag, 1) + '$ ft. The total path is ' + fx(diag, 1) + ' + ' + c1 + ' + ' + c2 + ' = ' + fx(tot, 1) + ' ft. The limit is ' + lim + ' ft, so ' + fx(mg, 1) + ' ft remain, or ' + roundTo(mg, 0) + ' ft to the nearest foot.',
        meta: { kind: kind, ex: ex, ey: ey, c1: c1, c2: c2, spr: spr } });
    }
    if (kind === 'widthmc') {
      for (let t = 0; t < 60; t++) {
        const ns = r.pick([2, 3]), N = ns * r.int(60, 400), right = Math.max(0.3 * N / ns, 44), w1 = 0.2 * N / ns, w2 = 0.3 * N, w3 = 44;
        if (!(0.3 * N / ns > 44) || !spread([right, w1, w2, w3], 0.03)) continue;
        return k14Mc(r, {
          prompt: 'A story of an office building (invented) has an occupant load of ' + fmtc(N, 0) + ', shared equally among ' + ns + ' exit stairs. The invented egress width factors are 0.3 in. per occupant for stairs and 0.2 in. per occupant for other components such as doors, and no stair may be narrower than 44 in. What is the least width of each stair?',
          right: fx(right, 1) + ' in.', wrong: [
            { t: fx(w1, 1) + ' in.', why: 'it used the 0.2 in. factor for doors and other components instead of the 0.3 in. factor for stairs.' },
            { t: fx(w2, 1) + ' in.', why: 'it applied the factor to the whole load, but each stair serves only its share of the occupants.' },
            { t: '44.0 in.', why: 'it used only the minimum width, but the calculated width is larger and governs.' }],
          hints: ['Decide which factor applies to stairs, and which share of the load each stair serves.', 'Multiply the share by the stair factor and compare the result with the 44-in. minimum.'],
          why: 'Each stair serves ' + fmtc(N, 0) + '/' + ns + ' = ' + fmtc(N / ns, 0) + ' occupants, and the stair factor is 0.3 in., so the width is ' + fx(right, 1) + ' in., which is more than the 44-in. minimum.',
          meta: { kind: kind, N: N, ns: ns, right: fx(right, 1) + ' in.' } });
      }
      again();
    }
    if (kind === 'parts') {
      const defs = { 'Exit access': 'the part that leads to an exit: rooms, aisles, corridors and the doors between them', 'Exit': 'the protected part that carries a person to the outside, such as an enclosed exit stair, an exit passageway or an exterior exit door at the level of discharge', 'Exit discharge': 'the part between the end of an exit and a public way', 'Public way': 'the street or similar open space that the discharge leads to' };
      const els = [['an enclosed exit stair with rated walls', 'Exit'], ['a corridor that leads from a classroom door to an exit stair', 'Exit access'], ['the walk that leads from the building\u2019s exterior exit door to the public street', 'Exit discharge'],
        ['an aisle between desks in an open office', 'Exit access'], ['an exterior exit door at the level of discharge', 'Exit'], ['a fenced yard that leads from an exit door to the street', 'Exit discharge'],
        ['a rated exit passageway that leads from an exit stair to the building\u2019s exterior door', 'Exit'], ['the open floor and the room doors that lead occupants to a corridor', 'Exit access']];
      const q = r.pick(els);
      return k14Mc(r, {
        prompt: 'A means of egress has an exit access, an exit and an exit discharge, and ends at a public way. In a building (invented), which part of the means of egress is ' + q[0] + '?',
        right: q[1], wrong: Object.keys(defs).filter(function (k) { return k !== q[1]; }).map(function (k) { return { t: k, why: 'it is ' + defs[k] + ', which does not describe this element.' }; }),
        hints: ['Recall what each part of a means of egress covers, from the occupant\u2019s room to the street.', 'The exit is the protected part; the exit access leads to it and the exit discharge leads away from it.'],
        why: 'The ' + q[1].toLowerCase() + ' is ' + defs[q[1]] + ', which describes ' + q[0] + '.', meta: { kind: kind, element: q[0], right: q[1] } });
    }
    // hot: click the candidate location for the second exit that meets the separation rule
    const L = r.step(100, 200, 10), W = r.step(60, 100, 10), spr = r.rand() < 0.5, fr = spr ? 3 : 2, D = Math.hypot(L, W), req = D / fr, y1 = r.step(15, W - 15, 5);
    const sc = Math.min(560 / L, 270 / W), X0 = 70, Y0 = 50;
    const px = function (p) { return [X0 + p[0] * sc, Y0 + (W - p[1]) * sc]; };
    const perim = function () {
      const e = r.int(0, 3);
      if (e === 0) return [0, r.step(5, W - 5, 5)]; if (e === 1) return [r.step(5, L - 5, 5), W]; if (e === 2) return [L, r.step(5, W - 5, 5)]; return [r.step(5, L - 5, 5), 0];
    };
    let cand = null;
    for (let t = 0; t < 800 && !cand; t++) {
      const cs = [perim(), perim(), perim(), perim(), perim()], ds = cs.map(function (c) { return k14Dist(c, [0, y1]); });
      const good = ds.filter(function (x) { return x >= 1.08 * req; }).length, bad = ds.filter(function (x) { return x <= 0.92 * req; }).length;
      if (good !== 1 || bad !== 4) continue;
      let okp = true;
      const P = cs.map(px).concat([px([0, y1])]);
      for (let i = 0; i < P.length && okp; i++) for (let j = i + 1; j < P.length; j++) if (k14Dist(P[i], P[j]) < 34) { okp = false; break; }
      if (okp) cand = cs;
    }
    if (!cand) again();
    const ds = cand.map(function (c) { return k14Dist(c, [0, y1]); }), win = ds.findIndex(function (x) { return x >= req; });
    const d = dw(720, Math.round(Y0 + W * sc + 70), 'Floor plan with five candidate locations for the second exit (not to scale)');
    d.shapes.push(sRect(null, X0, Y0, L * sc, W * sc, { weight: 3 }));
    const e1 = px([0, y1]);
    d.shapes.push(sRect(null, e1[0] - 5, e1[1] - 12, 10, 24, { fill: 'solid', weight: 2 }));
    d.shapes.push(sText(e1[0] + 12, e1[1], 'Exit 1', { size: 14 }));
    cand.forEach(function (c, j) { const p = px(c); d.shapes.push(sCircle('exit-' + k14LET[j].toLowerCase(), p[0], p[1], 13, { weight: 2, label: k14LET[j], fill: 'white' })); });
    d.shapes.push(sNorth(680, 40, 12));
    d.shapes.push(sDim(X0, Y0 + W * sc + 30, X0 + L * sc, Y0 + W * sc + 30, L + ' ft', 0));
    return hot({
      prompt: 'The rectangular floor below measures ' + L + ' ft by ' + W + ' ft and is ' + (spr ? '' : 'not ') + 'sprinklered throughout. Exit 1 is on the west wall, ' + y1 + ' ft north of the southwest corner. A second exit is required at one of five candidate locations on the walls, lettered A to E. The invented rule says the two exits must be at least one-half of the overall diagonal of the floor apart, or one-third where sprinklered throughout, measured in a straight line. The positions of the candidates, in feet east and north of the southwest corner, are:\n\n' +
        k14Md(['Candidate', 'East (ft)', 'North (ft)'], cand.map(function (c, j) { return [k14LET[j], String(c[0]), String(c[1])]; })) + '\nClick the candidate location that meets the separation rule.',
      drawing: d, answer: ['exit-' + k14LET[win].toLowerCase()],
      hints: ['Find the required separation first: the overall diagonal of the floor times ' + (spr ? 'one-third' : 'one-half') + '.', 'Measure the straight-line distance from exit 1 to each candidate with the east and north differences.'],
      why: 'The diagonal is $\\sqrt{' + L + '^2 + ' + W + '^2} = ' + fx(D, 1) + '$ ft, so the required separation is $D/' + fr + ' = ' + fx(req, 1) + '$ ft. The distances from exit 1 are ' + ds.map(function (x, j) { return k14LET[j] + ' ' + fx(x, 1) + ' ft'; }).join(', ') + '. Only ' + k14LET[win] + ' is at least ' + fx(req, 1) + ' ft away.',
      meta: { kind: 'hot-separation', L: L, W: W, spr: spr, y1: y1, cands: cand } });
  };

  // ===== C14-07: fire separation =====
  const k14SepT = { AB: 2, AF: 3, AM: 2, AR: 2, AS: 3, BF: 2, BM: 1, BR: 2, BS: 1, FM: 2, FR: 3, FS: 1, MR: 2, MS: 1, RS: 3 };
  const k14GL = ['A', 'B', 'F', 'M', 'R', 'S'];
  const k14Sep = function (a, b, spr) { if (a === b) return 0; const v = k14SepT[[a, b].sort().join('')]; return spr ? Math.max(1, v - 1) : v; };
  const k14Door = function (wall, cat) { return wall >= 3 ? 3 : wall >= 2 ? 1.5 : wall >= 1 ? (cat === 'exit' ? 1 : 0.75) : 0; };
  const k14SepMat = function () { return '\n\n' + k14Md([''].concat(k14GL.map(function (g) { return 'Group ' + g; })), k14GL.map(function (a) { return ['Group ' + a].concat(k14GL.map(function (b) { return String(k14Sep(a, b, false)); })); })) + '\n'; };
  const k14DoorTab = k14Md(['Wall rating', 'Required door (fire-protection) rating'], [['3 h', '3 h'], ['2 h', '1.5 h'], ['1 h, exit or shaft enclosure', '1 h'], ['1 h, any other wall', '0.75 h']]);
  const k14SprRule = 'Where the building is sprinklered throughout, each required separation between occupancies is reduced by 1 h, but not below 1 h.';

  G['C14-07'] = function (r) {
    const kind = r.pick(['sep', 'openings', 'door', 'schedule', 'hot']);
    if (kind === 'sep') {
      const g = k14Take(r, k14GL, 2), spr = r.rand() < 0.5, tf = r.pick([1, 2]), sh = k14Sep(g[0], g[1], spr), ans = Math.max(sh, tf);
      return num({
        prompt: 'A building (invented) has a Group ' + g[0] + ' occupancy on the first story and a Group ' + g[1] + ' occupancy on the second story. The invented table below gives the required fire-resistance rating, in hours, of the separation between two occupancies.' + k14SepMat() + k14SprRule +
          ' The building is ' + (spr ? '' : 'not ') + 'sprinklered throughout. The floor between the stories is also the floor construction of the building\u2019s type, which requires a rating of ' + tf + ' h, and the floor must satisfy both requirements. How many hours of fire resistance must the floor have?',
        answer: ans, tol: '0', unit: 'hours',
        hints: ['Find the separation between Group ' + g[0] + ' and Group ' + g[1] + ' in the table, and apply the sprinkler reduction if it applies.', 'The floor must meet the larger of the separation rating and the floor rating that the type of construction requires.'],
        why: 'The table gives ' + k14Sep(g[0], g[1], false) + ' h between Group ' + g[0] + ' and Group ' + g[1] + '.' + (spr ? ' With sprinklers throughout it is reduced by 1 h but not below 1 h, which gives ' + sh + ' h.' : ' The building is not sprinklered, so ' + sh + ' h applies.') + ' The floor must also have ' + tf + ' h for the type of construction, and the larger governs: ' + ans + ' h.',
        meta: { kind: kind, g: g, spr: spr, tf: tf } });
    }
    if (kind === 'openings') {
      const L = r.step(40, 120, 5), H = r.pick([10, 12, 14]), nd = r.int(1, 4), nw = r.int(0, 4), wa = r.pick([[4, 5], [3, 4], [5, 6]]);
      const lim = 0.25 * L * H, used = nd * 21 + nw * wa[0] * wa[1], left = lim - used, ans = k14Dn(left / 21);
      if (ans < 1 || ans > 9 || Math.abs(left / 21 - Math.round(left / 21)) < 0.04 && left / 21 > 0) again();
      return num({
        prompt: 'A fire barrier in a building (invented) is ' + L + ' ft long and ' + H + ' ft high. In this problem the total area of openings in the wall may be no more than 25% of the wall\u2019s area. The wall already has ' + nd + (nd === 1 ? ' door' : ' doors') + ' of 3 ft by 7 ft' + (nw ? ' and ' + nw + (nw === 1 ? ' window' : ' windows') + ' of ' + wa[0] + ' ft by ' + wa[1] + ' ft' : '') +
          '. How many more 3-ft by 7-ft doors can be added without exceeding the limit? Give the greatest whole number of doors.',
        answer: ans, tol: '0', unit: 'doors',
        hints: ['Find the largest total area of openings the wall may have, then subtract the area of the openings already in it.', 'Divide the remaining area by 21 ft\u00b2, the area of one door, and round down.'],
        why: 'Wall area = ' + L + ' \u00d7 ' + H + ' = ' + fmtc(L * H, 0) + ' ft\u00b2, and 25% of it is ' + fx(lim, 1) + ' ft\u00b2. Existing openings: ' + nd + ' \u00d7 21' + (nw ? ' + ' + nw + ' \u00d7 ' + wa[0] * wa[1] : '') + ' = ' + used + ' ft\u00b2. The remaining area is ' + fx(left, 1) + ' ft\u00b2, which is ' + fx(left / 21, 2) + ' doors, so ' + ans + ' more doors fit.',
        meta: { kind: kind, L: L, H: H, nd: nd, nw: nw, wa: wa } });
    }
    if (kind === 'door' || kind === 'schedule') {
      const spr = r.rand() < 0.5;
      if (kind === 'door') {
        const stair = r.rand() < 0.5;
        let wall, cat, desc, ctx;
        if (stair) { const n = r.int(2, 6); wall = n >= 4 ? 2 : 1; cat = 'exit'; desc = 'the enclosure of an exit stair that connects ' + n + ' stories'; ctx = 'In this problem an exit stair enclosure that connects 4 or more stories must be rated 2 h, and one that connects fewer than 4 stories must be rated 1 h.'; }
        else { const g = k14Take(r, k14GL, 2); wall = k14Sep(g[0], g[1], spr); cat = 'other'; desc = 'the wall that separates a Group ' + g[0] + ' occupancy from a Group ' + g[1] + ' occupancy in a building that is ' + (spr ? '' : 'not ') + 'sprinklered throughout'; ctx = 'The invented table gives the required rating of the separation between two occupancies, in hours.' + k14SepMat() + k14SprRule; }
        const right = k14Door(wall, cat), vals = [3, 1.5, 1, 0.75], labs = { 3: 'a 3 h wall', 1.5: 'a 2 h wall', 1: 'a 1 h exit or shaft enclosure', 0.75: 'any other 1 h wall' };
        const wr = vals.filter(function (v) { return v !== right; }).map(function (v) {
          return { t: k14Hrs(v), why: v === wall ? 'it gives the door the same 1 h rating as the wall, but a 1 h wall that is not an exit or shaft enclosure takes a 0.75 h door.' :
            'it is the door rating for ' + labs[v] + ', not for this wall, which is rated ' + wall + ' h' + (wall === 1 ? (cat === 'exit' ? ' and is an exit or shaft enclosure' : ' and is not an exit or shaft enclosure') : '') + '.' };
        });
        return k14Mc(r, {
          prompt: 'A door will be placed in ' + desc + '. ' + ctx + ' The invented table of door ratings by wall rating is:\n\n' + k14DoorTab + '\nWhat fire-protection rating must the door have?',
          right: k14Hrs(right), wrong: wr,
          hints: ['First find the wall\u2019s required rating, then use the door table.', 'For a 1 h wall, check whether the wall is an exit or shaft enclosure or any other wall.'],
          why: 'The wall must be rated ' + wall + ' h' + (stair ? '' : ' (from the separation table' + (spr ? ' with the sprinkler reduction' : '') + ')') + ', and it is ' + (cat === 'exit' ? 'an exit or shaft enclosure' : 'not an exit or shaft enclosure') + '. The door table gives ' + k14Hrs(right) + '.',
          meta: { kind: kind, stair: stair, wall: wall, cat: cat, right: k14Hrs(right) } });
      }
      const types = k14Take(r, ['stair', 'corr', 'occ', 'tenant', 'fire'], 4), g = k14Take(r, k14GL, 2), n = r.int(2, 6);
      const name = { stair: 'Exit stair enclosure connecting ' + n + ' stories', corr: 'Corridor wall', occ: 'Wall between Group ' + g[0] + ' and Group ' + g[1], tenant: 'Tenant separation wall', fire: 'Fire wall' };
      const wallOf = { stair: n >= 4 ? 2 : 1, corr: spr ? 0 : 1, occ: k14Sep(g[0], g[1], spr), tenant: 1, fire: 3 };
      const catOf = { stair: 'exit', corr: 'other', occ: 'other', tenant: 'other', fire: 'other' };
      const rows = types.map(function (t) { return [name[t], { v: wallOf[t], tol: 0 }, { v: k14Door(wallOf[t], catOf[t]), tol: 0 }]; });
      const rules = '- An exit stair enclosure connecting 4 or more stories is rated 2 h; one connecting fewer than 4 stories is rated 1 h.\n- Corridor walls are rated 1 h in a building that is not sprinklered throughout, and no rating is required in a building that is sprinklered throughout.\n- Tenant separation walls are rated 1 h.\n- A fire wall is rated 3 h.\n- A wall between two occupancies is rated from the separation table below.\n';
      return tb({
        prompt: 'A building (invented) is ' + (spr ? '' : 'not ') + 'sprinklered throughout. Use these invented rules to fill in the rating of each wall, in hours, and the fire-protection rating of a door in it (enter 0 where nothing is required).\n\n' + rules + '\nSeparation between two occupancies, in hours:' + k14SepMat() + k14SprRule + '\nDoor ratings by wall rating:\n\n' + k14DoorTab,
        header: ['Wall', 'Wall rating (h)', 'Door rating (h)'], rows: rows,
        hints: ['Find each wall\u2019s rating from the rules (and the separation table for the wall between occupancies), then look up its door in the door table.', 'A 1 h wall has a 1 h door only if it is an exit or shaft enclosure; any other 1 h wall takes a 0.75 h door.'],
        why: types.map(function (t) { return name[t] + ': ' + wallOf[t] + ' h wall, ' + k14Door(wallOf[t], catOf[t]) + ' h door'; }).join('; ') + '.',
        meta: { kind: kind, spr: spr, rows: types.map(function (t) { return { t: t, n: n, g: g }; }) } });
    }
    // hot: click the wall that needs the greatest rating of separation between the uses shown
    const spr = r.rand() < 0.5, cx = [30, 238, 446], cy = [30, 158], cw = 190, ch = 110, gp = 18;
    let gr = null, walls = null, top = null, mx = 0;
    for (let t = 0; t < 300 && !top; t++) {
      const g6 = [0, 1, 2, 3, 4, 5].map(function () { return r.pick(k14GL); }), ws = [];
      for (let row = 0; row < 2; row++) for (let c = 0; c < 2; c++) ws.push({ a: row * 3 + c, b: row * 3 + c + 1, x: cx[c] + cw, y: cy[row], w: gp, h: ch });
      for (let c = 0; c < 3; c++) ws.push({ a: c, b: c + 3, x: cx[c], y: cy[0] + ch, w: cw, h: gp });
      ws.forEach(function (q, k) { q.id = 'wall-' + (k + 1); q.h2 = k14Sep(g6[q.a], g6[q.b], spr); });
      const m = Math.max.apply(null, ws.map(function (q) { return q.h2; })), tp = ws.filter(function (q) { return q.h2 === m; });
      if (tp.length === 1 && m >= 1) { gr = g6; walls = ws; top = tp; mx = m; }
    }
    if (!top) again();
    const d = dw(700, 300, 'Plan of a story with six spaces (not to scale)');
    gr.forEach(function (g, k) { const c = k % 3, row = Math.floor(k / 3); d.shapes.push(sRect(null, cx[c], cy[row], cw, ch, { weight: 1 })); d.shapes.push(sText(cx[c] + cw / 2, cy[row] + ch / 2, 'Group ' + g, { anchor: 'middle', size: 16 })); });
    [0, 1].forEach(function (c) { d.shapes.push(sRect(null, cx[c] + cw, cy[0] + ch, gp, gp, { fill: 'solid' })); });
    walls.forEach(function (q) { d.shapes.push(sRect(q.id, q.x, q.y, q.w, q.h, { fill: 'solid', weight: 2 })); });
    d.shapes.push(sNorth(672, 40, 12));
    return hot({
      prompt: 'The plan shows six spaces of one story, each labeled with its occupancy group, and seven walls between them. The invented table gives the required rating of the separation between two occupancies, in hours; two spaces of the same group need no separation.' + k14SepMat() + k14SprRule +
        ' The building is ' + (spr ? '' : 'not ') + 'sprinklered throughout. Click the wall that must be a fire barrier with the greatest required rating.',
      drawing: d, answer: [top[0].id],
      hints: ['Read the groups on both sides of each wall and look up that pair in the table.', 'Apply the sprinkler reduction to every pair before comparing, and treat a wall between two spaces of the same group as needing none.'],
      why: 'The required ratings are ' + walls.map(function (q) { return q.id.replace('wall-', 'wall ') + ' (Group ' + gr[q.a] + ' and Group ' + gr[q.b] + ') ' + q.h2 + ' h'; }).join('; ') + '. The greatest is ' + mx + ' h, for ' + top[0].id.replace('wall-', 'wall ') + '.',
      meta: { kind: 'hot-wall', spr: spr, groups: gr, walls: walls.map(function (q) { return { id: q.id, a: q.a, b: q.b }; }) } });
  };

  // ===== C14-08: sprinklers and their effect on the code =====
  const k14Spr = [
    { stem: 'In this problem\u2019s rules, a Group B building that is sprinklered throughout gets a travel-distance limit of 300 ft instead of 200 ft and a minimum exit separation of one-third of the diagonal instead of one-half. Which statement about the effect of sprinklers is correct?',
      right: 'Sprinklering throughout lengthens the allowed travel distance and shortens the required separation of two exits, but the building still needs the number of exits its occupant load requires.',
      wrong: [{ t: 'Sprinklers replace a required second exit, so a building that is sprinklered throughout may have one exit at any occupant load.', why: 'sprinkler credits relax travel distance and separation; they do not remove the exits that the occupant load requires.' },
        { t: 'Sprinklers lengthen the allowed travel distance but leave the required separation of the exits at one-half of the diagonal.', why: 'the problem\u2019s rules also reduce the separation to one-third of the diagonal where sprinklered throughout.' },
        { t: 'Sprinklers increase the required separation of the exits to two-thirds of the diagonal, so the exits must be farther apart.', why: 'the rule goes the other way: a sprinklered building needs less separation, one-third of the diagonal.' }] },
    { stem: 'Which statement about the limits of a sprinkler credit is correct?',
      right: 'A credit that depends on sprinklers throughout assumes a system that is designed and installed to the standard and kept in service, so the credit is only as reliable as the system\u2019s maintenance and supervision.',
      wrong: [{ t: 'The credits apply in full where only the corridors are sprinklered.', why: 'the credits require sprinklers throughout the building.' },
        { t: 'Sprinkler credits can always be combined, so one system may be used to take every increase and every reduction that the code offers.', why: 'the adopted code names provisions in which the same system may not be credited twice for the same purpose.' },
        { t: 'Once the building is approved, the credits remain even if the system is later shut off for years.', why: 'the code requires supervision and maintenance because the credits depend on the system working.' }] },
    { stem: 'A large Group S building is divided into two fire areas by a rated fire barrier. In this problem automatic sprinklers are required when a fire area exceeds 12,000 ft\u00b2. Which statement is correct?',
      right: 'Each fire area is compared with the 12,000 ft\u00b2 threshold separately, so the division can keep both below it, at the cost of the rated barrier and its openings.',
      wrong: [{ t: 'The whole building\u2019s area is compared with the threshold, so dividing it changes nothing.', why: 'the threshold applies to the fire area, which is bounded by the rated construction.' },
        { t: 'A fire barrier removes the need for any exits from the fire area it encloses.', why: 'a barrier divides fire areas; exits are still required by occupant load.' },
        { t: 'Any partition divides the building into fire areas, whether or not it is rated.', why: 'a fire area is enclosed by exterior walls, fire walls, fire barriers and horizontal assemblies, not by ordinary partitions.' }] },
    { stem: 'Which statement about sprinklers and fire alarm systems is correct?',
      right: 'Water flowing in the sprinkler pipes operates the building\u2019s alarm, yet a manual fire alarm system may still be required by the occupant load or occupancy.',
      wrong: [{ t: 'A sprinkler system makes any manual fire alarm system unnecessary.', why: 'alarm thresholds are separate provisions, set by occupancy and occupant load.' },
        { t: 'A fire alarm system holds a fire small by discharging water from heads near the fire.', why: 'that describes sprinklers; an alarm warns occupants and calls for help.' },
        { t: 'Alarms need only audible signals because occupants who cannot hear are not a code concern.', why: 'notification appliances must include visible signals so that people who cannot hear are alerted.' }] },
    { stem: 'A story is larger than its allowable area per story. The owner asks whether adding sprinklers throughout can help. Which statement is correct?',
      right: 'Yes: the allowable area per story is $A_t(1 + I_f + I_s)$, so a sprinkler increase $I_s$ enlarges it and may bring the story within the limit.',
      wrong: [{ t: 'No: sprinklers increase only the allowable height and stories, never the area.', why: 'the problem\u2019s rules add $I_s$ to the area factor as well as adding a story and 20 ft of height.' },
        { t: 'Yes, but only if the building gives up its frontage increase, because the two increases cannot be combined.', why: 'the formula adds $I_f$ and $I_s$ together.' },
        { t: 'Yes, because the sprinkler increase replaces the tabular area with one fixed area that is the same for every group.', why: 'in this problem the increase is added to the factor that multiplies each group\u2019s own tabular area; it does not replace it.' }] }
  ];

  G['C14-08'] = function (r) {
    const kind = r.pick(['margin', 'sepdiff', 'heads', 'compare', 'concept']);
    if (kind === 'margin') {
      const L = r.step(100, 240, 10), Wd = r.step(60, 140, 10), P = 2 * (L + Wd), F = r.step(Math.round(P * 0.35 / 10) * 10, Math.round(P * 0.85 / 10) * 10, 10), W = r.pick([20, 24, 26, 30]);
      if (F / P <= 0.3) again();
      const If = (F / P - 0.25) * W / 30, a = L * Wd; // the story fills the whole plan, so its area follows from the dimensions
      const atLo = Math.ceil(Math.max(3000, (a + 500) / (3 + If) + 1) / 500) * 500, atHi = Math.floor(a / ((1 + If) * 1.05) / 500) * 500;
      if (atHi < atLo) again();
      const At = r.step(atLo, atHi, 500), A1 = At * (1 + If), A2 = At * (1 + If + 2);
      if (a >= A2 - 500) again();
      const ans = roundTo(A2 - a, 0);
      return num({
        prompt: 'A one-story Group B building ' + L + ' ft by ' + Wd + ' ft has ' + F + ' ft of its perimeter facing a public way or open space ' + W + ' ft wide. The tabular area is $A_t$ = ' + fmtc(At, 0) + ' ft\u00b2 (invented). Use $I_f = \\left(\\dfrac{F}{P} - 0.25\\right)\\dfrac{W}{30}$ (with $W$ no more than 30 ft), the sprinkler increase $I_s = 2.0$ for a building sprinklered throughout, and $A_a = A_t(1 + I_f + I_s)$. The single story fills the whole plan, so it is ' +
          fmtc(a, 0) + ' ft\u00b2, which is more than the unsprinklered allowable area. How many ft\u00b2 below the sprinklered allowable area is the story? Round only at the end, to the nearest whole ft\u00b2.',
        answer: ans, tol: '1', unit: 'ft\u00b2',
        hints: ['Find the perimeter, then $F/P$ and the frontage increase $I_f$.', 'Compute the sprinklered allowable area $A_t(1 + I_f + I_s)$ and subtract the area of the story.'],
        why: '$P = 2(' + L + ' + ' + Wd + ') = ' + P + '$ ft, so $F/P = ' + fx(F / P, 4) + '$ and $I_f = (' + fx(F / P, 4) + ' - 0.25)(' + W + '/30) = ' + fx(If, 4) + '$. Unsprinklered, $A_a = ' + fmtc(A1, 0) + '$ ft\u00b2, less than the story. Sprinklered, $A_a = ' + fmtc(At, 0) + '(1 + ' + fx(If, 4) + ' + 2) = ' + fmtc(A2, 0) + '$ ft\u00b2. The story is ' + fmtc(A2 - a, 0) + ' ft\u00b2 below it.',
        meta: { kind: kind, L: L, W: Wd, F: F, Wq: W, At: At, a: a } });
    }
    if (kind === 'sepdiff') {
      const L = r.step(90, 220, 10), W = r.step(50, 110, 10), D = Math.hypot(L, W), diff = D / 2 - D / 3;
      if (Math.abs((D / 6) % 1 - 0.5) < 0.06) again();
      return num({
        prompt: 'A rectangular floor of a Group B building (invented) measures ' + L + ' ft by ' + W + ' ft. Two exits are required. The invented rule requires them to be at least one-half of the floor\u2019s overall diagonal apart, or one-third of the diagonal where the building is sprinklered throughout. By how many feet may the required separation be reduced if the designer sprinklers the building throughout? Give your answer to the nearest foot.',
        answer: roundTo(diff, 0), tol: '0.5', unit: 'ft',
        hints: ['Find the overall diagonal first.', 'Compute the required separation for each condition, one-half and one-third of the diagonal, and subtract.'],
        why: '$D = \\sqrt{' + L + '^2 + ' + W + '^2} = ' + fx(D, 1) + '$ ft. Unsprinklered, the separation is $D/2 = ' + fx(D / 2, 1) + '$ ft; sprinklered, $D/3 = ' + fx(D / 3, 1) + '$ ft. The reduction is ' + fx(diff, 1) + ' ft, or ' + roundTo(diff, 0) + ' ft to the nearest foot.',
        meta: { kind: kind, L: L, W: W } });
    }
    if (kind === 'heads') {
      const S = r.pick([12, 15]), C = r.pick([100, 130, 168]), L = r.step(20, 90, 2), W = r.step(14, 50, 2);
      let best = Infinity;
      for (let nx = 1; nx <= 60; nx++) for (let ny = 1; ny <= 60; ny++) { if (L / nx <= S && W / ny <= S && (L / nx) * (W / ny) <= C && nx * ny < best) best = nx * ny; }
      if (best < 4 || best > 70) again();
      let nxb = 0, nyb = 0;
      for (let nx = 1; nx <= 60; nx++) for (let ny = 1; ny <= 60; ny++) if (nx * ny === best && L / nx <= S && W / ny <= S && (L / nx) * (W / ny) <= C && !nxb) { nxb = nx; nyb = ny; }
      return num({
        prompt: 'A rectangular room of a storage building (invented) measures ' + L + ' ft by ' + W + ' ft. Sprinkler heads are laid out on a regular grid of equal rectangular cells, one head at the center of each cell. In this problem the spacing between heads may be at most ' + S + ' ft in each direction, and each head may cover at most ' + C +
          ' ft\u00b2 (the area of its cell). What is the fewest number of heads that satisfies both limits? Give a whole number of heads.',
        answer: best, tol: '0', unit: 'heads',
        hints: ['Choose the number of columns and rows so that each cell is no more than ' + S + ' ft on a side.', 'Then check the area of a cell against ' + C + ' ft\u00b2, and add a row or column until it passes; try the options for the smallest product.'],
        why: 'The grid needs at least ' + k14Up(L / S) + ' columns and ' + k14Up(W / S) + ' rows for spacing, but the cell area must also be at most ' + C + ' ft\u00b2. The fewest total is ' + nxb + ' columns by ' + nyb + ' rows = ' + best + ' heads: the cells are ' + fx(L / nxb, 2) + ' ft by ' + fx(W / nyb, 2) + ' ft, or ' + fx(L / nxb * W / nyb, 1) + ' ft\u00b2 each.',
        meta: { kind: kind, S: S, C: C, L: L, W: W } });
    }
    if (kind === 'compare') {
      const H = r.pick([40, 55, 75, 85]), S = r.int(2, 6), At = r.step(12000, 36000, 1000), If = r.step(0.1, 0.5, 0.05), L = r.step(90, 220, 10), W = r.step(50, 110, 10), D = Math.hypot(L, W), X = r.step(150, 330, 10);
      const A1 = roundTo(At * (1 + If), 0), A2 = roundTo(At * (1 + If + 2), 0);
      const t1 = roundTo(D / 2, 1), t2 = roundTo(D / 3, 1);
      if (Math.abs((D / 2) * 10 % 1 - 0.5) < 0.06 || Math.abs((D / 3) * 10 % 1 - 0.5) < 0.06) again();
      const rows = [['Allowable height (ft)', String(H), { v: H + 20, tol: 0 }], ['Allowable stories', String(S), { v: S + 1, tol: 0 }], ['Allowable area per story (ft\u00b2)', { v: A1, tol: 0 }, { v: A2, tol: 0 }],
        ['Travel-distance limit (ft)', '200', '300'], ['Does a farthest travel distance of ' + X + ' ft comply? (1 = yes, 0 = no)', { v: X <= 200 ? 1 : 0, tol: 0 }, { v: X <= 300 ? 1 : 0, tol: 0 }],
        ['Minimum separation of two exits (ft)', { v: t1, tol: 0.05 }, { v: t2, tol: 0.05 }]];
      return tb({
        prompt: 'A Group B building (invented) has a rectangular floor ' + L + ' ft by ' + W + ' ft. Its tabular limits are ' + H + ' ft in height, ' + S + ' stories and $A_t$ = ' + fmtc(At, 0) + ' ft\u00b2 per story, and its frontage increase is $I_f = ' + fx(If, 2) + '$. Complete the table of limits without and with sprinklers throughout. Sprinklers throughout add 20 ft and 1 story to the height limits and add $I_s = 2.0$ to the area factor, so $A_a = A_t(1 + I_f + I_s)$; the travel-distance limits are 200 ft and 300 ft; and the exit separation must be at least one-half of the floor\u2019s diagonal, or one-third where sprinklered. Round to the nearest 0.1 where a value is not a whole number.',
        header: ['Provision', 'Unsprinklered', 'Sprinklered throughout'], rows: rows,
        hints: ['Add the sprinkler increases to the height and the stories, and add $I_s$ inside the parentheses for the area.', 'The exit separation uses the diagonal of the floor: one-half unsprinklered, one-third sprinklered.'],
        why: 'Sprinklered: height ' + H + ' + 20 = ' + (H + 20) + ' ft; stories ' + S + ' + 1 = ' + (S + 1) + '; area ' + fmtc(At, 0) + '(1 + ' + fx(If, 2) + ' + 2) = ' + fmtc(A2, 0) + ' ft\u00b2 (unsprinklered ' + fmtc(A1, 0) + ' ft\u00b2). A travel distance of ' + X + ' ft ' + (X <= 200 ? 'meets both limits' : X <= 300 ? 'fails the 200-ft limit but meets the 300-ft limit' : 'fails both limits') + '. The diagonal is ' + fx(D, 1) + ' ft, so the separation is ' + fx(t1, 1) + ' ft unsprinklered and ' + fx(t2, 1) + ' ft sprinklered.',
        meta: { kind: kind, H: H, S: S, At: At, If: If, L: L, W: W, X: X } });
    }
    const q = r.pick(k14Spr), wr = k14Take(r, q.wrong, 3);
    return k14Mc(r, { prompt: q.stem + ' (Choose the one best answer.)', right: q.right, wrong: wr,
      hints: ['Check each statement against the rules given in the question rather than against what sounds reasonable.', 'Eliminate any statement that claims more than sprinklers, fire barriers or alarms actually do.'],
      why: 'The correct statement is: ' + q.right, meta: { kind: kind, stem: q.stem } });
  };

  // ===== C14-09: accessibility, the 2010 ADA Standards =====
  const k14Cls = function (s) { return s <= 1 / 20 + 1e-12 ? 'walk' : s <= 1 / 12 + 1e-12 ? 'ramp' : 'steep'; };
  const k14ClsT = { walk: 'a walking surface with no ramp requirements', ramp: 'a ramp, which must meet the ramp provisions', steep: 'too steep: steeper than the 1:12 maximum for a ramp' };
  const k14SlopeIn = function (r, cls) { return cls === 'walk' ? r.step(0.025, 0.045, 0.001) : cls === 'ramp' ? r.step(0.058, 0.076, 0.001) : r.step(0.092, 0.12, 0.001); };

  G['C14-09'] = function (r) {
    const kind = r.pick(['percent', 'ratio', 'classify', 'cross', 'door', 'hot']);
    if (kind === 'percent' || kind === 'ratio' || kind === 'classify') {
      const cls = r.pick(['walk', 'ramp', 'steep']), L = r.step(18, 70, 2), s0 = k14SlopeIn(r, cls), dl = roundTo(s0 * L, 2), e1 = r.step(98, 104, 0.01), up = r.rand() < 0.5, e2 = roundTo(up ? e1 + dl : e1 - dl, 2);
      const s = dl / L, x = 1 / s;
      if (dl < 0.25) again();
      const desc = 'A segment of an outdoor route runs from point A, elevation ' + fx(e1, 2) + ' ft, to point B, elevation ' + fx(e2, 2) + ' ft, over a horizontal distance of ' + L + ' ft.';
      if (kind === 'percent') {
        return num({
          prompt: desc + ' Find the running slope of the segment as a percent, to the nearest 0.1%.',
          answer: fx(100 * s, 1), tol: '0.05', unit: '%',
          hints: ['The running slope is the change in elevation divided by the horizontal distance, not the other way around.', 'Subtract the two elevations, divide by ' + L + ' ft, and multiply by 100.'],
          why: 'The change in elevation is |' + fx(e2, 2) + ' \u2212 ' + fx(e1, 2) + '| = ' + fx(dl, 2) + ' ft. The slope is ' + fx(dl, 2) + '/' + L + ' = ' + fx(s, 4) + ', or ' + fx(100 * s, 1) + '%.',
          meta: { kind: kind, e1: e1, e2: e2, L: L } });
      }
      if (kind === 'ratio') {
        return num({
          prompt: desc + ' Express the running slope as 1:x, where x is the horizontal run for each 1 unit of rise. Give x to the nearest 0.1.',
          answer: fx(x, 1), tol: '0.1', unit: '',
          hints: ['Slope as a ratio puts 1 unit of rise over x units of run, so x is the run divided by the rise.', 'Divide ' + L + ' ft by the change in elevation.'],
          why: 'The rise is |' + fx(e2, 2) + ' \u2212 ' + fx(e1, 2) + '| = ' + fx(dl, 2) + ' ft over a run of ' + L + ' ft, so $x = ' + L + '/' + fx(dl, 2) + ' = ' + fx(x, 1) + '$ and the slope is 1:' + fx(x, 1) + '.',
          meta: { kind: kind, e1: e1, e2: e2, L: L } });
      }
      const pct = 100 * s, mk = function (p, rt, c) { return fx(p, 1) + '% (1:' + fx(rt, 1) + '), ' + k14ClsT[c]; };
      const right = mk(pct, x, cls), others = ['walk', 'ramp', 'steep'].filter(function (c) { return c !== cls; });
      const sinv = x / 100, winv = mk(x, 100 / x, k14Cls(sinv));
      const why = { 'ramp>walk': 'it called the segment a walking surface although it is steeper than 1:20', 'ramp>steep': 'it called the segment too steep although it is no steeper than 1:12', 'walk>ramp': 'it treated a slope no steeper than 1:20 as a ramp', 'walk>steep': 'it called a gentle slope too steep',
        'steep>walk': 'it ignored that the slope is steeper than 1:12', 'steep>ramp': 'it allowed a ramp steeper than the 1:12 maximum' };
      const wr = [{ t: winv, why: 'it inverted the slope, dividing run by rise (' + L + '/' + fx(dl, 2) + ') and reading the result as a percent.' }].concat(others.map(function (c) { return { t: mk(pct, x, c), why: why[cls + '>' + c] + '.' }; }));
      if (new Set(wr.map(function (w) { return w.t; }).concat([right])).size < 4) again();
      return k14Mc(r, {
        prompt: desc + ' The 2010 ADA Standards limit the running slope of a ramp to 1:12 (405.2); in this problem a route with a running slope no steeper than 1:20 is a walking surface, and anything steeper than 1:20 is a ramp. Which statement describes the segment correctly?',
        right: right, wrong: wr,
        hints: ['Find the running slope as rise over run, then compare it with 1:20 (5%) and 1:12 (8.33%).', 'A slope of 1:x is steeper than 1:20 when x is less than 20, and steeper than 1:12 when x is less than 12.'],
        why: 'The rise is ' + fx(dl, 2) + ' ft over ' + L + ' ft, so the slope is ' + fx(pct, 1) + '% (1:' + fx(x, 1) + '), which is ' + k14ClsT[cls] + '.',
        meta: { kind: kind, e1: e1, e2: e2, L: L, right: right } });
    }
    if (kind === 'cross') {
      const w = r.pick([4, 5, 6, 7]), allowed = w * 12 / 48, d = roundTo(allowed + r.step(0.2, 1.4, 0.05), 2), dft = d / 12, e1 = r.step(99, 103, 0.01);
      const eL = e1, eR = roundTo(e1 + roundTo(dft, 4), 4);
      return num({
        prompt: 'A walk is ' + w + ' ft wide. Its cross slope may be no steeper than 1:48 (the limit given for this problem). A survey shows that the edge on the high side is ' + fx(d, 2) + ' in. higher than the edge on the low side, measured across the full width of the walk. By how many inches must the difference be reduced to just meet the limit? Give your answer to the nearest 0.01 in.',
        answer: fx(d - allowed, 2), tol: '0.005', unit: 'in.',
        hints: ['A cross slope of 1:48 means 1 in. of fall for every 48 in. of width.', 'Convert the width to inches, divide by 48 to find the greatest allowed fall, and subtract it from the measured difference.'],
        why: 'The width is ' + w + ' \u00d7 12 = ' + (w * 12) + ' in., so the greatest allowed difference is ' + (w * 12) + '/48 = ' + fx(allowed, 2) + ' in. The measured difference is ' + fx(d, 2) + ' in., so it must be reduced by ' + fx(d, 2) + ' \u2212 ' + fx(allowed, 2) + ' = ' + fx(d - allowed, 2) + ' in.',
        meta: { kind: kind, w: w, d: d } });
    }
    if (kind === 'door') {
      const ds = [0, 1, 2].map(function () { return r.step(33.25, 36.5, 0.25); }), t = 1.75, mn = Math.min.apply(null, ds), ans = mn - t - 32;
      return num({
        prompt: 'An accessible route passes through three doors in series, with these widths between the stops: ' + ds.map(function (x) { return fx(x, 2) + ' in.'; }).join(', ') + ' Each door leaf is ' + fx(t, 2) + ' in. thick, and in this problem the clear width of a door equals the width between the stops minus the thickness of the leaf when it is open to 90\u00b0. The 2010 ADA Standards require at least 32 in. of clear width (404.2.3). The narrowest clear width on the route governs. What is that clear width minus 32 in., in inches? Give an exact answer; a negative result means the route does not comply.',
        answer: ans, tol: '0', unit: 'in.',
        hints: ['Find the clear width of each door by subtracting the leaf thickness from its width between the stops.', 'Only the narrowest door matters; subtract 32 in. from its clear width.'],
        why: 'The clear widths are ' + ds.map(function (x) { return fx(x - t, 2); }).join(', ') + ' in. The narrowest is ' + fx(mn - t, 2) + ' in., so the result is ' + fx(mn - t, 2) + ' \u2212 32 = ' + fx(ans, 2) + ' in., which ' + (ans >= 0 ? 'meets' : 'does not meet') + ' the 32-in. minimum.',
        meta: { kind: kind, ds: ds, t: t } });
    }
    // hot: click the segment of a site route that does not comply (steeper than 1:12), or that is a ramp
    const ask = r.pick(['steep', 'ramp']);
    const cats = r.shuffle(ask === 'steep' ? ['steep', 'ramp', 'ramp', 'walk', 'walk'] : ['ramp', 'steep', 'walk', 'walk', 'walk']);
    const segs = [];
    let e = r.step(98, 104, 0.01);
    const nodes = [e];
    for (let k = 0; k < 5; k++) {
      const L = r.step(24, 60, 2), s0 = k14SlopeIn(r, cats[k]), dl = roundTo(s0 * L, 2), dir = r.rand() < 0.5 ? 1 : -1, e2 = roundTo(e + dir * dl, 2), s = dl / L;
      if (k14Cls(s) !== cats[k] || dl < 0.2) again();
      segs.push({ L: L, e1: e, e2: e2, s: s, cls: cats[k] }); e = e2; nodes.push(e);
    }
    const pos = [[60, 70], [260, 70], [260, 160], [460, 160], [460, 250], [640, 250]];
    const d = dw(700, 330, 'Accessible route on a site (not to scale)');
    const rects = [[71, 59, 178, 22], [249, 81, 22, 68], [271, 149, 178, 22], [449, 171, 22, 68], [471, 239, 158, 22]];
    rects.forEach(function (q, k) { d.shapes.push(sRect('seg-' + (k + 1), q[0], q[1], q[2], q[3], { weight: 2, label: String(k + 1) })); });
    pos.forEach(function (p) { d.shapes.push(sRect(null, p[0] - 11, p[1] - 11, 22, 22, { fill: 'solid' })); });
    const lab = [[60, 40, 'middle'], [260, 40, 'middle'], [246, 160, 'end'], [486, 160, 'start'], [446, 250, 'end'], [640, 280, 'middle']];
    nodes.forEach(function (v, k) { d.shapes.push(sText(lab[k][0], lab[k][1], 'P' + (k + 1) + '  EL ' + fx(v, 2), { anchor: lab[k][2], size: 14 })); });
    const ll = [[160, 98, 'middle'], [283, 115, 'start'], [360, 190, 'middle'], [483, 205, 'start'], [550, 278, 'middle']];
    segs.forEach(function (sg, k) { d.shapes.push(sText(ll[k][0], ll[k][1], sg.L + ' ft', { anchor: ll[k][2], size: 14 })); });
    d.shapes.push(sNorth(670, 50, 14));
    const win = [];
    segs.forEach(function (sg, k) { if (sg.cls === ask) win.push('seg-' + (k + 1)); });
    const tab = k14Md(['Segment', 'From', 'To', 'Elevation at start (ft)', 'Elevation at end (ft)', 'Horizontal length (ft)'], segs.map(function (sg, k) { return [String(k + 1), 'P' + (k + 1), 'P' + (k + 2), fx(sg.e1, 2), fx(sg.e2, 2), String(sg.L)]; }));
    return hot({
      prompt: 'The site plan shows an accessible route of five numbered segments between points P1 to P6; each point carries its spot elevation (EL, in feet) and each segment its horizontal length. The data are:\n\n' + tab +
        '\nThe 2010 ADA Standards limit the running slope of a ramp to 1:12 (405.2). In this problem a route segment is a walking surface when its running slope is no steeper than 1:20, a ramp when it is steeper than 1:20 and no steeper than 1:12, and not compliant as a ramp when it is steeper than 1:12. ' +
        (ask === 'steep' ? 'Click the segment whose running slope is steeper than 1:12.' : 'Click the segment that is a ramp under these rules.'),
      drawing: d, answer: win,
      hints: ['Find each segment\u2019s running slope as the change in elevation divided by its horizontal length.', 'Compare each slope with 1:20 (5%) and 1:12 (8.33%).'],
      why: 'The running slopes are ' + segs.map(function (sg, k) { return 'segment ' + (k + 1) + ': ' + fx(Math.abs(sg.e2 - sg.e1), 2) + '/' + sg.L + ' = ' + fx(100 * sg.s, 1) + '%'; }).join('; ') + '. ' + (ask === 'steep' ? 'Only segment ' + win[0].replace('seg-', '') + ' is steeper than 8.33% (1:12).' : 'Only segment ' + win[0].replace('seg-', '') + ' is steeper than 5% (1:20) and no steeper than 8.33% (1:12).'),
      meta: { kind: 'hot-segment', ask: ask, segs: segs.map(function (sg) { return { L: sg.L, e1: sg.e1, e2: sg.e2 }; }) } });
  };

  // ===== C14-10: toilet rooms, ramps and parking =====
  const k14Park = function (N) { return N <= 25 ? 1 : N <= 50 ? 2 : N <= 75 ? 3 : N <= 100 ? 4 : N <= 150 ? 5 : N <= 200 ? 6 : N <= 300 ? 7 : N <= 400 ? 8 : N <= 500 ? 9 : 9 + k14Up((N - 500) / 100); };
  const k14ParkT = k14Md(['Total spaces in the lot', 'Minimum accessible spaces'], [['1 to 25', '1'], ['26 to 50', '2'], ['51 to 75', '3'], ['76 to 100', '4'], ['101 to 150', '5'], ['151 to 200', '6'], ['201 to 300', '7'], ['301 to 400', '8'], ['401 to 500', '9'], ['More than 500', '9, plus 1 for each 100 spaces or fraction of 100 over 500']]);
  const k14RampTxt = function (n, rise) { return n + ' runs, each rising ' + fx(rise, 1) + ' in. at a slope of 1:12 and ' + fx(rise, 1) + ' ft long, with ' + (n - 1) + (n === 2 ? ' landing' : ' landings') + ' between them'; };

  G['C14-10'] = function (r) {
    const kind = r.pick(['ramp', 'parking', 'stall', 'wc', 'layout', 'hot']);
    if (kind === 'ramp') {
      const H = r.step(14, 140, 2), runs = k14Up(H / 30), ends = r.rand() < 0.5, ans = H + 5 * (runs - 1) + (ends ? 10 : 0);
      return num({
        prompt: 'The floor of an entrance (invented) is ' + ftin(H / 12) + ' above the walk. A ramp will connect them under the 2010 ADA Standards: the running slope is no steeper than 1:12 (405.2), a run rises no more than 30 in. (405.6), and each landing is at least 60 in. long (405.7.3). Use the fewest runs, divide the rise equally among them, make each run exactly 1:12, and put a 60-in. landing between runs' +
          (ends ? ' and at the top and the bottom of the ramp' : '') + '. What is the total length of the ramp, runs and landings together, in feet? Give your answer to the nearest 0.1 ft.',
        answer: fx(ans, 1), tol: '0.05', unit: 'ft',
        hints: ['Find the number of runs from the total rise and the 30-in. limit, and round up.', 'Each inch of rise needs 12 in. (1 ft) of run at 1:12; then add 5 ft for each 60-in. landing.'],
        why: 'The rise is ' + H + ' in., so ' + H + '/30 = ' + fx(H / 30, 2) + ', rounded up to ' + runs + ' run' + (runs === 1 ? '' : 's') + ' of ' + fx(H / runs, 1) + ' in. Each run is 12 \u00d7 ' + fx(H / runs, 1) + ' = ' + fx(12 * H / runs, 1) + ' in. long, so the runs total ' + H + ' ft. Landings: ' + (runs - 1) + (ends ? ' between runs plus 2 at the ends = ' + (runs + 1) : ' between runs') + ' at 5 ft each = ' + (5 * (runs - 1 + (ends ? 2 : 0))) + ' ft. The total length is ' + fx(ans, 1) + ' ft.',
        meta: { kind: kind, H: H, ends: ends } });
    }
    if (kind === 'parking') {
      const N1 = r.int(30, 560), N2 = r.int(30, 560), k = r.pick([4, 6, 8]), a1 = k14Park(N1), a2 = k14Park(N2), v1 = k14Up(a1 / k), v2 = k14Up(a2 / k);
      if (a1 < 2 || a2 < 2 || a1 === a2) again();
      return num({
        prompt: 'A campus (invented) has two parking lots, one with ' + N1 + ' spaces and one with ' + N2 + ' spaces. The invented scoping table for accessible spaces is:\n\n' + k14ParkT + '\nIn each lot, 1 of every ' + k + ' accessible spaces, or fraction thereof, must be van accessible. Each lot is counted separately. How many van-accessible spaces are required in the two lots together? Give a whole number of spaces.',
        answer: v1 + v2, tol: '0', unit: 'spaces',
        hints: ['Find the minimum number of accessible spaces for each lot from the table, one lot at a time.', 'Divide each lot\u2019s accessible spaces by ' + k + ', round up for that lot, and then add the two lots.'],
        why: 'Lot 1: ' + N1 + ' spaces need ' + a1 + ' accessible spaces, so ' + a1 + '/' + k + ' = ' + fx(a1 / k, 2) + ', rounded up to ' + v1 + '. Lot 2: ' + N2 + ' spaces need ' + a2 + ' accessible spaces, so ' + a2 + '/' + k + ' = ' + fx(a2 / k, 2) + ', rounded up to ' + v2 + '. Together ' + (v1 + v2) + ' van-accessible spaces.',
        meta: { kind: kind, N1: N1, N2: N2, k: k } });
    }
    if (kind === 'stall') {
      const n = r.int(3, 9), aisles = k14Up(n / 2), tot = (96 * n + 60 * aisles) / 12;
      return num({
        prompt: 'A row of ' + n + ' accessible car spaces (invented layout) is laid out side by side. Each space is 96 in. wide (502.2) and each access aisle is 60 in. wide (502.3.1). Two adjacent spaces may share one aisle, which sits between them; any space left over has its own aisle. Use the fewest aisles. What is the total width of the row, spaces and aisles together, in feet? Give your answer to the nearest 0.1 ft.',
        answer: fx(tot, 1), tol: '0.05', unit: 'ft',
        hints: ['Pair the spaces so that each pair shares one aisle; an odd space needs an aisle of its own.', 'Add the widths of all spaces and all aisles in inches, then divide by 12.'],
        why: 'The ' + n + ' spaces take ' + n + ' \u00d7 96 = ' + (96 * n) + ' in. They need ' + aisles + ' aisles (' + n + '/2 rounded up), which take ' + aisles + ' \u00d7 60 = ' + (60 * aisles) + ' in. The total is ' + (96 * n + 60 * aisles) + ' in., or ' + fx(tot, 1) + ' ft.',
        meta: { kind: kind, n: n } });
    }
    if (kind === 'wc') {
      const B = r.pick([14, 15, 16]), c = r.pick([11.5, 12, 13, 14, 14.5, 15, 15.5, 18.5, 19, 20, 21, 22]), a = c - B / 2, mv = c < 16 ? 16 - c : c - 18;
      return num({
        prompt: 'In a single-user toilet room (invented), the near edge of a water closet is ' + fx(a, 1) + ' in. from the side wall, and the fixture is ' + B + ' in. wide. The 2010 ADA Standards place the centerline of the water closet 16 to 18 in. from the side wall (604.2). By how many inches must the fixture be moved to bring its centerline to the nearest limit of that range? Give your answer to the nearest 0.1 in.',
        answer: fx(mv, 1), tol: '0.05', unit: 'in.',
        hints: ['The centerline of a symmetrical fixture is half its width beyond its near edge.', 'Compare the centerline distance with 16 in. and 18 in. and find how far it is from the nearer limit.'],
        why: 'The centerline is ' + fx(a, 1) + ' + ' + B + '/2 = ' + fx(c, 1) + ' in. from the wall, ' + (c < 16 ? 'which is under the 16-in. lower limit, so the fixture moves ' + fx(mv, 1) + ' in. away from the wall.' : 'which is over the 18-in. upper limit, so the fixture moves ' + fx(mv, 1) + ' in. toward the wall.'),
        meta: { kind: kind, a: a, B: B } });
    }
    if (kind === 'layout') {
      const H = r.step(34, 120, 2), n = k14Up(H / 30), rise = H / n;
      if (n < 2) again();
      const rm = H / (n - 1), rp = H / (n + 1);
      const wr = [{ t: k14RampTxt(n - 1, rm), why: 'each run would rise ' + fx(rm, 1) + ' in., more than the 30-in. limit.' },
        { t: n + ' runs, each rising ' + fx(rise, 1) + ' in. at a slope of 1:10 and ' + fx(rise * 10 / 12, 1) + ' ft long, with ' + (n - 1) + (n === 2 ? ' landing' : ' landings') + ' between them', why: 'a 1:10 slope is steeper than the 1:12 maximum.' },
        { t: k14RampTxt(n + 1, rp), why: 'it complies but uses more runs and landings than necessary, and so is longer than the fewest-run layout.' }];
      return k14Mc(r, {
        prompt: 'An entrance (invented) is ' + H + ' in. above the walk. Under the 2010 ADA Standards a ramp has a running slope no steeper than 1:12 (405.2), a run rises no more than 30 in. (405.6), and landings are at least 60 in. long (405.7.3). Which layout complies with the fewest runs and, with that number of runs, the shortest total length?',
        right: k14RampTxt(n, rise), wrong: wr,
        hints: ['Find the fewest runs that keep each run\u2019s rise at 30 in. or less.', 'Split the rise equally, use exactly 1:12 for the shortest length, and count one landing between each pair of runs.'],
        why: H + '/30 = ' + fx(H / 30, 2) + ', so the fewest runs is ' + n + ', each rising ' + fx(rise, 1) + ' in.; at 1:12 each run is ' + fx(rise, 1) + ' ft long, with ' + (n - 1) + ' landing' + (n === 2 ? '' : 's') + ' between them.',
        meta: { kind: kind, H: H, right: k14RampTxt(n, rise) } });
    }
    // hot: a toilet room plan with five lettered elements; click the one that does not comply
    const els = ['wc', 'turn', 'door', 'disp', 'lav'], bad = r.pick(els), letters = r.shuffle([0, 1, 2, 3, 4]);
    const val = { wc: bad === 'wc' ? r.pick([14, 14.5, 19, 20]) : r.pick([16, 16.5, 17, 17.5, 18]), turn: bad === 'turn' ? r.pick([54, 56, 58]) : r.pick([60, 63, 66]), door: bad === 'door' ? r.pick([29.5, 30.5, 31]) : r.pick([32, 32.5, 34, 36]),
      disp: bad === 'disp' ? r.pick([52, 54, 56]) : r.pick([40, 44, 46, 48]), lav: bad === 'lav' ? r.pick([[30, 42], [26, 48], [28, 44]]) : r.pick([[30, 48], [32, 50], [36, 48]]) };
    const nm = { wc: 'Water closet', turn: 'Turning space', door: 'Door', disp: 'Paper towel dispenser', lav: 'Lavatory clear floor space' };
    const as = { wc: 'centerline ' + val.wc + ' in. from the side wall', turn: 'circle ' + val.turn + ' in. in diameter', door: 'clear width ' + val.door + ' in.', disp: 'operable part ' + val.disp + ' in. above the floor', lav: val.lav[0] + ' in. wide along the wall by ' + val.lav[1] + ' in. out from the wall (forward approach)' };
    const L = {}; els.forEach(function (e, k) { L[e] = k14LET[letters[k]]; });
    const x0 = 30, y0 = 40, S = 2.8, RW = 336, RH = 308, cxw = x0 + RW - val.wc * S, rt = val.turn / 2 * S;
    // plan scale: 2.8 drawing units per inch, so the room is 120 in. by 110 in.
    const d = dw(480, 470, 'Single-user toilet room, 10\u2032-0\u2033 by 9\u2032-2\u2033 (not to scale)');
    d.shapes.push(sRect(null, x0, y0, RW, RH, { weight: 4 }));
    // water closet on the east side wall: 15 in. wide by 28 in. deep, centered on its centerline
    d.shapes.push(sRect('wc', cxw - 7.5 * S, y0, 15 * S, 28 * S, { fill: 'white', weight: 2, label: L.wc }));
    // lavatory clear floor space (forward approach): width along the wall, depth out from the wall, with the lavatory on the wall at its center
    const lx = x0 + 30, lw = val.lav[0] * S, ld = val.lav[1] * S;
    d.shapes.push(sRect('lav', lx, y0, lw, ld, { fill: 'none', weight: 1, dash: true, label: L.lav }));
    d.shapes.push(sRect(null, lx + lw / 2 - 11 * S, y0, 22 * S, 18 * S, { fill: 'white', weight: 2 }));
    d.shapes.push(sRect('disp', x0, y0 + 170, 8 * S, 16 * S, { fill: 'white', weight: 2, label: L.disp }));
    d.shapes.push(sCircle('turn', x0 + RW / 2 + 37, y0 + 200, rt, { weight: 1, dash: true, label: L.turn }));
    const dl = val.door * S, dx = 148;
    d.shapes.push(sDoor(dx, y0 + RH, dl, 0));
    d.shapes.push(sZone('door', dx, y0 + RH - 4, dl, 26, { label: L.door }));
    d.shapes.push(sDim(x0, y0, x0 + RW, y0, '10\u2032-0\u2033', 14));
    d.shapes.push(sDim(x0 + RW, y0, x0 + RW, y0 + RH, '9\u2032-2\u2033', 18));
    d.shapes.push(sNorth(440, 70, 14));
    const ord = els.slice().sort(function (a, b) { return L[a] < L[b] ? -1 : 1; });
    return hot({
      prompt: 'The plan shows a single-user toilet room with five lettered elements. As built, they are:\n\n' + k14Md(['Letter', 'Element', 'As built'], ord.map(function (e) { return [L[e], nm[e], as[e]]; })) +
        '\nUse these 2010 ADA Standards values: the centerline of a water closet is 16 to 18 in. from the side wall (604.2); a wheelchair turning space is a 60-in. circle (304.3); a door has at least 32 in. of clear width (404.2.3); a clear floor space is at least 30 in. by 48 in. (305.3); and an operable part is within an unobstructed forward reach of no higher than 48 in. and no lower than 15 in. (308.2.1). The door swings out of the room. Click the element that does not comply.',
      drawing: d, answer: [bad],
      hints: ['Compare each element\u2019s as-built dimension with the value that applies to it.', 'Four of the five meet their limits; look for the dimension that falls outside its range or under its minimum.'],
      why: ord.map(function (e) { return nm[e] + ' (' + L[e] + '): ' + as[e] + (e === bad ? ', which does not comply' : ', which complies'); }).join('; ') + '. The element to click is the ' + nm[bad].toLowerCase() + ', ' + L[bad] + '.',
      meta: { kind: 'hot-toilet', bad: bad, val: val } });
  };

  // ===== C14-11: plumbing, energy and zoning codes =====
  const k14Tier = function (p, F, r1, r2) { return p <= F ? k14Up(p / r1) : F / r1 + k14Up((p - F) / r2); };

  G['C14-11'] = function (r) {
    const kind = r.pick(['fixtures', 'far', 'cover', 'buildable', 'govern', 'hot']);
    if (kind === 'fixtures') {
      const N = r.step(110, 520, 10), p = k14Up(N / 2), wc = k14Tier(p, 50, 25, 50), lv = k14Tier(p, 80, 40, 80), df = k14Up(N / 100);
      const rows = [['Persons of each sex', 'Half of the occupants, rounded up', { v: p, tol: 0 }, '\u2014'], ['Water closets', '1 per 25 persons for the first 50, then 1 per 50 for the rest', { v: wc, tol: 0 }, { v: 2 * wc, tol: 0 }],
        ['Lavatories', '1 per 40 persons for the first 80, then 1 per 80 for the rest', { v: lv, tol: 0 }, { v: 2 * lv, tol: 0 }], ['Drinking fountains', '1 per 100 persons in the building', '\u2014', { v: df, tol: 0 }]];
      return tb({
        prompt: 'A business building (invented) has an occupant load of ' + N + '. The invented plumbing ratios below apply to each sex, and the occupants are half male and half female, with the number of persons of each sex rounded up. A fixture count for each sex is the first block of persons at the first ratio plus the rest at the second ratio, with each part rounded up to a whole fixture. Drinking fountains are counted for the whole building, rounded up. Complete the table.',
        header: ['Fixture', 'Ratio (adapted for this problem)', 'For each sex', 'Both sexes'], rows: rows,
        hints: ['Find the number of persons of each sex first.', 'For a fixture with two ratios, take the first block of persons at the first ratio and the remaining persons at the second, rounding each part up before adding.'],
        why: 'Persons of each sex: ' + N + '/2 = ' + fx(N / 2, 1) + ', rounded up to ' + p + '. Water closets for each sex: ' + (p <= 50 ? p + '/25 rounded up = ' + wc : '2 for the first 50, plus ' + (p - 50) + '/50 rounded up = ' + k14Up((p - 50) / 50) + ', total ' + wc) + '; for both sexes ' + (2 * wc) + '. Lavatories for each sex: ' + (p <= 80 ? p + '/40 rounded up = ' + lv : '2 for the first 80, plus ' + (p - 80) + '/80 rounded up = ' + k14Up((p - 80) / 80) + ', total ' + lv) + '; for both sexes ' + (2 * lv) + '. Drinking fountains: ' + N + '/100 rounded up = ' + df + '.',
        meta: { kind: kind, N: N } });
    }
    if (kind === 'far') {
      const W = r.step(60, 140, 10), D = r.step(100, 200, 10), far = r.pick([1, 1.5, 2, 2.5, 3]), ex = r.step(1000, 9000, 500), A = W * D, ans = far * A - ex;
      if (ans < 1000) again();
      return num({
        prompt: 'A lot (invented) is ' + W + ' ft wide and ' + D + ' ft deep. The zoning district allows a floor area ratio (FAR) of ' + far + ', which is the total gross floor area divided by the lot area. A building with ' + fmtc(ex, 0) + ' ft\u00b2 of gross floor area already stands on the lot. How many more ft\u00b2 of gross floor area may be added? Give your answer to the nearest whole ft\u00b2.',
        answer: ans, tol: '0.5', unit: 'ft\u00b2',
        hints: ['Find the lot area, then the total gross floor area that the FAR allows.', 'Subtract the floor area that already exists.'],
        why: 'The lot is ' + W + ' \u00d7 ' + D + ' = ' + fmtc(A, 0) + ' ft\u00b2. At a FAR of ' + far + ' the allowed gross floor area is ' + far + ' \u00d7 ' + fmtc(A, 0) + ' = ' + fmtc(far * A, 0) + ' ft\u00b2. Subtracting the existing ' + fmtc(ex, 0) + ' ft\u00b2 leaves ' + fmtc(ans, 0) + ' ft\u00b2.',
        meta: { kind: kind, W: W, D: D, far: far, ex: ex } });
    }
    if (kind === 'cover') {
      const W = r.step(60, 140, 10), D = r.step(100, 200, 10), far = r.pick([1, 1.5, 2, 2.5, 3, 3.5]), cov = r.pick([0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6]), q = far / cov;
      if (Math.abs(q - Math.round(q)) < 0.06) again();
      const A = W * D, fp = cov * A, gfa = far * A, st = k14Dn(gfa / fp);
      return num({
        prompt: 'A lot (invented) is ' + W + ' ft by ' + D + ' ft. The zoning district limits lot coverage (the footprint as a share of the lot area) to ' + pct(cov, 0) + ' and the floor area ratio (total gross floor area divided by lot area) to ' + far + '. A developer builds the largest footprint that the coverage limit allows, with every story the same size as the footprint. What is the greatest number of full stories the FAR allows? Give a whole number of stories.',
        answer: st, tol: '0', unit: 'stories',
        hints: ['Find the largest footprint from the coverage limit and the largest total floor area from the FAR.', 'Divide the total floor area by the footprint and round down to full stories.'],
        why: 'The lot is ' + fmtc(A, 0) + ' ft\u00b2. The footprint is at most ' + fx(cov, 2) + ' \u00d7 ' + fmtc(A, 0) + ' = ' + fmtc(fp, 0) + ' ft\u00b2, and the gross floor area is at most ' + far + ' \u00d7 ' + fmtc(A, 0) + ' = ' + fmtc(gfa, 0) + ' ft\u00b2. That is ' + fx(gfa / fp, 2) + ' stories of the full footprint, so ' + st + ' full stories.',
        meta: { kind: kind, W: W, D: D, far: far, cov: cov } });
    }
    if (kind === 'buildable' || kind === 'govern') {
      const W = r.step(60, 130, 10), D = r.step(100, 190, 10), f = r.pick([20, 25, 30]), rr = r.pick([15, 20, 25]), s = r.pick([5, 8, 10]), cov = r.pick([0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6]);
      const A = W * D, B = (W - 2 * s) * (D - f - rr), C = cov * A;
      if (W - 2 * s < 20) again();
      if (kind === 'buildable') {
        if (Math.abs(B - C) < 0.05 * Math.max(B, C)) again();
        return num({
          prompt: 'A lot (invented) is ' + W + ' ft wide and ' + D + ' ft deep. The setbacks are ' + f + ' ft at the front, ' + rr + ' ft at the rear and ' + s + ' ft at each side, and lot coverage may be no more than ' + pct(cov, 0) + ' of the lot area. What is the largest footprint, in ft\u00b2, that the lot allows? Give your answer to the nearest whole ft\u00b2.',
          answer: roundTo(Math.min(B, C), 0), tol: '0.5', unit: 'ft\u00b2',
          hints: ['Find the buildable area inside the setbacks and the footprint the coverage limit allows.', 'The footprint must satisfy both limits, so it is the smaller of the two.'],
          why: 'The buildable area is (' + W + ' \u2212 2 \u00d7 ' + s + ') \u00d7 (' + D + ' \u2212 ' + f + ' \u2212 ' + rr + ') = ' + (W - 2 * s) + ' \u00d7 ' + (D - f - rr) + ' = ' + fmtc(B, 0) + ' ft\u00b2. The coverage limit is ' + fx(cov, 2) + ' \u00d7 ' + fmtc(A, 0) + ' = ' + fmtc(C, 0) + ' ft\u00b2. The smaller, ' + fmtc(Math.min(B, C), 0) + ' ft\u00b2, governs.',
          meta: { kind: kind, W: W, D: D, f: f, r: rr, s: s, cov: cov } });
      }
      const far = r.pick([1, 1.5, 2, 2.5]), stor = r.int(2, 4), F3 = far * A / stor, bad = (W - s) * (D - f - rr);
      const vals = [B, C, F3, bad], right = Math.min(B, C, F3);
      if (!spread(vals, 0.03)) again();
      const names = ['the buildable area inside the setbacks', 'the lot coverage limit', 'the floor area ratio spread over ' + stor + ' stories'];
      const wr = [{ t: fmtc(bad, 0) + ' ft\u00b2', why: 'it used the side setback only once, as if the lot had a setback on one side.' }];
      [B, C, F3].forEach(function (v, k) { if (v !== right) wr.push({ t: fmtc(v, 0) + ' ft\u00b2', why: 'it is ' + names[k] + ', which is not the smallest of the three limits.' }); });
      return k14Mc(r, {
        prompt: 'A lot (invented) is ' + W + ' ft by ' + D + ' ft, with setbacks of ' + f + ' ft at the front, ' + rr + ' ft at the rear and ' + s + ' ft at each side. Lot coverage may be no more than ' + pct(cov, 0) + ' and the floor area ratio is ' + far + '. A ' + stor + '-story building with equal stories is planned. What is the largest footprint that satisfies the setbacks, the coverage limit and the FAR?',
        right: fmtc(right, 0) + ' ft\u00b2', wrong: wr,
        hints: ['Each rule sets its own limit on the footprint: the buildable area, the coverage and the FAR divided by the number of stories.', 'The footprint must meet all three, so it is the smallest of them.'],
        why: 'Buildable area: ' + (W - 2 * s) + ' \u00d7 ' + (D - f - rr) + ' = ' + fmtc(B, 0) + ' ft\u00b2. Coverage: ' + fx(cov, 2) + ' \u00d7 ' + fmtc(A, 0) + ' = ' + fmtc(C, 0) + ' ft\u00b2. FAR: ' + far + ' \u00d7 ' + fmtc(A, 0) + '/' + stor + ' = ' + fmtc(F3, 0) + ' ft\u00b2. The smallest, ' + fmtc(right, 0) + ' ft\u00b2, governs.',
        meta: { kind: kind, W: W, D: D, f: f, r: rr, s: s, cov: cov, far: far, stor: stor, right: fmtc(right, 0) + ' ft\u00b2' } });
    }
    // hot: a site plan with four parts of a building; click the part that violates a setback
    const sb = { front: r.pick([20, 25, 30]), rear: r.pick([15, 20, 25]), side: r.pick([5, 8, 10]) };
    const parts = ['porch', 'main', 'wing', 'addition'], bad = r.pick(parts);
    const need = { porch: sb.front, main: sb.side, wing: sb.side, addition: sb.rear };
    const dist = {};
    parts.forEach(function (p) { dist[p] = p === bad ? need[p] - (p === 'main' ? r.int(1, Math.min(need[p] - 1, 3)) : r.int(2, Math.min(need[p] - 1, 6))) : need[p] + r.int(2, 10); });
    const dp = dist.porch, dW = dist.main, dE = dist.wing, dR = dist.addition;
    const fm = dp + r.int(8, 14), mw = r.int(30, 44), md = r.step(40, 60, 2), ww = r.int(14, 22), ad = r.int(10, 20), pw = r.int(14, 20), aw = r.int(16, 26), wd = md - r.int(6, 12);
    const W = dW + mw + ww + dE, D = fm + md + ad + dR;
    if (W > 150 || D > 170) again();
    const sc = Math.min(300 / W, 340 / D), X0 = 40, Y0 = 30, px = function (x) { return X0 + x * sc; }, py = function (y) { return Y0 + (D - y) * sc; };
    const letters = r.shuffle([0, 1, 2, 3]), Lt = {}; parts.forEach(function (p, k) { Lt[p] = k14LET[letters[k]]; });
    const d = dw(420, Math.round(Y0 + D * sc + 50), 'Site plan with a proposed building in four parts (not to scale)');
    d.shapes.push(sRect(null, X0, Y0, W * sc, D * sc, { weight: 2 }));
    d.shapes.push(sRect('part-' + Lt.main.toLowerCase(), px(dW), py(fm + md), mw * sc, md * sc, { weight: 3, label: Lt.main }));
    d.shapes.push(sRect('part-' + Lt.porch.toLowerCase(), px(dW + 4), py(fm), pw * sc, (fm - dp) * sc, { weight: 3, label: Lt.porch }));
    d.shapes.push(sRect('part-' + Lt.wing.toLowerCase(), px(dW + mw), py(fm + wd), ww * sc, wd * sc, { weight: 3, label: Lt.wing }));
    d.shapes.push(sRect('part-' + Lt.addition.toLowerCase(), px(dW + 4), py(fm + md + ad), aw * sc, ad * sc, { weight: 3, label: Lt.addition }));
    // a short dimension keeps its words beside the line, outside the lot or clear of the building, so they never cross a wall
    const dimv = function (x, ya, yb, t) { const long = Math.abs(ya - yb) >= 46; d.shapes.push(sDim(x, ya, x, yb, long ? t : '', 0)); if (!long) d.shapes.push(sText(x + 6, (ya + yb) / 2, t, { size: 14 })); };
    const dimh = function (y, xa, xb, t, left) { const long = Math.abs(xa - xb) >= 46; d.shapes.push(sDim(xa, y, xb, y, long ? t : '', 0)); if (!long) d.shapes.push(left ? sText(Math.min(xa, xb) - 6, y, t, { anchor: 'end', size: 14 }) : sText(Math.max(xa, xb) + 6, y, t, { size: 14 })); };
    dimv(px(dW + 4 + pw / 2), py(0), py(dp), dp + ' ft');
    dimh(py(fm + md / 2), px(0), px(dW), dW + ' ft', true);
    dimh(py(fm + wd / 2), px(W - dE), px(W), dE + ' ft', false);
    dimv(px(dW + 4 + aw / 2), py(D - dR), py(D), dR + ' ft');
    d.shapes.push(sText(X0 + W * sc / 2, Y0 + D * sc + 24, 'Street', { anchor: 'middle', size: 14 }));
    d.shapes.push(sNorth(385, 50, 12));
    const nm = { porch: 'Entry porch (front)', main: 'Main block', wing: 'East wing', addition: 'Rear addition' };
    const order = parts.slice().sort(function (a, b) { return Lt[a] < Lt[b] ? -1 : 1; });
    const line = { porch: 'front lot line', main: 'west side lot line', wing: 'east side lot line', addition: 'rear lot line' };
    return hot({
      prompt: 'The site plan shows a proposed building in four parts, lettered A to D, on a lot with the street at the bottom. The distance from each part to the nearest lot line is written on the plan. The invented zoning ordinance sets a front setback of ' + sb.front + ' ft, a rear setback of ' + sb.rear + ' ft and side setbacks of ' + sb.side + ' ft, and no part of the building (porches and additions included) may be closer to a lot line than its setback.\n\n' +
        k14Md(['Letter', 'Part', 'Closest approach to a lot line'], order.map(function (p) { return [Lt[p], nm[p], dist[p] + ' ft to the ' + line[p]]; })) + '\nClick the part of the building that violates a setback.',
      drawing: d, answer: ['part-' + Lt[bad].toLowerCase()],
      hints: ['Match each part with the lot line it faces and the setback that applies to that line.', 'A part violates a setback when its distance to the lot line is less than the setback.'],
      why: order.map(function (p) { return Lt[p] + ' (' + nm[p].toLowerCase() + '): ' + dist[p] + ' ft to the ' + line[p] + ', setback ' + need[p] + ' ft, ' + (dist[p] < need[p] ? 'violates' : 'complies'); }).join('; ') + '. The violating part is ' + Lt[bad] + '.',
      meta: { kind: 'hot-setback', sb: sb, dist: dist, bad: bad, W: W, D: D, ids: { porch: 'part-' + Lt.porch.toLowerCase(), main: 'part-' + Lt.main.toLowerCase(), wing: 'part-' + Lt.wing.toLowerCase(), addition: 'part-' + Lt.addition.toLowerCase() },
        geo: { porch: [dW + 4, dp, dW + 4 + pw, fm], main: [dW, fm, dW + mw, fm + md], wing: [dW + mw, fm, dW + mw + ww, fm + wd], addition: [dW + 4, fm + md, dW + 4 + aw, fm + md + ad] } } });
  };

  // ===== C14-12: code analysis as a design tool =====
  // one draw of a floor for the code analysis; with wantFail, exactly one check fails and a single design change resolves it
  function k14Draw12(r, wantFail) {
    const target = wantFail ? r.pick(['exits', 'width', 'travel', 'sep']) : null;
    for (let tries = 0; tries < 600; tries++) {
      // the floor is a rectangle, so its gross area is its length times its width; the exits case needs a very large floor plate
      const big = target === 'exits', L = big ? r.step(270, 300, 10) : r.step(90, 300, 10), W = big ? r.step(270, 300, 10) : r.step(50, 300, 10), A = L * W;
      const N = k14Up(A / 150), exReq = k14Exits(N), spr = r.rand() < 0.5, limT = spr ? 300 : 200;
      if ([49, 50, 500, 501].some(function (b) { return Math.abs(N - b) <= 0.05 * b; })) continue;
      const ep = Math.max(1, exReq + r.pick(big ? [-1] : [-1, 0, 0, 1])), wreq = Math.max(0.3 * N / ep, 44), wp = r.step(36, 96, 2);
      if (ep < 2 || Math.abs(3 * N / ep - Math.round(3 * N / ep)) > 1e-9) continue; // a separation of two exits needs at least two exits
      const t = r.step(120, 330, 5), D = Math.hypot(L, W), sepReq = D / (spr ? 3 : 2), sp = r.step(30, 330, 5);
      if (Math.abs(wp - wreq) < 2 || Math.abs(t - limT) < 5 || Math.abs(sp - sepReq) < 5 || Math.abs((sepReq * 10) % 1 - 0.5) < 0.06) continue;
      const f1 = ep >= exReq ? 1 : 0, f2 = wp >= wreq ? 1 : 0, f3 = t <= limT ? 1 : 0, f4 = sp >= sepReq ? 1 : 0;
      const o = { A: A, N: N, exReq: exReq, spr: spr, limT: limT, ep: ep, wreq: wreq, wp: wp, t: t, L: L, W: W, D: D, sepReq: sepReq, sp: sp, f1: f1, f2: f2, f3: f3, f4: f4 };
      if (!wantFail) return o;
      const fails = [];
      if (!f1) fails.push('exits'); if (!f2) fails.push('width'); if (!f3 && !spr && t <= 300) fails.push('travel'); if (!f4 && !spr && sp >= D / 3 + 4) fails.push('sep');
      const real = [f1, f2, f3, f4].filter(function (x) { return !x; }).length;
      if (fails.length !== 1 || real !== 1 || (fails[0] === 'width' && !(wreq > 44))) continue;
      if (fails[0] === 'width' && !spread([wreq, 0.2 * N / ep, 44], 0.03)) continue;
      if (fails[0] !== target) continue;
      o.fail = fails[0];
      return o;
    }
    return null;
  }

  G['C14-12'] = function (r) {
    const kind = r.pick(['analysis', 'fix', 'deadend', 'hot']);
    if (kind === 'analysis' || kind === 'fix') {
      const p = k14Draw12(r, kind === 'fix');
      if (!p) again();
      const A = p.A, N = p.N, exReq = p.exReq, spr = p.spr, limT = p.limT, ep = p.ep, wreq = p.wreq, wp = p.wp, t = p.t, L = p.L, W = p.W, D = p.D, sepReq = p.sepReq, sp = p.sp, f1 = p.f1, f2 = p.f2, f3 = p.f3, f4 = p.f4;
      const rules = 'The invented occupant load factor for the floor is 150 ft\u00b2 per occupant on the gross area. ' + k14ExT + ' Each exit is a stair that serves an equal share of the occupants; the invented stair width factor is 0.3 in. per occupant and no stair may be narrower than 44 in. The travel-distance limit is 200 ft unsprinklered and 300 ft sprinklered. The two exits farthest apart must be at least one-half of the floor\u2019s overall diagonal apart, or one-third where sprinklered throughout.';
      const fl = 'The floor of the Stone Bridge Office Building (invented) is a Group B rectangle ' + L + ' ft by ' + W + ' ft with ' + fmtc(A, 0) + ' ft\u00b2 of gross area, ' + (spr ? '' : 'not ') + 'sprinklered throughout. The design provides ' + ep + (ep === 1 ? ' exit stair' : ' exit stairs') + ' of ' + wp + ' in. width each, a farthest travel distance of ' + t + ' ft, and ' + sp + ' ft between the two exits farthest apart. ';
      if (kind === 'analysis') {
        const rows = [['Occupant load (occupants)', '\u2014', { v: N, tol: 0 }, '\u2014'], ['Number of exits', { v: exReq, tol: 0 }, String(ep), { v: f1, tol: 0 }], ['Width of each exit stair (in.)', { v: roundTo(wreq, 1), tol: 0.05 }, String(wp), { v: f2, tol: 0 }],
          ['Travel distance (ft)', String(limT) + ' (limit)', String(t), { v: f3, tol: 0 }], ['Separation of the two farthest exits (ft)', { v: roundTo(sepReq, 1), tol: 0.05 }, String(sp), { v: f4, tol: 0 }]];
        return tb({
          prompt: fl + 'Complete the code analysis table for the floor: the occupant load, the number of exits required, the width each stair needs, the exit separation required, and, for each check, enter 1 if the provided value meets the requirement and 0 if it does not. ' + rules + ' Round the occupant load up to a whole occupant and round widths and separations to the nearest 0.1.',
          header: ['Item', 'Required', 'Provided', 'Complies? (1 = yes, 0 = no)'], rows: rows,
          hints: ['Work down the table in the order of a code analysis: occupant load first, because the number of exits and the stair widths depend on it.', 'Each stair serves the load divided by the number of stairs provided; then compare each provided value with its requirement.'],
          why: 'Occupant load: ' + fmtc(A, 0) + '/150 = ' + fx(A / 150, 2) + ', rounded up to ' + N + '. The thresholds require ' + exReq + ' exits; ' + ep + ' provided ' + (f1 ? 'complies' : 'does not comply') + '. Each of the ' + ep + ' stairs serves ' + fx(N / ep, 1) + ' occupants, so the width is max(0.3 \u00d7 ' + fx(N / ep, 1) + ', 44) = ' + fx(wreq, 1) + ' in.; ' + wp + ' in. ' + (f2 ? 'complies' : 'does not comply') + '. Travel distance ' + t + ' ft against ' + limT + ' ft ' + (f3 ? 'complies' : 'does not comply') +
            '. The diagonal is ' + fx(D, 1) + ' ft, so the separation is at least ' + fx(sepReq, 1) + ' ft; ' + sp + ' ft ' + (f4 ? 'complies' : 'does not comply') + '.',
          meta: { kind: kind, A: A, spr: spr, ep: ep, wp: wp, t: t, L: L, W: W, sp: sp } });
      }
      // fix: the design fails one check; which change resolves it?
      const fl2 = p.fail;
      let right, wrong, why, stem;
      if (fl2 === 'exits') {
        stem = 'The analysis finds that the floor has an occupant load of ' + N + ' and only ' + ep + ' exits.';
        right = 'Add ' + (exReq - ep === 1 ? 'one more exit' : (exReq - ep) + ' more exits') + ', so that the floor has ' + exReq + ' exits';
        wrong = [{ t: 'Widen the existing stairs', why: 'width does not change the number of exits the load requires.' }, { t: 'Sprinkler the floor throughout', why: 'sprinklers do not change the number of exits the occupant load requires.' }, { t: 'Move the existing exit so that the travel distance is shorter', why: 'travel distance is a separate check and does not change the number of exits.' }];
        why = 'The load of ' + N + ' requires ' + exReq + ' exits and the design has ' + ep + ', so an exit must be added.';
      } else if (fl2 === 'width') {
        const w1 = 0.2 * N / ep;
        stem = 'The analysis finds that each of the ' + ep + ' exit stairs is ' + wp + ' in. wide, which is less than the width that the occupant load of ' + N + ', shared equally among the stairs, requires.';
        right = 'Widen each stair to at least ' + fx(wreq, 1) + ' in.';
        wrong = [{ t: 'Widen each stair to ' + fx(w1, 1) + ' in.', why: 'it used the 0.2 in. factor for doors and other components instead of the 0.3 in. factor for stairs.' }, { t: 'Widen each stair to the 44-in. minimum', why: 'the minimum width is a floor under the calculated width; the calculated width of ' + fx(wreq, 1) + ' in. is larger.' }, { t: 'Sprinkler the floor throughout', why: 'sprinklers do not change the width factor in this problem.' }];
        why = 'Each stair serves ' + fx(N / ep, 1) + ' occupants at 0.3 in. each, which is ' + fx(wreq, 1) + ' in., more than the ' + wp + ' in. provided.';
      } else if (fl2 === 'travel') {
        stem = 'The analysis finds that the floor is not sprinklered and its farthest travel distance of ' + t + ' ft is over the 200-ft limit.';
        right = 'Sprinkler the floor throughout, so that the 300-ft limit applies';
        wrong = [{ t: 'Widen the corridors from 44 in. to 60 in.', why: 'corridor width does not shorten the path that a person walks.' }, { t: 'Reduce the occupant load of the floor', why: 'the travel-distance limit does not depend on the occupant load.' }, { t: 'Widen each exit stair', why: 'stair width has no effect on travel distance.' }];
        why = 'The ' + t + '-ft path is over 200 ft but under 300 ft, so sprinklers throughout bring it within the sprinklered limit.';
      } else {
        stem = 'The analysis finds that the floor is not sprinklered, and the two exits farthest apart are ' + sp + ' ft apart, less than one-half of the ' + fx(D, 1) + '-ft diagonal.';
        right = 'Sprinkler the floor throughout, so that one-third of the diagonal (' + fx(D / 3, 1) + ' ft) applies';
        wrong = [{ t: 'Move one exit closer to the other', why: 'that reduces the separation, which is already too small.' }, { t: 'Widen each exit stair', why: 'stair width does not change the separation of the exits.' }, { t: 'Reduce the occupant load', why: 'the separation rule depends on the diagonal of the floor, not on the occupant load.' }];
        why = 'The separation of ' + sp + ' ft is under ' + fx(D / 2, 1) + ' ft but over ' + fx(D / 3, 1) + ' ft, so sprinklers throughout make it comply.';
      }
      return k14Mc(r, {
        prompt: fl + stem + ' ' + rules + ' Which design change resolves the failed check?', right: right, wrong: wrong,
        hints: ['Identify which check failed and which quantity that check depends on.', 'Eliminate any change that does not affect the quantity the failed check uses.'],
        why: why, meta: { kind: kind, fail: fl2, A: A, N: N, ep: ep, wp: wp, t: t, L: L, W: W, sp: sp, right: right } });
    }
    if (kind === 'deadend') {
      const spr = r.rand() < 0.5, lim = spr ? 50 : 20, b = r.int(20, 60), a = r.int(b + lim + 3, b + lim + 40);
      return num({
        prompt: 'A corridor on a floor of a Group B building (invented) runs from an exit stair at its west end ' + a + ' ft to a closed end wall at the east. A second corridor branches off ' + b + ' ft from the stair and leads to another exit. A dead-end corridor is the part of a corridor that has only one way out; here that is the stretch beyond the branch. The building is ' +
          (spr ? '' : 'not ') + 'sprinklered throughout, and the invented dead-end limit is ' + lim + ' ft. By how many feet does the dead end exceed the limit? Give your answer to the nearest foot.',
        answer: a - b - lim, tol: '0.5', unit: 'ft',
        hints: ['Only the part of the corridor beyond the branch is a dead end, because a person there has no second way out.', 'Subtract the distance to the branch from the corridor\u2019s length, then subtract the limit.'],
        why: 'The dead end runs from the branch at ' + b + ' ft to the end wall at ' + a + ' ft: ' + a + ' \u2212 ' + b + ' = ' + (a - b) + ' ft. The limit is ' + lim + ' ft, so it exceeds the limit by ' + (a - b - lim) + ' ft.',
        meta: { kind: kind, a: a, b: b, spr: spr } });
    }
    // hot: click the corridor that exceeds the dead-end limit
    const spr = r.rand() < 0.5, lim = spr ? 50 : 20, LM = r.step(110, 180, 10), over = lim + r.int(6, 25), under = [0, 1].map(function () { return r.int(8, lim - 5); });
    const lens = r.shuffle([over, under[0], under[1]]);
    const sc = Math.min(560 / LM, 170 / Math.max.apply(null, lens));
    const X0 = 70, XM = X0 + LM * sc, yM = 200, cwid = 22;
    const xs = r.shuffle([0, 1, 2]).map(function (k) { return X0 + 70 + k * ((LM * sc - 140) / 2.4); }).sort(function (a, b) { return a - b; }), ups = r.shuffle([true, false, true]);
    const letters = r.shuffle([0, 1, 2, 3]), id = ['main', 'branch-1', 'branch-2', 'branch-3'], Lt = {};
    id.forEach(function (n, k) { Lt[n] = k14LET[letters[k]]; });
    const d = dw(700, 440, 'Corridors of one floor (not to scale)');
    d.shapes.push(sRect('main', X0, yM - cwid / 2, LM * sc, cwid, { weight: 2, fill: 'none', label: Lt.main }));
    const dd = [];
    xs.forEach(function (x, k) {
      const len = lens[k] * sc, up = ups[k], y0 = up ? yM - cwid / 2 - len : yM + cwid / 2;
      d.shapes.push(sRect('branch-' + (k + 1), x - cwid / 2, y0, cwid, len, { weight: 2, fill: 'none', label: Lt['branch-' + (k + 1)] }));
      d.shapes.push(sText(x + cwid / 2 + 8, y0 + len / 2, lens[k] + ' ft', { size: 14 }));
    });
    d.shapes.push(sText(X0 - 8, yM, 'Exit', { anchor: 'end', size: 14 })); d.shapes.push(sText(XM + 8, yM, 'Exit', { size: 14 }));
    d.shapes.push(sDim(X0, 412, XM, 412, LM + ' ft', 0));
    d.shapes.push(sNorth(670, 50, 14));
    const win = 'branch-' + (lens.indexOf(over) + 1);
    const order = id.slice().sort(function (a, b) { return Lt[a] < Lt[b] ? -1 : 1; });
    const lenOf = function (n) { return n === 'main' ? LM : lens[+n.slice(-1) - 1]; };
    return hot({
      prompt: 'The plan shows the corridors of one floor of a building (invented) that is ' + (spr ? '' : 'not ') + 'sprinklered throughout. The corridors are lettered A to D, and their lengths are written on the plan:\n\n' +
        k14Md(['Letter', 'Corridor', 'Length (ft)'], order.map(function (n) { return [Lt[n], n === 'main' ? 'Corridor with an exit at each end' : 'Corridor that branches off the main corridor and ends at a wall', String(lenOf(n))]; })) +
        '\nA dead-end corridor has only one way out. The invented limit on the length of a dead-end corridor is ' + lim + ' ft. Click the corridor that exceeds the dead-end limit.',
      drawing: d, answer: [win],
      hints: ['First decide which corridors are dead ends: those with only one way out.', 'Compare the length of each dead-end corridor with the limit; a long corridor with an exit at each end is not a dead end.'],
      why: 'The corridor with an exit at each end (' + Lt.main + ', ' + LM + ' ft) is not a dead end, however long it is. The dead ends are ' + order.filter(function (n) { return n !== 'main'; }).map(function (n) { return Lt[n] + ' (' + lenOf(n) + ' ft)'; }).join(', ') + '. With a limit of ' + lim + ' ft, only ' + Lt[win] + ' (' + over + ' ft) exceeds it.',
      meta: { kind: 'hot-deadend', spr: spr, lim: lim, LM: LM, lens: lens, win: win } });
  };
