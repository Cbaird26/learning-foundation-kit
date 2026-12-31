"""Parse ToE lesson source files (.txt) into dictionaries.

Format: sections start with a line beginning with '@' at column 0.
  @lesson            fields: title, summary, objective*, reading
  @article           raw markdown body
  @example           fields: title, problem, step*, answer
  @mistakes          raw body, one '- ' bullet per line
  @practice <type>   item fields (see README)
  @quiz <type>       same as practice, reserved for quizzes and tests
  @project           fields: title, overview, goal*, step*, material*, deliverable*, rubric*, safety, key, tutor*
  @review            raw markdown body
  @exam <type>       cumulative final-exam items (project.txt only)
  @case              a simulation's exhibits: title, exhibit* (first line the tab name, then markdown);
                     items join it with case: <n> (cases are numbered 1, 2, ... in the file) and may add update* fields
Fields are 'key: value'. A line that does not start with a known key continues the previous field.
Text inside ``` fences is verbatim: it never starts a field or a section (so code may contain
'name: value' lines and @decorators). Code fields (starter, tests, model, stdin, stdout) hold one fenced block.
"""
import json
import re
import drawfmt

RAW_SECTIONS = {'article', 'mistakes', 'review'}
REPEATABLE = {'objective', 'step', 'hint', 'choice', 'choice*', 'rubric', 'goal', 'deliverable', 'tutor', 'material', 'accept', 'stdin', 'stdout',
              'column', 'row', 'blank', 'condition', 'action', 'parameter', 'entry', 'exhibit', 'update', 'account', 'line', 'cells'}
KNOWN = {'title', 'summary', 'objective', 'reading', 'problem', 'step', 'answer', 'check', 'nocheck', 'vars', 'domain',
         'tol', 'form', 'const', 'unit', 'lead', 'choice', 'choice*', 'hint', 'solution', 'rubric', 'overview', 'goal',
         'deliverable', 'safety', 'tutor', 'note', 'material', 'starter', 'tests', 'model', 'stdin', 'stdout', 'accept',
         'column', 'row', 'multi', 'cloze', 'blank', 'condition', 'action', 'parameter', 'passage', 'entry', 'case', 'cjmm', 'ppcp',
         'exhibit', 'update', 'account', 'line', 'header', 'cells', 'drawing', 'key'}
CODE_FIELDS = ('starter', 'tests', 'model', 'stdin', 'stdout')
NGN_TYPES = {'matrix', 'cloze', 'bowtie', 'highlight', 'order', 'journal', 'table'}
ITEM_TYPES = {'num', 'expr', 'list', 'tuple', 'mc', 'ms', 'self', 'code', 'text', 'hotspot'} | NGN_TYPES
CJMM_STEPS = ('recognize cues', 'analyze cues', 'prioritize hypotheses', 'generate solutions', 'take action', 'evaluate outcomes')
HL_RE = re.compile(r'\[\[(\*?)(.+?)\]\]')
BLANK_RE = re.compile(r'\{(\d+)\}')
FENCE_RE = re.compile(r'^\s*```')
FIELD_RE = re.compile(r'^([a-z]+\*?):(?:\s|$)(.*)$')


class FormatError(Exception):
    pass


def bare_percent(line):
    r"""A percent sign needs its backslash inside math only. Outside math the page would print it: 4\% becomes 4%."""
    if '\\%' not in line:
        return line
    out, math, i = [], False, 0
    while i < len(line):
        c = line[i]
        if c == '\\' and i + 1 < len(line):
            out.append('%' if line[i + 1] == '%' and not math else line[i:i + 2])
            i += 2
            continue
        if c == '$':
            math = not math
        out.append(c)
        i += 1
    return ''.join(out) if not math else line      # math that runs over the end of the line is left as it is


def parse_sections(text):
    sections = []
    cur = None
    fence = False
    for lineno, line in enumerate(text.splitlines(), 1):
        if FENCE_RE.match(line):
            fence = not fence
        elif not fence and line.startswith('@') and re.match(r'^@[a-z]+(\s+[a-z]+)?\s*$', line.strip()):
            parts = line.strip()[1:].split()
            cur = {'kind': parts[0], 'arg': parts[1] if len(parts) > 1 else None, 'lines': [], 'line': lineno}
            sections.append(cur)
            continue
        if cur is None:
            if line.strip():
                raise FormatError(f'line {lineno}: text before the first @section')
            continue
        cur['lines'].append(line if fence else bare_percent(line))
    return sections


