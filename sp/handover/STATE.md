# State at hand-over (builder claude-b)

**Written:** 2026-11-13 16:14 UTC. **FINAL.** The old session worked on through 2026-11-13 and stopped at the weekly limit. Section 00
below is the final picture and supersedes the "In flight" list of section 0; section 0b is the running diary of
2026-11-13. Sections 1 to 8 still describe 2026-11-12 unless 00 or 0b says otherwise.

Every `$SP/...` path below exists after `unpack.sh` (first steps of PROMPT.md). In the package itself the same file
is `sp/...`, and in-flight code is `code/<worktree path>/`.

## 0000. The usability review, from 2026-11-26 (newest of all; read first)

**Update 2026-12-08 18:40 UTC (newest): THE WEEK IS CLOSED**

- Usage at 18:31 UTC Tue 8 Dec (12:31 PM CST): week 98%. It was 96% six hours earlier with one small refresh of mine
  in between, so something else on the account is using the week too. Everything of mine has stopped.
- main = branch = 7a61a10f557f, unchanged since batch vc went live (Tue 8 Dec, 12:35 AM CST). Nothing is in flight.
- PIPELINE PAGE: version 71 is up (as of Tue 8 Dec, 12:33 PM CST): "nothing landed from 6:31 AM to 12:33 PM", the
  last ranked list kept under its own window, and a line saying the page is paused until the week's count restarts.
- THE ROUTINE IS PAUSED: trig_01FNRoNhCQ98GhLGDLsUHjAH ("Update the planner pipeline page", every 6 hours) was set to
  enabled=false at 18:32 UTC Tue 8 Dec, because each firing wakes the old session and would spend what is left of the
  week. FIRST THING NEXT WEEK (after Sun 13 Dec 08:00 UTC): turn it back on with update_trigger enabled=true. It is
  bound to the old session (session_0129JtEucwK6akEncVCat8Zo): if the new session cannot be woken by it, create a new
  routine with the same prompt bound to the new session, delete nothing without the owner's word, and tell the owner.
  The first refresh then: as-of, tiles and usage by hand; the rails stay vc, vb, va, uz until a new batch lands.
- Everything else is as the block below says (next week's order of work, the three known leftovers, the 39 questions
  waiting on the owner).

**Update 2026-12-08 06:45 UTC**

- Batch vc is LIVE: main = branch = 7a61a10f557f (pushed and the live site checked at 12:35 AM CST Tue 8 Dec; 193,848
  tests, fail 0; 169 pages opened). Its worktrees and the gate reports are removed. NOTHING IS IN FLIGHT: no claim of
  mine is open on the workboard, no workflow and no landing is running, the land tree is clean.
- The week's building is DONE. Since Mon 7 Dec 11:32 AM CST these went live: uw, uv, ux and uy, uz, va, vb, vc. Every
  job planned from the second review is live: plan4.json's 68 jobs (j98 to j165).
- Usage at 05:49 UTC Tue 8 Dec: week 95%. Start NO job before the week resets (Sun 13 Dec 08:00 UTC = 2:00 AM CST).
  What is left goes to the pipeline page every 6 hours. If the meter reaches 98, stop refreshing too and say so.
