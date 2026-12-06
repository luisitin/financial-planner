import os, sys
here = os.path.dirname(os.path.abspath(__file__))
ns = {}; exec(open(os.path.join(here, "land-uh-note-common.py")).read(), ns)
c2 = {}; exec(open(os.path.join(here, "land-note-common2.py")).read(), c2)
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
"  jumps around is safer to plan at a low month.\" also shows after the steady quick way, where it reads oddly; the row keeps its old title (a new one needs qa/'s list)."])
root = sys.argv[1]; stamp = sys.argv[2]; p = root + "/docs/WORKBOARD.md"; w = open(p).read().rstrip("\n").split("\n")
c = [k for k, l in enumerate(w) if l.startswith("## Claims")][0]; j = c + 1
while j < len(w) and not w[j].startswith("|"): j += 1
while j < len(w) and w[j].startswith("|"): j += 1
w.insert(j, "| claude-b | %s UTC | usability review, batch ui: Where your plan is kept, one true sentence (modules/system/help, modules/system/backups, modules/system/settings); Health plan compare leads with the answer (modules/insurance/health); Backtest opens on one sentence and the chart (modules/investments/backtest). |" % stamp)
open(p, "w").write("\n".join(w) + "\n")
print("claimed batch ui")
c2["main"]("ui", "i1", "Where your plan is kept", "Help, Backups and Settings say one true thing about where the plan is kept", [
"  No figure moved: words only, on modules/system/help, backups and settings (help/compute.js changed one answer's words, which now come from the new pure",
"  modules/system/help/where.js; the two tests that digest Help's output are met through tests/ui-i1-words-back.mjs, no stored digest rewritten). What changed for a person:",
"  three pages said three things (Help \"kept on your own computer\" on every device, Backups \"your computer first keeps a copy\" on a phone with no computer, Settings \"Keep a",
"  copy anywhere.\" and, folded, \"saved in this browser only\"). All three now say one sentence, as it is for this device: \"This device keeps your plan.\" while no computer",
"  keeps it, \"Your own computer keeps your plan; this device keeps a copy.\" while one does. Help's \"Where is my plan kept?\" adds only what follows (\"It is kept in this",
"  browser only, so another browser or phone does not see it.\"); Backups says where the earlier copies are; Settings says it under Download a copy. The reviewer's \"a second",
"  copy is kept on your computer\" was not used: a computer running the app on its own keeps a different plan, not a copy. No button renamed, removed or moved; every",
"  \"Owner chose:\" line of Help and Settings stands. Rule for every page: where the plan is kept is said from help/where.js only. Left for later, mine: Settings' PC",
"  connection part opens \"Once connected, ...\" even while its own status says Connected; the Dashboard's hero says the same thing in its own words (not from where.js)."])
c2["main"]("ui", "i2", "Health plan compare leads", "Health plan compare leads with the answer", [
"  No compute.js changed and no figure moved: words, layout and saving of modules/insurance/health only. What changed for a person: the page opened on a 60-word intro, an",
"  open \"Your coverage and your bills\" with its own Save, then a seven-box form (two forms and an open fold before any answer, 1,952 px). The first card is now the answer:",
"  with the invented family's three plans, \"Bronze HSA plan costs you least\" / \"About $893 a year less than Silver HMO in a usual year, with $6,000 of bills.\", then its usual",
"  and worst year; with one plan, \"Gold PPO: about $9,480 in a usual year\"; a tie says \"cost about the same\"; with none, \"Which health plan costs you least?\" and what to",
"  type first. The add form is open only on an empty list, else behind an outlined \"+ Add another plan\". Coverage and bills are one shut part, \"The figures\", whose status",
"  says what it holds (\"family · $6,000\"); a change saves as the box is left (never per keystroke) and says so (\"Saved: you and your family, about $9,000 of bills a",
"  year.\"); its Save button is gone. The buttons \"HSA and FSA\" and \"Your policies\" became the questions they answer under \"More on this\"; no guide step named them.",
"  The page's name in the menu and top bar is unchanged (the owner's to choose). Left for later, mine: the part's title \"The figures\" says little (a named title needs",
"  qa/first-view-lib.mjs's list); with the bills box blank the answer says \"with $5,000 of bills\" without \"(our guess)\"; on a tie the tiles say \"Its usual year\".",
"  Batch ui was claimed in this same commit; its row above holds what is left (Backtest opens on one sentence and the chart). No file of claude-a's."])
