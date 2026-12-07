# Check of 9872195 (Social Security answers every household)
Finding closed: yes. Browser looks (390/320, dark, family, Pat and Lee, retired couple, renter, empty, Back): best-ages card second, rounded headline, Add Sam's button opens Sam's part, focuses amount box, plan unchanged; no overflow, no page errors.
Open: modules/retirement/claiming/module.test.mjs "Social Security page: one 'More on this' row..." fails (pins the old foot row; file outside the brief). Needs updating by the lead at landing.
Other: retirement/fire first-view test failed once under load (drawing timed out), passes alone, page untouched.
Nit: after tapping Add Sam's, hero button and Sam's Save are both filled (first view is fine). Design log omits the shortened Claim-at-age hint.
Diff only touches allowed files; compute.js additions only; known.json lowered for this page only; one CHANGELOG line; trailers right.
check, leak-guard OK; first-view-node ok for the page.
