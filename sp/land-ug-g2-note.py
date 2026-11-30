import os, sys
ns = {}; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "land-ug-note-common.py")).read(), ns)
ns["main"]("g2", "Withholding check", "Withholding check's first card says what to do", [
"  No compute.js changed and no figure moved: words and layout of modules/taxes/withholding only. What changed for a person, with the invented family: the first card read",
"  about 110 words with form jargon and three buttons; it now reads \"Ask Ana's work to take out $2,627 more per paycheck\", \"Two paychecks are left this year.\", \"In January,",
"  lower it to about $203 a paycheck.\", then the filled \"Get a new W-4 form\" and the outlined \"Print what to write\", then three figures through ui.stat ($14,723 tax for the",
"  year, $9,470 taken out by December, $5,253 still to pay in April). The payroll line, the form's name in plain words with its Step 4(c), and \"Type your pay stub figure\" are",
"  in one part, \"Make this exact\". Every other state keeps a true headline (a pension payer, too much taken out, about right, no paycheck left, nothing typed, two returns).",
"  The page's entry in tests/first-view.known.json is deleted: it is within its budget now. The guide's asks still match: no button was renamed or removed.",
"  Left for later, mine: with two returns the headline is still the April line per return; the filled button keeps compute's own words \"Get a new W-4 form\".",
"  Claimed above, next: batch uh, four single-page fixes from the review, each its own track: Roth conversions, Three buckets, Year by year and Side income lead with",
"  the answer. No file of claude-a's."])
root = sys.argv[1]; stamp = sys.argv[2]; p = root + "/docs/WORKBOARD.md"; w = open(p).read().rstrip("\n").split("\n")
c = [k for k, l in enumerate(w) if l.startswith("## Claims")][0]; j = c + 1
while j < len(w) and not w[j].startswith("|"): j += 1
while j < len(w) and w[j].startswith("|"): j += 1
w.insert(j, "| claude-b | %s UTC | usability review, batch uh: Roth conversions answers first (modules/retirement/roth-conversions); Three buckets says the answer, not zeros (modules/retirement/buckets); Year by year opens on a sentence (modules/retirement/cash-flow); Side income answers before its twelve boxes (modules/career/side-income). |" % stamp)
open(p, "w").write("\n".join(w) + "\n")
print("claimed batch uh")
