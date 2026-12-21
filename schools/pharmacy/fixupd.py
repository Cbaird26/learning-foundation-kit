import sys,re
# move an update block from the item it currently sits in to the next item (right after its ppcp line)
fn=sys.argv[1]; marker=sys.argv[2]  # marker: first line of update, e.g. 'update: Progress Notes'
s=open(fn).read()
a=s.index(marker)
nxt=s.index('\n@',a)  # next section start
# update block ends at the next field key line or blank line before next section; here: until blank line
end=s.index('\n\n@',a)
blk=s[a:end]
s=s[:a].rstrip('\n')+'\n'+s[end:]
# find next item's ppcp line
i=s.index('\n@',a-1)
j=s.index('\nppcp:',i)
k=s.index('\n',j+1)
s=s[:k]+'\n'+blk+s[k:]
open(fn,'w').write(s)
