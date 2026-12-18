import sys,re
for p in sys.argv[1:]:
    secs=re.split(r'(?m)^(?=@)',open(p).read())
    out=[]
    for s in secs:
        if re.match(r'@(practice|quiz) self',s):
            lines=s.split('\n')
            idx=[i for i,l in enumerate(lines) if l.startswith('solution:')]
            if len(idx)>1: del lines[idx[-1]]
            s='\n'.join(lines)
        out.append(s)
    open(p,'w').write(''.join(out))
