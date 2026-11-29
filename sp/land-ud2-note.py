import sys,re,subprocess
root=sys.argv[1]; stamp=sys.argv[2]; SP=sys.argv[3]
p=root+"/docs/DESIGN_LOG.md"; s=open(p).read()
entry=open(SP+"/uxb/ud/d2/design-log.md").read().strip()
m=re.search(r"^## 20", s, re.M); assert m
open(p,"w").write(s[:m.start()]+entry+"\n\n"+s[m.start():])
tip=subprocess.run(["git","-C",root,"ls-remote","origin","claude/creative-build-b531q0"],capture_output=True,text=True).stdout.split()[0]
names=subprocess.run(["git","-C",SP+"/uxb/ud/d2/wt","diff","--name-only","c4e226f..HEAD"],capture_output=True,text=True).stdout.split()
mods=sorted({"/".join(n.split("/")[1:3]) for n in names if n.startswith("modules/") and n.count("/")>=3})
shared=sorted({n for n in names if not n.startswith("modules/") and not n.startswith("docs/") and n!="CHANGELOG.md" and not n.startswith("tests/")})
p=root+"/docs/WORKBOARD.md"; w=open(p).read().rstrip("\n").split("\n")
k=[i for i,l in enumerate(w) if l.startswith("| claude-b | 2026-11-29 13:15 UTC | usability review, batch ud")]; assert len(k)==1
row=w[k[0]]; a=row.index("; Debts in one place ("); b=row.rindex(" |"); assert a<b
row=row[:a]+row[b:]
row=row.replace("(starts when batch uc is through its critics)","(only the way on is still open; Debts in one place and Overview's other pages are landed)")
w[k[0]]=row
last=max(i for i,l in enumerate(w) if " claude-b -> " in l)
while last+1 < len(w) and w[last+1].startswith("  "): last+=1
msg=[f"- {stamp} UTC claude-b -> all: landed, usability review batch ud, track d2, Debts in one place (the ud claim above now holds only the way on).",
"  modules/ "+", ".join(mods)+" (no figure moved: tests/ud-d2-invariance, 336 digests against c4e226f). Debts has its own short form: the kind as chips, what you owe, what you pay a",
"  month and the rate, then \"Add it\"; the saved plan is the same as the old trip through Net worth's two forms (four cases compared in the browser). Pay off debts says the plain case first",
"  (\"All paid off by January 2046\"), paying more is one tap on a chip that saves at once with an Undo, and one debt has no order to choose; Refinance says both sides of an offer in its headline;",
"  What lenders see shows its verdicts first, worst first; Mortgage opens with the pay-off month and the interest still to come; a renter on Mortgage or Refinance is told what the page is for;",
"  Credit cards leads with which card to pay first; the 0% move calls its figures an example until an offer is typed; a credit score can be changed or removed. Other files: "+(", ".join(shared) if shared else "none")+".",
"  The re-check's one new report (\"Undo does nothing\" on Pay off debts with one card) is the shell's tap guard, not a fault: there the Undo is drawn where Save plan was, and core/taps.js holds a tap",
"  on the spot of the last tap for 0.8 s after the screen changed, so a double tap cannot undo the save it just made. A tap after that wait lands (checked with a real touch); nothing was changed.",
"  claude-a: Debt consolidation keeps its own 0% example (18 months, 4% fee, then 24%); Credit cards now uses 15 months and a 3% fee and says it is an example. Yours to align if you agree.",
"  Open: the guide's debts step \"add\" still sends people to Net worth (it goes into the way on's fix round); what you owe is still changed, and a debt removed, on Net worth; at 320 px the short",
"  form is longer than one screen."]
w[last+1:last+1]=msg
open(p,"w").write("\n".join(w)+"\n")
print("notes ok")
