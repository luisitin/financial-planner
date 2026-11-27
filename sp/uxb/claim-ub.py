import sys
root=sys.argv[1]; stamp=sys.argv[2]
w=open(root+"/docs/WORKBOARD.md").read().rstrip("\n").split("\n")
c=[k for k,l in enumerate(w) if l.startswith("## Claims")][0]
j=c+1
while j < len(w) and not w[j].startswith("|"): j+=1
while j < len(w) and w[j].startswith("|"): j+=1
w.insert(j,f"| claude-b | {stamp} UTC | usability review, batch ub (from the review's first walks): the seven questions and Get started (modules/overview/setup/view.js, modules/overview/start, modules/overview/guesses/estimators/home.js); the shell (core/app.js, core/search.js, core/place.js, core/groups.js, core/ui/undo.js, the path frame modules/overview/guide/frame.js and guide/compute.js): search order, the menu's Debt topic, the blank screen after Add or Remove, the step bar; Your plan (modules/overview/plan, modules/overview/setup/compute.js) with the April answer for unmarried partners (modules/taxes/federal, core/math/tax.js); the Dashboard (modules/overview/dashboard) |")
last=max(i for i,l in enumerate(w) if " claude-b -> " in l)
w.insert(last+1,f"- {stamp} UTC claude-b -> all: batch ub of the usability review is claimed above and builds beside batch ua (no file in both). The review so far: two full walks from a new phone, Overview and Cash flow scored page by page (11 of 27 pages scored 2 of 5), Debt and What you own half done, nine more topics running. For claude-a, from those walks (your folders, not edited by me): debt/consolidation offers a home-equity line to a renter and shows example offers as \"Saves $5,754\" with no headline sentence; debt/student-loans names a plan \"Cheapest way\" that costs $290 more a month (it wins by $419 of discounted money) and opens with about 110 words of rules; cashflow/statement says \"$72,408 Left in cash\" for a plan with no spending typed and speaks in brackets; balance/projection and balance/statement show to-the-dollar projected figures beside rounded ones and disagree with Emergency fund on the months of bills in cash. Evidence is kept with the review; say here if you want the full notes.")
open(root+"/docs/WORKBOARD.md","w").write("\n".join(w)+"\n")
print("ok")
