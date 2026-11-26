# Riley's walk (j1) -- first open on a phone, 390 x 844, sandbox, commit d36c246

Riley: 24, renting, first job, some card debt, a little in savings. Not a finance person.
Goal: in about ten minutes, find out "am I okay, and what should I do next?".
Counting: T = taps, B = boxes typed, per screen and running.

## Screen 1 -- Get started (first open, plan: null) -- shots/01-first-open.png
- Expected: something that asks me who I am or shows me a start button.
- Saw: "Let's build your plan", a blue card "Start here / Build my plan / A few easy questions, then a quick look at
  each step. About 20 minutes in all; stop any time. At the end: your whole plan on one page." three ticks
  ("Rough numbers are fine", "Don't know something? We fill it in", "No bank logins or account numbers"), one filled
  "Let's go". Below: a fold "Just want one answer?", and two links "Just exploring? Go to the dashboard ›",
  "Just looking? See a pretend family's plan ›".
- First paint + settle: 1.9 s.
- Hesitation 1: "About 20 minutes in all". I have ten. Nothing says when the FIRST answer comes (after the questions?
  after 20 minutes?). I nearly tapped "Just want one answer?" instead because that is literally my goal ("am I okay?").
- Hesitation 2: three lines in a row start with "Just ...": "Just want one answer?", "Just exploring?", "Just looking?".
  "Exploring" versus "looking" -- which is which? I had to read both twice.
- No words I did not understand. One filled button. Good.
- Side trip (T1, then T1 to shut): opened "Just want one answer?": 8 tiles (Quick answer, Pay off what I owe, Spend less
  save more, Buy a home, Plan my retirement, Sort out my taxes, Protect my family, Big life change). "Pay off what I owe /
  Which first, and when you're free / 3 steps, about 10 minutes" is close to my goal, but "am I okay?" is not one of the
  eight. Shut it and tapped "Let's go" (T1). Running: T3, B0.

## Screen 2 -- Question 1 of 7 "Who is this plan for?" -- shots/03-q1.png
- Expected: my name, maybe my age.
- Saw: "Your first name" box, three tiles (Just me is already on), "Children who live with you" 0, "Which state do you
  live in?" (a list of 52, starts on "Choose..."), then Back / Continue / "Skip this question".
- Did: typed Riley (B1), picked Ohio (T2: open list, pick), Continue (T1). Running: T6, B1.
- Continue sits at y=953 on an 844 px screen: I had to scroll to find it (scroll 1). Nothing above the fold says there
  is more below except the cut-off "Which state do you live in?".
- No hesitation on the words. "For state income tax." is clear enough.

## Screen 3 -- Question 2 of 7 "What comes in?" -- shots/05-q2.png, 06-q2-work.png, 08-q2-mid.png, 10-q2-no-howoften.png
- Expected: "how much do you earn".
- Saw first: three tiles (I work / I'm retired / Not working now) and, right under them, "Any other money coming in each
  month? / A month / $" -- a money box for OTHER money, before any box for my pay exists.
- Hesitation 3: is that "$ A month" box where my pay goes? The heading "What comes in?" plus "Amounts are before tax."
  plus one bare money box reads as "type your pay here". I only understood after tapping "I work" that a new block opens
  ABOVE it.
- Tapped "I work" (T1): the page grew by 663 px in place (layout shift 0.23), nothing scrolled. New: "Who pays you"
  (An employer is on), "Pay before tax $ 61,000" in grey with "Our guess: typical full-time pay in Ohio. Leave it empty
  to use it, or type yours: it matters most.", "I only know what reaches my bank", "How often" (5 chips),
  "That's about $5,083 a month.", "Retirement plan at work?" Yes / No / Not sure.
- Typed 48000 (B1): shown as 48,000 (good). The line under the chips changed from "That's about $5,083 a month." to
  "Tap how often it comes." in the same quiet grey; no chip is on any more.
- Hesitation 4: I did not notice that line. I tapped "Not sure" for the retirement plan (T1), scrolled two screens down to
  Continue (y=1586, scroll 2) and tapped it (T1). An amber note appeared above Continue: "How often does $48,000 come?
  Tap one under How often: a year, a month, every 2 weeks, twice a month or every week." with "Show me ↑". The app had
  assumed "a year" for its own $61,000 guess, then stopped assuming it the moment I typed. Tapped "A year" (T1, the page
  jumped back up 462 px), scrolled down again (scroll 3), Continue (T1). Running: T11, B2.
- "Pay before tax": I know my salary from my offer letter, so fine; "I only know what reaches my bank" is a good way out.
- "Retirement plan at work? ... Like a 401(k) or 403(b)": "Not sure" exists. Good.
- A reload in the middle of this question kept everything I had tapped and typed (good).

## Screen 4 -- Question 3 of 7 "Your age, and when you'd like to stop working" -- shots/11-q3.png
- Green line on top: "Got it: about $4,000 a month before tax." (good: it heard me).
- Saw: Born (Month list + Year box), "Stop working at" 65 with - and +, a chip "Already retired", "Social Security" with
  four chips ("Estimate it for me" is on, "I have my statement figure", "I already get it", "I won't get any") and
  "Type the birth year above to see it."
- Typed 2002 (B1). New lines: "24 years old", "in 41 years (2067)", "Social Security pays in full from 67. From 65 to 67
  the plan pays your costs from savings.", a chip "67 (full Social Security)", and "About $2,057 a month from age 67, in
  today's dollars. A rough guide; your statement at ssa.gov is exact."
- Hesitation 5: I am 24 and I just said "I work". "Already retired", "I already get it" and "I have my statement figure"
  are not for me, and four Social Security chips made me wonder whether I was meant to look something up. I left it.
- The month was not needed (Continue worked without it) but nothing says so; I skipped it by luck.
- Continue at y=951 again (scroll 4). Continue (T1). Running: T12, B3.
