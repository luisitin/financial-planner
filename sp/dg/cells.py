# cells.py <root>: the stored-digest cells that differ between HEAD and the working tree; writes need.txt and cells.json
import json,subprocess,sys,os
root=sys.argv[1]; SP=os.path.dirname(os.path.abspath(__file__))
files=subprocess.run(['git','-C',root,'diff','--name-only','--','*.json'],capture_output=True,text=True).stdout.split()
cells=[]
def walk(a,b,path):
    if isinstance(a,dict) and isinstance(b,dict):
        for k in sorted(set(a)|set(b)):
            if k=='note' and not path: continue
            walk(a.get(k),b.get(k),path+[k])
    elif a!=b: cells.append((f,path,a,b))
for f in files:
    old=json.loads(subprocess.run(['git','-C',root,'show','HEAD:'+f],capture_output=True,text=True).stdout)
    new=json.load(open(os.path.join(root,f)))
    walk(old,new,[])
json.dump([{'f':f,'path':p,'old':a,'new':b} for f,p,a,b in cells],open(SP+'/cells.json','w'),indent=0)
open(SP+'/need.txt','w').write('\n'.join(sorted({x for _,_,a,b in cells for x in (a,b) if isinstance(x,str)}))+'\n')
import collections
c=collections.Counter((f,p[-1] if len(p)>1 else '(plan)') for f,p,a,b in cells)
for (f,k),n in sorted(c.items()): print(n,f,k)
print('cells',len(cells))
