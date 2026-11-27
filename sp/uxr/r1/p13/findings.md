# p13 findings (running)
SCORES: settings 3, help 2, methods 3, assumptions 2 (provisional)
- Settings: filled Save on "Plan basics" first (currency/format rarely changed); Your data (Download/Restore/Erase) lower; "Screen" fold gives no hint of contents; "How much to show" two bare checkboxes.
- Help: first view = big hero + "Your plan has the basics" checklist (all Done) -> not help; 14 topic cards at 84px each push "Questions people ask" to ~y=2600 of 3231; hero says "kept on your own computer".
- Assumptions: amber "You have not looked the other numbers over yet. They are under "All the numbers"; saving with that open marks them as reviewed." confusing; "cash -1.0%"; "your advisor"; "0 Changed from defaults / all defaults"; hero + "Percentages are typed as plain numbers: 7 means 7% a year" while box shows %.
- Methods: topbar title wraps to 2 lines & repeats hero h1; "More on this" links in blue vs black rows elsewhere; ends with Continue.
- [p13-help-redesign] sev4 one Help opens with a progress checklist and a wall of 14 topic cards; the questions people ask are 2,600 px down
- [p13-where-kept] sev4 few Three pages say three different things about where the plan lives
- [p13-help-done-false] sev3 one Help checklist shows 'Each debt's rate and payment: Done' on an empty plan
- [p13-assump-banner] sev4 one Assumptions opens with a confusing amber warning and a stat that is a zero
- [p13-assump-answer] sev4 one Assumptions does not lead with the answer a layperson can repeat
- [p13-assump-pct-hint] sev2 one Percent hint contradicts the box
- [p13-assump-fold-label] sev3 one 'All the numbers' fold is honest about count but the shut row hides changes and carries an odd note inside
- [p13-settings-order] sev3 one Settings leads with a filled Save for rarely changed currency and format
- [p13-settings-pages-list] sev3 one Pages list toggles pages that are not on the phone, with identical icons
- [p13-pages-fold] sev2 one 18 topic rows sit open in the middle of Settings
- [p13-data-line] sev2 one 'Your data' status line reads like a database dump
- [p13-erase-copy] sev3 one 'Erase the copy on this device' is easy to misread and sits next to Download
- [p13-hero-size] sev2 app Hero paragraphs on system pages are as large as body text on a phone and run 6-7 lines
- [p13-sandbox-words] sev3 few Backups and Change log explain the sandbox in a way a layperson cannot follow
- [p13-backups-empty-next] sev2 few Backups and Change log empty states hand on to 'Set up my plan' with no reason
- [p13-methods-title] sev2 one Methods topbar title wraps to two lines and repeats the hero heading
- [p13-methods-rows] sev2 one Methods topic rows read as mixed jargon and 'More on this' links use a different style
- [p13-dev-pages-reachable] sev3 few Builder pages show developer wording if a household opens their link
- [p13-how-much-show] sev2 one 'How much to show' checkboxes are vague and a device setting hides inside a card about the plan
- [p13-saved-notice] sev1 one 'Saved.' is bare
- [p13-continue-wording] sev2 many The way on from system pages says 'Continue your plan: step 2 of 8' after Settings, Help, Assumptions and Methods
- [p13-assump-help-links] sev2 one Assumptions hand-offs are below two long fold rows with no hint of what is inside
SCORE system/settings 3: Clear and fast to save with a green 'Saved.', but leads with a filled Save for currency, buries screen options and prints 18 page rows open.
SCORE system/help 2: Opens with a long hero and a progress checklist instead of answers; FAQ is last; contradicts itself on where the plan is kept.
SCORE system/methods 3: Calm list of topics, one clear path in; title wraps and hints are source names not answers.
SCORE system/assumptions 2: Amber warning on defaults, zero stat, negative cash 'return' and an advisor mention make a calm page feel like an error.
SCORE system/backups 3: Plain and short, but only on the PC, with a confusing sandbox sentence and an empty state that hands on to 'Set up my plan'.
SCORE system/audit 3: Same shape as Backups; fine empty state, 'Putting the copies in order shows...' is wordy.
SCORE system/docs 2: Builder page: developer wording (AGENTS.md, Ollama, git-ignored) and 19 px links render for anyone with the link.
SCORE system/diagnostics 3: Good plain 'Is everything working?' status pills, but numbers like 'All 147 work' and 'The PC' are builder talk.
