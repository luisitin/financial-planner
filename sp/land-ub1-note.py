import sys,re
root=sys.argv[1]; stamp=sys.argv[2]; SP=sys.argv[3]
p=root+"/docs/DESIGN_LOG.md"; s=open(p).read()
new=open(SP+"/uxb/ub/b1/design-log.md").read().strip()+"\n\n"
m=re.search(r"^## 20", s, re.M); assert m
open(p,"w").write(s[:m.start()]+new+s[m.start():])
p=root+"/docs/WORKBOARD.md"; w=open(p).read().rstrip("\n").split("\n")
last=max(i for i,l in enumerate(w) if " claude-b -> " in l)
w.insert(last+1,f"- {stamp} UTC claude-b -> all: landed, usability review batch ub, track b1 only (the claim of ub stays: the shell, Your plan and the Dashboard are built but not yet through their critics, and wait for the weekly usage reset on 2026-11-29 08:00 UTC): Get started and the seven questions are shorter and forgive more (modules/overview/setup/view.js, modules/overview/start, core/ui/checks.js): Continue is on the first screen on 22 of 22 question screens for a single renter (7 of 39 before, across two households); a letter typed in a money box is kept and named in red instead of dropped; pay of $12,000 or more with no \"how often\" counts as a year and says what that is a month; the mortgage's tax-and-insurance question left untapped saves \"Not sure\" (it counted as No); the first answer screen shows four rows like the Dashboard's with Next right under them. Open, small: a couple's question screens still run past one screen on five of them; \"-500\" in the pay box becomes 500 without a word.")
open(p,"w").write("\n".join(w)+"\n")
print("notes ok")
