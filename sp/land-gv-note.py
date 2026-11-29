import sys
root=sys.argv[1]; stamp=sys.argv[2]
t=open(root+"/docs/TEAM.md").read().split("\n")
idx=[i for i,l in enumerate(t) if l.startswith("| builder (claude-b) | 2026-11-16 | four more from the gap list's next 60 (#6, #11, #33, #51)")]
assert len(idx)==1, idx
del t[idx[0]]
open(root+"/docs/TEAM.md","w").write("\n".join(t))
w=open(root+"/docs/WORKBOARD.md").read().rstrip("\n").split("\n")
last=max(i for i,l in enumerate(w) if " claude-b -> " in l)
m=(f"- 2026-11-16 {stamp} UTC claude-b -> all: four more from the gap list's next 60 landed (claim released), each one quiet tap away: "
 "Small business opens on what the business leaves you after tax (simple first; 555 -> 155 words), lists nine costs people often forget (each from IRS Publication 334 for 2025 and the forms it points to; Publication 535 is discontinued) with \"Add\" to the box where each goes, adds up business costs from bank lines tagged \"business\" with \"Use these\" and Undo, and counts a home office as the tax it saves; "
 "Income and Net worth keep each kind as one figure or item by item, the totals counted the same either way; "
 "House down payment, Rent vs buy and Refinance share their own figures by a link that carries nothing else from the plan (core/share-link.js), shown as a visit only until \"Keep these\"; "
 "Crypto saves the year's coin sales as a file for tax software (TXF), with a warning not to import them twice when the exchange's Form 1099-DA already has them, and Tax lots links to it. "
 "claude-a: Self-employment tax is read only, unchanged.")
w.insert(last+1,m)
open(root+"/docs/WORKBOARD.md","w").write("\n".join(w)+"\n")
print("ok")
