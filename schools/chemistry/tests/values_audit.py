"""List every real-world physical value a course states, so the lead can check them against a source.

The reviewers of this school work with a search tool that returns titles and links but no page
text, so they can confirm that a source exists but cannot read a number off it. Every reviewer so
far has said so and listed the values they could not check. This script finds those values in the
content files instead of relying on each reviewer to notice them, and sorts them by how much it
would cost a learner to be told the wrong one.

A value matters here when a learner could carry it to a bench or quote it as fact: a melting or
boiling point, a density, a pKa, a wavenumber, a chemical shift, a coupling constant, a bond
length, a potential, a rate or equilibrium constant, a molar mass, a hazard statement. A value
invented for a problem does not matter, and the courses mark those in the prompt ("a value supplied
for this problem", "supplied for this problem", "written for the problem"), so lines carrying that
marker are left out.

Usage:
    python3 tests/values_audit.py            every new course
    python3 tests/values_audit.py U13 B2     named courses
    python3 tests/values_audit.py --count    one line per course
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT = os.path.join(ROOT, 'content')

# The courses written for this school; the reused ones came with their own schools and are checked there.
NEW = ['U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'U7', 'U8', 'U9', 'U10', 'U11', 'U12', 'U13', 'U14',
       'B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'C3', 'C11',
       'G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8', 'G9', 'R1', 'R2', 'R3']

# A value is reported when its line also names what kind of value it is. The weight is how much a
# wrong one costs: 3 is a number or phrase a learner could act on at a bench, 2 is one they could
# quote as fact, 1 is one that only shapes an answer they work out themselves.
KINDS = [
    (3, 'hazard statement', r'\b(H\d{3}[A-Za-z]?)\b'),
    (3, 'hazard wording', r'\b(?:(?:causes|may cause) (?:serious |severe |deep |skin |eye |respiratory |damage|burns|irritation|'
                         r'drowsiness|cancer|genetic|harm)|harmful if|fatal if|toxic if|suspected of|'
                         r'highly flammable|extremely flammable|flammable liquid)\b'),
    (3, 'melting point', r'\b(?:melt(?:s|ing)?\s*(?:point|range)?|mp)\b[^.|]{0,40}?'
                         r'(-?\d+(?:\.\d+)?)\s*(?:to|-|–|and)?\s*(-?\d+(?:\.\d+)?)?\s*(?:°\s*C|K\b)'),
    (3, 'boiling point', r'\b(?:boil(?:s|ing)?\s*(?:point)?|bp)\b[^.|]{0,40}?'
                         r'(-?\d+(?:\.\d+)?)\s*(?:°\s*C|K\b)'),
    (3, 'density', r'\bdensit(?:y|ies)\b[^.|]{0,40}?(\d+(?:\.\d+)?)'),
    (3, 'exposure limit', r'\b(?:exposure limit|PEL|TLV|TWA|STEL|IDLH)\b'),
    (2, 'pKa', r'\bp[Kk]_?a?\b[^.|]{0,30}?(-?\d+(?:\.\d+)?)'),
    (2, 'wavenumber', r'(\d{3,4})\s*(?:cm\^?\{?-1\}?|cm−1|\\mathrm\{cm\^\{-1\}\})'),
    (2, 'chemical shift', r'(?:δ|\\delta)\s*\$?\s*(-?\d+(?:\.\d+)?)'),
    (2, 'coupling constant', r'\bJ\b[^.|]{0,20}?(\d+(?:\.\d+)?)\s*Hz'),
    (2, 'bond length', r'(\d+(?:\.\d+)?)\s*(?:pm|Å|angstrom)\b'),
    (2, 'potential', r'(-?\d+(?:\.\d+)?)\s*V\b(?!\w)'),
    (2, 'molar mass', r'\b(?:molar mass|molecular weight)\b[^.|]{0,30}?(\d+(?:\.\d+)?)'),
    (1, 'rate or equilibrium constant', r'\b(?:k_?(?:obs|f|r|cat|on|off)?|K_?(?:a|b|sp|eq|d|M|w)?)\s*='),
    (1, 'half-life', r'\b(?:half-?life|t_?\{?1/2\}?)\b'),
    (1, 'enthalpy or free energy', r'(-?\d+(?:\.\d+)?)\s*kJ[ /]?mol'),
]

# Lines that say the value was made up for the problem, or that it is the learner's to find.
INVENTED = re.compile(
    r'supplied for this problem|written for the problem|invented for|for this problem|'
    r'take .{0,30} as\b|assume\b|suppose\b|hypothetical|fictional|made up', re.I)

# Fields whose text is the course talking about a value, not setting a question.
FIELDS = ('article:', 'problem:', 'solution:', 'step:', 'prompt:', 'choice:', 'hint:', 'answer:',
          'mistake:', 'overview:', 'goal:', 'material:', 'deliverable:', 'rubric:', 'tutor:',
          'key:', 'cells:', 'caption:', 'note:')


def lines_of(code):
    d = os.path.join(CONTENT, code)
    if not os.path.isdir(d):
        return
    for f in sorted(os.listdir(d)):
        if not f.endswith('.txt'):
            continue
        for n, line in enumerate(open(os.path.join(d, f), encoding='utf-8'), 1):
            yield f[:-4], n, line.rstrip('\n')


def findings(code):
    out = []
    for lesson, n, line in lines_of(code):
        s = line.strip()
        if not s or s.startswith('#'):
            continue
        if INVENTED.search(s):
            continue
        for weight, kind, pat in KINDS:
            m = re.search(pat, s, re.I)
            if not m:
                continue
            # keep the shown text short enough to read in a list
            text = re.sub(r'\s+', ' ', s)
            if len(text) > 150:
                start = max(0, m.start() - 50)
                text = ('…' if start else '') + text[start:start + 150] + '…'
            out.append((weight, code, lesson, n, kind, text))
            break
    return out


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('-')]
    count_only = '--count' in sys.argv[1:]
    codes = args or [c for c in NEW if os.path.isdir(os.path.join(CONTENT, c))]
    total = 0
    for code in codes:
        f = findings(code)
        total += len(f)
        if count_only:
            by = {}
            for weight, _, _, _, kind, _ in f:
                by[kind] = by.get(kind, 0) + 1
            top = ', '.join('%s %d' % (k, v) for k, v in sorted(by.items(), key=lambda x: -x[1])[:4])
            print('%-4s %3d values  %s' % (code, len(f), top))
            continue
        if not f:
            continue
        print('\n== %s ==' % code)
        for weight, _, lesson, n, kind, text in sorted(f, key=lambda x: (-x[0], x[2], x[3])):
            print('  [%d] %-28s %s:%d  %s' % (weight, kind, lesson, n, text))
    print('\n%d courses, %d values a learner could act on or quote. Weight 3 is worth checking '
          'against a source first.' % (len(codes), total))


if __name__ == '__main__':
    main()
