# p5 findings (goals + career)
- F: travel page shows literal text "null" under the Add button (both empty and family). Sev 4, goals/travel. Fix: find stray `${...}`/appendChild(null) in modules/goals/travel/view.js.
- F: goals/travel first view is a 9-box form, no answer, no empty explanation; family with a trip? still shows blank form first.
- F: goals/house empty: "A $370,000 home ... $2,300 a month ... Cash needed $89,700" confident numbers with no income; hero says "gray figure" (jargon).
- F: goals/vehicle empty/example: "$30,000 car $2,630 To pay cash" example presented as the answer; "$0 Saved by then at $0 a month".
- F: goals/goals: tiles "4 Goals none reached yet", "$3,287 Needed each month"; no one-line answer ("You are $2,337 a month short"). Empty-added goal "$0 Needed each month" + "Chance of reaching each goal / No date".
- Scores so far: goals 3, travel 2, house 3, vehicle 3
- F: prioritizer says "on time" in green for every goal while each row says "needs $1,189 ... gets $400 now" and Goals page says "behind" (contradiction). 
- F: side-income fold "The last 12 months none typed" open by default w/ 12 boxes; human-capital jargon title + "reduced by 6.0% for each year away"; salary hero 5 lines.
- Scores: charitable 3, prioritizer 3, salary 3, offer 3, side-income 2, human-capital 2
{
 "findings": [
  {
   "id": "p5-null-travel",
   "severity": 4,
   "reach": "one",
   "title": "Literal word \"null\" shows under the Add button on Travel and events",
   "evidence": "goals/travel at 390 px, empty and family plan: under the filled 'Add' button the page prints 'null' (shots/e_travel_bottom.png). It is a stray child in the form host.",
   "fix": "A null/undefined is appended as text in modules/goals/travel/view.js (drawForm, ui.form call near line 79-90, the 'editing ? ... : null' pieces). Filter nulls before ui.h/append (and make ui.h/dom.js ignore null children so no page can print it).",
   "routes": [
    "goals/travel"
   ],
   "effort": "S",
   "lens": "usability"
  },
  {
   "id": "p5-travel-form-first",
   "severity": 4,
   "reach": "one",
   "title": "Travel opens on a nine-box form with no answer and no first step in words",
   "evidence": "goals/travel first view: hero, then 'Plan a trip or a big day' with 3 chips and 9 boxes (What, When, People, Nights, Flights, Lodging, Food, Activities, Other costs), Add at 1100 px down (shots/family_goals_travel.png). No example result, nothing to see what it does.",
   "fix": "First view: hero 'Trips and big days' + 'What are you planning?' with the 3 chips + only What, When and one box 'Rough total cost (or leave empty and we will help)'. Fold the other six boxes behind 'Price it from its parts' (a more.js part). After saving, the answer line 'Put aside $X a month to have $Y by <date>, paid in cash' leads. Keep one filled Add.",
   "routes": [
    "goals/travel"
   ],
   "effort": "M",
   "lens": "usability"
  },
  {
   "id": "p5-remove-native-confirm",
   "severity": 4,
   "reach": "many",
   "title": "Removing a goal, offer, grant or trip uses a browser pop-up and has no Undo",
   "evidence": "Goals edit form > 'Remove Replace Bo's car': code calls ui.confirm (goals/view.js:142); in my run the tap changed nothing visible (the pop-up is native), no notice, no Undo. Same ui.confirm on travel:92, equity grants/shares, offer-compare 'Remove this offer', prioritizer 'Use these amounts'. App-wide note said removals confirm with notice and Undo.",
   "fix": "Replace ui.confirm with remove-then-notice 'Replace Bo's car removed. Undo' (a shared ui.removeWithUndo(store, label, restoreFn) in core/ui). One helper fixes every page.",
   "routes": [
    "goals/goals",
    "goals/travel",
    "career/equity",
    "career/offer-compare",
    "goals/prioritizer"
   ],
   "effort": "M",
   "lens": "usability"
  },
  {
   "id": "p5-prioritizer-on-time",
   "severity": 4,
   "reach": "one",
   "title": "Prioritizer says every goal is 'on time' in green while the same row says it gets far less than it needs",
   "evidence": "goals/prioritizer (family): 'Emergency fund ... needs $1,189 a month \u00b7 gets $400 now' then green 'on time (6/30/2027)'; Goals page says 'behind' for the same goal (shots/f_prio.png). 'Left over $1,548 every dated goal on time' reads as already true.",
   "fix": "Say what is true now: 'Today: behind. With these amounts: on time.' Replace the green line with two pills, amber 'behind today' and green 'on time if you use these amounts'. Retitle the tiles 'You can put toward goals $4,834 a month' and 'After all goals, $1,548 stays yours'. Page also lacks a hero; add one line: 'Which goal gets your money first'.",
   "routes": [
    "goals/prioritizer",
    "goals/goals"
   ],
   "effort": "M",
   "lens": "usability"
  },
  {
   "id": "p5-empty-confident-answers",
   "severity": 4,
   "reach": "few",
   "title": "Empty plans get confident-looking answers built on invented numbers (house, vehicle, giving)",
   "evidence": "H.empty(): goals/house shows 'A $370,000 home ... A month $2,300 ... Cash needed $89,700' under a notice 'Add your pay on the Income page'; goals/vehicle '$30,000 car $2,630 To pay cash ... $0 Saved by then at $0 a month'; goals/charitable 'Giving $3,000 a year $0 Tax it saves 0% comes back as lower tax' on a plan with no income.",
   "fix": "Label the made-up case first: a quiet line above the figures 'Example, not yours: a $370,000 home'. When income is missing, show the example under a fold 'See an example' and put one box 'Price of the home you have in mind' above. Hide '$0 Saved by then at $0 a month' tile when saving is 0 and say 'Type what you can save a month to see how far you get'. Charitable: if no income, show 'Add your pay to see your tax saving' instead of 0%.",
   "routes": [
    "goals/house",
    "goals/vehicle",
    "goals/charitable"
   ],
   "effort": "M",
   "lens": "usability"
  },
  {
   "id": "p5-goals-no-answer",
   "severity": 3,
   "reach": "one",
   "title": "Goals first view has three tiles but no sentence a layperson can repeat",
   "evidence": "goals/goals (family): tiles '4 Goals / none reached yet', '$20,200 Saved so far of $181,780 in total', '$3,287 Needed each month / you are putting in $950'; every goal is 'behind'. The reader must subtract to learn they are $2,337 a month short. Empty plan after adding one goal shows '$0 Needed each month' and 'Chance of reaching each goal / No date'.",
   "fix": "Lead with one line above the tiles: 'You are $2,337 a month short of your goals. Closing the gap takes Prioritizer.' (amber). Cut the tile 'Goals: 4 / none reached yet' (just a count). For a goal with no date show 'Add a date to see what it needs a month' instead of $0.",
   "routes": [
    "goals/goals"
   ],
   "effort": "S",
   "lens": "usability"
  },
  {
   "id": "p5-goals-row-dense",
   "severity": 3,
   "reach": "one",
   "title": "Each goal row packs seven facts into a wrapping grey sentence and two blue links",
   "evidence": "goals/goals rows: 'behind' and 'must have' pills wrap onto a second line beside the title; '$11,500 of $20,000 \u00b7 by 6/30/2027 \u00b7 needs $1,189 a month; you put in $400 \u00b7 in Ally savings' and 'What it costs: Emergency fund \u203a' plus 'Edit \u203a' (shots/family_goals_goals.png).",
   "fix": "Row = title + one pill (status only; move 'must have' into Edit), progress bar, one line '$11,500 of $20,000 by June 2027', and a second quiet line 'Needs $1,189 a month, you put in $400'. Move 'What it costs' into the Edit view. The whole row is the tap target.",
   "routes": [
    "goals/goals"
   ],
   "effort": "S",
   "lens": "usability"
  },
  {
   "id": "p5-side-income-open-12",
   "severity": 4,
   "reach": "one",
   "title": "Side income opens with twelve empty boxes before any answer",
   "evidence": "goals career/side-income (family): fold 'The last 12 months' shows 'none typed' with an open chevron and 12 month boxes November 2025...; the page is 2570 px tall (shots/f_side.png). Hero already says 'type what came in each of the last 12 months'. Also the word 'lean ones' and 'savings buffer' in the hero.",
   "fix": "Fold the 12 boxes shut: 'What came in each month: none typed' with a chip row first 'About the same each month / Up and down' and one box 'A usual month'. Show the answer line 'Count on $600 a month' first. Hero: 'Pay that jumps around is safer to plan at a low month.'",
   "routes": [
    "career/side-income"
   ],
   "effort": "M",
   "lens": "usability"
  },
  {
   "id": "p5-human-capital-jargon",
   "severity": 3,
   "reach": "one",
   "title": "Human capital: jargon title and 'reduced by 6.0% for each year away'",
   "evidence": "career/human-capital: title 'Human capital', tile '95% Of everything you have is pay still to come', row text 'an average job: its future pay is reduced by 6.0% for each year away, to give its value today' (shots/f_hc.png). Chart 'savings pass it' unexplained.",
   "fix": "Rename page 'What your future pay is worth' (the hero already says it). Row: '$101,400 a year for 29 more years, worth $1,967,269 in today's money'. Move the 6.0% to a fold 'How we work this out'. Tile: '95% of what you have is pay you have not earned yet'. Keep amber lines on missing life insurance and add a 'See life insurance' link.",
   "routes": [
    "career/human-capital"
   ],
   "effort": "S",
   "lens": "usability"
  },
  {
   "id": "p5-hero-long",
   "severity": 3,
   "reach": "many",
   "title": "Hero paragraphs run 5 to 7 lines on a 390 px phone and push the answer down",
   "evidence": "offer-compare hero 7 lines ('Put your job now next to up to three offers. The page adds up everything ...'); goals/house 6 lines; goals/charitable 7 lines; career/salary 5 lines + 3 more of help (shots/f_offer.png, f_char.png, f_salary.png). On Giving the answer starts at about 770 px.",
   "fix": "Cap the hero at two sentences (about 30 words) in core/ui hero helper or each view; push the second half into a one-line 'More on this' fold. Example offer-compare: 'See what each job offer really pays you after tax, and what you keep per hour of your time.'",
   "routes": [
    "career/offer-compare",
    "goals/house",
    "goals/charitable",
    "career/salary",
    "goals/vehicle"
   ],
   "effort": "S",
   "lens": "usability"
  },
  {
   "id": "p5-offer-first-view",
   "severity": 3,
   "reach": "one",
   "title": "Offer compare: first screen is two folds then a long form; the comparison never appears first",
   "evidence": "career/offer-compare (family): 'Your job now: the first year $83,120 kept' and 'Your job now: the figures change' folds, then 'An offer' with 10+ boxes (Salary, Bonus, Sign-on, Stock, Retirement match, ...) at 2893 px (shots/f_offer.png).",
   "fix": "First view: 'Add the job you are thinking about' with only Who, Salary, Bonus; everything else (stock, match, health costs, commute) behind 'More about this offer'. Show 'You keep $83,120 a year now' as the lead line so the offer has something to beat.",
   "routes": [
    "career/offer-compare"
   ],
   "effort": "M",
   "lens": "usability"
  },
  {
   "id": "p5-gray-figure",
   "severity": 2,
   "reach": "few",
   "title": "'Leave a box empty and we count the gray figure' is not a layperson sentence",
   "evidence": "goals/house hero text: 'Leave a box empty and we count the gray figure, what is typical for Texas.' and no gray example is visible in the page's first screen.",
   "fix": "'Leave a box empty and we use a typical figure for Texas (shown faint in the box).'",
   "routes": [
    "goals/house"
   ],
   "effort": "S",
   "lens": "usability"
  },
  {
   "id": "p5-charitable-example",
   "severity": 3,
   "reach": "one",
   "title": "Giving shows a $3,000 example with real-looking tax figures on a household that gave nothing",
   "evidence": "goals/charitable (family): 'Giving $3,000 a year $440 Tax it saves ... 15% comes back as lower tax' with 'The figures use an example of $3,000 a year: put in your own below' at the bottom of the hero; the own-amount box is far below (1700 px page).",
   "fix": "Put one box 'What you give a year' at the top with the example as faint placeholder; headline 'Giving $3,000 a year costs you $2,560 after tax'. Fold 'bunching', 'shares', 'IRA gifts after 70 1/2' under 'Ways to pay less tax on the same gift' with the saving in each shut row (e.g. 'bunching: $880 worse').",
   "routes": [
    "goals/charitable"
   ],
   "effort": "M",
   "lens": "usability"
  },
  {
   "id": "p5-tiles-orphans",
   "severity": 2,
   "reach": "many",
   "title": "Stat tiles leave blank space and break labels awkwardly",
   "evidence": "career/salary: tile 'Pay a year now $163,800' is half empty beside '$4,381,000 Still to come before retiring ...'; human-capital '95% Of everything you have / is pay still to come'; goals tiles 'Goals / none reached yet'. Label and caption split a sentence across both lines.",
   "fix": "ui.stat: make label one short noun phrase and caption a complete lowercase phrase; align tiles to equal height with top-aligned captions. Example: '$4,381,000 / Still to earn before retiring / today's dollars'.",
   "routes": [
    "career/salary",
    "career/human-capital",
    "goals/goals",
    "goals/prioritizer"
   ],
   "effort": "S",
   "lens": "usability"
  },
  {
   "id": "p5-form-first-empty",
   "severity": 3,
   "reach": "many",
   "title": "Empty Equity and Side-income pages open on a form instead of one plain first step",
   "evidence": "career/equity empty: hero then 'Grants' with Kind select, Units, Grant date and a long chain, 'Add the grant', then folds The company, Purchase-plan shares, Pay held for later (1317 px). Goals empty is good: 'What are you saving for?' plus one example sentence.",
   "fix": "Copy the Goals empty pattern: a heading 'Do you get stock from your job?' with two outlined choices 'Yes, add a grant' / 'No, skip' (Next). Only after 'Yes' show Kind, Units, Date. Same for Business ('Add it on Income' is good).",
   "routes": [
    "career/equity",
    "goals/travel"
   ],
   "effort": "M",
   "lens": "usability"
  },
  {
   "id": "p5-nowhere-next",
   "severity": 3,
   "reach": "many",
   "title": "Career and goals pages end with 'Set up my plan' on an empty plan and 'Next: Goals / Sinking funds' elsewhere, with no pointer to the useful sibling",
   "evidence": "Empty: every page ends 'Set up my plan \u203a' even when the page asks for Income first (salary: 'Add your pay on Income' then 'Set up my plan'). Travel ends 'Next' card with 'Goals' and 'Sinking funds' as equal outlined chips; the family goals end 'Continue your plan: step 2 of 8'.",
   "fix": "Make the last card say what to do now: 'Next: tell us your pay (Income)' filled-link, then 'Then: Salary and raises'. Pages in a group should end with the same 'Next in Goals: <page>' row so Emergency fund > House > Education > Vehicle > Travel > Giving > Prioritizer flows.",
   "routes": [
    "career/salary",
    "goals/travel",
    "goals/goals",
    "career/benefits",
    "career/human-capital"
   ],
   "effort": "M",
   "lens": "usability"
  },
  {
   "id": "p5-title-vs-hero",
   "severity": 2,
   "reach": "many",
   "title": "Menu title and page heading differ, so the person doubts where they are",
   "evidence": "Top bar 'Job offer compare' vs hero 'Compare a job offer'; 'Travel and events' vs 'Trips and big days'; 'House down payment' vs 'Saving for a home'; 'Equity compensation' vs 'Stock from work'; 'Goal prioritizer' has no hero at all and 'Human capital' none. 'Vehicle' vs 'The next car'.",
   "fix": "Pick the plain-words title for both bar and heading (menu: 'Saving for a home', 'Trips and big days', 'Stock from work', 'Which goal first?', 'Your next car'). Titles live in module.js title; heading in view.js.",
   "routes": [
    "goals/house",
    "goals/travel",
    "goals/vehicle",
    "career/equity",
    "career/offer-compare",
    "goals/prioritizer",
    "career/human-capital"
   ],
   "effort": "S",
   "lens": "usability"
  },
  {
   "id": "p5-career-pages-answer",
   "severity": 2,
   "reach": "few",
   "title": "Career pages open with a topic, not an answer sentence",
   "evidence": "salary: 'Pay a year now $163,800' and '$4,381,000 Still to come ...'; benefits: 'Open enrollment' then Ana/Bo chips; business is the good example 'After tax, the business leaves you about $412 a month'.",
   "fix": "Use business's pattern as the headline on every career page: salary 'Your pay grows from $163,800 to about $X in 10 years, in today's money'; benefits 'Putting in X% to the 401(k) costs $Y a paycheck after tax'.",
   "routes": [
    "career/salary",
    "career/benefits",
    "career/side-income"
   ],
   "effort": "M",
   "lens": "usability"
  },
  {
   "id": "p5-vehicle-rule",
   "severity": 2,
   "reach": "one",
   "title": "'The 20/4/10 rule' is a numbers slogan with emoji ticks and warnings",
   "evidence": "goals/vehicle family: 'The 20/4/10 rule ... At least 20% down: 42% down. A loan of at most 4 years: 5 years.' with green tick and warning emoji.",
   "fix": "Retitle 'Is this car loan sensible?'; rows 'Down payment: 42% (20% or more is good)', 'Loan length: 5 years (4 or less is better)'. Use the pill style instead of emoji.",
   "routes": [
    "goals/vehicle"
   ],
   "effort": "S",
   "lens": "usability"
  }
 ],
 "pageScores": [
  {
   "route": "goals/goals",
   "score": 3,
   "why": "Good empty state and progress bars, but no one-line answer and dense rows."
  },
  {
   "route": "goals/emergency-fund",
   "score": 3,
   "why": "Clear target and months, but long and hedgy copy about the goal's money being kept apart."
  },
  {
   "route": "goals/house",
   "score": 3,
   "why": "Useful rows, but invented $370,000 answer on an empty plan and a 'gray figure' hero."
  },
  {
   "route": "goals/education",
   "score": 3,
   "why": "Reasonable answer ($750 a month) with folds; opens with a dense price paragraph."
  },
  {
   "route": "goals/vehicle",
   "score": 3,
   "why": "Clear cash vs loan tiles, but example shown as the answer when nothing is typed."
  },
  {
   "route": "goals/travel",
   "score": 2,
   "why": "A stray 'null' and a nine-box form with no answer first."
  },
  {
   "route": "goals/charitable",
   "score": 3,
   "why": "Honest tax logic, but example figures, long hero and wordy rows."
  },
  {
   "route": "goals/prioritizer",
   "score": 3,
   "why": "Nice split and one filled button, but 'on time' green contradicts the same row."
  },
  {
   "route": "career/salary",
   "score": 3,
   "why": "Fine chart and tiles, but a long hero and no sentence answer."
  },
  {
   "route": "career/offer-compare",
   "score": 3,
   "why": "Powerful but opens on folds then a ten-box form; hero 7 lines."
  },
  {
   "route": "career/benefits",
   "score": 3,
   "why": "Good empty state ('Add your pay on Income'); not reviewed in depth."
  },
  {
   "route": "career/equity",
   "score": 2,
   "why": "Empty page is a jargon-heavy grant form, no plain first question."
  },
  {
   "route": "career/side-income",
   "score": 2,
   "why": "Twelve empty boxes open before any answer."
  },
  {
   "route": "career/business",
   "score": 4,
   "why": "Best page: leads with 'After tax, the business leaves you about $412 a month'."
  },
  {
   "route": "career/human-capital",
   "score": 2,
   "why": "Jargon title and discount-rate wording; the idea is hard for a layperson."
  }
 ],
 "coverage": "15 pages on 390 px light with H.family and H.empty (text + census; scrollWidth 390 on all, no census problems); 10 screenshots read in depth, dark 320 on equity empty, one task walk (add goal on empty, remove goal) . Not opened: freelancer/sam, benefits, emergency-fund, education, business folds, ai/pc pages. Remove tap on Goals could not be verified beyond code (native confirm).",
 "keep": [
  "Goals empty state: one question, one example sentence, one box set, 'Set up my plan'",
  "Career business: answer-first headline 'After tax, the business leaves you about $412 a month'",
  "'Emergency fund added.' green notice plus '+ Add another goal' fold after the first goal",
  "Inline field errors 'Fill this in first.' / 'Type an amount first.' with '2 boxes need a fix: ...'",
  "Prioritizer's one filled 'Use these amounts' beside outlined 'Goals'"
 ],
 "ideas": [
  {
   "title": "One 'Next in Goals' rail",
   "why": "A single ordered row at the end of every goals page makes the 'next part and the next part' feel like one trip",
   "how": "core/ui helper reading the module order"
  },
  {
   "title": "Answer-first sentence on every page",
   "why": "Business already does it; one pattern gives every page a repeatable answer",
   "how": "Each compute returns headline(); ui.stat sits under it"
  },
  {
   "title": "Pick-a-path chips on form-first pages",
   "why": "'Yes, I have stock' / 'No' turns forms into a conversation",
   "how": "chip pair above the form in equity, travel, offer-compare"
  }
 ]
}