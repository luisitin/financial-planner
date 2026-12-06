import json, sys
d=json.load(open(sys.argv[1])); full=set(sys.argv[2:])
r=d['result'] if isinstance(d,dict) and 'result' in d else d
if isinstance(r,str): r=json.loads(r)
for t in r:
    x=t.get('result') or {}
    b=x.get('build') or {}; c=x.get('check') or {}
    print('=====',t.get('script'),t['key'],'commits:',b.get('commits'))
    print('READY:',c.get('readyToLand'),'| closed:',c.get('findingClosed'),'| ownerUndone:',repr(c.get('ownerChoiceUndone')),'| head',c.get('head'))
    for f in c.get('findings',[]): print('  F sev',f.get('severity'),':',str(f.get('what'))[:420],'| fix:',str(f.get('fix'))[:260])
    if t['key'] in full or not full:
        if t['key'] in full: print('  SUMMARY:',str(b.get('summary'))[:1500])
        print('  DECISIONS:',str(b.get('decisions'))[:1100])
        print('  NOTDONE:',str(b.get('notDone'))[:700])
