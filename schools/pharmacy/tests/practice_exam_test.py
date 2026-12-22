"""Sit the practice exams in the built Pharmacy site.

0. The pages: the list, its links and sizes, a size that does not exist, and the entry points.
1. Composition, checked on sittings built in the page without clicking through them: every size of the NAPLEX-style
   exam, the Foundations exam and the law exam has the stated number of questions and minutes, the areas in the stated proportions,
   only one-best-answer, select-all and typed-number questions, no question twice, and each patient's questions
   together and in their order.
2. A 50-question sitting taken through the page with the answer key: every answer accepted, a score of 100%, a
   table by area, a record of the sitting, and no lesson's level moved.
   The full 225-question sitting offers the exam's two breaks: a break puts the question away, stops the clock
   and gives it back.
3. A 30-question law sitting with its first five questions skipped: five entries in the error log, each filed under
   the course its question came from, and the error log page still opens.
4. Pools and breaks: no area of any exam is asked for more questions than it holds, and only the longest sitting of
   an exam has breaks. The pool of each exam is reported, because what the page may say about meeting the same
   questions again depends on it.
5. One-area drills: 25 questions from a single area of each exam, composed for all fourteen areas, and one taken
   through the page with the key, recorded apart from the full sittings.

usage: python3 tests/practice_exam_test.py SITE_HTML [deep]      (deep also sits whole exams with the answer key)
"""
import sys, os, json, threading, http.server, functools, socketserver, tempfile, shutil
os.environ.setdefault('PLAYWRIGHT_BROWSERS_PATH', '/opt/pw-browsers')
from playwright.sync_api import sync_playwright

html = sys.argv[1]
d = tempfile.mkdtemp(dir=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tmp'))
SK = ('<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1">'
      '<style>[hidden]{display:none!important}</style></head><body>')
raw = open(html, encoding='utf-8').read()
open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(raw if raw.startswith('<!doctype') else SK + raw + '</body></html>')


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


httpd = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=d))
port = httpd.server_address[1]
threading.Thread(target=httpd.serve_forever, daemon=True).start()

# Build a sitting in the page and describe it, without rendering it.
COMPOSE = """async ([id, n]) => {
  const App = window.ToEApp, M = App.MOCKS[id];
  const codes = Array.from(new Set([].concat.apply([], M.domains.map((d) => d.from.map((f) => f[0])))));
  const contents = {};
  for (const c of codes) contents[c] = await App.loadCourse(c);
  const s = App.mockSession(id, n, contents);
  const rank = (k) => { const m = /:([pqeg])(\\d+)$/.exec(k); return m ? 'pqeg'.indexOf(m[1]) * 1e12 + (+m[2]) : -1; };
  return { n: s.qs.length, minutes: s.minutes, kind: s.kind, mode: s.mode, areas: s.domains.length, breaks: s.breaks, pool: App.mockPool(id, contents),
    byArea: s.domains.map((_, i) => s.qs.filter((q) => q.dom === i).length),
    types: Array.from(new Set(s.qs.map((q) => q.item.type))).sort(),
    keys: s.qs.map((q) => q.key), fresh: s.qs.filter((q) => q.generated).length,
    cased: s.qs.filter((q) => q.item.case).length,
    groups: s.qs.map((q) => q.item.case ? q.lessonId + '#' + q.item.case.n : null),
    ranks: s.qs.map((q) => rank(q.key)), courses: Array.from(new Set(s.qs.map((q) => q.lessonId.replace(/-[^-]*$/, '')))).sort() };
}"""
# Build a one-area drill in the page and describe it.
DRILL = """async ([id, area]) => {
  const App = window.ToEApp, M = App.MOCKS[id];
  const codes = Array.from(new Set(M.domains[area].from.map((f) => f[0])));
  const contents = {};
  for (const c of codes) contents[c] = await App.loadCourse(c);
  const s = App.mockSession(id, 25, contents, area);
  return { n: s.qs.length, minutes: s.minutes, perQ: M.perQ, area: s.area, pool: s.pool, breaks: s.breaks, title: s.title,
    doms: Array.from(new Set(s.qs.map((q) => q.dom))), types: Array.from(new Set(s.qs.map((q) => q.item.type))).sort(),
    keys: s.qs.map((q) => q.key), groups: s.qs.map((q) => q.item.case ? q.lessonId + '#' + q.item.case.n : null) };
}"""
STATE = """(key) => { const s = window.ToEApp.sessions[key]; if (!s) return null;
  if (s.finished) return {finished: true, score: s.results && s.results.score, right: s.results && s.results.right, n: s.results && s.results.n, by: s.by, used: s.used};
  const q = s.qs[s.i], it = q.item;
  return {finished: false, i: s.i, n: s.qs.length, type: it.type, answer: it.answer, lessonId: q.lessonId, minutes: s.minutes}; }"""

