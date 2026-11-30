// tests/ud-d1-words-back.mjs -- the words usability track ud/d1 (2026-11-26, fix round 2026-11-30) changed on purpose, put back
// as they were, for the older invariance tests that digest whole compute outputs (tests/one-answer-invariance.test.mjs,
// modules/overview/setup/module.test.mjs "hb1 invariance", tests/ud-d1-invariance.test.mjs). Each puts the words back before its
// digest, so every other byte is still checked against the commit it was written from. No figure is put back: the words only.
//   - b2-P15: the path's step "The yearly amount the law requires" is called "Required withdrawals".
//   - L1: the debt guide's first step ("Add each loan and card") opens Debts (balance/liabilities) with Debts' own short form,
//     where it opened Net worth (balance/net-worth) and asked for the Type box and "Add account".
//   - L2: Plan health score names the page "What to do with spare money" by its title, where it said "Next best action".
export const D1_RMD_NOW = "Required withdrawals";
export const D1_RMD_WAS = "The yearly amount the law requires";
export const D1_DEBT_ASK_NOW = "Pick the kind, type what you owe, what you pay a month and the rate, then tap Add it (if debts are listed already, tap + Add another debt first).";
export const D1_DEBT_ASK_WAS = "Add every card, loan and mortgage with what you owe today (if accounts are listed already, tap + Add another account first), choose its kind under Type, like Credit card or Mortgage, then tap Add account.";
export const D1_DEBT_DONE_NOW = "it is done once one card, loan or mortgage is added.";
export const D1_DEBT_DONE_WAS = "it is done once one card, loan or mortgage is saved as an account.";
const esc = (s) => JSON.stringify(s).slice(1, -1);

/** Any output (object or array) with track ud/d1's words put back; anything else as it is. */
export function d1WordsBack(v) {
  if (v === undefined || v === null || typeof v !== "object") return v;
  let s = JSON.stringify(v)
    // (the step's name only: the page's own title, "Tap ... on Required withdrawals", "title":"Required withdrawals", and Your
    // plan's line "Required withdrawals start in 2027." were always so)
    .replace(/(?<!on |"title":")Required withdrawals(?! start)/g, D1_RMD_WAS)
    .replaceAll(esc(D1_DEBT_ASK_NOW), esc(D1_DEBT_ASK_WAS))
    .replaceAll(esc(D1_DEBT_DONE_NOW), esc(D1_DEBT_DONE_WAS))
    .replace(/when (its|their) turn comes on What to do with spare money\./g, "when $1 turn comes on Next best action.");
  // the debt guide's first step opened Net worth and named its Type box: the step's page and target, and its address
  s = s.replaceAll('"key":"add","page":"balance/liabilities","title":"Add each loan and card","short":"Add loans and cards","target":"What kind"', '"key":"add","page":"balance/net-worth","title":"Add each loan and card","short":"Add loans and cards","target":"Type"');
  s = s.replace(/#\/balance\/liabilities\?guide=debt&step=add/g, "#/balance/net-worth?guide=debt&step=add");
  return JSON.parse(s);
}
