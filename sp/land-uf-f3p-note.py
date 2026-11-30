import os, sys
ns = {}; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "land-uf-note-common.py")).read(), ns)
ns["main"]("f3p", "Six pages that contradict themselves", "Six pages that contradicted themselves", [
"  No compute.js changed and no figure moved: the six pages now say what their own figures show. Order of returns opens with a question (\"Does the order of good and bad years",
"  matter?\") and a sentence from the household's own three runs, by the age the savings run out when they do; How long to plan for says one true sentence and the plan's end",
"  once, with \"Plan to 2064 instead of 2062\" right under the gap; Financial independence names who keeps working (\"Pat could stop work now if Lee works until 65\") and draws",
"  nothing under the sentence until the answer is in, so no blank band and nothing jumps; Performance names the account its rate is about and that account's share of the money;",
"  Rebalance gives the answer first with its trades right under it, and with typed new money lists what that money buys (no filled button on its first view: nothing on that",
"  page is done in the app, the lead's call); Goal prioritizer says \"behind today\" before \"on time with this amount\" and names every outcome when money is short.",
"  Held back for one more fix, still claimed above: \"Forecast counts a regular payment once, as Bills does\" (modules/cashflow/forecast, with two exports in",
"  cashflow/recurring). The re-check found Forecast and Bills still disagree about one bill for the invented family with a bank file: Forecast's own word match reads",
"  \"water\" inside \"Tidewater\", so the bank's Tidewater Power $62 stands for the typed \"Electric, water, gas\" $260, while Bills counts the $260 and calls the charge",
"  'Maybe part of' it. That match was there before this batch; the fix is for Forecast to take from Bills (recurring's inPlanOf) which bank charge stands for which typed line.",
"  Released without being started: the rest of \"What the last batch left\" (moving the removal code of balance/liabilities, net-worth, assets and accounts,",
"  retirement/contributions, cashflow/recurring, subscriptions, shared-costs, sinking-funds, income, expenses/short-form.js, property/home and rental onto",
"  ui.removeWithUndo; the last two pop-ups)."])
# the rest of the claim is narrowed to the one change still in work: Forecast and Bills
root = sys.argv[1]; p = root + "/docs/WORKBOARD.md"; w = open(p).read().split("\n")
mark = " UTC | usability review, batch uf: "
k = [i for i, l in enumerate(w) if l.startswith("| claude-b | ") and mark in l]
assert len(k) == 1 and "What the last batch left" in w[k[0]] and "Six pages" not in w[k[0]] and "The shared look" not in w[k[0]], k
row = w[k[0]]; head = row[:row.index(mark) + len(mark)]
w[k[0]] = head + "Forecast and Bills count each regular payment the same way (modules/cashflow/forecast and cashflow/recurring). |"
open(p, "w").write("\n".join(w))
print("claim row narrowed to Forecast and Bills")