problems, report = [], []


def expect(ok, what):
    if not ok:
        problems.append(what)


def answer(pg, st):
    t, a = st['type'], st['answer']
    if t in ('mc', 'ms'):
        for v in (a if isinstance(a, list) else [a]):
            pg.check(f'input[name="ch"][value="{v}"]')
    else:
        pg.fill('#ans', str(a))


def advance(pg, key, st, click):
    pg.click(click)
    for _ in range(60):
        pg.wait_for_timeout(100)
        s2 = pg.evaluate(STATE, key)
        if s2 is None or s2['finished'] or s2['i'] != st['i']:
            return True
    return False


with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={'width': 1280, 'height': 900})
    page.route('**/fonts.googleapis.com/**', lambda r: r.abort())
    page.route('**/fonts.gstatic.com/**', lambda r: r.abort())
    page.on('pageerror', lambda e: problems.append(f'pageerror: {e}'))
    page.goto(f'http://127.0.0.1:{port}/index.html#home')
    page.wait_for_timeout(1000)

    # ---- the pages ----
    expect(page.locator('a[href="#practice-exams"]').count() >= 1, 'the home page has no link to the practice exams')
    page.evaluate("location.hash = 'practice-exams'"); page.wait_for_timeout(500)
    cards = page.locator('.panel h3').all_inner_texts()
    expect(cards == ['NAPLEX-style practice exam', 'Foundations practice exam', 'Pharmacy law practice exam'], f'practice exam cards: {cards}')
    links = page.eval_on_selector_all('.panel a.btn[href^="#practice-exam-"]', 'els => els.map(e => e.getAttribute("href"))')
    expect(links == ['#practice-exam-naplex-225', '#practice-exam-naplex-100', '#practice-exam-naplex-50',
                     '#practice-exam-foundations-100', '#practice-exam-foundations-50',
                     '#practice-exam-law-120', '#practice-exam-law-60', '#practice-exam-law-30'], f'size links: {links}')
    labels = page.eval_on_selector_all('.panel a.btn[href^="#practice-exam-"]', 'els => els.map(e => e.textContent)')
    expect(labels[0] == '225 questions · 6 h' and labels[3] == '100 questions · 2 h 40 min' and labels[5] == '120 questions · 2 h 30 min', f'size labels: {labels}')
    drills = page.eval_on_selector_all('.panel a.btn[href^="#practice-drill-"]', 'els => els.map(e => e.getAttribute("href"))')
    expect(drills == [f'#practice-drill-naplex-{i}' for i in range(1, 6)] + [f'#practice-drill-foundations-{i}' for i in range(1, 7)] +
           [f'#practice-drill-law-{i}' for i in range(1, 4)], f'drill links: {drills}')
    page.evaluate("location.hash = 'practice-drill-law-9'"); page.wait_for_timeout(400)
    expect(page.evaluate('location.hash') == '#practice-exams', 'a drill of an area that does not exist did not go back to the list')
    page.evaluate("location.hash = 'practice-exam-naplex-77'"); page.wait_for_timeout(400)
    expect(page.evaluate('location.hash') == '#practice-exams', 'a size that does not exist did not go back to the list')
    page.evaluate("location.hash = 'start'"); page.wait_for_timeout(400)
    expect(page.locator('a.btn[href="#practice-exams"]').count() == 1, 'the starting-point page has no practice exam button')

    # ---- composition ----
    want = {("naplex", 225): (360, [57, 56, 90, 11, 11]), ('naplex', 100): (160, [25, 25, 40, 5, 5]),
            ('naplex', 50): (80, [13, 13, 20, 2, 2]), ('foundations', 100): (160, [18, 26, 10, 14, 18, 14]),
            ('foundations', 50): (80, [9, 13, 5, 7, 9, 7]), ('law', 120): (150, None), ('law', 60): (75, None), ('law', 30): (38, None)}
    for (mid, n), (minutes, areas) in want.items():
        for rep in range(3 if n >= 100 else 2):
            c = page.evaluate(COMPOSE, [mid, n])
            tag = f'{mid} {n} (draw {rep + 1})'
            expect(c['n'] == n, f"{tag}: {c['n']} questions")
            expect(c['minutes'] == minutes, f"{tag}: {c['minutes']} minutes, expected {minutes}")
            expect(c['kind'] == 'mock' and c['mode'] == 'exam', f"{tag}: kind {c['kind']}, mode {c['mode']}")
            expect(set(c['types']) <= {'mc', 'ms', 'num'}, f"{tag}: question types {c['types']}")
            expect(len(set(c['keys'])) == len(c['keys']), f'{tag}: a question appears twice')
            expect(sum(c['byArea']) == n, f"{tag}: areas sum to {sum(c['byArea'])}")
            if areas:
                expect(c['byArea'] == areas, f"{tag}: areas {c['byArea']}, expected {areas}")
            else:
                expect(all(x > 0 for x in c['byArea']), f"{tag}: an area has no questions: {c['byArea']}")
            # a patient's questions together and in their order
            seen, last, prev = {}, {}, None
            for g, r in zip(c['groups'], c['ranks']):
                if g is not None:
                    if g in seen and prev != g:
                        problems.append(f'{tag}: the questions on one patient are split up ({g})'); break
                    if g in last and r <= last[g]:
                        problems.append(f'{tag}: the questions on one patient are out of order ({g})'); break
                    seen[g] = True; last[g] = r
                prev = g
            if rep == 0:
                report.append(f"{tag}: {c['n']} questions, {c['minutes']} min, areas {c['byArea']}, {c['cased']} on a patient record, "
                              f"{c['fresh']} fresh, from {len(c['courses'])} courses")
    two = [page.evaluate(COMPOSE, ['naplex', 100])['keys'] for _ in range(2)]
    expect(two[0] != two[1], 'two sittings drew the same questions in the same order')

    # ---- every area can supply its share of the longest sitting, and only the longest sitting has breaks ----
    # A sitting that asks an area for more questions than it holds comes up short without saying so. The pool is
    # reported as well, because what the page tells a learner about meeting the same questions again depends on it.
    for mid, n, breaks in (('naplex', 225, 2), ('naplex', 100, 0), ('foundations', 100, 1), ('foundations', 50, 0),
                           ('law', 120, 0), ('law', 30, 0)):
        c = page.evaluate(COMPOSE, [mid, n])
        expect(c['breaks'] == breaks, f"{mid} {n}: {c['breaks']} breaks, expected {breaks}")
        short = [i for i, (got, have) in enumerate(zip(c['byArea'], c['pool'])) if got > have]
        expect(not short, f"{mid} {n}: areas {short} are asked for more questions than they hold ({c['byArea']} of {c['pool']})")
        if n in (225, 120) or (mid, n) == ('foundations', 100):
            report.append(f"{mid} {n}: takes {c['byArea']} from pools of {c['pool']} ({sum(c['pool'])} questions in all)")

    # ---- a drill is one area only ----
    for mid, areas in (('naplex', 5), ('foundations', 6), ('law', 3)):
        for a in range(areas):
            c = page.evaluate(DRILL, [mid, a])
            tag = f'drill {mid} area {a + 1}'
            expect(c['n'] == min(25, c['pool']) and c['n'] >= 20, f"{tag}: {c['n']} questions from a pool of {c['pool']}")
            expect(c['doms'] == [a] and c['area'] == a, f"{tag}: questions from areas {c['doms']}")
            expect(c['minutes'] == round(c['n'] * c['perQ']), f"{tag}: {c['minutes']} minutes for {c['n']} questions")
            expect(c['breaks'] == 0, f"{tag}: offers a break")
            expect(set(c['types']) <= {'mc', 'ms', 'num'}, f"{tag}: question types {c['types']}")
            expect(len(set(c['keys'])) == len(c['keys']), f'{tag}: a question appears twice')
            seen, prev = set(), None
            for g in c['groups']:
                if g is not None and g in seen and prev != g:
                    problems.append(f'{tag}: the questions on one patient are split up ({g})'); break
                if g is not None: seen.add(g)
                prev = g
            if a == 0 or c['pool'] < 75:
                report.append(f"{tag}: {c['n']} questions in {c['minutes']} min from a pool of {c['pool']}")

    # ---- the full sitting has the exam's two breaks, and they stop the clock ----
    key = 'practice-exam-naplex-225'
    page.evaluate(f"location.hash = '{key}'"); page.wait_for_timeout(500)
    page.click('#begin')
    for _ in range(100):
        page.wait_for_timeout(100)
        if page.evaluate(STATE, key): break
    st = page.evaluate(STATE, key)
    expect(st is not None and st['n'] == 225 and st['minutes'] == 360, f'the full sitting did not start: {st}')
    if st:
        expect(page.inner_text('#brk') == 'Take a break (2 left)', 'the full sitting does not offer two breaks')
        advance(page, key, st, '#skip')
        page.click('#brk'); page.wait_for_timeout(1300)
        expect(page.locator('#brk-left').count() == 1 and page.locator('.ex-prompt').count() == 0, 'a break does not put the question away')
        expect('of the break left' in page.inner_text('#brk-left'), 'the break shows no countdown')
        page.click('#brk-end'); page.wait_for_timeout(300)
        b1 = page.evaluate("(k) => { const s = window.ToEApp.sessions[k]; return {i: s.i, breaks: s.breaks, paused: s.paused, onBreak: s.onBreak}; }", key)
        expect(b1['i'] == 1 and b1['breaks'] == 1 and b1['onBreak'] is None and 1000 <= b1['paused'] <= 4000, f'after a break: {b1}')
        expect(page.inner_text('#brk') == 'Take a break (1 left)', 'the second break is not offered after the first')
        # the clock must show the time allowed less the time worked, the break left out: compare it with the session's own figures
        shown = page.inner_text('#timer').replace(' left', '').split(':')
        shown = int(shown[0]) * 60 + int(shown[1])
        worked, total = page.evaluate("(k) => { const s = window.ToEApp.sessions[k]; return [(Date.now() - s.startedAt - s.paused) / 1000, (Date.now() - s.startedAt) / 1000]; }", key)
        expect(abs(shown - (360 * 60 - int(worked))) <= 1, f'the clock shows {shown} s left after {worked:.1f} s of work')
        expect(total - worked >= 1.0, f'the break was not left out of the clock: worked {worked:.1f} s of {total:.1f} s')
        report.append(f"a break in the full sitting stopped the clock for {b1['paused']} ms and left {b1['breaks']} break")
    page.evaluate("delete window.ToEApp.sessions['practice-exam-naplex-225']")

    # ---- a sitting through the page, with the answer key ----
    skills_before = page.evaluate('JSON.stringify(window.ToEApp.Store.data.skills)')
    key = 'practice-exam-naplex-50'
    page.evaluate(f"location.hash = '{key}'"); page.wait_for_timeout(500)
    expect('50 questions in 1 h 20 min' in page.inner_text('.ex-card'), 'the start card does not state the length and time')
    page.click('#begin')
    for _ in range(100):
        page.wait_for_timeout(100)
        if page.evaluate(STATE, key): break
    st = page.evaluate(STATE, key)
    expect(st is not None and st['n'] == 50 and st['minutes'] == 80, f'the 50-question sitting did not start: {st}')
    if st:
        expect(page.inner_text('#timer').endswith('left'), 'the clock is not counting down')
        expect('you cannot go back' in page.inner_text('.ex-rules'), 'the rules line does not state the no-return rule')
        expect(page.locator('#brk').count() == 0, 'a short sitting offers a break')
        expect(page.locator('.ex-meta .chip', has_text='Week').count() == 0, 'a question shows the lesson it came from during the sitting')
        kinds = {}
        for step in range(60):
            st = page.evaluate(STATE, key)
            if st is None or st['finished']: break
            kinds[st['type']] = kinds.get(st['type'], 0) + 1
            try:
                answer(page, st)
            except Exception as e:
                problems.append(f"question {st['i'] + 1} ({st['type']}, {st['lessonId']}) could not be answered: {str(e)[:140]}"); break
            if not advance(page, key, st, '#submit'):
                problems.append(f"question {st['i'] + 1} ({st['type']}, {st['lessonId']}) did not advance"); break
        st = page.evaluate(STATE, key)
        if not st or not st.get('finished'):
            problems.append('the 50-question sitting did not finish')
        else:
            report.append(f"sat 50 with the key: {st['right']}/{st['n']}, by area {st['by']}, {kinds}")
            expect(st['score'] is not None and st['score'] > 0.999, f"scored {st['score']} with the answer key")
            expect(page.inner_text('.score-big') == '100%', 'the results do not show 100%')
            expect(page.locator('.results table.plain tbody tr').count() == 5, 'the results have no table by area with five rows')
            expect('Practice exams' in page.inner_text('.crumbs'), 'the results do not lead back to the practice exams')
            expect(page.locator('.results a[href^="#practice-drill-naplex-"]').count() == 5, 'the results of a full sitting do not offer a drill of each area')
            expect(page.locator('.review-item .chip').count() >= 50, 'the review does not mark each question with its course')
            rec = page.evaluate("window.ToEApp.Store.data.tests['mock-naplex']")
            expect(isinstance(rec, list) and len(rec) == 1 and rec[0]['n'] == 50 and sum(x[1] for x in rec[0]['by']) == 50, f'the sitting was not recorded: {rec}')
            expect(page.evaluate('JSON.stringify(window.ToEApp.Store.data.skills)') == skills_before, 'a practice exam moved a lesson level')
            page.evaluate("location.hash = 'practice-exams'"); page.wait_for_timeout(400)
            expect('Your last sittings: 100% of 50' in page.inner_text('.grid'), 'the list does not show the last sitting')

    # ---- a law sitting with five questions skipped ----
    key = 'practice-exam-law-30'
    page.evaluate(f"location.hash = '{key}'"); page.wait_for_timeout(500)
    page.click('#begin')
    for _ in range(100):
        page.wait_for_timeout(100)
        if page.evaluate(STATE, key): break
    skipped = []
    for step in range(40):
        st = page.evaluate(STATE, key)
        if st is None or st['finished']: break
        if step < 5:
            skipped.append(st['lessonId'].rsplit('-', 1)[0])
            ok = advance(page, key, st, '#skip')
        else:
            answer(page, st); ok = advance(page, key, st, '#submit')
        if not ok:
            problems.append(f"law question {st['i'] + 1} did not advance"); break
    st = page.evaluate(STATE, key)
    if not st or not st.get('finished'):
        problems.append('the law sitting did not finish')
    else:
        report.append(f"sat 30 law with five skipped: {st['right']}/{st['n']}, by area {st['by']}")
        expect(st['right'] == 25, f"expected 25 right after five skips, got {st['right']}")
        log = page.evaluate("(window.ToEApp.Store.elog.entries || []).filter((e) => e.kind === 'mock').map((e) => e.code)")
        expect(sorted(log) == sorted(skipped), f'error log courses {sorted(log)}, expected {sorted(skipped)}')
        page.evaluate("location.hash = 'errors'"); page.wait_for_timeout(900)
        expect('practice exam' in page.inner_text('body'), 'the error log does not name the practice exam as the source')
    # ---- a drill through the page with the key: its own record, its one area, and the way back from a full sitting ----
    key = 'practice-drill-foundations-2'
    full_before = page.evaluate("JSON.stringify(window.ToEApp.Store.data.tests['mock-foundations'] || [])")
    page.evaluate(f"location.hash = '{key}'"); page.wait_for_timeout(500)
    card = page.inner_text('.ex-card')
    expect('Calculations' in card and '25 questions in 40 min' in card, f'the drill card does not name its area and length: {card[:120]!r}')
    page.click('#begin')
    for _ in range(100):
        page.wait_for_timeout(100)
        if page.evaluate(STATE, key): break
    for step in range(40):
        st = page.evaluate(STATE, key)
        if st is None or st['finished']: break
        try:
            answer(page, st)
        except Exception as e:
            problems.append(f"drill question {st['i'] + 1} ({st['type']}, {st['lessonId']}) could not be answered: {str(e)[:140]}"); break
        if not advance(page, key, st, '#submit'):
            problems.append(f"drill question {st['i'] + 1} did not advance"); break
    st = page.evaluate(STATE, key)
    if not st or not st.get('finished'):
        problems.append('the drill did not finish')
    else:
        report.append(f"sat a calculations drill with the key: {st['right']}/{st['n']}, by area {st['by']}")
        expect(st['right'] == 25 and st['n'] == 25, f"the drill scored {st['right']} of {st['n']} with the key")
        expect([x[1] for x in st['by']] == [0, 25, 0, 0, 0, 0], f"the drill's questions by area: {st['by']}")
        expect(page.locator('.results table.plain tbody tr').count() == 1, 'the drill results do not show exactly its one area')
        expect('of the' in page.inner_text('.results') and 'questions this area holds' in page.inner_text('.results'), 'the drill results do not say how many questions the area holds')
        rec = page.evaluate("window.ToEApp.Store.data.tests['mock-foundations-a1']")
        expect(isinstance(rec, list) and len(rec) == 1 and rec[0]['n'] == 25, f'the drill was not recorded on its own: {rec}')
        expect(page.evaluate("JSON.stringify(window.ToEApp.Store.data.tests['mock-foundations'] || [])") == full_before, 'a drill was recorded as a full sitting')
    # ---- deep: whole sittings through the page with the key, to put several hundred questions through this path ----
    if len(sys.argv) > 2 and sys.argv[2] == 'deep':
        for key, n in (('practice-exam-naplex-225', 225), ('practice-exam-law-120', 120), ('practice-exam-foundations-100', 100)):
            page.evaluate(f"delete window.ToEApp.sessions['{key}']")
            page.evaluate("location.hash = 'practice-exams'"); page.wait_for_timeout(300)
            page.evaluate(f"location.hash = '{key}'"); page.wait_for_timeout(500)
            page.click('#begin')
            for _ in range(100):
                page.wait_for_timeout(100)
                if page.evaluate(STATE, key): break
            kinds = {}
            for step in range(n + 10):
                st = page.evaluate(STATE, key)
                if st is None or st['finished']: break
                kinds[st['type']] = kinds.get(st['type'], 0) + 1
                try:
                    answer(page, st)
                except Exception as e:
                    problems.append(f"{key}: question {st['i'] + 1} ({st['type']}, {st['lessonId']}) could not be answered: {str(e)[:140]}"); break
                if not advance(page, key, st, '#submit'):
                    problems.append(f"{key}: question {st['i'] + 1} ({st['type']}, {st['lessonId']}) did not advance"); break
            st = page.evaluate(STATE, key)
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
