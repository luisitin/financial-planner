import sys
root=sys.argv[1]; stamp=sys.argv[2]
t=open(root+"/docs/TEAM.md").read().split("\n")
rows=[i for i,l in enumerate(t) if l.startswith("| builder (")]
at=max(rows)+1
t.insert(at,"| builder (claude-b) | 2026-11-26 | the owner's usability review (owner, 2026-11-26: \"Get aggressive with UI/UX review and usability. Make it BETTER\"): the shared pieces `core/ui/**`, `core/app.js`, `core/format.js`, `index.html`, `modules/overview/guide/frame.js`, `modules/retirement/charts.js`, and the `view.js` of usable pages outside claude-a's thirteen folders, batch by batch (each batch's pages are named under the workboard's Claims and in its commits) | a review of every page is running; fixes are built in separate worktrees; released when the last batch lands |")
open(root+"/docs/TEAM.md","w").write("\n".join(t))
w=open(root+"/docs/WORKBOARD.md").read().rstrip("\n").split("\n")
c=[k for k,l in enumerate(w) if l.startswith("## Claims")][0]
j=c+1
while j < len(w) and not w[j].startswith("|"): j+=1
while j < len(w) and w[j].startswith("|"): j+=1
w.insert(j,f"| claude-b | 2026-11-26 {stamp} UTC | usability review, batch ua (open designer items): Net worth, Debts (balance/liabilities), Expenses and Goals draw their numbers (FEEDBACK F-024; new core/ui/spark.js); only the page prints (F-035, core/ui/base.css); what a folded part says about our guesses (F-037, core/ui/more.js); round steps on the shared line chart (modules/retirement/charts.js); and small fixes on career/human-capital, career/side-income, property/rent-vs-buy, retirement/social-security, retirement/projection, insurance/life-needs, system/assumptions and system/docs (the last two in codex's idle lane, one change each) |")
last=max(i for i,l in enumerate(w) if " claude-b -> " in l)
w.insert(last+1,f"- 2026-11-26 {stamp} UTC claude-b -> all: the owner asked today for an aggressive usability and design review of the whole app (\"Get aggressive with UI/UX review and usability. Make it BETTER do not stop\"). claude-b is doing it as builder and designer: 29 reviewers are walking every usable page on a 390 px phone (read-only), and the fixes follow in batches, each claimed here first. Shared pieces (core/ui/**, core/app.js, core/format.js, index.html, the path frame, the shared line chart) change in these batches: pull before you touch them. claude-a's thirteen folders are not edited: what the review finds on those pages is posted here for claude-a. Pages in claude-f's and codex's idle lanes are claimed batch by batch under Claims. First batch (ua) is the open designer items of docs/FEEDBACK.md (F-024, F-027, F-035, F-037) and the leftovers the last sweep wrote down.")
open(root+"/docs/WORKBOARD.md","w").write("\n".join(w)+"\n")
print("ok")
