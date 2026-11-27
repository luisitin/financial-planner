# p7 findings (running)
- EMPTY: annuities/buckets/cash-flow/early-access/historical/healthcare all repeat the same 3-prerequisite paragraph ("a birth date on the People page, your accounts on the Net worth page, and what you will spend in retirement (on the Expenses page, or on the Will the money last? page)") + 3 buttons + "Set up my plan". Sentence 40+ words; CTA labels differ: "People ›" (annuities) vs "Add people ›" vs "What you'll spend ›" vs "Type what you'll spend ›". Annuities duplicates intro text in hero and card. Shots m-empty-1.png
- TITLES: topbar vs hero differ: "Annuities"/"An income for life", "Bucket strategy"/"Three buckets", cash-flow "Year by year" says nothing of the question. 
- patLee buckets: Cash $0 0%, Bonds $5,500 1%, Stocks 99%; "leave 99% in stocks; your plan assumes 50%"; withdrawals list of ten rows mostly $0. retired buckets: all $0 and 100% stocks.
- longevity: "about 100 (Ruth's age)" vs "1 in 10 reach 96"; "the plan runs to 100" for Ruth vs "90" for Sam; jargon "Life expectancy"; Sex "not said".
- fire patLee: "Pat could stop work now ... The household would have about $556,100 at retirement in 2026".
- historical retired: warning about Sam's SS above title; chart y ticks 948k/1.9M/2.8M uneven.
- end row identical on every page: "Continue your plan: Set your first goal ›" even for fully filled plans.

FINAL: wrote result.json with 22 findings
- retirement/annuities 2 The first thing a person sees is an 8-box form; no answer and a hidden-name validation.
- retirement/buckets 2 Zeros, unexplained 99% vs 50% and ten zero rows make a working page look broken.
- retirement/cash-flow 3 Complete and tappable, but a 12-screen wall of run-on lines with no short answer.
- retirement/claiming 4 One answer, one filled button, folds named in plain words; the model page.
- retirement/contributions 3 Plain 'does your job match' question works, but filled button assumes Yes and retired people see an open 8-box form.
- retirement/early-access 3 Short and true, but a stub with a generic way on.
- retirement/fire 2 Headline 'Pat could stop work now' beside 'Lee stopping at 65' and a blank band plus 80-word paragraph confuse.
- retirement/healthcare 3 Right answer sits under 90 words of marketplace explainer.
- retirement/historical 4 '62 of 62' with a chart and plain verdict is clear; notice above title and odd axis ticks are polish.
- retirement/longevity 3 Numbers are rich but the answer the plan uses is last, contradictory plan-end ages, and jargon tiles.
