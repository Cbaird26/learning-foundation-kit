"""Find graded answers whose tolerance is wider than the rounding the prompt asks for.

A tolerance wider than the rounding accepts answers that are plainly wrong: a review of D6 found a table asked to two
decimal places whose blanks carried tol 0.5, so any value from about 0.4 to 1.4 was marked correct for a key of 0.88.
The generator tester has enforced this rule on generated items from the start; this applies the same rule to the
hand-written items of every course.

The rule, as gen/gen_test.js states it: an absolute tolerance may be at most the largest of 0.0015, 1% of the answer,
and one step of the rounding the prompt asks for ("to two decimal places" is 0.01, "to the nearest 0.1" is 0.1), or
0.5 when the answer is a whole number. A relative tolerance of 1% is accepted here: the generator tester caps it at 0.5%, but that is for exam-style problems,
and the K-12 science courses use 1% deliberately on arithmetic a learner does by hand.

In this school the courses written for it are held to a stricter rule than the reused ones, because chemistry answers
run from 1e-34 to 1e23 and a fixed floor of 0.0015 is meaningless at either end. For a new course: when the prompt asks
for significant figures, the tolerance may be at most 5% of the answer for two figures, 1% for three, 0.1% for four and
so on; when it asks for decimal places or a nearest step, at most one step of that rounding (0.5 for a whole number);
when it asks for nothing, at most one step of the precision the key is written to, or 1% of the answer. Reused courses
keep the rule above, under which they were reviewed.

Every finding is reported with how many times wider than the cap the tolerance is. A ratio just above 1 is harmless -
the 1%-of-the-answer cap is tight for small answers - so the default only reports a tolerance at least twice the cap,
which is where an answer a learner can see is wrong gets marked right. Pass --all for every finding.

A table whose prompt asks a different rounding of different columns is listed, because one cap cannot fit every
cell, and each of its cells is then judged against the precision its own key is written to in the content source
({{12.50}} wants two decimals). In a hand-written table that is legitimate, because each blank carries its own
tolerance. (It is not legitimate in a generator, where the tester applies the prompt's first rounding phrase to every
cell, so a generator's table prompt must ask for exactly one rounding.)

It also lists, for the courses written for this school, every number answer that sits on a rounding edge: asked to
decimal places with a tolerance of half a unit, while the unrounded answer (what the item's check: computes; the
validator writes these to build/CODE.exact.json) lies within 0.15 of a unit of a rounding boundary. A learner who rounds
along the way then gets the neighboring value and is marked wrong for sound work. The cure is one unit of tolerance
(two decimal places: tol 0.01), which accepts both neighbors and nothing else, or other data.

The audit reads the build, so run the validator on a course first; a missing or stale build of a named course stops
the audit, and a sweep of every course skips it by name.

usage: python3 tests/tolerance_audit.py [--all] [--min N] [CODE ...]     (no codes: every built course)
"""
import glob
import json
import math
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# the rounding a prompt asks for, as a number of decimal places
ROUNDING = [
    (r'\bto the nearest (?:whole )?(?:number|integer)\b', 0),
    (r'\bto the nearest (?:ten|10) thousand\b', -4), (r'\bto the nearest (?:hundred|100) thousand\b', -5), (r'\bto the nearest thousand\b', -3), (r'\bto the nearest million\b', -6), (r'\bto the nearest hundred\b(?! thousand)', -2), (r'\bto the nearest ten\b(?! thousand)', -1),
    (r'\bto the nearest tenth\b', 1), (r'\bto the nearest hundredth\b', 2), (r'\bto the nearest thousandth\b', 3),
    (r'\bto six decimal places\b', 6), (r'\bto five decimal places\b', 5),
    (r'\bto four decimal places\b', 4), (r'\bto three decimal places\b', 3),
    (r'\bto two decimal places\b', 2), (r'\bto one decimal place\b', 1),
    (r'\bto (?:the nearest )?(\d+) decimal places?\b', None),     # the number is in the match
    # "to the nearest 0.01 g", "to the nearest 10 mg", "to the nearest 0.1": the step is the number itself, so the
    # equivalent number of decimal places is -log10(step) and `limit` recovers the step as 10 ** -dp.
    (r'\bto the nearest (\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)(?![\d.]*\d)', 'STEP'),
    # "to the nearest kJ/mol", "to the nearest whole kelvin", "to the nearest percent": one unit of whatever is named
    (r'\bto the nearest (?:whole )?(?!tenth|hundredth|thousandth|ten\b|hundred\b|thousand\b|million\b|whole|number|integer)[a-z°µμ%][\w/·°%⁻¹²³-]*', 0),
]
WORDS = {'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6, 'seven': 7, 'eight': 8}


def sigfigs_asked(text):
    """The number of significant figures the prompt asks for, or None when it asks for none or for more than one.

    A prompt may name two counts, one describing the data and one asking for the answer ("the data have four significant
    figures; give K to three significant figures"). The count that follows "to" is the one asked for, so it decides when
    there is exactly one such; otherwise a prompt that names two different counts is taken as asking for neither."""
    t = (text or '').lower()
    rx = r'(one|two|three|four|five|six|seven|eight|\d)\s+significant\s+(?:figures?|digits?)'
    num = lambda m: WORDS.get(m.group(1), None) or int(m.group(1))
    found = {num(m) for m in re.finditer(r'\b' + rx, t)}
    if len(found) == 1:
        return found.pop()
    asked = {num(m) for m in re.finditer(r'\bto\s+' + rx, t)}
    return asked.pop() if len(asked) == 1 else None


SF_REL = {1: 0.10, 2: 0.05, 3: 0.01, 4: 0.001, 5: 0.0001, 6: 0.00001, 7: 0.000001, 8: 0.0000001}


def reused_codes():
    """The courses reused from other schools, which keep the rule they were reviewed under."""
    try:
        return {c['code'] for c in json.load(open(os.path.join(ROOT, 'work', 'courses_raw.json'))) if c.get('reusedFrom')}
    except (OSError, ValueError, KeyError, TypeError):
        return set()


REUSED = reused_codes()

# how close to a rounding boundary, in units of the last place asked for, an unrounded answer may lie before a half-unit
# tolerance is reported as fragile; and what check() finds, by course
EDGE = 0.15
EDGES = {}


def roundings_asked(text):
    """Every distinct rounding the prompt asks for, in the order it asks for them."""
    t = (text or '').lower()
    found = []
    for rx, dp in ROUNDING:
        for m in re.finditer(rx, t):
            if dp == 'STEP':
                step = float(m.group(1).replace(',', ''))
                if step <= 0:
                    continue
                v = -math.log10(step)
                if abs(v - round(v)) < 1e-9:
                    v = float(round(v))
            else:
                v = dp if dp is not None else int(m.group(1))
            found.append((m.start(), v))
    out = []
    for _, v in sorted(found):
        if v not in out:
            out.append(v)
    return out


def rounding_asked(text):
    """The one rounding the prompt asks for, or None when it states none or more than one."""
    r = roundings_asked(text)
    return r[0] if len(r) == 1 else None


def source_precisions(code):
    """Map a table's answer list to the decimal places each blank is written to in the content files.

    The build keeps only each blank's float, so a key written `{{0.200}}` to match a prompt asking for
    three decimal places arrives as 0.2 and reads as one place. The source is the only place the written
    precision survives, so read it: blocks of `cells:` lines are grouped as they appear, and a block is
    matched to an item by its whole list of values, which is unambiguous.
    """
    out = {}
    d = os.path.join(ROOT, 'content', code)
    if not os.path.isdir(d):
        return out
    for f in sorted(os.listdir(d)):
        if not f.endswith('.txt'):
            continue
        block = []
        for line in open(os.path.join(d, f), encoding='utf-8').read().split('\n') + ['']:
            if line.startswith('cells:'):
                block += re.findall(r'\{\{\s*(-?[\d.]+(?:[eE][-+]?\d+)?)\s*\}\}', line)
            elif block:
                vals, dps = [], []
                for t in block:
                    try:
                        vals.append(float(t))
                    except ValueError:
                        vals.append(None)
                    # a blank written in scientific notation (3.3e4) states significant figures, not decimal places
                    if 'e' in t.lower():
                        m = re.match(r'-?(\d+)(?:\.(\d+))?', t)
                        dps.append(('sf', len((m.group(1) or '').lstrip('0') + (m.group(2) or '')) or 1))
                    else:
                        dps.append(len(t.split('.')[1]) if '.' in t else 0)
                out[tuple(vals)] = dps
                block = []
    return out


def written_dp(value):
    """The decimal places a cell's key is written to, from its shortest exact decimal form.
    A whole number reads as 0 places; `limit` then applies its own floor of half a unit."""
    t = repr(float(value))
    if 'e' in t or 'E' in t:
        m = re.match(r'-?(\d+)(?:\.(\d+))?', t)
        return ('sf', len((m.group(1) or '').lstrip('0') + (m.group(2) or '')) or 1)
    frac = t.split('.')[1] if '.' in t else ''
    return 0 if frac == '0' else len(frac)


def limit(answer, dp, sf=None, strict=False, written=None):
    """The widest tolerance this answer and rounding allow. `strict` is the rule for the courses written for this
    school; `written` is the decimal places the key itself is written to (or ('sf', n) for a key in scientific
    notation), used only when the prompt states no rounding."""
    if not strict:
        cap = max(0.0015, 0.01 * abs(answer))
        if dp is not None:
            cap = max(cap, 10.0 ** -dp + 1e-12)
        if float(answer).is_integer():
            cap = max(cap, 0.5)
        return cap
    if sf is not None:
        return SF_REL.get(sf, 0.01) * abs(answer) * (1 + 1e-9)
    if dp is not None:
        return max(10.0 ** -dp + 1e-12, 0.5 if dp <= 0 and float(answer).is_integer() else 0)
    cap = 0.01 * abs(answer)
    if isinstance(written, tuple):
        cap = max(cap, SF_REL.get(written[1], 0.01) * abs(answer))
    elif written is not None:
        cap = max(cap, 10.0 ** -written + 1e-12)
    if float(answer).is_integer():
        cap = max(cap, 0.5)
    return cap


def abs_tol(raw, answer):
    """A tolerance as an absolute number, or None when it is not a number; '2%' is relative to the answer."""
    t = str(raw).strip()
    if not t:
        return None
    try:
        if t.endswith('%'):
            return float(t[:-1]) / 100 * abs(answer), float(t[:-1])
        return float(t), None
    except ValueError:
        return None


def items_of(course):
    """Every graded item in a built course, with where it came from."""
    for n, lesson in enumerate(course.get('lessons') or [], 1):
        for part in ('examples', 'practice', 'quiz'):
            for k, it in enumerate(lesson.get(part) or [], 1):
                if isinstance(it, dict):
                    yield 'L%02d %s %d' % (n, part, k), it
    p = course.get('project') or {}
    for k, it in enumerate(p.get('exam') or [], 1):
        yield 'project exam %d' % k, it


def source_num_precisions(code):
    """(lesson number or 'project', part, k) -> the decimal places a num item's key is written to in the source.

    The build keeps only the float, so a key written 0.20 arrives as 0.2. Sections of one kind appear in the build
    in the order they appear in the file, so the k-th @practice section of L09.txt is practice item k of lesson 9.
    """
    out = {}
    d = os.path.join(ROOT, 'content', code)
    if not os.path.isdir(d):
        return out
    for f in sorted(os.listdir(d)):
        if not f.endswith('.txt'):
            continue
        stem = f[:-4]
        if re.fullmatch(r'L\d+', stem):
            n = int(stem[1:])
        elif stem == 'project':
            n = 'project'
        else:
            continue
        counts = {}
        src = open(os.path.join(d, f), encoding='utf-8').read()
        for block in re.split(r'\n(?=@[a-z])', '\n' + src):
            block = block.strip('\n')
            m = re.match(r'@(practice|quiz|exam)\b[ \t]*(\w*)', block)
            if not m:
                continue
            part = m.group(1)
            counts[part] = counts.get(part, 0) + 1
            if m.group(2) != 'num':
                continue
            a = re.search(r'^answer:[ \t]*(-?\d+(?:\.\d+)?)[ \t]*$', block, re.M)
            if a:
                t = a.group(1)
                out[(n, part, counts[part])] = len(t.split('.')[1]) if '.' in t else 0
            a = re.search(r'^answer:[ \t]*-?(\d+(?:\.\d+)?)[eE][-+]?\d+[ \t]*$', block, re.M)
            if a:
                out[(n, part, counts[part])] = ('sf', len(a.group(1).replace('.', '').lstrip('0')) or 1)
    return out


def where_key(where):
    """'L09 practice 5' -> (9, 'practice', 5); 'project exam 2' -> ('project', 'exam', 2)."""
    a, part, k = where.split()
    return ((int(a[1:]) if a != 'project' else 'project'), part, int(k))


def check(code):
    path = os.path.join(ROOT, 'build', code + '.json')
    if not os.path.exists(path):
        # A missing build must never read as a clean course. validate.py writes build/CODE.json
        # every run, so the fix is to validate the course first; silence here would report a
        # course with no build at all as having no wide tolerances.
        raise SystemExit('%s: no build/%s.json. Run `python3 toolkit/validate.py %s` first; '
                         'this audit reads the built course, not the content files.' % (code, code, code))
    newest = max((os.path.getmtime(os.path.join(ROOT, 'content', code, f))
                  for f in os.listdir(os.path.join(ROOT, 'content', code))
                  if f.endswith('.txt')), default=0) if os.path.isdir(os.path.join(ROOT, 'content', code)) else 0
    if newest > os.path.getmtime(path) + 1:
        raise SystemExit('%s: build/%s.json is older than its content files, so this audit would read '
                         'the course as it was before the last edit. Run `python3 toolkit/validate.py %s` '
                         'first.' % (code, code, code))
    course = json.load(open(path))
    srcdp = source_precisions(code)
    numdp = source_num_precisions(code)
    out, many = [], []
    strict = code not in REUSED
    # what each number item's check: computes, unrounded (the validator writes it beside the build)
    exact = {}
    xp = os.path.join(ROOT, 'build', code + '.exact.json')
    if strict and os.path.exists(xp) and os.path.getmtime(xp) + 1 >= os.path.getmtime(path):
        try:
            exact = json.load(open(xp))
        except ValueError:
            exact = {}
    EDGES[code] = []
    for where, it in items_of(course):
        kind = it.get('type')
        prompt = it.get('prompt', '')
        dp = rounding_asked(prompt)
        sf = sigfigs_asked(prompt) if strict else None
        if kind == 'num':
            try:
                answer = float(it.get('answer'))
            except (TypeError, ValueError):
                continue
            got = abs_tol(it.get('tol'), answer)
            if got is None:
                continue
            at, rel = got
            wr = numdp.get(where_key(where))
            if strict:
                cap = limit(answer, dp, sf, True, wr)
            else:
                cap = limit(answer, dp)
                if dp is None:
                    # The prompt states no rounding, so the key's own written precision is the only statement of
                    # what the item wants: a key written 0.6 with a tolerance of 0.05 accepts exactly the values
                    # that round to 0.6, which is not a loose tolerance.
                    cap = max(cap, limit(answer, wr if not isinstance(wr, tuple) else None))
            # An answer on a rounding edge. Asked "to two decimal places" with tol 0.005, only the correctly rounded value is
            # accepted. When the unrounded answer lies close to a rounding boundary (8.2957, which is 8.30 and almost 8.29),
            # a learner who rounds along the way, or uses a four-figure logarithm, lands on the neighbor and is marked wrong
            # for sound work. One unit of the last place (tol 0.01) accepts both neighbors and nothing else.
            x = exact.get(where)
            if isinstance(x, (int, float)) and dp is not None and rel is None and dp == int(dp):
                unit = 10.0 ** -dp
                d = abs((x / unit) % 1.0 - 0.5)
                if at < 0.75 * unit and d < EDGE:
                    lo = math.floor(x / unit) * unit
                    EDGES[code].append((where, x, at, int(dp), d, lo, lo + unit))
            if rel is not None and at > cap + 1e-12:
                # A percentage is judged by what it comes to: 5% of an answer of 10 is half a unit, which a
                # whole-number answer is allowed anyway; 5% of 993 is fifty.
                out.append((at / cap, where, 'relative tolerance %g%% (%g) against the %g this answer and rounding allow'
                            % (rel, at, cap), it.get('tol'), answer, dp))
            elif rel is None and at > cap + 1e-12:
                out.append((at / cap, where, 'tolerance %g against the %g this answer and rounding allow'
                            % (at, cap), it.get('tol'), answer, dp))
        elif kind == 'table':
            per_cell = len(roundings_asked(prompt)) > 1
            if per_cell:
                # The prompt asks a different rounding of different columns, so no single cap fits every cell.
                # Each cell's own key states the precision that cell wants, so judge against that instead of
                # giving up: skipping here hid a glucose infusion rate keyed to two decimals under a tolerance
                # twelve times too wide, in a table whose other cells the same tolerance suited.
                many.append((where, 'the prompt states %d different roundings, so each cell is judged against the '
                                    'precision its own key is written to' % len(roundings_asked(prompt))))
            answers = it.get('answer') or []
            tols = it.get('tols') or []
            if it.get('tolrel') is not None:
                # one share for every blank (a rounded column feeds the next): 1% suits three figures, and 2% is the most
                if it['tolrel'] > 2:
                    out.append((it['tolrel'] / 2, where, 'a worksheet with a tolerance of %g%% (at most 2%%)' % it['tolrel'], None, answers[0] if answers else 0, dp))
                continue
            for i, a in enumerate(answers):
                try:
                    a = float(a)
                except (TypeError, ValueError):
                    continue
                at = float(tols[i]) if i < len(tols) and tols[i] is not None else 0.005
                # A cell's own key states the precision that cell wants, so it is evidence whatever the
                # prompt says: take whichever of the two allows more, since a prompt that states one
                # rounding may still hold cells written to another.
                written = (srcdp.get(tuple(float(x) if x is not None else None for x in answers)) or [None] * len(answers))
                wdp = written[i] if i < len(written) and written[i] is not None else written_dp(a)
                sfw = wdp[1] if isinstance(wdp, tuple) else None
                if sfw is not None:
                    wdp = None
                if strict:
                    # a cell is graded to the precision it is written to unless the table sets one tol: for all, and
                    # then that one tolerance has to suit this cell: one step of its own written precision, or of the
                    # rounding the prompt asks for, whichever allows more
                    cap = max(limit(a, wdp, sfw, True), limit(a, dp, None, True) if dp is not None else 0)
                else:
                    cap = max(limit(a, dp), limit(a, wdp, sfw))
                if at > cap + 1e-12:
                    out.append((at / cap, where + ' cell %d' % (i + 1),
                                'tolerance %g against the %g this value and rounding allow' % (at, cap),
                                at, a, dp))
    return out, many


def missing_tolerance(code):
    """num items whose prompt asks for significant figures but which carry no tol: at all, read from the source files."""
    out = []
    for f in sorted(glob.glob(os.path.join(ROOT, 'content', code, '*.txt'))):
        text = open(f, encoding='utf-8').read()
        for m in re.finditer(r'^@(\w+) num\b.*?(?=^@|\Z)', text, re.M | re.S):
            block = m.group(0)
            pr = re.search(r'^prompt:(.*?)(?=^\w+\*?:|\Z)', block, re.M | re.S)
            if pr and not re.search(r'^tol:', block, re.M) and sigfigs_asked(pr.group(1)) is not None:
                ans = re.search(r'^answer:\s*(.*)', block, re.M)
                out.append((os.path.basename(f)[:-4], text.count('\n', 0, m.start()) + 1, m.group(1), ans.group(1) if ans else '?'))
    return out


def main():
    args = sys.argv[1:]
    floor = 2.0
    if '--all' in args:
        args.remove('--all')
        floor = 1.0
    if '--min' in args:
        i = args.index('--min')
        floor = float(args[i + 1])
        del args[i:i + 2]
    # every built course; a build file with no content folder beside it is a cache, not a course
    codes = args or sorted(c for c in (os.path.basename(p)[:-5] for p in glob.glob(os.path.join(ROOT, 'build', '*.json')))
                           if os.path.isdir(os.path.join(ROOT, 'content', c)))
    rows, seen, unjudged, skipped = [], 0, [], []
    named = bool(args)
    for code in codes:
        try:
            found, many = check(code)
        except SystemExit as e:
            # Auditing one named course, a build that cannot be trusted is the answer: stop and say so.
            # Sweeping the workspace, it is usually a course being written right now, so record it and
            # carry on rather than letting one in-progress course hide every other course's results.
            if named:
                raise
            skipped.append((code, str(e)))
            continue
        unjudged += [(code,) + m for m in many]
        for r in found:
            seen += 1
            if r[0] >= floor:
                rows.append((code,) + r)
    rows.sort(key=lambda r: -r[1])
    for code, ratio, where, why, tol, answer, dp in rows:
        print('%5.1fx  %-5s %-22s %s  (answer %g, rounding %s)'
              % (ratio, code, where, why, answer, 'none stated' if dp is None else '%g dp' % dp))
    for code, where, why in unjudged:
        print('   ---  %-5s %-22s %s' % (code, where, why))
    edges = [(code,) + e for code in codes for e in EDGES.get(code, [])]
    for code, where, x, at, dp, d, lo, hi in edges:
        f = '%%.%df' % max(dp, 0)
        print('  EDGE  %-5s %-22s the unrounded answer %.*g lies %.2f of a unit from a rounding boundary and tol %g accepts only one of %s and %s: '
              'a learner who rounds along the way gets the other. Set tol to one unit of the last place (%g), or change the data.'
              % (code, where, max(dp, 0) + 6, x, d, at, f % lo, f % hi, 10.0 ** -dp))
    no_tol = [(c,) + x for c in codes for x in missing_tolerance(c)]
    for code, lesson, line, kind, ans in no_tol:
        print(' NOTOL  %-5s %s line %d (%s num, answer %s): asks for significant figures and sets no tol:' % (code, lesson, line, kind, ans))
    for code, why in skipped:
        print('  SKIP  %-5s %s' % (code, why.split('. ')[0]))
    print('%d courses scanned; %d tolerances above their cap, %d of them at least %gx it; %d tables judged cell by cell; '
          '%d answers on a rounding edge; %d with significant figures asked and no tol:%s'
          % (len(codes) - len(skipped), seen, len(rows), floor, len(unjudged), len(edges), len(no_tol),
             '; %d skipped for a stale or missing build' % len(skipped) if skipped else ''))
    return 1 if rows or edges else 0


if __name__ == '__main__':
    sys.exit(main())