def parse_fields(sec):
    fields = []  # list of (key, value)
    fence = False
    for line in sec['lines']:
        m = None if fence else FIELD_RE.match(line)
        if FENCE_RE.match(line) or (m and FENCE_RE.match(m.group(2))):
            fence = not fence
        if m and m.group(1) in KNOWN:
            fields.append([m.group(1), m.group(2).strip()])
        elif fields:
            fields[-1][1] = fields[-1][1] + '\n' + line
        elif line.strip():
            raise FormatError(f"section @{sec['kind']} (line {sec['line']}): text before the first field: {line[:60]!r}")
    out = {}
    for k, v in fields:
        v = v.strip()
        if k in REPEATABLE:
            out.setdefault(k, []).append(v)
        else:
            if k in out:
                raise FormatError(f"section @{sec['kind']} (line {sec['line']}): field '{k}' appears twice")
            out[k] = v
    return out


def raw_body(sec):
    return '\n'.join(sec['lines']).strip('\n')


def unfence(v):
    """The text inside one ``` fenced block; a value without a fence is returned as it is."""
    lines = v.split('\n')
    if not lines or not FENCE_RE.match(lines[0]):
        return v
    body = []
    for line in lines[1:]:
        if FENCE_RE.match(line):
            break
        body.append(line)
    else:
        raise FormatError('a ``` code block is not closed')
    rest = lines[len(body) + 2:]
    if any(l.strip() for l in rest):
        raise FormatError('text after the closing ``` of a code field; each code field holds exactly one fenced block')
    return '\n'.join(body) + '\n'


