# Statement reader  (`transactions/statements`)

**Status:** usable (phase 3)
**Purpose:** No CSV? Give the plan the statement itself (PDF, PNG, JPG, WEBP); the PC reads the transaction rows for you to check, then they go through the same rules and duplicate check as a CSV import.

## Inputs
Plan sections read (`needs`): `accounts`, `transactions`, `rules`, `imports`. Writes: `transactions`, `imports` (with `method`), `rules` (hit counts).
Server: `POST /api/statement/read` `{ fileName, mime, dataBase64, kind: "card"|"bank", mode: "auto"|"text"|"ai" }` -> `{ method, model, pages, rows, period, closingBalance, warnings, textRows, dropped }` (`server/statements.mjs`). Size cap `statements.maxMb` (25). The file is held in memory for the request only and never written to disk.

## How it reads (cheapest first)
1. **PDF text layer** (`pdfjs-dist`, legacy build, lines rebuilt from glyph positions) -> `parseStatementText()`: no model at all. Used when it finds at least 3 rows.
2. **Text + model**: the PDF has text but the line reader could not follow the layout -> each page's text goes to the text model with `buildTextPrompt()` (JSON answer, temperature 0, `format: json` on Ollama).
3. **Vision**: pictures, and scanned PDFs rendered page by page at 2x with `@napi-rs/canvas` -> a model that can see images with `buildVisionPrompt()`. The model is `ai.visionModel`, else the first Ollama model whose `/api/show` lists the `vision` capability (for example qwen3.5:9b or gemma4:12b), else the page says which command pulls one. With `ai.provider=openai` the configured model must accept `image_url` content.
Answers are checked by `parseModelRows()`: rows with a bad date or amount are dropped and counted; years missing from dates are filled from the statement period.

## The line reader (`parseStatementText`)
- Period from "Statement Period a - b", "Closing Date", or "Month YYYY"; closing balance from "New/Ending/Closing balance".
- A row is `DATE [DATE] DESCRIPTION AMOUNT [BALANCE]`; an amount that wrapped to the next line is joined; a wrapped description line is appended (two at most).
- Sign: card statements treat plain amounts as charges unless the wording says payment/refund/credit; a printed minus on a card is a credit. Bank statements take the sign from the section heading (Deposits / Withdrawals / Checks); sections like "Daily ledger balances" are skipped. Lines whose description has no letters are balances, except a check number under "Checks".
- Confidence: rises with the number of rows, lower when no period was found.

## Which account (ug/g1, p11-import-account-guess, 2026-11-26)
The box offers `bankFileAccounts(plan)` from `../import/compute.js`, the list Import uses (checking, savings, cash and cards,
and any account that holds lines; never a 401(k) or a loan without lines). The only one is chosen and said in words ("This
goes to Visa card, your only bank or card account.", no box). Several: the box starts on "Pick the account", and "Read the
statement" stays off with "Pick the account first" beside it until there is a file and an account. A file whose name names
exactly one of them (`guessFileAccount`, by the account's own name words: "visa-statement-nov.pdf" and "Visa card") picks
it, sets the kind of statement from it, and says under the box "This looks like your Visa card file."; the next file that
names none puts the box back on "Pick the account". Picked by hand, the guess line goes.

## Edge cases
No bank or card account (none a statement can belong to): "First add the account the statement belongs to." with an outlined 44 px "Add an account" (Net worth's add form, back here after). AI off: text PDFs still work; scans and pictures explain what to turn on. More than 12 pages: only the first 12 are read (warning). A picture that yields nothing: advice to retake it. Everything already on file: "nothing to do". Undo removes the whole statement's rows by `importId`.

## Tests
`module.test.mjs` with `qa/fixtures/statement-card.txt` and `statement-checking.txt` (fake statements): period/balance/year rollover, card and checking parsing, wrapped lines, sections, model-answer parsing, prompts, the import shape. The live model path is exercised by hand with `qa/flows/statement-live.mjs` (see README of qa/).

## Ideas / not yet
- OFX/QFX files (no reading needed, just parsing).
- Brokerage statements into holdings, paystubs into Income: same endpoint with another `kind` and prompt.
- Cloud document services (Textract, Document AI) as an optional provider for people who accept sending statements out.

## Remove with Undo (usability batch ue, track e1, 2026-11-26)
"Undo" on a statement read so far removes its transactions at once (no pop-up, `ui.removeWithUndo`); the green line in that card says how many ("Removed the 3 transactions from checking-oct.csv.") with one Undo that brings them back.

Statements read so far (e1-P1, e1-P2, e1-P6): each statement's button reads "Remove", the green line stands where its row stood, and a second removal keeps the first one's Undo (ui.removeWithUndo).

## Without the computer (usability track uo/o4, p11-statements-nohelper, 2026-11-26)
On a phone with no computer behind it (`store.backend()` is not "server") nothing here can work, so the page draws one
card: "Read a statement", one line ("This needs your computer, so it can't read a statement on this phone. A file
downloaded from your bank works here instead.") and one filled "Import a bank file" (Import's own words). No helper pill,
no steps. With the computer the page is as the owner chose (2026-09-15, pass 2 round 8: "Choose a PDF or picture", "Take
a photo" with the file name beside, "Read the statement" off until a file is picked), with the computer and helper words
cut to one line; the helper's pill wraps instead of pushing the page past 320 px.
