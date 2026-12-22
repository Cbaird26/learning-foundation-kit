"""Find lessons whose article opens by restating the patient of their own case.

A review of T3 found this in ten of its twelve lessons: the article's opening scenario introduced the same invented
patient the lesson's @case then presents as a record to work from. It reads as repetition, and worse, it hands the
learner the case's facts in prose before they reach the record, which is the thing they are supposed to read. The
validator cannot see it, because both halves are valid on their own.

The signal is the patient's surname. A @case names its patient in the title and the first exhibit; if the article
before the first @example uses that surname too, the lesson opens on its own case patient.

A hit is a defect to fix, not a judgment to adjudicate. The rule was made strict on purpose, because this audit is
the only thing that checks it: a lesson's article, worked examples and mistakes list never name the lesson's own case
patient, and an item that names the patient joins the case with a `case:` field so that it is never shown without
the record. The one exception is a course that follows a single patient through several lessons by design; such a
course is listed in THREADS below with its patient, and the audit says that it allowed it.

usage: python3 tests/case_reuse_audit.py [CODE ...]      (no arguments: every course with content)
"""
import glob
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

TITLES = r'(?:Mr|Mrs|Ms|Miss|Dr|Mx)\.?'
# a courtesy title and a capitalised surname, with an optional given name between them
NAMED = re.compile(r'\b%s\s+(?:[A-Z][a-z\u00c0-\u024f\'-]+\s+)?([A-Z][a-z\u00c0-\u024f\'-]{2,})' % TITLES)

# surnames that are really roles or places, not patients
NOT_A_PATIENT = {'Pharmacy', 'Hospital', 'Clinic', 'Health', 'Medical', 'Center', 'Centre', 'Street', 'Road',
                 'County', 'General', 'Memorial', 'Regional', 'University', 'Community', 'Valley', 'Park'}


# Courses that follow one patient through several lessons on purpose, and say so. The surname is allowed to recur in
# those lessons' articles and examples, and the audit says that it allowed it instead of counting a hit. Add a
# course here only when its design is a thread, never to quiet a hit: D16 follows one methotrexate error at one
# pharmacy from the event through its analysis, disclosure and prevention.
THREADS = {'D16': {'Delgado', "Delgado's"}}


def names_in(text):
    return {m for m in NAMED.findall(text) if m not in NOT_A_PATIENT}


def split_lesson(src):
    """The article (everything before the first @example or @practice) and each @case block."""
    cut = len(src)
    for marker in ('\n@example', '\n@practice', '\n@quiz'):
        i = src.find(marker)
        if i != -1:
            cut = min(cut, i)
    article = src[:cut]
    cases = re.findall(r'\n@case\b(.*?)(?=\n@(?!case)|\Z)', src, re.S)
    return article, cases


def sections(src):
    """Each @section of a lesson as (kind, text): kind is the word after the @."""
    out = []
    for block in re.split(r'\n(?=@[a-z])', '\n' + src):
        block = block.strip('\n')
        if not block.startswith('@'):
            continue
        out.append((re.match(r'@([a-z]+)', block).group(1), block))
    return out


def check(code):
    """Three ways a lesson gives its own case away, each found by the patient's surname.

    opens:    the article names the case patient (the original check).
    example:  a worked example or the mistakes list names the case patient, which walks the learner through the
              record before the case asks them to read it. E2 had a worked example that was its case outright.
    unjoined: a practice or quiz item names the case patient but has no `case:` field, so in an exam it is shown
              alone, without the record it depends on. T12 had one.
    """
    out = []
    for path in sorted(glob.glob(os.path.join(ROOT, 'content', code, 'L*.txt'))):
        src = open(path, encoding='utf-8').read()
        article, cases = split_lesson(src)
        if not cases:
            continue
        lesson = os.path.basename(path)[:-4]
        case_names = set()
        for case in cases:
            case_names |= names_in(case)
        case_names -= THREADS.get(code, set())
        shared = names_in(article) & case_names
        if shared:
            out.append((lesson, 'opens', sorted(shared)))
        n_item = 0
        for kind, text in sections(src):
            if kind in ('example', 'mistakes'):
                shared = names_in(text) & case_names
                if shared:
                    out.append((lesson, 'example', sorted(shared)))
            elif kind in ('practice', 'quiz'):
                n_item += 1
                if not re.search(r'^case:\s*\d', text, re.M):
                    shared = names_in(text) & case_names
                    if shared:
                        out.append((lesson, 'unjoined', sorted(shared)))
    return out


def main():
    codes = sys.argv[1:] or sorted(
        os.path.basename(d) for d in glob.glob(os.path.join(ROOT, 'content', '*'))
        if os.path.isdir(d) and os.path.exists(os.path.join(d, 'project.txt')))
    words = {'opens': 'opens on its own case patient',
             'example': 'has a worked example or mistakes list that names its case patient',
             'unjoined': 'has an item that names the case patient but has no `case:` field'}
    totals = {'opens': 0, 'example': 0, 'unjoined': 0}
    for code in codes:
        found = check(code)
        if code in THREADS:
            print('%s: follows one patient through several lessons by design (%s), which is allowed'
                  % (code, ', '.join(sorted(n for n in THREADS[code] if "'" not in n))))
        if found:
            print('%s: %d' % (code, len(found)))
            for lesson, what, shared in found:
                totals[what] += 1
                print('   %s %s: %s' % (lesson, words[what], ', '.join(shared)))
    print('%d courses scanned; %d lessons whose article opens on their own case patient'
          % (len(codes), totals['opens']))
    if totals['example'] or totals['unjoined']:
        print('   also: %d worked examples or mistakes lists that name the case patient, %d items that name the case '
              'patient without joining the case' % (totals['example'], totals['unjoined']))
    return 1 if any(totals.values()) else 0


if __name__ == '__main__':
    sys.exit(main())
