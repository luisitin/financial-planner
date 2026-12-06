import os, sys
here = os.path.dirname(os.path.abspath(__file__))
ns = {}; exec(open(os.path.join(here, "land-uh-note-common.py")).read(), ns)
part = {}; exec(open(os.path.join(here, "land-uh-h1-part.py")).read(), part)
ns["main"](*part["H1"])
ns["main"]("h3", "Year by year opens", "Year by year opens on its answer and five short years", [
"  No compute.js changed and no figure moved: words and layout of modules/retirement/cash-flow only. What changed for a person, with the invented Pat and Lee on a phone:",
"  the page was 4,793 px tall, twelve screens of run-on rows under \"37 years, from 2026 to 2062\" (a count that did not match the list, which starts at retirement). It is now",
"  1,072 px and opens with \"The money lasts to 2062, when Pat is 97 and Lee is 95. You take $761,923 from savings in all.\" (money runs out: \"The money runs out in 2067, when",
"  you are 65.\"; nothing saved yet: the projection's own sentence). Each year is two lines (\"2030 · ages 65 and 63 / $616,372 left\", then \"Spending $34,729 · Income $40,000\"),",
"  with the $0 pieces left out; the first five years show, the rest are behind \"28 more years · to 2062\". A year that was changed, is open, was just saved or is short of",
"  money is never folded: it is listed right after the first five. The two view choices are one quiet row, \"Change the view\", which says when a choice differs from the",
"  usual. What the short line leaves out (the health insurance inside spending, income by name, the amount the law requires out of pre-tax accounts) comes first in the",
"  panel that opens when a year is tapped, where \"Change this year\" works as before. The plan totals moved under the years. The wide-screen table still shows every year.",
"  Left for later, mine: a kept year is listed after year five and ahead of the fold, so the years jump (2034, 2050, then the fold from 2035): open the fold there or say so."])
ns["main"]("h4", "Side income answers", "Side income answers first, one box before twelve", [
"  compute() is untouched and no figure moved (digests written from 94c4294 for every invented household still match); compute.js only gained sameEachMonth(), which fills",
"  the twelve months the page already reads. What changed for a person, with the invented family's \"Weekend photography\": the page opened on twelve month boxes before any",
"  answer. With nothing typed it now says what to do first in one sentence and asks \"How does it come in?\" with two chips: \"About the same each month\" shows one box, \"A",
"  usual month\", and the one filled button \"Use it for each month\" (it writes exactly what saving twelve equal months would, says so in a green line, and has Undo); \"Up and",
"  down\" says why the real months are needed and opens the twelve boxes (one usual amount cannot honestly stand for pay that jumps around). With months typed the first",
"  line is the answer: \"Count on $600 a month.\", then one sentence of why; the twelve boxes are one shut row, \"The last 12 months\", that says how many are typed.",
"  The old filled \"Type the last 12 months\" is now an outlined \"Type each month\" under \"Up and down\"; no guide step named it. Left for later, mine: the line \"Pay that",
"  jumps around is safer to plan at a low month.\" also shows after the steady quick way, where it reads oddly; the row keeps its old title (a new one needs qa/'s list).",
"  Claimed above, next: batch ui, three single-page fixes from the review: one true sentence about where the plan is kept (Help, Backups, Settings: words only, the owner's",
"  choices on those pages stand), Health plan compare leads with the answer, Backtest opens on one sentence and the chart. No file of claude-a's."])
root = sys.argv[1]; stamp = sys.argv[2]; p = root + "/docs/WORKBOARD.md"; w = open(p).read().rstrip("\n").split("\n")
c = [k for k, l in enumerate(w) if l.startswith("## Claims")][0]; j = c + 1
while j < len(w) and not w[j].startswith("|"): j += 1
while j < len(w) and w[j].startswith("|"): j += 1
w.insert(j, "| claude-b | %s UTC | usability review, batch ui: Where your plan is kept, one true sentence (modules/system/help, modules/system/backups, modules/system/settings); Health plan compare leads with the answer (modules/insurance/health); Backtest opens on one sentence and the chart (modules/investments/backtest). |" % stamp)
open(p, "w").write("\n".join(w) + "\n")
print("claimed batch ui")
