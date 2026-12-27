"""Sit the practice exams in the built Chemistry and Biochemistry site.

An exam is "ready" when every course it draws on has been written into the page. While courses are still being written
the test checks what it can and reports the exams that are waiting; with `final` it fails unless every exam is ready.

0. The plan: the six exams, their sizes and clocks, areas whose weights sum to 100, every source a course of this
   school with weeks from 1 to 12, and the validator's lists of the courses that feed the exams (EXAM_FEED and
   WRITTEN_FEED in toolkit/validate.py) equal to the new courses the page draws on.
1. The pages: the list, its links and sizes, a size and an area that do not exist, and the entry points.
2. Composition, checked on sittings built in the page without clicking through them. A ready exam has the stated number
   of questions and minutes at every size, its areas in the stated proportions, only the kinds of question it allows,
   no question twice, the questions on one record of data together and in their order, and no area asked for more
   questions than it holds. An exam that is not ready is drawn as far as it goes.
3. One-area drills of every ready exam: 25 questions from a single area.
4. A sitting taken through the page with the answer key, structures clicked and numbers typed: every answer accepted,
   a score of 100%, a table by area, a record of the sitting, and no lesson's level moved.
5. A sitting with its first questions skipped: that many entries in the error log, each under the course its question
   came from.
6. The written set, marked by the learner against the model answers, recorded on its own; and a drill through the page.

usage: python3 tests/practice_exam_test.py SITE_HTML [deep] [final]
       deep also sits the longest size of every ready exam with the answer key
"""
import sys, os, re, json, threading, http.server, functools, socketserver, tempfile, shutil
os.environ.setdefault('PLAYWRIGHT_BROWSERS_PATH', '/opt/pw-browsers')
from playwright.sync_api import sync_playwright

html = sys.argv[1]
DEEP, FINAL = 'deep' in sys.argv[2:], 'final' in sys.argv[2:]
HERE = os.path.dirname(os.path.abspath(__file__))
os.makedirs(os.path.join(HERE, 'tmp'), exist_ok=True)
d = tempfile.mkdtemp(dir=os.path.join(HERE, 'tmp'))
SK = ('<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1">'
      '<style>[hidden]{display:none!important}</style></head><body>')
raw = open(html, encoding='utf-8').read()
open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(raw if raw.startswith('<!doctype') else SK + raw + '</body></html>')
REUSED_IN_EXAMS = {'C14', 'C15', 'C16'}        # the courses shared with other schools that the exams draw on


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


httpd = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=d))
port = httpd.server_address[1]
threading.Thread(target=httpd.serve_forever, daemon=True).start()

PLAN = """async () => { const A = window.ToEApp, out = {};
  for (const id of Object.keys(A.MOCKS)) { const M = A.MOCKS[id];
    const codes = Array.from(new Set([].concat.apply([], M.domains.map((d) => d.from.map((f) => f[0]))))), missing = [];
    for (const c of codes) { try { const k = await A.loadCourse(c); if (!k || !k.lessons || k.lessons.length < 12) missing.push(c); } catch (e) { missing.push(c); } }
    out[id] = { title: M.title, sizes: M.sizes, perQ: M.perQ, noDrill: !!M.noDrill, types: M.types ? Object.keys(M.types) : null, breaks: M.breaks || 0, codes: codes, missing: missing,
      known: codes.filter((c) => A.COURSES.has(c)), domains: M.domains.map((d) => ({ name: d.name, short: d.short, w: d.w, from: d.from })) }; }
  return out; }"""
