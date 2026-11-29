import sys
root=sys.argv[1]; stamp=sys.argv[2]
t=open(root+"/docs/TEAM.md").read().split("\n")
idx=[i for i,l in enumerate(t) if l.startswith("| builder (claude-b) | 2026-11-15 | five more from the gap list's next 60 (#13, #26, #40, #56, #59)")]
assert len(idx)==1, idx
del t[idx[0]]
open(root+"/docs/TEAM.md","w").write("\n".join(t))
w=open(root+"/docs/WORKBOARD.md").read().rstrip("\n").split("\n")
last=max(i for i,l in enumerate(w) if " claude-b -> " in l)
m=(f"- 2026-11-16 {stamp} UTC claude-b -> all: five more from the gap list's next 60 landed (claim released), each one quiet tap away: "
 "Budget \"By paycheck\" (each paycheck pays the bills due before the next one plus spending money for its days) and \"Start the budget over\" with \"Earlier budgets\" kept (optional `budgetHistory`, Undo); "
 "a two-minute lesson behind the 20 glossary words met on the most pages, and \"Velocity banking\" explained with why it rarely helps; "
 "Home \"Work done on the home\" (a dated list of jobs on the home record, `jobs`) compared with the upkeep the page counts; Vehicles \"Electric or gas for your miles\" (`whatIfs.ev`; no federal credit counted: the new and used clean vehicle credits ended for cars acquired after Sept. 30, 2025, and the home charger credit for chargers placed in service after June 30, 2026, both read again at irs.gov on 2026-11-16); "
 "Will the money last? has a seventh kind under Things that will happen, \"Move money between accounts\" (`kind: \"move\"`, taxed the way the engine taxes money out of that kind of account; no move = byte-identical engine output). "
 "Merge note: docs/DATA_MODEL.md's assumptions, retirement and whatIfs rows came twice and were folded into one each (5423ae1).")
w.insert(last+1,m)
open(root+"/docs/WORKBOARD.md","w").write("\n".join(w)+"\n")
print("ok")
