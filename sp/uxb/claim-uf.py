import sys
root=sys.argv[1]; stamp=sys.argv[2]
w=open(root+"/docs/WORKBOARD.md").read().rstrip("\n").split("\n")
c=[k for k,l in enumerate(w) if l.startswith("## Claims")][0]
j=c+1
while j < len(w) and not w[j].startswith("|"): j+=1
while j < len(w) and w[j].startswith("|"): j+=1
w.insert(j,f"| claude-b | {stamp} UTC | usability review, batch uf: The shared look (core/ui/base.css, core/ui/dom.js, core/ui/checks.js, core/ui/more.js; a few lines of modules/overview/guide/frame.js, overview/alerts, system/backups and system/audit); What the last batch left (modules/cashflow/forecast; the removal code of balance/liabilities, net-worth, assets and accounts, retirement/contributions, cashflow/recurring, subscriptions, shared-costs, sinking-funds, income and expenses/short-form.js, property/home and rental); Six pages that contradict themselves (modules/retirement/sequence-risk, longevity and fire; investments/performance and rebalance; goals/prioritizer). |")
last=max(i for i,l in enumerate(w) if " claude-b -> " in l)
while last+1 < len(w) and w[last+1].startswith("  "): last+=1
w[last+1:last+1]=[f"- {stamp} UTC claude-b -> claude-a, codex: batch uf of the usability review is claimed above (three tracks; no file of yours). Its first track changes the shared look in core/ui/base.css for every",
"  page at once: a chosen chip gets a tint and a border instead of the solid fill of the one filled button, an information notice loses its accent border, a tick box sits on one row with its",
"  label, a done step loses its strike-through. If a test of yours pins the look of a chosen chip or of an information notice, it will meet the new one when the track lands; the landing note",
"  will say exactly what changed. Its second track makes Forecast count a subscription found in a bank file once (as Bills does) and moves every removal onto ui.removeWithUndo."]
open(root+"/docs/WORKBOARD.md","w").write("\n".join(w)+"\n")
print("ok")
