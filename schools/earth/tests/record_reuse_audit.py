"""Find lessons that give their own case away.

A lesson's @case is a set of exhibits the learner is supposed to read and reason from. Two ways a lesson spoils it:

opens:    the article, a worked example or the mistakes list uses the case's own place, its stations or its data, which
          walks the learner through the case before the items ask them to read it.
unjoined: a practice or quiz item names the case's place or one of its stations but has no `case:` field, so in an exam it
          is shown alone, without the exhibits it depends on.

The signals are things a text cannot share by accident: the invented place in the case's title (two or more capitalized
words together, such as Juniper Basin), a label (a word such as Station, Well, Borehole, Core, Outcrop, Sample or Storm
followed by its number or letter, or a code such as MW-3 or JB1), and data values (numbers written to at least three
significant figures). Two or more shared data values, or any shared place or label, is a hit. Constants, pressure levels and
time-scale ages that many problems use (9.81, 287, 6371, 850, 143.1 and the like) are not counted.

A hit is a defect to fix: pose the article's question about a different place with different numbers.

usage: python3 tests/record_reuse_audit.py [CODE ...]      (no arguments: every course with content written for this school)
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LABEL = re.compile(r'\b(Sample|Specimen|Station|Well|Borehole|Boring|Core|Outcrop|Stop|Site|Storm|Sounding|Gauge|Trench|Piezometer|Log)\s+([A-Z]{1,3}-?\d+[A-Za-z]?|\d+[A-Za-z]?|[A-Z])\b')
CODE = re.compile(r'(?<![\w@.-])([A-Z]{2,4}-?\d{1,3}[A-Z]?)(?![\w-])')
KNOWN_CODES = re.compile(r'^(AR\d|SSP\d|RCP\d*|EF\d|CO2|CH4|N2O|SO2|NO2|O3|PM\d+|GISP2|LR04|MIS\d*|WGS84|NAD\d+|NAVD\d+|GOES-?\d+|HADCRUT5|UTM\d*|RQD\d*|SPT\d*|VEI\d|ODP\d*|M2|S2|K1|O1|TEX86|UK37|ENSO\d*|SOC\d*|USA\d*|UTC\d*)$', re.I)
PLACE = re.compile(r"\b([A-Z][a-z'\u2019]+(?:\s+[A-Z][a-z'\u2019]+)+)\b")
NUMBER = re.compile(r'(?<![\w.])(?<![A-Za-z]-)(\d+\.\d+|\d{3,})(?![\w.]*\d)')
COMMON = {'9.81', '9.80', '9.807', '9.80665', '287', '287.0', '461.5', '1004', '1005', '0.622', '2.50', '2.501', '5.67', '5.670', '7.292', '7.29', '6371', '6.674', '6.67',
          '1361', '1.38', '8.314', '273.15', '273', '1000', '1025', '1.025', '1.225', '1013', '1013.25', '1013.2', '2650', '2.65', '2700', '2.70', '2670', '2.67', '2800', '3300', '3.30',
          '0.0419', '0.3086', '3.664', '3.67', '2.12', '2.124', '4.18', '4186', '4180', '3.60', '86400', '86,400', '365', '365.25', '360', '180', '100', '1.00', '10.0', '100.0',
          '925', '850', '700', '500', '400', '300', '250', '200', '150', '600', '800', '900', '0.0117', '2.58', '5.333', '23.04', '33.9', '56.0', '56.00', '66.0', '66.00', '143.1', '201.4',
          '251.9', '251.902', '298.9', '358.86', '419.62', '443.1', '486.85', '538.8', '2500', '4031', '4567', '1.55125', '9.8485', '5.543', '1.3972', '6.524', '137.818', '5730', '5700', '8033',
          '1.645', '1.96', '1.960', '2.303', '2.30', '0.693', '3.14', '3.1416', '278', '280', '340', '240', '101', '126', '151', '112', '0.514', '0.0625', '0.075', '4.75', '1.50', '2.00', '0.500'}


def reused():
    try:
        return {c['code'] for c in json.load(open(os.path.join(ROOT, 'work', 'courses_raw.json'))) if c.get('reusedFrom')}
    except (OSError, ValueError, KeyError, TypeError):
        return set()


def without_geometry(src):
    """The text of a lesson with each drawing reduced to the words it shows: coordinates and sizes are not data."""
    def words(m):
        keep = []
        for line in m.group(1).split('\n'):
            if re.match(r'\s*(title|scale)\b', line):
                keep.append(line)
            else:
                keep += re.findall(r'"([^"]*)"', line)
        return '```drawing\n' + '\n'.join(keep) + '\n```'
    return re.sub(r'```drawing\n(.*?)\n```', words, src, flags=re.S)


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
        src = without_geometry(open(path, encoding='utf-8').read())
        secs = sections(src)
        cases = [t for k, t in secs if k == 'case']
        if not cases:
            continue
        lesson = os.path.basename(path)[:-4]
        joined = [t for k, t in secs if k in ('practice', 'quiz', 'exam') and re.search(r'^case:\s*\d', t, re.M)]
        record = '\n'.join(cases + joined)
        def tags(t):
            t = re.sub(r'https?://\S+', '', t)
            return {' '.join(m) for m in LABEL.findall(t)} | {c for c in CODE.findall(t) if not KNOWN_CODES.match(c)}
        rec_labels = tags(record)
        titles = ' \n '.join(m for c in cases for m in re.findall(r'^title:\s*(.*)$', c, re.M)[:1])
        rec_places = {m for m in PLACE.findall(titles)}
        rec_values = data_values('\n'.join(cases))
        # 1. the teaching text uses the case
        for kind, text in secs:
            if kind not in ('lesson', 'article', 'example', 'mistakes', 'review'):
                continue
            labels = tags(text) & rec_labels
            places = {q for q in rec_places if q in text}
            values = data_values(text) & rec_values
            if places or labels or len(values) >= 3:
                why = []
                if places: why.append('the same place ' + ', '.join(sorted(places)))
                if labels: why.append('the same label ' + ', '.join(sorted(labels)))
                if len(values) >= 3: why.append('the same data values ' + ', '.join(sorted(values)[:6]))
                found.append((lesson, 'opens', '@' + kind + ': ' + '; '.join(why)))
        # 2. an item that names the case's place or one of its stations without joining the case
        for kind, text in secs:
            if kind in ('practice', 'quiz', 'exam') and not re.search(r'^case:\s*\d', text, re.M):
                labels = {t for t in tags(text) & rec_labels if not re.match(r'^\w+ [A-Z1-9]$', t)} | {q for q in rec_places if q in text}
                if labels:
                    first = (re.search(r'^prompt:\s*(.*)', text, re.M) or [None, ''])[1][:60]
                    found.append((lesson, 'unjoined', ', '.join(sorted(labels)) + ' in the item "' + first + '…"'))
    return found


def main():
    old = reused()
    codes = sys.argv[1:] or sorted(os.path.basename(d) for d in glob.glob(os.path.join(ROOT, 'content', '*'))
                                   if os.path.isdir(d) and os.path.basename(d) not in old)
    words = {'opens': 'uses its own case in the teaching text', 'unjoined': 'has an item that names the case\'s place or station but has no `case:` field'}
    total = 0
    for code in codes:
        found = check(code)
        if found:
            print('%s: %d' % (code, len(found)))
            for lesson, what, why in found:
                total += 1
                print('   %s %s: %s' % (lesson, words[what], why))
    print('%d courses scanned; %d places where a lesson gives its own case away' % (len(codes), total))
    return 1 if total else 0


if __name__ == '__main__':
    sys.exit(main())
