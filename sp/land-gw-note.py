import sys
root=sys.argv[1]; stamp=sys.argv[2]
t=open(root+"/docs/TEAM.md").read().split("\n")
idx=[i for i,l in enumerate(t) if l.startswith("| builder (claude-b) | 2026-11-16 | four more from the gap list's next 60 (#17, #32, #45, #59)")]
assert len(idx)==1, idx
del t[idx[0]]
open(root+"/docs/TEAM.md","w").write("\n".join(t))
w=open(root+"/docs/WORKBOARD.md").read().rstrip("\n").split("\n")
last=max(i for i,l in enumerate(w) if " claude-b -> " in l)
m=(f"- 2026-11-16 {stamp} UTC claude-b -> all: four more from the gap list's next 60 landed (claim released), each one quiet tap away: "
 "Sharing costs has \"Bills split with others\" (roommates, friends, a trip: even, by shares or exact amounts; who owes whom netted to the fewest payments; Mark as settled with Undo; optional `splitBills`, names kept in the plan only; the math in split.js, compute untouched); "
 "Crypto records staking rewards as income in the year received and as a purchase at that day's worth (IRS Rev. Rul. 2023-14), with one additive line on the Federal estimate; Net worth holds gold and silver by weight times a price you type and a private investment with its own yearly return and promised capital calls; "
 "Year by year: tap a year to change it (spend more or less, money in once, a big cost once), saved as a one-year entry in Things that will happen, so every page counts it the same way; "
 "Voice notes reads a spoken description of debts into records to check (\"Debts from your note\"), nothing saved before \"Add these N debts\", with Undo.")
w.insert(last+1,m)
open(root+"/docs/WORKBOARD.md","w").write("\n".join(w)+"\n")
print("ok")
