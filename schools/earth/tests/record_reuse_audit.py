"""Find lessons that give their own record of data away.

A lesson's @case is a record the learner is supposed to read and reason from. Three ways a lesson spoils it:

opens:    the article, a worked example or the mistakes list uses the record's own compound or its own data, which walks
          the learner through the record before the items ask them to read it.
unjoined: a practice or quiz item names the record's sample (Unknown 14, Sample B, Run 3) but has no `case:` field, so in
          an exam it is shown alone, without the record it depends on.
leaks:    the record itself draws or names the structure that its items ask the learner to find.

The signals are things a text cannot share by accident: a drawn structure (the same SMILES), a sample label (a word such
as Unknown, Sample, Compound, Lot, Batch, Run, Standard or Fraction followed by its number or letter), and data values
(numbers written to at least three significant figures, such as a chemical shift of 145.8 or a mass of 0.2514 g). Two or
more shared data values, or any shared structure or label, is a hit. Constants that many problems use (25.00, 0.1000,
298.15, 8.314 and the like) are not counted.

A hit is a defect to fix: pose the article's question with a different compound and different numbers.

usage: python3 tests/record_reuse_audit.py [CODE ...]      (no arguments: every course with content written for this school)
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MOL = re.compile(r'\{\{mol\s+([^\s|}]+)')
SMILES_FIELD = re.compile(r'^smiles:\s*(\S+)', re.M)
LABEL = re.compile(r'\b(Unknown|Sample|Compound|Lot|Batch|Run|Standard|Fraction|Specimen|Trial)\s+([A-Z]{1,2}\d*|\d+[A-Za-z]?|[A-Z]-?\d+)\b')
NUMBER = re.compile(r'(?<![\w.])(?<![A-Za-z]-)(\d+\.\d+|\d{3,})(?![\w.]*\d)')   # not the 135 of DEPT-135 or the 13 of carbon-13
COMMON = {'25.00', '25.0', '50.00', '50.0', '10.00', '10.0', '100.0', '100.00', '0.1000', '0.100', '0.0500', '0.0100', '0.010', '1.000', '1.00', '2.00', '0.500',
          '298.15', '298', '273.15', '273', '8.314', '0.08206', '96485', '6.022', '6.626', '2.998', '1.381', '101.325', '760', '1.008', '12.011', '15.999', '14.007',
          '12.01', '16.00', '14.01', '35.45', '22.99', '0.0592', '0.05916', '100', '1000', '400', '500', '300', '600', '101', '126', '151', '14.0', '7.00'}


def reused():
    try:
        return {c['code'] for c in json.load(open(os.path.join(ROOT, 'work', 'courses_raw.json'))) if c.get('reusedFrom')}
    except (OSError, ValueError, KeyError, TypeError):
        return set()


def strip_labels(smiles):
    """A SMILES without its answer labels and with its bracket hydrogens kept: [CH2:1] -> [CH2]."""
    return re.sub(r':\d+\]', ']', smiles)


def data_values(text):
    out = set()
    for m in NUMBER.finditer(text):
        t = m.group(1)
        if t in COMMON:
            continue
        digits = t.replace('.', '').lstrip('0')
        if len(digits) >= 3:
            out.add(t)
    return out


def sections(src):
    out = []
    for block in re.split(r'\n(?=@[a-z])', '\n' + src):
        block = block.strip('\n')
        if block.startswith('@'):
            out.append((re.match(r'@([a-z]+)', block).group(1), block))
    return out


def check(code):
    found = []
    for path in sorted(glob.glob(os.path.join(ROOT, 'content', code, 'L*.txt')) + glob.glob(os.path.join(ROOT, 'content', code, 'project.txt'))):
        src = open(path, encoding='utf-8').read()
        secs = sections(src)
        cases = [t for k, t in secs if k == 'case']
        if not cases:
            continue
        lesson = os.path.basename(path)[:-4]
        joined = [t for k, t in secs if k in ('practice', 'quiz', 'exam') and re.search(r'^case:\s*\d', t, re.M)]
        record = '\n'.join(cases + joined)
        rec_mols = {strip_labels(s) for s in MOL.findall(record)} | {strip_labels(s) for s in SMILES_FIELD.findall(record)}
        rec_labels = {' '.join(m) for m in LABEL.findall(record)}
        rec_values = data_values('\n'.join(cases))
        # 1. the teaching text uses the record
        for kind, text in secs:
            if kind not in ('lesson', 'article', 'example', 'mistakes', 'review'):
                continue
            mols = ({strip_labels(s) for s in MOL.findall(text)} & rec_mols)
            labels = {' '.join(m) for m in LABEL.findall(text)} & rec_labels
            values = data_values(text) & rec_values
            if mols or labels or len(values) >= 2:
                why = []
                if mols: why.append('the same structure ' + ', '.join(sorted(mols)))
                if labels: why.append('the same sample ' + ', '.join(sorted(labels)))
                if len(values) >= 2: why.append('the same data values ' + ', '.join(sorted(values)[:6]))
                found.append((lesson, 'opens', '@' + kind + ': ' + '; '.join(why)))
        # 2. an item that names the record's sample without joining the record
        for kind, text in secs:
            if kind in ('practice', 'quiz', 'exam') and not re.search(r'^case:\s*\d', text, re.M):
                labels = {' '.join(m) for m in LABEL.findall(text)} & rec_labels
                if labels:
                    first = (re.search(r'^prompt:\s*(.*)', text, re.M) or [None, ''])[1][:60]
                    found.append((lesson, 'unjoined', ', '.join(sorted(labels)) + ' in the item "' + first + '…"'))
        # 3. the record draws a structure that one of its own items offers as the right choice or asks the learner to click
        case_mols = {strip_labels(s) for c in cases for s in MOL.findall(c)}
        for text in joined:
            right = {strip_labels(s) for line in re.findall(r'^choice\*:(.*)$', text, re.M) for s in MOL.findall(line)}
            if right & case_mols:
                found.append((lesson, 'leaks', 'the record draws ' + ', '.join(sorted(right & case_mols)) + ', which one of its items offers as the right choice'))
    return found


def main():
    old = reused()
    codes = sys.argv[1:] or sorted(os.path.basename(d) for d in glob.glob(os.path.join(ROOT, 'content', '*'))
                                   if os.path.isdir(d) and os.path.basename(d) not in old)
    words = {'opens': 'uses its own record in the teaching text', 'unjoined': 'has an item that names the record\'s sample but has no `case:` field',
             'leaks': 'has a record that gives an answer away'}
    total = 0
    for code in codes:
        found = check(code)
        if found:
            print('%s: %d' % (code, len(found)))
            for lesson, what, why in found:
                total += 1
                print('   %s %s: %s' % (lesson, words[what], why))
    print('%d courses scanned; %d places where a lesson gives its own record away' % (len(codes), total))
    return 1 if total else 0


if __name__ == '__main__':
    sys.exit(main())
