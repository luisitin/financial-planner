// tests/ue-e3-words-back.mjs -- the words usability track ue/e3 (2026-11-30) changed on purpose on Account detail and Update my
// balances, put back as they were, for the older invariance tests that digest those pages' drawn text
// (tests/worked-balance-invariance.test.mjs). No figure is put back: the words only.
//   - p3-realestate-word: both pages name an account's type in Net worth's plain words (net-worth compute's typeName: "A home
//     or land", "Roth (tax-free later)", "Car or personal loan") where they said its label ("Real estate", "Roth IRA / 401(k)",
//     "Personal / auto loan"). This puts each plain name back to its label.
//   - p3-nw-delete-no-undo: Account detail's style gained one rule for the green line that stands where a removed balance was
//     (".ac-root .ac-note { ... }"); the rule is taken out of the drawn text (a style is not words a person reads).
// Net worth's own page was redrawn on purpose (the answer first, rows in two groups with Edit and Delete on each name line, the amount under it): no words-back
// can rebuild that layout, so those tests leave its drawn text out and keep its compute in (see each test's comment).
import { ACCOUNT_TYPES } from "../modules/balance/net-worth/compute.js";

const PAIRS = Object.values(ACCOUNT_TYPES).filter((t) => t.plain && t.plain !== t.label).map((t) => [t.plain, t.label])
  .sort((a, b) => b[0].length - a[0].length);

/** A page's drawn text with every type named as it was before ue/e3 (the label, not the plain name). */
export function typeNamesBack(text) {
  if (typeof text !== "string") return text;
  let t = text;
  for (const [plain, label] of PAIRS) t = t.split(plain).join(label);
  return t;
}

/** Account detail's drawn text without the one style rule ue/e3 added for its Remove line. */
export function accountsBack(text) {
  if (typeof text !== "string") return text;
  // (e3-P8: the rule now draws the green line as a list item of its own)
  // (e3-P13: with no day saved, "Balances by day" is a plain card, not a fold with "0 saved" and its marker)
  return typeNamesBack(text.split(" .ac-root .records li.ac-note { border: 1px solid var(--ok); padding: 12px 14px; margin: 8px 0; }").join("")
    .split("Balances by day None saved yet.").join("Balances by day 0 saved › None saved yet."));
}
