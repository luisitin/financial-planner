# mk-uc2.py <base hash>: writes uc2-args.json and ux-fix-batch-uc2.js: the second fix round of track c1 (Will the money last?)
import json,sys
SP='$SP'
base=sys.argv[1]
a=json.load(open(SP+'/uxb/uc-args.json'))
t=dict([x for x in a['tracks'] if x['key']=='c1'][0])
D=SP+'/uxb/uc2/c1'
keep=("This is the SECOND fix round of one track (Will the money last?). Its first round is the one commit already in the worktree, picked onto a newer base: since it was built, the shared branch gained "
"batch uc's two other tracks (Your month: modules/cashflow/expenses and income; the empty pages: modules/retirement/needs.js and 30 pages that draw it) and batch ub (two unmarried partners now file two Single returns: core/math/tax.js, modules/taxes/federal). "
"Batch ud is building at the same time in other worktrees and holds: modules/overview/guide/**, core/app.js, core/shell-words.js, core/search.js, core/groups.js, core/place.js, modules/overview/pages, modules/system/help, modules/balance/liabilities, modules/debt/**, "
"modules/overview/next-best-action, quick, monthly-review, benchmarks, guesses, alerts and timeline: do not edit those. Nobody may edit core/ui/base.css, core/ui/dom.js, core/ui/more.js or core/ui/checks.js. modules/retirement/needs.js: use what it exports, do not edit it. "
"modules/retirement/charts.js is drawn by 14 pages: change it only by adding an option that defaults to today's behaviour, and prove the other pages' pictures are unchanged. Your files: modules/retirement/projection/** (compute.js only for pure helpers and words: no existing figure may change), "
"the words of modules/retirement/levers.js, tests/uc-c1-*.test.mjs, and existing tests only where they pin words or behaviour you change on purpose. Do not use the task-list tools (TaskCreate, TaskUpdate). "
"The first round's papers are in "+D+": design.md, build.md, critic-person.md, critic-guard.md, fix-round1.md, recheck-round1.md, design-log.md (keep design-log.md true: add a 'Fix round 2' line to each entry you change). "
"The owner's review evidence is under "+SP+"/uxr/r1/<reviewer>/ as before.")
F=[
{"id":"r2-P4","severity":3,"title":"On a step of the path the filled button fell under the first screen",
 "steps":"Pat and Lee and the Garcia family on Will the money last? at 390x844, off the path and with ?guide=plan; the same at 320x568. Measure the filled button's top and bottom, and compare with the old app (the base copy).",
 "evidence":"Re-check of round 1: on the path the couple's filled button is at y 828-872 (old app 645-689) and the family's at 763-807 (old 535-579); at 320x568 it is at 605-668 off the path and 830-893 on it. Off the path at 390 it is fine (602-646).",
 "fix":"The lead's decision: the filled button is whole on the first screen at 390x844 for Pat and Lee, the family and Ruth, on the path and off it; at 320x568 it is no lower than in the old app. Get there by order and size, not by hiding: answer, the one sentence, the chips, the filled button, THEN the picture (a person tapping a chip sees the headline above change and the picture below redraw), and keep the picture slim. If the measured positions still miss, shorten the card (one line of chips that wraps to two at most, tighter gaps from tokens) before folding anything. Add a browser-free test where one is possible (order of the card's children) and record the measured positions for every household in fix.md."},
{"id":"r2-N1","severity":2,"title":"While the bad-years check runs, the sentence has a hole: \"could pay about  a month\"",
 "steps":"Garcia family: Keep 62, reload. Read the first card during the first second.",
 "evidence":"Re-check of round 1, recheck/log-a.json fam62 step 3: headline \"Checking your plan against bad years...\" and under it \"Even in a bad run of years your money could pay about  a month.\"",
 "fix":"Never print a sentence with an empty figure. While the careful figure is worked out say so in the same space (Goal seek now says \"Even in a bad run of years: being worked out\"), and keep the card the same height when the figure lands. A test draws the card in the waiting state and refuses \"about  a month\" and any empty figure."},
{"id":"r2-C3P6","severity":2,"title":"This page's 'cannot answer yet' view is still the old wall of words",
 "steps":"An empty plan, and a plan with people but nothing owned, on Will the money last?. Compare with Year by year or Chance the money lasts on the same plan.",
 "evidence":"Batch uc track c3 gave eleven retirement pages one shared block (modules/retirement/needs.js: needsFirst / needButtons; \"This page needs 3 things first\", one filled button for the first thing missing, a checklist; \"2 of 3 done\" with one button when one thing is left). This page still shows its 105-word intro, a bullet list, \"Add people\" and \"Type what you'll spend\".",
 "fix":"Draw the shared block from needs.js here too (read how retirement/cash-flow and monte-carlo call it), keep one line saying what the page is for, and keep the way to type what you'll spend on this page reachable where the block's own button leads elsewhere. Sam's 'nothing saved yet' view from round 1 stays as built. First-view counts may only go down."},
{"id":"r2-P10","severity":2,"title":"Social Security row: \"Add it ›\" drops alone to a second line for the family",
 "steps":"Garcia family, 390 px and 320 px, the row under the answer.","evidence":"Re-check of round 1, c1-P10.",
 "fix":"The sentence and its two links read as one block: no link alone on a line at 390 or 320 px, usual and largest text (let the two links sit together on the line under the sentence when they do not fit beside it)."},
{"id":"r2-P11","severity":2,"title":"The picture's year labels nearly touch (\"2050 2054\")",
 "steps":"The retired couple at 390 px; Ruth at 320 px; Pat and Lee.","evidence":"Re-check of round 1, c1-P11.",
 "fix":"Drop a year label when it would sit closer than about 28 px to its neighbour, on this page's picture only (an option that defaults to today's behaviour if it must live in charts.js). The chart's 11 px words at the largest text size stay as they are (14 pages share them): say so in fix.md."},
{"id":"r2-BASE","severity":3,"title":"The worktree now sits on a newer base: every check of round 1 must hold again there",
 "steps":"Run the projection module test, tests/uc-c1-*.test.mjs, the 31 files that draw this page or import levers.js, tests/one-answer*, tests/month-agree-invariance*, tests/worked-balance-invariance.test.mjs, the first-view, more, modules, wording and static-host tests, npm run -s check and the leak guard in the worktree.",
 "evidence":"Round 1's invariance digests (tests/uc-c1-invariance.test.mjs) were written from a copy of the old base 0ab3d75. Batch ub has since changed the tax of two unmarried partners on purpose, so digests of partner households may differ on the new base for a reason that is not this track's.",
 "fix":"Where a stored digest fails, prove cell by cell that the old page code on the new base (the base copy named above, which is the new base WITHOUT this track) gives the same new value, then rewrite the stored digests from that base copy, never from the worktree. A cell this track itself moves is a bug to fix, not a digest to rewrite. For tests/worked-balance-invariance.json do not rewrite anything: report which cells differ and why, and the lead decides at landing."},
{"id":"r2-P18","severity":1,"title":"Sam's chosen monthly figure is not carried into the form Start saving opens",
 "steps":"Sam, tap $200 a month, tap Start saving.","evidence":"Re-check of round 1, c1-P18.",
 "fix":"Only if it is cheap and stays inside this page plus a query the Contributions form already reads; otherwise leave it and say so."},
]
t['design']=t['design']
resume={"fix:c1":"ROUND 2 RULES (they replace the paragraph above about fixup and autosquash): do NOT rebase or amend the picked commit. Put this round's fixes in ONE new commit on top of it (subject: \"Will the money last?: the button back on the first screen, no empty figure, the shared first-steps block\"), with its own CHANGELOG line only if a person would notice something not already said by the first line (otherwise correct the first line's words so it stays true). The commit message ends with the same three last lines as the commit under it (copy them with git log -1 --format=%B). The findings below are the lead's, taken from the re-check of round 1 and from track c3's re-check; \"critic-person.md\" and \"critic-guard.md\" in the track folder are round 1's and are closed except where a finding below says otherwise. Write your report to "+D+"/fix.md (round 1's is fix-round1.md)."}
A={"batch":"uc2","base":base,"baseApp":SP+"/uxb/uc2/base","buildModel":"opus","keep":keep,"tracks":[t],
   "pre":{"build:c1":{"commits":["(the picked first-round commit)"],"summary":"Round 1 as built and fixed: see "+D+"/build.md and fix-round1.md.","checks":"see fix-round1.md","notDone":"see fix-round1.md"},
          "critic-person:c1":{"findings":F,"verdict":"second round: the lead's list"},
          "critic-guard:c1":{"findings":[],"verdict":"none"}},
   "resume":resume}
json.dump(A,open(SP+'/uxb/uc2-args.json','w'),indent=1)
src=open(SP+'/uxb/ux-fix-batch-uc.js').read().split('\n')
assert src[11].startswith('const A = {"batch": "uc"')
src[11]='const A = '+json.dumps(A)
open(SP+'/uxb/ux-fix-batch-uc2.js','w').write('\n'.join(src))
print('uc2 written for base',base,len(F),'findings')
