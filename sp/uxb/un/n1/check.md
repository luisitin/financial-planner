# Check of un-n1 (3100cbf, 6efbf33) -- ready to land
- Finding closed: Tax, year by year says flat $170,917 vs real $174,664 in plain words with one outlined "Open Withdrawal order" (names Withdrawal order's real button "Work out tax at the real rates", which exists); no flat tile; "30 of 31 years" tile; year rows 3 lines at 390 px; "pay and withdrawals". Bracket explorer: headline, one ~25-word sentence, two tiles, rest in "3 more numbers · $33,538 deducted"; chips/slices/list intact.
- Seen: family, retired couple, empty, sam, jordan, patLee, ruth, freelancer, demo; 390 and 320 px (no sideways scroll), dark mode.
- Diff only in allowed folders + tests + CHANGELOG (2 lines, one per commit); trailers match trailer.txt; Agent: claude-b; no model named. Digests untouched; words-back helper n1Back used with comment.
- Invariance: compute() base vs head for 64 household/mode combos: 0 diffs (flat note aside, by design).
- Tests: the listed set 747 pass / 0 fail on rerun (first run had one first-view failure on renterDebt, a 3 s timing race under load; not reproduced, passes alone at base and head). check OK, leak-guard OK.
- No Owner chose / R9 row 10 line undone. design-log.md matches what is built.
- Notes: tests/first-view.known.json can be lowered at landing; "How this is worked out" still says "ordinary income"; 320 px "3 more numbers" wraps (core/ui/more.js).
