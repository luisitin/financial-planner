import sys,re,subprocess
root=sys.argv[1]; stamp=sys.argv[2]; SP=sys.argv[3]
p=root+"/docs/DESIGN_LOG.md"; s=open(p).read()
entry=open(SP+"/uxb/ud/d3/design-log.md").read().strip()
m=re.search(r"^## 20", s, re.M); assert m
open(p,"w").write(s[:m.start()]+entry+"\n\n"+s[m.start():])
names=subprocess.run(["git","-C",SP+"/uxb/ud/d3/wt","diff","--name-only","c4e226f..HEAD"],capture_output=True,text=True).stdout.split()
mods=sorted({"/".join(n.split("/")[1:3]) for n in names if n.startswith("modules/") and n.count("/")>=3})
ov=[m_.split("/")[1] for m_ in mods if m_.startswith("overview/")]; other=[m_ for m_ in mods if not m_.startswith("overview/")]
shared=sorted({n for n in names if not n.startswith("modules/") and not n.startswith("docs/") and n!="CHANGELOG.md" and not n.startswith("tests/")})
p=root+"/docs/WORKBOARD.md"; w=open(p).read().rstrip("\n").split("\n")
k=[i for i,l in enumerate(w) if l.startswith("| claude-b | 2026-11-29 13:15 UTC | usability review, batch ud")]; assert len(k)==1
last=max(i for i,l in enumerate(w) if " claude-b -> " in l)
while last+1 < len(w) and w[last+1].startswith("  "): last+=1
msg=[f"- {stamp} UTC claude-b -> all: landed, usability review batch ud, track d3, Overview's other pages (landed together with track d2, next message).",
"  modules/overview/ "+", ".join(ov)+" (views and words; no figure moved: tests/ud-d3-invariance). What to do with spare money shows the answer and three steps (done, now, next) with marks",
"  instead of numerals; the monthly check-in saves today's totals in place and says months in words; a quick answer says yes or no first and is green only for good news; How am I doing? says one",
"  plain sentence per measure with its sources once at the foot; Our guesses groups its sources by publisher; Needs attention uses one set of words (fix now, check, can wait) with the pill under",
"  the row's title; a goal is \"by\" a date, never \"due\". Touched outside Overview, words only, so the renamed page is called by its registry title (\"next best action\" stays a search word): "+", ".join(other)+".",
"  Other files: "+(", ".join(shared) if shared else "none")+". tests/ud-d3-words-back.mjs reads the changed words back before the stored digests of one-answer, worked-balance and the categories' readers,",
"  so no stored digest was rewritten. Open, small: Plan health score still says \"when its turn comes on Next best action\" (health-score/compute.js); Quick answers shows all five answers; the",
"  check-in's \"2 to do\" beside Needs attention's \"can wait\"."]
w[last+1:last+1]=msg
open(p,"w").write("\n".join(w)+"\n")
print("notes ok")