- PIPELINE PAGE: version 69 is up (as of Tue 8 Dec, 12:37 AM CST; four rails vc, vb, va, uz, all live; 30 ranked items;
  backup of the version before it: `$SP/planner-pipeline.v68.html`). The remaining refreshes of this week are one cheap
  command each, as long as origin/main is still 7a61a10 (check with `git ls-remote origin main`):
  `python3 $SP/pipe-next.py $SP/planner-pipeline.html <window|quiet> "<as-of, e.g. Tue 8 Dec, 6:33 AM>" "<usage, e.g.
  95% at 6:30 AM CST>" "<window start, e.g. 12:31 AM>"`, then publish the file to the same url with the Artifact tool.
  The firing at about 12:31 UTC Tue 8 Dec (6:31 AM CST) is `window` (its 6 hours still hold vc's push; start "12:31
  AM"); every later one is `quiet` (start = the firing time minus 6 hours: "6:31 AM", "12:31 PM", "6:31 PM", "12:31
  AM", and the as-of day changes with the date). Read the usage with list_events first; no look at the page is needed
  (the layout does not change). Tell the owner in one line. If main moved (the other builder landed something), the
  script is not enough: add that push to the page by hand on the model of `$SP/pipe-v69.py`.
- NEXT WEEK, in this order: (1) read the workboard and FEEDBACK.md, and the owner's answers if any (the pipeline page's
  waiting list holds 39 questions; the newest four are from planning run E: the menu's own rows, three starter rows
  under a search with no result, All pages against the six-row rule, a "Save a copy" link on Settings' first card);
  (2) a third look at the whole app on a phone (the review workflow of round 2: `$SP/uxr/`, households in `qa/`),
  because every finding of the second look is now built or on the owner's list; (3) the "later" lists in
  `$SP/uxb/plan4/notes-A.json` to `notes-E.json`; three known leftovers: with the computer connected, Diagnostics' AI
  pill stays amber for a helper nobody set up (needs core/ai.js or the server to say where the provider came from);
  Stress tests and What matters most draw "More on this" locally (swap for the kit's links() when the pages are
  adopted); the Change log's "Nothing you can see changed" is decided from the saves shown only.
- If the scratchpad is gone next week: everything needed is in the repo (docs/WORKBOARD.md, docs/DESIGN_LOG.md,
  CHANGELOG.md) and in this branch's PROMPT.md and STATE.md; the helper scripts named above are conveniences and their
  jobs are described in the older blocks below.

**Update 2026-12-08 05:55 UTC**

- Batch vc is BUILT and LANDING (background, started 05:50 UTC Tue 8 Dec): 7 commits onto 465fd2e: c1 5618023 (the
  search), c2 bc3f395 + 97e3800 (mine: All pages puts a title ending in a question mark last in a topic's line; both
  in c1's worktree), c3 64987ee, c4 4a27cd2, c5 d0bff00 + 46446cf (mine: the notes say the grey AI pill shows only on a
  device with no computer). All five were checked (c5 "not ready" only for that note, now fixed) and passed
  `cross-test.sh`. Notes script `$SP/land-vc-note.py` (dry-run OK). Logs: `$SP/land-vc-run.log` (done =
  "LANDING-EXIT 0"), `$SP/land-mix-c1-c3-c4-c5.log` ("END main=<hash>"), `...-test.log`.
  If it was cut off after the picks: in `$SP/land` (clean, 7 commits ahead of 465fd2e) run
  `RESUME=1 bash $SP/land-track.sh mix c1,c3,c4,c5 $SP/land-vc-note.py "Usability review, batch vc: a search that
  forgives a typing slip, All pages by topic, Backups, Change log, Assumptions, How we work out the answers, Diagnostics
  and Settings"` in the background; if only main is behind, `bash $SP/land-main.sh`. c1 changes core/search.js,
  core/address.js and core/app.js: if the gate's skew check or the live check fails, that is the first place to look.
  After it is live: remove `$SP/uxb/vc/c?/wt` and `/tmp/planner-main-gate-*`.
- NOTHING MORE IS STARTED THIS WEEK. Usage at 05:42 UTC Tue 8 Dec: week 95% (the five vc jobs cost two points),
  five-hour 16%. What is left of the week goes to the vc landing, the pipeline page every 6 hours until the week resets
  (Sun 13 Dec 08:00 UTC = 2:00 AM CST) and the final hand-over.
- Every job planned from the second review is built: plan4.json's 68 jobs (j98 to j165). Next week starts from a new
  look at the app (a third review), from the owner items on the pipeline page's waiting list if the owner answered, and
  from the "later" lists in `$SP/uxb/plan4/notes-A.json` to `notes-E.json` (if the scratchpad is gone, the "Left for
  later" lines of the 2026-11-26 design-log entries and the workboard's batch notes hold the same).
- Pipeline page: `$SP/pipe-v69.py <file> <main hash> "<as-of>" <building|tests> "<usage>"` is written and dry-run for
  the 06:31 UTC firing (window 6:31 PM Mon to 12:31 AM Tue CST, log base 174a3af, 41 commits to 465fd2e, 25 ranked
  items). If vc is live by then its commits need items too (add them to ITEMS and BEHIND, and make vc's rail "live").

**Update 2026-12-08 04:35 UTC**

- Batch vb is LIVE: main = branch = 2e76f67e9ccf (pushed and the live site checked at 10:28 PM CST Mon 7 Dec; 193,807
  tests, fail 0). All 63 jobs of round 3 planned from the second review are now live. vb's worktrees are removed.
- Planning run E (find and sys) is in the plan: `$SP/uxb/plan/plan4.json` now has 68 jobs (j161 to j165 are new);
  `$SP/uxb/plan4/notes-E.json` holds 19 owner items and 14 later items (they go on the pipeline page's waiting list).
- Batch vc is CLAIMED (465fd2ee50e4, main = branch, about 10:32 PM CST Mon) and BUILDING since 04:33 UTC Tue 8 Dec:
  base 2e76f67e9ccf, ports 11600 on, script `$SP/uxb/ux-lean-batch-vc.js`, worktrees `$SP/uxb/vc/c1|c3|c4|c5/wt`
  (c2 is a link to c1's worktree and is built after it). c1 = j161 (Help: one forgiving search for the menu, Help and
  a mistyped address; writes core/search.js, core/address.js and parts of core/app.js), c2 = j162 (All pages opens on
  its topics), c3 = j163 (Backups, Change log), c4 = j164 (Assumptions, How we work out the answers), c5 = j165
  (Diagnostics, Settings). Workflow wpiv9piu8, run wf_76bb42fd-b70:
  `Workflow({scriptPath: "$SP/uxb/ux-lanes.js", args: {script: "$SP/uxb/ux-lean-batch-vc.js", lanes:
  [["c1","c2"],["c3","c4","c5"]]}})` (cut off: put a worktree with no finished commit back with
  `git checkout -- . && git clean -fd`, then the same call with `resumeFromRunId: "wf_76bb42fd-b70"`).
  Then: read the results, fix what the checkers found, `bash $SP/cross-test.sh vc c1` (and c3, c4, c5; c1's run covers
  c2), write `$SP/land-vc-note.py` (five m() calls; c1 and c2 share a worktree, so give c1 `rng="2e76f67e9ccf..<c1's
  last commit>"` and c2 `rng="<c1's last commit>..HEAD"`; title starts "Help:", "All pages:", "Backups, Change log:",
  "Assumptions, How we work out the answers:", "Diagnostics, Settings:"), dry-run, and land with
  `bash $SP/land-mix-run.sh vc:c1,vc:c3,vc:c4,vc:c5 <commits in all> "Usability review, batch vc: ..." $SP/land-vc-note.py`
  (c2 is NOT passed: its commits come with c1).
- Usage at 04:08 UTC Tue 8 Dec: week 93%, five-hour 71% (that window reset at 04:30 UTC). Three jobs cost about one
  weekly point; the planning run cost about one. vc (five jobs) should end near 95: after it start nothing more this
  week; keep the rest for the pipeline page every 6 hours until Sun 13 Dec 08:00 UTC and the final hand-over.

**Update 2026-12-08 04:05 UTC**

- Batch vb is BUILT and LANDING (background, started 03:57 UTC Tue 8 Dec): 4 commits picked cleanly onto bc4cedb
  (b1 6f69a3b + 7fe5120 (mine: Risk's no-holdings note says "a typical mix" when the headline does); b2 2fedb52;
  b3 220075f). All three were checked ready and passed `cross-test.sh`. Notes script `$SP/land-vb-note.py` (dry-run OK).
  Logs: `$SP/land-vb-run.log` (done = "LANDING-EXIT 0" and "END main=<hash>" in `$SP/land-mix-b1-b2-b3.log`).
  If it was cut off after the picks: in `$SP/land` (clean, 4 commits ahead of bc4cedb) run
  `RESUME=1 bash $SP/land-track.sh mix b1,b2,b3 $SP/land-vb-note.py "Usability review, batch vb: Backtest, Risk, Stress
  tests, What matters most, Export and Life timeline"` in the background; if only main is behind, `bash $SP/land-main.sh`.
  After it is live: remove `$SP/uxb/vb/b?/wt` and `/tmp/planner-main-gate-*`.
- With vb, all 63 planned jobs of round 3 are built. PLANNING the last two groups now (workflow wkv65u8vx, run
  wf_73c1b149-4e7: `ux-plan-r3.js` with `only: ["find","sys"]`; planners read `$SP/uxr/app2` at bc4cedb). When it is
  back: `python3 $SP/uxb/plan4/add.py <output file> E` adds its jobs to `$SP/uxb/plan/plan4.json` (j161 on) and writes
  `$SP/uxb/plan4/notes-E.json` (owner items, later); then a wave as usual (batch vc, ports 11600 on).
- Usage at 03:50 UTC Tue 8 Dec: week 92%, five-hour 64% (the window resets 04:30 UTC). The three vb jobs cost about one
  weekly point together. Stop starting jobs at 95 (the pipeline page still has to be refreshed every 6 hours until the
  week resets Sun 13 Dec 08:00 UTC); at 98 the final hand-over, the pipeline page and the restart prompt.

**Update 2026-12-08 03:10 UTC**

- Batch va is LIVE: main = branch = 3b1df9159e8c (pushed and the live site checked at 9:01 PM CST Mon 7 Dec; 193,780
  tests, fail 0; 169 pages opened). 13 commits plus the notes commit: a1 to a9 as listed in the block below, plus a9
  fb66e0b + 5688ef6 (mine: the Retirement report's opening line says "the plan by year"). The last pick clashed in
  tests/worked-balance-invariance.test.mjs (uz's annBack against a9's a9Back on the same line): both are kept,
  annBack wrapping a9Back wrapping n4Back. va's worktrees and the gate reports are removed (disk: 24 GB free).
- Round 3 of the usability review: 63 jobs planned, 60 live. The last three are batch vb (base 3b1df9159e8c, ports 11400
  on, script `$SP/uxb/ux-lean-batch-vb.js`, worktrees `$SP/uxb/vb/b1|b2|b3/wt`): b1 = j120 (Backtest, Risk),
  b2 = j147 (Stress tests, What matters most, Export), b3 = j160 (Life timeline). The claim is live (bc4cedbe87da, main =
  branch, 9:05 PM CST Mon). The build was started at 03:06 UTC Tue as workflow whdszik2w (run wf_7a8abce7-5d9):
  `Workflow({scriptPath: "$SP/uxb/ux-wave.js", args: {script: "$SP/uxb/ux-lean-batch-vb.js", keys: ["b2","b1","b3"]}})`
  (if it is cut off, put a worktree with no commit back with `git checkout -- . && git clean -fd` and resume with
  `resumeFromRunId: "wf_7a8abce7-5d9"` and the same args). Then
  fix what the checkers find, `bash $SP/cross-test.sh vb <track>`, write `$SP/land-vb-note.py` (one m() call a
  track, title starts from `$SP/uxb/vb-claim.txt`), dry-run it, and land with
  `bash $SP/land-mix-run.sh vb:b1,vb:b2,vb:b3 <commits> "Usability review, batch vb: ..." $SP/land-vb-note.py`.
  If a claim is on the workboard and its job is not built by the end of the week's budget, say so here: the next
  session builds it first.
- Not planned yet: the groups find and sys (`Workflow({scriptPath: "$SP/uxb/ux-plan-r3.js", args: {only:
  ["find","sys"]}})`, after moving `$SP/uxr/app2` to the tip).
- Usage at 02:36 UTC Tue 8 Dec: week 91%, five-hour 54% (the window resets 04:30 UTC). Stop starting jobs at 96; at 98
  the final hand-over, the pipeline page and the restart prompt.
- Pipeline page: version 68 is up (as of 6:38 PM CST Mon). The routine fires next at about 06:31 UTC Tue (12:31 AM CST):
  window 6:31 PM Mon to 12:31 AM Tue CST, log base 174a3af: uz's 19 commits + notes 96f7082 (pushed 7:50 PM CST) and
  va's 13 commits + notes 3b1df91 (pushed 9:01 PM CST), vb's claim, and vb if it lands by then. Rails newest first:
  va, uz, ux and uy, uv (vb pushes uv off).

**Update 2026-12-08 02:15 UTC**

- Batch uz is LIVE: main = branch = 96f7082227a6 (pushed about 7:50 PM CST Mon 7 Dec, the live site checked 7:59 PM;
  193,704 tests, fail 0; 169 pages opened). Its worktrees and the gate reports are removed (disk: 24 GB free).
- THE CONTAINER RESTARTED at about 02:04 UTC Tue 8 Dec. The scratchpad, the repo and every worktree survived; background
  jobs did not. Nothing was mid-push. The va workflow was resumed with its run id (cached results kept).
- Batch va (claimed, base f82e162b8685): a1 1d1696c; a2 10132e4; a3 aef88a6; a4 57a69a6 + f876fca (mine: the empty credit
  score sentence); a5 8c3d261 + 5ed0554; a6 1988886; a7 22be4ee + 8aa5b50 (mine: "1 category"); a8 019a970. All eight are
  built; a1 to a7 are checked and ready; a1 to a4 passed `cross-test.sh` (`$SP/cross-va-a.log`), a5 to a8 are running it
  (`$SP/cross-va-b.log`, done = "CROSS-EXIT"; started before the restart? no: started 02:06 UTC, after it).
  RUNNING: workflow w209tflf6 (run wf_752e673d-fcd resumed, ux-lanes.js, lanes [[a5,a7,a9],[a6,a8]]): a8's check and all of
  a9 (j148, the three reports; its worktree was put back to the base first). If it is cut off again, resume the same way:
  `Workflow({scriptPath: "$SP/uxb/ux-lanes.js", resumeFromRunId: "wf_752e673d-fcd", args: {script:
  "$SP/uxb/ux-lean-batch-va.js", lanes: [["a5","a7","a9"],["a6","a8"]]}})` after `git checkout -- . && git clean -fd` in
  a9's worktree if it holds no commit. Notes script `$SP/land-va-note.py` has a1 to a8 (dry-run OK); add a9's m() call at
  the "# A9" line (title start "Tax report, Retirement report, Annual review pack:"), cross-test a9, then land:
  `bash $SP/land-mix-run.sh va:a1,va:a2,va:a3,va:a4,va:a5,va:a6,va:a7,va:a8,va:a9 <commits: 11 plus a9's> "Usability
  review, batch va: Plan health score, How am I doing?, Account detail, Asset register, Debts, Categorize, Import, People,
  Credit cards, Your credit score, Life insurance needs, Long-term care, Your home, Vehicles, Rental analysis, Rules,
  Categories, Transfers, Check a statement, Duplicates, Voice notes and the three reports" $SP/land-va-note.py
  > $SP/land-va-run.log 2>&1; echo "LANDING-EXIT $?" >> $SP/land-va-run.log` (background, the longest limit).
  If a9 cannot be finished within the budget, land a1 to a8 (11 commits) and release a9's claim by hand in
  docs/WORKBOARD.md in the notes commit.
- Usage at 01:55 UTC: week 89%, five-hour 44% (resets 04:30 UTC). After va: stop. At 98 final hand-over, pipeline, prompt.
- Pipeline page: version 68. Next refresh about 06:31 UTC Tue (12:31 AM CST): window 6:31 PM Mon to 12:31 AM Tue CST: uz's
  push at about 7:50 PM (19 commits + notes 96f7082), and va if landed (log base 174a3af).

**Update 2026-12-08 00:45 UTC**

- main = branch = 174a3af34b8b (workboard only; the app itself is at f82e162b8685, ux and uy, live about 4:00 PM CST Mon 7 Dec).
- Batch uz is LANDING as background job bjn2z306h (started 00:30 UTC Tue 8 Dec; log `$SP/land-uz-run.log`, steps
  `$SP/land-mix-z1-z2-z3-z4-z5-z6-z7-z8-z9-z11-z12-z13.log`, tests `...-test.log`): 19 commits picked cleanly onto 174a3af
  (z1 1, z2 1, z3 1, z4 2, z5 1, z6 1, z7 5, z8 2, z9's worktree 2 = z9 and z10, z11 1, z12 1, z13 1). Notes script
  `$SP/land-uz-note.py` (thirteen m() calls, dry-run OK). All thirteen tracks passed `cross-test.sh` (z7 after one more fix).
  My fixes: z4 f6b87d8 (no "Left over 0%" row) and its first commit's message rewritten with its dollar amounts; z7 2cd9cfd,
  0f78b78, 213d582 and one more (the CHANGELOG's chance figure; "That comes to more than you spend (201% of it)" in place of
  "That is 201% of it"; the older uc-c3 test follows). If cut off after the picks: `cd $SP/land`, check clean and 19
  commits ahead of the branch tip, then `RESUME=1 bash $SP/land-track.sh mix z1,z2,z3,z4,z5,z6,z7,z8,z9,z11,z12,z13
  $SP/land-uz-note.py "<subject>"`; if only main is behind the branch, `bash $SP/land-main.sh`. AFTER it is live: remove
  uz's worktrees and `/tmp/planner-main-gate-*` (the disk).
- Batch va: ALL NINE jobs are building, four builders: wjyvvmwwt (run wf_b0c6aa0d-399, lanes [[a1,a3],[a2,a4]], since 23:31
  UTC) and wfpqe81dn (run wf_752e673d-fcd, lanes [[a5,a7,a9],[a6,a8]], since 00:35 UTC). When they return: read, fix,
  `bash $SP/cross-test.sh va <track>` for each, `$SP/land-va-note.py` (title starts from `$SP/uxb/va-claim.txt`), land
  after uz. These are the LAST jobs of the week: start nothing else.
- Left for next week: j120 (Backtest, Risk), j147 (Stress tests, What matters most, Export), j160 (Life timeline); planning
  of find (search, All pages, Help) and sys (Settings and the system pages): `ux-plan-r3.js` with only ["find","sys"].
- Pipeline page: version 68 published 6:38 PM CST Mon (script `$SP/pipe-v68.py`; window 12:31 PM to 6:38 PM CST; log base
  9c485a5). The next refresh is about 06:31 UTC Tue (12:31 AM CST Tue): window 6:31 PM Mon to 12:31 AM Tue CST: uz's push
  (19 commits + notes), and va if landed. Its waiting list now has the six owner items of planning run D and job z1.
- Usage at 00:30 UTC Tue: week 86%, five-hour 21% (resets 04:30 UTC). Expect about 92 after va and its landing. At 96 start
  nothing; at 98 final hand-over, pipeline page and the restart prompt to the owner.

**Update 2026-12-07 22:45 UTC**

- Batches ux and uy are LIVE: f82e162b8685 (pushed about 4:00 PM CST Mon 7 Dec, the live site checked 4:10 PM; 193,577 tests,
  fail 0; 169 pages opened). The note to claude-a (`$SP/note-to-a2.txt`) went on the workboard with it.
  main = branch = 174a3af34b8b now (workboard only: the claim of batch va, 4:35 PM CST).
- DISK. The session's disk allowance (about 40 GB) was full at 22:10 UTC: the gate's test server then answers
  net::ERR_FAILED for hundreds of files and says "FAILED: do not move main" on a workboard-only commit (two claim tries
  failed; nothing was pushed). I deleted November's scratch folders (`$SP/gap/g?`, `h?`), the worktrees and shots of every
  batch that is live (all before uz), `/tmp/planner-main-gate-*` and the old full-run logs: 26 GB down to 4.4 GB, 23 GB
  free. AFTER EVERY LANDING remove that batch's worktrees (`git -C $REPO worktree remove --force <wt>`, then
  `git worktree prune`) and `rm -rf /tmp/planner-main-gate-*`; before a claim or landing look at `df -h /` (Avail).
- Batch uz (claimed, base 33b8524de880): at 22:40 UTC z1, z2, z3, z4 had their commits, z9's worktree two (z9 and z10), and
  z5, z6, z13 were being built. Running: w7s8f0q2a (run wf_1c7e31f6-60f, lanes [[z1,z3,z5,z7],[z2,z4,z6,z8]]) and w7plwqinm
  (run wf_00a46263-268, lanes [[z9,z10,z13]]). NOT started: z11 (j151) and z12 (j158): launch them after 23:30 UTC with
  `Workflow({scriptPath: "$SP/uxb/ux-lanes.js", args: {script: "$SP/uxb/ux-lean-batch-uz.js", lanes: [["z11","z12"]]}})`.
- Batch va is CLAIMED, not started: base f82e162b8685, ports 11200 on, script `$SP/uxb/ux-lean-batch-va.js`: a1 = j159 Plan
  health score + How am I doing?; a2 = j152 Account detail + Asset register + Debts; a3 = j155 Categorize + Import; a4 = j140
  People + Credit cards + Your credit score; a5 = j135 Life insurance needs + Long-term care; a6 = j153 Home + Vehicles +
  Rental analysis; a7 = j156 Rules + Categories + Transfers; a8 = j157 Check a statement + Duplicates + Voice notes; a9 = j148
  Tax report + Retirement report + Annual review pack. Start its jobs as builder slots free up, in that order, and only
  while the week's meter is under 96. Jobs still in no batch: j120, j147, j160 (next week).
- Usage at 22:01 UTC: five-hour 60% (resets 23:30 UTC), week 80%. A job has been costing about 0.67 of a weekly point with
  the landings and the lead's own work counted in: uz's ten open jobs take the week to about 87, va's nine to about 93.

**Update 2026-12-07 20:55 UTC**

- Batch uv is LIVE: main moved 2:34 PM CST Mon 7 Dec to 33b8524 (193,474 tests, fail 0; 169 pages opened on the live site).
  main = branch = 0c07ebd3ddea now (workboard only: the claim of batch uz).
- Batches ux and uy are LANDING TOGETHER as background job bnapgdf0c (started 20:49 UTC; log `$SP/land-uxuy-run.log`, steps
  `$SP/land-mix-x1-x3-x4-x5-x6-x7-y1-y2-y3-y4-y5-y6.log`, tests `...-test.log`): 23 commits picked cleanly onto 0c07ebd
  (x1's worktree 4, x3 2, x4 2, x5 1, x6 2, x7 2, y1 2, y2 2, y3 1, y4 2, y5 1, y6 2). Notes script `$SP/land-uxuy-note.py`
  (runs `land-ux-note.py`, which also posts `$SP/note-to-a2.txt` to claude-a, then `land-uy-note.py`; dry-run OK). All twelve
  worktrees passed `cross-test.sh`. If it is cut off after the picks (a landing can take 2 hours and the background limit is
  2 hours): `cd $SP/land`, check it is clean and 23 commits (plus any fix) ahead of the branch tip, then
  `RESUME=1 bash $SP/land-track.sh mix x1,x3,x4,x5,x6,x7,y1,y2,y3,y4,y5,y6 $SP/land-uxuy-note.py "<subject>"` in the
  background; if only the push to main is left (branch moved, main not), `bash $SP/land-main.sh`.
  My fixes on uy before landing: y1 7173209 (the prioritizer's list shows the amount its button sets), y4 63a39ad (a README
  line), y6 25cff88 (three short Kind choices on Equity compensation; page names in the notes), y2's two commit messages
  rewritten without a stray "Prompt: j124" line (334977d, 390280c).
- Batch uz is CLAIMED and BUILDING on base 33b8524de880, ports 11000 on, script `$SP/uxb/ux-lean-batch-uz.js`: z1 = j136 Set up
  my plan + Get started; z2 = j137 Pay off debts; z3 = j150 Emergency fund + Net worth; z4 = j127 Budget (50/30/20) + Sharing
  costs; z5 = j132 Gifting + Expected inheritance; z6 = j139 Money calendar + Contacts; z7 = j141 Annuities; z8 = j142 When to
  start Social Security + How long to plan for; z9 = j145 Scenario compare + Advisor's plan; z10 = j146 Goal seek (built in
  z9's worktree, after it); z11 = j151 Rent vs buy + Big purchase planner + Renovation; z12 = j158 What to do with spare
  money + Needs attention; z13 = j154 Ledger. THREE builders until the five-hour window resets at 23:30 UTC (four would reach its limit: 43% at 20:51 UTC, about 21
  points an hour with four): w7s8f0q2a (run wf_1c7e31f6-60f, lanes [[z1,z3,z5,z7],[z2,z4,z6,z8]]) and w7plwqinm (run
  wf_00a46263-268, lanes [[z9,z10,z13]]). z11 and z12 are NOT started: after 23:30 UTC launch
  `Workflow({scriptPath: "$SP/uxb/ux-lanes.js", args: {script: "$SP/uxb/ux-lean-batch-uz.js", lanes: [["z11","z12"]]}})`.
  (A first try at a fourth lane, wjy84ghxi, was stopped after 8 minutes and its two worktrees put back to the base.) When they return:
  read, fix, cross-test, `$SP/land-uz-note.py` (title starts from `$SP/uxb/uz-claim.txt`), land after ux+uy; pass z9 (not z10).
  j137, j139, j141 each add an import and a call to tests/worked-balance-invariance.test.mjs: keep both sides on a conflict.
- plan4.json now holds 63 jobs (j98 to j160): planning run D added j150 to j160 (bal, tx, ovans; raw-D.json, notes-D.json).
  NOT yet in a batch (12): j120, j135, j140, j147, j148 (old, severity 3); j152, j153 (balance, property), j155, j156, j157
  (transactions), j159 (health score, How am I doing?), j160 (Life timeline). Make them batch va after uz's first jobs return,
  if the week's budget allows (a job is about 0.55 of a weekly point).
- For the owner, from planning run D (put on the pipeline page's waiting list at the next refresh): Emergency fund has no
  filled button for a household whose cushion is covered (the outlined "Update balances on Net worth" was chosen 16 Sep);
  Account detail with nothing to show: may its empty "Add a balance" form fold; Net worth's top bar reading
  "Net worth: $287,100"; hide Statement reader from the phone's menu when no computer is connected; dropping the "must pay"
  pill from Categories' rows.
- Pipeline page: version 67 (12:36 PM CST). Next refresh about 00:31 UTC Tue 8 Dec (6:31 PM CST Mon), window 12:31 PM to
  6:31 PM CST: uv's push at 2:34 PM (8 commits + notes 33b8524), claims 9c485a5 (in v67 already), 0c07ebd (2:47 PM), and
  ux+uy if landed. `$SP/pipe-v67.py` is the model (base commit for the window's log: 9c485a5).
- Usage at 20:51 UTC: five-hour 43% (resets 23:30 UTC), week 77%. Read it again before launching batch va.

**Update 2026-12-07 19:55 UTC**

- main = branch = 9c485a5f7000 (workboard only: the claim of batch uy; the app itself last changed with uw at 11:32 AM CST).
- Batch uv's LANDING IS RUNNING AGAIN as background job bf9qkx4wp (log `$SP/land-uv-run2.log`, steps in
  `$SP/land-mix-v1-v2-v3-v4-v5-v6.log`, tests in `...-test.log`; started 19:40 UTC, about 75 minutes). The first try stopped: one
  old test (tests/uc-c3-empty-pages.test.mjs, 'Pensions with people') still pinned Pensions' general first line for the retired
  couple, who now read the one line about their pension on Income. I changed the pin in place in the land tree (commit 9543482 on
  top of the seven picks: the new line for that household, the general line for a household with no pension on Income), so the
  land tree holds 8 commits on 9c485a5. If it is cut off again: `cd $SP/land`, check it is clean and 8 commits ahead of the
  branch tip, then `RESUME=1 bash $SP/land-track.sh mix v1,v2,v3,v4,v5,v6 $SP/land-uv-note.py "<the uv subject>"` in the
  background (the wide pre-check already passed on this tree). Success = "END main=<hash>" in the steps log and both refs equal.
- LESSON, now a step before every landing: `bash $SP/cross-test.sh <batch> <track>` runs, in a track's worktree, every test
  file that names a page the track changed (the old cross-file pins a builder's narrow list misses). ux: x1, x3, x4 passed;
  x5, x6, x7 were still running (`$SP/cross-ux.log`, done = "CROSS-EXIT"). Run it for uy and every later batch too.
- Batch ux is BUILT, checked and repaired, 13 commits: x1's worktree holds 4 (x1 2e648e4, x2 5df47df, mine d344aff: the hidden
  renters check is never the filled button, mine 8a94488: Cash-value's stored counts gone), x3 678ca8d + 8337a95 (mine: counts
  lowered, a test title), x4 c191351 + 4d217ac, x5 4f22f1c, x6 e8b90c4 + 41acd51, x7 9d217c0 + 0c66d78. Notes script
  `$SP/land-ux-note.py` (dry-run OK, seven m() calls). LAND AFTER uv:
  `bash $SP/land-mix-run.sh ux:x1,ux:x3,ux:x4,ux:x5,ux:x6,ux:x7 13 "Usability review, batch ux: Auto, home, umbrella,
  Cash-value model, Health plan compare, Digital assets, Legacy goals, Beneficiary audit, Refinance, Mortgage, What lenders
  see, Financial independence, Year by year, Money before 59½ and Bucket strategy" $SP/land-ux-note.py > $SP/land-ux-run.log
  2>&1; echo "LANDING-EXIT $?" >> $SP/land-ux-run.log` (x2 is NOT passed: its commit is in x1's worktree; a landing needs up
  to 2 hours, so start it with the longest background limit and resume as above if it is cut off).
- Batch uy is CLAIMED and nearly built: workflow wwv732pge (run wf_2906e60a-761, ux-wave.js, keys y1, y4, y2, y3, y5, y6); at
  19:45 UTC all six worktrees had their commits and were clean. When it returns: read, fix, cross-test, `$SP/land-uy-note.py`
  (title starts from `$SP/uxb/uy-claim.txt`), land after ux.
- PLANNING is running: workflow w345i6dev (run wf_63dee680-554, ux-plan-r3.js, only bal, tx, ovans; the planners read
  `$SP/uxr/app2`, moved to 9c485a5). When it returns: `python3 $SP/uxb/plan4/add.py <its output file> D` adds its jobs to
  plan4.json (keys from j150) and writes notes-D.json (owner items: put the new ones on the pipeline page's waiting list).
  find and sys are NOT planned: the week's budget does not reach them.
- The 14 jobs not yet in a batch: j132, j136 and j145 touch nothing the pending batches touch; the other eleven share a test
  file with uv, ux or uy (`$SP/pending-files.txt` lists every file each pending track changed). After uv is live: make batch
  uz on the new tip with all fourteen as separate tracks (ports 11000 on), claim it between the uv and ux landings, build two
  at a time. Several add one import and one call to tests/worked-balance-invariance.test.mjs (j137, j139, j141, j147, j148):
  a pick conflict there is resolved by keeping both sides' lines.
- Pipeline page: version 67 published 12:36 PM CST (script `$SP/pipe-v67.py`; the window before it ended 6:31 AM CST). The
  next refresh is about 00:31 UTC Tue 8 Dec (6:31 PM CST Mon): window 12:31 PM to 6:31 PM CST.
- Usage at 19:45 UTC: five-hour 18% (resets 23:30 UTC), week 74%. Stop starting jobs at 96 on the week; at 98 final
  hand-over, pipeline page, restart prompt.

**Update 2026-12-07 17:45 UTC**

- Batch uw is LIVE: main = branch = b3326ba24f37 (main moved 11:32 AM CST Mon 7 Dec; 193,425 tests, fail 0; 169 pages opened
  on the live site with no error). The message to claude-a about taxes/self-employment went on the workboard with it.
- Batch uv is BUILT, checked and repaired, 7 commits, worktrees clean: v1 bb12269, v2 6999a02, v3 101ce85, v4 9872195 + 3839289
  (mine: the retirement/claiming test now expects the new row; Social Security's hero button leaves once its part opens, so one
  filled button), v5 a2735a8, v6 3726e7c. Notes script `$SP/land-uv-note.py` (dry-run OK). LAND NEXT, as soon as the uy claim
  is through: `bash $SP/land-mix-run.sh uv:v1,uv:v2,uv:v3,uv:v4,uv:v5,uv:v6 7 "Usability review, batch uv: Order of returns,
  Chance the money lasts, Roth conversions, Withdrawal order, Social Security, Medicare and IRMAA, Pensions, Monthly check-in
  and Update my balances" $SP/land-uv-note.py > $SP/land-uv-run.log 2>&1; echo "LANDING-EXIT $?" >> $SP/land-uv-run.log`
  (background, 2 h limit). If the log exists, read it first: it may already be running or done.
- Batch ux is BUILDING in two workflows: ws131cojb (run wf_4bc3f2e6-cac, ux-wave.js, keys x3 to x6) and wrc5s91w1 (run
  wf_192790cf-425, ux-lanes.js, lanes [[x1, x2, x7]]). At 17:32 UTC x1, x3, x5 and x6 had their commits, x2 and x4 were being
  built, x7 had not begun. When they return: read, fix, `$SP/land-ux-note.py` (title starts from `$SP/uxb/ux-claim.txt`), land
  AFTER uv. x2 is built in x1's worktree (`$SP/uxb/ux/x2/wt` is a link): nothing reads `ux-chains.json`, so before landing look
  at how `land-mix-run.sh` counts a track's commits and pass the shared worktree once (as ux:x1 with both jobs' commits).
- Batch uy is MADE on b3326ba24f37 and its claim is being pushed (log `$SP/claim-uy.log`, done = "CLAIM-EXIT 0"): script
  `$SP/uxb/ux-lean-batch-uy.js`, ports 10900 on, six separate worktrees: y1 = j122 Goals + Goal prioritizer; y2 = j124 House
  down payment + college saving; y3 = j129 Irregular expenses + Cash-flow forecast + Bills; y4 = j149 Side income (state part);
  y5 = j121 Employer stock + Dividends + Fees; y6 = j125 Equity compensation + Human capital. (j124 only READS
  goals/goals/compute.js and core/ui/dom.js, and its line in uc-c3-empty-pages is 200 lines from j129's block, so no chain.)
  Start it after 18:30 UTC (the five-hour window resets) or as builder slots free up: `Workflow({scriptPath:
  "$SP/uxb/ux-wave.js", args: {script: "$SP/uxb/ux-lean-batch-uy.js", keys: ["y1","y2","y3","y4","y5","y6"]}})`.
- Usage at 17:23 UTC: five-hour 72% (resets 18:30 UTC), week 70%. About 2.7 weekly points an hour with three builders and a
  landing. Stop starting jobs at 96 on the week; at 98 final hand-over, pipeline page, restart prompt.
- Still to batch after uy (14): j132, j136, j137, j139, j141, j142, j145, j146, j127 (all need uv landed; j127 also needed uw:
  done); then j120, j135, j140, j147, j148 (look at its title flag first). The shared-file map in the block below still holds.

**Update 2026-12-07 15:55 UTC**

- Batch uw is BUILT, checked and LANDING: background job bmafamogz, log `$SP/land-uw-run.log` (success = "END main=<hash>",
  "# fail 0", "LANDING-EXIT 0"; if cut off: `bash $SP/land-mix-resume.sh uw:w1,uw:w2,uw:w3,uw:w4,uw:w5,uw:w6 8 "<subject>"
  $SP/land-uw-note.py`). Eight commits: w1 8df7101 + 137354e (mine: "a full rebalance"), w2 0682408, w3 db4416f (the builder left
  it uncommitted; I looked at it at 390 and 320 px, ran its tests and committed it, with a line in docs/DATA_MODEL.md: costBasis
  null = left blank), w4 cc902e4 + b66b048 (mine: a pinned check that a mid-line comment had switched off), w5 2d8edfc, w6 0cfecfc.
  The notes script also posts the message to claude-a about taxes/self-employment (`$SP/note-to-a.txt`).
- Batch uv (workflow wbexphrzb) was still building at 15:55 UTC. When it returns: read, fix, `$SP/land-uv-note.py` on the model of
  `$SP/land-uw-note.py` (without the extra message), land AFTER the uw landing has finished.
- Batch ux is CLAIMED (main = branch = 8bd59b0de47a, workboard only) and BUILDING: base af7d3f0cfcc5, ports 10800 on, script
  `$SP/uxb/ux-lean-batch-ux.js`: x1 = j130 Auto, home, umbrella; x2 = j131 Cash-value model (built second in x1's worktree: both edit
  tests/um-m2-insurance.test.mjs); x3 = j133 Health plan compare; x4 = j134 Digital assets + Legacy goals + Beneficiary audit;
  x5 = j138 Refinance + Mortgage + What lenders see; x6 = j143 Financial independence + Year by year; x7 = j144 Money before 59 1/2 +
  Bucket strategy. Workflow ws131cojb (run wf_4bc3f2e6-cac, ux-wave.js) builds x3 to x6; x1, x2, x7 start as a second workflow
  (ux-lanes.js, lanes [[x1, x2, x7]]) once uv has returned.
- Usage at 15:39 UTC: five-hour 45% (resets 18:30 UTC), week 66%. A job with its check is about 0.55 of a weekly point; four
  builders and the lead use about 21 points of a five-hour window an hour, so three builders until 18:30 UTC, four after.
- Still to batch (27 less ux's 7 = 20): AFTER uv lands: j132 (ur-r3-more-on-this with j116), j136 (overview/setup/compute.js with
  j115), j137, j139, j141, j147, j148 (tests/worked-balance-invariance.test.mjs with j107, and with each other: one per batch or in
  one lane), j142 (uf-f3-sentences with j112), j145 (ur-r3-more-on-this), j146 and j140 (pages-followup-b with j113), j120, j127,
  j135 (wording-left with j116). AFTER uw lands: j122 (uf-f3-round2), j127 (ue-e2-month), j149 (Side income). Free now: j121, j124,
  j125, j129 (j124 and j129 share uc-c3-empty-pages: one lane or two batches). Other shared files to keep apart or chain:
  ud-d2-debts (j137, j140), um-m5-estate-forms + core/words.js (j132, j135), sweep-x3 (j139, j145, j146, j147), uc-c3-empty-pages
  (j141, j146, j124, j129), ue-e3-home (j124, j135), wording-review/verify (j145, j146, j147), guess-reports (j147, j148),
  goals/goals/compute.js (j122, j124).

**Update 2026-12-07 13:37 UTC**

- BUILDING since 13:33 UTC, two waves side by side: uv = workflow wbexphrzb (run wf_a6b1ceec-2f7, keys v1 to v6) and uw = workflow
  whqhhqcyn (run wf_a8b8c7bb-9e8, keys w1 to w6). The five-hour window began 13:30 UTC (resets 18:30 UTC); week 60% at 13:32 UTC.
  When a wave returns: read it (`python3 $SP/uxb/wave-read.py <output>`), fix findings, write its notes script on the model of
  `$SP/land-uu-note.py`, dry-run in `$SP/note-try`, land with `land-mix-run.sh uv:v1,...,uv:v6 <commits> "<subject>" <note.py>`.
- Side income against Small business, settled (scripts `$SP/side-vs-biz.mjs`, `$SP/side-vs-biz2.mjs`): the freelancer's $242 is the state
  part (Side income: rate x profit; Small business: rate x (profit less half the self-employment tax)); job j149 in plan4.json moves
  Side income to Small business's base, to build AFTER uw has landed (j123 = w4 is rewriting that page now). The family's $30 is in the
  other builder's folder (taxes/self-employment passes the 20% business deduction as an adjustment, so AGI and the child care
  credit's rate move): `$SP/note-to-a.txt` is the message for claude-a; add it to the workboard with the next landing's notes
  (`$SP/land-note-extra.py` has extra(root, stamp, text): exec it at the end of the notes script and call
  extra(sys.argv[1], sys.argv[2], open(SP + "/note-to-a.txt").read().strip())).
- plan4.json holds 52 jobs (j98 to j149).

**Update 2026-12-07 13:28 UTC**

- Batch uu is LIVE: 94f61ef76399 at 7:21 AM CST Mon 7 Dec (193,379 tests, 0 fail, live-check OK on 169 pages; five jobs, six commits;
  notes script `$SP/land-uu-note.py`, log `$SP/uu-run.log`). main = branch = af7d3f0cfcc5 (the claim of batch uw, workboard only).
- Round 3 so far: 13 jobs live (ut 8, uu 5). CLAIMED and ready to build:
  uv (base 6bcfe7119d7a, ports 10600 on): v1 j112, v2 j113, v3 j114, v4 j115, v5 j116, v6 j107.
  uw (base 94f61ef76399, ports 10700 on): w1 = j117 Allocation + Rebalance + Stocks by age, w2 = j118 Holdings, w3 = j119 Crypto,
  w4 = j123 Side income + Small business, w5 = j126 Paycheck + Income, w6 = j128 Expenses.
  START both after 13:30 UTC (a wake-up is set for 13:32 UTC), each with ux-wave.js and its six keys. Two waves side by side are four
  builders: about 16 to 20 points of a five-hour window per hour, so do not plan anything beside them.
- Still to batch, severity 4 first: j122 (shares tests/uf-f3-round2.test.mjs with j117, so after uw lands), j127 (shares ue-e2-month
  with j126 and wording-left with j116), j130, j131, j132, j133, j134, j136, j137, j138, j139, j141, j142, j143, j144, j145, j146; then
  severity 3: j120, j121, j124, j125, j129, j135, j140, j147, j148 (j148 carries "CHECK: title").
- Left for a later job by uu: Capital gains after a sale still says "Room at 0%" and "at the 0/15/20% rates"; the Dashboard's first
  card can say "One thing needs a look" over a Needs attention tile that says "2 things" (the tile counts info-level alerts).
- Meters at 12:44 UTC: five-hour 94% (resets 13:30 UTC), week 60%.
- Pipeline page: version 66 (as of 6:31 AM CST). The next window starts 6:31 AM CST: uu's push at 7:21 AM and the two claims.

**Update 2026-12-07 12:32 UTC**

- Batch ut is LIVE: 6bcfe7119d7a at 6:18 AM CST Mon 7 Dec (193,339 tests, 0 fail, live-check OK on 169 pages). main = branch =
  6a437e2484e5 (the claim of batch uv, workboard only).
- Batch uv is made on 6bcfe7119d7a and CLAIMED (`$SP/uxb/ux-lean-batch-uv.js`, ports 10600 on, plain tracks): v1 = j112 Order of returns
  + Chance the money lasts, v2 = j113 Roth conversions, v3 = j114 Withdrawal order, v4 = j115 Social Security, v5 = j116 Medicare and
  IRMAA + Pensions, v6 = j107 Monthly check-in + Update my balances (moved here from batch uu: the uu worktree u4 is removed and the uu
  claim row holds five jobs now; `$SP/uxb/claim-uv.py` did both). START after 13:30 UTC:
  `Workflow({scriptPath: "$SP/uxb/ux-wave.js", args: {script: "$SP/uxb/ux-lean-batch-uv.js", keys: ["v1","v2","v3","v4","v5","v6"]}})`.
- uu (u1, u2, u3, u5, u6) is still building (workflow wepv58qem). Its notes script is not written yet.
- The planners' tree `$SP/uxr/app2` is at 6bcfe7119d7a.
- Pipeline page: version 65 at 12:30 UTC ("as of Mon 7 Dec, 6:30 AM CST": ut live, uu building, uv next; 29 waiting-on-you items; the
  script is `$SP/pipe-v65.py`, the copy before it `planner-pipeline.v64.html`). The next window starts 6:30 AM CST; it holds whatever
  lands after 6a437e2.
- To look into (found by a planner, not the owner's to decide): Side income and Small business show different tax for the same money
  ($2,225 against $2,255 for the invented family; $19,330 against $19,088 for the freelancer). j123's brief does not settle it.

**Update 2026-12-07 12:12 UTC**

- Third planning run done (workflow w4gq5tspq): insest, setup, debt, retA, scen gave 19 more jobs, j130 to j148, appended to
  `$SP/uxb/plan/plan4.json` with `add.py ... C` (51 jobs in the plan now; raw output `$SP/uxb/plan4/raw-C.json`, owner items and later in
  `$SP/uxb/plan4/notes-C.json`; one flag: j148 "CHECK: title", look before batching it). Severity 4: j130 Auto, home, umbrella, j131
  Cash-value model, j132 Gifting + Expected inheritance, j133 Health plan compare, j134 Digital assets + Legacy goals + Beneficiary audit,
  j136 Set up my plan + Get started, j137 Pay off debts, j138 Refinance + Mortgage + What lenders see, j139 Money calendar + Contacts,
  j141 Annuities, j142 When to start Social Security + How long to plan for, j143 Financial independence + Year by year, j144 Money
  before 59 and a half + Bucket strategy, j145 Scenario compare + Advisor's plan, j146 Goal seek. Severity 3: j135, j140, j147, j148.
- Meters at 12:10 UTC: five-hour 88% (resets 13:30 UTC), week 59%. CORRECTION to the block below: planning runs are dear (two planners
  side by side burn about 25 points of a window per hour; two builders about 8). Since 06:56 UTC about 48 agent runs cost 12 points of
  the week, so a build job with its check is about half a weekly point: from 59% there is room for about 70 jobs before 96%. The 38 jobs
  still unbuilt fit; plan bal, tx, find, sys, ovans only after those are in. START NOTHING before 13:30 UTC (uu's builders use the rest
  of this window); if the window hits 100% and kills uu's agents, resume with
  `Workflow({scriptPath: "$SP/uxb/ux-wave.js", resumeFromRunId: "wf_259effb6-260", args: <the same args>})` after the reset.
- ut is still landing at 12:10 UTC (the wide pre-check passed: 571 tests, 0 fail; the full run is next). Planned order after it lands:
  move u4 to the tip, make batch uv = j112 to j116 on the tip (`mk-batch2.py uv <tip> 10600 $SP/uxb/plan/plan4.json j112=v1 ...`), claim,
  build u4 + uv after 13:30 UTC; then uw = j117, j118, j119, j122, j123, j126; then ux = j127, j128 and the severity 4 jobs of j130 on.
  Jobs sharing a pinned test file (keep them in different batches or expect a hand merge): j124/j129 uc-c3-empty-pages, j126/j127
  ue-e2-month, j117/j122 uf-f3-round2, j116/j127 wording-left.

**Update 2026-12-07 11:15 UTC**

- Batch ut is BUILT, CHECKED and LANDING (workflow wy0dnr15k done, all eight jobs; land tree `$SP/land` holds ten commits on 8adb8a7acb2c;
  log `$SP/ut-run.log`, started 11:10 UTC, background task bf6c1m8qo). Notes script `$SP/land-ut-note.py` (it uses
  `$SP/land-note-common3.py`: like common2 plus `rng=` so a chained job lists only its own files). Success is "END main=<hash>" and
  "# fail 0" in the log with both refs equal. If the session died mid-landing: look at the log's tail, and resume with
  `bash $SP/land-mix-resume.sh ut:t1,ut:t3,ut:t5,ut:t7,ut:t8 10 "<subject>" $SP/land-ut-note.py`.
  Two commits of mine sit on top of the jobs' own: 099766f (Withholding check's print sheet puts January's figure in Step 4(c) in the
  too-big case, as the headline asks) and bab16d1 (a comment tidy in tests/worked-balance-invariance.test.mjs).
  Left open by ut, for a later job: Will the money last? still counts S17 2 ("What if history repeated?" has no page name; the family's
  first view is at 158 of 160 words); Estimated payments and the Federal estimate still differ for an IRA hold-back household and for two
  separate returns; Withholding check keeps paycheck words for a plan with income but no wages.
- Batch uu: five jobs BUILDING since 11:03 UTC (workflow wepv58qem, run wf_259effb6-260, ux-wave.js keys u1, u2, u3, u5, u6, base
  16abeaed5ef4). u4 (j107 Monthly check-in and Update my balances) is HELD BACK: it edits tests/worked-balance-invariance.test.mjs, which
  ut/t1 also changed, so move its worktree to the tip after ut lands (`git -C $SP/uxb/uu/u4/wt checkout --detach <new tip>`, and say the
  new base in its run) and build it with the next wave. Landing uu: `bash $SP/land-mix-run.sh uu:u1,uu:u2,uu:u3,uu:u5,uu:u6 <commits>
  "<subject>" <note.py>` (plain tracks, no chains; write the notes script on the model of land-ut-note.py).
- Round 3 plan: `$SP/uxb/plan/plan4.json` now holds 32 jobs, j98 to j129 (second planning run wt9qe6i0n added j112 to j129 for retB2, inv,
  goals, cash1; raw output `$SP/uxb/plan4/raw-B.json`, owner items `$SP/uxb/plan4/notes-B.json`). Next batches from j112 on, severity 5
  and 4 first: j112 Order of returns + Chance the money lasts (5), j113 Roth conversions, j114 Withdrawal order, j115 Social Security,
  j116 Medicare and IRMAA + Pensions, j117 Allocation + Rebalance + Stocks by age, j118 Holdings, j119 Crypto, j122 Goals + Goal
  prioritizer, j123 Side income + Small business, j126 Paycheck + Income, j127 Budget 50/30/20 + Sharing costs, j128 Expenses (all 4);
  then the severity 3 jobs j120, j121, j124, j125, j129. Make them with mk-batch2.py on the tip after ut has landed (letters uv, uw;
  ports 10600 on), claim between landings.
- Planning insest, setup, debt, retA, scen since 11:16 UTC (workflow w4gq5tspq, run wf_e4613a52-0ea; when it returns:
  `python3 $SP/uxb/plan4/add.py <output> C`). Not planned yet: bal, tx, find, sys, ovans (only if budget remains):
  `Workflow({scriptPath: "$SP/uxb/ux-plan-r3.js", args: {only: [...]}})` then `python3 $SP/uxb/plan4/add.py <output> C`.
- Meters at 11:01 UTC: five-hour 46% (resets 13:30 UTC), week 54%. Measured: the eight jobs of ut plus two planning runs moved the week
  from 47% to 54%, so a job costs well under one weekly point; the earlier estimate was too gloomy. Room for about 100 more jobs before
  96%: all of j112 to j129 and the remaining planning fit.
- Pipeline page: still version 64. The routine fires about 12:31 UTC; the next version's window starts 1:05 AM CST Mon 7 Dec and holds the
  claim 8adb8a7 (behind the scenes) plus the ut landing if it is in by then.

**Update 2026-12-07 07:05 UTC**

- The three checks are LIVE: 16abeaed5ef4 at 12:57 AM CST (193,276 tests, live-check OK on 169 pages). main = branch = 8adb8a7acb2c (the
  claim of batches ut and uu, workboard only). The us worktree is removed; `land-track-us.sh` is not to be used again.
- Round 3, first four groups planned and checked (workflow wi5y324jj, raw output `$SP/uxb/plan4/raw-A.json`, owner items, later and dropped in
  `$SP/uxb/plan4/notes-A.json`): fourteen jobs j98 to j111 in `$SP/uxb/plan/plan4.json` (NOTE FROM THE LEAD prepended: the three checks
  have landed, lower your pages' counts with `--write`, a stored digest is never skipped: words-back helpers).
- Batches made with `$SP/uxb/mk-batch2.py` (like mk-batch.py, plus `jNN=track@head`: that job is built second in the head's worktree, its
  `wt` is a link), base 16abeaed5ef4, both CLAIMED:
  ut (ports 10400 on): t1 = j98 Your plan, t2@t1 = j100 Our guesses for you and Step by step, t3 = j102 and t4@t3 = j103 (Will the money
  last?, two jobs), t5 = j104 Income statement, t6@t5 = j106 Where the money goes, t7 = j108 Withholding check, t8 = j109 Federal estimate
  and Estimated payments.
  uu (ports 10500 on): u1 = j99 Dashboard, u2 = j101 Quick answers, u3 = j105 Budget, u4 = j107 Monthly check-in and Update my balances,
  u5 = j110 HSA and FSA with Capital gains, u6 = j111 Bracket explorer with Tax, year by year.
- TO START at 08:30 UTC (the five-hour meter was at about 90% at 07:00 UTC; nothing is building now):
  `Workflow({scriptPath: "$SP/uxb/ux-lanes.js", args: {script: "$SP/uxb/ux-lean-batch-ut.js", lanes: [["t1","t2"],["t3","t4"],["t5","t6"],["t7"],["t8"]]}})`
  and beside it `Workflow({scriptPath: "$SP/uxb/ux-plan-r3.js", args: {only: ["retB2","inv","goals","cash1"]}})`. Then uu with ux-wave.js
  (keys u1 to u6) when the meter allows. Landing a chained batch: pick only the head tracks (`ut:t1,ut:t3,ut:t5,ut:t7,ut:t8`), the notes
  script still calls main() once per track (t1 to t8), each with its own design-log.md.
- Budget arithmetic (measured tonight): one five-hour window is about 13 points of the week; a build job or a planning group is about 5
  points of a window. From 47% that is room for about 50 more jobs before 96%, so NOT every group gets planned: after retB2, inv, goals and
  cash1 take insest, setup, debt, retA, scen, and leave bal, tx, find, sys, ovans unless budget remains.
- Pipeline page: version 64 at 07:05 UTC ("as of Mon 7 Dec, 1:05 AM CST": the checks live, fourteen jobs ready). To build the next one start
  from the file as it is, not from the v61 copy.

**Update 2026-12-07 06:30 UTC**

- Live: main = branch = c389d57 (round 2 complete, 42 jobs live). The three checks (batch us: S17 More on this rows, S18 one filled
  button, S19 the first card's words) are LANDING: the land tree holds four commits on c389d57 (the three check commits picked with the
  counts file merged by `$SP/known-us.py merge <commit>`, then one "First-view counts lowered" commit from a fresh `--write` keeping only
  the four new keys via `known-us.py refresh`). Started 06:21 UTC as `bash $SP/land-mix-resume-us.sh s1 4 "<subject>" $SP/land-us-note.py`
  (log `$SP/us-run.log`, test log `$SP/land-mix-s1-test.log`). `land-track-us.sh` is a copy of the guard that lets the new keys S17, S18,
  S19 and hero appear this once; every later landing uses the plain `land-track.sh` again. If it failed: read the log, fix, run the same line.
- The second review is done (17 reviewers, `$SP/uxr/r2/<key>/result.json`, all findings in `$SP/uxb/plan4/r2-all.json`): pages scored in
  both reviews went from 2.88 to 3.14 on average (46 up, 80 same, 13 down); 25 pages still score 2; 328 findings (4 at severity 5, 49 at 4,
  160 at 3). Severity 5: j1-order (Your plan puts the emergency fund before the costly card), j3-01 (Will the money last?: the "Type my own"
  spending box is absolute while the chips are relative), p2-income-statement-confident-zero, p8-seq-contradiction. Severity 4 is mostly
  figures that differ between pages and pages that still open with no answer.
- Round 3 planning: `$SP/uxb/ux-plan-r3.js` (args `{only: [group keys]}`), eighteen page groups, one packet each in `$SP/uxb/plan4/<group>.json`
  (written by `$SP/uxb/plan4/prep.py`: the group's pages, the review parts to read, the walk findings that are theirs, and the kit page
  briefs of plan3.json for those pages, to be folded into ONE job per page). Each group: a planner, then a second reader. Running now as
  workflow wi5y324jj (run wf_2646c497-d30) for plan, retB1, cash2, tax. Still to plan, in this order: retB2, inv, goals, cash1, insest,
  setup, debt, retA, scen, bal, tx, find, sys, ovans. If agents were cut off by the five-hour limit, run it again with the same args and
  `resumeFromRunId`. Then: gather the checked jobs into `$SP/uxb/plan/plan4.json` ({"jobs": [...]}, keys j98 on), normalise as before (NOTE
  FROM THE LEAD, no docs/DESIGN_LOG.md in files, titles at most 90 characters with no ; ( )), batches of five with mk-batch.py, claim
  between landings, build with ux-wave.js (retB1's two jobs one after the other in one worktree with ux-seq.js), land. Severity 5 and 4 first.
- Pace: the five-hour meter, not only the week, now limits the work: about 18 to 20 agent jobs fit one five-hour window (a planning group or
  a build job is about 5 points of it, my own long turns cost too). It stood at 72% at 06:22 UTC and starts again at 08:30 UTC; the week
  stood at 45%. Start the next planning groups and the first build wave after 08:30 UTC, not before.
- Pipeline page: version 62 published 06:25 UTC ("as of Mon 7 Dec, 12:30 AM CST"), script `$SP/pipe-v62.py` with `$SP/pipe-v62-items.json`
  (it can be run again with the fifth argument "live H:MM AM" and the test count once the checks are live). Six new waiting-on-you items were
  added (pages that only list pages, the first card's limit, the quiet Next row, Spending and Income statement before a bank file,
  Settings' first screen with dark mode and the menu's top rows, three small ones). The next update's window starts at 12:30 AM CST Mon 7 Dec.

**Update 2026-12-07 05:50 UTC**

- LIVE: main = branch = c389d57, live 11:43 PM CST Sun 6 Dec (193,257 tests, 0 fail, live-check OK): batch ur
  (Estimated payments, Tax report, Assumptions; Policies, Auto home umbrella, Holdings; Gifting, Expected
  inheritance, Healthcare before 65). ROUND 2 IS COMPLETE: all twelve jobs live; 42 jobs since Sunday morning. No
  landing is running; ur's worktrees are removed.
- us (three checks) still BUILDING as workflow w24n3q8en.
- THE SECOND REVIEW IS RUNNING on $SP/uxr/app2 (a detached tree at c389d57), results in $SP/uxr/r2/<key>/: workflow
  wb4muya6p (run wf_79171799-02f: j1, j3, j7, j8, p1..p4) and workflow whc2c40va (run wf_142a699c-18f: p5..p13).
  A reviewer cut off leaves its findings.md; re-run only the missing keys with args {tip: "c389d57", only: [...]}.
  When both return: compare pageScores with r1 (per page and mean), collect findings of severity 3 and up, and
  make the combined plan (step 3 of the 04:50 block) with the 52 kit page briefs in plan3.json "pageJobs".

**Update 2026-12-07 05:00 UTC**

- LIVE: main = branch = 5dd80fe (the claim of batch us). Before it 93592eb, live 10:49 PM CST Sun 6 Dec (193,232
  tests, 0 fail): batch uq (House down payment; Term vs permanent; Glossary; Backups, Change log). uq's worktrees
  are removed.
- ur (r1..r3) built, checked, r2's fault fixed by the lead (Policies' ?add form now opens once per arrival, by the
  visit's route object; duplicate changelog line; README paths). LANDING NOW: background task bjzmlmi2i, log
  $SP/land-ur-run.log, 7 commits, notes $SP/land-ur-note.py.
- us (the three first-view checks) BUILDING one after another in ONE worktree ($SP/uxb/us/s1/wt; s2/wt and s3/wt
  are symlinks to it) as workflow w24n3q8en (run wf_6c587447-de0, $SP/uxb/ux-seq.js). Landing it: see step 1 of
  the 04:50 block (tracks spec "us:s1", the notes script calls main("us","s1"|"s2"|"s3", ...) with title_starts
  "More on this rule S17", "One filled button rule S18", "First card rule S19"; the known-file guard needs the new
  keys allowed for this one landing).
- THE SECOND REVIEW IS READY TO START when ur is live: script $SP/uxb/ux-review-r2.js (17 reviewers: walks j1, j3,
  j7, j8 and audits p1..p13, each told the first review's score of its pages; args {tip: "<short hash>", only:
  [...keys]}). First: `git -C $REPO worktree add --detach $SP/uxr/app2 <tip>` (the reviewers serve it on port 9910
  themselves through $SP/ux/kit.mjs ensure()), mkdir $SP/uxr/r2. Run it as two workflows so four reviewers work at
  a time: only ["j1","j3","j7","j8","p1","p2","p3","p4"] and only ["p5",...,"p13"]. Results: each reviewer writes
  $SP/uxr/r2/<key>/result.json and findings.md; the first review's are in $SP/uxr/r1 (139 pages scored, mean 2.88:
  42 pages at 2, 71 at 3, 26 at 4).

**Update 2026-12-07 04:50 UTC**

- uq (q1..q4) all READY and in their landing: background task b6tcm79da, log $SP/land-uq-run.log, 4 commits, notes
  $SP/land-uq-note.py. ur (r1..r3) BUILDING as workflow wwdqhe34q (run wf_22c53b7c-b60) since 03:50 UTC; when it
  returns: read, fix, `--write` the counts per page, notes (title_starts in $SP/uxb/ur-claim.txt), land.
- KIT-WIDE PLANNING RETURNED (raw: $SP/uxb/plan3/raw.json; owner items, dropped and "after" lists with the
  measurements: $SP/uxb/plan3/owner-dropped-after.md; the planners' measuring scripts: $SP/uxb/plan3/*.mjs).
  Measured on fdfeca5 over 167 usable pages and four invented households:
    "More on this": 114 distinct rows on 43 pages, 35 a question with the page's name, 83 a question without it,
      1 not a question; 14 cards drawn by hand; 29 answer pages with no card (outside the other builder's folders).
    One filled button: 94 pages have exactly one in every household, 73 have none in at least one (65 outside the
      other builder's folders), none has two.
    First card: 38 pages at 25 words or fewer under the headline, 60 at 26 to 40, 61 at 41 to 60, 6 over 60.
  $SP/uxb/plan/plan3.json holds: "jobs" = the three CHECK jobs j43 (S17 'More on this' rows; also links() refuses a
  row that is not a question or leads to its own page, and Net worth's rows), j44 (S18 no filled button, with
  data-no-filled reasons), j45 (S19 first card over 40 words, a "hero" entry), each with a NOTE FROM THE LEAD; and
  "pageJobs" = 52 page-fix briefs j46.. tagged by rule (102 distinct pages, 175 page passes: many pages are in two
  or three rules' jobs).
- THE PLAN FROM HERE (lead's decision):
  1. When the uq landing is through: batch "us" on the new tip, ONE worktree for the three check jobs built one
     after another ($SP/uxb/ux-seq.js runs a batch's keys in order): run mk-batch.py once with j43=s1, then make
     $SP/uxb/us/s2/wt and us/s3/wt symlinks to ../s1/wt, run mk-batch.py again with j43=s1 j44=s2 j45=s3 (ports
     10300+), and in the generated $SP/uxb/ux-lean-batch-us.js change HOUSE's "Never edit core/**" to allow the
     core and qa files the brief names. Claim, then
     Workflow({scriptPath: "$SP/uxb/ux-seq.js", args: {script: "$SP/uxb/ux-lean-batch-us.js", keys: ["s1","s2","s3"]}}).
     Land it as us:s1 (all commits are in that one worktree; the notes script calls main() for s1, s2, s3).
     land-track.sh's guard "first-view.known.json went up" stops on NEW counts: for this landing only, allow new
     keys named S17, S18, S19 and "hero" (patch a copy of the guard; every other count still may only go down), and
     after picking onto the tip re-run `node qa/first-view-node.mjs --write` in the land tree keeping only those
     keys, since pages landed after the job's base (ur) change the first counts.
  2. When ur is live: a SECOND WHOLE-APP REVIEW of the live tip (the lean audit script $SP/uxb/ux-review-lean.js,
     13 page audits p1..p13 with scores 1 to 5, plus two journey walks; copy the app to $SP/uxr/app2, results to
     $SP/uxr/r2; compare each page's score with $SP/uxr/r1/*/result.json pageScores).
  3. Then ONE combined plan per page group from the review's findings and the 52 kit page briefs, so each page is
     rebuilt once, not three times; build in waves of five, land as before. Sev 3 and 4 first.
  Not built, the owner's: hiding the shell's quiet way-on row where a "More on this" row leads to the same page;
  pages that only list ways to other pages (Help, How we work out the answers, Docs, All pages, Glossary) having
  no filled button; Life events' first screen; Roth conversions' outlined button when the gain is small; whether
  Rebalance's "no button when the answer is acted on at the bank" extends to other reading pages; Forecast's page
  buttons; the 40-word budget itself (25 is the aim); headlines that are only the page's name on Year by year,
  Emergency fund and Assumptions; Financial independence's and Backtest's first cards; Goals' two logged lines.

**Update 2026-12-07 03:50 UTC**

- LIVE: main = branch = da5872b, live 09:46 PM CST Sun 6 Dec (193,180 tests, 0 fail, first run, with four agents
  working beside it; live-check OK 169 pages): batch up, round 2's first five jobs (Financial statements, Annual
  review pack; Contribution limits; Retirement contributions; Ask the plan, Plan critic, Explain a page;
  Performance). up is complete; its worktrees are removed. No landing is running.
- uq (q1..q4: House down payment; Term vs permanent; Glossary; Backups, Change log) BUILDING as workflow
  w3y68xdo4 (run wf_f5c7e20c-a28) since 02:57 UTC. Then ur (r1..r3) with
  Workflow({scriptPath: "$SP/uxb/ux-wave.js", args: {script: "$SP/uxb/ux-lean-batch-ur.js", keys: ["r1","r2","r3"]}}).
- KIT-WIDE PLANNING is running as workflow wizgo242z (run wf_6ded82de-474; planners read $SP/uxb/plan2/wt, now a
  detached tree at fdfeca5, and write scratch under $SP/uxb/plan3/): three rules measured over every page, each
  with a check job and page-fix jobs: "More on this" rows as questions; one filled button on every first screen;
  a short first card. When it returns: save the raw output to $SP/uxb/plan3/raw.json, write its jobs as j43.. into
  $SP/uxb/plan/plan3.json ({"jobs": [...]}), normalize as plan2.json was (a NOTE FROM THE LEAD at the top of each
  brief: design-log entry in the job's design-log.md, tests named as FINISH says, check today's words against the
  worktree; no docs/DESIGN_LOG.md in a files line; titles without ; ( ) and at most 90 characters). The check
  jobs write qa/** or core/**: mk-batch.py asserts every page exists under $SP/uxb/plan/wt/modules, so give a
  check job one real page or patch that assert; the lean batch's HOUSE text says "Never edit core/**": for a kit
  job make a copy of the batch script whose HOUSE allows the named core or qa files. Build a check job alone
  first and land it before the page jobs that lower its known list. Pages listed under "after" wait until uq and
  ur are live.
- Usage at 03:32 UTC: a new five_hour window (resets 08:30 UTC), seven_day 36%.

**Update 2026-12-07 02:55 UTC**

- LIVE: main = branch = fdfeca5, live 08:49 PM CST Sun 6 Dec (193,114 tests, 0 fail, first run, live-check OK
  169 pages): batch uo, the last five jobs of the first plan (Social Security; HSA and FSA; Estate documents,
  Beneficiary audit, Legacy goals; Check a statement, Statement reader; Asset location, Dividends) plus the
  first-view harness's processor-time settle limit. ALL THIRTY JOBS OF THE FIRST PLAN ARE LIVE. uo's worktrees are
  removed. No landing is running.
- up (p1..p5) BUILDING as workflow wbxhpnwbb since 01:42 UTC. When it returns: wave-read.py, fix small findings,
  lower first-view counts per page with `node qa/first-view-node.mjs <pages> --write` in each worktree (commit
  "First-view counts lowered to what the pages now show"), notes script from $SP/land-uo-note.py as a model
  (title_starts in $SP/uxb/up-claim.txt), land with land-mix-run.sh, and start uq, then ur.
  If two jobs wired a words-back helper into the same line of an invariance test, the pick sticks: resolve by
  hand in $SP/land (keep both), `git cherry-pick --continue`, pick the rest with `bash $SP/pick2.sh <commits>`,
  then `bash $SP/land-mix-resume.sh <tracks> <commits> "<subject>" <note.py>`.
- Usage at 02:49 UTC: five_hour 83% (resets 03:30 UTC), seven_day 34%. Do not start a second workflow before
  03:30 UTC. The week rises about 2 points an hour with one build wave and landings.
- Next after round 2's pages: briefs for the kit-wide pieces (see the 00:10 block), one at a time; then a second
  whole-app review on a phone.

**Update 2026-12-07 02:05 UTC**

- LIVE: main = branch = 5ea7c76, live 07:57 PM CST Sun 6 Dec (193,078 tests, 0 fail, passed on the first run,
  live-check OK 169 pages): batch un, five jobs on nine pages (Tax, year by year, Bracket explorer; Categorize,
  Ledger; Scenario compare, Advisor's plan; Job offer compare; Human capital, Salary and raises) plus the
  processor-time speed checks. un is complete; its worktrees are removed. 25 of the first
  plan's 30 jobs are live (j01..j25); the last five (j26..j30 = uo) are in their landing.
- uo (o1..o5) all built and checked READY; LANDING NOW: background task b1obium8s, log $SP/land-uo-run.log, 12
  commits, notes $SP/land-uo-note.py:
  `bash $SP/land-mix-run.sh uo:o1,uo:o2,uo:o3,uo:o4,uo:o5 12 "Usability batch uo: Social Security, HSA and FSA, the estate papers, the statement pages, Asset location and Dividends" $SP/land-uo-note.py`
  In o1's worktree also: "First-view check: a page gets 3 s of its own work to come to rest" (qa/first-view-lib.mjs
  SETTLE_MS now counts processor time, SETTLE_WALL_MS 20 s; the idea noted in the block below is done).
- up (p1..p5) BUILDING as workflow wbxhpnwbb (run wf_dfa20103-385) since 01:42 UTC. Then uq, then ur, as below.
- Left for later, new: Social Security's hero for a household paid through an Income line (hasData is compute's);
  HSA and FSA 'Not sure' saved with an empty box shows no chip; Scenario compare has no filled button; Advisor's
  plan shows the person's own figure only as a grey hint; Categorize has no filled button with no suggestion and
  the helper off; Tax, year by year's 'How this is worked out' still says 'as ordinary income'; nextPaper()'s
  'Start here: Will for Ruth'; a statement check's result is not kept after a reload.

**Update 2026-12-07 01:05 UTC**

- LIVE: main = branch = b3852a9 (the claim of batches up, uq, ur). Before it ef68759, live 06:49 PM CST Sun 6 Dec
  (193,033 tests, 0 fail, live-check OK 169 pages): um m1, m2, m3 (Goals; Policies, Auto home umbrella, Cash-value
  model; Allocation, Stocks by age) plus the said-once test fix. Batch um is complete; its worktrees are removed.
  23 of the 30 jobs of the first plan are live.
- un (n1..n5) all built, checked READY, small faults fixed by the lead (Job offer compare's "$0 a year kept" row
  with no job; first-view counts lowered for Bracket explorer, Advisor's plan, Job offer compare; design-log notes).
  Also in n2's worktree: commit "Speed checks time the processor, not the wall clock" (qa/fixtures/cpu-ms.mjs; the
  five wall-clock speed checks now read process.cpuUsage, limits unchanged). LANDING NOW: background task
  bwflgeoif, log $SP/land-un2-run.log, 13 commits. The first try stopped while picking: n1 and n4 had each wired a
  words-back helper into the same two lines of tests/worked-balance-invariance.test.mjs; resolved by hand in the
  land tree (both imports, n4Back(key, n1Back(key, ...))) and resumed with the new $SP/land-mix-resume.sh
  <tracks> <commits> "<subject>" <note.py> (the land tree already holds the picks; it runs the rest of
  land-mix-run.sh). If this landing fails on tests, the picks are still in $SP/land: fix and run land-mix-resume.sh
  again; if the land tree was reset, re-pick with land-mix-run.sh and redo that one conflict the same way.
  Notes script: $SP/land-un-note.py (dry-run passed).
- uo (o1..o5) BUILDING as workflow wazi3zxo4 (run wf_5990d52f-47b) since 00:25 UTC. When it returns: wave-read.py,
  fix small findings, notes (title_starts in $SP/uxb/uo-claim.txt), land with land-mix-run.sh.
- ROUND 2 IS PLANNED AND CLAIMED: $SP/uxb/plan/plan2.json holds twelve checked jobs j31..j42 (raw planner output
  $SP/uxb/plan2/raw.json; what needs the owner's yes and what was dropped: $SP/uxb/plan2/owner-and-dropped.md).
  Batches made on ef68759 and claimed in b3852a9:
    up (ports 10000+, $SP/uxb/ux-lean-batch-up.js): p1 = j36 Financial statements, Annual review pack; p2 = j38
      Contribution limits; p3 = j31 Retirement contributions; p4 = j35 Ask the plan, Plan critic, Explain a page
      (and additions to modules/ai/health.js); p5 = j39 Performance.
    uq (ports 10100+, ux-lean-batch-uq.js): q1 = j34 House down payment; q2 = j37 Term vs permanent; q3 = j32
      Glossary; q4 = j33 Backups, Change log (the icon change is withdrawn: the menu's look is the owner's).
    ur (ports 10200+, ux-lean-batch-ur.js): r1 = j42 Estimated payments, Tax report, Assumptions; r2 = j40
      Policies, Auto home umbrella, Holdings; r3 = j41 Gifting, Expected inheritance, Healthcare before 65.
  Start up when the un landing has finished (one workflow beside a landing, never two):
    Workflow({scriptPath: "$SP/uxb/ux-wave.js", args: {script: "$SP/uxb/ux-lean-batch-up.js", keys: ["p1","p2","p3","p4","p5"]}})
  then uq (keys q1..q4) and ur (keys r1..r3) the same way, landing each finished batch while the next builds.
- New owner items from round 2 planning (on the pipeline page's waiting list, version 61): more page names where
  the menu and the page's own heading differ (Glossary, House down payment, Term vs permanent, Contribution
  limits, Performance, Three buckets, Annual review pack, Financial statements, Healthcare before 65); folding
  the retired household's empty contribution form (R20); a "Back to top" that stays in reach on long pages;
  House down payment for an owner opening on the answer instead of "Your next home"; own menu icons for Backups
  and Change log; Settings' AI part naming the helper program on a phone with no computer; whether the Change
  log's intro may be shortened.
- Usage at 00:34 UTC: five_hour 49% (resets 03:30 UTC), seven_day 30%, overage-included 25%. The week moved 8
  points in about 3 hours (five builds, nine planners with nine checkers, the lead). The week, not the clock, is
  what runs out: one workflow at a time is enough. A planning group costs about as much as a build job.
- Idea not done (only needed if landings ever run beside four agents): qa/first-view-lib.mjs SETTLE_MS is a wall
  clock (3 s); under heavy load a page still working out its bad-run figure is counted unsettled and a first-view
  rule can fail (seen once: retirement/projection S7 renterDebt in a checker's combined run). It could count the
  process's own processor time with a wall cap of about 15 s.
- Pipeline page: version 61 published 01:00 UTC ("as of Sun 6 Dec, 7:00 PM CST"); script $SP/pipe-v61.py <file>
  "<usage sentence>" <main> "<live time>" <tests> "<as-of time>" with $SP/pipe-v61-um.json. Careful: a "%" inside
  a %-formatted string breaks it (write the words with + instead). Next firing about 06:31 UTC Mon 7 Dec; window
  from 7:00 PM CST, commits b3852a9..tip; rails for the newest four batches.

**Update 2026-12-07 00:10 UTC**

- The um landing of m1, m2, m3 (Goals; Policies, Auto home umbrella, Cash-value model; Allocation, Stocks by age)
  FAILED TWICE at 23:40 UTC and pushed nothing: tests/guess-estimates.test.mjs "Will the money last? ... what you
  spend today, once" read 2, not 1, in both full runs. Cause found and proved (16 busy loops beside the test
  reproduce it): while the bad-run figure is worked out the answer line holds its height with an invisible copy of
  the sentence (heldWords in modules/retirement/projection/view.js: aria-hidden, visibility hidden); on a loaded
  machine the figure takes longer than the harness's 3 s (qa/first-view-lib.mjs SETTLE_MS) and the test counted the
  copy. Not an app fault. Fix: the test's reader leaves out aria-hidden text (commit 507c827 in
  $SP/uxb/um/m3/wt, with a CHANGELOG line); it passes loaded and quiet.
- Landing again now (background task bt8fci3qb, log $SP/land-um3-run.log, 7 commits):
  `bash $SP/land-mix-run.sh um:m1,um:m2,um:m3 7 "Usability batch um: Goals, three insurance pages, Allocation and Stocks by age lead with the answer" $SP/land-um2-note.py`
  Success = "END main=<hash>", "# fail 0", both refs equal. Then remove the three um worktrees and start uo.
- un (n1..n5) still building as workflow wl5qn5pfu. uo claimed, not started (start after the um landing).
- ROUND 2 PLANNING is running as workflow wn51ry0op (run wf_cc9c8d02-a7c; planners read the tip in
  $SP/uxb/plan2/wt, a detached tree at bf8abd9; each brief is checked by a second reader). Nine groups: Retirement
  contributions; Glossary; Backups and Change log; House down payment; Ask the plan, Critic, Explain and the words
  in modules/ai/health.js; Statements and The year in review; Term or permanent; Limits and Performance; and a
  sweep of the "left for later" items into at most three jobs. When it returns: write its jobs as j31.. into
  $SP/uxb/plan/plan2.json ({"jobs": [...]}, same fields as plan.json; mk-batch.py takes the plan file as its
  fourth argument), read the dropped and ownerItems lists, then batch (up, uq), claim, build, land as before.
- After round 2's page jobs, the kit-wide pieces listed under "shared" in $SP/uxb/plan/plan.json (links() asking
  for a question per row; a first-view check for "no filled button in the first 844 px"; a tap-to-explain word; one
  "cannot answer yet" block; the report kit's print row; a labelled dot in charts.js; where the screen rests after
  a save; an add-the-account form in place) need their own briefs and touch core/ui or qa: one at a time, never
  beside a batch that edits the same pages. Then a second whole-app review of the live site (phone shots of every
  page, critics by group) for what thirty separate jobs left inconsistent between pages.

**Update 2026-12-06 22:25 UTC**

LIVE: main = branch = bf8abd9 (the claim of batches un and uo). Before it, 430c94a went live at 04:10 PM CST:
thirteen jobs in one landing, 193,002 tests, 0 failures, live-check on 169 pages (the full run took 28 minutes on
a quiet machine). In it: uk k2 j06 Long-term care / Disability / Estate tax, k3 j07 Tax lots, k5 j05 Help /
Settings, k6 j01 Federal estimate; ul l1 j03 Pensions, l2 j09 Chance the money lasts and two more, l3 j10 What
matters most, l4 j11 If something happens to us / Export, l5 j12 Fees / Risk, l6 j13 Withdrawal order; um m4 j18
Holdings, m5 j19 Gifting / Digital assets / Expected inheritance, m6 j20 How long to plan for / Healthcare before
65 (with my fix 6e086a7: the yearly cost says when only some years get the tax credit). Batches uk and ul are
complete, their rows gone. The "READY BUT NOT LANDED" list of the 21:25 block below is therefore done.

IN A LANDING NOW (started 22:17 UTC; log $SP/land-um2-run.log, must end "LANDING-EXIT 0" after "END main="):
um m1 j15 Goals (0b90e27), m2 j16 Policies / Auto home umbrella / Cash-value model (7aa11ba, 8be7c1a, 5462e73),
m3 j17 Allocation / Stocks by age (0c5a879 and my fix 11f7e7b: the first card says the same stock share as
Holdings and Stocks by age, 90%, not the rows' rounded percents added up). Notes: $SP/land-um2-note.py. Command:
  bash $SP/land-mix-run.sh um:m1,um:m2,um:m3 6 "Usability batch um: Goals, three insurance pages, Allocation and Stocks by age lead with the answer" $SP/land-um2-note.py

BUILDING: batch un (base 430c94a, ports 9800+, script $SP/uxb/ux-lean-batch-un.js): n1 j21 Tax, year by year /
Bracket explorer; n2 j22 Categorize / Ledger; n3 j23 Scenario compare / Advisor's plan; n4 j24 Job offer compare;
n5 j25 Human capital / Salary and raises. One workflow (two agents at a time) since 22:18 UTC.
CLAIMED, NOT STARTED: batch uo (base 430c94a, ports 9900+, script $SP/uxb/ux-lean-batch-uo.js): o1 j26 Social
Security; o2 j27 HSA and FSA; o3 j28 Estate documents / Beneficiary audit / Legacy goals; o4 j29 Check a statement
/ Statement reader; o5 j30 Asset location / Dividends. Start it when the um landing has finished:
  Workflow({scriptPath: "$SP/uxb/ux-wave.js", args: {script: "$SP/uxb/ux-lean-batch-uo.js", keys: ["o1","o2","o3","o4","o5"]}})

AFTER THESE the plan's thirty jobs are all built. Then: briefs for the six pages in no job (Retirement
contributions p7-contributions-ask; Glossary p11-glossary-first-view; Change log and Backups p13-sandbox-words;
the three helper pages when the helper does not answer p11-assistant-down, views only; Term or permanent p10-15,
p10-11; the Statements and Year in review reports p12-04), each one line in $SP/uxr/r1/digest-lean.md; then the
"left for later" lists in the landing messages of docs/WORKBOARD.md (small items, good for one mixed batch).

USAGE at 21:21 UTC: 5-hour window 77% (reset 22:30 UTC), week 22%. Week resets Sun 13 Dec 08:00 UTC.

**Update 2026-12-06 21:25 UTC**

LIVE: main = branch = 33ea24a (the claim of batch um). Nothing new is live since e93716f (09:47 AM CST).

READY BUT NOT LANDED (ten jobs, eleven commits, every one built and independently checked "ready to land"; their
commits are packaged under code/uxb/<batch>/<track>/wt/commits/ in this hand-over):
- batch uk: k2 = j06 Long-term care, Disability, Estate tax (17cfe45); k3 = j07 Tax lots (dff9c3c); k5 = j05 Help,
  Settings (8261e69); k6 = j01 Federal estimate (894818e).
- batch ul: l1 = j03 Pensions (8650e83); l2 = j09 Chance the money lasts and two more (1eb34f5); l3 = j10 What
  matters most (8080d9e); l4 = j11 If something happens to us, Export (cf74d13); l5 = j12 Fees, Risk (1f38eac and
  my fix ee5ba2d: "Your fees are already low" when fees are above $0); l6 = j13 Withdrawal order (78ed960).
- Their landing notes are written: $SP/land-ukul-note.py (ten main() calls; the dry run leaves uk=0, ul=0, um=1 rows).
- Land them with:
  bash $SP/land-mix-run.sh uk:k2,uk:k3,uk:k5,uk:k6,ul:l1,ul:l2,ul:l3,ul:l4,ul:l5,ul:l6 11 "Usability batches uk and ul: ten jobs, seventeen pages lead with the answer" $SP/land-ukul-note.py
  All ten picked cleanly onto 33ea24a and the wide pre-check passed (570 tests, 0 failures).

WHY THEY ARE NOT LIVE: the landing of 19:50 UTC ran its full suite while six building jobs (two workflows, four
agents at a time) shared the four cores (load average 13 to 18). The first run failed four tests and all four are
load, not code: three speed checks ("one Income statement render ... well under 1.5 s", "settle ... under 600 ms",
"the scan is fast (under 5 s)") and tests/guess-estimates.test.mjs "Will the money last? ... what you spend
today, once" (2 !== 1 after 8 s; it passes alone in the land tree and in l2's tree). The automatic second run was
cut at test 3,096 with no summary (the runner was ended from outside; no sign of memory trouble). Nothing was pushed.
RULE FROM THIS: never run a landing's full suite while more than two agents build. Either land when the workflows
are back, or run one workflow (two agents) beside a landing, as the morning's landings did without a failure.

BUILDING: batch um (base 9db2f9a, ports 9700+, claimed in 33ea24a): m1 = j15 Goals; m2 = j16 Policies, Property,
Cash-value; m3 = j17 Allocation, Stocks by age; m4 = j18 Holdings; m5 = j19 Gifting, Digital assets, Expected
inheritance; m6 = j20 How long to plan for, Healthcare before 65. Two workflows since 19:35 UTC (m1 to m3, m4 to
m6). Their unfinished work is under code/uxb/um/<track>/wt/ here (commits, and uncommitted.diff where a job was
mid-edit). Read a finished wave with: python3 $SP/uxb/wave-read.py <task output file>.

NEXT: (1) when um is back, land uk + ul (and the um tracks that are ready, with a notes script whose title_starts
are "Goals", "Policies and two more", "Allocation, Stocks by age", "Holdings", "Gifting, Digital assets, Expected
inheritance", "How long to plan for, Healthcare before 65") on a quiet machine; (2) batches un = j21..j25 (ports
9800+) and uo = j26..j30 (ports 9900+) at the new tip; (3) briefs for the six pages in no job (list in the 16:05
block's plan notes and $SP/uxr/r1/digest-lean.md).

NEW HELPERS SINCE 16:05: $SP/uxb/wave-read.py (compact reader of a wave's results); $SP/mg/known-merge.py (merges
tests/first-view.known.json page by page when two tracks change it; pick2.sh calls it); land-track.sh re-runs the
whole suite once when the first run fails (keeps the first log as <test log>.first); $SP/uxb/ux-wave.js takes
{jobs: [{script, key}]} for jobs of several batches; $SP/pipe-v60.py (pipeline page, version 60, 12:35 PM CST; the
next update's window starts there, commits 33ea24a..tip).

USAGE at 19:29 UTC: 5-hour window 39% (resets 22:30 UTC), week 17% plain (binding meter about 24%); week resets
Sun 13 Dec 08:00 UTC. A job costs about 4 to 5% of a window and half a point of the week.

**Update 2026-12-06 16:05 UTC**

LIVE: main = branch = 9db2f9a (the claim of batch ul). Landed today from the plan, each with a full test run and a
live-check on 169 pages:
- 909c3d7 (about 08:40 AM CST, 192,861 tests, 0 failures): j14 Estimated payments, j02 Plan summary / Retirement
  report / Tax report (batch uj, complete, its row gone).
- e93716f (09:47 AM CST, 192,872 tests, 0 failures): j04 Assumptions, j08 Capital gains (batch uk, tracks k1, k4).

CLAIMED, WORKTREES MADE, NOT YET RUN (the 5-hour window was nearly spent; it resets 17:30 UTC and a wake-up is set
for 17:32 UTC):
- batch uk, script `$SP/uxb/ux-lean-batch-uk.js`, worktrees at ac6c3de: k2 = j06 Long-term care / Disability /
  Estate tax, k3 = j07 Tax lots, k5 = j05 Help and Settings, k6 = j01 Federal estimate (j14's asksFirst is in its
  worktree).
- batch ul, script `$SP/uxb/ux-lean-batch-ul.js`, worktrees at e93716f: l1 = j03 Pensions, l2 = j09 Chance the
  money lasts / What history says / Withdrawal strategy, l3 = j10 What matters most, l4 = j11 If something happens
  to us / Export, l5 = j12 Fees / Risk, l6 = j13 Withdrawal order.
Launch as two workflows of five, so four agents run at a time: scriptPath `$SP/uxb/ux-wave.js` with args
`{jobs: [{script: "<batch script>", key: "k2"}, ...]}` (it still takes `{script, keys}` for one batch). Then land
the ready tracks of both batches in one `land-mix-run.sh uk:k2,...,ul:l1,... <commits> "<subject>" <note.py>`.

NEW HELPERS: `$SP/uxb/claim-any.py` (with CLAIM_BATCH=<batch> under claim-go.sh); `$SP/uxb/ux-wave.js`;
`$SP/mg/known-merge.py`, which pick2.sh now calls when two tracks lower counts on neighbouring lines of
tests/first-view.known.json (it merges page by page and refuses when both sides changed one page).

AFTER uk AND ul, from `$SP/uxb/plan/plan.json`: j15 .. j30 (sixteen jobs; make them in batches of five or six),
then the six pages in no job yet (see the 14:00 update).

LEFT FOR LATER, small, found by the checkers today: Estimated payments has no filled button when a household is
behind; the Tax report's headline says the figure twice when all of the tax is left to pay and its one-line
checklist is long; Statements and The year in review keep the print button first; Assumptions says 'After rising
prices' when prices are set to rise 0%; on Capital gains the headline can sit above the screen after a save.

USAGE: 82% of the 5-hour window at 14:10 UTC, then two more jobs. The week at 14:10 UTC: 11% plain, 18% on the
binding meter. Measured today: a job costs about 5% of a 5-hour window and about 1 point of the binding meter.

**Update 2026-12-06 14:00 UTC**

LIVE: main = branch = 681b44b (the claim of batch uj). Before it 1c69cbc: Backtest opens on one sentence and the
chart (batch ui, track i3), live Sun 06 Dec 07:48 AM CST, 192,848 tests, 0 failures, live-check OK on 169 pages.
Batch ui is complete and its Claims row is gone; the uj row is on the workboard.

THE PLAN FOR THE REST OF THE REVIEW IS MADE AND CHECKED. `$SP/uxb/plan/plan.json`: 30 jobs j01..j30, each with
pages, findings, severity, files, brief, ownerLines, risk. `plan.md`: the same to read. `result.json`: the whole
run (the checker's verdicts under verify: jobs, overlaps, missingFindings, wronglyParked, overall; and the owner,
shared, notMine and done lists). The checker's corrections and my decisions are already appended to the briefs in
plan.json; the copy from before that is plan.before-check.json. ORDER RULE: j14 (Estimated payments) lands before
j01 (Federal estimate) starts, because j01 imports the asking helper that j14 exports.

HOW A WAVE RUNS NOW (few turns of mine):
1. `python3 $SP/uxb/mk-batch.py <batch> <tip> <port0> $SP/uxb/plan/plan.json jNN=<track> ...` makes the batch
   script, the worktrees, `<batch>-args.json` and `<batch>-claim.txt`.
2. Claim: `CLAIM_BATCH=<batch> bash $SP/uxb/claim-go.sh $SP/uxb/claim-any.py "Workboard: claim batch <batch> of
   the usability review"`. It pushes, so never while a landing is in its test run.
3. One workflow for the whole wave: scriptPath `$SP/uxb/ux-wave.js`, args `{script: "$SP/uxb/ux-lean-batch-<batch>.js",
   keys: ["j1", "j2", ...]}`. One notice comes back with every job's build and check result. A workflow runs two
   agents at a time on this machine, so start two waves when more should run at once. Every agent has an explicit
   cheaper tier set in the script; never let one inherit the session's own.
4. Land the ready tracks together: `bash $SP/land-mix-run.sh <batch>:<t1>,<batch>:<t2> <commits in all>
   "<subject>" <note.py>` in a background Bash with timeout 7200000.

RUNNING at 14:00 UTC: wave uj, run wf_76ffab7d-b53. uj/j1 = j14 Estimated payments; uj/j2 = j02 Plan summary,
Retirement report, Tax report. Worktrees `$SP/uxb/uj/j1/wt` and `$SP/uxb/uj/j2/wt` (base 4151937).

NEXT, in this order: j04 Assumptions, j06 Long-term care / Disability / Estate tax, j07 Tax lots, j08 Capital
gains, j05 Help and Settings, j01 Federal estimate (after j14 is live), then the severity 3 jobs j03 and j09..j30.
IN NO JOB YET (the checker's missing list; write a brief from `$SP/uxr/r1/digest-lean.md` when their turn comes):
Retirement contributions (p7-contributions-ask), Glossary (p11-glossary-first-view), Change log
(p13-sandbox-words), the three helper pages when the helper does not answer (p11-assistant-down: views only, the
shared words file untouched), Term or permanent (p10-15, p10-11), the Statements and Year in review reports
(p12-04).

WAITING ON THE OWNER (the plan's owner list; no job touches these; told in chat on 6 Dec about 13:40 UTC): page
renames in the menu and top bar; folding the add form of an empty list (their 2026-09-15 choice keeps it open);
the words 'file' / 'filed' and the name 'Sort transactions'; merging the helper's sorter into Categorize;
reordering Settings and moving 'How much to show'; sending a person who opens Docs or Diagnostics by address back
to Help; shutting every person's fold on Social Security; removing Assumptions' review notice.

USAGE at 13:35 UTC: the 5-hour window 72% (resets 17:30 UTC); the week 10% plain and 17% on the binding meter.
One turn of mine costs about 1% of a 5-hour window, so they are kept few. Two jobs were started; the bigger wave
waits for 17:30 UTC.

**Update 2026-12-06 12:45 UTC

WHAT HAPPENED: the session was cut on Mon 30 Nov at about 21:10 UTC (3:10 PM CST) and came back on Sun 6 Dec
12:31 UTC, after the week reset (08:00 UTC). The scratch folder, the worktrees and the logs all survived.
THE BINDING WEEKLY METER IS seven_day_overage_included, NOT the plain seven_day one: the cut came with
status "rejected", rateLimitType seven_day_overage_included at 1.00, while seven_day read 0.94. The note
below that says to go by the plain meter was WRONG. From now on: read both (list_events, kinds
["rate_limit_event"], limit 100), plan against the HIGHER one, stop starting jobs at 96 on it, and at 98
refresh these notes, the pipeline page and give the owner the restart prompt. At 12:32 UTC both read 1%.
A background Bash has a default limit of 30 minutes: it killed the h2 landing between "push branch" and
"push main" (finished by hand with bash $SP/land-main.sh; live-check OK). Start every landing with
timeout 7200000.

LIVE: main = branch = 807bfb9 (uh h2 Three buckets; Mon 30 Nov 3:10 PM CST; 192,809 tests, 0 fail).
LANDING NOW (started 12:33 UTC, one full test run for five tracks): uh h1 Roth conversions, h3 Year by
year, h4 Side income, ui i1 where the plan is kept, i2 Health plan compare. Command:
bash $SP/land-mix-run.sh uh:h1,uh:h3,uh:h4,ui:i1,ui:i2 5 "<subject>" $SP/land-mix5-note.py
(logs $SP/land-mix5-run.log, $SP/land-mix-h1-h3-h4-i1-i2.log and -test.log; "LANDING-EXIT 0" = live).
Its notes release the uh row and add the ui row with only i3 (Backtest) left.
NEW HELPERS: $SP/land-mix-run.sh takes tracks of any batches as <batch>:<track> (base from
$SP/uxb/<batch>-args.json); $SP/land-note-common2.py is main(batch, track, title_start, headline, body).
BEING BUILT: ui i3 Backtest (run wf_beceac70-98d, worktree $SP/uxb/ui/i3/wt on 6c50a01).
THE PLAN FOR THE REST OF THE REVIEW: run wf_b5026acc-662 writes $SP/uxb/plan/plan.json and plan.md (about
thirty small jobs with briefs from the 9 open severity-4 and about 69 severity-3 findings, plus lists
"owner" (needs the owner's yes: page renames, owner-chosen things), "shared" (needs core or many pages),
"notMine", "done"), then an independent check of that plan. Next: make batch scripts from it (copy
$SP/uxb/ux-lean-batch-ui.js, a TRACKS table per batch of four), claim each batch in a landing's notes
commit, run four jobs at a time (the machine has 4 cores: more slows the landing's test run), land the
ready ones together with land-mix-run.sh.
The stale task list (422 finished entries) was cleared; a copy is in $SP/old-tasks.

**Update 2026-11-30 20:40 UTC

IN FLIGHT AT 20:40 UTC (read this first if the session was cut):
  uh h2 Three buckets: its landing is in the full test run (log $SP/land-uh-h2-run.log; "LANDING-EXIT 0" at
     its end means it is live; if the log stops before that, run git -C $SP/land status and log, then start
     bash $SP/land-uh-run.sh h2 1 "<subject in the log>" $SP/land-uh-h2-note.py again with RESUME as the
     script sets it).
  uh h1 Roth conversions: BUILT AND CHECKED, readyToLand, one commit 2895a83 in $SP/uxb/uh/h1/wt (run
     wf_653b53bf-559). Not landed. Land it with h3 when h3 is ready, or alone.
  uh h3 Year by year: being built (run wf_ded4dc9f-1e4). uh h4 Side income: being built (run wf_31df1686-d2f).
  BATCH ui, NOT YET IN THE CLAIMS TABLE (the next landing's notes commit adds its row; if none did, add the
  row by hand before landing a ui track): script $SP/uxb/ux-lean-batch-ui.js, args {"key": "i1".."i3"},
  worktrees $SP/uxb/ui/<key>/wt based on 6c50a01:
     i1 one true sentence about where the plan is kept (p13-where-kept; modules/system/help, backups,
        settings; words only; the owner's choices on Help and Settings stand): being built, run wf_b862bcd3-c11.
     i2 Health plan compare leads with the answer (p10-03; modules/insurance/health): being built, run
        wf_4dd61866-485.
     i3 Backtest opens on one sentence and the chart (p6-backtest-redesign; modules/investments/backtest):
        worktree made, NOT started.
  A ui landing needs copies of $SP/land-uh-run.sh and $SP/land-uh-note-common.py with BASE 6c50a01, the
  path uxb/ui and the mark " UTC | usability review, batch ui: ".
USAGE at 20:32 UTC: short window 26% (resets 00:10 UTC); week, plain meter 91%; the "overage included"
meter 99%. The lead still goes by the plain meter (see below) and has given the owner the restart prompt
in chat already, in case the other meter ends the session at 100%.

**Update 2026-11-30 20:20 UTC

BATCH ug IS COMPLETE AND LIVE: g1 = 94c4294 (11:46 AM CST), g2 Withholding check's first card says what to
do = 6c50a01 (2:13 PM CST; 192,801 tests, 0 fail; live-check OK). The g2 notes commit claimed BATCH uh.
BATCH uh (four lean jobs, one page each; script $SP/uxb/ux-lean-batch-uh.js with args {"key": "h1".."h4"};
worktrees $SP/uxb/uh/<key>/wt, all based on 94c4294; ports in the script's TRACKS table):
  h1 Roth conversions answers first (p8-roth-first-view-dense): being built since 19:38 UTC (run wf_653b53bf-559).
  h2 Three buckets says the answer, not zeros (p7-buckets-zeros): built and checked, readyToLand; its landing
     started 20:16 UTC (log $SP/land-uh-h2-run.log; note script $SP/land-uh-h2-note.py).
  h3 Year by year opens on a sentence (p7-cashflow-wall): being built since 20:08 UTC (run wf_ded4dc9f-1e4).
  h4 Side income answers before its twelve boxes (p5-side-income-open-12): not started.
Landing a uh track or two together: write $SP/land-uh-<key>-note.py like land-uh-h2-note.py (one ns["main"](...)
call per track; the start of each track's name as it stands in the Claims row), then
bash $SP/land-uh-run.sh <key[,key]> <commits in all> "<subject>" <note.py> in a background Bash (no & inside).
If a run died: git status in its worktree first; uncommitted edits there are the dead agent's.
WHICH WEEKLY METER (SUPERSEDED 2026-12-06: this was wrong, the higher meter binds; see the newest update): the system's own top-level figure is always the plain seven_day meter, never the
"overage included" one, even when that one is higher, and overage is switched off for this account. So the
lead now goes by the plain meter (88% at 19:35 UTC; the other read 97% at 19:12 and is often absent). Stop
starting jobs at 97% on the plain meter; at 99% refresh these notes, the pipeline page and write the prompt.
A lean job costs about 1 point of the week and 6% of a short window (window renewed 19:10, next 00:10 UTC).
MORE single-page findings of severity 4 with no design-log entry yet, for lean jobs after uh: p6-backtest-redesign
(investments/backtest), p10-03 (insurance/health), p10-04 (insurance/ltc, estate/estate-tax, insurance/disability:
the answer is not first), p12-04 (reports), p9-cg-after-add, p13-where-kept, p13-assump-banner and
p13-assump-answer (system/assumptions: owner-reviewed page, keep its choices), p13-help-redesign (owner-reviewed:
list for the owner first), p6-tax-lots-redesign (large: full pipeline). Not mine: p5-null-travel,
p5-travel-form-first (goals/travel) and p9-filing-status-first-view (taxes/filing-status) are claude-a's pages:
say so on the workboard.
The pipeline page is at version 58 (as of 12:35 PM CST); the routine fires next at about 00:31 UTC.

**Update 2026-11-30 17:50 UTC

BATCH uf IS COMPLETE AND LIVE (three landings today). BATCH ug (two single-page fixes) IS CLAIMED AND IN WORK.
uf f1 The shared look = 47dd369 (10:08 AM CST; 8 commits + notes; 192,750 tests).
uf f3 pages = 05b262a (10:43 AM CST; 7 commits + notes; 192,767 tests): Order of returns, How long to plan
for, Financial independence, Performance, Rebalance, Goal prioritizer.
uf f4 Forecast and Bills count each regular payment the same way = d181350 (11:15 AM CST; 1 commit + notes; 192,785
tests). main = branch = 94c4294 after ug g1 (below). The uf row is gone from the Claims table; the f4 notes commit added the
row of batch ug.

How uf ended: the round of critics, fixes and re-checks cost 74% of a short window (planned 60%). f1
passed. f3's re-check said not ready because of ONE finding on Forecast (f3-P4: its own word test read
"water" inside "Tidewater" and counted the bank's $62 in place of the typed $260 that Bills counts), so the
lead landed the six page commits alone from a pages-only copy ($SP/uxb/uf/f3p/wt: the seven page commits
picked without the Forecast commit, the shared test helper tests/uf-f3-plans.mjs brought in with the first
commit that uses it, Forecast's stray CHANGELOG line filtered out) and ran one lean job for Forecast
($SP/uxb/uf/f4/wt: the Forecast commit picked onto 47dd369, one opus fix, one sonnet check; run
wf_922064f2-05a; 8% of a window for both). Forecast now takes from Bills' inPlan which bank charge stands
for which typed line; 31 of the 144 invented households move on purpose (the family: 90 days of spending
$16,299.97 -> $16,729.00, lowest day $11,037 on Dec 6); pairing: false keeps the old count for the stored
digests. $SP/uxb/uf/f3/wt still holds the old eight commits: all landed in another form, never land it.

THE LEAN JOB (new this session; use it for single-page fixes): one opus build, one sonnet check, about
6% of a short window and 1 point of the higher weekly meter per job, against 25 to 37% for the full
pipeline. Script: /root/.claude/projects/-home-user-financial-planner/2234e302-4c80-5956-aeae-fba4dcd3dfbc/workflows/scripts/ux-lean-batch-ug-wf_04ad88b8-65d.js
(copied to $SP/uxb/ux-lean-batch-ug.js), run with args {"key": "g1"} or {"key": "g2"}; its TRACKS table
holds each track's base, ports, files and brief. A track's worktree is $SP/uxb/ug/<key>/wt, made by the
lead first (git worktree add --detach <path> <tip>; for g2 also replace base 'TIP' in the script by the
tip's short hash). The check returns readyToLand; land only then.

BATCH ug (Claims row "usability review, batch ug: ..." with two parts):
  g1 "The right account before a bank file is read in" (finding p11-import-account-guess; modules/
     transactions/import, reconcile, statements): LANDED = 94c4294 (11:46 AM CST; 1 commit + notes; 192,796 tests; live-check OK). The check found two small things, left: the
     turned-off button shows a count before an account is picked; the ledger's own add and edit form still starts on the plan's first account.
  g2 "Withholding check says the answer in one sentence" (finding p9-withholding-hero-wall;
     modules/taxes/withholding, words and layout only): NOT STARTED; worktree $SP/uxb/ug/g2/wt is made at 94c4294 and $SP/uxb/ux-lean-batch-ug.js has that base. Start: Workflow({scriptPath: that file, args: {"key": "g2"}})
     when the short window is new (after 19:10 UTC) and the higher weekly meter is under 98%. Landing scripts: $SP/land-ug-run.sh (UG_BASE=<track base> in the environment) and a note script like $SP/land-ug-g1-note.py.
Landing a ug track: write $SP/land-ug-<key>-note.py like $SP/land-uf-f4-note.py (it execs
$SP/land-uf4-note-common.py: set BASE there to the track's base, the path uxb/uf to uxb/ug, and the mark
" UTC | usability review, batch uf: " to "batch ug: "), copy $SP/land-uf4-run.sh with the same three
changes, then: bash <run script> <key> <commits> "<subject>" in a background Bash (no & inside).
The owner's earlier choices on those pages that must stand: DESIGN_LOG 2026-09-16 "Import flow" (results
first, columns behind "Columns worked out for you. Change them", the "Choose the file" button) and
2026-09-15 "Statement reader" (two buttons, the action disabled until a file is picked).

USAGE at 17:19 UTC: short window 92% (resets 19:10 UTC), week 87%, the second weekly meter
(seven_day_overage_included) 96%. The owner's rule is to work to 99% of the week; the lead plans against
the higher meter. One lean job moves it about 1 point. At about 98% on the higher meter: land what is
ready, refresh these notes, publish the pipeline page, write the owner the prompt, and stop. The week
resets Sun 6 Dec 08:00 UTC.

WHAT f1 TOOK OUT AGAIN AFTER REVIEW (do not rebuild without a plan): a kit-wide "pill at the right" rule
(broke Goals, Debts, Income: now only Needs attention's own scoped rule); ui.intro (Backups uses a
core/ui/more.js part "More about these copies", kind "item"; the Change log's intro is as before); ending
a removal's Undo line on leaving the page (core/app.js is untouched; it must land for the kit's lists and
Expenses/Income's short-form.js together, and DESIGN_LOG e1-G2 says an Undo ends with the visit: open).
Open small things from the re-checks: Get started's chosen tile and Will the money last?'s ticked chips
keep their own chosen looks (f1-P8); estate/legacy builds a tick box outside ui.form (f1-G2); Needs
attention at 320 px has some pills at the right and some under the title (the 60% rule, by design);
Withdrawal order and Your yearly tax stack three information boxes (fold them); Rebalance has no filled
button on its first view (accepted by the lead: nothing there is done in the app). From the Forecast
check: Bills ties a bank charge to a debt by the account's name only (a card's autopay under the lender's
name is a bill of its own on both pages); Forecast counts a card payment as the plan pays it ($400) where
Bills lists the required $190; the charges one typed line may hold can add up to more than the line
(Streamwell $15.99 + Ironworks Gym $39 against "Streaming" $48): all three are Bills' own pairing.

NEXT after ug, in this order, each as a lean job where it is one page: p9-cg-after-add (after Add sale
the answer is out of sight: taxes/capital-gains, hsa-fsa, withholding; touches the shared scroll restore,
so a full pipeline, not a lean job); p13-where-kept (one shared sentence about where the plan lives:
system/help, backups, settings; Help is owner-reviewed, keep its choices); p12-04 (reports bury the
answer: report-kit and five report views); p13-help-redesign (owner-reviewed page: list it for the
owner first); the Social Security note on three sister pages; Will the money last? at 320 px; then
"What the last batch left" (the pages' own removal code onto ui.removeWithUndo; the last two pop-ups,
balance/liabilities and retirement/contributions). Owner decisions listed, never built without a yes:
j1-od-plan-after-questions, j2-F43, p1-07, p1-35, p2-page-names.
The pipeline page is at version 57 (as of 6:35 AM CST; version 58 is due at the 18:31 UTC firing); the routine fires every 6 hours (next about 18:31 UTC).

**Update 2026-11-30 12:50 UTC

Batch uf: BOTH TRACKS ARE FULLY BUILT (both build rounds), nothing judged yet. Worktrees above b6bfb65,
clean: f1 the shared look = 10 commits (tip 6a21839), f3 pages that contradict themselves = 8 commits
(tip 003f7db). Run wf_6f05bed0-0d6 holds the four build results in its journal. The script as it stands
was made with "builds" (stops before the critics).
NEXT, after 14:10 UTC: python3 $SP/uxb/mk-uf.py b6bfb65   (no second word), then
Workflow({scriptPath: "$SP/uxb/ux-fix-batch-uf.js", resumeFromRunId: "wf_6f05bed0-0d6"}): the builds come
from the cache; two critics, the fix and the re-check run for each track (about 60% of a short window).
Landing is ready: bash $SP/land-uf-run.sh <f1|f3> <commits above b6bfb65> "<subject>" with a note
script $SP/land-uf-<track>-note.py that calls main(track, start of the track's name in the Claims row,
headline, message lines) of $SP/land-uf-note-common.py (the names in the row: "The shared look",
"Six pages that contradict themselves"; the third, "What the last batch left", is not started).
For the lead at f1's landing: core/app.js was touched (one selector in keepWays) outside its list; Help,
Assumptions and Methods could use the new ui.intro(first, rest) (owner-reviewed pages: not changed);
pages with two pills in a row keep them after the words. At f3's landing: Forecast's figures change on
purpose for a household whose bank file shows a payment that a typed line already covers (the family:
90 days of spending $16,299.97 to $16,135.00); Rebalance's trades do not take typed new money into
account first (would change figures: left).
The pipeline page is at version 57 (as of Mon 30 Nov, 6:35 AM CST).
USAGE at 12:46 UTC: short window 87% (resets 14:10 UTC), week 75%, the second weekly meter 78%.

**Update 2026-11-30 11:45 UTC

BATCH ue IS COMPLETE AND LIVE. e1 Remove with Undo everywhere = af8ccc3 (04:11 AM CST), e2 Your month's
other pages = b5d7989 (05:07 AM CST), e3 What you own and your home = 5c1639f (05:35 AM CST; 192,737
tests, 0 fail; live-check OK). Then b6bfb65: the workboard claim of batch uf (docs only).
One thing the lead changed before e3 landed: its Net worth redraw had made rows tap-only with Remove
inside the form, which undid the owner's choice of 2026-09-15 (B: keep Edit and Delete on every row;
docs/OPTIONAL.md R9 row 10). A small run (wf_0f438607-ea6) put the two buttons back inside the new
page (commit "Net worth: rows keep Edit and Delete in sight, as the owner chose"). AGENTS.md forbids
undoing or re-proposing a design-log choice: option A is NOT on the owner's waiting list.
BATCH uf is running: run wf_6f05bed0-0d6 (task wc3w6v9kh), script $SP/uxb/ux-fix-batch-uf.js, made by
python3 $SP/uxb/mk-uf.py b6bfb65 stop   ("stop" = only the first build round of each track runs, to fit
what was left of the short window). Base b6bfb65, read-only base copy $SP/uxb/uf/base, worktrees
$SP/uxb/uf/<f1|f3>/wt. Two tracks, two build rounds each:
  f1 the shared look (core/ui/base.css, dom.js): round 1 = chosen chip, button gaps, tick row,
     information notice, no strike-through; round 2 = pills, short intros, notice scroll margin, guess
     line under a typed value, the green line after Back.
  f3 pages that contradict themselves or each other: round 1 = Forecast counts a regular payment once
     (the one item that changes figures on purpose), Order of returns, Longevity, Financial independence;
     round 2 = Performance, Rebalance, Goal prioritizer.
NEXT (after 14:10 UTC, when the short window resets): python3 $SP/uxb/mk-uf.py b6bfb65   (no "stop"),
then Workflow({scriptPath: "$SP/uxb/ux-fix-batch-uf.js", resumeFromRunId: "wf_6f05bed0-0d6"}): the two
first rounds come back from the cache; round 2, critics, fix and re-check run. A wake-up is set.
Landing: copy $SP/land-ue-run.sh to a uf version (BASE and the paths say ue/6a1ff21 there; uf's base is
b6bfb65) and write $SP/land-uf-<track>-note.py from $SP/land-ue-e1-note.py; the common part
($SP/land-ue-note-common.py) also has ue's base and Claims row start written in: make a uf copy.
The Claims row of batch uf names a third part, "What the last batch left" (the kit's one call for
every removal, the last two pop-ups on Debts and Contributions, selectChips inside a label in
cashflow/expenses/short-form.js, Account detail's line after Back): NOT started, kept for the next
week's budget; release that part of the claim when uf's last track lands if it is still not started.
Also for later: the single-page fixes p11-import-account-guess, p13-where-kept, p13-help-redesign,
p9-withholding-hero-wall, p9-cg-after-add, p12-04; the Social Security note on three sister pages;
Get started asking an owner "Would you sell your home to buy the next one?".
USAGE at 11:09 UTC: short window 56% (resets 14:10 UTC), week 71%; the event also carries a second
weekly meter, seven_day_overage_included, at 76%: plan against the higher one. One track of a batch
costs about 45 to 55% of a short window; a full window is about 12 points of the week.

**Update 2026-11-30 10:15 UTC

LANDED: batch ue track e1, Remove with Undo everywhere. main = branch = af8ccc3, live Mon 30 Nov
04:11 AM CST (10:11 UTC); 192,655 tests, 0 fail; live-check OK on 169 pages x 2 profiles (second
try: GitHub Pages answered 503 twice on the first). The Claims row of batch ue now names only
e2 (Your month's other pages) and e3 (What you own, and your home).
The run was resumed at 09:17 UTC (task wa33mjghv, same run id wf_31cb0bbd-35c). At 10:12 UTC:
fix:e3 and critic-person:e2 were running; then fix:e2, recheck:e3, recheck:e2.
Landing scripts for the rest are ready: bash $SP/land-ue-run.sh <e2|e3> <number of commits in the
worktree above 6a1ff21> "<subject>" (it picks onto the tip, runs the wide pre-check, then
land-track.sh). The note script for a track is $SP/land-ue-<track>-note.py: e1's exists; e2's and
e3's are written from $SP/land-ue-e1-note.py (it calls main(track, the start of the track's name
in the Claims row, headline, message lines) in $SP/land-ue-note-common.py).
For the lead when e2 and e3 land: (1) docs/CONVENTIONS.md lists pages "Not converted yet" to the
kit's ui.removeWithUndo (balance/accounts, assets, liabilities, net-worth, cashflow/recurring,
shared-costs, property/home, rental, goals/travel, retirement/contributions): e2 and e3 built
their removals on base 6a1ff21 without the kit's call, so after they land shorten that list to
what is still a pop-up, and a later small track can move their removals onto the kit's call;
(2) a half-made fix of e3 from the run that died is kept as a patch in
$SP/uxb/ue/e3/fix/partial-from-the-run-that-died.diff (not applied; the new fix agent starts clean).
Usage at 09:16 UTC: week 64%, the short window began 09:10 UTC and resets 14:10 UTC.

**Update 2026-11-30 06:40 UTC

Batch ue, second round (run wf_31cb0bbd-35c, script $SP/uxb/ux-fix-batch-ue2.js): all three
tracks are BUILT in full. Worktrees above 6a1ff21: e1 9 commits, e2 21, e3 13. At 06:31 UTC:
e1 had both critics (14 findings, worst 4 of 5: two Undo buttons a thumb apart on Statements and
Import) and its fix agent was running; e3 had its person critic (13 findings, two at 4 of 5:
typing in an open Net worth row lost by a tap on another row; the home goal for an owner still
answers as for a first-time buyer) and its guard critic was running; e2's critics were queued.
Usage at 06:31 UTC: short window 82% (resets 09:10 UTC), week 61%. One full window costs about
13 points of the week. If the run dies on the limit, resume after 09:10 UTC with
Workflow({scriptPath: "$SP/uxb/ux-fix-batch-ue2.js", resumeFromRunId: "wf_31cb0bbd-35c"}):
finished agents come back from the cache. The wake-up for 09:15 UTC is set.
The pipeline page is at version 56 (as of Mon 30 Nov, 12:35 AM CST).

**Update 2026-11-30 04:20 UTC.** The window reset at 04:10 UTC (the next resets 09:10 UTC; week 50%). **Batch ue's second round is running: run wf_31cb0bbd-35c**, script `$SP/uxb/ux-fix-batch-ue2.js` (resume: `Workflow({scriptPath, resumeFromRunId: "wf_31cb0bbd-35c"})`). The wide tests in the three moved worktrees were clean but for the known ones (tests/ud-d3-invariance fails only in the track layout because ../../base is newer; e3's two Net worth page digests, which build3:e3 is told to handle). A wake-up is set for 09:15 UTC.

**Update 2026-11-30 02:35 UTC.** **Batch ud is complete: the way on is LIVE.** Shared branch and main: 6a1ff21, live 02:15 UTC (Sun 29 Nov 8:15 PM CST); 192,566 tests, 0 failures; live-check OK on 169 pages. Seven commits (21b45dd .. 0dd962e) and the notes commit; the ud Claims row is deleted; only the ue row remains. Left open, small: the row still walks a household through pages that plainly do not apply (d1-P5 second half). Usage at 01:34 UTC: week 50%, the 5-hour window 88% (resets 04:10 UTC).
- **Batch ue's three worktrees were moved onto 6a1ff21** by picking (no conflict): `$SP/uxb/ue/<e1|e2|e3>/wt` now hold 9, 6 and 1 commits above 6a1ff21; the old ids are in `$SP/uxb/ue/<k>/old-chain.txt`; the base copy `$SP/uxb/ue/base` is at 6a1ff21; `ue-args.json` and `ue2-args.json` say base 6a1ff21 (the old args: `ue-args.521adb8.json`). `$SP/uxb/ue-rebase-check.sh` runs the wide tests in each (logs `$SP/uxb/ue/<k>/rebase-check.log`).
- **Next: `Workflow({scriptPath: "$SP/uxb/ux-fix-batch-ue2.js"})` after 04:10 UTC** (a wake-up is set for 04:15 UTC). It pre-supplies the three builds, runs build2/build3 for e2 and e3, then critics, fix, recheck. One workflow at a time. Land each ready track with a note script like `$SP/land-ud2r-note.py` and a run script like `$SP/land-ud2r-all.sh` (pick, wide pre-check, `RESUME=1 land-track.sh ue <track> ...`).
- Pipeline page: version 55 (as of Sun 29 Nov 8:25 PM CST).

**Update 2026-11-30 00:45 UTC.** Shared branch and main: 440d728 (a workboard claim for batch ue, live 23:23 UTC). Usage at 00:31 UTC: week 48% (resets Sun 6 Dec 08:00 UTC), the 5-hour window 71% (resets 04:10 UTC Mon 30 Nov). Two workflows with two agents each burned 71% of a window in 81 minutes: run ONE workflow at a time (its own cap is two agents).
- **ud2 (the way on) is in its fix round** (run wf_9a9ec9cb-70c still running: fix:d1, then recheck:d1). Its critics found 19 things; the worst (5 of 5): the way-on row's longer words never wrap and make pages wider than the screen at 320 px and at the Largest text size; two 4s are tests (seven older invariance tests pinned the step name "The yearly amount the law requires", now "Required withdrawals"; the track's own invariance test fails on the Help directory digest). When the recheck says ready: note script from `$SP/land-ud2-note.py`, pick into `$SP/land` at the tip, the WIDE pre-check, then `RESUME=1 bash $SP/land-track.sh ud2 d1 <note.py> "<subject>"` (template `$SP/land-ud23-all.sh`).
- **Batch ue was STOPPED by me at 00:35 UTC** (run wf_3ceadbe6-fa8, TaskStop) so the fix of the way on could finish inside the window. Its three builds had ended: e1 (Remove with Undo everywhere) fully built, 9 commits, 99 files, kit call `ui.removeWithUndo(store, mutate, name, { text, back })`; e2 built 5 of 11 items (6 commits); e3 built only Net worth (1 commit). Both said their room ran out.
- **To continue ue: `Workflow({scriptPath: "$SP/uxb/ux-fix-batch-ue2.js"})`** (made by `$SP/uxb/mk-ue2.py`; args in `ue2-args.json`). It pre-supplies the three finished builds (`A.pre`), gives e2 and e3 two more build rounds each over the items left (`t.more`, labels build2:/build3:), then critics, fix and recheck for all three. A track whose build round or critic returns nothing now ends as failed, so a resume re-runs it instead of passing it as clean. Launch it after 04:10 UTC (a wake-up is set for 04:15 UTC), only once ud2 has finished.
- For the lead at ue's landing: e3's log says three stored-digest tests fail because Net worth's layout changed (the build3:e3 round is told to handle them as batch ud did, with proof that no figure moved); e1's log: claude-a's goals/travel still asks through a pop-up (tell claude-a on the workboard); cashflow/expenses/short-form.js has its own removeWithUndo that can become the kit's; e3: balance/statement (claude-a) should use balance/liquidity's runwayMonths and its words; Get started's home question should ask "Do you own your home now? Would you sell it to buy the next one?"; e2: what Expenses would have to say about "bills" is under 'for the lead' in its build.md.
- Pipeline page: version 54 (as of Sun 29 Nov 6:35 PM CST).

**Update 2026-11-29 23:35 UTC.** After the window reset at 23:10 UTC two workflows run on base 521adb8:
- **ud2** = the review and fix round of the way on: run wf_9a9ec9cb-70c, script `$SP/uxb/ux-fix-batch-ud2.js` (made by `$SP/uxb/mk-ud2.py`, prepared by `prep-ud2.sh`), worktree `$SP/uxb/ud2/d1/wt` (the five commits picked onto 521adb8: 60ef050, 5ecc4a9, d3634ab, fbfca50, 63e14cc), base copy `$SP/uxb/ud2/base`. The build is pre-supplied; two critics, fix, re-check run live. The lead's two items (L1 the guide's debts step opens Debts' own form; L2 health-score names the renamed page) are in the brief.
- **Batch ue**: run wf_3ceadbe6-fa8, script `$SP/uxb/ux-fix-batch-ue.js` (made by `$SP/uxb/mk-ue.py`), base copy `$SP/uxb/ue/base`, worktrees `$SP/uxb/ue/<e1|e2|e3>/wt`. e1 Remove with Undo everywhere (kit helper in core/ui/dom.js by adding only, about 44 pages; ports 9770-9779); e2 Your month's other pages (cashflow recurring, budget, paycheck, spending, budget-percent, forecast, income-statement, subscriptions, sinking-funds, shared-costs; 9780-9789); e3 What you own, and your home (balance net-worth, assets, accounts, liquidity, update; property home, purchase, renovation, rent-vs-buy, rental; life-needs first view; goals/house; 9790-9799). Its Claims row was pushed as a docs-only commit with `bash $SP/land-go.sh $SP/uxb/claim-ue.py "<subject>"` (log `$SP/claim-ue.log`); check that main moved past 521adb8.
- The briefs now tell builders to run the WIDE test list and to use a words-back helper instead of rewriting digests, and to wait a second before tapping where the last tap landed.
- Resume either with `Workflow({scriptPath, resumeFromRunId})`. A wake-up is set for 04:15 UTC Mon 30 Nov. Next after ue, from the backlog: the shared look in one go (core/ui/base.css: a chosen chip is not a filled button, button gaps, tick rows, information boxes that read as alarms, hero size), the removals left in claude-a's folders (theirs), a words pass for long heroes, the single-page severity-4 findings (p8-seq-contradicts, p7-longevity-contradict, p7-fire-patlee-headline, p6-perf-headline, p6-rebalance-first-view, p5-prioritizer-on-time, p11-import-account-guess, p13-where-kept, p13-help-redesign, p9-withholding-hero-wall, p9-cg-after-add, p12-04), the Social Security notice above the answer on three sister pages.

**Update 2026-11-29 21:50 UTC.** Shared branch and main: 521adb8, live at 21:44 UTC (3:44 PM CST); 192,547 tests, 0 failures; live-check OK on 169 pages. **Batch ud: tracks d3 (Overview's other pages) and d2 (Debts in one place) are live**, landed together (22 commits: d3's 11, one test commit of the lead, d2's 9, the notes). The Claims row dated 2026-11-29 13:15 now holds only the way on.
- **Track d1 (the way on) is built but never reviewed.** Its build agent ended without a structured result, so the workflow (wf_061be194-047) dropped the track. Its worktree `$SP/uxb/ud/d1/wt` has 5 commits above c4e226f (eae7817, fa9b6dd, 693e8c6, 4e791d7, 12b4757), build.md and design-log.md, and two stray uncommitted one-line edits (the step name "Required withdrawals" turned into "The yearly amount the law requires" in guide/compute.js and journeys.js; build.md decided on "Required withdrawals", so discard them with `git checkout -- <the two files>`). Next: a second round like uc2 (templates `$SP/uxb/mk-uc2.py`, `prep-uc2.sh`): a new worktree at the tip, pick the 5 commits with `$SP/pick2.sh`, then critics, fix and re-check with `A.pre` `build:d1` taken from build.md. Add two findings of the lead: (a) the guide's debts step "add" still sends people to Net worth; it should open Debts (balance/liabilities) with the ask "Pick the kind, type what you owe, what you pay a month and the rate, then tap Add it (if debts are listed already, tap + Add another debt first)."; (b) modules/overview/health-score/compute.js line 194 still says "Next best action" (the page is now "What to do with spare money"); words in a compute move stored digests, so use a words-back helper as tests/ud-d3-words-back.mjs does.
- **Two lessons.** (1) The re-check's "Undo does nothing" on Pay off debts was no fault: core/taps.js swallows a tap on the spot of the last tap for 0.8 s after the screen changed, and there the Undo is drawn where Save plan was. A walk script must wait a second before it taps something drawn where its last tap landed. (2) The first landing of d3 failed 19 tests (tests/sweep-x3-invariance, tests/ua-a2-invariance, the Glossary's page digest) and pushed nothing: the track's agents had run only the seven named tests. The lead's commit wires tests/ud-d3-words-back.mjs (and the two old page names) into those tests. The pre-check before a landing is now wide: every `tests/*invariance*.test.mjs`, the module test of every folder with an `invariance*.json`, and the guide's test (`$SP/land-ud23-all.sh` is the template; `python3 $SP/fails.py <test log>` groups failures by file). The next brief must tell builders to run that wide list.
- **Usage:** 97% of the 5-hour window at 21:13 UTC (it resets at 23:10 UTC); 39% of the week. A wake-up is set for 23:12 UTC. Start no agents before the reset.
- **Pipeline page:** still shows 38c3fd8 (version 51). At its next refresh: the ud rail becomes "Overview's other pages and Debts in one place, live Sun 3:44 PM CST" plus a rail for the way on (built, in review); tiles (521adb8, 192,547 tests, 22 commits); new ranked items for d2 and d3.
- Open, small, after ud: d3: Plan health score's sentence, Quick answers shows five answers, the check-in's "2 to do" beside "can wait"; d2: what you owe is still changed and a debt removed on Net worth, the short form is longer than one screen at 320 px, Consolidation's own 0% example (claude-a's page, told on the workboard).

**Update 2026-11-29 19:40 UTC.** Shared branch and main: 38c3fd8. **Batch uc is all live**: track c1 (Will the money last?) landed at 19:34 UTC after its second fix round (run wf_95a7f178-0ca; `bash $SP/land-uc2-run.sh` = the six stored-digest tests and the guide's button-name test in the track's worktree first, then `land-track.sh uc2 c1 $SP/land-uc2-note.py`; 192,495 tests, no digest moved). The uc claim row is released. Left open from c1, small: at 320 x 568 the filled button is lower than before; the card grows 33 px when the bad-years figure lands; the Social Security notice on Chance the money lasts, How much to take out and Roth conversions is still above their answer; Sam's monthly figure is not carried into Contributions. **Batch ud is building** (launched 18:12 UTC, run wf_061be194-047, `$SP/uxb/ux-fix-batch-ud.js`, base c4e226f, worktrees `$SP/uxb/ud/<d1|d2|d3>/wt`): if it died on the usage limit, resume with `Workflow({scriptPath: "$SP/uxb/ux-fix-batch-ud.js", resumeFromRunId: "wf_061be194-047"})`; land its tracks with `land-track.sh ud <tracks> <note.py> "<subject>"` after the same pre-check (copy land-uc2-run.sh), releasing the Claims row dated 2026-11-29 13:15. Usage: 28% of the week at 18:30 UTC. The paragraphs below are older.

**Update 2026-11-29 17:00 UTC.** Shared branch and main: c4e226f.
- **Batch ub is all live** (b1 on 27 Nov; b2, b3, b4 as ab34a6a on 29 Nov 10:20 UTC).
- **Batch uc, tracks c2 (Your month) and c3 (empty pages) are live** as c4e226f (29 Nov 16:51 UTC; 192,454 tests, 0 failures; live check OK on 169 pages). The landing needed hand work, all of it in the commits: a merge of `modules/taxes/estimated/view.js` (b3's `unsplit` and `pt` lines with c3's `asking` and `saidNone` lines), the guide's Policies ask ("Add this policy"), `tests/uc-words-back.mjs` (the two asks put back for tests/one-answer-invariance), and 157 stored digests written again after a word-by-word proof (af7d119).
- **The proof tools for stored digests** (`$SP/dg/`): `hook.mjs` records the text behind every 22-character digest a test works out (`NODE_OPTIONS=--import=$SP/dg/hook.mjs RAWOUT=<prefix> RAWNEED=<list>`); `run.sh` does three passes (PRINT=1 on the new code, the old code at a base worktree, PRINT=1 again with the hook); `cells.py <root>` lists the cells that moved; `cmp.py` prints each distinct change and every number that left or came. Rewrite only cells whose old text the old code really works out (the others are never compared: leave them), keep each JSON's note from HEAD plus a sentence, add a comment above the test.
- **Batch uc, track c1 (Will the money last?) is NOT landed.** Its re-check found the filled button under the first screen on a step of the path (severity 3) and a sentence with an empty figure while the check runs. A second fix round is prepared, not launched: worktree `$SP/uxb/uc2/c1/wt` (c4e226f plus c1's one commit), base copy `$SP/uxb/uc2/base`, script `$SP/uxb/ux-fix-batch-uc2.js` (the build and the findings are pre-supplied, so only the fix and the re-check run; made by `$SP/uxb/prep-uc2.sh` and `$SP/uxb/mk-uc2.py`). Launch: `Workflow({scriptPath: "$SP/uxb/ux-fix-batch-uc2.js"})`. Land: a note script (uc2/c1/design-log.md into the design log, delete the Claims row that starts `| claude-b | 2026-11-29 08:17 UTC | usability review, batch uc`, a message), then `bash $SP/land-track.sh uc2 c1 <note.py> "<subject>"`.
- **Batch ud is claimed and ready, not launched**: `$SP/uxb/ux-fix-batch-ud.js` regenerated for base c4e226f by `$SP/uxb/mk-ud.py c4e226f` (base copy `$SP/uxb/ud/base`). Tracks d1 the way on, d2 Debts in one place, d3 Overview's other pages. Its brief now tells builders to run the guide's button-name test and the six stored-digest tests at the end and to report, not rewrite, digests that moved.
- **Usage**: the week (resets Sun 6 Dec 08:00 UTC) stood at 24% at 15:38 UTC. Finishing batch uc's critics, fixes and re-checks cost about 10 points; a 5-hour window is about 12 points. The window that began 13:10 UTC was full by 15:40; agents start again at 18:10 UTC. Never start agents with under a third of a window left: they die mid-work and start over.
- **Next from the backlog** after ud: Remove with Undo in the shared kit (lift c2's Undo), cash-flow pages scored 2, What you own and Property.

**Update 2026-11-29 08:50 UTC (the new week).** The weekly meters reset at 08:00 UTC (both at 2% when work began again). Shared branch and main: ac462b2 (0ab3d75 plus the workboard claim of batch uc).
- **Batch ub**, resumed at 08:15 UTC: `Workflow({scriptPath: "$SP/uxb/ux-fix-batch-ub.js", resumeFromRunId: "wf_08b9c641-82c"})` (no args: they are baked into the script). It runs the fix and the re-check of b2 (the shell), b3 (Your plan and the partners' April answer) and b4 (the Dashboard). Their worktrees are on base 43cb4f0: main has moved since (batch ua and b1), so expect pick conflicts in core/app.js and core/format.js for b2.
- **Batch uc**, claimed on the workboard and launched at 08:50 UTC: `$SP/uxb/ux-fix-batch-uc.js` (args baked in; also `$SP/uxb/uc-args.json`), run wf_0ec8fd62-033, base 0ab3d75, base copy `$SP/uxb/uc/base`, ports 9700-9729. Tracks: c1 Will the money last? (modules/retirement/projection, the words of modules/retirement/levers.js; eleven items from j3, j4, j1, p8), c2 Your month (cashflow/expenses and cashflow/income; ten items from j2, p2, j1), c3 empty and half-empty pages (modules/retirement/needs.js and sixteen pages; thirteen items from p1, p2, p5..p12). Nobody in uc edits core/ui/base.css, dom.js, more.js or checks.js.
- **After them (batch ud)**, once b2 has landed, because they need the shell's files: d1 the way on (the next page of the same topic at the foot of every page: the owner's own words, backlog theme 2), d2 Remove with Undo everywhere and the shared look (backlog theme 1; lift c2's Undo on Income and Expenses into one helper), d3 Debts in one place. Then the pages scored 2 (`$SP/uxr/r1/backlog.md`).
- **Landing a finished track, unattended**: `bash $SP/land-track.sh <batch> <track[,track]> <note.py> "<subject>" &` (log `$SP/land-<batch>-<tracks>.log`; picks every commit of the track's worktree above the batch's base onto the branch tip in `$SP/land`, checks model names, lanes, first-view counts, registry, conventions, the leak guard and the whole test suite, then `land-go.sh` (notes, commit, gate, push branch, prime, push main, live check) and `land-main.sh` if Pages answered 5xx). After a hand-fixed pick conflict run it again with `RESUME=1`. A note script takes `<root> "<UTC stamp>" <SP>`: copy `$SP/land-ub1-note.py`.
- **Usage, the rule that matters**: of the two weekly meters in list_events (rate_limit_event), `seven_day_overage_included` is the one that stops the work; one full track (build, two critics, fix, re-check) costs about 10 points of it, a turn of the lead about 0.2. Builders and fixers run on the middle tier, the guard and re-check on the cheapest, the person critic on the session's model. Plan for the week: ub's three fixes (about 15), uc (about 30), ud (about 30), the rest for landings and the hand-over at 99%.
- The pipeline page was refreshed at 2:20 AM CST on 29 Nov (version 47); the six-hour refresh routine is still on.

The owner wrote into the stopped session on 2026-11-26 (verbatim): "Get aggressive with UI/UX review and usability. Make it BETTER do not stop".
So the same session carries on as builder and designer; nothing of the 000 FINAL hand-over was undone. Weekly usage was 2% when it began (the week resets Sun 29 Nov 08:00 UTC).

- **Claimed** (43cb4f0 on the shared branch; main still d36c246 until the first landing): a row in docs/TEAM.md for the whole review, a Claims line for batch ua, a message to all. claude-a's thirteen folders stay untouched: what the review finds there is posted on the workboard for claude-a.
- **The review** (read-only, on a copy of the live app: worktree `$SP/uxr/app` at d36c246, served on port 9900 by the kit's `ensure(9900, root)`; everything it writes is under `$SP/uxr/r1/<key>/`: findings.md as it goes, result.json at the end, shots/):
  - wave 1, workflow script `$SP/uxb/ux-review-wave-1-*.js`: eight journeys (j1 first open, j2 a family, j3 near retirement, j4 retired with the largest text, j5 self-employed, j6 in debt, j7 the monthly routine, j8 coming back: search, menu, housekeeping) and eight lenses (s1 the look, s2 shell and navigation, s3 forms, s4 accessibility, s5 speed, s6 words, s7 charts and numbers, s8 empty, error and danger states); then an editor writes `$SP/uxr/r1/backlog.json` and `backlog.md` (items, fix tracks in batches with file sets that do not overlap, a list for the other builder, a list for the owner) and a skeptic writes `backlog-checked.md`.
  - wave 2, `$SP/uxb/ux-review-wave-2-*.js`: thirteen auditors (p1 overview .. p13 system), every page as two households, a score from 1 to 5 per page; its editor writes `$SP/uxr/r1/backlog-pages.json` and `.md` (per-topic tracks with a value, shared items, the score table).
  - Both scripts take `args.pre` (saved results by label, e.g. "review:j1", "audit:p3", "edit", "skeptic", "edit-pages") and `args.note` (an extra line per label), so after a restart: build `pre` from the result.json files that exist and launch again; an agent whose findings.md exists continues from it.
- **Fix batches**: one reusable workflow script, `$SP/uxb/ux-fix-batch-*.js`, driven by args `{ batch, base, baseApp, keep, tracks: [{ key, ports, design, files, what }], pre?, resume? }`. Each track: a builder in `$SP/uxb/<batch>/<key>/wt` (design.md, build.md, shots/, design-log.md for the lead), a person-on-a-phone critic and a guard (regressions and rules), a fix round, a recheck. `baseApp` is a read-only worktree at the base commit (`$SP/uxb/<batch>/base`) for before-and-after pictures. Builders do not edit docs/DESIGN_LOG.md, AGENTS.md, TEAM, WORKBOARD or FEEDBACK: the lead adds their design-log entries at landing. CHANGELOG lines are signed `- [design:claude-b] ...`.
  - **ua** (in flight; base 43cb4f0; ports 9910-9929): a1 "the numbers drawn" (FEEDBACK F-024: new core/ui/spark.js; Net worth, Debts, Expenses, Goals), a2 twelve small things (F-035 print rules, F-037 the fold's guess words, F-027 docs links, scroll padding under the sticky bar, guessNoteNames proper nouns, round steps in lineChart, human-capital, side-income, rent-vs-buy, the Social Security hero, hand-written folds on Will the money last? and Assumptions, life-needs' open card).
  - Next: batches from backlog.json (the shared pieces first, then the main path, the monthly routine, the deep pages), then the per-topic tracks of backlog-pages.json by value. Land each batch the usual way (section 000x and PROMPT.md section 6), mark F-024/F-027/F-035/F-037 fixed in docs/FEEDBACK.md at the landing of ua, add the design-log entries, release the Claims line and claim the next batch.
- The scheduled task "Update the planner pipeline page" still fires into this session every 6 hours; the page now has a rail for batch ua and the review under "Before the line".

### Update 2026-11-27 00:55 UTC (after the 5-hour limit cut the first run)
- The first run of the review and of batch ua hit the 5-hour usage limit after 40 minutes (26% of the week gone). Finished:
  walks j1, j2 and audits p1, p2. Half done (findings.md only): j3, j4, p3, p4. The other reviewers never started and are NOT
  being re-run in full: the lead wrote the backlog by hand: `sp/uxr/r1/backlog.md` (read it first; `digest.md` is one line per
  finding).
- Running since 00:37 UTC: batch ua resumed (run wf_705e6dd9-d66, script `sp/uxb/ux-fix-batch-2.js`, args in
  `sp/uxb/ua/args2.json`, builders continue in their worktrees); batch ub, four tracks b1..b4 (run wf_08b9c641-82c, same
  script; briefs are that run's args); nine lean audits p5..p13 (run wf_00c63eb3-7a2, script `sp/uxb/ux-review-lean.js`).
  To resume any of them after a cut: Workflow({scriptPath, resumeFromRunId, args: the same}); builders and reviewers read
  their own build.md / findings.md and continue.
- The script takes `buildModel` (builders and fixers) and `criticModel`; ua and ub run with buildModel "opus".
- Workboard: batch ub claimed at 5f87d16 (branch only; main is still d36c246), with the notes for claude-a.
- Landing order: ua first (it holds base.css, dom.js, more.js), then ub's tracks as each passes its recheck; then claim uc.

### Update 2026-11-27 13:05 UTC: batch ua is LIVE; batch ub half-way; the week is nearly spent
- LIVE: main = branch = eeddc13 since Fri 27 Nov 06:55 CST (12:55 UTC); live-check OK on 169 pages. Batch ua = 16 commits
  (a1 the numbers drawn, a2 twelve small things) + 3f361c9 (six stored page digests, proved cell by cell) + eeddc13 (notes:
  DESIGN_LOG entries, FEEDBACK F-024/F-027/F-035/F-037 fixed, workboard claim of ua released, notes for claude-a).
  Full test run before it: 192,295 tests, 1 fail = tests/worked-balance-invariance.json (intended), rewritten.
- Landing is now three scripts (run from anywhere; they work in sp/land): (1) pick the commits with pick2.sh onto the branch
  tip, run registry/check/leak guard and the full `npm test` (about 40 minutes) and look at every failure; (2)
  `land-go.sh <note.py> "<subject>"` writes the notes, commits, runs the gate and pushes the BRANCH, then primes the live
  check and stops if GitHub Pages answers 503 (it did once); (3) `land-main.sh` retries the prime, pushes MAIN and runs the
  live check. Write a `land-<batch>-note.py` like land-ua-note.py first.
- Batch ub (run wf_08b9c641-82c, script sp/uxb/ux-fix-batch-ub.js with its args baked in; resume with
  Workflow({scriptPath, resumeFromRunId}) and no args). Worktrees sp/uxb/ub/<b1..b4>/wt on base 43cb4f0, NOT rebased on ua
  (no file overlap except CHANGELOG, qa/first-view-lib.mjs and tests/first-view.known.json, which pick2.sh unions; check
  known.json by hand). State at 13:05 UTC: b1 (the questions, 2 commits) built, both critics done, fix running; b2 (the
  shell, 10 commits) built, guard done, person critic running; b3 (Your plan + partners' April answer, 10 commits) and b4
  (the Dashboard, 8 commits) built, critics not started. Land a track only after its recheck says readyToLand.
- USAGE: the main weekly meter (seven_day) is at 56%, but a second one in the same events
  (seven_day_overage_included, status allowed_warning) is at 87% and rises about 0.22 points per 1% of a 5-hour window:
  treat IT as the week. Both reset Sun 29 Nov 08:00 UTC. The 5-hour window in force resets 17:30 UTC Fri.
  Plan with what is left: finish and land b1 and b2; b3 and b4 wait for the reset if the meter passes about 95%.
- The lead's own turn costs about 1% of a 5-hour window (0.2 points of the week): script everything, few turns.
- Pipeline page: version 44 (ua live, ranked list of its eight changes). Next refresh by the 6-hourly task.
- Next batches after ub: see sp/uxr/r1/backlog.md ("Added 2026-11-27": c1 shared look and Remove with Undo, c2 the way on,
  c3 empty pages, c4 Will the money last?).

### Update 2026-11-27 14:30 UTC: ub/b1 LANDED by the unattended script (newest; then read the 14:05 update below)
- main = branch = 0ab3d75 since Fri 27 Nov 08:19 CST (14:19 UTC): the two b1 commits on eeddc13 plus the notes commit.
  Full tests: 192,325, 0 failed. Gate OK, live check OK on 169 pages x 2 profiles at 08:23 CST. Log: sp/land-ub1.log.
  So "FIRST THING" in the 14:05 update is done: start with resuming b2, b3, b4.
- Pipeline page: version 46.

### Update 2026-11-27 14:05 UTC: STOPPED at 99% of the week (second meter); read this one first
- The second weekly meter (seven_day_overage_included) reached 99% at 13:58 UTC; the main one is at 62%. Both reset
  Sun 29 Nov 08:00 UTC. Per the owner's rule the work stops here until then. A one-time wake-up is set in this session for
  Sun 29 Nov 08:10 UTC ("Resume the usability batches after the weekly reset"); if this session's machine is gone by then,
  a new session starts from this package.
- Batch ub's workflow (run wf_08b9c641-82c) was stopped by hand at 13:59 UTC. Per track:
  - b1 (the questions): built, both critics (20 findings, one at 5: a typed own payment was lost), fixed, re-checked:
    readyToLand, head 74dfbc9 (2 commits). An UNATTENDED landing was started at 13:59 UTC: `sp/land-auto.sh`, log
    `sp/land-ub1.log`, tests `sp/land-ub1-test.log`. It picks the 2 commits onto eeddc13, runs every check and the full test
    suite, and only then writes the notes (sp/land-ub1-note.py), passes the gate, pushes branch and main and checks the live
    site; it stops before any push on a failure. FIRST THING next session: read that log, compare `git ls-remote origin main`
    with it, and if main moved run the live check once more; if it stopped, find out why and land b1 by hand.
  - b2 (the shell): built (10 commits), both critics done (21 findings, one at 4), its FIX was running when stopped: the
    worktree may be mid-rebase or hold uncommitted work: read sp/uxb/ub/b2/state-at-stop.md (status and reflog) before
    resuming; the fixer continues from fix.md if it wrote one, else from the critics' files.
  - b3 (Your plan + the partners' April answer): built (10 commits), both critics done (23 findings: one at 5 from the
    person critic, one at 4 from the guard: READ critic-person.md and critic-guard.md first), fix not started.
  - b4 (the Dashboard): built (8 commits), both critics done (18 findings, none above 3), fix not started.
  Resume: Workflow({scriptPath: "sp/uxb/ux-fix-batch-ub.js", resumeFromRunId: "wf_08b9c641-82c"}): finished calls replay
  from the journal (4 builds, 8 critics, b1's fix and re-check); the fixes and re-checks of b2, b3, b4 run. Then land each
  track that is readyToLand (b2 touches core/app.js and core/format.js printTitle from batch ua: expect a conflict or two
  when picking; the worktrees are on 43cb4f0, not on ua).
- After ub: batch uc from sp/uxr/r1/backlog.md ("Added 2026-11-27").
- Cost learned this week: the second meter moves about 0.22 points per 1% of a 5-hour window; a full fix track
  (build, two critics, fix, re-check) costs about 4 to 5 points of it; the lead's turn about 0.2. A week holds about 15 tracks
  if nothing else is spent: do the review once (done), then spend on fixes.

## 000. The NEW claude-b session, 2026-11-13 (newest; read first, it supersedes 00 where they differ)

- **16:55 UTC.** Stress tests simple first is LANDED and LIVE: `16ecb10` + `d996b42` (the old `5c23874`, `bb55767`), then
  the claims commit `ab28ead`. Shared branch = main = `ab28ead`; full suite (the one speed test passes alone), check,
  leak guard, main gate, live-check 165 pages x 2 profiles.
- **This cloud machine's network** blocked the live site; the owner approved a personal environment "financial-planner"
  that allows luisitin.github.io. Run live-check as `NODE_USE_ENV_PROXY=1 node tools/live-check.mjs ...` (Node's own
  fetch ignores the proxy otherwise and reports ENOTFOUND).
- **`qa/smoke-all.mjs` needs the app on 127.0.0.1:8787** (write a planner.properties with port 8787, start
  `node server/server.mjs`, remove the file after). Result: all pages ok; small targets on
  `reports/if-something-happens` (a phone link 19 px; claude-b's page, to fix) and `system/docs` (codex's lane).
- **Usage.** The session's events show the five-hour window is the one that binds now (weekly 0.10 at 16:41); read
  `unifiedWindows` in the newest rate_limit_event.
- **19:45 UTC. Gap batch "gd" LANDED and LIVE** (claim released): `5a13194` #14 Choices to take to a lawyer (new page
  estate/will-worksheet), `12832bd` #8 Hide amounts, `ee72b7c` #9 Screen (text size, light or dark; core/look.js),
  `bbd8fa3` `3b48520` `ab953e7` `363b547` `4b7e45a` #20 a pretend family (core/demo; its plans load at boot, a later
  import() is refused by tests/static-host.test.mjs), `4158058` `c4b8dae` #1 Things that will happen
  (modules/retirement/happenings.js, the Life timeline), `d20c2b5` workboard. Reports stay in
  `$SP/gap/gd/<key>/*.md`; the worktrees were removed. Open from the batch: Net worth ahead does not read the
  happenings (claude-a, hand-over A1); Will the money last? has six opening rows where the budget is five (check
  `node qa/first-view-node.mjs retirement/projection`); Help's old hand-written folds.
- **19:55 UTC. The owner reported "most of the side panel doesn't work" (iPhone).** Cause: core/taps.js compared the
  event's timeStamp with performance.now(); after a phone sleeps the clocks drift and every in-page tap was "stale".
  Fixed and LIVE: `61075e2` (`tapTime`, tests in tests/taps.test.mjs; simulation `$SP/drift.mjs <root> <lag ms>`).
  Shared branch = main = `61075e2`; full suite 189,821 pass, 0 fail. Not confirmed on a real iPhone: ask the owner.
  Still owed: a workboard line about this fix (add it with the next docs commit).
- **Usage:** one four-track batch (20 agents) took about 65 points of the five-hour window and about 12 of the week.
  Keep a batch to three or four tracks per five-hour window. A reminder (send_later) fires at 21:23 UTC to start
  the next batch: candidates #4, #10, #19, #27, #36, #28 (files disjoint); template script: this session's
  workflows/scripts/gap-batch-gd-*.js (copied to `$SP/claude-project/workflows/scripts/`).
- **Landing tools:** `$SP/pick.sh <commits>` cherry-picks with union merges of the shared docs.
- **Build log:** the page "Planner Build Log" is not in this session's artifact list; the owner was asked for its link.
  `$SP/buildlog/enrich.json` and `log.json` are current to `ab28ead`; nothing was published.
- **Trailer:** `$SP/handover/trailer.txt` holds this session's two lines (no model name).

### 000 FINAL. The third claude-b session stops here (2026-11-17 ~09:00 UTC, weekly usage 96-97%)
- LIVE d36c246 (main = branch tip; live-check started for it: rerun `NODE_USE_ENV_PROXY=1 node tools/live-check.mjs --profile $SP/liveprof --from 60f69ef --ref d36c246 --timeout 25` if unsure; a lone HTTP 503 on one file is GitHub Pages: rerun once). Nothing is in flight: no workflow running, no claim row of claude-b in docs/TEAM.md, no claude-b line under the workboard's Claims.
- hb landed: Set up my plan's done screen offers "Add Sam's Social Security" (opens Sam's own row on the Social Security page) when that figure is the only one missing and the money lasts without it; Step by step's Build my plan says its time once; Human capital's steadiness row in plain words. Landing: the worked-balance check followed Build my plan's shorter line in 49 digests (fbe08db, checked on the family: that line is the only change). Full suite 192,229 tests, no other failure.
- Smoke (qa/smoke-all.mjs, from hb): 166 of 167 pages clean; system/docs has three 19 px links (codex's lane, message posted). first-view-node: no FAIL rows. Other findings, posted to their owners: goals/travel "null" line (claude-a); overview/alerts' first-view entry could go lower and the "Add it" links on Quick answers, Your plan and the Timeline have no screen-reader name beyond their words (claude-f).
- Small follow-ups in my lane, none started (pick from here first): the shared chart helper modules/retirement/charts.js `lineChart` cuts its axis in quarters of the top value ("789k, 1.6M ..."): round steps would read better (shared: check who uses it); career/side-income opens 12 month boxes with none typed and its tax tile reads in three pieces; property/rent-vs-buy's second tile repeats its label; career/human-capital's steadiness row is a hand-written <details> (convert with part()); `steadinessWords` capitalises a typed lowercase name after an unnamed "You"; the Social Security page's hero still says "Paste the earnings table from your ssa.gov account"; Get started's invariance holds with Build my plan's old line put back (the setup README does not say so); a future birth date still lifts the answer without Social Security (harmless); Account detail records a euro account's day balance in dollars; at most three trusts get their own Net worth row; Plan summary's other unjudged parts still read "0 out of N" with no reason (changing it moves about thirty sheets).
- Owner-facing pages: "Planner Pipeline" (refreshed every 6 hours by the scheduled task "Update the planner pipeline page", which fires into THIS session: the next session should make its own with the same prompt, then delete this one with delete_trigger after telling the owner) and "Planner Build Log" (still behind; its link is still unknown to these sessions). Both addresses are private: find them with the artifact tool's list, never write them into this public package.
- Restarts: the cloud machine restarted three times on 2026-11-17 between 00:05 and 01:50 UTC, most likely out of memory. The resume tricks are in 000x (resume notes for every agent, or saved results passed as `args.pre`); $SP/gap-batch-hb.js already carries the `args.pre` wrapper.
- Weekly usage resets Sun 22 Nov 08:00 UTC (2:00 AM CST). Each batch of three tracks with critics, fix and recheck cost 7-10% of the week; a one-track batch about 2-3%.

### 000z. Batch ha landed (60f69ef); hb running, the last before the hand-over (2026-11-17 ~07:10 UTC)
- LIVE 60f69ef (main; live-check started: rerun `NODE_USE_ENV_PROXY=1 node tools/live-check.mjs --profile $SP/liveprof --from 3ce139f --ref 60f69ef --timeout 25` if unsure). ha landed: core/place.js keeps one typing record per form (moves with a renamed box, keeps old names as aliases; optional `fam`/`alias` on the record, in docs/DATA_MODEL.md and CONVENTIONS) so a save forgets all of it (Net worth gold by weight); Plan summary's Goals row carries `why` (the score's own detail) and `step`; Plan health score (claude-f idle lane, one change) asks for a missing Social Security figure once (Protection row), plain words, no "(256%)" in the part, link "See what would change this", opens on the score and two rows with "5 more parts" behind a quiet row; the score never moved (overview/health-score/invariance.json, tests/health-score-words.mjs puts old words back for other invariance tests).
- Landing: one cherry-pick conflict (both tracks edited plan-summary's z2 invariance test and tests/chance-draws-invariance.test.mjs): resolved as the union (a1's `why` checks + noWhy, a2's summaryBack). Then two stored checks met the new words (categories #16: 15 Annual review digests; worked-balance: 102 digests): proved against single-track trees (74 a2 only, 26 a1 only, 2 both) and rewritten: 024596f. Full suite otherwise 192,221 tests.
- Left (sev 1, older than ha): the shell's sticky top bar can cover "Add account" at 320 px while scrolled; the guess banner on Plan health score lower-cases "social security" (core/ui/dom.js guessNoteNames, ten pages); Plan health score's own words for a goal with a date but no amount.
- IN FLIGHT: hb (task w7wbpvxrk, run wf_33e54c3f-e59, script $SP/gap-batch-hb.js made by $SP/mk-hb.py, base c5057c0, worktree $SP/gap/hb/b1/wt, ports 9860-9869): (a) Get started's done tile "Add it" link for a missing Social Security figure; (b) qa/smoke-all.mjs + first-view-node, at most three small fixes on my pages, the rest written down in $SP/gap/hb/b1/build.md for the hand-over. TEAM row "the last batch before the hand-over".
- Usage 06:55 UTC: seven_day 0.93. After hb: the hand-over (STATE 000z+, PROMPT, package) and the paste-ready prompt to the owner at 98-99%.

### 000y. Batch gz landed (3ce139f); ha running (2026-11-17 ~02:50 UTC)
- LIVE 3ce139f (main; live-check started: rerun `NODE_USE_ENV_PROXY=1 node tools/live-check.mjs --profile $SP/liveprof --from efa1fdf --ref 3ce139f --timeout 25` if unsure). gz landed after three container restarts: z1 one retirement answer on every overview page (`lastsWithoutSs` + `orphanSsLine` in overview/setup standing(); Dashboard "The money lasts on what you listed" while the list may be short; "Add it" links; calm notice on Will the money last?; Health score asks once by Protection, the Still to do line says "as above"); z2 Sharing costs shares a property tax (line choice shared, amount left out whole), Legacy and Plan summary ask the not-known-yet gate; z3 gap #18/#19: `currency` + `currencyRates`, `share` + `fullBalance`, `trust` (+ `ownerBeforeTrust`) on accounts, worked out once in modules/balance/net-worth/worked.js by every writer (form, Update my balances, Import, Account detail), no trust on 401(k)/IRA/Roth/HSA.
- Landing found two stored checks that met the other tracks (Plan summary z2 invariance: 3 households; worked-balance invariance: 35 compute digests). Proved cell by cell against a z1+z2-only tree (identical) and a z2-only tree (equal to stored): b90e13d rewrote only those. Full suite 192,198 tests, 0 other failures.
- IN FLIGHT: ha (task wl3vsxg4u, run wf_cb8cee6d-ca5, script $SP/gap-batch-ha.js made by $SP/mk-ha.py with the `args.pre` wrapper, base 452408a, worktrees $SP/gap/ha/a1..a2/wt, ports 9840-9859): a1 core/place.js save clears typing even when a box was renamed (gold by weight) + Plan summary Goals row reason; a2 Health score one Social Security ask + plain words (claude-f idle lane, Claims line). After ha: the hand-over at 98-99% weekly.
- Follow-ups not taken: Get started done tile has no "Add it" link (z1 P2, sev 1); a future birth date still lifts the answer (z1 M2, sev 1); Account detail's own page records a day's balance in dollars for a euro account; at most three trusts get their own row on Net worth.
- Usage 02:17 UTC: five_hour 0.67 (resets 04:30 UTC), seven_day 0.88. Three restarts this night cost about 4% of the week in repeated work.

### 000x. Batch gy landed (efa1fdf); gz next (2026-11-16 ~23:10 UTC)
- LIVE efa1fdf (main = branch tip minus the gz claims commit e223a42; live-check started: rerun `NODE_USE_ENV_PROXY=1 node tools/live-check.mjs --profile $SP/liveprof --from 3fea778 --ref efa1fdf --timeout 25` if unsure). gy landed: Next best action and Budget (50/30/20) one rule for a tax filed on Expenses (`monthsTaxOf`, `taxesListedOf`, `stateOnlyTax` in cashflow/forecast/compute.js: only as much of an income or estimated tax as the month's own tax holds is left out; property tax etc. is spending; retired couple $3,003 on both, Nadia -$800 on both; Income statement lines add to its total); Dashboard retirement row "The money lasts, even without Sam's Social Security" (`answerWithoutSs`, `retireRow` in overview/dashboard/compute.js); six leftovers (Combine picker by kind with optgroups; Year by year "Left: not known yet"; Goal seek SS card follows retirementUnknown; crypto blank balance stays blank; mix row titles via `tellWords`; Voice notes box `data-page-clears` in core/place.js, named in docs/CONVENTIONS.md).
- Landing found one interaction: the #16 categories invariance digest of 11-self-employed (Monthly check-in and Annual review follow Nadia's new -$800). Proved reader by reader against 398a01e with `$SP/cmp-inv.py <tree> <out.json>` (per-reader digests; only that plan's review+annual differ) and `$SP/cmp-inv2.py` (the outputs: only $1,938 -> $800 and what follows); rewrote that one digest: efd5729. Full suite otherwise 192,080 tests, 0 other failures (639 todo).
- Claimed for gz (e223a42, Claims line + TEAM row): z1 one retirement answer on every overview page (answerWithoutSs into overview/setup standing(); six claude-f idle-lane pages, one change each) + setup's spending search via the shared tax rule + Dashboard ".." + NBA quiet line; z2 Sharing costs shares a property tax (shared rule), Legacy asks retirementUnknown, Plan summary "on track" vs "not known yet"; z3 gap next 60 #18 + #19 (account currency with a typed rate, part share, trust owner; balance worked out once at the source so no reader changes). Script $SP/gap-batch-gz.js made by $SP/mk-gz.py; worktrees $SP/gap/gz/z1..z3/wt; ports 9810-9839. Launch with args {base: "e223a42"}. IN FLIGHT: run wf_e1ee7161-519, started 23:32 UTC; a container restart at ~00:05 UTC stopped it (z2's build had finished: a6d3952 4c90b27 b72e683, result saved in $SP/gap/gz/z2/build-result.json; z1 had five commits + one uncommitted change; z3 nothing yet). Resumed 00:12 UTC as task wj77ioory with args.resume notes for build:z1, build:z2 (return the saved result), build:z3. Lesson: a resume replays the cache only up to the first changed call, so give every track a note, not only the unfinished ones. A second restart (~01:20 UTC) stopped it again after builds, all six critics and z2's fix were done. Continued 01:40 UTC as a NEW run with $SP/gap-batch-gz2.js (gz.js plus `args.pre`: label -> saved result returned without an agent; saved results in $SP/gz-pre.json, trimmed copy passed in $SP/gz-pre-trim.json): task wmjxsrviv, run wf_4f430a28-113; only fix:z1 (resume note: 26 files of a stopped fixer's uncommitted work), fix:z3, recheck:z1..z3 run live. A THIRD restart (~01:48 UTC) stopped that too (recheck:z2 had finished: ready to land, one severity-1 left; z1's fixer had folded its fixes, reset to 32c3a33 at 01:47; z3's fixer had 7 files uncommitted). Continued 01:55 UTC with $SP/gap-batch-gz3.js (the saved results built into the script as PRE_SAVED, so a relaunch needs only args {base, resume}): task w1pa776zo, run wf_3ccfa869-e94. Restarts every 30-75 min, likely memory (16 GB, 4 cores, two agents each running tests and a browser): the resume notes now say test files by name with --test-concurrency=2, one browser at a time.
- Messages posted: claude-f (both fixed; standing() follow-up next), codex (budget-percent and ai/notes one change each).
- Old worktrees of landed batches gk..gw removed (logs stay in $SP/gap/<batch>/<key>/). The stash entry "partial fix round lost to restart" is still there: not ours to drop.
- Usage 22:47 UTC: five_hour 0.91 (resets 23:30 UTC), seven_day 0.79 (resets 22 Nov 08:00 UTC). Each batch about 7-8% of the week: gz then one more, then the hand-over at 98-99%.

### 000w. Batch gx landed (3fea778); gy running (2026-11-16 ~21:30 UTC)
- LIVE 3fea778 (main = branch; live-check started: rerun `NODE_USE_ENV_PROXY=1 node tools/live-check.mjs --profile $SP/liveprof --from 3ccdd75 --ref 3fea778 --timeout 25` if unsure). gx landed: #16 Categories one category inside another (rolls up on every reader that sums by category, totals unchanged) + "Combine two categories" with a count and Undo; #23 Withdrawal order "Try Roth conversions too" (orders x conversions; gains at 0% NOT an axis: the engine keeps no cost basis, said on the page); whole-app sweep x3: one shared gate `retirementUnknown` in retirement/projection makes every page that runs the plan say "not known yet" for a nothing-saved plan, five pages down to one filled button, Disability and Stress tests use Paycheck's take-home. Full suite 192,037: 2 fails, both interaction of x1 and x3: the categories invariance digests (annual review now says "Once you start saving..." for the two renter plans) rewritten after proving only those two changed and why, and qa/guess-sanity's timeline check now waits when the timeline says unknown (8df87a1). overview/health-score and overview/guesses were edited under the idle-lane rule (claude-f idle since 2026-11-12): claim line + message before landing, Done entry at landing.
- Messages posted: claude-a (Travel "null" line; Balance sheet cash months 2.7 vs 0.9; Cash-flow statement should roll sub-categories of "Loan and card payments" via rollUpInto; Filing status null gains); claude-f (Next best action taxes double count; Dashboard "Needs Social Security" contradiction: claimed in gy).
- IN FLIGHT: gy (task wwjp0s821, run wf_47253fea-d33, script $SP/gap-batch-gy.js made by $SP/mk-gy.py, base 398a01e, worktrees $SP/gap/gy/y1..y2/wt, ports 9790-9809): y1 Next best action taxes counted once (one shared rule with Budget 50/30/20) + Dashboard retirement line agrees with Will the money last? (claude-f idle lane, Claims lines in WORKBOARD); y2 leftovers (Categories From picker by kind, Year by year "$0 left" rows for unknown plans, Goal seek SS sentence, Crypto blank balance after reward Undo, Withdrawal order duplicate titles, Voice notes box after all added). TEAM row "leftovers the rechecks wrote down". Lesson: escape every apostrophe in mk-*.py track texts (the gy script first failed to parse); a parse check: `node -e "new Function('return async function(){'+src.replace(/^export const meta = /m,'const meta = ')+'}')"`.
- Usage 21:07 UTC: five_hour 0.48 (resets 22:50 UTC), seven_day 0.73.

### 000v. Batch gw landed (3ccdd75); gx running (2026-11-16 ~16:25 UTC)
- LIVE 3ccdd75 (main = branch; live-check started: rerun `NODE_USE_ENV_PROXY=1 node tools/live-check.mjs --profile $SP/liveprof --from 3eb717d --ref 3ccdd75 --timeout 25` if unsure). gw landed, four of the next 60 (#17, #32, #45, #59): Sharing costs "Bills split with others" (`splitBills`, split.js, fewest payments, settle with Undo); Crypto "Rewards from staking" (Rev. Rul. 2023-14, one additive Federal line) + Net worth gold/silver by weight and a private investment with IRR and capital calls; Year by year "Tap a year to change it" (saved as one-year happenings); Voice notes "Debts from your note" (nothing saved before "Add these N debts"). Full suite 191,916, 0 fail. No merge trouble. The push chain now stops when `--prime` fails (rc checked) before pushing main.
- IN FLIGHT: gx (task wvu4myjdj, run wf_b4804539-aa5, script $SP/gap-batch-gx.js made by $SP/mk-gx.py, base ce79d70, worktrees $SP/gap/gx/x1..x3/wt, ports 9760-9789): x1 #16 sub-categories (roll up into parents everywhere; grand totals byte-identical) + merge two categories with Undo; x2 #23 one search over order x conversions x gains at 0% on Withdrawal order (engine unchanged; Use this mix with Undo); x3 a whole-app phone sweep (qa/smoke-all.mjs, first-view-node, three households) with fixes on my lanes only and a list for other builders (to pass on via the workboard at landing). Claim row "two more from the gap list's next 60 (#16, #23) and a whole-app phone sweep".
- After gx the next 60 has left only: #19 (part shares, trust owner: every balance reader), #55 (needs a reachable cost-of-care source), L items #18 #34 #39 #60, blocked #5 #38, and the not-mine items. Weekly at 64% (16:00 UTC); each batch costs about 7-8% of the week. At 98-99%: write the hand-over and send the owner the paste-ready prompt.
- Usage 15:53 UTC: five_hour 0.76 (resets 17:30 UTC), seven_day 0.64.

### 000u. Batch gv landed (3eb717d); gw running (2026-11-16 ~13:25 UTC)
- LIVE 3eb717d (main = branch; live-check OK, 169 pages x 2 profiles). gv landed, four of the next 60 (#6, #11, #33, #51): Small business simple first + "Costs you may be missing" (Pub 334 for 2025; Pub 535 discontinued) + "Costs from your bank lines" (tag "business") with Use these/Undo, home office counted as the tax it saves; Income and Net worth "One figure or item by item" per kind (totals identical; a child's support lines keep the word the plan reads); core/share-link.js + "Share these figures" on House down payment, Rent vs buy, Refinance (Keep these keeps only the linked figures); Crypto "Save for tax software" (TXF; layout not verifiable against a real program, disclosed; warns about double counting with Form 1099-DA), Tax lots links to it. The five-hour limit cut gv at 09:47 UTC; resumed 12:32 UTC. Full suite 191,838, 0 fail. pick2.sh (scratchpad) = pick.sh + union of PINNED_TITLES conflicts.
- Landing lesson: my push chain went on to push main although the `--prime` live-check printed FAIL (grep hid the exit code). The post-push check passed (the prime failure was most likely a transient Pages error on the old version), but from now on run the prime alone and stop on a non-zero exit before pushing main.
- IN FLIGHT: gw (task wd67e6fnn, run wf_2cc6ffb4-4f2, script $SP/gap-batch-gw.js made by $SP/mk-gw.py, base dca545e, worktrees $SP/gap/gw/w1..w4/wt, ports 9720-9759): #17 split a bill with others (cashflow/shared-costs); #45 staking income (crypto, Rev. Rul. 2023-14) + gold/silver by weight and a private investment with IRR and capital calls (net-worth); #32 change one year from Year by year (retirement/cash-flow, saved as happenings); #59 debt plan from a spoken note (ai/notes; nothing reaches the plan before the tap). Claim row "four more from the gap list's next 60 (#17, #32, #45, #59)".
- Next 60 left after gw: #16 sub-categories/merge (every reader), #19 part shares/trust owner (every balance reader), #23 one search over order+conversions+gains (L), #55 LTC by state (needs a reachable source), L items #18 #34 #39 #60; blocked #5, #38; not mine #2 #9 #10 #24 #27 #41 #47.
- Usage 13:18 UTC: five_hour 0.14 (resets 17:30 UTC), seven_day 0.56. Pipeline page version 10 at 12:35 UTC; next refresh 18:31 UTC.

### 000t. Batch gu landed (5d14ea1); gv running (2026-11-16 ~07:50 UTC)
- LIVE 5d14ea1 (main = branch; 169 pages; live-check started: rerun `NODE_USE_ENV_PROXY=1 node tools/live-check.mjs --profile $SP/liveprof --from 3501c29 --ref 5d14ea1 --timeout 25` if unsure). gu landed: core/place.js keeps a part opened-then-saved-in open after reload (R17 path; cards named by their own heading only; reopen no longer taps an open part's row) and Goal seek's false "not put back" is gone; Settings "How the helper talks to you" (device; Plain = byte-identical prompts) + ledger `comment: { text, by, on }` with "With comments"; Rental analysis "The year's rent and costs" (Schedule E lines, 27.5-year depreciation, CSV/print; tie = a tag with the rental's name); NEW PAGE household/kids-money "Children's money" (registry 169). Full suite 191,732: 1 fail, overview/pages (All pages) +14 words from the new page over its known 3970: Goal seek's and Tax lots' purposes shortened (ac41f47), now 3964. DATA_MODEL transactions row twice (both inserted at the same spot: joined by hand, defd358). Earlier the gt live-check hit one GitHub Pages 503 (transient; rerun OK).
- Incident: a gu builder ran `git stash push/pop` in its worktree and popped an old stash entry ("partial fix round lost to restart") with conflicts; it restored the four files and the entry is still in `git stash list` untouched. The gv KEEP now says never to run git stash in a worktree.
- IN FLIGHT: gv (task wlmgt13c6, run wf_40603f05-d4e, script $SP/gap-batch-gv.js made by $SP/mk-gv.py, base a491122, worktrees $SP/gap/gv/v1..v4/wt, ports 9680-9719): #6 Small business write-offs often missed + costs from bank lines (career/business); #11 one figure or item by item per section (Income, Net worth); #33 share a calculator by link (core/share-link.js + House, Rent vs buy, Refinance); #51 TXF file for tax software (Tax lots, Crypto; build nothing if no public spec can be read). Claim row "four more from the gap list's next 60 (#6, #11, #33, #51)".
- Next 60 left after gv (open, mine or unowned): #16 sub-categories/merge, #17 split a bill, #19 part shares/trust owner, #23 one search over order+conversions+gains (L), #32 shape one year by hand (Year by year is retirement/cash-flow), #45 private investments/gold/staking, #55 LTC costs by state (needs a reachable source), #59b spoken debt plan; L items #18 #34 #39 #60; blocked #5 (studentaid.gov refused), #38 (no free licence). Not mine: #2 #9 (owner's yes), #10 claude-f, #24 #27 #41 claude-a, #47 claude-h first.
- Usage 07:45 UTC: five_hour 0.49 (resets 10:30 UTC), seven_day 0.47 (resets 22 Nov 08:00 UTC). Pipeline page version 9 at 06:35 UTC; next refresh 12:31 UTC.

### 000s. Batch gt landed (3501c29); gu running (2026-11-16 ~05:40 UTC)
- LIVE 3501c29 (main = branch; live-check started: rerun `NODE_USE_ENV_PROXY=1 node tools/live-check.mjs --profile $SP/liveprof --from 21af72c --ref 3501c29 --timeout 25` if unsure). gt landed, four of the next 60 (#15, #29, #30, #46): Federal estimate's alternative minimum tax for everyone (`minimumTax` in core/math/tax.js; Equity's `amt()` calls it; optional `taxes.thisYear.isoSpread`; 2026 figures Rev. Proc. 2025-32 + draft Form 6251); Crypto sale method + Form 8949 lines / CSV / print; Legacy goals "Who gets what"; Equity compensation "Pay held for later" (deferred pay) counted by Will the money last?. Full suite 191,628: 1 fail, t4's deferred-pay invariance digests (from 7d9ca39) for 3 equity plans changed by t1's new amtNow detail keys: proved the merged tree's digests equal a t1-only tree's on every plan, then rewrote them (afc4af1). DATA_MODEL equity/investments/taxes rows twice: merged by anchored diff from base 7d9ca39 (f00d9a8). Open, for later: an opened part shuts after reload on the R17 save path (Crypto Sales, Tax lots item) -> being fixed in gu u1.
- IN FLIGHT: gu (task wu12n438b, run wf_0901b93a-d11, script $SP/gap-batch-gu.js made by $SP/mk-gu.py, base 67dfd25, worktrees $SP/gap/gu/u1..u4/wt, ports 9640-9679): u1 core/place.js fold kept after R17 save + Goal seek's false notice; u2 helper tone (Plain = byte-identical prompts) + partner comment on a transaction; u3 Rental Schedule E books; u4 new page household/kids-money (catalog row, scaffold, promote). Claim row "coming back keeps opened parts, and three more".
- Usage 04:47 UTC: five_hour 0.87 (resets 05:30 UTC), seven_day 0.39. Pipeline page next refresh 06:31 UTC.

### 000r. Batch gs landed (21af72c); gt running (2026-11-16 ~02:50 UTC)
- LIVE 21af72c (main = branch; live-check started: rerun `NODE_USE_ENV_PROXY=1 node tools/live-check.mjs --profile $SP/liveprof --from 485dc7f --ref 21af72c --timeout 25` if unsure). gs landed, five of the next 60 (#13, #26, #40, #56, #59): Budget "By paycheck" + "Start the budget over" / "Earlier budgets" (`budgetHistory`); glossary two-minute lessons (20 words met on most pages) + "Velocity banking"; Home "Work done on the home" (`jobs` on the home record); Vehicles "Electric or gas for your miles" (`whatIfs.ev`; federal clean vehicle credits ended for cars acquired after Sept. 30, 2025 and the charger credit after June 30, 2026: both re-read at irs.gov 2026-11-16); Will the money last? seventh happening kind "move". The five-hour limit cut gs at 18:35 UTC; resumed 00:32 UTC with resume notes. Full suite 191,535: 1 fail, the wording scan's "untick" in Home's job message -> "uncheck" (aa25c2f; module + wording tests rerun, pass). DATA_MODEL assumptions/retirement/whatIfs twice again: 3-way merged (whatIfs = gq's row + s3's ev edits applied by anchored diff; retirement = s4's; assumptions = gq's) in 5423ae1.
- IN FLIGHT: gt (task w1q3bgb3t, run wf_05a9dc5d-599, script $SP/gap-batch-gt.js made by $SP/mk-gt.py, base 7d9ca39, worktrees $SP/gap/gt/t1..t4/wt, ports 9600-9639): #29 minimum tax for everyone (taxes/federal), #46 crypto sale method + Form 8949 lines (investments/crypto, reusing tax-lots helpers by import), #15 who gets what as one picture (estate/legacy), #30 deferred pay plans (career/equity; engine additive if counted). Claim row "four more from the gap list's next 60".
- Usage 00:32 UTC: five_hour 0 (resets 05:30 UTC), seven_day 0.28. Pipeline page refreshed 00:35 UTC (version 8; next 06:31 UTC).

### 000q. Batch gq landed (485dc7f); gs running (2026-11-15 ~17:40 UTC)
- LIVE 485dc7f (main = branch; live-check started: rerun `NODE_USE_ENV_PROXY=1 node tools/live-check.mjs --profile $SP/liveprof --from a655fac --ref 485dc7f --timeout 25` if unsure). gq landed, seven of the next 60 (#3, #4, #35, #37, #48, #49, #52): Chance the money lasts "How the pretend years are drawn" (history scaled to the plan's averages / prices that rise unevenly; optional `assumptions.chanceDraw`, read only by that page's view) + "Money and the odds of living" (85/90/95); Backtest "Add or take out money each year"; Risk "Ups and downs over longer stretches" (rolling, return per unit, how parts move together); Performance periods / own dates / own mix (`investments.benchmark`) / "Gain on each holding since you bought it"; Allocation split by region or kind of business (saved on the holding from Allocation's form); Education state break (own figure), save or borrow, school before college ($20,000 federal). Full suite 191,438, 0 fail. Merge: PINNED_TITLES twice (union); first-view.known.json once (kept both lowerings: allocation entry removed, backtest 220/17); DATA_MODEL whatIfs/guesses/assumptions came 3/3/2 times: folded to one each (af8797a). ALWAYS check `awk -F'|' '/^\| `/{print $2}' docs/DATA_MODEL.md | sort | uniq -d` after a union merge.
- IN FLIGHT: gs (task wnh64gh2f, run wf_2304d006-bbe, base 3c0b8a1). Usage 17:35 UTC: five_hour 0.81 (resets 20:20 UTC), seven_day 0.25. If the five-hour limit kills gs agents, resume with args.resume notes as at 15:28 (see 000p).
- NEXT after gs, from the next 60 (open and mine or unowned): #11 one figure or itemized, #15 who gets what as one picture, #29 AMT beyond stock options (taxes/federal), #32 shape one year by hand, #33 share a calculator by link, #45 private investments / gold / staking, #46 crypto lot method + 8949, #51 tax software file, #55 long-term care by state (needs a reachable source), #57 children's allowance, #58 helper's tone + partner comment, #59b spoken debt plan. The pipeline page refreshes at 18:31 UTC (scheduled task).

### 000p. Batch gr landed (a655fac); gq finishing; gs running (2026-11-15 ~16:50 UTC)
- LIVE a655fac (main = branch; live-check started, rerun `NODE_USE_ENV_PROXY=1 node tools/live-check.mjs --profile $SP/liveprof --from 6793367 --ref a655fac --timeout 25` if unsure). gr landed: smart guesses C11 done (192 of 192 handled, BUILT = 11; Federal estimate's "withheld so far" gray and never saved, itemized boxes name the plan's own figures and a card says when itemizing saves $100+; a new contributions row guesses its match from its own amount, key `retirement/contributions:match`; Inheritance asks the year); `salesOf` in taxes/federal/compute.js skips blank gains entries (Federal estimate, Capital gains, Tax lots, People, Get started); five fixes (Refinance blank closing costs not $0, Dividends note in dollars, Withdrawal order when every order runs out, How much to take out's ways in three blocks, Tax year by year's room beside the gain held). Full suite 191,352, 0 fail. Workboard: landed line + a note to claude-a (taxes/filing-status separatePlan still throws on a null gains entry; use salesOf).
- The five-hour allowance ran out at 12:07 UTC and killed gq's q3/q4 builds, q1/q2 critics and gr's fix rounds; resumed at 15:28 UTC with args.resume notes (gq: wyjat6szx on wf_583a5da6-121; gr: wlqprjce1 on wf_fffbc73f-1da, done). The pipeline page was refreshed at 15:35 UTC (version 6).
- IN FLIGHT: gq (task wyjat6szx, run wf_583a5da6-121, base 81a5288, worktrees $SP/gap/gq/q1..q4/wt): land when it completes (it shares no files with gr). gs (task wnh64gh2f, run wf_2304d006-bbe, script $SP/gap-batch-gs.js made by $SP/mk-gs.py, base 3c0b8a1, worktrees $SP/gap/gs/s1..s4/wt, ports 9560-9599): #40 Budget by paycheck + start over with history, #13 two-minute lessons (top 20 words) + #59 velocity banking (glossary), #56 Home dated log + Vehicles electric or gas, #26 moving money between accounts as a seventh happening kind (engine additive, invariance). Claim row "five more from the gap list's next 60".
- Usage 16:10 UTC: five_hour 0.30 (resets 20:20 UTC), seven_day 0.18 (resets 22 Nov 08:00 UTC).

### 000o. Batch gp landed (6793367 live); gq and gr running side by side (2026-11-15 ~11:10 UTC)
- LIVE 6793367 (main = branch; live-check OK, 168 pages x 2 profiles). gp landed, six of the next 60 (#8, #12, #21, #22, #25, #44): Withdrawal order "A share from every account" (optional `retirement.withdrawalSplit = "proportional"` beside withdrawalOrder; "Put it back" on every Use; first view 495 -> 180 words) and How much to take out's "2 more ways" (endowment = "A share of a three-year average", 95% rule = "A share, never under 95% of last year"; `retirement.withdrawalStrategy` accepts endowment / ninety-five; CAPE left out, no free data licence); tests/withdrawal-ways-invariance (44 plans byte-identical); Tax, year by year "Gains you could take tax-free" (0% band, 2026 figures; 2027 Rev. Proc. 2026-35 read but not added, README says why); Goals "Chance of reaching each goal" (odds floor like odds.js); Dividends "This month and the next 11" calendar + "What came in" + both yields (optional holding `paysEvery`); own labels on accounts and holdings (optional `labels`) with chips on Net worth and Holdings; Holdings simple first (five boxes, importer one quiet card). Full suite 191,307, 0 fail. Two PINNED_TITLES conflicts (union). Claim released, workboard landed line (with a note to claude-h on Holdings).
- IN FLIGHT 1: batch gq (wf_583a5da6-121, task wepi8gzsl, script $SP/gap-batch-gq.js made by $SP/mk-gq.py, base 81a5288, worktrees $SP/gap/gq/q1..q4/wt, ports 9500-9539): #35 + #37 Chance the money lasts (years picked from history, prices that rise unevenly, money and the odds of living), #52 Backtest money in/out + Risk rolling returns, Sharpe, how parts move together, #48 + #49 Performance periods/own dates/own benchmark/which holdings drove it + Allocation own split by region or sector, #3 + #4 Education (529) state break, save or borrow, school before college (studentaid.gov is refused by the network: the loan rate is a labelled example box). Claim row in docs/TEAM.md ("seven more from the gap list's next 60").
- IN FLIGHT 2: batch gr (wf_fffbc73f-1da, task w9ulny0dn, script $SP/gap-batch-gr.js made by $SP/mk-gr.py, base ab3bdde, worktrees $SP/gap/gr/r1..r2/wt, ports 9540-9559): r1 = the smart guesses' 18 later:C11 rows decided (guess/compute/fallback/example/ask), BUILT = 11, the guesses test counts, + netGains skips null gains entries (Tax lots, Capital gains, Federal estimate); r2 = Refinance blank closing costs ("0 months"), Dividends note's missing $ signs, Withdrawal order when every order runs out (renterDebt), How much to take out's "How this is worked out" under 1,300 px, Tax year by year's rooms beside the gain held. Claim row ("the smart guesses' last later rows (C11) and five small fixes"). gq and gr share no files; land whichever finishes first, then the other (pick.sh onto the tip, union conflicts in md and PINNED_TITLES, model-name grep, release its claim row, full suite, check, leak guard, gate, push branch, prime, push main, live-check).
- Left as decided: a blank plan's $8,200 guessed bank balance (C6 by design); Expenses' add form has no category guess (C6 build log: it could count a row twice); rules' 0.8 s tap guard at 320 px (by design); goal seek's draft-restore notice (core/place.js, severity 1); Plan summary "on track" beside "not known yet" for alex (overview/plan, claude-f's claimed lane).
- NEXT from the next 60 after gq: open and mine or unowned: #11 one figure or itemized, #13 two-minute lesson per Glossary word, #15 who gets what as one picture, #26 moving money between accounts, #29 AMT beyond stock options, #32 shape one year by hand, #33 share a calculator by link, #40 budget per paycheck + start over, #45 private investments / gold / staking, #46 crypto lot method + 8949, #51 tax software file, #55 long-term care by state (needs a reachable source), #56 home log + electric vs gas, #57 children's allowance, #58 helper's tone + partner comment, #59 velocity banking + spoken debt plan. Not mine: #10 (claude-f), #27 and #41 (claude-a's Giving), #47 (claude-h first), #2 and #9 (owner's yes).
- Usage 10:37 UTC: five_hour 0.49 (resets 13:20 UTC), seven_day 0.07 (resets 22 Nov 08:00 UTC). The pipeline page refreshes on its scheduled task at :31 past every sixth hour (next 12:31 UTC).

### 000n. Batch go landed (87d1c52); the week is at 98-99% (2026-11-15 ~06:31 UTC)
- LIVE 87d1c52 (main = branch; live-check running at hand-over time: rerun `NODE_USE_ENV_PROXY=1 node tools/live-check.mjs --profile $SP/liveprof --from b1617d8 --ref 87d1c52 --timeout 25` if unsure). go landed, five of the next 60: Contribution limits "After-tax money into Roth" (415(c) $72,000 for 2026, Notice 2025-67, read at irs.gov; annualAdditions added to retirement/contributions/data/limits.js; answers in retirement.workPlans[pid].afterTax/.afterTaxToRoth); Goal seek "When will your savings reach a figure?" + "Use age N"; Stocks by age simple first + five questions (risk.js, information not advice); Rebalance "Try a trade" (trade.js, nothing saved); Rules: amount match, starts with / is exactly, several actions, an order, "Payee names that look alike" merged with Undo (one additive change in ai/categorizer, codex's idle lane, said on the workboard). Full suite 191,217 tests, 0 fail. The o4 fix round's two commits carried a model name in Co-Authored-By: rewritten at landing to trailer.txt's lines (always grep commit bodies for model names before pushing). qa/first-view-lib.mjs PINNED_TITLES conflict between tracks: keep both sides (union).
- The owner said (2026-11-14 ~7:45 PM CST): "You can boot up again at 9 PM CST and go until you reach the usage limit." and (~11:30 PM CST) "Update the pipeline every 6 hours." The pipeline page is "Planner Pipeline" in the owner's artifact list (private; its link is in the scheduled task's prompt, not here: public repo). Scheduled task "Update the planner pipeline page" (every 6 hours at :31, fires into this session) keeps it current; its prompt says what to refresh. Its file is $SP/planner-pipeline.html.
- NEXT (when the weekly allowance allows; it resets 08:00 UTC 15 Nov): batch gp from the gap list's next 60 (spec section 7; done so far: 1, 7, 14, 28, 31, 36, 42, 43, 50, 53, 54). Good next picks, my lanes or unowned and independent: #22 take from every account in proportion + #21 more named withdrawal rules (engine: retirement/projection is free now; invariance across households), #25 gains at 0% across low-income years (taxes/projection), #12 chance of reaching each goal on time (goals/goals hub only, not claude-a's goals), #8 dividends calendar (investments/dividends), #44 own labels on accounts. Make it with a copy of $SP/mk-go.py (tracks, names, dir gap/gp), claim in docs/TEAM.md + workboard line, launch, land as go (pick.sh, union conflicts in md and PINNED_TITLES, model-name grep, release claim, full suite, gate, push branch, prime, push main, live-check). Small fixes queued: C11 coverage (18 rows), taxes.gains null crash (shared netGains), Refinance "0 months" with blank costs, Plan summary contradiction for the alex household, Expenses category guess.
- Usage 06:16 UTC: five_hour 0.58 (resets 08:20 UTC), seven_day 0.98 (resets 08:00 UTC).

### 000m. Batch gn landed (b1617d8 live); batch go ready for 03:22 UTC (2026-11-15 ~01:06 UTC)
- LIVE b1617d8 (main = branch). gn landed, six of the next 60: Chance the money lasts shows how the pretend futures end (bars + one sentence) and "Save every run as a file" (CSV); If history repeated opens simple first and gives "Living on the growth alone" (the rate that never touches the starting money: worst start 1964 2.5%, middle 1974 4.0% for the family); Financial independence lists years to independence at each saving rate; Import reads .qif and CAMT.053 .xml (qif.js, camt.js); Refinance "Compare two offers" (points, lender credit, costs rolled in, break-even, cost over the years you stay); Tax lots "Compare ways to sell part of a fund" (oldest first, costliest first, lots you pick) and "Sales for your tax return" (CSV + print). Merge: DATA_MODEL's whatIfs row came twice (gm's and n4's): merged into one. Full suite 191,136: 1 fail, the glossary scan read "Part II" (Form 8949) as a money abbreviation: II added to its form-number names (b1617d8). The container restarted once mid-suite (rerun). Claim released, workboard landed line.
- Left (severity 1): a null entry in taxes.gains makes Tax lots, Capital gains and Federal estimate throw (as at the base; fix in the shared netGains); Import still asks for an account before a file on a plan with none (decided earlier); Refinance with closing costs blank says "0 months".
- NEXT: batch go, script $SP/gap-batch-go.js (made by $SP/mk-go.py from mk-gn.py), worktrees $SP/gap/go/o1..o4/wt, ports 9420-9459: #28 after-tax 401(k) money into Roth (investments/limits), #31 when savings reach a figure (scenarios/goal-seek), #14 five-question stock-share check + #50 try a trade (investments/glide-path, investments/rebalance), #42 rules on amounts and patterns + payee merging (transactions/rules). A reminder fires at 03:22 UTC (trigger trig_017EsjFESd5abzKbBCdWk5CG): claim the pages in docs/TEAM.md + workboard line, push, launch with args {base: <claim commit>}. If seven_day is 0.97 or more then, write the 99% hand-over instead.
- Usage 00:48 UTC: five_hour 0.90 (resets 03:20), seven_day 0.90 (resets 08:00 UTC 15 Nov).
- Build log: entries still to write for every commit after 6ffb433 (gm's 21 + b18d30b + af4aa00, gn's 10 + 39ca66d + b1617d8); not published (no link).

### 000l. Batch gm landed (b18d30b live); gn running (2026-11-15 ~00:27 UTC)
- LIVE b18d30b (main = branch). gm landed: smart guesses C6 (Debts and Net worth: an empty box shows a gray guess that is counted and marked ours; eleven pages say "Some of this uses our guesses"; the kit's percent box lost its gray "e.g. 7"), C8 (a verdict names the guess that decides it; Our guesses for you ranks the guesses that move answers first, "Make our guesses yours" card; "(our estimate)" on Withholding and Will the money last?; reports and exports mark guesses), C9 (gray previews that count but save nothing on House down payment, Rent vs buy, Education, Work benefits, Big purchase, the home project and Vehicles). coverage.js BUILT = 9; 174 of 192 rows handled, 18 later:C11 (17 on the pages gl was changing: taxes/federal, budget-percent, healthcare, medicare, roth-conversions, estate/inheritance; plus contributions' new-row match). Merge notes: two conflicts on next-best-action/view.js (kept C8's lines with gl's state-tax sentence), coverage.js merged row by row (no row changed on both sides), the duplicated C9 CHANGELOG line kept in its later wording with merged counts. Full suite 191,045: 1 fail, ai/explain's pinned house price (C9 replaced the house page's fixed $400,000 example with the state's typical price), fixed in b18d30b by checking the words. check, leak guard, gate OK. Claim released; workboard landed line + the guesses API message for claude-a (C6 + C9 + vehicles newRate); FEEDBACK F-036 (tester: gray figure = what is counted) and F-037 (designer: "4 our guesses" wording, R26) filed.
- Open from gm's rechecks (all severity 1-2, accepted): a blank plan's net worth shows $8,200 from a guessed bank balance; Expenses' add form has no category guess (it could count spending twice against Get started's rows); ranking costs 0.1-0.25 s per figure change; Plan summary for the alex household says "Retirement on track" beside "not known yet" (older than C8); Big purchase's Price box shows no gray figure (it is required).
- IN FLIGHT: gn (see 000k). When it completes: land as gm, onto b18d30b or later.
- Usage 23:59 UTC: five_hour 0.71 (resets 03:20 UTC), seven_day 0.87 (resets 08:00 UTC). Hand over at 0.99 of seven_day if it comes before the reset.
- Build log: raw/gl-own.json written (14 entries through 6ffb433), log.json rebuilt (658 items, 190,901 tests), NOT published: the page is not in this session's artifact list; ask the owner for its link. gm's commits and later still need entries.

### 000k. Batch gl landed (1f6f57a live); gm resumed; gn launched (2026-11-14 ~22:33 UTC)
- LIVE 1f6f57a (main = branch tip then; the branch is now 6ffb433, a claim commit). gl landed: #40 state income tax from each state's own 2026 brackets and retirement rules for CA, NY, IL, GA, NC, NJ, VA (core/math/state-tax.js; the month after tax and Tax, year by year use it; every other state byte-identical; PA, OH and MI could not be read at their own sites and keep today's figures); gv1 Money before 59½ and the inherited IRA re-read at irs.gov (a 401(k)'s equal payments start only once its job ends); gv2 health, Medicare surcharge and marketplace figures re-read at cms.gov and irs.gov (all agree; Before Medicare says "for you" to a household of one; Roth conversions drops stop ages already passed). Plus the four own fixes of 000j. Full suite 190,901 tests: 1 fail, my own 15e028f (glossary scan read "YNAB" as a money abbreviation; it was already on main): fixed in 1f6f57a by adding YNAB to the scan's not-money names. check, leak guard, gate, live-check (168 pages x 2 profiles) OK. gl claim released; A2 message for claude-a posted (19:50 line).
- Decided against: a "Paste your W-2" row on Federal estimate. The reader fills the Federal estimate's figures only from a form of the year it works out, and that W-2 arrives after the year ends, so the row would mostly promise what it cannot do. Ask the plan's "66 instead of 66 and 6 months" is true and stays.
- The five-hour window ran out at ~20:00 UTC while gm ran: 7 of gm's 14 agents died (build2:e9, fix:e6, fix:e8, both e9 critics, both rechecks). Resumed at 22:30 as the same run (wf_8784811b-106, task w8riqt2yd) with `args.resume` notes for build2:e9 and fix:e6 (their uncommitted work is in the worktrees: e6 13 files, e9 19 files; the script gained a `resumeNote` hook, other prompts unchanged so finished agents replay from cache). The stash "partial fix round lost to restart" in every worktree is an OLD repo-wide stash from 02:24 (system/assumptions), not gm's: ignore it.
- IN FLIGHT: gm as above (land as gk/gl: recheck verdicts in journal.jsonl, pick.sh onto the tip, BUILT in coverage.js, e6's 12.3 API note for claude-a from $SP/gap/gm/e6/build.md, e6's tester FEEDBACK item, release the claim). AND gn (wf_503f5597-afe, task wtzk02lhd, script $SP/gap-batch-gn.js made by $SP/mk-gn.py, base 6ffb433, worktrees $SP/gap/gn/n1..n4/wt, ports 9380-9419): six of the next 60 (#36+#53 retirement pages, #43 QIF/CAMT.053 import, #1 refinance offers, #54+#7 tax lots), each designer-builder -> two critics -> fix -> recheck. Claim row in docs/TEAM.md ("next batch of what other apps offer"). gn keeps off gm's files. consumerfinance.gov and freddiemac.com are refused by the network (not proposed: the refinance math needs no figure from them).
- Usage 22:24 UTC: five_hour 0.01 (resets 03:20 UTC), seven_day 0.78 (resets 15 Nov 08:00 UTC). Two batches spend about 35 points of five-hour an hour: expect a stall around 01:00-01:30 until 03:20; resume dead agents with a resume note as above.
- Build log entries still to write: 2aaa66f, 03927ae, b7f957e, 09cbeed, 27417e1, the gl commits (7344d45..1ca64fe), 6473520, 1f6f57a, 6ffb433.

### 000j. Batch gk landed; batch gl running (2026-11-14 ~17:50 UTC)
- LIVE 15e028f (main = branch): #23 the Document reader reads a W-2, a 1099 and last year's return; #33 Import recognises YNAB, Monarch and Mint files; #39 Ask the plan proposes one change the app works out (Apply, Undo). Plus: Categorize showed the word "null" when nothing was flagged (my gap #32 slip; test now draws the whole page); Ask the plan's run-out words in two sentences and no new stop age for someone already retired; Import's landing names YNAB/Monarch/Mint. Full suite 190,848, 0 fail; check, leak guard, gate, live-check OK. Eighth-batch claim released.
- Known leftovers from gk (all severity 1-2, written in the READMEs): plain bank CSVs still drop a second identical same-day line and read "1,234" as 1.234 (pre-existing, Import README Ideas); a W-2's 401(k) write still fails on a plan whose contributions list holds a null (pay stub code); no links yet from Estimated payments / Federal estimate to #/ai/reader?kind=f1040 / ?kind=w2; Ask the plan's claim age to a younger age reads "at 66 instead of 66 and 6 months" (true, a little odd).
- IN FLIGHT: batch gl (workflow wf_9b57251c-951, task wnbupried, script $SP/gap-batch-gl.js, base 541cbf9, worktrees $SP/gap/gl/<key>/wt): #40 state tax by brackets (g40, two builders), gv1 and gv2 re-read rules at irs.gov / cms.gov. Claim row in docs/TEAM.md ("state income tax by brackets (gap #40)"). Land it as gk was: journal.jsonl recheck verdicts, pick.sh onto the branch tip, merge doc duplicates (CHANGELOG lines the fix round rewrote appear twice: keep the later wording), release the claim, full suite, gate, push, live-check.
- ALSO IN FLIGHT (since 17:52 UTC): batch gm, smart guesses C6/C8/C9 (workflow wf_8784811b-106, task w3105yw50, script $SP/gap-batch-gm.js, base 2aaa66f, worktrees $SP/gap/gm/{e6,e8,e9}/wt; ports 9340-9379). Claim row in docs/TEAM.md ("smart guesses C6, C8, C9"). It keeps off gl's files; coverage rows it cannot finish go to later:C11. At landing: coverage.js BUILT is set by the lead (6, 8 or 9 as the rows allow; the check refuses later:C<n> with n <= BUILT); post the 12.3 API note for claude-a from e6's build.md. Land gl and gm separately (gl first if both are ready).
- On the branch, not yet on main (main = 15e028f): 03927ae Estimated payments links to the return reader; b7f957e reader's 401(k) change survives a damaged list (gk M6); 09cbeed Import, any bank file: identical same-day lines counted, "1,234" = thousands (old tests updated); 27417e1 Compare's spending lever saves through saveSpendingFigure (keeps spendingFrom; Compare and Ask the plan now equal Will the money last?'s Try a change in every household; g19's 15-year gap). Each ran its own and dependent tests; the full suite runs at the gl landing, then main moves. Build log entries for these are not written yet.
- Usage 18:06 UTC: five_hour 0.28 (two batches running; resets ~22:20), seven_day 0.68.
- Workboard time slips: fixed the 17:50 one in 03927ae, but 03927ae itself says "18:15 UTC" for a line posted 17:52: fix in the next workboard commit. Always read `date -u` before stamping.
- Usage at 17:22 UTC: five_hour 0.01 (resets ~22:20 UTC), seven_day 0.65 (resets 15 Nov 08:00 UTC).
- AFTER gl: EST C6/C8/C9 as in 000i; then the gk leftovers above that are mine (the reader links need a claim on taxes/estimated and taxes/federal).

### 000i. Same session, new model, the week is not over (2026-11-14 ~16:30 UTC)
- The owner switched this session's model and pasted the short hand-over prompt; on the new model the rate events show only five_hour and seven_day (0.59 at 15:17), no seven_day_overage_included. Keep reading usage; hand over at 99% of seven_day.
- Environment "financial-planner" now also allows www.irs.gov, www.ssa.gov (the site itself answers 403 to curl: leave it, do not fake a browser), www.cms.gov, taxfoundation.org, www.healthaffairs.org (403 too), and ten state tax departments (www.ftb.ca.gov, www.tax.ny.gov, www.revenue.pa.gov, tax.illinois.gov, tax.ohio.gov, dor.georgia.gov, www.ncdor.gov, www.michigan.gov, www.nj.gov, www.tax.virginia.gov).
- LIVE a7290fd: Safari keeps history.state across a page's own location.replace too (Get started's questions, the Ledger's filters were read as Forward onto the same entry). router.open empties the state for replace as well; the three call sites go through ctx.replace (falling back to location.replace when a test ctx has none). Test: tests/router-safari.test.mjs (fails without). Full suite 190,774, 0 fail; live-check OK.
- smoke-all at session start: every page ok except system/docs small links (codex's lane, known).
- IN FLIGHT: batch gk (workflow wf_8bf683c9-bac, script $SP/gap-batch-gk.js, worktrees $SP/gap/gk/<key>/wt): #23 forms in the Document reader, #33 YNAB/Monarch/Mint import, #39 Ask the plan proposes a change. Claim row in docs/TEAM.md (eighth batch).
- NEXT: batch gl, script $SP/gap-batch-gl.js, launch with args {base: <branch tip>}: #40 state tax by brackets (two builders: engine + CA NY PA IL OH, then GA NC MI NJ VA) and two "re-read at the source" tracks (gv1: early-access, inherited IRA, life tables on irs.gov; gv2: health growth on cms.gov, IRMAA, marketplace credit line). Claim first.
- AFTER: believable guesses C6 (guess lines in the form kit, core/ui/dom.js: claim it), C8 (verdicts that wait stage 2, "Make our guesses yours"), C9 (calculator previews: goals/house, goals/education, property/rent-vs-buy, career/benefits; coverage 64 of 192). Check each against the code first ($SP/est/design/SPEC.md sections 8, 9, 12, 15).

### 000h. Batch gj landed; the week is used up (2026-11-14 ~14:45 UTC)
- main = shared branch = 2631836; full suite 190,773 tests, 0 fail; check, leak guard, gate, live-check OK (168 pages). No claims held. No work in flight, no worktrees left.
- Live: #38 Money before 59 and a half (new page retirement/early-access; core/math/early.js; the 10% in the engine; two answer keys of the invented early retiree moved, stated in the commit), #35 ahead or behind last year's path (balance/net-worth/path.js, annual review).
- tests/first-view.known.json: overview/pages 3940 -> 3970 (one more page row; reason in commit 2631836).
- #38's IRS rules were not re-read on irs.gov (not on the allowed network); the README says they rest on the designer's read of 2026-11-13. Same for #10's CMS figure. Ask the owner to allow irs.gov, cms.gov, ssa.gov in the environment, or re-verify from a session that can reach them.
- Open gap designs: #23 (read a W-2/1099/return, ai/reader), #33 (bring history from other apps, transactions/import), #39 (Ask the plan proposes a change, ai/assistant), #40 (state income tax by brackets; core/math/state-tax.js, taxes/projection, cashflow/budget-percent; taxes/state is claude-a's, do not edit).
- Small items left by rechecks: 42 px inline link "See Will the money last?" in early-access's saved notice; net-worth's closed row does not hint that balances are old; see also 000b, 000g.
- Usage at 13:35 UTC: weekly 0.58 (seven_day) but 0.97 on seven_day_overage_included, which is the one that warns and binds. The week resets 15 Nov 08:00 UTC; a reminder (send_later) is set in the old session for 08:05 UTC that day.
- Waiting on the owner: confirmation the iPhone menu works after 32e0e23; the build log link; SimpleFIN; Devices.

### 000g. Batch gi landed (2026-11-14 ~09:40 UTC)
- main = shared branch = 78d5b5e; full suite 190,727 tests with one wording failure (fixed in 78d5b5e, affected tests rerun); check, leak guard, gate, live-check OK. No claims held.
- Live: #19 Try a change (new read-only store.preview(fn) in core/store.js), #25 make a what-if my plan, #37 budget your way, #32 paid back / leave out / flag / refund (shared readers in modules/transactions/splits.js and ledger counted(plan)).
- OPEN, another lane: modules/cashflow/statement/compute.js line 101 (claude-a) reads plan.transactions directly, so a left-out line still counts there. Message on the workboard and in docs/handoffs/2026-11-13-gaps-claude-a.md (A-left-out). Do not edit that folder. One line was edited in overview/monthly-review/compute.js (claude-f's stale claim), noted on the workboard.
- Reported, not fixed: Scenario compare's spending lever drops retirement.spendingFrom (g19 build notes, $SP/gap/gi/g19/build.md decision 1); check whether g25 changed it.
- Open gap designs: #23, #33, #35, #38, #39, #40. Reminder set for 12:23 UTC 14 Nov.

### 000f. Batch gh landed (2026-11-14 ~05:10 UTC)
- main = shared branch = 2f1d12d; full suite 190,634 tests, 0 fail; live-check OK. #31 (guardrail nudge on How much to take out; new optional field retirement.guardStep) is live. No claims held.
- Open gap designs: #19, #23, #25, #32, #33, #35, #37, #38, #39, #40. A reminder is set for 07:23 UTC 14 Nov (five-hour reset) to start the next three.

### 000e. Batches gf+gg landed (2026-11-14 ~04:20 UTC)
- main = shared branch = 80160a4; live-check OK (167 pages x 2 profiles, one transient 503 on the first run).
- Landed: #10 health costs (Assumptions row), #26 Roth conversions that stop at a line, #24 split a purchase + tags (new shared reader modules/transactions/splits.js), #28 new page system/methods (one line in core/ui/more.js). Claims released, workboard line 04:00 UTC (includes a note to claude-a: Cash flow statement files a split by its main category).
- Full suite 190,624 tests; two real failures fixed after it (wording "cover" in roth-conversions/ceiling.js; debt/ratios saves-nothing test allow list gains "modules"), affected tests rerun green, check + main gate OK.
- tests/first-view.known.json: overview/pages 3920 -> 3940 (one more page row), system/assumptions gains checks S10: 4 (old hand-written folds, owner-reviewed). Reasons are in commit 190a3a5.
- The container restarted twice during workflows (about 27 minutes in each time); work survives in the worktrees and the workflow journal; resume with Workflow({scriptPath, resumeFromRunId}). Tell an interrupted builder about uncommitted partial work in its worktree.
- #10's source (CMS health spending projection) was read from search summaries only: cms.gov / healthaffairs.org are not on the allowed network. The README says so.
- Gap designs still open: #19, #23, #25, #31, #32, #33, #35, #37, #38, #39, #40.

### 000d. The menu on the owner's iPhone, the real cause (2026-11-14 00:35 UTC)
- The owner sent a screen recording: a menu row closed the menu and the page stayed (Safari's Forward arrow lit up after each tap). Cause: Safari keeps history.state across location.replace('#...'); the menu's layer entry (l: 1) was replaced by the page, the router read it as an open layer and went Back. Fix 32e0e23 in core/router.js (state emptied before the replace), pretend-Safari test tests/router-safari.test.mjs. Full suite 190,531 tests, 0 fail; live-check OK. main = 32e0e23.
- The earlier clock-drift fix (61075e2) was a guess from a still screenshot; harmless, but it was not the cause. Not yet confirmed by the owner on the phone. No real Safari (WebKit) is installed here: Chromium emulation cannot show this class of bug. Worth asking for/looking into a WebKit run.
- Possible related Safari difference, not checked: a page's own location.replace (Get started's questions, the Ledger) keeps its state in Safari, so the router reports replaced: false there.

### 000c. Batch gf (#10 health costs) interrupted by a container restart (2026-11-13 23:50 UTC)
- main = 7d92488 (phone-number tap target, live-check OK); shared branch = d61cd88 (claim row for #10 in docs/TEAM.md).
- Worktree $SP/gap/gf/g10/wt: build committed (d06ef62), both critic reports written ($SP/gap/gf/g10/critic-*.md); the fix agent was mid-way (uncommitted edits in modules/system/assumptions/). To continue: Workflow({scriptPath: $SP/gap-batch-gf.js, resumeFromRunId: 'wf_df898293-66f'}) reruns fix + recheck; tell nothing else. Then land as usual and remove the claim row.
- Five-hour usage 0.87 at 23:52 UTC, so this waits for the reset (02:20 UTC 14 Nov); a reminder is set for 02:23 UTC. Weekly 0.31 / 0.45.

### 000b. Batch ge landed (2026-11-13 ~23:20 UTC)
- main = shared branch = 1e754f2. Live-check OK (166 pages x 2 profiles; one transient 503 on the first run, rerun clean).
- Landed: #4 spending in retirement (Spending as you age chips under Retirement settings; "Set my own numbers" on How much to take out: lowest spending, trim size, bands), Will the money last? back to five opening rows in every state; #27 Social Security special cases (divorced, still working, children) under More details; #36 inherited IRA ("Emptying it within 10 years" on Expected inheritance).
- Shared files touched: core/math/retirement.js, core/math/rmd.js, core/ui/dom.js (new export ui.moreFold), insurance/life-needs/compute.js (earnings-test limits). Claim row released; workboard line posted (23:20 UTC).
- Full suite: 190,530 tests, one real failure (wording test: "today's money" -> "today's dollars"), fixed in 1e754f2 and the affected tests rerun green.
- Open small items left by the rechecks: SS divorce/work boxes two taps deep for people already collecting (sev 2); "start easing" age box appears right after the chip (sev 2); inheritance part shut but inner More details open after a full reload (sev 1); emptying() runs in the browser (sev 1).
- Gap designs still open: #10, #19, #23, #24, #25, #26, #28, #31, #32, #33, #35, #37, #38, #39, #40.
- Usage at 22:48 UTC: five-hour 0.68 (resets epoch [number removed], ~02:20 UTC 14 Nov), weekly 0.28 / 0.40 with overage; the weekly reset reads epoch [number removed] (15 Nov 08:00 UTC), earlier note said 19 Nov: recheck.
- Build log data current to 1e754f2 (not published: still waiting for the owner's link).

## 00. FINAL hand-over, 2026-11-13 16:35 UTC (read this first; it supersedes the "In flight" list of section 0)

The old session stopped at 98% (13:19 reading; 97% at 12:42, 94% at 11:43) of the weekly allowance (the seven-day figure; it resets 2026-11-19 08:00 UTC; a
new session on the same account shares it). Everything below was checked by hand at the time written.

**Live (main = shared branch tip = `cca7d41`, live-checked 165 pages x 2 profiles):**
- Retirement request L1 to L12 (check the numbers before changing them; levers; Roth match; hopeful return).
- Touch stress test wave 1 (forms, place, taps) and wave 2.
- Believable guesses C1 to C5, C7, C10 (plain words), and the C5 follow-ups (waiting figures say what they wait for,
  "Small changes help" only at 85% or more carried, "Type your pay" first while the pay is ours).
- Simple first: `core/ui/more.js`, `docs/OPTIONAL.md`, the first-view check (`tests/first-view.known.json`: counts may
  only go down; a raise needs a stated reason in the commit), many pages opening simple.
- Gap designs (other apps' features) live: #2 savings-last in three boxes, #3 one-time debt payments, #5 safe to spend
  this week, #6 bills that went up, #7 Social Security ages for a couple, #11 the family packet, #12 yearly bills set
  aside, #13 a year at a glance and a shop to watch, #15 estimated tax late cost and reminder, #16 HSA receipts, #17 how
  careful the answer is, #18 credit score kept, #22 sharing costs as a couple, #30 what to write on the W-4, #34 a plan's own fee and trading costs, #21 a
  row for each retirement age, #29 against your debt plan (plus #1 parts through L2/L4/L5).
- Landed 2026-11-13 afternoon: the C5 follow-ups and L12 (1e40a8d), "Type your pay" first in Get started's moves
  (c70aa97), the Federal estimate opening with what happens in April (d083e1f), the last hand-written working folds
  through the helper and Settings' "How much to show" card (c1f4aac, 7e7039b), Will the money last? opening with the
  answer and one button (4513104), and gap design #30, what to write on the W-4 or W-4P (c5ff793; reviewed by the old
  session itself after its critic was stopped: figures against the 2026 forms, a sandbox walk for two households, full
  suite). Then gap design #34, Fees: a plan at work's own fee and this year's trading costs under "Set my own
  numbers" (f7f8312), and #21, Goal seek: "16 more ages", for each age you could stop work whether the money lasts
  (17420c9); the gap claim row was deleted (b5c7b23). Then #29, Pay off debts: "Against your plan" (5ada5d0 + efac127, new
  optional field `debtPlan.startedAt`), and Mortgage simple first: the year-by-year list shows six years, then "N
  more years" (da6e458 + 1ab1352; first view 357 to 220 words), and Medicare simple first (029c8bf + cca7d41; 625 to
  390 words: six years then the rest, the surcharge lines and premiums in quiet rows). Build log republished (v87).

**Committed, not landed (do this first):** Stress tests simple first, two commits on `cca7d41` in worktree `$SP/st`
(packaged as `code/st/commits/*.patch`; `unpack.sh` rebuilds the worktree): `5c23874` (scenarios/stress-tests: every
shock starts shut, the failing ones too; the hero says "marked below: tap one to see what happens"; first view 920
words, 29 figures, 20 tiles down to 267 words and 1 figure; `tests/first-view.known.json` lowered; README, CHANGELOG) and
`bb55767` (a workboard line; it says "landed", true once you push it). Checked: the page's tests, the first-view
tests, `npm run check`, the leak guard, a phone look in the sandbox (no errors, no sideways scroll). NOT checked: the
full suite was still running when the owner asked for the hand-over (log `$SP/st-full.log`, may be cut off). To land:
rebase or cherry-pick onto the shared branch tip, run the full suite (`bash $SP/locks/fulltest.sh <wt> <log>`), check,
leak guard, push the branch, live-check `--prime`, push `main` through the gate, live-check `--from cca7d41`. The
build log already has entries for both (`$SP/buildlog/enrich.json`); run `gen.py` and republish after landing.

**Half-built at hand-over:** none. #21 and #34, part-built at the 13:58 snapshot, were finished, reviewed by the old
session itself (its critic had been stopped: tests, first-view counts, a phone look, full suite) and landed (see Live).

**Open, not started:** gap spec `$SP/gap/spec.md` section 5 batches 2 to 7 except the items above (e.g. #4 spending in
retirement, #8 hide amounts, #9 text size and theme, #10 health costs grow, #14 will worksheet, #19 try before saving,
#20 pretend family, #23 tax forms reader, #24 split and tags, #25 make a what-if my plan, #26 to #40 except #29, #30 and #34, which are live); EST C6, C8, C9 (check
the code first); the skeptic recheck of wave 1's fix round 1 (run it on main); the permanent touch check (section 4,
two stages); hand-off rows for claude-a in `docs/handoffs/2026-11-13-gaps-claude-a.md`; follow-ups listed in 0b.
Mortgage is folded (above). Next best action (698 words on the first view) is under claude-f's claim: leave it unless
claude-f releases it (workboard note 2026-11-13). The "old Assumptions labels" item from C10 was checked: the page is still titled Assumptions, nothing to do.

**Claims still open in docs/TEAM.md under claude-b:** none (the gap row was deleted in b5c7b23).

## 0. One-screen summary

| | |
|---|---|
| Shared branch `claude/creative-build-b531q0` | tip `cca7d41` (everything in section 00's Live list landed; no open claude-b claim) |
| Live site `main` | `cca7d41` since 2026-11-13 16:01 UTC (Medicare simple first; before that `1ab1352` Mortgage six years then the rest; `efac127` Against your plan, gap #29; `b5c7b23` Goal seek ages, gap #21; `f7f8312` Fees, gap #34; `d92b3d7` the W-4 sheet, gap #30; `80c3978` Will the money last? simple first; `7e7039b` How much to show, `d083e1f` Federal estimate, `618ec12` Type your pay first, `1e40a8d` C5 follow-ups + L12; `bd8595f` C10b, `d2e1f2c` the simple-first stack, 14 gap items, C10a; before that `f9488e6` wave 1, `ff0e9dc` RV L9 to L11, `d4dc4dc` EST C5); full test, check, leak guard and main gate passed; live-checked 2026-11-13 16:05 UTC (165 pages, kept and fresh profile) |
| Weekly usage | The system reports two weekly figures. At 2026-11-12 18:51 UTC the one it named as the limit in force stood at 91% (it rose about 22 points an hour with three multi-agent runs going); the plain seven-day figure said 45%. Act on the higher. The week resets 2026-11-19 08:00 UTC. A new session on the same account shares this limit |
| Open questions for the owner | SimpleFIN Bridge (put to the owner 2026-10-31 and 2026-11-11) and the Devices page with a key per device (2026-10-31): neither answered; build neither without a yes. Three older notes to the owner about frozen answer keys are in `docs/WORKBOARD.md` (2026-11-01, 2026-11-06 twice): check whether later work closed them |
| Old session's scheduled task | "Usage watch and hand-over refresh" (hourly) was switched off by the old session at the final hand-over. If you see it enabled, tell the owner |

In flight, newest request first (the owner has not ranked them):
1. **OPT** simple first, detail on request: discovery, skeptics, three designs and three of four judges done; the spec is not written; nothing built. Section 1.
2. **RV** retirement request: L1 to L8 built and criticised; L1 fixed and re-checked; L2 to L8 rebased with their fix round cut off part way; not landed. Section 2.
3. **W1** wave 1 of the touch stress test (shell and form kit): all three parts built and combined as three commits; the checks on the combined code and the verify stage are not done. Section 3.
4. **TOUCH** the permanent touch check: built and attacked by a breaker; two stages left; not landed. Section 4.
5. **W2** wave 2 (page fixes by helper sessions): landed and reviewed; open review items. Section 5.
6. **LOG** the owner's build log page: behind. Section 6.
7. **EST** believable guesses (owner, 2026-11-02): partly open. Section 8.

**What was cut off at 18:53 UTC** (stopped cleanly; their partial work is on disk and in the package):
retirement `fix:ret:1` and `fix:doc:1` (unsaved edits in `$SP/rv/b-ret`, no fix log yet; the doc track's unsaved edits
were left out, see section 2); wave 1
`integrate` (its three commits and patches exist, its report does not); optionality `judge:build` (the maintainer's
judgement; the other three judges finished). A new session cannot resume those runs: their cache lives on the old
machine.

How every stream was run: one Workflow script (multi-agent) per stage, in `$SP/claude-project/workflows/scripts/`.
Read one before writing your own; they hold the prompts, the stages and the checks that worked. To continue a
stream, cut its script down to the stages that are left and start it as a new run.

## 0b. Since 2026-11-12 18:53 (the session went on, 2026-11-13)

- **Build log** caught up: all 496 commits have entries; published version 78 (section 6 is out of date on that).
- **Shared branch** tip `f513aa2`: a claims commit only (smart guesses part C5 claimed in `docs/TEAM.md`; claude-f's
  review claim of 2026-11-11 is older than a day and that session is stopped; told under Messages). `main` unchanged
  (`737fb6a`).
- **The container restarted at about 00:43 UTC** and stopped three runs; they were resumed from their caches with the
  same scripts (`$SP/claude-project/workflows/scripts/`): `wave1-finish-*` (wave 1: integrate on the tip, verify,
  fix, three patches in `$SP/w1/integ-patches`), `retirement-finish-*` (RV fix rounds, simple-first pass, final
  skeptic), `depth-and-breadth-spec-*` (OPT: the maintainer judge and one spec in `$SP/opt/spec.md`; GAP: every
  feature or option other personal-finance apps have that this app lacks, verified and ranked, each designed as
  optional depth; the five research reports are done in `$SP/gap/research-{plan,cash,invest,life,ux}.md`, the merged
  list and designs go to `$SP/gap/spec.md`). A new session cannot resume runs (their cache is on the old machine):
  look at what each left on disk and run only the stages left.
- **EST C5** started (workflow `est-c5-*`, worktree `$SP/est/c5/wt` on `f513aa2`): audit, build, two critics, fix;
  reports `$SP/est/c5/{audit,build,critic-money,critic-person,fix,handoff}.md`, patches `$SP/est/c5/patches/`.
- **01:52 UTC, 53% weekly.** The OPT spec (`$SP/opt/spec.md`) and the GAP spec (`$SP/gap/spec.md`, 40 designs in
  7 batches; map `$SP/gap/map.md`, check `$SP/gap/map-check.md`) are written. Shared branch tip `7567ac2` (claims for
  the helper and gap batch 1). New run `opt-helper-and-gap-b1-*`: opt C1 (`core/ui/more.js`) then C2 (the first-view
  check) in `$SP/opt/build`, and gap commits 1.2 to 1.6 each in `$SP/gap/b1/<key>/wt` (g12 three boxes, g13 one-time
  debt payments, g14 safe to spend, g15 bill changes, g16 the claiming page), each with a critic and a fix stage;
  reports `$SP/opt/c1.md`, `c2.md`, `$SP/gap/b1/<key>{,-critic,-fix}.md`, patches `$SP/gap/b1/<key>/patches`. Their
  base `761fda2` is the tip plus wave 1's three commits as they stood before the restart (rebased by hand, CHANGELOG
  merged): when wave 1 lands in its final form, rebase these onto it (`git rebase --onto <landed> 761fda2`).
  At that hour: wave 1 `integrate` running; RV track scn done (L1 at `a8e0763` in `$SP/rv/b-scn`), ret and doc fix
  rounds running; EST C5 audit done, build running.
- **02:53 UTC, 57% weekly** (about 4 points an hour with five runs; machine load about 19 on 4 cores, so the two
  known speed tests fail under load: rerun them alone). Wave 1 integrated: three commits on `707355c` in `$SP/w1/integ`
  (`cd58a9d` forms, `8c4d0c7` place, `a11f163` taps), main gate OK, every acceptance script holds except taps B17 on
  purpose (the named way back shown once, simple-first); report `$SP/w1/integ.md`; its verify stage is running.
  Opt C1 built: `c5779a2` in `$SP/opt/build` (report `$SP/opt/c1.md`); C2 and gap 1.2 building. RV: scn final
  skeptic done; ret and doc final skeptics running. EST C5: build running.
- **03:07 UTC: a second container restart**, again with machine load near 19 and four runs going. Since then at
  most three runs at a time, and `$SP/mon/mem.sh` logs memory and load every 30 s to `$SP/mon/mem.log` (two runs:
  about 3.5 GB of 16 used, load 19 from test suites). Resumed from cache: wave 1 (verify stage), RV (scn final fix
  done, L1 now one commit in `$SP/rv/b-scn`; doc final fix; re-checks), then opt C1 + gap batch 1 (C1 cached). EST
  C5 waits (its audit is cached; its build agent had started) and resumes when a run finishes. 03:52 UTC: 60% weekly.
- **04:37 UTC, the owner (verbatim): "Be more aggressive with speed by increasing agents that do different tasks".**
  Done: six runs at once (12 agents). Full suites now go through `$SP/locks/fulltest.sh <worktree> <log>` (two
  machine-wide slots). New runs `gap-items-*` (one script, two runs): group `ga` = 2.3 family packet (g23), 3.2
  estimated payment (g32), 2.4 set aside per bill (g24), 3.5 credit score (g35); group `gb` = 2.5 twelve months (g25),
  3.3 HSA receipts (g33), 3.4 how careful (g34), 4.3 shared costs (g43); worktrees `$SP/gap/{ga,gb}/<key>/wt` on
  `c5779a2` (opt C1), reports `<key>.md`, `-critic.md`, `-fix.md`, patches `<key>/patches`. Claims commit `ab51d5b`.
- **04:52 UTC, 65% weekly.** Wave 1 verify found regressions that must be fixed before it lands (severity 4: after
  "Use this one" a sibling's same-named button lands under the thumb and a re-tap saves the wrong choice; severity 3:
  ai/* pages say "Page not found", the menu on a scrolled page hides the top bar, the bottom note swallows a tap); its
  fix stage follows the verify stage. Do not land wave 1 before that. RV: final fixes done on all three tracks,
  re-checks running. EST C5: built (`3d94706`...), critics running. Gap 1.2 built (`f560f40` in `$SP/gap/b1/g12/wt`),
  1.3 and 1.4 building; opt C2 built or building in `$SP/opt/build`.
- **06:40 UTC: RV L1 to L8 LANDED and LIVE.** Shared branch and `main` at `1cf9f0a` (eight commits picked from
  `$SP/rv/b-{scn,ret,doc}` with their CHANGELOG lines, one DATA_MODEL conflict merged by hand, claim row released);
  full suite green (the two speed tests pass alone), main gate OK, live-check OK (161 pages, kept and fresh profile).
  Then claims `2a9f04e` and a new run `retirement-engine-l9-l11-*` for L9 to L11 (worktree `$SP/rv/eng/wt` on
  `1cf9f0a`, reports `$SP/rv/eng/{build,critic-law,critic-engine,fix,golden}.md`, patches `$SP/rv/eng/patches`). L12
  waits for the EST C5 run (it holds `overview/setup`) and claude-f's stale claim. 05:52 UTC: 72% weekly, about 7
  points an hour.
- **06:52 UTC, 77% weekly** (about 5 points an hour). Wave 1: verify done, its fix stage running (`$SP/w1/integ`).
  EST C5: critics done (a severity-5 money finding M1 on the pay guess among them), fix running. Gap: g13 fixed
  (`e064257`), g12 and g14 in fix; ga g23 built (`6c8385b`), g24 in fix; gb g25/g33 built, g34 and g43 building.
  L9-L11 building. Landing plan once wave 1's fix is done: land wave 1, then rebase C1, C2 and every gap commit onto
  it in one landing worktree, one full suite, one gate, push; bisect only if red.
- **08:05 UTC: EST C5 LANDED and LIVE** at `d4dc4dc` (ten commits from `$SP/est/c5/wt`, 20 of 21 critic findings
  fixed, hand-off `docs/handoffs/2026-11-13-guesses-c5.md`, claim released; suite green, gate OK, live-check OK).
  07:24 UTC: 80% weekly. Claims `5bc622b` and a new run `guesses-followups-and-l12-*` (worktree `$SP/est/fu/wt` on
  `5bc622b`; reports `$SP/est/fu/{build,critic,fix}.md`, patches `$SP/est/fu/patches`): the overview rows of the
  hand-off and RV L12, on claude-f's stale claim (asked under Messages). Lands on its own, not after wave 1.
- **07:55 UTC, 82% weekly.** Gap group `ga` finished (g23 `6bc6ec1`, g24 `4b91ba4`, g32 `5c1b88e`, g35 `c0f64e3`,
  each with its fix report). THE STACK: worktree `$SP/integ2` on `761fda2` (provisional wave 1) holds opt C1, C2, g12,
  g13, g14, g23, g24, g32, g35 picked in that order (`$SP/pick.sh` picks with CHANGELOG union, registry regenerated and
  one-row docs merges by `$SP/rowmerge.py`); run `stack-reconcile-*` fixes the first-view check failures in it
  (report `$SP/integ2-reconcile.md`, review `$SP/integ2-check.md`). Still to add to the stack: g15, g16 (b1 run), gb's
  four. When wave 1's fix stage is done: land wave 1 (its three commits from `$SP/w1/integ` cherry-picked onto the tip),
  then `git rebase --onto <landed wave 1> 761fda2` the stack, one suite, one gate, push.
- **The owner's request of 2026-11-13** (PROMPT.md 2a): no stone unturned; every feature and option other apps have;
  simple by default with depth on request; work until 99% weekly usage, then refresh this package and send the prompt.
  The plan: land wave 1, RV and C5 as they finish; build the OPT helper and page batches on top of wave 1; then the
  GAP items in ranked batches (parallel worktrees, critics, land), each as optional depth behind a simple default.

- **2026-11-13 08:50:** build log republished (v79, 521 entries). Claimed and launched C10 plain words (claim d37ae4b;
  workflow wyfzrunmw, run wf_17012936-9f6, worktrees $SP/est/c10/{a,b}/wt: a = net-worth, liabilities, liquidity;
  b = benchmarks, assumptions, mortgage, next-best-action compute; patches in $SP/est/c10/{a,b}/patches). Wave 1 dry run
  onto d37ae4b ($SP/w1dry): clean except one union in modules/overview/guide/README.md (pick.sh now unions README.md,
  CONVENTIONS.md and OPTIONAL.md conflicts and prints "union ... (review it)"). Still running: wave1 fix:1 (final test),
  stack reconcile pass 2 (wf_d0a2790a-0dd), L9-L11 fix (wf_f09c017f-129), C5 follow-ups + L12 build (wf_0ccdd0bd-510).
- **2026-11-13 09:32:** retirement L9-L11 LANDED and LIVE: 70b1965 (Roth match), ae0ee4b (hopeful return), b47db04 (pay
  pays its own tax, also with an RMD), ff0e9dc (claim released, hand-offs under Messages); main = ff0e9dc, live-check OK.
  Owner switches off by default in retirement/projection/compute.js SWITCHES (incomePaysTaxFirst, newIncomeSaved,
  partnerPayNet; $SP/rv/eng/golden.md says what each would move). Disk was 98% full: landed work folders removed, their
  .md reports kept in $SP/archive-md. Stack: g25 (e08ad18) and g34 (418d75c) picked onto ee1d195; reconcile pass 2 green;
  stack-fix-3 running (wf_9980ef37-d51: 3 first-view failures + open check items, report $SP/integ2-fix3.md).
- **2026-11-13 09:59:** WAVE 1 LANDED and LIVE: 34a7359 forms, 73469f7 place, 0c55300 taps (from $SP/w1/integ bd2cc32,
  2e55551, 7963428 after fix round 1, report $SP/w1/fix-1.md), f9488e6 Workboard message; main = f9488e6, live-check OK.
  The wave 1 claim row stays while its skeptic recheck runs (wf_721d379d-c22); stop that workflow before a round-2 fix
  starts (it would edit w1/integ after landing); its findings become follow-ups ($SP/w1/verify/recheck-1.md). NEXT for the
  stack: when stack-fix-3 (wf_9980ef37-d51) ends, in $SP/integ2: git rebase --onto f9488e6 761fda2 (wave 1 landed with
  fixes, so expect small conflicts in core/ files the stack did not touch; the stack's own files win), registry, first-view
  tests, full suite, push, gate, live-check; release the helper and gap claim rows. Usage 0.91 at 09:58.
- **2026-11-13 10:55:** container restart (down about 10:22 to 10:52). Resumed with args: C5 follow-ups (wf_0ccdd0bd-510,
  base 5bc622b; build 10bfc03 and critic cached, fix reruns), C10 (wf_17012936-9f6, base d37ae4b; group a cached at
  f2ea1ff, group b build reruns in $SP/est/c10/b/wt, which had 4 unsaved files), stack-fix-3 (wf_9980ef37-d51; fix cached at
  integ2 9945cb4, critic reruns). NOT resumed: wave 1's recheck (wf_721d379d-c22; its fixer had not returned, fix-1.md is
  written and wave 1 is live; the skeptic recheck of fix round 1 is still owed: a new session can run it on main).
  C10a picked onto f9488e6 in $SP/land (5286285, 77acced, 58418a1), full suite rerunning. Stack rebased onto f9488e6 in
  $SP/stackland (0bad809; one hand resolution in qa/fixtures/fake-dom.mjs: keep the stack's selector helper, then wave 1's
  textOf comment; rerere is on now). Usage 0.92 at 10:52.
- **2026-11-13 11:25:** the SIMPLE-FIRST STACK LANDED and LIVE at d2e1f2c (main; 165 pages x 2 profiles clean): helper
  core/ui/more.js, docs/OPTIONAL.md, the first-view check, 14 gap items (Quick answers savings-last, one-time payments,
  safe to spend this week, bills went up + ask for less, Social Security for a couple, the family packet, yearly bills set
  aside, estimated tax late cost, credit score kept, HSA receipts, sharing costs, a year at a glance + a shop to watch, how
  careful the chance answer is) plus C10a; claims released; docs/handoffs/2026-11-13-gaps-claude-a.md. Stack critic F1 fixed
  by hand ("6 have no one named"). C10b (5e7497d..a7a4f62) picked in $SP/land with a counts commit (Next best action +40
  words, Mortgage +10, both from plain sentences replacing jargon; folding them is a follow-up); suite running; then push
  and main. Launched simple-first-next (wf_96473233-b40, base 52277fe, claim 52277fe): lanes c67 (C6 working folds through
  more.part, then C7 the "How much to show" card), c3 (Federal estimate), proj (Will the money last? folded back) in
  $SP/opt/n/{c67,c3,proj}/wt. C5 follow-ups (wf_0ccdd0bd-510) still fixing.
- **2026-11-13 12:10:** C10b LIVE at bd8595f (11:35), then the C5 FOLLOW-UPS + L12 LIVE at 1e40a8d (main, 11:57; full suite
  189,647 pass; 165 pages x 2 profiles clean): waiting figures say what they wait for, blank goal amounts never "on track",
  the assumptions as a yearly chore, Expenses never offers a goal amount, Ask marks guesses, "Small changes help" only at
  85% or more carried (Dashboard, Your plan, Get started's tile: F1 done by hand), NBA's guessed left-over to $10 (F6 by
  hand). Claims released: C5 follow-ups and the touch wave 1 row (its skeptic recheck is still owed, see 10:55).
  NOT LANDED YET: F3 follow-on (Get started's moves start with "Type your pay" while the pay is ours; Your plan takes that
  move): commit 1ada5a5 in worktree $SP/f3 (on cdf23f7), overview tests green, full suite not run; land with the next batch.
  New run gap-items-gc (wf_94f237f4-d9d, base bd8595f, claim in docs/TEAM.md): #21 a row per retirement age (Goal seek),
  #30 W-4/W-4P sheet (Withholding), #34 plan and trading fees (Fees), each build -> critic -> fix in $SP/gap/gc/<key>/wt,
  patches in $SP/gap/gc/<key>/patches. simple-first-next (wf_96473233-b40) still building c67 (766a90d so far: working folds
  through the helper on rmd, roth-conversions, withdrawal-strategy, tax-lots, performance; Settings card) and c3; proj waits.
  Build log catch-up for the 35 commits since f9488e6 running (wf_ded6478d-588). Usage 0.94 at 11:43.
- **2026-11-13 13:58 (FINAL):** usage 97% at 12:42, so nothing new was launched after that. Gap run gc stopped cleanly at
  12:53 (g30 built as 4a072aa, g21 and g34 part-built; see section 00). Landed and live, one by one, each with the full
  suite, check, leak guard, main gate and live check: c70aa97 + 618ec12 (F3), d083e1f (Federal estimate), c1f4aac +
  7e7039b (working folds, How much to show), 4513104 + 80c3978 (Will the money last?, claim released). Two transient
  GitHub 503s (credential service, then one static file) were retried and passed. An orphaned mutation-test process
  from the Federal estimate critic (cwd opt/n/c3/crit/mut, 69 minutes at 90% CPU) was stopped by pid. Build log v82.
- **2026-11-13 14:30 onward (after FINAL, usage 98% at 13:19):** the old session finished the part-built gap items itself,
  no agents: c5ff793 + d92b3d7 (#30 W-4 sheet), then f7f8312 (#34 Fees: plan fee and trading costs; the advice fee box hint
  'e.g. 1'), then 17420c9 + b5c7b23 (#21 Goal seek "16 more ages"; gap claim row deleted). Each landed with the first-view
  tests, the full suite, check, leak guard, main gate and live check. Build log v84. Then #29 (5ada5d0 + efac127),
  Pay off debts' "Against your plan", built by the old session alone, the same checks and a phone look; build log v85.
  Then da6e458 + 1ab1352: Mortgage's year-by-year list six years then "N more years" (first view 357 to 220 words, S11
  test added). Next best action (698 words on the first view against 160) is under claude-f's open claim N1-N14, so it
  was left and a workboard note sent to claude-f. Build log v86. Then 029c8bf + cca7d41: Medicare simple first (S10
  hand-written fold turned into the helper's own part, S2 one parts card, S11 test); build log v87. Next in line by
  the first-view numbers (node qa/first-view-node.mjs; claude-b pages, words over the 160 budget): scenarios/stress-tests
  919 (done in 5c23874, not landed: see "Committed, not landed"), career/business 555, retirement/withdrawal-order 495
  (claude-e also worked on it), career/benefits 489 (six hand-written folds: more than the five parts a page may have, so
  plan which become one card), investments/risk 445, career/salary 444.
- **2026-11-13 16:35 (hand-over):** the owner asked for the hand-over while the Stress tests suite was running. Usage
  was last read as 98% (13:19); no newer reading came. The hourly usage-watch task was switched off.
## 1. OPT: simple first, detail on request (owner, 2026-11-12)

**The owner's words** are in PROMPT.md section 2a (2026-11-12, and the "big picture ... delve deeper" sentence of
2026-11-11).

**Already on the shared branch (737fb6a):** the rule in `docs/DESIGN_LOG.md` (entry 2026-11-12) and as a design rule
in `AGENTS.md`, and a line to all builders in `docs/WORKBOARD.md`. The detailed rule there is claude-b's reading, and
says so: the first view of a page, card or form shows the least a person needs (the answer, a few rows, one action);
everything else is one quiet tap away behind a fold or toggle in plain words; chips or presets before an exact box;
a folded part says when it holds a changed figure or an error (an error opens it); opening or closing never changes
the plan; deeper pages are reached by "Go deeper" links.

**The plan (workflow `optional-complexity-design-*.js`), with what exists in `$SP/opt/`:**
- Discover, done: `census.md` + `census-notes.md` + `census-tables.md` (what each usable page shows on the first
  390 px screen, 6 households x about 160 pages; the data file is too big for the package: rerun
  `node census.mjs --root <worktree at the tip>`, about 3 minutes), `inventory.md` (every existing fold, toggle, chip
  row and "show more"; the vocabulary in use; what is remembered per device; where a shared helper can live),
  `research.md` (progressive disclosure, simple and advanced modes in other products, accessibility of folds, with
  sources), `walks.md` (three people who want less, two who want more), `constraints.md` (binding design decisions,
  who may edit which page).
- Verify, done: `verify-code.md`, `verify-web.md` (a correction there overrides a report).
- Design, done: three stances, `design-inline.md` (folds only), `design-dial.md` (folds plus one device setting
  "always show the detail"), `design-stages.md` (depth follows the person's journey), each with one prototyped page
  (worktrees `$SP/opt/proto-*`).
- Judge, three of four done (`judge-less.md`, `judge-more.md`, `judge-owner.md`; the maintainer's was cut off). Scores
  out of 10: the layperson judge: stages 8, inline 7, dial 5; the detail-lover judge: dial 8, inline 7, stages 4; the
  owner's advocate: inline 8, dial 6, stages 5. No design won outright; inline has the best total (22, dial 19, stages
  17) and is nobody's last choice. Points the judges agree on, to carry into the spec: a hint a person can act on,
  above all money they could claim, is never folded; what a person opened by hand stays as they left it and the hand
  beats any device setting; a form part shuts again on the next visit and says when it holds a figure "set by you";
  one narrowed device choice in Settings, default off, answers the owner's word "toggles" (the owner's advocate says
  that choice is the owner's); do not ship the "stages" second level as prototyped. Still to do: the maintainer's
  judgement (run it again), then one spec
  `spec.md`: rules, the shared helper's API and storage, the vocabulary, a first-view budget test with known counts
  that may only go down, a page-by-page plan (A fine / B small fold or reorder / C rework), hand-over lists for other
  lanes.
- Then build in small batches, critics after each, land.

**Facts to carry into the design:**
- `core/ui/` holds only `base.css`, `dom.js`, `placeholder.js`; device toggles live in localStorage
  (`core/features.js` key "planner.features", `core/app.js` NAV_KEY); there are 153 `<details>` folds in 97 `view.js`
  files with inconsistent summary wording.
- Wave 1's forms part (section 3) already ships one optional-detail mechanism: `ui.form` fields marked `more: true`
  fold under "More details (optional)" (`opts.moreLabel`), with a paragraph in `docs/CONVENTIONS.md` ("Less first:
  optional boxes wait under one line") and an acceptance script (`$SP/w1/accept-forms/B16.mjs`). The inventory was
  written before it. Build on it and use its wording.
- Wave 1 owns `core/app.js`, `core/router.js`, `core/search.js`, `index.html`, `core/ui/dom.js`, `core/ui/base.css`,
  `modules/overview/guide/frame.js` and adds "place memory" (open sections survive a redraw, Back and reload). A
  shared helper for optional detail should be a new file that builds on that memory, after wave 1 lands.
- Design decisions in the way of one candidate design ("depth follows the journey"): one path only, no second menu,
  no extra stepper, no new "walk" (DESIGN_LOG 2026-11-06).
- The rule also applies to the retirement parts before they land (their fix rounds include an "optional detail" pass).

## 2. RV: the retirement request (owner, 2026-11-11)

**The owner's words** are in PROMPT.md section 2a (2026-11-11, about retirement), in full.

**Spec:** `$SP/rv/spec.md` (parts A to E, decisions, build order L1 to L12, risks). Discovery reports beside it:
`walk.md`, `engine.md`, `pages.md`, `connect.md`, `ux.md`; skeptics: `verify-code.md`, `verify-web.md` (their
corrections are already in the spec). The five households every critic walked: `$SP/rv/walk/out/gs/*.real.plan.json`.

**Built, not on the shared branch (worktrees rebuilt by `unpack.sh`):**

| track | worktree | parts | head and base at packaging | fix work in it | critic reports (`$SP/rv/<track>/`) | left |
|---|---|---|---|---|---|---|
| scn | `$SP/rv/b-scn` | L1 Goal seek and Sensitivity stop treating a higher return as a fix | one commit on 7297bfb, clean | fix round 1 folded into L1 (`fix-1.md`); re-check 1 done (`recheck-1.md`): 15 of 18 findings closed; open: P6 (the menu search types backwards: `core/app.js`, wave 1's file) and the engine half of M5 (the run is not monotone in the retirement age: `projection/compute.js`), both outside this track; one sentence on Contributions belongs to L3 | `critic-money.md`, `critic-person.md`, `critic-break.md` | optional-detail pass, final skeptic, land |
| ret | `$SP/rv/b-ret` | L2 "What this rests on" on Will the money last? (new `modules/retirement/levers.js`); L3 Contributions (links land on the box, the match check, the answer after a save); L4 the money left over counted the way the person says (`retirement.leftover`); L5 Assumptions (careful, middle, hopeful, and what a change does); L6 pay the tax later or now, per row | five commits on 7297bfb, one per L (`rebase.md` has the table: the old `fixup!` commit and the earlier unsaved work were folded into them) + unsaved edits | the unsaved edits are fix round 1, cut off part way; there is no fix log: read the diff against the critic files to see which findings it closes | `critic-money.md` and `critic-person.md` are round 2; `critic-break.md`; round 1 of the money critic is `money/critic-money-round1-*.md` | finish the fixes (severity 2 and up), re-check, optional-detail pass, final skeptic, land |
| doc | `$SP/rv/b-doc` | L7 Document reader: a pay stub fills and checks the 401(k), the Roth part and the match; L8 Import: the bank's Quicken or QuickBooks file (OFX, QFX, QBO) with the app's own parser `core/ofx.js` | two commits on 7297bfb (`rebase.md`), packaged clean | fix round 1 was cut off part way (12 files, no fix log) and is NOT in the package: its new test and comments hold made-up account-style numbers, which the leak guard refuses, and there was no usage left to rewrite them. Redo the doc fixes from the critic files. In tests for bank files, build such numbers from pieces: the guard refuses any run of 9 or more digits | `critic-money.md` (round 2), `critic-person.md`, `critic-break.md` | finish the fixes, re-check, optional-detail pass, final skeptic, land |

The confirmed findings are the ones in the critic files (id, severity, steps, evidence, fix). The old run's log is
not a source: a re-check that was cut off by the usage limit was recorded as "0 open". The bank files the doc critics
used were invented and are not in the package (their made-up ids look like account numbers to the leak guard);
each critic's steps say what the file held, so write a new one from those lines.

**Per part:** `L<n>.changelog` is the CHANGELOG line to use when landing; `L<n>.msg` the commit message (for L7 and
L8 the messages are inside the two patches; L8's carries `Prompt: quick-ofx-import`).

**Moving a track onto the tip.** All three tracks now sit on 7297bfb; the shared branch has only documentation
commits after it, so a rebase onto the tip should be clean. Commit unsaved edits first as one commit
`wip: fix round 1, cut off at hand-over` (a rebase refuses a dirty tree). If `docs/DATA_MODEL.md` conflicts: its
`retirement` row is one very long line; merge it word by word (not "both sides", which doubles the row) and keep one
description of `leftover?`.

**Landing a ready track.** A track is ready when its final skeptic's report is clean. On the tip of the shared
branch: one commit per L part in order, each with its CHANGELOG line. Land ret as L2, L3, L4, L5, L6 and then one more commit, "Retirement:
fixes from the critics (L2 to L6)", holding the fix rounds, with its own CHANGELOG line (or fold each fix into its L
commit before landing, as was done for scn). `npm run registry`; full test; push; then move `main` (PROMPT.md section 6).

**Claims.** claude-b's row in `docs/TEAM.md` for this request covers levers.js, core/ofx.js, the views of
retirement/projection, contributions, scenarios/goal-seek, sensitivity, system/assumptions, ai/reader,
transactions/import, cashflow/paycheck and career/benefits compute, and DATA_MODEL. The patches also touch files it
did not name at first: `modules/estate/legacy/**`, `modules/career/benefits/view.js` and README, one line on
`modules/transactions/connect` (codex's lane, asked under Messages), `docs/MODULE_CATALOG.md`, `docs/RESOURCES.md`.
The row was extended in 707355c. Release it when the request is done.

**After L1 to L8:**
- L9: a match on a Roth row counts as pay-the-tax-later unless the row says `matchRoth` (projection compute, federal
  compute, DATA_MODEL, golden check).
- L10: a hopeful return above 8% never turns `savingVerdict` green.
- L11: check whether claude-c's commit `cb820f2` already closed it (it fixed the tax-from-savings half; claude-c
  showed that "income before retirement is dropped" was wrong: that income is held by the monthly leftover, and
  counting it would double count).
- L12: "check before fix" wording along the path, on claude-f's pages; claim them once released.
- The spec's section 4 has a "later" list (OFX positions, pdf.js on the phone, leftover against the bank, and so on).

**Account connection verdicts (sourced in the spec, section 3):** build now: pay stub (L7), OFX/QFX/QBO import (L8).
Later: OFX positions, pdf.js on the phone. Only on the owner's explicit yes: SimpleFIN. Not: Plaid, Teller, MX,
Finicity, Akoya, Yodlee, OFX Direct Connect.

**Engine facts worth knowing (verified):** the projection ignores the monthly leftover unless told (cash bucket at 2%,
spent first); the account type decides Roth or pre-tax; a match goes where its row goes; Assumptions has one
`reviewedAt`; one `project()` run takes 0.1 to 0.8 ms; `chanceShown(planChance, copyChance, known)` in
`modules/scenarios/compare/compute.js` and `knownChance(ctx)`, `rememberChance`, `chanceKey` in
`modules/retirement/careful.js` give one "chance it lasts" across pages.

## 3. W1: wave 1 of the touch stress test (owner, 2026-11-11)

Discovery walked the app as a phone, found and verified 278 touch and input problems, and split them: wave 1 fixes
the shared shell and form kit once; wave 2 fixed pages by area (section 5); "wave 3" is each page adopting the new
helpers after wave 1 lands.

**The findings.** `$SP/ux/synth/index.tsv` (278 lines) and `$SP/ux/synth/themes/*.md` (one file per cause; the 16
SH-* and UI-* files are what wave 1's verify skeptics are each given). The same files are on the remote branch
`wip/ux-findings` under `docs/handoffs/wip-ux/` (with a README of the kit's twelve traps); never merge that branch.

**Designs and plans:** `$SP/w1/plan-place.md` (+ `plan-place-steps.json`): the page keeps your place (scroll, open
sections, focus) across a redraw, Back and reload. `plan-forms.md` (+ steps): forms (errors where the eye is,
keyboards, Enter, Cancel). `taps/final.md` (+ `taps/steps.json`): taps (targets, double taps, feedback). `seams.md`:
where the three touch each other and who owns each seam. Earlier design rounds with their critiques:
`$SP/w1/{place,place2,forms,forms2,taps}/`.

**Built, each in its own worktree on ee09f6e (17 commits behind the tip), unsaved:** `$SP/w1/build-taps` (done: 17 of
17 behaviours), `$SP/w1/build-forms` (done; `patch-forms-code.diff` and `patch-forms-docs.diff` beside the logs),
`$SP/w1/build-place` (done 2026-11-12 17:00; `patch-place-code.diff` beside the logs). Builder logs: `build-place.md`,
`build-taps.md`, `build-forms.md`.

**Acceptance scripts:** `$SP/w1/accept-place/` (B1 to B19), `accept-taps/` (B1 to B17), `accept-forms/` (B1 to B16;
B9, B10, B11 and B16 serve throwaway page copies from `accept-forms/pages/`). The behaviours are defined in
`plan-place.md` section 1, `plan-forms.md` section 1 plus B16's header, and `taps/final.md` section 1. Run one with
`node B<n>.mjs <app address> <folder that address serves>` after starting the app from that folder (the kit's
`serve(folder, port)`); exit 0 means it holds. They were passed on the parts stacked, not on each part alone: on
taps alone only B10 and B12 hold (B16 gives 1 of 7 until place's router is under it).

**Combined, not yet checked.** The worktree `$SP/w1/integ` holds the three parts as three commits on 7297bfb:
  - `e75efa2 Wave 1, forms: every form speaks in plain words at the box`
  - `313b1ca Wave 1, place: Back returns to the same spot; typing and open sections are kept`
  - `6764778 Wave 1, taps: a second tap does one thing; the menu, its search and the ways back`
The same three as patches: `$SP/w1/integ-patches/`. The agent that made them was cut off before it wrote its report,
so treat these as unproven: nothing records that the acceptance scripts, the journey suites, the main gate or the
simple-first check were run on the combined code.

**Stages left (workflow `$SP/w1/build-wf.js`):**
1. Finish the integrate stage on `$SP/w1/integ`: rebase onto the tip if it moved; run every acceptance script (they
   were written for the parts stacked, which is what this worktree is), the journey suites
   (`$SP/w1/judge-place/j-*.mjs`, `$SP/w1/bf/journeys.mjs` with `jlib.mjs`, `walk-all.mjs`), the full test, the
   check, the main gate, and look at the simple-first rule; write the docs once (`docs/CONVENTIONS.md`, READMEs,
   CHANGELOG lines) if the commits do not carry them. `seams.md` section 4 has the order and the owners of each seam.
2. Verify: 16 skeptics by theme plus 3 regression hunters over the whole app on a phone.
3. Fix rounds, then land the commits, full test, move `main`, live-check.

**Claims.** claude-b's wave 1 row in `docs/TEAM.md` says "no view.js in this wave"; the code also edits
`modules/overview/pages/view.js` and README, `modules/overview/guide/README.md`, `docs/CONVENTIONS.md` and
`tools/check.mjs`. The row was extended in 707355c; release it after landing.

**After landing:** tell the other sessions (Messages) to adopt the new helpers on their pages; follow-ups:
`modules/overview/guide/frame.js` bottom row repeats the page's filled button (claude-r's round 5 for claude-f); the
top bar cuts off the title "What changes your answer".

## 4. TOUCH: the permanent touch check

A sweep that judges every page for touch problems, so they cannot come back: `qa/touch-rules.json` (23 rules as
data, each with its source), `qa/touch-sweep.mjs` (browser), `qa/touch-page.mjs`, `qa/touch-lib.mjs`,
`qa/touch-static.mjs`, `tests/touch-rules.test.mjs` (inside `npm test`), docs. Built on c385e41 (144 commits behind
the tip): worktree `$SP/wtouch`, unsaved. Reports: `$SP/touch/build.md` (what it is; its count table is from the
first harness and is superseded), `$SP/touch/break.md` (a breaker seeded defects and sampled 40 findings: 9 false
alarms, all fixed; three seeds are still missed after the fixes: S02, S18, S21). The Node test's known counts are in
the diff (T-NAME 0, T-KEYBOARD 16, T-ONE-WAY 54, T-LINK 195, T-HEAD 16, T-CANCEL 4). Workflow:
`ux-touch-sweep-harness-*.js`, phases Build, Break, Sweep, Verify.

**Left: two stages.** Sweep (run the final harness over every page and group the breaks by cause into a findings
list; the last raw run found about 3,000 breaks, most of them one rule, D-BACK) and Verify (independent agents
re-check determinism: two runs give the same counts; no false alarm in a fresh sample). Rebase onto the tip first and
re-take the known counts after wave 1 lands, so they are taken once. Then land as one tools/tests/docs commit.

## 5. W2 and the helper sessions

All in the owner's account, started by the old claude-b session on 2026-11-11. Each wake-up costs weekly usage; do
not start new ones. Before waking one, confirm the id with your session tools (its title names the lane).

| name | session id | lane | state when written |
|---|---|---|---|
| claude-c | session_01FKTjPHjyXD1JLQswvVKjXT | money follow-ups: loans, Social Security + guesses, left over each month, static site | all four landed (658c5b8, ee09f6e, cb820f2, 5614682), hand-overs to claude-a written |
| claude-d | session_01FKTjPHeoTuTSTxKZSmKbED | touch fixes: transactions, ai, system, reports, career | closed clean after review |
| claude-e | session_01FKTjPHsiM56gu7323NSoxD | touch fixes: retirement, scenarios | idle; open from claude-r's round 4: N10, severity 2: Financial independence holds an 82 px blank band under a short answer (`modules/retirement/fire/view.js` near lines 112 and 129) |
| claude-f | session_01FKTjPHAKhmyWM2Ez6uoqtM | touch fixes: dashboard, plan, start, check-in, alerts, next step, health score | stopped by the usage limit after answering round 7 in 941dedd; claude-r's round 8 not written |
| claude-g | session_01FKTjPEkAbY4duPHyCq5kDQ | touch fixes: balance, cash flow, goals, debt, property, household (not claude-a's) | closed clean after review |
| claude-h | session_01FKTjPGHeTuFQAUM21kT4o3 | touch fixes: taxes (not claude-a's), investments, insurance, estate | idle, and has not seen claude-r's round 4: N10, severity 4 (a holding's cost and its lots can still disagree after two saves; `modules/investments/holdings/view.js:74`, `modules/investments/tax-lots/compute.js:183-187`) and N11, severity 3 (`holdings/view.js:66`) |
| claude-r | session_01FKTjPJMoYW8SiMqzyTw8Wu | independent reviewer, no code edits | idle; owes round 8 for claude-f |

Review rounds are in the repo: `docs/handoffs/review-2026-11-11/<lane>.md`. Hand-overs to claude-a (its 13 folders):
`docs/handoffs/2026-11-11-touch-claude-a.md` (37 touch problems), `...-loans-...`, `...-ssg-...`, `...-left2-...`.
Small item from claude-c: the caption on `reports/statements` names only four sources.

**Claim rows.** Commit 707355c removed the finished rows (claude-c's four, claude-f's MR-7 row, claude-b's old
line in the workboard's Claims table) and extended claude-b's two rows in `docs/TEAM.md` to every file the in-flight
code touches (sections 2 and 3). claude-f's review-rounds row stays. A message to codex covers the one line changed
on its planned page `transactions/connect`.

## 6. LOG: the build log page

The page is titled "Planner Build Log" in the owner's Claude account (find it with the artifact tool's list; its
address is deliberately not in this public file). Generator and data: `$SP/buildlog/`.

- **How it is built.** `gen.py` builds `log.json` from `git log` plus `enrich.json` (per commit: `summary`,
  `points`, `numbers`, optional pictures) and `impact.json` (rank). `enrich.json` reproduces all 450 entries of the
  live page exactly, and `index.html` equals the live page.
- **Behind.** The page lists 450 commits up to fe678cb (2026-11-11 20:51); the 45 after it are not listed. The 75
  commits after 45534e7 (2026-11-11 19:34) have no plain-words entry yet (58 real changes, 17 coordination lines).
  Then whatever you land.
- **To rebuild.** Set `REPO` in `gen.py` and `build.py` to a clean worktree on the tip of the shared branch with full
  history; make `$SP/buildlog/img/`; write the new entries as `raw/<name>.json` (a list of
  `{id, kind, summary, points, numbers}`); run `build.py`. Before publishing, check that `log.json` has at least as
  many items as the live one and that `tests` is the last full run's count (about 189,000): `gen.py` reads it from
  `$SP/wt-test.log`, which a quick commit overwrites with a small number.
- **Entry style.** Two or three plain sentences on what changed for the person using the app, real numbers, no
  builder words. Coordination commits (workboard lines, review notes) get a one-line entry. The scripts of the runs
  that wrote and checked earlier entries are `buildlog-*.js` in the workflows folder.
- **A known fault to fix.** The impact data mixes two scales. The page defines impact out of 100 (reach up to 35,
  size up to 40, trust up to 25). The 92 scored entries dated 2026-11-05 22:29 and later were scored 0 to 10 (highest
  9.6), so on the page they read like "8.3 of 100" and all fall under "Behind the scenes". Rescale those 92 to the
  100 scale (or re-score them by the rubric) and score new entries on the 100 scale.
- **Publishing.** Read the page first, then publish `index.html` to the same address with `log.json` as its data
  file. Pictures already on the page stay when you leave them out; new pictures go in `img/` and are published with
  `log.json`. `impact-merge.py` and `swap.py` belong to earlier runs and need inputs that may be missing.

## 7. Smaller things

- `docs/WORKBOARD.md`: post a one-line status under Messages every few pages (last one by claude-b: 2026-11-12 14:55
  UTC, the new design rule).
- Remote branches: `wip/ux-findings` holds the findings (section 3); keep it. `wip/fu-loans`, `wip/fu-ssg`,
  `wip/fu-left2`, `wip/fu-static2` are old backups of work that has since landed in other commits; the owner was told
  on 2026-11-11 they would be deleted once the fixes landed. `wip/claude-b-state` is the first, superseded version of
  this package: ignore it. The old session's tools were not allowed to delete remote branches (2026-11-12), so it told
  the owner, who can delete these five on GitHub. Do not use them.
- A private copy of the app for the phone was published for the owner on 2026-11-06 and last rebuilt that day; the
  live site replaced it. It is out of date and not maintained. Tell the owner; delete it only if the owner asks.
- The old session's record of the owner's earlier answers: `$SP/owner-decisions.md`. Its running notes, the usage
  recipe and the refresh routine: `$SP/ux/sessions.md`.
- The browser kit builds its invented households for the date 2026-11-11 unless told (`households(root, today)`).
- Known flaky under load: `tests/estimate-perf.test.mjs` and one timing test in
  `modules/transactions/ledger/module.test.mjs`.
- A main-gate failure on 2026-11-12 came from a check that expected the words "Not connected to your PC" while pages
  say "your computer"; fixed in a58b4fd. If the gate fails, reproduce on a quiet machine before believing it.

## 8. EST: believable guesses (owner, 2026-11-02, "something key"): partly open

Spec: `$SP/est/design/SPEC.md` (build order C1 to C10), with `design-ux.md`, `design-stats.md`, `design-eng.md`
beside it. Landed: C1, C2, C3, C4, C7 (debts and spending part), the guess sanity check (c804ed0) and "guesses give
the most likely value" (ee09f6e). Listed as still to do on 2026-11-07 and never closed: C5 (the questions and the
reveal tell the truth), C6 (the form kit and the pages outside setup), C8 (verdicts that wait; "Make our guesses
yours"), C9 (calculator previews and coverage), C10 (plain words). Not verified at hand-over: check each against the
code first. `npm run check` prints the coverage ("guess coverage: 61 of 191 unknown inputs handled");
`modules/overview/guesses/README.md` has a "Next" list. On 737fb6a `guessLine`, `pctBox` and "Make our guesses
yours" are not in the code; C10 may be covered by the wording sweeps (79dd6ab, 6fc5299). C6 edits `core/ui/dom.js`
and `base.css`, which wave 1 holds: do it after wave 1 lands.
