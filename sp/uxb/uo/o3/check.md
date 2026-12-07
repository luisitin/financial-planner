# Check of uo/o3 (a4e4334, 405d4db) -- ready to land
- Finding closed: Ruth/empty plan read "Your papers" with "Your will"...; couple (Ana, Bo) "For each of you" with "Ana's will"; "For the household" holds only the guardian. Intro two sentences plus shut "More about these papers"; stays open after a tick. Beneficiary audit rows show a worded pill; no emoji; tap still opens the form. Both pages end with question rows naming the page.
- Looked at phone 390, 320 dark, empty/one adult/family; no horizontal overflow (scrollWidth equals viewport).
- Diff only in allowed folders plus tests/uo-o3-estate.test.mjs and 2 CHANGELOG lines; compute.js additions only; no digest or known.json change. Trailers right, no model named.
- Tests: 953 run, 941 pass, 0 fail, 12 todo; check OK; leak-guard OK.
- Minor: Legacy goals on an empty plan has no question rows (a deliberate word-budget trade; pages still reachable from the menu). Raised beneficiary word cap 110 to 135, with a comment.
