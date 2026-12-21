import re,sys
for fn in sys.argv[1:]:
    s=open(fn).read()
    parts=re.split(r'(?m)^(?=@)',s)
    out=list(parts)
    for i,p in enumerate(parts):
        if not re.match(r'@(practice|quiz|exam)',p): continue
        m=re.search(r'(?m)^update: .*\n(?:(?!^@)(?!\n\n).*\n)*',p)
        if not m: continue
        # update belongs at start of this item only if it precedes prompt; detect if it is after solution
        pi=p.find('\nprompt:'); si=p.find('\nsolution:')
        if m.start()>si and si!=-1:
            blk=m.group(0)
            out[i]=p[:m.start()]+p[m.end():]
            # insert into next item section
            j=i+1
            while j<len(parts) and not re.match(r'@(practice|quiz|exam)',parts[j]): j+=1
            q=out[j]
            mm=re.search(r'(?m)^ppcp: .*\n',q)
            out[j]=q[:mm.end()]+blk+q[mm.end():]
            print(fn,'moved update from item',i,'to',j)
    open(fn,'w').write(''.join(out))
