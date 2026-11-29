## 2026-11-26  After Add or Remove, the changed row, never a blank screen
Finding: j2-F25: after Add or Remove on a list page the screen was empty gray for most of a second (about five with a finger on the glass), with only the green line at its foot; on Expenses the "removed" line was then never on screen. The shell kept the old page height under the redrawn, shorter page.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: when the page drawn again after a save is shorter than where the person stood, the borrowed room goes at once and the row the save added or changed (with its green line just above it when both fit) comes 12 px under the top bar; after a remove, the save's green line does. A page still working out its answer, or long enough for the place, keeps the old hold. An earlier save's bottom note goes once this save's own line can be read.
Changed: core/place.js (before, afterSave, changedThing), core/app.js
Rule: a save never leaves the screen blank; what changed is on screen within one frame.

## 2026-11-26  Find a page: Best matches first
Finding: j1-search-rank, j2-F41: "debt" listed Pay off debts 9th, under every page of "Assets and debts"; "car loan", "died", "widow", "large print" found nothing useful.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: while a word is typed the menu first lists up to five "Best matches" (the title is the word, a plain phrase is the word, the title holds it, then a title starting with it or a phrase holding it; the path's pages first in each), then "By topic", ranked as the 2026-09-15 entry says. Plain phrases added in core/search.js PLAIN.
Changed: core/search.js (bestMatches, PATH_PAGES, titleHit, PLAIN), core/app.js (buildNav)
Rule: the page named for the word is never below a topic's other pages; a plain question people type is added to PLAIN, not to a manifest.

## 2026-11-26  The topic Debt lists Debts; "Own and owe"
Finding: j2-F20: the list of debts was only under "Assets and debts", not under "Debt".
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a topic may list a page of another topic first (core/groups.js `also`); the menu's Debt lists Debts first (only the menu: All pages and Help would raise their first-view word count, which may only go down, and Help's list lives in a compute.js this track may not touch; while a word is typed Debts is listed once). "Assets and debts" reads "Own and owe" (rule 14: "what you own", not "assets"). "What you own and owe" was tried first: it wrapped to two lines in the 272 px menu and raised the first-view word counts of Settings and Help, which may only go down.
Changed: core/groups.js, core/app.js (pagesInGroup)
Rule: a page lives in one topic folder; a second topic may list it with `also`, never by moving it.

## 2026-11-26  The way on is never a link to the page itself, never twice
Finding: p2, p1-28: "Continue your plan: Enter what goes out ›" on Expenses linked to Expenses and did nothing; empty Overview pages showed "Set up my plan ›" twice.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: on the page it names, the row reads "You are on the next step of your plan: enter what goes out." with no link; the row is hidden while the page's own filled button goes to the same address.
Changed: modules/overview/guide/frame.js (wayOn, sameWay, contRow)
Rule: one way on per page; it never points at the page it is on.

## 2026-11-26  A moved guess is named, or not said
Finding: j2-F26: "1 of our guesses moved with it." after every add, save and remove named nothing.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: only a guess shown on the page saved is said, by name with its old and new figure ("Our guess for groceries went from $620 a month to $640 a month."); a guess shown elsewhere is not said here.
Changed: core/shell-words.js (movedWords), core/app.js, docs/CONVENTIONS.md
Rule: the shell never says a count of changes it does not name.

## 2026-11-26  A step of the path: one name, one slim strip
Finding: j2-F31, j1-step-names, p1-23, j2-F32, j2-F46, j1-guide-toast: each step had three names ("Your month", "Expenses", "See what's left each month"); its card took a quarter of the first screen; two filled buttons with a form open; "Show me where" pinned the whole task to the bottom.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: one strip, "Step 2 of 8 · Your month" with its track (about 30 px; 76 px with its row of links, 126 px at 320 px with Largest text where the links wrap), and only when wanted one row of two text links on one baseline; the step's name in the strip, the bottom card, the top bar and the All steps list (the longer line under the next step only); what to do said once, in the bottom card, with a waiting step's 44 px "Add it ›" (not again in the strip); Next outlined only while another filled button of the page is on the screen with it, measured as the person scrolls (an always-open form far above leaves Next filled); "Show me where" only while the place is below the first screen, with a note of at most 12 words just under the top bar that leaves after 5 s or at the first scroll ("our guess" named only where a row carries the mark).
Changed: modules/overview/guide/frame.js (pathMode, showTarget, SAY_AT), core/app.js (frame.title), qa/flows/path-walk.js (selector)
Rule: a step has one name everywhere; nothing about the path is fixed to the bottom of the screen; the strip stays under about 80 px.

## 2026-11-26  Typing left behind is said on the next page
Finding: j2-F40: leaving by Next with a half-typed add form said nothing and the entry was not in the plan.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: leaving forward with a typed, unsaved form, the next page opens with one amber line, "Piano lessons ($90) on Your month was not added.", and "Go back and add it ›" (Back when just behind; the typing is put back) and "Let it go" ("Dropped. Nothing was added."). An edit names its row or box ("Mortgage payment: your change to $55 was not saved."; "Dropped. Mortgage payment stays as it was."). A form whose button saves nothing (a calculator's "See the answer", "Compare", "Work it out") is not said. One tap on Next leaves: the old red "tap again" warning stays only for boxes outside a form, which nothing carries. Back, Forward and a reload never show it.
Changed: core/place.js (unsavedOn, typedSummary, shortName, forgetPage), core/shell-words.js (unsavedWords, droppedWords, SAVES), core/app.js, modules/overview/guide/frame.js (the guard)
Rule: typing that would have gone into the plan is never lost silently, and is said once.

## 2026-11-26  A save's line is said once
Finding: j3-09: after Save settings the same 23-word sentence was on screen twice, the green line (first line under the top bar) and the bottom note.
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: a save's line partly under the top bar is brought to 12 px under it and no bottom note is drawn; a line too tall for that leaves a one-word bottom note, "Saved.". (A scroll-margin on .notice in core/ui/base.css would do the first part for every scroll; that file is not this track's.)
Changed: core/app.js, core/shell-words.js (SAVED_SHORT)
Rule: the same sentence is never on the screen twice.

## 2026-11-26  Text size in the menu
Finding: j4-01: larger text was five taps and a 1,400 px scroll away (System > Settings > Screen).
Options offered: none; the owner asked on 2026-11-26 for an aggressive usability review and the builder decided.
Builder chose: right under "Hide amounts" (not at the menu's foot: the hide row moved to the top for the same reason on 2026-11-13), one quiet row "Aa Text size  A A A", each "A" drawn at the size it gives, Settings' own names as what a screen reader says, the size in use marked, one line at 390 px (two at 320 px with Largest), the same device setting; the menu stays open so the change is seen. Search "large print", "font", "hard to read" finds Settings.
Changed: core/app.js (textRow, its style inside the row and scoped to .nav-text), core/shell-words.js (TEXT_ROW)
Rule: the sizes have one name everywhere (Usual, Larger, Largest); a choice for this phone only never touches the plan.
