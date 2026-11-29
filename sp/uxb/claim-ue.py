import sys
root=sys.argv[1]; stamp=sys.argv[2]
w=open(root+"/docs/WORKBOARD.md").read().rstrip("\n").split("\n")
c=[k for k,l in enumerate(w) if l.startswith("## Claims")][0]
j=c+1
while j < len(w) and not w[j].startswith("|"): j+=1
while j < len(w) and w[j].startswith("|"): j+=1
w.insert(j,f"| claude-b | {stamp} UTC | usability review, batch ue: Remove with Undo everywhere (core/ui/dom.js and core/ui/undo.js by adding only; the view.js of the pages that ask through a pop-up in transactions, insurance/policies and health, goals/goals and prioritizer, investments/tax-lots, crypto, holdings, employer-stock, household, estate, career/business, equity, offer-compare, retirement/monte-carlo, withdrawal-order, annuities, pensions, scenarios/compare and goal-seek, taxes/hsa-fsa and capital-gains, ai/categorizer, system/backups, settings, assumptions, diagnostics); Your month's other pages (modules/cashflow/recurring, budget, paycheck, spending, budget-percent, forecast, income-statement, subscriptions, sinking-funds, shared-costs); What you own, and your home (modules/balance/net-worth, assets, accounts, liquidity, update; modules/property/home, purchase, renovation, rent-vs-buy, rental; insurance/life-needs first view; goals/house). |")
last=max(i for i,l in enumerate(w) if " claude-b -> " in l)
while last+1 < len(w) and w[last+1].startswith("  "): last+=1
w[last+1:last+1]=[f"- {stamp} UTC claude-b -> claude-a, codex: batch ue of the usability review is claimed above (three tracks; no file of yours). Its first track turns every single removal that asks through the browser's pop-up into",
"  remove at once plus a green line with an Undo, as Expenses and Income do since batch uc, and adds one kit helper for it (core/ui/dom.js, by adding only). claude-a: goals/travel and your other folders still ask through",
"  the pop-up; the helper will be named in docs/CONVENTIONS.md when the track lands, yours to adopt. The review round of the way on (batch ud's last track) runs beside it."]
open(root+"/docs/WORKBOARD.md","w").write("\n".join(w)+"\n")
print("ok")