def build_item(sec):
    t = sec['arg']
    if t not in ITEM_TYPES:
        raise FormatError(f"line {sec['line']}: @{sec['kind']} needs a type: one of {sorted(ITEM_TYPES)}")
    f = parse_fields(sec)
    item = {'type': t, 'line': sec['line']}
    for k in ('prompt', 'answer', 'check', 'nocheck', 'domain', 'tol', 'form', 'unit', 'lead', 'solution', 'note'):
        if k in f:
            item[k] = f[k]
    # 'prompt' is parsed as continuation-safe: allow 'problem' alias
    if 'prompt' not in item and 'problem' in f:
        item['prompt'] = f['problem']
    if 'vars' in f:
        item['vars'] = [v.strip() for v in re.split(r'[,\s]+', f['vars']) if v.strip()]
    if 'const' in f:
        item['const'] = f['const'].lower() in ('yes', 'true', '1')
    item['hints'] = f.get('hint', [])
    if 'case' in f:
        item['_case'] = f['case'].strip()
    if 'cjmm' in f:
        item['cjmm'] = f['cjmm'].strip().lower()
    if 'ppcp' in f:
        item['ppcp'] = f['ppcp'].strip().lower()
    if 'update' in f:
        item['_updates'] = [split_exhibit(v, sec) for v in f['update']]
    if t in NGN_TYPES:
        build_ngn(item, t, f, sec)
    elif any(k in f for k in ('column', 'row', 'multi', 'cloze', 'blank', 'condition', 'action', 'parameter', 'passage', 'entry', 'account', 'line', 'header', 'cells')):
        bad = [k for k in ('column', 'row', 'multi', 'cloze', 'blank', 'condition', 'action', 'parameter', 'passage', 'entry', 'account', 'line', 'header', 'cells') if k in f]
        raise FormatError(f"line {sec['line']}: fields {', '.join(bad)} belong only in matrix, cloze, bowtie, highlight, order, journal or table items")
    if t in ('mc', 'ms'):
        choices, correct = [], []
        # preserve the original order of choices
        for line in sec['lines']:
            m = FIELD_RE.match(line)
            if m and m.group(1) in ('choice', 'choice*'):
                choices.append(m.group(2).strip())
                if m.group(1) == 'choice*':
                    correct.append(len(choices) - 1)
            elif m and m.group(1) in KNOWN:
                continue
        item['choices'] = choices
        item['answer'] = correct[0] if (t == 'mc' and len(correct) == 1) else correct
        item['_ncorrect'] = len(correct)
    if t == 'self':
        item['rubric'] = f.get('rubric', [])
    if t == 'code':
        for k in CODE_FIELDS:
            if k in f:
                try:
                    item[k] = [unfence(v) for v in f[k]] if k in ('stdin', 'stdout') else unfence(f[k])
                except FormatError as e:
                    raise FormatError(f"line {sec['line']}: field '{k}': {e}")
        ins, outs = item.pop('stdin', []), item.pop('stdout', [])
        if len(ins) > 1 or len(outs) > 1:
            if len(ins) != len(outs):
                raise FormatError(f"line {sec['line']}: give stdin: and stdout: in pairs (found {len(ins)} stdin and {len(outs)} stdout)")
            item['cases'] = [{'stdin': a, 'stdout': b} for a, b in zip(ins, outs)]
        if ins:
            item['stdin'] = ins[0]
        if outs:
            item['stdout'] = outs[0]
    elif any(k in f for k in CODE_FIELDS):
        raise FormatError(f"line {sec['line']}: fields {', '.join(k for k in CODE_FIELDS if k in f)} belong only in a code item")
    if t == 'hotspot':
        src = f.get('drawing', '')
        if not src.strip():
            raise FormatError(f"line {sec['line']}: a hotspot item needs a drawing: field holding one ```drawing block")
        if not re.match(r'^\s*```(drawing)?\s*$', src.split('\n')[0]):
            raise FormatError(f"line {sec['line']}: the drawing: field must start with a ```drawing line on the line after drawing:")
        try:
            item['drawing'] = drawfmt.parse(unfence(src))
        except (FormatError, drawfmt.DrawError) as e:
            raise FormatError(f"line {sec['line']}: drawing: {e}")
        item['answer'] = [a for a in re.split(r'[,\s]+', f.get('answer', '').strip()) if a]
    elif 'drawing' in f:
        raise FormatError(f"line {sec['line']}: drawing: belongs only in a hotspot item; to show a figure, put a ```drawing block in the prompt or the text")
    if t == 'text':
        try:
            item['answer'] = unfence(f.get('answer', '')).rstrip('\n') if f.get('answer', '').lstrip().startswith('```') else f.get('answer', '')
        except FormatError as e:
            raise FormatError(f"line {sec['line']}: field 'answer': {e}")
        item['accept'] = f.get('accept', [])
    elif 'accept' in f:
        raise FormatError(f"line {sec['line']}: accept: belongs only in a text item")
    return item


def split_exhibit(v, sec):
    """An exhibit or update value: the first line is the tab name, the rest is the markdown body."""
    lines = v.strip('\n').split('\n')
    tab, body = lines[0].strip(), '\n'.join(lines[1:]).strip('\n')
    if not tab:
        raise FormatError(f"line {sec['line']}: an exhibit or update needs a tab name on its first line")
    return {'tab': tab, 'body': body}


def split_options(s):
    """Options separated by '|', outside $...$ math; a leading * marks a correct option."""
    out, cur, math = [], '', False
    for ch in s:
        if ch == '$':
            math = not math
        if ch == '|' and not math:
            out.append(cur); cur = ''
        else:
            cur += ch
    out.append(cur)
    return [o.strip() for o in out]


def starred(vals):
    """Strip a leading * from each value; return (texts, indices of the starred ones)."""
    texts, right = [], []
    for i, v in enumerate(vals):
        v = v.strip()
        if v.startswith('*'):
            right.append(i); v = v[1:].strip()
        texts.append(v)
    return texts, right


