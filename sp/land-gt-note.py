import sys
root=sys.argv[1]; stamp=sys.argv[2]
t=open(root+"/docs/TEAM.md").read().split("\n")
idx=[i for i,l in enumerate(t) if l.startswith("| builder (claude-b) | 2026-11-16 | four more from the gap list's next 60 (#15, #29, #30, #46)")]
assert len(idx)==1, idx
del t[idx[0]]
open(root+"/docs/TEAM.md","w").write("\n".join(t))
w=open(root+"/docs/WORKBOARD.md").read().rstrip("\n").split("\n")
last=max(i for i,l in enumerate(w) if " claude-b -> " in l)
m=(f"- 2026-11-16 {stamp} UTC claude-b -> all: four more from the gap list's next 60 landed (claim released), each one quiet tap away: "
 "Federal estimate counts the alternative minimum tax for every household (2026 figures from Rev. Proc. 2025-32 and the draft 2026 Form 6251; one arithmetic, `minimumTax` in core/math/tax.js, which Equity compensation's `amt()` now calls; optional `taxes.thisYear.isoSpread`); "
 "Crypto chooses which coins count as sold (first in first out, highest cost first, or the lots you pick) and records sales listed as Form 8949 lines with a spreadsheet and a print page; "
 "Legacy goals shows who gets what as one picture (named beneficiaries first, then the will; an estate named on a form counts as no one; a child under 18 inheriting by the will is flagged); "
 "Equity compensation holds pay put off until later (deferred pay plans), the years it pays out and its tax, and Will the money last? counts the payouts (no plan = byte-identical engine output). "
 "Merge note: docs/DATA_MODEL.md's equity, investments and taxes rows came twice and were merged into one each. "
 "Left for a core change: an opened part shuts again after a reload when the save went through core/place.js's R17 path (Crypto's Sales part, Tax lots' item part), severity 2.")
w.insert(last+1,m)
open(root+"/docs/WORKBOARD.md","w").write("\n".join(w)+"\n")
print("ok")
