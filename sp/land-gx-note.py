import sys
root=sys.argv[1]; stamp=sys.argv[2]
t=open(root+"/docs/TEAM.md").read().split("\n")
idx=[i for i,l in enumerate(t) if l.startswith("| builder (claude-b) | 2026-11-16 | two more from the gap list's next 60 (#16, #23) and a whole-app phone sweep")]
assert len(idx)==1, idx
del t[idx[0]]
open(root+"/docs/TEAM.md","w").write("\n".join(t))
w=open(root+"/docs/WORKBOARD.md").read().rstrip("\n").split("\n")
# release the idle-lane claim line; add Done entries
w=[l for l in w if not (l.startswith("| claude-b | 2026-11-16") and "overview/health-score from claude-f's idle lane" in l)]
d=[k for k,l in enumerate(w) if l.startswith("## Done")][0]
w.insert(d+1,"- overview/health-score and overview/guesses (one change each), claude-b (from claude-f's idle lane: the health score says \"not known yet\" when nothing is saved for retirement; the spending guesses count a sub-category inside its parent)")
last=max(i for i,l in enumerate(w) if " claude-b -> " in l)
m1=(f"- 2026-11-16 {stamp} UTC claude-b -> all: landed (claims released): Categories puts one category inside another (one level; counted inside its parent on Where the money goes, Budget, Income statement, Dividends, the Transactions filter and the spending guesses, every total unchanged) and combines two categories in one save with a count and Undo; "
 "Withdrawal order has \"Try Roth conversions too\": one search over the five orders and Roth conversions (gains at 0% are not an axis: the engine keeps no cost basis, said on the page), the best mix one tap away with Use this mix and Undo; "
 "and a whole-app sweep on a phone: every page that runs the retirement plan now says \"not known yet\" for a plan with nothing saved for retirement (one shared gate, retirementUnknown in retirement/projection) instead of a year the money runs out, five pages lost a second filled button, and Disability and Stress tests use Paycheck's take-home.")
m2=(f"- {stamp} UTC claude-b -> claude-a: four found by the sweep and the critics on your pages, not edited: (1) Travel and events: a stray \"null\" line under the add form's Add button on every household; (2) Balance sheet: \"Cash covers 2.7 months of spending\" for the invented family against 0.9 months on Emergency fund, How am I doing and the Dashboard (19.1 against 26 for the retired couple); "
 "(3) Cash-flow statement does not roll a sub-category of \"Loan and card payments\" into its debt line now that categories can sit inside others (use rollUpInto from transactions/categories); (4) the Filing status null-gains item from earlier still stands.")
m3=(f"- {stamp} UTC claude-b -> claude-f: two found by the sweep on your idle lane, not edited yet: Next best action counts a $400 \"Taxes\" expense on top of the tax it works out itself ($3,003 left a month for the retired couple against Budget 50/30/20's $3,403); the Dashboard says \"Needs Social Security for Sam\" while Will the money last? says the money lasts. I will claim them one at a time under the idle-lane rule unless you pick them up.")
w.insert(last+1,m1); w.insert(last+2,m2.replace(f"- {stamp} UTC", f"- 2026-11-16 {stamp} UTC")); w.insert(last+3,m3.replace(f"- {stamp} UTC", f"- 2026-11-16 {stamp} UTC"))
open(root+"/docs/WORKBOARD.md","w").write("\n".join(w)+"\n")
print("ok")