def build_ngn(item, t, f, sec):
    where = f"line {sec['line']}"
    if t == 'matrix':
        cols = [c.strip() for c in f.get('column', [])]
        item['columns'] = cols
        item['multi'] = f.get('multi', '').strip().lower() in ('yes', 'true', '1')
        rows = []
        for r in f.get('row', []):
            if '=>' not in r:
                raise FormatError(f"{where}: each row needs '=>' and its answer column(s): row: <statement> => <column>")
            text, ans = r.rsplit('=>', 1)
            picks = [a.strip() for a in ans.split(';') if a.strip()]
            idx = []
            for a in picks:
                if a not in cols:
                    raise FormatError(f"{where}: row answer {a!r} is not one of the columns {cols}")
                idx.append(cols.index(a))
            rows.append({'text': text.strip(), 'answer': sorted(set(idx))})
        item['rows'] = rows
        item['answer'] = [r['answer'] for r in rows]
    elif t == 'cloze':
        item['cloze'] = f.get('cloze', '').strip()
        blanks = []
        for b in f.get('blank', []):
            texts, right = starred(split_options(b))
            blanks.append({'options': texts, 'answer': right[0] if len(right) == 1 else right, '_n': len(right)})
        item['blanks'] = blanks
        item['answer'] = [b['answer'] for b in blanks]
    elif t == 'bowtie':
        bt, ans = {}, {}
        for key, name in (('condition', 'conditions'), ('action', 'actions'), ('parameter', 'parameters')):
            texts, right = starred(f.get(key, []))
            bt[name] = texts
            ans[name] = right
        item['bowtie'] = bt
        item['answer'] = {'condition': ans['conditions'][0] if len(ans['conditions']) == 1 else ans['conditions'],
                          'actions': ans['actions'], 'parameters': ans['parameters']}
    elif t == 'highlight':
        raw = f.get('passage', '').strip()
        spans, right = [], []
        def sub(m):
            if m.group(1):
                right.append(len(spans))
            spans.append(m.group(2).strip())
            return '\u27e6' + str(len(spans) - 1) + '\u27e7'
        item['passage'] = HL_RE.sub(sub, raw)
        item['spans'] = spans
        item['answer'] = right
    elif t == 'order':
        item['entries'] = [e.strip() for e in f.get('entry', [])]
        item['answer'] = list(range(len(item['entries'])))
    elif t == 'journal':
        accts = [a.strip() for a in f.get('account', [])]
        item['accounts'] = accts
        lines = []
        for ln in f.get('line', []):
            parts = [p.strip() for p in ln.split('|')]
            if len(parts) != 3:
                raise FormatError(f"{where}: each line needs three parts: line: <account> | <debit> | <credit> (leave the unused amount empty)")
            name, dr, cr = parts
            if name not in accts:
                raise FormatError(f"{where}: line account {name!r} is not in the account: list")
            if bool(dr) == bool(cr):
                raise FormatError(f"{where}: line {name!r} needs exactly one amount, a debit or a credit")
            amt = parse_amount(dr or cr)
            if amt is None or amt <= 0:
                raise FormatError(f"{where}: line {name!r} amount {(dr or cr)!r} must be a positive number such as 1250 or 1,250.50")
            lines.append({'a': accts.index(name), 'side': 'D' if dr else 'C', 'amt': amt})
        item['lines'] = lines
        item['answer'] = lines
    elif t == 'table':
        head = f.get('header', '')
        item['header'] = [h.strip() for h in head.split('|')] if head else []
        grid, ans, tols, decs = [], [], [], []
        for row in f.get('cells', []):
            cells = []
            for c in [x.strip() for x in row.split('|')]:
                m = re.fullmatch(r'\{\{\s*(.+?)\s*\}\}', c)
                if m:
                    sm = re.fullmatch(r'(-?\d+(?:\.(\d+))?)[eE]([-+]?\d+)', m.group(1))
                    if sm:
                        # scientific notation: the tolerance is half a unit of the last digit of the mantissa as written
                        v = float(m.group(1))
                        if v == 0:
                            raise FormatError(f"{where}: table answer {m.group(1)!r}: write zero as 0")
                        cells.append({'k': len(ans), 'e': 1}); ans.append(v); tols.append(0.5 * 10 ** (int(sm.group(3)) - len(sm.group(2) or ''))); decs.append(len(sm.group(2) or ''))
                        continue
                    v = parse_amount(m.group(1))
                    if v is None:
                        raise FormatError(f"{where}: table answer {m.group(1)!r} must be a number such as 1250, 1,250.50, -300 or 1.8e-5")
                    dm = re.search(r'\.(\d+)', m.group(1))
                    dec = len(dm.group(1)) if dm else 0
                    cells.append({'k': len(ans)}); ans.append(v); tols.append(0.5 * 10 ** -dec); decs.append(dec)
                else:
                    cells.append({'t': c})
            grid.append(cells)
        item['grid'] = grid
        item['answer'] = ans
        item['decs'] = decs            # the decimals each blank is written with, so that the page shows 82.0 and not 82
        pc = re.fullmatch(r'(\d+(?:\.\d+)?)\s*%', str(f.get('tol', '')).strip())
        if pc:
            # a share of each blank's own value, for a table in which a rounded column feeds the next one
            if not 0 < float(pc.group(1)) <= 5:
                raise FormatError(f"{where}: a table's tol: may be at most 5% (1% suits blanks of three figures)")
            tols = [max(t0, float(pc.group(1)) / 100 * abs(v)) for t0, v in zip(tols, ans)]
            item['tolrel'] = float(pc.group(1))
        elif 'tol' in f:
            if any(c.get('e') for row in grid for c in row):
                raise FormatError(f"{where}: a table with a blank in scientific notation takes only a tol: in percent, because one number cannot "
                                  f"fit cells of different sizes; without one, each blank is graded to the precision it is written to")
            try:
                tv = float(f['tol'])
            except ValueError:
                raise FormatError(f"{where}: tol: must be a number, or a share such as 1%")
            tols = [max(tv, t0) for t0 in tols]      # it widens a blank and never narrows one below half a unit of its last place
        item['tols'] = tols


