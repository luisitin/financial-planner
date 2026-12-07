# Check of uy/y4 (commit 08cef05)

Verdict: finding closed; ready to land.

- Freelancer in the app (390 px): hero "Set aside about $1,591 a month for tax from your $6,500", "about 24% ... $19,088 a year". Small business says "about $19,088 of that goes to tax". Test pins state 3,189.54 and year 19,087.98 on both pages, to the cent.
- Empty plan (dark, 390): plain intro, one action, no overflow. Demo family at 390: no overflow. One filled button ("Use it for each month") on the freelancer first view.
- Diff is limited to the allowed files, plus tests/uh-h4-side-income.test.mjs, which also holds a stored digest of Side income's compute. It was chained to the fields-back helper with one import and one call. No digest was rewritten, skipped or left a key out.
- Commit ends with "Agent: claude-b" and the trailer's two lines, and names no model. One CHANGELOG line.
- Tests: side-income module, uy-y4, uh-h4, uw-w4, ua-a2, more, guide and glossary: 145 pass. First-view, modules, wording and static-host: 410 pass, 12 todo (claude-a's lane). All 32 invariance files: 184 pass, 0 fail, 1 skipped (ud-d3, "the base checkout is not here"). check OK; leak-guard OK.
- No outside importer of side-income/compute.js except tests.

Not done / nits:
- 320 px and the "save, reload, Back" walk were not run (drive.mjs has no width flag). The 390 px pages had no overflow, and the builder reported scroll width equal to screen width at 320.
- The design-log heading is dated 2026-11-26, but the work was done on 2026-12-07 (nit).
- The README still says "No new sum: compute() is unchanged" in the uh-h4 hero paragraph (stale, nit).
- The ud-d3 invariance test was skipped, so the check against the base checkout was not made.