LOAD = """async (codes) => { const A = window.ToEApp, contents = {}; for (const c of codes) { try { contents[c] = await A.loadCourse(c); } catch (e) { /* not written yet */ } } window.__contents = contents; return Object.keys(contents); }"""
# Build a sitting in the page and describe it, without rendering it.
COMPOSE = """([id, n]) => {
  const App = window.ToEApp, contents = window.__contents, s = App.mockSession(id, n, contents);
  const rank = (k) => { const m = /:([pqeg])(\\d+)$/.exec(k); return m ? 'pqeg'.indexOf(m[1]) * 1e12 + (+m[2]) : -1; };
  return { n: s.qs.length, minutes: s.minutes, kind: s.kind, mode: s.mode, areas: s.domains.length, breaks: s.breaks, pool: App.mockPool(id, contents),
    byArea: s.domains.map((_, i) => s.qs.filter((q) => q.dom === i).length),
    types: Array.from(new Set(s.qs.map((q) => q.item.type))).sort(), byType: s.qs.reduce((o, q) => { o[q.item.type] = (o[q.item.type] || 0) + 1; return o; }, {}),
    keys: s.qs.map((q) => q.key), fresh: s.qs.filter((q) => q.generated).length, cased: s.qs.filter((q) => q.item.case).length,
    groups: s.qs.map((q) => q.item.case ? q.lessonId + '#' + q.item.case.n : null),
    ranks: s.qs.map((q) => rank(q.key)), courses: Array.from(new Set(s.qs.map((q) => q.lessonId.replace(/-[^-]*$/, '')))).sort() };
}"""
DRILL = """([id, area]) => {
  const App = window.ToEApp, M = App.MOCKS[id], s = App.mockSession(id, 25, window.__contents, area);
  return { n: s.qs.length, minutes: s.minutes, perQ: M.perQ, area: s.area, pool: s.pool, breaks: s.breaks, title: s.title,
    doms: Array.from(new Set(s.qs.map((q) => q.dom))), types: Array.from(new Set(s.qs.map((q) => q.item.type))).sort(), keys: s.qs.map((q) => q.key) };
}"""
STATE = """(key) => { const s = window.ToEApp.sessions[key]; if (!s) return null;
  if (s.finished) return {finished: true, score: s.results && s.results.score, right: s.results && s.results.right, n: s.results && s.results.n, by: s.by, used: s.used};
  const q = s.qs[s.i], it = q.item, o = {finished: false, i: s.i, n: s.qs.length, type: it.type, answer: it.answer, lessonId: q.lessonId, minutes: s.minutes, select: it.select || 'one'};
  if (it.type === 'mol') { const E = window.ToEMol, m = E.parse(it.smiles); E.layout(m, {maxW: 9}); o.ids = E.resolve(m, it.pick || 'atom', it.answer).ids; }
  return o; }"""

problems, report = [], []


def expect(ok, what):
    if not ok:
        problems.append(what)


def fmt_min(m):
    return (f'{m // 60} h' + (f' {m % 60} min' if m % 60 else '')) if m >= 60 else f'{m} min'


def quotas(weights, n):
    tot = sum(weights) or 1
    rawq = [w * n / tot for w in weights]
    q = [int(x) for x in rawq]
    left = n - sum(q)
    for _, i in sorted(((rawq[i] - q[i], -i) for i in range(len(q))), reverse=True):
        if left > 0:
            q[-i] += 1; left -= 1
    return q


def tap_part(pg, tid):
    """Tap a part of a drawn structure. The middle of a group's box can be empty (an ester is a T), so tap its first atom, as a learner would."""
    part = pg.locator(f'svg.mol-hot .mol-hit[data-t="{tid}"]')
    atom = part.locator('circle')
    (atom.first if atom.count() else part).click(force=True)
def answer(pg, st):
    t, a = st['type'], st['answer']
    if t in ('mc', 'ms'):
        for v in (a if isinstance(a, list) else [a]):
            pg.check(f'input[name="ch"][value="{v}"]')
    elif t == 'mol':
        for tid in (st['ids'] if st['select'] == 'all' else st['ids'][:1]):
            tap_part(pg, tid)
    elif t == 'self':
        pg.click('#reveal'); pg.wait_for_timeout(150); pg.click('[data-self="yes"]')
    else:
        pg.fill('#ans', str(a))


