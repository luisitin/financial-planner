# cmp.py: for every moved cell, what changed between the text behind the old digest and the text behind the new one
import json,glob,re,difflib,collections
def load(prefix):
    m={}
    for f in glob.glob(prefix+'.*'):
        if f.endswith('.log'): continue
        for l in open(f):
            try: o=json.loads(l)
            except Exception: continue
            m[o['d']]=o['raw']
    return m
old=load('base'); new=load('new')
cells=json.load(open('cells.json'))
tok=lambda s: re.findall(r'[A-Za-z]+|\$?-?\d[\d,]*\.?\d*%?|[^\sA-Za-z0-9]',s)
num=lambda s: collections.Counter(re.findall(r'-?\$?\d[\d,]*\.?\d*%?',s))
sig=collections.Counter(); ex={}; missing=collections.Counter(); numsig=collections.Counter(); where=collections.defaultdict(set)
for c in cells:
    a=old.get(c['old']); b=new.get(c['new'])
    key=(c['f'],c['path'][-1] if len(c['path'])>1 else '(plan)')
    if a is None or b is None: missing[(key,a is None,b is None)]+=1; continue
    ta,tb=tok(a),tok(b)
    sm=difflib.SequenceMatcher(None,ta,tb,autojunk=False)
    for op,i1,i2,j1,j2 in sm.get_opcodes():
        if op=='equal': continue
        s=(' '.join(ta[i1:i2])[:260],' '.join(tb[j1:j2])[:260])
        sig[(key,s)]+=1; where[(key,s)].add(c['path'][0] if c['path'] else '?')
    na,nb=num(a),num(b)
    d=((na-nb),(nb-na))
    if d[0] or d[1]: numsig[(key,str(dict(d[0]))[:200],str(dict(d[1]))[:200])]+=1
print('cells',len(cells),'missing',dict(missing))
print('\n== distinct changes (count, where, old -> new)')
for (key,s),n in sorted(sig.items(),key=lambda x:(x[0][0],-x[1])):
    print(f"{n:4d} {key[0].split('/')[-1]} [{key[1]}] plans={len(where[(key,s)])}\n      - {s[0]!r}\n      + {s[1]!r}")
print('\n== numbers that left / came, by cell kind')
for k,n in sorted(numsig.items(),key=lambda x:-x[1])[:40]: print(n,k)
