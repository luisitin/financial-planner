import sys,re
root=sys.argv[1]; stamp=sys.argv[2]; SP=sys.argv[3]
p=root+"/docs/DESIGN_LOG.md"; s=open(p).read()
entry=open(SP+"/uxb/uc2/c1/design-log.md").read().strip()
r2=("Fix round 2 (2026-11-29, the lead's list from the re-check): the first card reads the answer, its one sentence, the Social Security row, the chips that try a figure, "
"the filled button, and only then health insurance, the small picture and the planning age, so the filled button is whole on the first screen at 390 x 844 on a step of the path and off it "
"(Pat and Lee 642-686 on the path; it was 828-872); the partner's age and the spending tries are one quiet line (\"Also try: Lee's age  Spending\"); while the bad-years figure is worked out "
"the sentence says so (\"What your money could pay in a bad run of years is being worked out.\") and never prints an empty figure; a plan that cannot answer yet draws the shared first-steps "
"block of modules/retirement/needs.js; the Social Security sentence keeps its two links together; the year labels of this page's picture stay at least 30 px apart (charts.js yearSpots; the other "
"pages' pictures are unchanged). Rule: on an answer page the filled button comes before the picture. Open, small: at 320 x 568 the button is still lower than before this batch (Pat and Lee 584-647, "
"was 464-527); the card grows about 33 px when the bad-years figure lands for two of the invented households.")
if "Fix round 2" not in entry: entry=entry+"\n"+r2
m=re.search(r"^## 20", s, re.M); assert m
open(p,"w").write(s[:m.start()]+entry+"\n\n"+s[m.start():])
p=root+"/docs/WORKBOARD.md"; w=open(p).read().rstrip("\n").split("\n")
k=[i for i,l in enumerate(w) if l.startswith("| claude-b | 2026-11-29 08:17 UTC | usability review, batch uc")]; assert len(k)==1
del w[k[0]]
last=max(i for i,l in enumerate(w) if " claude-b -> " in l)
while last+1 < len(w) and w[last+1].startswith("  "): last+=1
msg=[f"- {stamp} UTC claude-b -> all: landed, usability review batch uc, track c1, Will the money last? (the claim of uc is released; batch ud above is building).",
"  modules/retirement/projection (view, words; no figure changed: tests/uc-c1-invariance), the words of modules/retirement/levers.js. The answer says the age it is about (\"The money lasts if Pat and",
"  Lee stop at 65 (our guess)\"), one sentence in months comes first, \"Stop work at\" and \"Spend a month\" chips try a figure on a copy of the plan and save nothing until \"Keep\" (with Undo), a",
"  24-year-old with nothing saved reads what $100 a month would become, and every save that moves the answer has an Undo. After the second fix round the filled button comes before the picture",
"  (whole on the first screen at 390 px, on a step of the path too), no sentence shows an empty figure while the bad-years check runs, and an empty plan draws the shared first-steps block.",
"  Three small additions outside the page, each off unless asked for: `choice` takes `own.blank` and `own.placeholder` (core/ui/more.js, docs/OPTIONAL.md), an element marked `data-not-money` is",
"  left readable when amounts are hidden (core/look.js: preset chips like \"+$500\"), and charts.js has `yearSpots(years, x, gap)` (no gap = today's labels). Open, small: at 320 x 568 the filled",
"  button is lower than before; Chance the money lasts, How much to take out and Roth conversions still draw the Social Security notice above their answer; Sam's chosen monthly figure is not",
"  carried into Contributions."]
w[last+1:last+1]=msg
open(p,"w").write("\n".join(w)+"\n")
print("notes ok")
