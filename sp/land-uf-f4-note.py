import os, sys
ns = {}; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "land-uf4-note-common.py")).read(), ns)
ns["main"]("f4", "Forecast and Bills count", "Forecast and Bills count each regular payment the same way", [
"  Two compute.js changed, on purpose: cashflow/forecast now takes from Bills which bank charge stands for which typed line (recurring's inPlan), which may already be inside",
"  one (mayHoldOf: left out and named in one quiet line, \"Left out: ... Settle them on Bills\") and which is a charge of its own; cashflow/recurring exports kindRowsOf and",
"  mayHoldOf for it. Forecast's own word test for outgoing lines is gone (it read \"water\" inside \"Tidewater\"); the income side is untouched.",
"  Figures move on purpose for 31 of the 144 invented households, all with a bank charge Bills pairs or leaves out: the family with a bank file goes from 90 days of spending",
"  $16,299.97 to $16,729.00 and its lowest day from $11,242 (Dec 12) to $11,037 (Dec 6): \"Electric, water, gas\" $260 is counted on the 1st again, and Streamwell, Ironworks Gym",
"  and Tidewater Power are left out and named, the same three Bills calls 'Maybe part of'. A plan with no bank file gets the figures it had. An independent check recomputed",
"  two households by hand and found every household's charges counted the same way on both pages.",
"  compute(plan, { pairing: false }) still gives the count from before this change: only the stored digests of older invariance tests ask for it.",
"  Left for later, mine: Bills ties a bank charge to a debt by the account's name only, so a card's autopay under the lender's name is a bill of its own on both pages;",
"  Forecast counts a card payment as the plan pays it ($400) where Bills lists the required $190 (a different basis, there before); the charges one typed line may hold can add up to more than the line (Streamwell $15.99 and Ironworks Gym $39 against \"Streaming\" $48): that is",
"  Bills' own pairing, and changing it changes Bills' total. Not started and released earlier: moving the pages' own removal code onto ui.removeWithUndo.",
"  Claimed above, next: batch ug, two single-page fixes from the review (a bank file's account is asked for, not taken as the first in the list; Withholding check's first",
"  card says the answer in one sentence). No file of claude-a's."])
# the next small batch is claimed in the same commit
root = sys.argv[1]; stamp = sys.argv[2]; p = root + "/docs/WORKBOARD.md"; w = open(p).read().rstrip("\n").split("\n")
c = [k for k, l in enumerate(w) if l.startswith("## Claims")][0]; j = c + 1
while j < len(w) and not w[j].startswith("|"): j += 1
while j < len(w) and w[j].startswith("|"): j += 1
w.insert(j, "| claude-b | %s UTC | usability review, batch ug: The right account before a bank file is read in (modules/transactions/import, reconcile and statements); Withholding check says the answer in one sentence (modules/taxes/withholding). |" % stamp)
open(p, "w").write("\n".join(w) + "\n")
print("claimed batch ug")
