#!/bin/bash
# build.sh SCHOOL...   validate every course and rebuild the page of each school named, in the order a fresh clone needs:
#   1. the Python worker of the page (schools with code): the validator runs the code questions on it
#   2. scripts/integrate.py: every course must be "ok"
#   3. scripts/build_site.py: writes site/<name>.html, the page that goes live
#   (toe, the oldest school, is a page plus data files: scripts/export_static.py puts the set that goes live in export/)
# The full output goes to schools/<id>/build/build.log; a summary line per school is printed.
cd "$(dirname "$0")/.." || exit 1
fail=0
for s in "$@"; do
  d=schools/$s; [ -d "$d/scripts" ] || { echo "$s: no such school"; fail=1; continue; }
  mkdir -p "$d/build" "$d/site"; log=$d/build/build.log; t=$(date +%s)
  { [ ! -f "$d/scripts/pyworker.py" ] || python3 "$d/scripts/pyworker.py"; } > "$log" 2>&1 \
    && python3 "$d/scripts/integrate.py" >> "$log" 2>&1 && grep -q '^not ready: none' "$log" \
    && python3 "$d/scripts/build_site.py" >> "$log" 2>&1 \
    && { [ "$s" != toe ] || python3 "$d/scripts/export_static.py" >> "$log" 2>&1; }
  if [ $? = 0 ]; then echo "$s: built in $(( $(date +%s) - t )) s"; else echo "$s: FAILED, see $log"; fail=1; fi
done
exit $fail
