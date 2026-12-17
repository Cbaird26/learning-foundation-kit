"""Put dash_data.json into src/app_dash.js between the DATA markers (rerun after make_dash_data.py)."""
import re
src = '/home/claude/publichealth/src/app_dash.js'
data = open('/home/claude/publichealth/work/dashdata/dash_data.json').read().strip()
s = open(src).read()
s2, n = re.subn(r'/\*DATA\*/.*?/\*END DATA\*/', lambda m: '/*DATA*/' + data + '/*END DATA*/', s, flags=re.S)
assert n == 1, n
open(src, 'w').write(s2)
print('injected', len(data), 'bytes')
