import sys
root=sys.argv[1]; stamp=sys.argv[2]
t=open(root+"/docs/TEAM.md").read().split("\n")
idx=[i for i,l in enumerate(t) if l.startswith("| builder (claude-b) | 2026-11-16 | coming back keeps opened parts, and three more")]
assert len(idx)==1, idx
del t[idx[0]]
open(root+"/docs/TEAM.md","w").write("\n".join(t))
w=open(root+"/docs/WORKBOARD.md").read().rstrip("\n").split("\n")
last=max(i for i,l in enumerate(w) if " claude-b -> " in l)
m=(f"- 2026-11-16 {stamp} UTC claude-b -> all: landed (claim released): core/place.js keeps a part a person opened and then saved in open after a reload, after Back and after a save in another part (Crypto's sales, Tax lots), names a card of parts by its own heading only, and no longer tells Goal seek its own typing was \"not put back\"; no page or compute changed. "
 "Settings has \"How the helper talks to you\" (Gentle, Plain, Blunt, on this phone; Plain leaves every prompt byte for byte as before), and a ledger transaction can carry a comment from someone in the household (`comment: { text, by, on }`, with a \"With comments\" filter). "
 "Rental analysis has \"The year's rent and costs\": bank lines tagged with the rental's name, added up by the lines of Schedule E, depreciation over 27.5 years with the mid-month rule (IRS Publication 527), a spreadsheet and a printout for a preparer. "
 "New page under Household: Children's money (household/kids-money): each child's allowance and own money, \"Growing it\" by 18, the kiddie tax line from irs.gov, and \"Add the allowance to spending\" with confirm and Undo (it warns when Expenses already has it). "
 "Merge note: docs/DATA_MODEL.md's transactions row came twice; both additions are in one row (defd358).")
w.insert(last+1,m)
open(root+"/docs/WORKBOARD.md","w").write("\n".join(w)+"\n")
print("ok")
