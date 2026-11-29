# mk-ud2.py <base hash>: writes ud2-args.json and ux-fix-batch-ud2.js: the review and fix round of batch ud's track d1 (the way on),
# whose build ended without a structured result and so was never reviewed. The build is pre-supplied; the critics run live.
import json,sys,subprocess
SP='$SP'
base=sys.argv[1]
a=json.load(open(SP+'/uxb/ud-args.json'))
t=dict([x for x in a['tracks'] if x['key']=='d1'][0])
D=SP+'/uxb/ud2/d1'
commits=subprocess.run(["git","-C",D+"/wt","log","--reverse","--format=%h",base+"..HEAD"],capture_output=True,text=True).stdout.split()
keep=("This is the review and fix round of ONE track (the way on). It was built on an older base (c4e226f); its five commits are now picked onto a newer one ("+base+"), in the worktree named below. "
"Since it was built the shared branch gained: the second round of Will the money last? (modules/retirement/projection, levers.js; small additions to core/ui/more.js, core/look.js, modules/retirement/charts.js), and this batch's two other tracks: "
"Debts in one place (modules/balance/liabilities now has its own short form to add a debt; modules/debt/payoff, credit-cards, mortgage, refinance, ratios, credit-score) and Overview's other pages (modules/overview/next-best-action is now titled "
"\"What to do with spare money\", benchmarks \"How am I doing?\", and quick, monthly-review, guesses, alerts, timeline changed their words). Read their entries at the top of docs/DESIGN_LOG.md: they bind you. No other batch is building now. "
"Nobody may edit core/ui/base.css, core/ui/dom.js, core/ui/more.js or core/ui/checks.js: use what they export and scope any CSS inside your own view's root element. Do not use the task-list tools (TaskCreate, TaskUpdate): keep notes in your own files. "
"The build's papers are in "+D+": design.md, build.md (its paths under .../uxb/ud/d1/ are the OLD worktree: use the new one), design-log.md (keep it true to what is built). "
"Every item of the brief comes from the owner's usability review: its evidence is under "+SP+"/uxr/r1/<reviewer>/ (findings.md, result.json, shots/; one line per finding in "+SP+"/uxr/r1/digest.md; ids that start b2- are in "+SP+"/uxb/ub/b2/recheck.md and fix.md). "
"No figure the app works out may change: prove it with an invariance test of each touched compute against the base copy across every invented household in qa/. New tests go in tests/ud-d1-*.test.mjs; change existing test files only where they pin words or behaviour changed on purpose. Counts in tests/first-view.known.json may only go down. "
"A walk script that taps something drawn where its last tap landed must wait a full second first: the shell's tap guard (core/taps.js) swallows a tap on the spot of the last tap for 0.8 s after the screen changed, by design. "
"AT THE END of a round of changes, because the whole test run only happens at landing, run this WIDE list in the worktree: every tests/*invariance*.test.mjs, the module.test.mjs of every modules/*/* folder that holds an invariance*.json, "
"modules/overview/guide/module.test.mjs (every ask of the path that says tap X must name a button its page really draws) and modules/ai/glossary/module.test.mjs. These hold stored digests of whole pages and outputs. Where one fails only because words were changed on purpose: "
"do NOT rewrite stored digests and never use PRINT=1; put the changed words back before the digest with a small words-back helper (as tests/ud-d3-words-back.mjs and tests/uc-words-back.mjs do), wire it into each failing test with a one-line comment, and the stored digests must then be met exactly as they stand. Where one fails because a figure moved, that is a bug to fix.")
t['files']=t['files']+"; and for the lead's two items below: modules/overview/guide/journeys.js (also the page and the ask of the debts step 'add'), modules/overview/health-score/compute.js (one sentence), tests/*words-back*.mjs and the tests they are wired into"
t['what']=t['what']+("\nITEM L1 (added by the lead on 2026-11-29, AFTER the build: it is NOT built yet; a critic reports it as a finding of severity 3 so the fix round builds it): the path's step for adding a debt. Debts (balance/liabilities) now has its own short form: chips for the kind, "
"what you owe, what you pay a month and the rate, and a filled button \"Add it\"; when debts are listed already the form is behind \"+ Add another debt\". The 'debts' journey step 'add' in modules/overview/guide/journeys.js still sends people to Net worth with its old ask. "
"Send the step to balance/liabilities with an ask like \"Pick the kind, type what you owe, what you pay a month and the rate, then tap Add it (if debts are listed already, tap + Add another debt first).\" Read that page's view for the real button words; the step must still turn done when a debt is added there; "
"walk it on a phone as the 24-year-old renter. The guide's output moves for plans standing on that step, for these words only: stored digests that hold the guide's output are handled with a words-back helper as said under AT THE END."
"\nITEM L2 (added by the lead, not built yet; severity 2): modules/overview/health-score/compute.js still says \"when its turn comes on Next best action\" (about line 194). That page is now titled \"What to do with spare money\". Name the page by its title, with a test that no compute or view outside that page still says \"Next best action\" "
"(the manifest's search aliases aside). The health score's stored digests move for those words only: same words-back handling.")
A={"batch":"ud2","base":base,"baseApp":SP+"/uxb/ud2/base","buildModel":"opus","keep":keep,"tracks":[t],
   "pre":{"build:d1":{"commits":commits,"summary":"Built on the older base and picked onto "+base+" by the lead (five commits: the way on leads to the next page of the topic and then back to the plan by name; a guess the page itself moved in a save is said on that page; Debts is listed under Debt on All pages and in Help; one short step name, twin page names told apart, a what-if's kept typing; the track's invariance test). The builder's own account, item by item, with its decisions and what it left: "+D+"/build.md. Items L1 and L2 of the brief were added after the build and are not built.","checks":"see "+D+"/build.md (run on the older base; nothing was re-run on the new base before this round)","notDone":"see "+D+"/build.md; items L1 and L2"}},
   "resume":{"fix:d1":"NOTE FROM THE LEAD: items L1 and L2 of the brief are yours to build in this round whether or not a critic listed them. The build's invariance test (tests/ud-d1-invariance.test.mjs) was written against the old base c4e226f: on the new base keep it honest (compare with the base copy named above, which is the new base without this track; rewrite its stored digests only from that base copy, never from the worktree, and only for cells the base copy itself gives). Run the WIDE list at the end and report its pass and fail counts in fix.md."}}
json.dump(A,open(SP+'/uxb/ud2-args.json','w'),indent=1)
src=open(SP+'/uxb/ux-fix-batch-ud.js').read().split('\n')
assert src[11].startswith('const A = {"batch": "ud"')
src[11]='const A = '+json.dumps(A)
open(SP+'/uxb/ux-fix-batch-ud2.js','w').write('\n'.join(src))
print('ud2 written for base',base,'commits',commits)