def parse_amount(s):
    """A money amount as written in a lesson: digits with optional commas, decimals, a leading minus or $; None if not a number."""
    s = str(s).strip().replace('$', '').replace(' ', '')
    neg = s.startswith('-') or (s.startswith('(') and s.endswith(')'))
    s = s.strip('()').lstrip('-')
    if not re.fullmatch(r'(\d{1,3}(,\d{3})+|\d+)(\.\d+)?', s):
        return None
    v = float(s.replace(',', ''))
    return -v if neg else v


def build_case(sec):
    f = parse_fields(sec)
    extra = [k for k in f if k not in ('title', 'exhibit')]
    if extra:
        raise FormatError(f"line {sec['line']}: @case takes only title: and exhibit: fields, found {', '.join(extra)} "
                          f"(did a line of exhibit text start with '{extra[0]}:'? start such lines with a capital letter or a time)")
    return {'title': f.get('title', '').strip(), 'exhibits': [split_exhibit(v, sec) for v in f.get('exhibit', [])], 'line': sec['line'], 'updates': []}


def resolve_case(item, cases):
    """Attach the case's exhibits to an item, folding in every update made so far in file order."""
    ref = item.pop('_case', None)
    ups = item.pop('_updates', [])
    if ref is None:
        if ups:
            raise FormatError(f"line {item['line']}: update: fields need case: <n>")
        return
    if not ref.isdigit() or not 1 <= int(ref) <= len(cases):
        raise FormatError(f"line {item['line']}: case: {ref} does not name a @case above it (cases so far: {len(cases)})")
    c = cases[int(ref) - 1]
    c['updates'].extend(ups)
    ex = [dict(e, new=False) for e in c['exhibits']]
    for k, u in enumerate(c['updates']):
        mine = k >= len(c['updates']) - len(ups)
        hit = next((e for e in ex if e['tab'].lower() == u['tab'].lower()), None)
        if hit:
            hit['body'] = (hit['body'] + '\n\n' + u['body']).strip('\n')
            hit['new'] = hit['new'] or mine
        else:
            ex.append({'tab': u['tab'], 'body': u['body'], 'new': mine})
    item['case'] = {'n': int(ref), 'title': c['title'], 'exhibits': ex}


# 'prompt' must be a known key too
KNOWN.add('prompt')

FIG_RE = re.compile(r'^([ \t]*)```drawing[ \t]*\n(.*?)^[ \t]*```[ \t]*$', re.S | re.M)


