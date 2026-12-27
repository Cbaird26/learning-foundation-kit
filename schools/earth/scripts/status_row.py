"""Set or read one step row inside the Chemistry and Biochemistry section of the kit's STATUS.md, and only there.
usage (as a module): set_row(step_number, state_text); get_row(step_number)"""
P = '/home/claude/learning-foundation-kit/STATUS.md'
HEADS = ('## In progress: Chemistry and Biochemistry Learning Foundation', '## Done: Chemistry and Biochemistry Learning Foundation')
def _span(lines):
    starts = [i for i, l in enumerate(lines) if l.startswith(HEADS)]
    assert len(starts) == 1, starts
    start = starts[0]
    end = next((i for i in range(start + 1, len(lines)) if lines[i].startswith('## ')), len(lines))
    return start, end
def set_row(n, state):
    lines = open(P, encoding='utf-8').read().split('\n')
    start, end = _span(lines)
    idx = [i for i in range(start, end) if lines[i].startswith(f'| {n}. ')]
    assert len(idx) == 1, (n, idx)
    label = lines[idx[0]].split(' | ')[0]
    lines[idx[0]] = f'{label} | {state} |'
    open(P, 'w', encoding='utf-8').write('\n'.join(lines))
def get_row(n):
    lines = open(P, encoding='utf-8').read().split('\n')
    start, end = _span(lines)
    return [l for l in lines[start:end] if l.startswith(f'| {n}. ')][0]
def insert_after_table(text):
    """Insert a block of text after the step table of the Chemistry and Biochemistry section (once)."""
    lines = open(P, encoding='utf-8').read().split('\n')
    start, end = _span(lines)
    last = max(i for i in range(start, end) if lines[i].startswith('| 8. '))
    lines[last + 1:last + 1] = [''] + text.split('\n')
    open(P, 'w', encoding='utf-8').write('\n'.join(lines))
