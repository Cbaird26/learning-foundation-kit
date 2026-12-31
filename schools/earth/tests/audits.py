"""Run every audit of the content on one course (or several) and print what each of them finds.

usage: python3 tests/audits.py CODE [CODE ...]     run the validator on the course first: some audits read its build

Each audit has its own help at the top of its file. Most of what they list has to be read and judged, not only counted:
an audit points at a place, and a person or a program with eyes decides."""
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
AUDITS = [
    ('record_reuse', [], 'a lesson that works through its own case or record'),
    ('key', [], 'a printed key that is not the rounded value of its check'),
    ('tolerance', ['--all'], 'a tolerance wider than the rounding asked for, or an answer on a rounding edge'),
    ('traps', [], 'a tolerance that accepts the very mistake the solution warns about'),
    ('equality', [], 'a printed sum whose left side does not give its right side'),
    ('terms', [], 'standard words of the subject that the course never uses'),
    ('hotspot_words', [], 'a hotspot prompt that never says in words where its marked places lie'),
    ('hotspot_labels', [], 'a letter or number that lies outside the region it names'),
    ('unit_labels', [], 'the number of a bed that stands on two different fills (a map in colors beside a section in patterns is meant)'),
    ('curve_hit', [], 'a curve to click that counts only along part of its length'),
    ('figure_reuse', [], 'a hotspot that shows the figure of the article again'),
    ('giveaway', [], 'an article line that hands over an answer'),
    ('expr_reuse', [], 'a formula question whose answer is printed above it'),
    ('program_reuse', [], 'a programming question whose model solution is printed in the lessons'),
    ('overlap', [], 'a right choice or a matrix row that stands in the article almost word for word'),
    ('answer_length', [], 'a model answer longer than its prompt allows'),
    ('coriolis', [], 'a Coriolis parameter that does not fit its latitude'),
    ('sounding', [], 'temperatures no atmosphere can have'),
    ('drawing', [], 'lines that cross where they cannot, water that runs uphill, words on lines'),
    ('letters', [], 'a place named by a letter that is also a symbol of the lesson (mild)'),
]


def main(codes):
    if not codes:
        sys.exit(__doc__)
    for name, extra, what in AUDITS:
        print('== %s: %s' % (name, what))
        try:
            r = subprocess.run([sys.executable, os.path.join(HERE, name + '_audit.py')] + extra + codes, capture_output=True, text=True, timeout=600)
        except subprocess.TimeoutExpired:
            print('   took longer than ten minutes; run it alone')
            continue
        out = [l for l in (r.stdout + r.stderr).split('\n') if l.strip()]
        for l in out[:40]:
            print('   ' + l[:400])
        if len(out) > 40:
            print('   ... and %d more lines: run tests/%s_audit.py alone' % (len(out) - 40, name))


main(sys.argv[1:])
