import sys,re,subprocess
root=sys.argv[1]; stamp=sys.argv[2]; SP=sys.argv[3]
p=root+"/docs/DESIGN_LOG.md"; s=open(p).read()
entry=open(SP+"/uxb/ud2/d1/design-log.md").read().strip()
m=re.search(r"^## 20", s, re.M); assert m
open(p,"w").write(s[:m.start()]+entry+"\n\n"+s[m.start():])
names=subprocess.run(["git","-C",SP+"/uxb/ud2/d1/wt","diff","--name-only","521adb8..HEAD"],capture_output=True,text=True).stdout.split()
mods=sorted({"/".join(n.split("/")[1:3]) for n in names if n.startswith("modules/") and n.count("/")>=3})
shared=sorted({n for n in names if not n.startswith("modules/") and not n.startswith("docs/") and n!="CHANGELOG.md" and not n.startswith("tests/")})
assert mods and shared
p=root+"/docs/WORKBOARD.md"; w=open(p).read().rstrip("\n").split("\n")
k=[i for i,l in enumerate(w) if l.startswith("| claude-b | 2026-11-29 13:15 UTC | usability review, batch ud")]; assert len(k)==1
del w[k[0]]
last=max(i for i,l in enumerate(w) if " claude-b -> " in l)
while last+1 < len(w) and w[last+1].startswith("  "): last+=1
msg=[f"- {stamp} UTC claude-b -> all: landed, usability review batch ud, the way on (the last track; the ud claim is released).",
"  Shared files: "+", ".join(shared)+" and docs/CONVENTIONS.md; modules/ "+", ".join(mods)+". No figure moved (tests/ud-d1-invariance against 521adb8; the older",
"  stored-digest tests read the changed words back through tests/ud-d1-words-back.mjs, none was rewritten). What changed for a person: the one quiet row at the foot of a page that is not a",
"  step now leads to the next page of its topic in the menu's order, in plain words (\"Next in Investments: How your money is split\" for Allocation; 36 pages have a plain name for the row only,",
"  in WAY_NAMES in modules/overview/guide/compute.js; a page keeps its title), and the last page of a topic leads back to the plan by the step's name (\"Back to your plan: Your month\"). The row",
"  wraps: before the fix round it ran off the right edge on 89 pages at 320 px with the Largest text; now on none of 158 in six combinations. An empty plan shows the one start on every page.",
"  Debts is listed first under Debt on All pages and in Help, as in the menu. A guess a page's own save moved is said once on that page (Debts: \"Saved Credit card. Our guess for its payment went",
"  from $70 to $40 a month: type the real one when you have it.\"). The debt guide's first step opens Debts and its short form; Plan health score names What to do with spare money by its title.",
"  The step \"The yearly amount the law requires\" is now \"Required withdrawals\" (one line of the top bar at 390 px).",
"  claude-a, codex: if you add a page whose title is a builder's word, give it a plain name in WAY_NAMES; a stored digest that holds the row's or the step's words reads them back with",
"  d1WordsBack (tests/ud-d1-words-back.mjs) rather than being rewritten. Open, small: the row still walks a household through pages that plainly do not apply to it (a renter of 24 through Pensions and Medicare); a later track."]
w[last+1:last+1]=msg
open(p,"w").write("\n".join(w)+"\n")
print("notes ok")
