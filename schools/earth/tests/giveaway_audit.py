"""Does a list in the article (common mistakes, takeaways) state the situation and the answer of a quiz question?

Every bullet of the article and every sentence under a heading about mistakes is compared, word by word, with each practice and quiz
item of the same lesson. A bullet most of whose words stand in one item's prompt and solution may give that item away: the learner
reads "a drop twice as wide falls ..." and is then asked how a drop twice as wide falls. Sharing the subject is normal; read the pair
and ask whether the bullet answers the question. usage: python3 tests/giveaway_audit.py [CODE ...]"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STOP = set('about above after again against also among another because been before being below between both cannot could does doing down during each even every from further give given have having here hers into itself just more most much must near never only other over same should since some such than that their them then there these they this those through under until upon very were what when where which while will with within without would your yours many less like make makes made says take takes than thing things true false wrong right mistake mistakes common often'.split())


def words(s):
    s = re.sub(r'\$[^$]*\$', ' ', s)
    return {w[:6] for w in re.findall(r'[a-z]{4,}', s.lower()) if w not in STOP}


def main(codes):
    if not codes:
        codes = [c['code'] for c in json.load(open(os.path.join(ROOT, 'work', 'courses_raw.json'), encoding='utf-8')) if not c.get('reusedFrom')]
    n = hits = 0
    for code in codes:
        for path in sorted(glob.glob(os.path.join(ROOT, 'content', code, 'L*.txt'))):
            text = re.sub(r'(?s)```.*?```', ' ', open(path, encoding='utf-8').read())
            parts = re.split(r'(?m)^@(\w+(?: \w+)?)\s*$', text)
            bullets, items = [], []
            for sec, body in zip(parts[1::2], parts[2::2]):
                if sec in ('article', 'mistakes', 'takeaways', 'summary'):
                    bullets += re.findall(r'(?m)^\s*[-*] +(.+)$', body)
                    if sec != 'article':
                        bullets += [b for b in body.split('\n') if b.strip() and not re.match(r'\s*[-*] ', b)]
                elif sec.startswith(('practice ', 'quiz ')):
                    f = dict(re.findall(r'(?ms)^(prompt|solution): ?(.*?)(?=^[a-z]+\*?: |\Z)', body))
                    keys = ' '.join(re.findall(r'(?m)^(?:right|answer|choice\*|option\*): ?(.*)$', body))
                    items.append((sec, f.get('prompt', ''), f.get('prompt', '') + ' ' + keys + ' ' + f.get('solution', '')))
            for b in bullets:
                w = words(b)
                if len(w) < 6:
                    continue
                n += 1
                for sec, prompt, whole in items:
                    both = w & words(whole)
                    asked = w & words(prompt)
                    if len(both) >= 0.7 * len(w) and len(both) >= 6 and len(asked) >= 0.4 * len(w):
                        hits += 1
                        print('%s %s (%s)\n   bullet: %s\n   prompt: %s' % (code, os.path.basename(path)[:-4], sec, b.strip()[:240], ' '.join(prompt.split())[:240]))
    print('%d bullets read; %d pairs to look at' % (n, hits))


if __name__ == '__main__':
    main(sys.argv[1:])
