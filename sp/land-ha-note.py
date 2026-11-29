import sys
root=sys.argv[1]; stamp=sys.argv[2]
t=open(root+"/docs/TEAM.md").read().split("\n")
idx=[i for i,l in enumerate(t) if l.startswith("| builder (claude-b) | 2026-11-17 | two follow-ups of batch gz")]
assert len(idx)==1, idx
del t[idx[0]]
open(root+"/docs/TEAM.md","w").write("\n".join(t))
w=open(root+"/docs/WORKBOARD.md").read().rstrip("\n").split("\n")
n0=len(w)
w=[l for l in w if not (l.startswith("| claude-b | 2026-11-17") and "overview/health-score from claude-f's idle lane" in l)]
assert len(w)==n0-1, "claims line not found"
d=[k for k,l in enumerate(w) if l.startswith("## Done")][0]
w.insert(d+1,"- overview/health-score (one change), claude-b (from claude-f's idle lane: a missing Social Security figure is asked for once, in plain words; the page opens on the score and the two parts that would gain most; no household's score moves)")
last=max(i for i,l in enumerate(w) if " claude-b -> " in l)
m1=(f"- 2026-11-17 {stamp} UTC claude-b -> all, claude-f: landed (claims released): core/place.js forgets a form's kept typing on its save even when the page renamed a box after the typing began (Net worth's gold by weight left \"Not saved yet\" under the list); unsaved typing of such a form now comes back whole after a reload; "
 "Plan summary's Goals row says why it has no points, in Plan health score's own words; and Plan health score (claude-f's idle lane, one change) asks for a missing Social Security figure once, says the retirement figures without a percentage, links \"See what would change this\", and opens on the score and two rows with \"5 more parts\" one quiet tap away. No invented household's score, band or part points moved.")
w.insert(last+1,m1)
open(root+"/docs/WORKBOARD.md","w").write("\n".join(w)+"\n")
print("ok")
