# j2 findings (Ana's task walk), appended as found

## j2-F01 The letter in a money box is dropped silently: "8o000" becomes "$8,000" (sev 3, app, S)
Evidence: Question 2, "Pay before tax": typed 8o000 (meant 80,000, o for 0). The box showed "8,000" after leaving it, no word about the dropped letter. The app then asked "Ana: how often does $8,000 come?" -- a tenfold wrong figure accepted as typed. (On an iPhone the decimal pad has no letters, so this bites paste, Android keyboards with a letters row, tablets and laptops.)
Fix: in the shared money box (core/ui form kit: the function that formats on blur), when the raw text held a letter or more than one decimal point, keep the cleaned figure but show one quiet amber line under the box: "We read that as $8,000. Check it." and keep focus on the box. One change reaches every money box.

## j2-F02 "U.S.." double full stop under the pay box (sev 2, one, S)
Evidence: Question 2: "Our guess: typical full-time pay in the U.S.. Leave it empty to use it, or type yours: it matters most." shots/06-q2-iwork-b.png
Fix: the guess line joins "<source>." to a source that already ends in a full stop; trim a trailing "." from the source before adding the sentence end (the guessLine helper in the form kit, so every guess line is safe).

## j2-F03 Two welcome screens before the first question (sev 2, one, S)
Evidence: first open: Dashboard "Your financial plan ... Set up my plan >" then a second welcome "Let's build your plan ... About 5 minutes ... Let's go" before Question 1. Both promise the same thing ("about five minutes" twice). shots/01-first-open.png, shots/02-setup-q1.png
Fix: on a phone with no plan, "Set up my plan >" goes straight to Question 1 (the Dashboard hero already made the promise), or the Dashboard of an empty plan IS the "Let's build your plan" card with its three benefits and one "Let's go". One tap less on the very first action.

## j2-F04 First screen says "on your own computer" to a person holding a phone (sev 2, one, S)
Evidence: Dashboard, first open, 390 px: "Everything about your money in one place, on your own computer. Nothing here goes to the cloud." The next screen says "Everything stays on your own devices."
Fix: modules/overview/dashboard/view.js hero: "Everything about your money in one place, kept on this phone. Nothing goes to the cloud." (use "this phone" / "this computer" by screen width or the storage in use; the setup footer already says "your own devices").

## j2-F05 The empty Dashboard's six numbered rows compete with the one button and are in a different order from the questions (sev 3, one, S)
Evidence: under the filled "Set up my plan >" sit six tappable rows numbered 1-6: "1 Add your accounts and balances, 2 Add the people in your household, 3 Enter what comes in each month ...". The questions that follow go: people (Q1), what comes in (Q2) ... A newcomer reads the numbers as the order of work and can tap row 1 and land on an empty list page outside the questions.
Fix: on an empty plan make the card a plain, untappable preview without numbers ("What your plan will hold": people, what comes in, what goes out, what you own and owe, a goal), or put the rows in the question order and send every row to the matching question (#/overview/setup/<id>) instead of the module page.

## j2-F06 A missing zero on a big figure goes through with no question ($42,000 home) (sev 3, many, M)
Evidence: Question 4 "About how much is in each?": the box "Your home" shows the gray guess "$ 350,000"; typed 42000 (meant 420,000). Continue answered "Got it: about $103,000 saved and invested in all." and moved on; nothing asked about a home at an eighth of the guess. A slipped zero is the commonest phone typo and it then drives the mortgage guess, net worth and every result.
Fix: in the shared guess box (form kit: guess / guessLine) add a soft check on blur when the typed figure is under a fifth or over five times the guess AND the guess exists: one amber line under the box, "$42,000: is a zero missing? Typical here is about $350,000." with no block (Continue still works). Same helper on Net worth, Debts and the setup's amounts: every box that already carries a guess gets it for free.

## j2-F07 "Is the $60,000 Ana's alone, or both of yours?" under a heading that already says "Ana's retirement savings" (sev 3, one, S)
Evidence: Question 4 amounts, after typing 60000 under "Ana's retirement savings / Saved so far" a new question appears: "Is the $60,000 Ana's alone, or both of yours?" [Ana's alone] [Both of ours] "Tell us and we'll share it out by pay. Not sure? We count it as one person's." Right below is a separate section "Bo's retirement savings" with its own box. I stopped: the heading says it is Ana's; why ask? If I say "Both of ours", do I leave Bo's box blank? shots/13-q4b-match.png
Fix: modules/overview/setup (have-amounts): when the second person has their own retirement box on this screen, do not ask. Ask only when there is one shared box. If it must stay, move it up front as one choice for the pair: "One total for both of you" / "One box each", and hide Bo's box when the total is chosen.

## j2-F08 "1 of the 4 are our guesses for now." (sev 1, one, S)
Evidence: green line on entering Question 5: "Got it: about $103,000 saved and invested in all. 1 of the 4 are our guesses for now."
Fix: "1 of the 4 is our guess for now." (plural only from 2).