def figures(obj, path=''):
    """Turn every ```drawing block in the text fields of a parsed lesson into a ```drawingjson block holding the parsed
    drawing (the site draws it); a mistake in a drawing raises FormatError naming where it is."""
    if isinstance(obj, str):
        if '```drawing' not in obj:
            return obj
        def sub(m):
            try:
                d = drawfmt.parse(m.group(2))
            except drawfmt.DrawError as e:
                raise FormatError(f'{path}: {e}')
            bad = [msg for lvl, msg in drawfmt.check(d) if lvl == 'error']
            if bad:
                raise FormatError(f'{path}: drawing: {bad[0]}')
            return m.group(1) + '```drawingjson\n' + json.dumps(d, separators=(',', ':'), ensure_ascii=False) + '\n' + m.group(1) + '```'
        out = FIG_RE.sub(sub, obj)
        if re.search(r'```drawing\s*$', out, re.M):
            raise FormatError(f'{path}: a ```drawing block is not closed with ``` on a line of its own')
        return out
    if isinstance(obj, list):
        return [figures(v, f'{path} {i + 1}'.strip()) for i, v in enumerate(obj)]
    if isinstance(obj, dict):
        if isinstance(obj.get('line'), int):
            path = f"{path} (line {obj['line']})".strip()
        return {k: (v if k == 'drawing' else figures(v, f'{path} {k}'.strip())) for k, v in obj.items()}
    return obj


def titled(m):
    """A material whose first line is a bare title ("Section 1") shows it as a heading of its own, not as the start of a sentence."""
    first, nl, rest = m.partition('\n')
    t = first.strip()
    if nl and rest.strip() and t and len(t) <= 90 and not re.search(r'[.:!?;,]\**$', t) and not t.startswith(('|', '`', '*', '-', '#', '$')):
        return '**' + t + '**\n\n' + rest.lstrip('\n')
    return m


def parse_lesson(text):
    secs = parse_sections(text)
    lesson = {'examples': [], 'practice': [], 'quiz': [], 'mistakes': []}
    cases = []
    for s in secs:
        k = s['kind']
        if k == 'lesson':
            f = parse_fields(s)
            lesson['title'] = f.get('title', '')
            lesson['summary'] = f.get('summary', '')
            lesson['objectives'] = f.get('objective', [])
            if 'reading' in f:
                lesson['reading'] = f['reading']
        elif k == 'article':
            lesson['article'] = raw_body(s)
        elif k == 'example':
            f = parse_fields(s)
            ex = {'title': f.get('title', 'Worked example'), 'problem': f.get('problem', f.get('prompt', '')),
                  'steps': f.get('step', [])}
            if 'answer' in f:
                ex['answer'] = f['answer']
            lesson['examples'].append(ex)
        elif k == 'mistakes':
            lesson['mistakes'] = [re.sub(r'^\s*[-*]\s+', '', l).strip() for l in s['lines'] if l.strip()]
        elif k == 'case':
            cases.append(build_case(s))
        elif k in ('practice', 'quiz'):
            it = build_item(s)
            resolve_case(it, cases)
            lesson[k].append(it)
        else:
            raise FormatError(f"line {s['line']}: unknown section @{k} in a lesson file")
    lesson['_cases'] = [{'title': c['title'], 'line': c['line'], 'n': len(c['exhibits'])} for c in cases]
    return figures(lesson)


def parse_project(text):
    secs = parse_sections(text)
    proj = {'exam': []}
    cases = []
    for s in secs:
        k = s['kind']
        if k == 'project':
            f = parse_fields(s)
            proj['title'] = f.get('title', '')
            proj['overview'] = f.get('overview', '')
            proj['goals'] = f.get('goal', [])
            proj['steps'] = f.get('step', [])
            proj['deliverables'] = f.get('deliverable', [])
            proj['rubric'] = f.get('rubric', [])
            proj['tutor'] = f.get('tutor', [])
            proj['materials'] = [titled(m) for m in f.get('material', [])]
            if 'safety' in f:
                proj['safety'] = f['safety']
            if 'key' in f:      # the answer key: the page keeps it folded away until the learner asks for it
                proj['key'] = f['key']
        elif k == 'review':
            proj['review'] = raw_body(s)
        elif k == 'case':
            cases.append(build_case(s))
        elif k == 'exam':
            it = build_item(s)
            resolve_case(it, cases)
            proj['exam'].append(it)
        else:
            raise FormatError(f"line {s['line']}: unknown section @{k} in project.txt")
    proj['_cases'] = [{'title': c['title'], 'line': c['line'], 'n': len(c['exhibits'])} for c in cases]
    return figures(proj)
