# p1: Overview pages audit (round 1) -- running notes
App: commit d36c246, 390x844 phone, sandbox. Households: family (full), new phone (plan null), samMidSetup (almost nothing).
Text of every page x household is in dumps/<household>-<page>.txt ; screenshots in shots/.
Note for whoever continues: core/taps.js swallows a second tap 120-800 ms after one that navigated; pause ~1 s between taps in scripts or Continue looks dead (it is not a bug).

## Raw observations so far (to be turned into findings)
- dashboard/family: "Your plan: step 2 of 8" above the button, and at the foot the fold "Set up your plan: all 6 steps done" -> two step counts for "your plan" on one page.
- dashboard/family: first row's help is 5 lines / 28 words: "After tax, bills and saving. About $58,000 a year builds up in checking, savings and your goals, and $15,800 more goes into retirement." beside "$3,884" (x12 = $46,600, not $58,000: cannot be reconciled by a reader).
- dashboard/samMidSetup: filled button wraps to 2 lines "Continue your plan: Enter what goes out >"; page is 2.6 screens; "Fill in what you skipped" card.
- plan/samMidSetup: "What to do next: Nothing urgent. Keep going as you are." while three rows above say "Not worked out yet: needs your spending." -> confident answer on nothing. Also "All 1 of our guesses >".
- start/new: h1 "Let's build your plan" + "Start here" + "Build my plan" (same thing three times); "Just exploring? Go to the dashboard" vs "Just looking? See a pretend family's plan" (near-synonyms).
- setup Q1 holds four asks (name, who, children, state), Continue at y=953 (below the fold) though the intro says "one at a time".
- setup Q2 ask on empty Continue is good ("Tap the one that fits ... Show me").
