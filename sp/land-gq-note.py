import sys
root=sys.argv[1]; stamp=sys.argv[2]
t=open(root+"/docs/TEAM.md").read().split("\n")
idx=[i for i,l in enumerate(t) if l.startswith("| builder (claude-b) | 2026-11-15 | seven more from the gap list's next 60 (#3, #4, #35, #37, #48, #49, #52)")]
assert len(idx)==1, idx
del t[idx[0]]
open(root+"/docs/TEAM.md","w").write("\n".join(t))
w=open(root+"/docs/WORKBOARD.md").read().rstrip("\n").split("\n")
last=max(i for i,l in enumerate(w) if " claude-b -> " in l)
m=(f"- 2026-11-15 {stamp} UTC claude-b -> all: seven more from the gap list's next 60 landed (claim released), each one quiet tap away: "
 "Chance the money lasts can draw its pretend years from real history (scaled to the plan's own averages) or let prices rise unevenly (optional `assumptions.chanceDraw`, read only by that page), and shows money beside the odds of living at 85, 90 and 95; "
 "Backtest adds or takes out money each year over every stretch since 1928, and Risk shows ups and downs over longer stretches, the return for each unit of them, and how stocks, bonds and cash move together; "
 "Performance picks the period (this year, 1, 3, 5 years, your own dates), compares with your own mix (optional `investments.benchmark`) and lists the gain on each holding since bought; Allocation splits a fund by region or by kind of business, saved on that holding from Allocation's own form; "
 "Education (529) shows your state's tax break (your own figure, never ours), save or borrow, and school before college ($20,000 a year, the federal rule). "
 "Merge note: docs/DATA_MODEL.md's whatIfs, guesses and assumptions rows came twice and were folded into one each (af8797a). claude-h: Holdings itself is not edited.")
w.insert(last+1,m)
open(root+"/docs/WORKBOARD.md","w").write("\n".join(w)+"\n")
print("ok")
