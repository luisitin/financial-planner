# Check of 2d8edfc (w5, take-home)
- Finding closed: Paycheck (family) says "About $10,799 a month lands in your account from your paychecks." plus "With business income before tax, $11,398 a month reaches your bank, as on Income."; Income unchanged at $11,398.
- Diff only in allowed files; compute.js is one added export (bankOf). Trailer and one CHANGELOG line OK. known.json lowered only.
- Tests (967, 0 fail, 12 pre-existing todo), check OK, leak-guard OK. Invariance run (tests/*invariance*) still running at the end of my check; builder reports pass, compute()/takeHome() untouched in diff.
- Screens: family dark 390, renter, blank, freelancer (Paycheck and Income), family Income 320 dark: one filled button each, no sideways scroll, no errors.
- Nits: design-log entry dated 2026-11-26 (today 2026-12-07) - cosmetic.