def advance(pg, key, st, click):
    if click and not (st['type'] == 'self' and click == '#submit'):
        pg.click(click)
    for _ in range(60):
        pg.wait_for_timeout(100)
        s2 = pg.evaluate(STATE, key)
        if s2 is None or s2['finished'] or s2['i'] != st['i']:
            return True
    return False


def begin(pg, key):
    pg.evaluate("(k) => { delete window.ToEApp.sessions[k]; }", key)
    pg.evaluate("location.hash = 'practice-exams'"); pg.wait_for_timeout(250)
    pg.evaluate(f"location.hash = '{key}'"); pg.wait_for_timeout(500)
    card = pg.inner_text('.ex-card') if pg.locator('.ex-card').count() else ''
    pg.click('#begin')
    for _ in range(150):
        pg.wait_for_timeout(100)
        if pg.evaluate(STATE, key): break
    return card


def sit(pg, key, skip=0):
    """Answer with the key, the first `skip` questions skipped. Returns (final state, kinds, courses of the skipped)."""
    kinds, skipped = {}, []
    for step in range(400):
        st = pg.evaluate(STATE, key)
        if st is None or st['finished']: break
        kinds[st['type']] = kinds.get(st['type'], 0) + 1
        if step < skip and pg.query_selector('#skip'):
            skipped.append(st['lessonId'].rsplit('-', 1)[0])
            ok = advance(pg, key, st, '#skip')
        else:
            try:
                answer(pg, st)
            except Exception as e:
                problems.append(f"{key}: question {st['i'] + 1} ({st['type']}, {st['lessonId']}) could not be answered: {str(e)[:140]}"); break
            ok = advance(pg, key, st, '#submit')
        if not ok:
            problems.append(f"{key}: question {st['i'] + 1} ({st['type']}, {st['lessonId']}) did not advance"); break
    return pg.evaluate(STATE, key), kinds, skipped


