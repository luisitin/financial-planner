## 2026-11-26  Auto, home, umbrella: an "Add the ... policy" link opens Policies on that kind (p10-08, p10-11)
Finding: Auto, home, umbrella's "Add the home policy", "Add the renters policy", "Add the landlord policy" and "Add the car policy" all opened Policies with no kind, so the add form started on Life; "Add the car's liability limit" opened the list, not the car policy; "Policy terms" read "all entered" with every deductible blank.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the links keep their words and carry the kind (#/insurance/policies?add=home, ?add=landlord, ?add=auto); Policies reads ?add once per address, opens the add form on that kind (its chip tinted, or "Other kinds" shown with it picked for a kind with no chip) and brings it into view, writing nothing; ?edit wins when both are there; "Add the car's liability limit" opens the one current car policy's form (plain with two or more); "Policy terms" says "deductible blank" when only a deductible is missing.
Changed: modules/insurance/policies/view.js, compute.js (addKindOf, added), README.md; modules/insurance/property/view.js, README.md; tests/ur-r2-insurance.test.mjs.
Rule: a link that says "Add the X" opens the add form with X already chosen; a fold's status says "all entered" only when every box in it holds a figure.

## 2026-11-26  Holdings: pills wrap, "No price yet", "kind not known" (p6-holdings-add-errors)
Finding: a long kind pill ("Balanced or target-date fund", "Other (gold, commodities, crypto)") and the label pills did not wrap and ran over the value at 320 px; a holding typed with its shares only read "$0"; an unknown kind's pill said "pick a class", a word the page does not use elsewhere.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: the holdings lists carry a class and the page's own style lets their pills wrap inside the column; a holding with no price and nothing paid shows a muted "No price yet" where the value goes (headline, tiles and compute() unchanged); the amber pill reads "kind not known", beside the green line's "Pick its kind".
Changed: modules/investments/holdings/view.js, README.md, module.test.mjs (a comment); tests/ur-r2-holdings.test.mjs.
Rule: a pill wraps inside its column rather than run over a figure; a value that is not known is said in muted words, never $0.
