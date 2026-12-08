"""Rewrite the hub's no-script fallbacks (the intro sentence and the <noscript> school list) from its school data,
using the same wording as the page script, so crawlers, link previews and no-script readers see every school.
usage: python3 tools/hub_static_sync.py [path/to/hub/index.html]   (default: this kit's hub/index.html)"""
import json, re, html, sys, os
p = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'hub', 'index.html')
t = open(p, encoding='utf-8').read()
S = json.loads(re.search(r'<script[^>]*id="school-data"[^>]*>(.*?)</script>', t, re.S).group(1))
WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty']
def list_join(a):
    if len(a) < 2: return ''.join(a)
    serial = len(a) > 2 and any(' and ' in x for x in a)
    return ', '.join(a[:-1]) + (', and ' if serial else ' and ') + a[-1]
lede = (WORDS[len(S)] if len(S) < len(WORDS) else str(len(S))) + ' self-study schools, in ' + list_join([s['field'] for s in S]) + \
       '. Each one is a complete path of courses with lessons, worked examples, practice that checks your answers, quizzes, exams and an error log, and your skills level up as you prove them.'
t, n1 = re.subn(r'(<p class="lede" id="lede">)(.*?)(</p>)', lambda m: m.group(1) + html.escape(lede, quote=False) + m.group(3), t, count=1, flags=re.S)
items = '\n'.join(f'          <li><a href="{html.escape(s["url"])}">{html.escape(s["school"])}</a></li>' for s in S)
t, n2 = re.subn(r'(<noscript>\s*<ul>\n)(.*?)(\n\s*</ul>\s*</noscript>)', lambda m: m.group(1) + items + m.group(3), t, count=1, flags=re.S)
assert n1 == 1 and n2 == 1, (n1, n2)
open(p, 'w', encoding='utf-8').write(t)
print(lede[:120], '...'); print(len(S), 'schools in the no-script list')
