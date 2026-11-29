# d2 Debts in one place: design (claude-b, 2026-11-29)

Worktree wt/ at c4e226f. Base copy ../base served on 9759 for before pictures; my app on 9750.
Households looked at: renterDebt (Riley: 3 cards 24-29% and a car loan), family (Visa, car loan, mortgage; $210 extra set on Debts),
blank (new phone). Before pictures: shots/base-<page>-<household>.png and shots/<item>-before.png.

Proof that nothing moved: no compute.js output changes. Where a page needs a new figure it comes from a NEW exported helper
next to compute() (payoff: ownWay), never a new key in compute()'s output; tests/ud-d2-debts.test.mjs runs every touched
compute() over every invented household (qa/fixtures) at c4e226f and now and compares JSON.

## 1. One short debt form on Debts (j2-F19, p4-cards-add-3pages)
Now: "+ Add a loan or card" goes to Net worth (19-type list, no rate, no payment), then "Next: its rate and payment" back to
Debts for a second form. Three pages for a first card.
After: on Debts itself, "Add a debt" form (open on an empty page, folded behind outlined "+ Add another debt" once there are
debts): kind as chips (Credit card / Car loan / Mortgage / Student loan / Other), then "What you owe", "Paid a month",
"Interest rate a year"; "More details (optional)": "What to call it" (blank = the kind's name, "Credit card"), "Lender",
"Whose it is" (2+ adults), and for a card "Credit limit". Save "Add it". Writes in ONE store.update exactly what the two forms
wrote: accounts[] { id, name, type, institution, balance, asOf: today, ownerId, history: [] } (+ the balance guess marked when
left blank, + unmarkOnAdd for a kind kept as one figure) and debts[] { id, accountId, rate, minPayment, extra: 0,
termMonths: null, startDate: "", securedBy: "", creditLimit } with saveField for rate and payment (our guess when blank),
escrowKept for a mortgage as the old Debts form did with no tax-and-insurance answer. Pure writer in
modules/balance/liabilities/add-debt.js (addDebt(draft, input, guesses, today)); test proves it equals what the old
Net-worth-then-Debts writes produced (recorded from the base app in the browser: old-*.json) field for field.
Green line: "Visa card added: $2,400 owed, $75 a month at 22.9%." + Undo.
?add=1 on Debts opens the form (Credit cards' and the empty debt pages' buttons); ?back=<page> puts "Back to <page> ›" on the
green line.
Tests pinning old words: liabilities module.test (hero "What do you owe?" text, "Add a loan or card"), guide journeys "add" step
(Net worth: not in my files: for the lead).

## 2. Plain case first on Pay off debts (j2-F21)
Now: "Debt-free by March 2039" assumes each finished payment rolls on; said only in small print.
After (plan never saved and some debt ends sooner only by roll-over): h1 "Car loan gone by October 2029. Mortgage gone by
June 2043." (2 debts), or "Last debt gone by January 2046" (3+), lede "$2,790 a month: $X of interest at the payments you make
now." Then the move card: "When the Visa card is paid off, keep paying its $150 onto the next debt: debt-free by March 2039 and
$Y less interest." + "Save plan" (outlined when another filled button is on screen). Rates: rate as typed (fmt.pct with up to
2 decimals: 3.75%). Order goes behind "More options".

## 3. One-tap extras (j1-debt-one-tap)
Chips "+$50: Jun 2030, saves $612" / "+$100 ..." / "+$200 ..." / "Type my own"; a tap saves at once: green
"Saved: $100 more a month. Debt-free by August 2028, $1,425 less interest." + Undo. One debt: no Order.

## 4-12: see build.md for each as built (refinance headline both sides; ratios verdicts first; mortgage answer headline;
renter-aware empty states; payoff ticks/hero/extra/stale line; credit cards instruction first; credit score verdict/edit;
More on this; 0% example named).
