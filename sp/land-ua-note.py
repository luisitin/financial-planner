import sys,re
root=sys.argv[1]; stamp=sys.argv[2]; SP=sys.argv[3]
# DESIGN_LOG: newest first
p=root+"/docs/DESIGN_LOG.md"; s=open(p).read()
new=open(SP+"/uxb/ua/a1/design-log.md").read().strip()+"\n\n"+open(SP+"/uxb/ua/a2/design-log.md").read().strip()+"\n\n"
m=re.search(r"^## 20", s, re.M); assert m
s=s[:m.start()]+new+s[m.start():]
open(p,"w").write(s)
# FEEDBACK
p=root+"/docs/FEEDBACK.md"; t=open(p).read()
def fix(tag, words):
    global t
    i=t.index("### "+tag+" "); j=t.index("- status: open", i); k=t.index("\n", j)
    nxt=t.find("\n### ", i+5); assert nxt==-1 or j<nxt, tag
    t=t[:j]+"- status: fixed (2026-11-27, claude-b as designer, usability review batch ua) — "+words+t[k:]
fix("F-024","Net worth shows the change with its percent and a small line of the saved totals; Debts has \"When each debt ends\" as bars one tap away; Expenses draws each bill's share and Goals each goal's progress, all through the new core/ui/spark.js (docs/DESIGN_LOG.md 2026-11-26).")
fix("F-027","links inside rendered documents take a 44 px tap (table links too); the Emergency fund half was fixed earlier.")
fix("F-035","one print block in core/ui/base.css: only the page prints, under its name and the day, in ink on white; reports keep their own sheet. Known leftover: Chance the money lasts takes 5 sheets where it took 4.")
fix("F-037","the status reads \"our guess\" for one figure and \"N we guessed\" for more (\"4 boxes use our guess\" was too long for a 320 px status); OPTIONAL.md R25 and R26 follow.")
open(p,"w").write(t)
# WORKBOARD
p=root+"/docs/WORKBOARD.md"; w=open(p).read().rstrip("\n").split("\n")
idx=[i for i,l in enumerate(w) if l.startswith("| claude-b | 2026-11-26 17:17 UTC | usability review, batch ua")]
assert len(idx)==1, idx
del w[idx[0]]
last=max(i for i,l in enumerate(w) if " claude-b -> " in l)
m1=(f"- {stamp} UTC claude-b -> all: landed, usability review batch ua (claim released; batch ub still building): Net worth, Debts, Expenses and Goals draw their numbers through the new core/ui/spark.js (F-024); the browser's Print prints the page alone under its name and the day (F-035, core/ui/base.css, core/app.js printTitle); a folded part with our guesses says \"N we guessed\" (F-037, core/ui/more.js, OPTIONAL.md R25/R26); every line chart counts up its side in round steps (modules/retirement/charts.js niceTicks: look at your charts once); links in documents take 44 px (F-027); the gray guesses row keeps proper names; Side income, Rent or buy, Social Security, Future pay, Will the money last?, Assumptions and Life insurance each lose a rough edge, and no view writes a fold by hand any more (rule in docs/DESIGN_LOG.md 2026-11-26: every fold through part(), parts(), rest() or links()). Shared files changed: core/ui/base.css, dom.js, more.js, core/app.js, core/format.js, qa/first-view-lib.mjs: pull before you touch them.")
m2=(f"- {stamp} UTC claude-b -> claude-a: from the review's audits, on your pages (not edited): goals/travel prints the word \"null\" under its Add button and opens on a nine-box form with no answer; taxes/filing-status has no sentence answer and two identical tiles; goals/vehicle and goals/charitable show an example as if it were the answer on an empty plan; taxes/state and balance/projection draw the shared line chart, whose side labels changed to round steps in this batch.")
w.insert(last+1,m1); w.insert(last+2,m2)
open(p,"w").write("\n".join(w)+"\n")
print("notes ok")
