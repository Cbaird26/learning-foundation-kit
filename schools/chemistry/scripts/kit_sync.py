"""Mirror the Chemistry workspace into the kit (schools/chemistry), skipping build output and caches.
Copies new and changed files and removes files the workspace no longer has (this school's folder only). Prints what changed."""
import os, shutil, filecmp
SRC = '/home/claude/chemistry'
DST = '/home/claude/learning-foundation-kit/schools/chemistry'
SKIP_DIRS = {'build', 'site', 'export', '__pycache__', 'node_modules', '.git', 'tmp'}
n_new = n_upd = n_del = 0
keep = set()
for dp, dn, fn in os.walk(SRC):
    dn[:] = [d for d in dn if d not in SKIP_DIRS]
    rel = os.path.relpath(dp, SRC)
    out = os.path.join(DST, rel)
    os.makedirs(out, exist_ok=True)
    for f in fn:
        if f.endswith('.pyc'):
            continue
        s, d = os.path.join(dp, f), os.path.join(out, f)
        keep.add(os.path.normpath(d))
        if not os.path.exists(d):
            shutil.copy2(s, d); n_new += 1
        elif not filecmp.cmp(s, d, shallow=False):
            shutil.copy2(s, d); n_upd += 1
for dp, dn, fn in os.walk(DST, topdown=False):
    for f in fn:
        d = os.path.normpath(os.path.join(dp, f))
        if d not in keep:
            os.remove(d); n_del += 1
    if dp != DST and not os.listdir(dp):
        os.rmdir(dp)
print(f'kit sync (chemistry): {n_new} new, {n_upd} updated, {n_del} removed')
