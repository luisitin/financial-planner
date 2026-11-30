# uh/h1 build notes: p8-roth-first-view-dense (retirement/roth-conversions)

States of the hero (view.js), each keeps a true headline:
- not ready (needsFirst): unchanged.
- no-pretax (nothing to convert): unchanged, outlined "Add it on Net worth".
- no-years (started / owner-younger / until / none): unchanged.
- fails (money runs out either way): unchanged.
- helps, small gain: headline "Converting makes little difference..." kept; tax line short; wait line + today's dollars + flat rate go to "What this assumes".
- helps: headline "Moving about $X to a Roth in Y would leave you about $Z better off at the end, after tax." + one short tax line + filled button (unchanged label).
- helps, plan already uses the best: same headline + "Your plan already does this." no button.
- behind (plan's own setting worse): the two lines and "... instead" button unchanged.
- no-help: unchanged.
Notes from the projection: a note that says something is missing/not counted stays a notice in sight (R9 #5); the rest go in the part.

Commit 2895a83. Narrow run: 13307 tests, 0 fail (13 todo of claude-a's lane). check OK, leak-guard OK.
Wide run file by file: every invariance test and the module tests of the 8 folders with invariance*.json, guide, glossary: all pass, no words-back needed.
Shots: scratchpad/uxb/uh/h1/shots/1..5 (390 retired couple, part opened, after Use this, 320 full, family dark 390).