with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={'width': 1280, 'height': 900})
    page.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    page.route('**/fonts.gstatic.com/**', lambda r: r.abort())
    page.on('pageerror', lambda e: problems.append(f'pageerror: {e}'))
    page.goto(f'http://127.0.0.1:{port}/index.html#home')
    page.wait_for_timeout(1000)

    # ---- 0. the plan ----
    plan = page.evaluate(PLAN)
    ids = list(plan)
    expect(ids == ['organic', 'inorganic', 'physical', 'analytical', 'biochem', 'written'], f'the exams: {ids}')
    for mid, M in plan.items():
        expect(M['sizes'] == sorted(M['sizes'], reverse=True) and len(set(M['sizes'])) == len(M['sizes']), f"{mid}: sizes {M['sizes']}")
        expect(sum(x['w'] for x in M['domains']) == 100, f"{mid}: the weights of its areas sum to {sum(x['w'] for x in M['domains'])}")
        expect(M['known'] == M['codes'], f"{mid}: draws on courses this school does not have: {sorted(set(M['codes']) - set(M['known']))}")
        for dom in M['domains']:
            for code, weeks in dom['from']:
                expect(weeks and all(1 <= w <= 12 for w in weeks) and len(set(weeks)) == len(weeks), f"{mid}, {dom['short']}: weeks {weeks} of {code}")
        expect((M['types'] == ['self']) == (mid == 'written'), f"{mid}: kinds of question {M['types']}")
    # no lesson feeds two areas of one exam (it would be asked for twice)
    for mid, M in plan.items():
        seen = {}
        for di, dom in enumerate(M['domains']):
            for code, weeks in dom['from']:
                for w in weeks:
                    expect((code, w) not in seen, f"{mid}: {code} week {w} feeds two areas ({M['domains'][seen.get((code, w), 0)]['short']} and {dom['short']})")
                    seen[(code, w)] = di
    src = open(os.path.join(HERE, '..', 'toolkit', 'validate.py'), encoding='utf-8').read()
    feeds = {}
    for name in ('EXAM_FEED', 'WRITTEN_FEED'):
        m = re.search(name + r'\s*=\s*(\{[^}]*\})', src)
        feeds[name] = set(eval(m.group(1))) if m else None
        expect(m is not None, f'toolkit/validate.py has no {name}')
    graded = set().union(*[set(M['codes']) for mid, M in plan.items() if mid != 'written']) - REUSED_IN_EXAMS
    written = set(plan['written']['codes']) - REUSED_IN_EXAMS
    expect(feeds['EXAM_FEED'] == graded, f"the validator's EXAM_FEED {sorted(feeds['EXAM_FEED'] or [])} is not the new courses the graded exams draw on {sorted(graded)}")
    expect(feeds['WRITTEN_FEED'] == written, f"the validator's WRITTEN_FEED {sorted(feeds['WRITTEN_FEED'] or [])} is not the new courses the written set draws on {sorted(written)}")
    ready = [mid for mid in ids if not plan[mid]['missing']]
    waiting = {mid: plan[mid]['missing'] for mid in ids if plan[mid]['missing']}
    report.append(f'ready: {ready or "none yet"}')
    for mid, miss in waiting.items():
        report.append(f'waiting: {mid} needs {", ".join(sorted(miss, key=lambda c: (c[0], int(c[1:]))))}')
    if FINAL:
        expect(not waiting, f'not every exam is ready: {sorted(waiting)}')

    # ---- 1. the pages ----
    expect(page.locator('a[href="#practice-exams"]').count() >= 1, 'the home page has no link to the practice exams')
    page.evaluate("location.hash = 'practice-exams'"); page.wait_for_timeout(500)
    cards = page.locator('.panel h3').all_inner_texts()
    expect(cards == [plan[mid]['title'] for mid in ids], f'practice exam cards: {cards}')
    links = page.eval_on_selector_all('.panel a.btn[href^="#practice-exam-"]', 'els => els.map(e => [e.getAttribute("href"), e.textContent])')
    want_links = [[f'#practice-exam-{mid}-{n}', f'{n} questions · {fmt_min(round(n * plan[mid]["perQ"]))}'] for mid in ids for n in plan[mid]['sizes']]
    expect(links == want_links, f'size links: {links} expected {want_links}')
    drills = page.eval_on_selector_all('.panel a.btn[href^="#practice-drill-"]', 'els => els.map(e => e.getAttribute("href"))')
    expect(drills == [f'#practice-drill-{mid}-{i + 1}' for mid in ids if not plan[mid]['noDrill'] for i in range(len(plan[mid]['domains']))], f'drill links: {drills}')
    expect(plan['written']['noDrill'] and not any(plan[mid]['noDrill'] for mid in ids if mid != 'written'), 'only the written set is without drills')
    for bad_hash in ('practice-drill-organic-9', 'practice-exam-organic-77', 'practice-drill-written-1', 'practice-exam-nosuch-50'):
        page.evaluate(f"location.hash = '{bad_hash}'"); page.wait_for_timeout(350)
        expect(page.evaluate('location.hash') == '#practice-exams', f'#{bad_hash} did not go back to the list')
    page.evaluate("location.hash = 'start'"); page.wait_for_timeout(400)
    expect(page.locator('a.btn[href="#practice-exams"]').count() >= 1, 'the starting-point page has no practice exam button')
    body = page.evaluate("() => { location.hash = 'practice-exams'; return 1; }"); page.wait_for_timeout(400)
    text = page.inner_text('main')
    expect('not exams of the American Chemical Society' in text, 'the list does not say that these are not the American Chemical Society exams')

    # ---- 2. composition ----
    allcodes = sorted(set().union(*[set(M['codes']) for M in plan.values()]))
    page.evaluate(LOAD, allcodes)
    for mid in ids:
        M = plan[mid]
        allowed = {'self'} if mid == 'written' else {'mc', 'ms', 'num', 'mol'}
        is_ready = mid in ready
        for n in M['sizes']:
            for rep in range(2):
                c = page.evaluate(COMPOSE, [mid, n])
                tag = f'{mid} {n} (draw {rep + 1})'
                expect(c['kind'] == 'mock' and c['mode'] == 'exam', f"{tag}: kind {c['kind']}, mode {c['mode']}")
                expect(set(c['types']) <= allowed, f"{tag}: kinds of question {c['types']}")
                expect(len(set(c['keys'])) == len(c['keys']), f'{tag}: a question appears twice')
                expect(c['minutes'] == round(c['n'] * M['perQ']), f"{tag}: {c['minutes']} minutes for {c['n']} questions")
                expect(c['breaks'] == (M['breaks'] if n == M['sizes'][0] else 0), f"{tag}: {c['breaks']} breaks")
                if is_ready:
                    want = quotas([x['w'] for x in M['domains']], n)
                    expect(c['n'] == n, f"{tag}: {c['n']} questions")
                    expect(c['byArea'] == want, f"{tag}: areas {c['byArea']}, expected {want}")
                    short = [M['domains'][i]['short'] for i, (got, have) in enumerate(zip(want, c['pool'])) if got > have]
                    expect(not short, f"{tag}: areas {short} are asked for more questions than they hold ({want} of {c['pool']})")
                else:
                    expect(c['n'] <= n, f"{tag}: {c['n']} questions")
                # the questions on one record of data stay together and in their order
                seen, last, prev = {}, {}, None
                for g, r in zip(c['groups'], c['ranks']):
                    if g is not None:
                        if g in seen and prev != g:
                            problems.append(f'{tag}: the questions on one record are split up ({g})'); break
                        if g in last and r <= last[g]:
                            problems.append(f'{tag}: the questions on one record are out of order ({g})'); break
                        seen[g] = True; last[g] = r
                    prev = g
                if rep == 0 and n == M['sizes'][0]:
                    report.append(f"{mid} {n}{'' if is_ready else ' (not ready)'}: {c['n']} questions, {c['minutes']} min, areas {c['byArea']} from pools of {c['pool']}, kinds {c['byType']}, "
                                  f"{c['cased']} on a record, {c['fresh']} fresh, from {len(c['courses'])} courses")
        if is_ready and mid != 'written':
            two = [page.evaluate(COMPOSE, [mid, M['sizes'][-1]])['keys'] for _ in range(2)]
            expect(two[0] != two[1], f'{mid}: two sittings drew the same questions in the same order')

    # ---- 3. a drill is one area only ----
    for mid in ready:
        M = plan[mid]
        if M['noDrill']: continue
        for a in range(len(M['domains'])):
            c = page.evaluate(DRILL, [mid, a])
            tag = f"drill {mid}, {M['domains'][a]['short']}"
            expect(c['n'] == min(25, c['pool']) and c['n'] >= 20, f"{tag}: {c['n']} questions from a pool of {c['pool']}")
            expect(c['doms'] == [a] and c['area'] == a, f"{tag}: questions from areas {c['doms']}")
            expect(c['minutes'] == round(c['n'] * c['perQ']), f"{tag}: {c['minutes']} minutes for {c['n']} questions")
            expect(c['breaks'] == 0, f'{tag}: offers a break')
            expect(len(set(c['keys'])) == len(c['keys']), f'{tag}: a question appears twice')
            if c['pool'] < 60:
                report.append(f"{tag}: a pool of only {c['pool']} questions")

    # ---- 4. a sitting through the page, with the answer key ----
    graded_ids = [mid for mid in ids if mid != 'written']
    pools = {mid: sum(page.evaluate(COMPOSE, [mid, plan[mid]['sizes'][-1]])['pool']) for mid in graded_ids}
    target = next((mid for mid in graded_ids if mid in ready), None) or max(graded_ids, key=lambda m: pools[m])
    n = plan[target]['sizes'][-1]
    skills_before = page.evaluate('JSON.stringify(window.ToEApp.Store.data.skills)')
    key = f'practice-exam-{target}-{n}'
    card = begin(page, key)
    expect(f'{n} questions in {fmt_min(round(n * plan[target]["perQ"]))}' in card, f'the start card does not state the length and time: {card[:120]!r}')
    st = page.evaluate(STATE, key)
    expect(st is not None and (st['n'] == n if target in ready else 0 < st['n'] <= n), f'the sitting did not start: {st}')
    if st:
        asked = st['n']
        expect(page.inner_text('#timer').endswith('left'), 'the clock is not counting down')
        expect('you cannot go back' in page.inner_text('.ex-rules'), 'the rules line does not state the no-return rule')
        expect(page.locator('.ex-meta .chip', has_text='Week').count() == 0, 'a question shows the lesson it came from during the sitting')
        st, kinds, _ = sit(page, key)
        if not st or not st.get('finished'):
            problems.append(f'the {target} sitting did not finish')
        else:
            report.append(f"sat {target} {asked} with the key: {st['right']}/{st['n']}, by area {st['by']}, {kinds}")
            if st['score'] is None or st['score'] < 0.999:
                wrong = page.evaluate("(k) => window.ToEApp.sessions[k].qs.filter((q) => !q.first).map((q) => q.key + ' given ' + JSON.stringify(q.given) + ' key ' + JSON.stringify(q.item.answer))", key)
                problems.append(f"{key}: scored {st['score']} with the answer key: {wrong[:8]}")
            expect(page.inner_text('.score-big') == '100%', 'the results do not show 100%')
            rows = page.locator('.results table.plain tbody tr').count()
            expect(rows == sum(1 for x in st['by'] if x[1] > 0), f"the results table has {rows} rows for areas {st['by']}")
            if target in ready:
                expect(rows == len(plan[target]['domains']), 'the results have no row for every area')
            expect('Practice exams' in page.inner_text('.crumbs'), 'the results do not lead back to the practice exams')
            expect(page.locator(f'.results a[href^="#practice-drill-{target}-"]').count() >= 1, 'the results of a full sitting do not offer drills')
            expect(page.locator('.review-item .chip').count() >= asked, 'the review does not mark each question with its course')
            rec = page.evaluate(f"window.ToEApp.Store.data.tests['mock-{target}']")
            expect(isinstance(rec, list) and len(rec) == 1 and rec[0]['n'] == asked and sum(x[1] for x in rec[0]['by']) == asked, f'the sitting was not recorded: {rec}')
            expect(page.evaluate('JSON.stringify(window.ToEApp.Store.data.skills)') == skills_before, 'a practice exam moved a lesson level')
            page.evaluate("location.hash = 'practice-exams'"); page.wait_for_timeout(400)
            expect(f'Your last sittings: 100% of {asked}' in page.inner_text('.grid'), 'the list does not show the last sitting')

    # ---- 5. a sitting with its first questions skipped ----
    key = f'practice-exam-{target}-{n}'
    begin(page, key)
    st0 = page.evaluate(STATE, key)
    if st0:
        asked = st0['n']; nskip = min(4, asked - 1)
        st, kinds, skipped = sit(page, key, skip=nskip)
        if not st or not st.get('finished'):
            problems.append('the sitting with skipped questions did not finish')
        else:
            report.append(f"sat {target} {asked} with {nskip} skipped: {st['right']}/{st['n']}")
            expect(st['right'] == asked - nskip, f"expected {asked - nskip} right after {nskip} skips, got {st['right']}")
            log = page.evaluate("(window.ToEApp.Store.elog.entries || []).filter((e) => e.kind === 'mock').map((e) => e.code)")
            expect(sorted(log) == sorted(skipped), f'error log courses {sorted(log)}, expected {sorted(skipped)}')
            page.evaluate("location.hash = 'errors'"); page.wait_for_timeout(900)
            expect('practice exam' in page.inner_text('body'), 'the error log does not name the practice exam as the source')

    # ---- 6. the written set, and a drill through the page ----
    wn = plan['written']['sizes'][0]
    key = f'practice-exam-written-{wn}'
    card = begin(page, key)
    st0 = page.evaluate(STATE, key)
    if 'written' in ready:
        expect(st0 is not None and st0['n'] == wn, f'the written set did not start with {wn} questions: {st0}')
    if st0:
        asked = st0['n']
        st, kinds, _ = sit(page, key)
        if not st or not st.get('finished'):
            problems.append('the written set did not finish')
        else:
            report.append(f"sat the written set, {asked} questions marked against the model answers: {st['right']}/{st['n']}, {kinds}")
            expect(set(kinds) == {'self'}, f'the written set asked {kinds}')
            rec = page.evaluate("window.ToEApp.Store.data.tests['mock-written']")
            expect(isinstance(rec, list) and len(rec) == 1 and rec[0]['n'] == asked, f'the written set was not recorded on its own: {rec}')
    else:
        report.append('the written set has no questions yet')
    full_before = page.evaluate(f"JSON.stringify(window.ToEApp.Store.data.tests['mock-{target}'] || [])")
    # the area of the target exam that holds the most questions now
    tp = page.evaluate(COMPOSE, [target, n])['pool']
    area = max(range(len(tp)), key=lambda i: tp[i])
    key = f'practice-drill-{target}-{area + 1}'
    card = begin(page, key)
    expect(plan[target]['domains'][area]['name'] in card, f'the drill card does not name its area: {card[:140]!r}')
    st0 = page.evaluate(STATE, key)
    if st0:
        asked = st0['n']
        st, kinds, _ = sit(page, key)
        if not st or not st.get('finished'):
            problems.append('the drill did not finish')
        else:
            report.append(f"sat a drill ({plan[target]['domains'][area]['short']}) with the key: {st['right']}/{st['n']}, {kinds}")
            expect(st['right'] == asked and asked == min(25, tp[area]), f"the drill scored {st['right']} of {st['n']} with the key, from a pool of {tp[area]}")
            expect([x[1] for x in st['by']] == [asked if i == area else 0 for i in range(len(tp))], f"the drill's questions by area: {st['by']}")
            expect(page.locator('.results table.plain tbody tr').count() == 1, 'the drill results do not show exactly its one area')
            expect('questions this area holds' in page.inner_text('.results'), 'the drill results do not say how many questions the area holds')
            rec = page.evaluate(f"window.ToEApp.Store.data.tests['mock-{target}-a{area}']")
            expect(isinstance(rec, list) and len(rec) == 1 and rec[0]['n'] == asked, f'the drill was not recorded on its own: {rec}')
            expect(page.evaluate(f"JSON.stringify(window.ToEApp.Store.data.tests['mock-{target}'] || [])") == full_before, 'a drill was recorded as a full sitting')

    # ---- deep: the longest sitting of every ready exam through the page with the key ----
    if DEEP:
        for mid in ready:
            if mid == 'written': continue
            key = f"practice-exam-{mid}-{plan[mid]['sizes'][0]}"
            begin(page, key)
            st, kinds, _ = sit(page, key)
            if not st or not st.get('finished'):
                problems.append(f'{key}: did not finish')
            else:
                report.append(f"deep {key}: {st['right']}/{st['n']}, by area {st['by']}, {kinds}")
                if st['score'] is None or st['score'] < 0.999:
                    wrong = page.evaluate("(k) => window.ToEApp.sessions[k].qs.filter((q) => !q.first).map((q) => q.key + ' given ' + JSON.stringify(q.given) + ' key ' + JSON.stringify(q.item.answer))", key)
                    problems.append(f"{key}: scored {st['score']} with the answer key: {wrong[:8]}")
    b.close()
httpd.shutdown()
shutil.rmtree(d, ignore_errors=True)
print('\n'.join(report)); print('PROBLEMS:' if problems else 'no problems'); print('\n'.join(problems))
sys.exit(1 if problems else 0)
