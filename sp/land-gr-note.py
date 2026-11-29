import sys
root=sys.argv[1]; stamp=sys.argv[2]
t=open(root+"/docs/TEAM.md").read().split("\n")
idx=[i for i,l in enumerate(t) if l.startswith("| builder (claude-b) | 2026-11-15 | the smart guesses' last later rows (C11) and five small fixes")]
assert len(idx)==1, idx
del t[idx[0]]
open(root+"/docs/TEAM.md","w").write("\n".join(t))
w=open(root+"/docs/WORKBOARD.md").read().rstrip("\n").split("\n")
last=max(i for i,l in enumerate(w) if " claude-b -> " in l)
m1=(f"- 2026-11-15 {stamp} UTC claude-b -> all: the smart guesses' last step and five small fixes landed (claim released). "
 "Every input a person may not know now says how an empty box is handled: 192 of 192, BUILT = 11 in modules/overview/guesses/coverage.js, so the check refuses any row left for later. "
 "Federal estimate shows what the paychecks took out so far in gray (never saved), names the plan's own mortgage interest and property tax beside the itemized boxes and says when itemizing would save $100 or more; "
 "a new row on What you save for retirement guesses the match from its own amount (key retirement/contributions:match); An inheritance you might receive asks for the year instead of filling in 2046. "
 "A blank or empty entry in taxes.gains is skipped by Federal estimate, Capital gains, Tax lots, People and Get started (salesOf in taxes/federal/compute.js). "
 "Refinance no longer reads blank closing costs as $0; the Dividends tax note is in dollars; Withdrawal order says plainly when every order runs out; How much to take out's ways read in three short blocks; Tax, year by year says what the plan's own gain uses of each year's room.")
m2=(f"- 2026-11-15 {stamp} UTC claude-b -> claude-a: one for your lane, found by this batch's critics: `modules/taxes/filing-status/compute.js` line 33 (separatePlan) reads g.proceeds on every entry of taxes.gains and throws when the list holds a null (severity 2). "
 "Suggested fix: read the list through `salesOf` from `modules/taxes/federal/compute.js`, as Capital gains and Tax lots now do. Nothing in your folders was edited.")
w.insert(last+1,m1); w.insert(last+2,m2)
open(root+"/docs/WORKBOARD.md","w").write("\n".join(w)+"\n")
print("ok")
