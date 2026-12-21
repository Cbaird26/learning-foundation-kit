"""Find lessons whose article opens by restating the patient of their own case.

A review of T3 found this in ten of its twelve lessons: the article's opening scenario introduced the same invented
patient the lesson's @case then presents as a record to work from. It reads as repetition, and worse, it hands the
learner the case's facts in prose before they reach the record, which is the thing they are supposed to read. The
validator cannot see it, because both halves are valid on their own.

The signal is the patient's surname. A @case names its patient in the title and the first exhibit; if the article
before the first @example uses that surname too, the lesson opens on its own case patient.

A hit is not always a defect. A course may run one case deliberately through several lessons, so that the same
patient is meant to recur: D16 follows one medication error through five lessons, and its articles refer to that
patient on purpose. Read each hit and decide; the point is that nobody should have to find them by reading twelve
lessons, as T3's reviewer did.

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


def check(code):
    out = []
    for path in sorted(glob.glob(os.path.join(ROOT, 'content', code, 'L*.txt'))):
        src = open(path, encoding='utf-8').read()
        article, cases = split_lesson(src)
        if not cases:
            continue
        article_names = names_in(article)
        for case in cases:
            shared = article_names & names_in(case)
            if shared:
                out.append((os.path.basename(path)[:-4], sorted(shared)))
    return out


def main():
    codes = sys.argv[1:] or sorted(
        os.path.basename(d) for d in glob.glob(os.path.join(ROOT, 'content', '*'))
        if os.path.isdir(d) and os.path.exists(os.path.join(d, 'project.txt')))
    total = 0
    for code in codes:
        found = check(code)
        if found:
            total += len(found)
            print('%s: %d' % (code, len(found)))
            for lesson, shared in found:
                print('   %s opens on its own case patient: %s' % (lesson, ', '.join(shared)))
    print('%d courses scanned; %d lessons whose article opens on their own case patient' % (len(codes), total))
    return 1 if total else 0


if __name__ == '__main__':
    sys.exit(main())
