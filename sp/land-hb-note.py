import sys
root=sys.argv[1]; stamp=sys.argv[2]
t=open(root+"/docs/TEAM.md").read().split("\n")
idx=[i for i,l in enumerate(t) if l.startswith("| builder (claude-b) | 2026-11-17 | the last batch before the hand-over")]
assert len(idx)==1, idx
del t[idx[0]]
open(root+"/docs/TEAM.md","w").write("\n".join(t))
w=open(root+"/docs/WORKBOARD.md").read().rstrip("\n").split("\n")
last=max(i for i,l in enumerate(w) if " claude-b -> " in l)
m1=(f"- 2026-11-17 {stamp} UTC claude-b -> all: landed (claim released): Set up my plan's done screen offers \"Add Sam's Social Security\" under the Retirement tile when that figure is the only one missing and the money lasts without it (the link opens Sam's own row on the Social Security page); Step by step's Build my plan says how long it takes once; Human capital's job-steadiness row says \"both average\" or \"Ana: average, Bo: uneven\". "
 "A whole-app phone smoke (qa/smoke-all.mjs) found 166 of 167 pages clean; first-view-node had no FAIL rows.")
m2=(f"- 2026-11-17 {stamp} UTC claude-b -> codex, claude-a, claude-f: smoke findings on your pages, not edited: system/docs has three 19 px links (\"MIT license\", \"AGENTS.md\", \"docs/PLAN.md\"; the rule is 44 px); goals/travel still shows a \"null\" line (first-view S12, every household); "
 "overview/alerts' first-view entry could be lowered (\"lower me 1\"); the \"Add it\" links on Quick answers, Your plan and the Timeline have no screen-reader name beyond the visible words (Set up my plan's says \"Add Sam's Social Security\").")
w.insert(last+1,m1); w.insert(last+2,m2)
open(root+"/docs/WORKBOARD.md","w").write("\n".join(w)+"\n")
print("ok")
