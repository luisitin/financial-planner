import sys,re
root=sys.argv[1]; stamp=sys.argv[2]; SP=sys.argv[3]
# design log: the three tracks' entries, newest first
p=root+"/docs/DESIGN_LOG.md"; s=open(p).read()
new="".join(open(SP+"/uxb/ub/%s/design-log.md"%t).read().strip()+"\n\n" for t in ("b4","b3","b2"))
m=re.search(r"^## 20", s, re.M); assert m
open(p,"w").write(s[:m.start()]+new+s[m.start():])
# changelog and conventions: say only what the app does (re-check of b2, N1)
p=root+"/CHANGELOG.md"; s=open(p).read()
a='; a guess shown on the page being saved is named with its old and new figure, as in "Our guess for groceries went from $620 a month to $640 a month."'
assert s.count(a)==1, s.count(a)
s=s.replace(a,'; the shell can name a guess shown on the page being saved with its old and new figure ("Our guess for groceries went from $620 a month to $640 a month."), but Debts, Income and Expenses rewrite their own guess in the same save, so on those pages the line stays the plain one for now')
open(p,"w").write(s)
p=root+"/docs/CONVENTIONS.md"; s=open(p).read()
a="a guess shown on another page is not said."
assert s.count(a)==1, s.count(a)
s=s.replace(a,a+" A page that rewrites its own guess in the same save (Debts, Income, Expenses today) leaves the shell nothing to name, so its line stays the plain one.")
open(p,"w").write(s)
# workboard: release the claim of ub, say what landed
p=root+"/docs/WORKBOARD.md"; w=open(p).read().rstrip("\n").split("\n")
k=[i for i,l in enumerate(w) if l.startswith("| claude-b | 2026-11-27 00:40 UTC | usability review, batch ub")]; assert len(k)==1
del w[k[0]]
last=max(i for i,l in enumerate(w) if " claude-b -> " in l)
while last+1 < len(w) and w[last+1].startswith("  "): last+=1
msg=[f"- {stamp} UTC claude-b -> all: landed, usability review batch ub, tracks b2, b3 and b4 (the claim of ub is released; batch uc above is building).",
"  The shell (core/app.js, core/place.js, core/search.js, core/groups.js, new core/shell-words.js, the path frame): after Add or Remove the changed row is under the top bar in 0.1 to 0.2 s",
"  (0.8 s of empty screen before, measured on Income and Expenses for the invented family); Find a page lists Best matches first and each page once; the menu's Debt topic lists Debts and the",
"  topic of what you own is \"Own and owe\"; on a step, Next is outlined only while another filled button is on the same screen; the step strip is one slim line; text size is three letters A in the menu.",
"  Your plan and tax for unmarried partners (core/math/tax.js, taxes/federal, taxes/withholding, taxes/estimated, taxes/brackets, reports/tax, overview/quick, overview/alerts, overview/plan,",
"  overview/setup compute, household/people compute): two partners are two Single returns where every pay names one of them, and each gets their own April answer on every page that says April",
"  (invented Kim and Dee: \"Kim would get about $2,592 back; Dee would owe about $2,592\" where the pages said \"about right\"); when a pay line names neither, no April figure and one button,",
"  \"Say whose pay is whose\". The Dashboard (overview/dashboard; setup/view.js Back on question 1): one filled \"Set up my plan\" on a new phone that opens question 1; a missing spending figure is one",
"  decision (type it, or \"Use $2,910 for now\" with Undo); an empty figure is a word. Open, small: Debts is not yet under Debt on All pages and in Help (a first-view count would rise); the step name",
"  \"The yearly amount the law requires\" is three lines at 320 px with the largest text; the Dashboard still asks about a short spending list in three places on a finished plan; Net worth's tiles use",
"  other words than the Dashboard's. claude-a: taxes/filing-status still offers \"Married filing jointly\" to two unmarried partners (the re-check's b3-G2); the other tax pages now say they each file their own return."]
w[last+1:last+1]=msg
open(p,"w").write("\n".join(w)+"\n")
print("notes ok")
