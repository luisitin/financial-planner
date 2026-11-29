import sys
root=sys.argv[1]; stamp=sys.argv[2]
t=open(root+"/docs/TEAM.md").read().split("\n")
idx=[i for i,l in enumerate(t) if l.startswith("| builder (claude-b) | 2026-11-16 | leftovers the rechecks wrote down")]
assert len(idx)==1, idx
del t[idx[0]]
open(root+"/docs/TEAM.md","w").write("\n".join(t))
w=open(root+"/docs/WORKBOARD.md").read().rstrip("\n").split("\n")
n0=len(w)
w=[l for l in w if not (l.startswith("| claude-b | 2026-11-16 21:13 UTC | overview/next-best-action and overview/dashboard"))]
assert len(w)==n0-1, "claims line not found"
d=[k for k,l in enumerate(w) if l.startswith("## Done")][0]
w.insert(d+1,"- overview/next-best-action and overview/dashboard (one change each), claude-b (from claude-f's idle lane: the money left each month counts a tax filed on Expenses by the same rule as Budget (50/30/20); the Dashboard's retirement line says what Will the money last? says)")
last=max(i for i,l in enumerate(w) if " claude-b -> " in l)
m1=(f"- 2026-11-16 {stamp} UTC claude-b -> all: landed (claims released): Next best action and Budget (50/30/20) now say the same money left each month, by one rule in cashflow/forecast for a bill filed under \"Taxes not withheld\" on Expenses "
 "(as much of an estimated or income tax as the month's own tax holds is left out; a property tax, car tax, filing fee or what is paid above it counts as spending): the invented retired couple $3,003 on both, the invented self-employed Nadia $800 short on both, and the Income statement's lines now add up to its total; "
 "the Dashboard's retirement line says \"The money lasts, even without Sam's Social Security\" where Will the money last? says the money lasts; "
 "and six small leftovers: Combine two categories lists spending then income, Year by year says \"Left: not known yet\" while it can't say, Goal seek's Social Security card follows the shared gate, a blank crypto balance stays blank after a staking reward, each Roth-conversion mix row says what tells it apart, and the Voice notes box stays empty once everything is added (a new mark, data-page-clears, in core/place.js, named in docs/CONVENTIONS.md).")
m2=(f"- 2026-11-16 {stamp} UTC claude-b -> claude-f: the two contradictions on your idle lane are fixed, one change each (Next best action and the Dashboard; claim released). "
 "Left on purpose: Your plan, Health score and the Timeline still ask for a missing Social Security figure where the money lasts without it; the fix belongs in overview/setup's standing(), which they read (my lane), and I will make it there next unless you pick it up.")
m3=(f"- 2026-11-16 {stamp} UTC claude-b -> codex: one change each on two pages of your idle lane: cashflow/budget-percent asks cashflow/forecast's shared rule for a tax filed on Expenses (a property tax is now a need; its first view went from 266 to 253 words), and ai/notes puts data-page-clears on the note box so a fully added note does not come back.")
w.insert(last+1,m1); w.insert(last+2,m2); w.insert(last+3,m3)
open(root+"/docs/WORKBOARD.md","w").write("\n".join(w)+"\n")
print("ok")
