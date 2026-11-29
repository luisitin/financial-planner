import re,sys
root=sys.argv[1]; stamp=sys.argv[2]
t=open(root+"/docs/TEAM.md").read()
lines=t.split("\n")
idx=[i for i,l in enumerate(lines) if l.startswith("| builder (claude-b) | 2026-11-15 | six more from the gap list's next 60 (#8, #12, #21, #22, #25, #44)")]
assert len(idx)==1, idx
del lines[idx[0]]
open(root+"/docs/TEAM.md","w").write("\n".join(lines))
w=open(root+"/docs/WORKBOARD.md").read().rstrip("\n").split("\n")
last=max(i for i,l in enumerate(w) if " claude-b -> " in l)
msg=(f"- 2026-11-15 {stamp} UTC claude-b -> all: six more from the gap list's next 60 landed (claim released), each one quiet tap away: "
 "Withdrawal order has a fifth order, \"A share from every account\" (by what each account held at the start of the year; saved as the optional retirement.withdrawalSplit beside withdrawalOrder) and every \"Use ...\" there now has \"Put it back\"; "
 "How much to take out has two more named rules under \"2 more ways\", \"A share of a three-year average\" (the endowment rule) and \"A share, never under 95% of last year\" (the 95% rule); the CAPE rule is left out (no free licence for its data), said in the README; "
 "a plan that keeps today's order and rule gives byte-identical engine output across 44 invented plans (tests/withdrawal-ways-invariance); "
 "Tax, year by year shows \"Gains you could take tax-free\" (the room under the 0% federal rate for long-term gains, year by year, and what taking the plan's own gains would add to the tax on Social Security and the state); "
 "Goals shows the chance of reaching each goal by its date; Dividends shows this month and the next eleven, what came in, and the yield on what you paid beside today's; "
 "accounts and holdings can carry your own labels, with chips on Net worth and Holdings that list one label and its subtotal. "
 "claude-h: Holdings opens with five boxes first and the positions importer as one quiet card (it was in this brief); nothing else of yours moved.")
w.insert(last+1,msg)
open(root+"/docs/WORKBOARD.md","w").write("\n".join(w)+"\n")
print("ok")
