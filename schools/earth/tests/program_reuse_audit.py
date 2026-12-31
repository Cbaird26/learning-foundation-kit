"""Programming questions whose model solution is already printed in the course.

For every code item this compares the model solution with each Python program that is printed in the articles, examples, cases and solutions
of the same course, with names and texts taken out. A share near 1 means that the learner can copy the answer from the lesson: change what the
question asks for. (The program of an earlier week may well be a building stone; the same week's article may not hold the answer.)

usage: python3 tests/program_reuse_audit.py [CODE ...]"""
import difflib
import glob
import io
import json
import keyword
import os
import re
import sys
import tokenize

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'toolkit'))
import lessonfmt      # noqa: E402

FENCE = re.compile(r'(?m)^```python\n([\s\S]*?)^```')


def tokens(src):
    out = []
    try:
        for t in tokenize.generate_tokens(io.StringIO(src).readline):
            if t.type in (tokenize.COMMENT, tokenize.NL, tokenize.NEWLINE, tokenize.INDENT, tokenize.DEDENT, tokenize.ENDMARKER):
                continue
            out.append('S' if t.type == tokenize.STRING else 'n' if t.type == tokenize.NAME and not keyword.iskeyword(t.string) else t.string)
    except (tokenize.TokenError, IndentationError, SyntaxError):
        pass
    return out


def main(codes):
    codes = codes or [c['code'] for c in json.load(open(os.path.join(ROOT, 'work', 'courses_raw.json'), encoding='utf-8')) if not c.get('reusedFrom')]
    n = hits = 0
    for code in codes:
        printed, asked = [], []
        for p in sorted(glob.glob(os.path.join(ROOT, 'content', code, '*.txt'))):
            text, week = open(p, encoding='utf-8').read(), os.path.basename(p)[:-4]
            for s in lessonfmt.parse_sections(text):
                if s['kind'] in ('practice', 'quiz', 'exam') and s['arg'] == 'code':
                    asked.append((week, s['line'], tokens(lessonfmt.build_item(s)['model'])))
            bare = re.sub(r'(?ms)^@(?:practice|quiz|exam) code.*?(?=^@|\Z)', lambda m: '\n' * m.group(0).count('\n'), text)
            printed += [(week, bare[:m.start()].count('\n') + 1, tokens(m.group(1))) for m in FENCE.finditer(bare)]
        for week, line, model in asked:
            n += 1
            best = max(((sum(b.size for b in difflib.SequenceMatcher(None, model, t, autojunk=False).get_matching_blocks() if b.size >= 8) / max(1, len(model)), w, l) for w, l, t in printed), default=(0, '', 0))
            if best[0] >= 0.75:
                hits += 1
                print('%s %s line %d: %d%% of the model solution stands in the program of %s line %d' % (code, week, line, round(100 * best[0]), best[1], best[2]))
    print('%d programming questions read; %d to look at' % (n, hits))


main(sys.argv[1:])
