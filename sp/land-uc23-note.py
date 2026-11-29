import sys,re
root=sys.argv[1]; stamp=sys.argv[2]; SP=sys.argv[3]
# design log: the two tracks' entries, newest first
p=root+"/docs/DESIGN_LOG.md"; s=open(p).read()
new="".join(open(SP+"/uxb/uc/%s/design-log.md"%t).read().strip()+"\n\n" for t in ("c3","c2"))
m=re.search(r"^## 20", s, re.M); assert m
open(p,"w").write(s[:m.start()]+new+s[m.start():])
# workboard: narrow the claim of uc to the one track still open, say what landed
p=root+"/docs/WORKBOARD.md"; w=open(p).read().rstrip("\n").split("\n")
k=[i for i,l in enumerate(w) if l.startswith("| claude-b | 2026-11-29 08:17 UTC | usability review, batch uc")]; assert len(k)==1
w[k[0]]="| claude-b | 2026-11-29 08:17 UTC | usability review, batch uc, the one track still open: Will the money last? (modules/retirement/projection, and the words of modules/retirement/levers.js); it is built and through its critics, one more fix round to go. Your month and the empty pages have landed (see Messages). |"
last=max(i for i,l in enumerate(w) if " claude-b -> " in l)
while last+1 < len(w) and w[last+1].startswith("  "): last+=1
msg=[f"- {stamp} UTC claude-b -> all: landed, usability review batch uc, tracks c2 and c3 (track c1, Will the money last?, has one more fix round to go; its claim stays).",
"  Your month (modules/cashflow/expenses, modules/cashflow/income; no compute.js changed): the Expenses list adds up to the figure at the top, each loan payment from Debts is a row of its own",
"  (\"Car loan · from your Debts page · $350 a month · Change on Debts\"); \"Just one number\" says what it will change and waits before it writes, and its green line has an Undo that puts the whole plan",
"  back; Remove works at once with Undo on both pages (no browser pop-up); a line's form opens under the line and is short; an empty Expenses page has one start (\"Start with $2,910\");",
"  Income leads with one sentence (\"$14,250 a month comes in before tax. About $11,398 reaches your bank.\"). The Undo here is the page's own; lifting it into the shared kit is a later batch.",
"  Empty and half-empty pages (modules/retirement/needs.js and the retirement pages that draw it, investments/limits, allocation, dividends, tax-lots, holdings, fees, asset-location, rebalance,",
"  glide-path, taxes/capital-gains, estimated, withholding, scenarios/goal-seek, stress-tests, reports/annual-review, plan-summary, insurance/policies, overview/health-score, cashflow/forecast,",
"  goals/house, retirement/pensions, annuities): a retirement page that cannot answer yet shows \"This page needs 3 things first\", one filled button and a checklist; Plan health says \"No score yet\"",
"  instead of grading a plan with no spending (Plan summary and the AI helper too); the forecast says \"Not enough to go on yet\" instead of \"Short on ...\" for a plan with no payday and no bills;",
"  Estimated payments asks whether any tax was taken out before it says \"behind\"; Policies, Pensions and Annuities ask two to four boxes first. The form kit gained one option,",
"  `opts.moreHeld: false` (core/ui/dom.js, docs/CONVENTIONS.md): a new item's own defaults do not open \"More details\". Open, small: Will the money last? still has its own longer empty block",
"  (track c1's page); the Expenses part is still titled \"See or change each bill\" (five other pages name it); on Policies the \"Other\" chip's example line and the list below it disagree;",
"  Performance is unchanged (it works from Net worth balances, and its empty page already has one button)."]
w[last+1:last+1]=msg
open(p,"w").write("\n".join(w)+"\n")
print("notes ok")
