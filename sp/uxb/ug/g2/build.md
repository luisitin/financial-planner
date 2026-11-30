# ug-g2: p9-withholding-hero-wall (taxes/withholding)

## States the hero has today (view.js render, base 94c4294)
1. no income: "Is enough tax taken out of your pay?" + Add your income (unchanged)
2. two partners, pay unsplit: "You each file your own tax return" + Say whose pay is whose (unchanged)
3. two returns (filing separately, or partners split): April per return + Each return card (headline unchanged, true)
4. one return, owe, change is an add (guessed or typed; job W-4 or pension W-4P): NEW action headline
   "Ask Ana's work to take out $X more per paycheck" / "Ask your pension payer to take out $X more per payment"
   lines: "Two paychecks are left this year." / "In January, lower it to about $203 a paycheck." (raise / take the extra off)
5. one return, refund, change is a cut of >= $1: NEW "You could take home about $X more per paycheck"
   lines: paychecks left / "In January, change the form again: it stays until you change it." (or "The same change works next year too.")
6. about right: "Your withholding looks about right (our estimate)" / "... is about right"; line "Within a few hundred dollars either way: nothing to change."
7. owe, no paycheck left / no pay to take tax from (estimates): April headline kept; line from w4 estimates words
8. refund that is all credits: April headline kept; no change line
9. nothing typed, nothing estimated (unknown): question headline; one line; stat Tax for the year; filled "Type your pay stub figure"

Figures: hero stats Tax for the year / Taken out by December (sub "our estimate from pay") / Still to pay in April or Refund (sub "if nothing changes").
"4 more numbers" part dropped where the hero shows them (kept for two returns).
Detail -> new part id "exact" kind "how" title "Make this exact": worked-out line, the form's name in plain words, Step 4(c)/Step 3 wording, IRS button note, "Type your pay stub figure" (outlined).
Guide pins "What a paycheck withholds": kept.

## Log
- view.js: action headline + <=2 lines + filled form button + outlined Print + 3 ui.stat figures; "Make this exact" (own part, own title; only when there is a change or two returns, else its words stay in the hero, S7); numbers part only for two returns; answerHead keeps R7.
- Kind "how" with a pinned title failed S4 (vocabulary lives in qa/, not mine): used kind "own" with its own title (page has two own parts).
- Dropped "$0" figures: no April stat when about right, no stats when nothing typed and no tax.
- Tests: module.test.mjs (pinned words, one-line comments), guess-estimates (pinned words), first-view.known.json withholding entry removed (within budget), new tests/ug-g2-withholding-hero.test.mjs.
- Runs: targeted 478/0, wide 568/0 (no words-back needed), check OK, leak-guard OK. Browser: family 390/320/dark, retired, freelancer, demo, patLee, ruth, renterDebt; stub button opens paycheck part and focuses selfPer.
- Commit 368373e.
