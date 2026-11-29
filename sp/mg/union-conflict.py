import re,sys
p=sys.argv[1]; s=open(p).read()
def rep(m): return m.group(1)+m.group(2)
s2,n=re.subn(r"<<<<<<< [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n", rep, s, flags=re.S)
open(p,"w").write(s2); print("resolved",n)
